$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    if (-not (Test-Path -LiteralPath '.env')) {
        $settings = Get-Content -LiteralPath '.env.example' | ForEach-Object {
            if ($_ -match '^(DB_PASSWORD|JWT_SECRET_KEY|GRAFANA_PASSWORD)=$') {
                $_ + [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
            } else { $_ }
        }
        $settings | Out-File -FilePath '.env' -Encoding ascii -NoClobber
    }
    docker compose config -q
    if ($LASTEXITCODE) { throw 'Check .env and Docker Compose configuration.' }
    docker compose up -d --build
    if ($LASTEXITCODE) { throw 'Startup failed. Inspect docker compose ps -a and logs.' }
    docker compose ps
} finally {
    Pop-Location
}
