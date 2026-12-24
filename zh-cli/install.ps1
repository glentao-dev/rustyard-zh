[CmdletBinding()]
param([switch]$SkipEngine)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path $PSScriptRoot -Parent
$script = Join-Path $PSScriptRoot 'rustyard-zh.mjs'

if (-not $SkipEngine) {
    & (Join-Path $PSScriptRoot 'setup.ps1')
}

$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { throw 'Node.js 20 or newer is required.' }

$dsh = Join-Path $env:USERPROFILE '.dsh'
$binDir = Join-Path $dsh 'bin'
$skillDir = Join-Path $dsh 'skills\rustyard-zh'
New-Item -ItemType Directory -Force -Path $binDir, $skillDir | Out-Null

$wrapper = Join-Path $binDir 'rustyard-zh.cmd'
$wrapperText = "@echo off`r`nchcp 65001 >nul`r`n`"$node`" `"$script`" %*`r`n"
[System.IO.File]::WriteAllText($wrapper, $wrapperText, (New-Object System.Text.ASCIIEncoding))
Write-Host "Wrote command wrapper: $wrapper"

$cfgPath = Join-Path $dsh 'cli-connector.json'
if (Test-Path $cfgPath) {
    Copy-Item -Path $cfgPath -Destination "$cfgPath.bak-$(Get-Date -Format yyyyMMdd-HHmmss)" -Force
}
& node (Join-Path $PSScriptRoot 'dsh-connector.mjs') $script
if ($LASTEXITCODE -ne 0) { throw 'Failed to register the CLI connector entry.' }
Write-Host "Registered in DSH CLI connector config: $cfgPath"

Copy-Item -Path (Join-Path $PSScriptRoot 'SKILL.md') -Destination (Join-Path $skillDir 'SKILL.md') -Force
Write-Host "Installed DSH skill: $skillDir\SKILL.md"

& node $script doctor
if ($LASTEXITCODE -ne 0) { throw 'rustyard-zh doctor failed.' }
Write-Host ''
Write-Host 'Done. Rustyard Zh is registered in the DSH CLI connector; run rustyard-zh --help in a terminal.'
