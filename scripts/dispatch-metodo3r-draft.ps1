$ErrorActionPreference = 'Stop'

$endpoint = 'https://localhost:8443/api/v1/posts/imports/metodo3r/'
$certificate = 'C:\projetos\social_content_ai\deploy\vps-local-root.crt'
$caption = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('Vm9jw6ogc3VzcGlyYSB2w6FyaWFzIHZlemVzIHNlbSBwZXJjZWJlcj8gQW50ZXMgZGUgdGVudGFyIGNvcnJpZ2lyLCBleHBlcmltZW50ZSBhcGVuYXMgcGVyY2ViZXIgY29tbyBzdWEgcmVzcGlyYcOnw6NvIGVzdMOhIGFnb3JhLiBVbSBzaW5hbCBpc29sYWRvIG7Do28gY29udGEgYSBoaXN0w7NyaWEgaW50ZWlyYSDigJQgbyBjb250ZXh0byB0YW1iw6ltIGltcG9ydGEuCgpRdWFsIHNpdHVhw6fDo28gY29zdHVtYSBmYXplciB2b2PDqiBub3RhciBzZXVzIHN1c3Bpcm9zPw=='))
$scheduledAt = (Get-Date).Date.AddHours(19).AddMinutes(5)
if ($scheduledAt -le (Get-Date)) { $scheduledAt = $scheduledAt.AddDays(1) }
$scheduledAt = $scheduledAt.ToString('yyyy-MM-ddTHH:mm:ss')
$sshProcess = $null
$secretPointer = [IntPtr]::Zero
$secretText = $null

try {
    if (-not (Test-Path -LiteralPath $certificate)) {
        throw "Certificado local não encontrado: $certificate"
    }

    $portOpen = $false
    try {
        $client = [System.Net.Sockets.TcpClient]::new()
        $client.Connect('127.0.0.1', 8443)
        $client.Dispose()
        $portOpen = $true
    } catch {
        $portOpen = $false
    }

    if (-not $portOpen) {
        $ssh = (Get-Command ssh.exe -ErrorAction Stop).Source
        $sshProcess = Start-Process -FilePath $ssh -ArgumentList @(
            '-N', '-L', '8443:127.0.0.1:443', 'root@82.27.17.155'
        ) -WindowStyle Hidden -PassThru

        for ($attempt = 0; $attempt -lt 20; $attempt++) {
            Start-Sleep -Milliseconds 500
            if ($sshProcess.HasExited) { throw 'O túnel SSH encerrou antes de abrir a porta local 8443.' }
            try {
                $client = [System.Net.Sockets.TcpClient]::new()
                $client.Connect('127.0.0.1', 8443)
                $client.Dispose()
                $portOpen = $true
                break
            } catch {
                $portOpen = $false
            }
        }
    }
    if (-not $portOpen) { throw 'Não foi possível abrir o túnel seguro para o BrightBean.' }

    $env:SOCIAL_CONTENT_WEBHOOK_URL = $endpoint
    $env:NODE_EXTRA_CA_CERTS = $certificate
    $env:SOCIAL_CONTENT_API_KEY = ''
    $env:SOCIAL_CONTENT_CAPTION = $caption

    $probe = & node --input-type=module -e "const r=await fetch(process.env.SOCIAL_CONTENT_WEBHOOK_URL.replace('/api/v1/posts/imports/metodo3r/','/health/')); if(!r.ok) process.exit(1); console.log('Conexão segura com BrightBean: OK')"
    if ($LASTEXITCODE -ne 0) { throw 'A verificação do BrightBean falhou; nenhuma chave foi solicitada e nenhum rascunho foi enviado.' }
    $probe

    $secureKey = Read-Host 'Cole a chave de API do BrightBean (a entrada ficará oculta)' -AsSecureString
    $secretPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureKey)
    $secretText = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($secretPointer)
    $env:SOCIAL_CONTENT_API_KEY = $secretText
    $secretText = $null
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($secretPointer)
    $secretPointer = [IntPtr]::Zero

    & npm run publication:dispatch -- --only launch-d01-v02 --platforms instagram --scheduled-at $scheduledAt --timezone America/Sao_Paulo
    if ($LASTEXITCODE -ne 0) { throw 'O despacho do rascunho falhou. Consulte a mensagem acima; não repita sem verificar o recibo.' }
    Write-Host 'Solicitação enviada ao BrightBean. Confira o item em revisão antes de qualquer publicação.'
}
finally {
    if ($secretPointer -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($secretPointer)
    }
    $secretText = $null
    Remove-Item Env:SOCIAL_CONTENT_API_KEY -ErrorAction SilentlyContinue
    Remove-Item Env:SOCIAL_CONTENT_WEBHOOK_URL -ErrorAction SilentlyContinue
    Remove-Item Env:NODE_EXTRA_CA_CERTS -ErrorAction SilentlyContinue
    Remove-Item Env:SOCIAL_CONTENT_CAPTION -ErrorAction SilentlyContinue
    if ($sshProcess -and -not $sshProcess.HasExited) {
        Stop-Process -Id $sshProcess.Id -ErrorAction SilentlyContinue
    }
}
