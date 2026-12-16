$ErrorActionPreference = 'Stop'

function Log($m) { Write-Host "[start] $m" -ForegroundColor Green }

function Test-DockerReady {
    cmd /c "docker info >nul 2>&1"
    return ($LASTEXITCODE -eq 0)
}

function Test-Admin {
    $id = [Security.Principal.WindowsIdentity]::GetCurrent()
    return ([Security.Principal.WindowsPrincipal]$id).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

# Docker Desktop installs either for all users (Program Files) or per user (AppData)
$DockerDesktopDirs = @(
    (Join-Path $env:ProgramFiles 'Docker\Docker'),
    (Join-Path $env:LOCALAPPDATA 'Programs\DockerDesktop')
)

function Add-DockerToPath {
    foreach ($dir in $DockerDesktopDirs) {
        $bin = Join-Path $dir 'resources\bin'
        if ((Test-Path $bin) -and ($env:Path -notlike "*$bin*")) { $env:Path = "$env:Path;$bin" }
    }
}

function Find-DockerDesktopExe {
    foreach ($dir in $DockerDesktopDirs) {
        $exe = Join-Path $dir 'Docker Desktop.exe'
        if (Test-Path $exe) { return $exe }
    }
    return $null
}

function Install-Docker {
    if (-not (Test-Admin)) {
        throw "Docker was not found and installing it needs administrator rights. Open PowerShell with 'Run as administrator' and run ./start.ps1 again."
    }
    Log "Docker not found - installing Docker Desktop..."
    if (Get-Command winget -ErrorAction SilentlyContinue) {
        winget install -e --id Docker.DockerDesktop --accept-source-agreements --accept-package-agreements
    } else {
        $installer = Join-Path $env:TEMP 'DockerDesktopInstaller.exe'
        Log "winget not found - downloading the installer from docker.com..."
        Invoke-WebRequest -Uri 'https://desktop.docker.com/win/main/amd64/Docker%20Desktop%20Installer.exe' -OutFile $installer
        Start-Process -FilePath $installer -ArgumentList 'install', '--quiet', '--accept-license' -Wait
    }
    Add-DockerToPath
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        throw "Installation finished but docker was not found. Restart the computer (WSL2 may be getting enabled) and run ./start.ps1 again."
    }
}

# --- 1. Is Docker installed? ---
Add-DockerToPath
if (Get-Command docker -ErrorAction SilentlyContinue) {
    Log "Docker found: $(docker --version)"
} else {
    Install-Docker
}

# --- 2. Is the Docker daemon running? ---
if (-not (Test-DockerReady)) {
    $exe = Find-DockerDesktopExe
    if ($exe) {
        Log "Starting Docker Desktop..."
        Start-Process $exe
    } else {
        Log "Docker Desktop.exe not found - start Docker Desktop by hand."
    }
    Log "Waiting for Docker to start (up to 3 minutes)..."
    $ready = $false
    for ($i = 0; $i -lt 90; $i++) {
        if (Test-DockerReady) { $ready = $true; break }
        Start-Sleep -Seconds 2
    }
    if (-not $ready) {
        throw "Docker did not start. If this is a fresh install, restart the computer (or sign out and in), open Docker Desktop, accept the license and run ./start.ps1 again."
    }
}

# --- 3. Is Docker Compose v2 available? ---
cmd /c "docker compose version >nul 2>&1"
if ($LASTEXITCODE -ne 0) { throw "'docker compose' is missing. Update Docker Desktop." }

Log "Docker is ready."