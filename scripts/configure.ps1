$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $projectRoot
if (-not (Test-Path -LiteralPath '.env')) { Copy-Item -LiteralPath '.env.example' -Destination '.env' }
Write-Host 'Set GEMINI_API_KEY in the .env file. Save, then restart VolleyBoard.'
Write-Host 'Never upload .env or paste the key into the webpage.'
& notepad.exe (Join-Path $projectRoot '.env')

