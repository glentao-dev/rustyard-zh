[CmdletBinding()]
param([switch]$Force)

$ErrorActionPreference = 'Stop'
$version = '0.52.3'
$asset = "rustyard-v$version-x86_64-pc-windows-msvc.zip"
$expectedSha256 = '0ccf52ed5b2b79e5cfe76375efbe42021c9abc7a25749a7afd19dd69cdbedb43'
$backendDir = Join-Path $PSScriptRoot 'backend'
$engine = Join-Path $backendDir 'rustyard.exe'

if (-not $Force -and (Test-Path $engine)) {
    Write-Host "Upstream engine is ready: $engine"
    exit 0
}

if (-not [Environment]::Is64BitOperatingSystem) {
    throw 'Only the x86_64 Windows upstream engine is downloaded automatically.'
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw 'Node.js 20 or newer is required.'
}

New-Item -ItemType Directory -Force -Path $backendDir | Out-Null
$zip = Join-Path $backendDir $asset
$shaFile = "$zip.sha256"
$url = "https://github.com/rustyardorg/rustyard/releases/download/v$version/$asset"

$downloaded = $false
if (Get-Command gh -ErrorAction SilentlyContinue) {
    try {
        gh release download "v$version" --repo rustyardorg/rustyard --pattern $asset --pattern "$asset.sha256" --dir $backendDir --clobber
        if ($LASTEXITCODE -eq 0 -and (Test-Path $zip)) { $downloaded = $true }
    } catch {
        $downloaded = $false
    }
}
if (-not $downloaded) {
    Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing
}

$actual = (Get-FileHash -Path $zip -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actual -ne $expectedSha256) {
    Remove-Item -Path $zip -Force -ErrorAction SilentlyContinue
    throw "Upstream engine checksum mismatch: expected $expectedSha256, got $actual"
}

$extractDir = Join-Path $backendDir 'extract'
if (Test-Path $extractDir) { Remove-Item -Path $extractDir -Recurse -Force }
Expand-Archive -Path $zip -DestinationPath $extractDir -Force
$found = Get-ChildItem -Path $extractDir -Recurse -Filter 'rustyard.exe' | Select-Object -First 1
if (-not $found) { throw 'rustyard.exe was not found in the archive.' }
Copy-Item -Path $found.FullName -Destination $engine -Force
Remove-Item -Path $extractDir -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path $zip, $shaFile -Force -ErrorAction SilentlyContinue
Write-Host "Installed upstream engine v$version : $engine"
Write-Host "SHA-256 verified: $actual"
