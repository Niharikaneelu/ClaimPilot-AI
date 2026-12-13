param([ValidateSet('start','check','test','stop')][string]$Action = 'start')
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    if (!(Test-Path -LiteralPath .env.cdc)) {
        if ($Action -ne 'start') { throw 'Run .\cdc.ps1 start first.' }
        $keys = foreach ($key in 'CDC_DB_PASSWORD','CDC_READER_PASSWORD','CDC_JWT_SECRET') {
            $key + '=' + [Guid]::NewGuid().ToString('N') + [Guid]::NewGuid().ToString('N')
        }
        $keys | Out-File -LiteralPath .env.cdc -NoClobber -Encoding ascii
    }
    $dc = @('compose','--env-file','.env.cdc','-p','claimpilot-cdc','-f','compose.cdc.yaml')
    if ($Action -eq 'stop') {
        docker @dc stop
    } else {
        if ($Action -eq 'start') {
            docker @dc build api
            if ($LASTEXITCODE) { throw 'CDC image build failed.' }
            docker @dc up -d --no-build api worker
            if ($LASTEXITCODE) { throw 'Check the register and connect logs in the claimpilot-cdc project.' }
        }
        docker @dc exec -T api python /opt/demo/verify.py $Action
    }
    if ($LASTEXITCODE) { throw 'CDC command failed.' }
} finally {
    Pop-Location
}
