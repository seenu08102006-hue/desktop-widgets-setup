$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    if (-not (Get-Command winget -ErrorAction SilentlyContinue)) { throw 'Install Node.js LTS from https://nodejs.org then run setup again.' }
    winget install --id OpenJS.NodeJS.LTS --exact --source winget
    if ($LASTEXITCODE -ne 0) { throw 'Node installation failed. Install Node.js LTS and rerun setup.' }
    $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
}
if ([int](& node -p 'process.versions.node.split(".")[0]') -lt 22) { throw 'Install Node.js 22 or newer, then rerun setup.' }
& npm.cmd ci
if ($LASTEXITCODE -ne 0) { throw 'Dependency download failed. Check your internet connection and rerun setup.' }
& npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed. Ask Copilot to inspect the error above.' }
& npm.cmd start
