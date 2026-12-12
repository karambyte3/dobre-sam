# Stops the application: ./stop.ps1
# No parameters needed. To change the behaviour, uncomment lines in the OPTIONS block below.

# ===================== OPTIONS =====================
# Default: only stop the containers. Docker Desktop and WSL keep running, containers and database are kept.
$RemoveContainers = $false
$RemoveDatabase   = $false
$CloseDockerAndWsl = $false

# Uncomment a line to enable that behaviour:
# $RemoveContainers  = $true   # delete the containers (the database is kept)
# $RemoveDatabase    = $true   # also delete the database (implies removing the containers)
# $CloseDockerAndWsl = $true   # quit Docker Desktop and run "wsl --shutdown" (stops ALL WSL distributions!)
# ===================================================

$ErrorActionPreference = 'Continue'
Set-Location $PSScriptRoot
function Log($m) { Write-Host "[stop] $m" -ForegroundColor Green }

$bin = Join-Path $env:ProgramFiles 'Docker\Docker\resources\bin'
if ((Test-Path $bin) -and ($env:Path -notlike "*$bin*")) { $env:Path = "$env:Path;$bin" }

# 1) Containers
if (Get-Command docker -ErrorAction SilentlyContinue) {
    cmd /c "docker info >nul 2>&1"
    if ($LASTEXITCODE -eq 0) {
        if ($RemoveDatabase) {
            Log "Removing containers and the database..."
            docker compose down -v
        } elseif ($RemoveContainers) {
            Log "Removing containers (the database is kept)..."
            docker compose down
        } else {
            Log "Stopping containers..."
            docker compose stop
        }
    } else {
        Log "Docker is not running - no containers to stop."
    }
}

if (-not $CloseDockerAndWsl) { Log "Done. Docker Desktop and WSL are left running."; return }

# 2) Docker Desktop (otherwise it restarts WSL right away)
Log "Stopping Docker Desktop (can take up to a minute)..."
cmd /c "docker desktop stop"

# Wait until Docker Desktop is really gone; force-close leftovers after 10 seconds
$procs = 'Docker Desktop', 'com.docker.backend', 'com.docker.build', 'com.docker.proxy'
for ($i = 0; $i -lt 30; $i++) {
    $left = Get-Process $procs -ErrorAction SilentlyContinue
    if (-not $left) { break }
    if ($i -ge 10) { $left | Stop-Process -Force -ErrorAction SilentlyContinue }
    Start-Sleep -Seconds 1
}
if (Get-Process $procs -ErrorAction SilentlyContinue) {
    Log "Warning: Docker Desktop is still running, WSL may restart."
}

# 3) WSL (stops ALL WSL distributions and the WSL virtual machine)
if (Get-Command wsl -ErrorAction SilentlyContinue) {
    Log "Shutting down WSL (wsl --shutdown)..."
    wsl --shutdown
}
Log "Everything is stopped."