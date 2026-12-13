$ErrorActionPreference = 'Stop'
$source = Join-Path $PSScriptRoot '../engine-assets'
$bundles = Join-Path $source 'bundles'
[void][IO.Directory]::CreateDirectory($bundles)
foreach ($name in @('unity-starter','unreal-starter','unity-helper','unreal-helper','godot-starter','godot-helper')) {
    Compress-Archive -Path (Join-Path $source "$name/*") -DestinationPath (Join-Path $bundles "$name.zip") -Force
}
Get-ChildItem -LiteralPath $bundles -Filter '*.zip'

