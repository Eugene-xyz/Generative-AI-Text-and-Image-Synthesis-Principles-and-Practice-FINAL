param([switch]$OpenBrowser)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $projectRoot
$nodeCommand = Get-Command node -ErrorAction SilentlyContinue
$nodeExe = if ($nodeCommand) { $nodeCommand.Source } else { $null }
if (-not $nodeExe) {
    $candidates = @(
        (Join-Path $env:ProgramFiles 'nodejs\node.exe'),
        (Join-Path $env:LOCALAPPDATA 'Programs\nodejs\node.exe')
    )
    $installedRuntimes = Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' -ErrorAction SilentlyContinue | Sort-Object Version -Descending
    foreach ($runtime in $installedRuntimes) {
        $candidates += Join-Path $runtime.InstallLocation 'dependencies\node\bin\node.exe'
    }
    $runtimeDirs = Get-ChildItem -LiteralPath (Join-Path $env:ProgramFiles 'WindowsApps') -Directory -Filter 'OpenAI.CodexPrimaryRuntime*' -ErrorAction SilentlyContinue | Sort-Object Name -Descending
    foreach ($runtime in $runtimeDirs) {
        $candidates += Join-Path $runtime.FullName 'dependencies\node\bin\node.exe'
    }
    $nodeExe = $candidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
}
if (-not $nodeExe) {
    Write-Host 'Node.js was not found. Install Node.js 24 LTS from https://nodejs.org/ and run this launcher again.'
    Read-Host 'Press Enter to exit'
    exit 1
}
$versionText = [string](& $nodeExe --version)
$major = [int](($versionText.Trim().TrimStart('v') -split '\.')[0])
if ($major -lt 22) {
    Write-Host 'VolleyBoard needs Node.js 22 or newer. Node.js 24 LTS is recommended.'
    Read-Host 'Press Enter to exit'
    exit 1
}
if (-not (Test-Path -LiteralPath '.env')) { Copy-Item -LiteralPath '.env.example' -Destination '.env' }
if ($OpenBrowser) { $env:VOLLEYBOARD_OPEN_BROWSER = '1' }
& $nodeExe 'server/index.mjs'
if ($LASTEXITCODE -ne 0) { Read-Host 'Press Enter to close' }

