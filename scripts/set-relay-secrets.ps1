# Stores the sign-in relay's three secrets in Cloudflare. Run from the repository root.
# Each secret is read here and sent straight to Wrangler; nothing is written to disk.
$ErrorActionPreference = "Stop"
$node = "C:\Users\diamo\tools\node\node.exe"
$wrangler = Join-Path $PSScriptRoot "..\node_modules\wrangler\bin\wrangler.js"
$config = Join-Path $PSScriptRoot "..\relay\wrangler.toml"

function Set-RelaySecret([string]$name, [string]$value) {
  $value | & $node $wrangler secret put $name --config $config --env production
  if ($LASTEXITCODE -ne 0) { throw "Storing $name failed." }
}

function Read-Plain([string]$prompt) {
  $secure = Read-Host -AsSecureString $prompt
  $value = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
  if ([string]::IsNullOrWhiteSpace($value)) { throw "Nothing was pasted." }
  $value.Trim()
}

Set-RelaySecret "GOOGLE_CLIENT_SECRET" (Read-Plain "Paste the Google client secret, then press Enter")
Set-RelaySecret "GITHUB_CLIENT_SECRET" (Read-Plain "Paste the GitHub client secret, then press Enter")
Read-Host "Press Enter to create a random session key" | Out-Null
$bytes = New-Object byte[] 48
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
Set-RelaySecret "SESSION_SECRET" ([Convert]::ToBase64String($bytes))
Write-Host "All three secrets are stored." -ForegroundColor Green
