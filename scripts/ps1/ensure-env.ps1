$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$envFile = Join-Path $root '.env'

if ((Test-Path $envFile) -and (Select-String -Path $envFile -Pattern '^JWT_SECRET=' -Quiet)) { return }

$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$secret = -join ($bytes | ForEach-Object { $_.ToString('x2') })

$content = "JWT_SECRET=$secret`nJWT_ALG=HS256`n"
[System.IO.File]::AppendAllText($envFile, $content, (New-Object System.Text.UTF8Encoding($false)))
Write-Host "[start] Created .env with a new JWT_SECRET" -ForegroundColor Green