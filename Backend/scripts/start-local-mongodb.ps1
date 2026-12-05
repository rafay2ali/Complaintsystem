$ErrorActionPreference = 'Stop'
$localRoot = Join-Path $env:LOCALAPPDATA 'Complaintsystem/MongoDB'
$binary = Join-Path $localRoot 'bin/mongod.exe'

if (-not (Test-Path -LiteralPath $binary -PathType Leaf)) {
    $command = Get-Command mongod.exe -ErrorAction SilentlyContinue
    if (-not $command) {
        throw 'Install MongoDB Community Server or add mongod.exe to PATH before running this command.'
    }
    $binary = $command.Source
}

$data = Join-Path $localRoot 'data'
New-Item -ItemType Directory -Force -Path $data | Out-Null
& $binary --dbpath $data --bind_ip 127.0.0.1 --port 27017
exit $LASTEXITCODE
