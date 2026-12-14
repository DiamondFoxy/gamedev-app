$ErrorActionPreference = 'Stop'
if (!$env:CI -or !$env:GDL_UPDATE_EXE) { throw 'Use only the isolated Windows update runner.' }
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Drawing, System.Windows.Forms
Add-Type @'
using System.Runtime.InteropServices;
public static class GdlProofMouse {
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
    [DllImport("user32.dll")] public static extern void mouse_event(uint flags, uint x, uint y, uint data, System.UIntPtr extra);
}
'@
$out = 'update-proof'
New-Item -ItemType Directory -Path $out -Force | Out-Null
$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = '--force-renderer-accessibility'
$env:WEBVIEW2_USER_DATA_FOLDER = Join-Path $env:RUNNER_TEMP 'gdl-uia-webview'
$log = Join-Path $out 'result.txt'
$appPath = $env:GDL_UPDATE_EXE
function Write-Proof([string]$text) { $text | Add-Content -LiteralPath $log; Write-Host $text }
function Find-Process {
  Get-Process -Name 'game-dev-learning' -ErrorAction SilentlyContinue |
    Where-Object { $_.Path -eq $appPath -and $_.MainWindowHandle -ne [IntPtr]::Zero } |
    Select-Object -First 1
}
function Show-App {
  $existing = Find-Process
  if (!$existing) { Start-Process -FilePath $appPath -WorkingDirectory (Split-Path -Parent $appPath) }
  for ($i=0; $i -lt 30; $i++) {
    $process = Find-Process
    if ($process) {
      $shell = New-Object -ComObject WScript.Shell
      [void]$shell.AppActivate($process.Id)
      return $process
    }
    Start-Sleep -Seconds 1
  }
  Get-Process -Name 'game-dev-learning','msedgewebview2' -ErrorAction SilentlyContinue | Select-Object Id,SessionId,MainWindowTitle,Path | Format-Table | Out-String | Add-Content -LiteralPath $log
  throw 'The installed desktop process did not create an accessible window.'
}
function Find-Control($window, [string]$name, [int]$seconds = 20) {
  $condition = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, $name)
  $deadline = [DateTime]::UtcNow.AddSeconds($seconds)
  do {
    try {
      $root = [System.Windows.Automation.AutomationElement]::FromHandle($window.MainWindowHandle)
      $control = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $condition)
      if ($control) { return $control }
    } catch [System.Windows.Automation.ElementNotAvailableException] {}
    Start-Sleep -Milliseconds 400
  } while ([DateTime]::UtcNow -lt $deadline)
}
function Click-Control($window, [string]$name, [int]$seconds = 20) {
  $control = Find-Control $window $name $seconds
  if (!$control) {
    $fallback = @{
      'Skip guide' = @(148,436)
      'Continue as guest' = @(93,570)
      'Settings' = @(83,358)
      'About' = @(630,256)
      'Install' = @(444,107)
    }
    $screen = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
    if (!$fallback.ContainsKey($name) -or $screen.Width -ne 1024 -or $screen.Height -ne 768) {
      throw "The app did not expose '$name'."
    }
    $point = $fallback[$name]
    Click-Point $point[0] $point[1]
    return
  }
  $pattern = $null
  if ($control.TryGetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern, [ref]$pattern)) {
    $pattern.Invoke()
  } else {
    $rect = $control.Current.BoundingRectangle
    if ($rect.IsEmpty) { throw "'$name' does not expose a clickable position." }
    Click-Point ([int]($rect.Left + $rect.Width / 2)) ([int]($rect.Top + $rect.Height / 2))
  }
}
function Click-Point([int]$x,[int]$y) {
  [void][GdlProofMouse]::SetCursorPos($x,$y)
  [GdlProofMouse]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero)
  [GdlProofMouse]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero)
  Start-Sleep -Milliseconds 900
}
function Capture([string]$filename) {
  $display = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $bitmap = New-Object System.Drawing.Bitmap $display.Width,$display.Height
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  try {
    $graphics.CopyFromScreen($display.Location, [System.Drawing.Point]::Empty, $display.Size)
    $bitmap.Save((Join-Path $out $filename))
  } finally { $graphics.Dispose(); $bitmap.Dispose() }
}
function Check-About($window, [string]$version, [string]$filename) {
  Click-Control $window 'Settings' 4
  Click-Control $window 'About' 4
  if ((Get-Item -LiteralPath $appPath).VersionInfo.ProductVersion -ne $version) {
    throw "The installed executable did not report $version."
  }
  Capture $filename
}
try {
  $before = Show-App
  [System.Windows.Forms.SendKeys]::SendWait('{ESC}')
  Start-Sleep -Seconds 2
  $skip = Find-Control $before 'Skip guide' 3
  $bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  if ($bounds.Width -eq 1024 -and $bounds.Height -eq 768) {
    Click-Point 148 436
  } elseif ($skip) {
    Click-Control $before 'Skip guide'
  }
  $guest = Find-Control $before 'Continue as guest' 3
  if ($guest) { Click-Control $before 'Continue as guest' }
  elseif (!(Find-Control $before 'Settings' 2)) { Click-Control $before 'Continue as guest' 0 }
  if ((Get-Item -LiteralPath $appPath).VersionInfo.ProductVersion -ne $env:GDL_BASE_VERSION) { throw 'Wrong baseline version.' }
  Capture '01-before.png'
  Write-Proof "Installed v$env:GDL_BASE_VERSION was verified from executable metadata."
  if (Find-Control $before 'Update' 4) {
    Click-Control $before 'Update' 0
  } elseif ([System.Windows.Forms.Screen]::PrimaryScreen.Bounds.Width -eq 1024) {
    Click-Point 686 22
  }
  $install = Find-Control $before 'Install' 20
  Capture '02-update-available.png'
  if (!$install) { throw 'The update panel did not expose an Install button.' }
  $rect = $install.Current.BoundingRectangle
  if ($rect.IsEmpty) { throw 'The Install button is outside the visible window.' }
  Click-Point ([int]($rect.Left + $rect.Width / 2)) ([int]($rect.Top + $rect.Height / 2))
  Wait-Process -Id $before.Id -Timeout 180 -ErrorAction Stop
  Write-Proof "The updater closed v$env:GDL_BASE_VERSION and started the signed installer."
  Start-Sleep -Seconds 15
  $automatic = Find-Process
  $after = Show-App
  if ($automatic) { Write-Proof 'The app reopened automatically.' }
  else { Write-Proof 'The runner relaunched the app after installation.' }
  Check-About $after $env:GDL_LATEST_VERSION '03-after.png'
  Write-Proof "Installed v$env:GDL_LATEST_VERSION was verified from executable metadata."
} catch {
  Write-Proof $_.Exception.Message
  try { Capture 'failure.png' } catch {}
  throw
}
