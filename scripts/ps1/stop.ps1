# Спира приложението: ./stop.ps1
#   -KeepWsl     само спира контейнерите, не изключва Docker Desktop и WSL
#   -RemoveData  изтрива и базата данни (docker compose down -v)
param(
    [switch]$KeepWsl,
    [switch]$RemoveData
)
$ErrorActionPreference = 'Continue'
Set-Location $PSScriptRoot
function Log($m) { Write-Host "[stop] $m" -ForegroundColor Green }

$bin = Join-Path $env:ProgramFiles 'Docker\Docker\resources\bin'
if ((Test-Path $bin) -and ($env:Path -notlike "*$bin*")) { $env:Path = "$env:Path;$bin" }

# 1) Контейнери
if (Get-Command docker -ErrorAction SilentlyContinue) {
    cmd /c "docker info >nul 2>&1"
    if ($LASTEXITCODE -eq 0) {
        Log "Спирам контейнерите..."
        if ($RemoveData) { docker compose down -v } else { docker compose down }
    } else {
        Log "Docker не работи - няма стартирани контейнери."
    }
}

if ($KeepWsl) { Log "Готово (WSL и Docker Desktop са оставени да работят)."; return }

# 2) Docker Desktop (иначе веднага вдига WSL отново)
Log "Спирам Docker Desktop..."
cmd /c "docker desktop stop >nul 2>&1"
if ($LASTEXITCODE -ne 0) {
    Get-Process 'Docker Desktop', 'com.docker.backend' -ErrorAction SilentlyContinue | Stop-Process -Force
}
Start-Sleep -Seconds 3

# 3) WSL (спира ВСИЧКИ WSL дистрибуции и виртуалната машина)
if (Get-Command wsl -ErrorAction SilentlyContinue) {
    Log "Изключвам WSL (wsl --shutdown)..."
    wsl --shutdown
}
Log "Всичко е спряно."
