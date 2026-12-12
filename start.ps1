# One command: ./start.ps1
#   -Rebuild   force an image rebuild and a fresh node_modules volume
param([switch]$Rebuild)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

# 1) Docker: check / install / start
& "$PSScriptRoot\scripts\ps1\ensure-docker.ps1"

# 2) .env with JWT_SECRET (generated only if missing)
& "$PSScriptRoot\scripts\ps1\ensure-env.ps1"

# 3) Rebuild only when dependencies, Dockerfiles or the Prisma schema changed
$watched = @(
    'client\package.json', 'client\package-lock.json', 'client\Dockerfile',
    'server\package.json', 'server\package-lock.json', 'server\Dockerfile',
    'server\prisma\schema.prisma'
) | Where-Object { Test-Path $_ }
$hash = ($watched | ForEach-Object { "$_=" + (Get-FileHash $_ -Algorithm SHA256).Hash }) -join ';'
$hashFile = Join-Path $PSScriptRoot '.build-hash'
$old = if (Test-Path $hashFile) { (Get-Content $hashFile -Raw).Trim() } else { '' }

if ($Rebuild -or $hash -ne $old) {
    Write-Host "[start] First run or dependencies changed - building images..." -ForegroundColor Green
    docker compose up -d --build --renew-anon-volumes @args
} else {
    Write-Host "[start] Nothing changed - starting the existing containers..." -ForegroundColor Green
    docker compose up -d @args
}
if ($LASTEXITCODE -ne 0) { throw "docker compose failed. Check the output above." }
Set-Content -Path $hashFile -Value $hash -NoNewline

# 4) Wait until the app answers, then open the browser
function Test-Http($url) {
    try { Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2 | Out-Null; return $true }
    catch { return [bool]$_.Exception.Response }
}

Write-Host "[start] Waiting for the app to be ready..." -ForegroundColor Green
$ready = $false
for ($i = 0; $i -lt 90; $i++) {
    if ((Test-Http 'http://localhost:3001') -and (Test-Http 'http://localhost:5173')) { $ready = $true; break }
    Start-Sleep -Seconds 2
}

if ($ready) {
    Start-Process 'http://localhost:5173'
    Write-Host "[start] Ready: http://localhost:5173  (backend: http://localhost:3001)" -ForegroundColor Green
} else {
    Write-Host "[start] The app is still starting. Check the logs: docker compose logs -f" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "  Logs:  docker compose logs -f     (Ctrl+C leaves the logs, the app keeps running)"
Write-Host "  Stop:  ./stop.ps1"