$ErrorActionPreference = 'Stop'
if (!$env:CI -or !$env:GDL_UPDATE_EXE) { throw 'Use only the isolated Windows update runner.' }
Add-Type -AssemblyName System.Drawing, System.Windows.Forms
$out = 'update-proof'
New-Item -ItemType Directory -Path $out -Force | Out-Null
$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = '--force-renderer-accessibility --remote-debugging-port=9222'
$env:WEBVIEW2_USER_DATA_FOLDER = Join-Path $env:RUNNER_TEMP 'gdl-uia-webview'
foreach ($hive in 'HKLM:','HKCU:') {
  $policy = "$hive\Software\Policies\Microsoft\Edge\WebView2\AdditionalBrowserArguments"
  New-Item -Path $policy -Force | Out-Null
  foreach ($name in (Split-Path -Leaf $env:GDL_UPDATE_EXE), '*') {
    New-ItemProperty -Path $policy -Name $name -Value $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS -PropertyType String -Force | Out-Null
  }
}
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
function Capture([string]$filename) {
  $display = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $bitmap = New-Object System.Drawing.Bitmap $display.Width,$display.Height
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  try {
    $graphics.CopyFromScreen($display.Location, [System.Drawing.Point]::Empty, $display.Size)
    $bitmap.Save((Join-Path $out $filename))
  } finally { $graphics.Dispose(); $bitmap.Dispose() }
}
function Stop-Installed {
  for ($i=0; $i -lt 20; $i++) {
    $running = Get-Process -Name 'game-dev-learning' -ErrorAction SilentlyContinue | Where-Object Path -EQ $appPath
    if (!$running) { return }
    $running | Stop-Process -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1
  }
  throw 'A copy started by the installer kept running.'
}
try {
  Start-Sleep -Seconds 5
  Stop-Installed
  $before = Show-App
  if ((Get-Item -LiteralPath $appPath).VersionInfo.ProductVersion -ne $env:GDL_BASE_VERSION) { throw 'Wrong baseline version.' }
  Write-Proof "Installed v$env:GDL_BASE_VERSION was verified from executable metadata."
  node scripts/windows-update-cdp.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Could not exercise Install in the actual app WebView.' }
  Wait-Process -Id $before.Id -Timeout 180 -ErrorAction Stop
  Write-Proof "The updater closed v$env:GDL_BASE_VERSION and started the signed installer."
  Start-Sleep -Seconds 15
  $automatic = Find-Process
  $after = Show-App
  if ($automatic) { Write-Proof 'The app reopened automatically.' }
  else { Write-Proof 'The runner relaunched the app after installation.' }
  if ((Get-Item -LiteralPath $appPath).VersionInfo.ProductVersion -ne $env:GDL_LATEST_VERSION) { throw 'Updated executable version did not match.' }
  Capture '03-after.png'
  Write-Proof "Installed v$env:GDL_LATEST_VERSION was verified from executable metadata."
} catch {
  Write-Proof $_.Exception.Message
  Get-CimInstance Win32_Process -Filter "Name='msedgewebview2.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -notmatch '--type=' } |
    ForEach-Object { 'WebView: ' + $_.CommandLine } | Add-Content -LiteralPath $log
  try { Capture 'failure.png' } catch {}
  throw
}
