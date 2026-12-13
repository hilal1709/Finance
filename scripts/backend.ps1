param(
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$BackendArguments
)

$root = Split-Path -Parent $PSScriptRoot
$localGo = Join-Path $root '.tools/go/bin/go.exe'
$go = if (Test-Path -LiteralPath $localGo) { $localGo } else { 'go' }

if ($go -eq $localGo) {
    $env:GOPATH = Join-Path $root '.tools/gopath'
    $env:GOCACHE = Join-Path $root '.tools/go-build'
}

Push-Location (Join-Path $root 'backend-go')
try {
    & $go run . @BackendArguments
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
