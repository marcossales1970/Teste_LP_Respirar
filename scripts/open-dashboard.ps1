# Abre a Central de Producao do Forja System.
# So sobe o servidor quando ele ainda nao esta respondendo, para o atalho
# ser instantaneo nas vezes seguintes.
$ErrorActionPreference = "Stop"

$ProjectRoot = "C:\Projetos\forja-system"
$DashboardUrl = "http://127.0.0.1:3000/producao"
$LogPath = Join-Path $env:TEMP "forja-system-dashboard.log"
$PrazoSegundos = 180

function Test-Dashboard {
  try {
    $response = Invoke-WebRequest -UseBasicParsing -Uri $DashboardUrl -Method Head -TimeoutSec 3
    return [int]$response.StatusCode -ge 200 -and [int]$response.StatusCode -lt 500
  } catch {
    return $false
  }
}

if (-not (Test-Path $ProjectRoot)) {
  throw "Projeto nao encontrado: $ProjectRoot"
}

# Esta maquina tem duas cadeias de TLS que o Node nao confia por padrao: a interceptacao
# do Kaspersky (HeyGen e Agnes) e o certificado local da VPS (tunel do agendador).
# A flag abaixo usa o cofre do Windows, que tem as duas, e por isso cobre os dois casos.
$NodeOptions = "$env:NODE_OPTIONS --use-system-ca"

# O envio ao agendador sai por https://localhost:8443, que so existe com o tunel SSH para a
# VPS aberto. Sem ele o botao de envio falha com "fetch failed". O atalho garante o tunel
# antes de abrir o dashboard; o apelido `forja-vps` traz a chave dedicada do ~/.ssh/config.
$TunnelPort = 8443
if (-not (Get-NetTCPConnection -LocalPort $TunnelPort -State Listen -ErrorAction SilentlyContinue)) {
  Start-Process -FilePath "ssh.exe" -WindowStyle Hidden -ArgumentList @(
    "-N", "-o", "ExitOnForwardFailure=yes", "-o", "ServerAliveInterval=30",
    "-o", "ServerAliveCountMax=3", "-L", "${TunnelPort}:127.0.0.1:443", "forja-vps"
  )
  for ($attempt = 0; $attempt -lt 24; $attempt++) {
    Start-Sleep -Milliseconds 250
    if (Get-NetTCPConnection -LocalPort $TunnelPort -State Listen -ErrorAction SilentlyContinue) { break }
  }
  if (-not (Get-NetTCPConnection -LocalPort $TunnelPort -State Listen -ErrorAction SilentlyContinue)) {
    Write-Host "Aviso: o tunel da VPS nao subiu; o envio ao agendador vai falhar."
  }
}

if (-not (Test-Dashboard)) {
  Write-Host "Subindo o servidor do dashboard. A primeira carga pode levar ate 3 minutos..."
  $command = "cd /d `"$ProjectRoot`" && set NODE_OPTIONS=$NodeOptions&& .\node_modules\.bin\next.cmd dev -p 3000 > `"$LogPath`" 2>&1"
  Start-Process -FilePath "cmd.exe" -ArgumentList "/c", $command -WorkingDirectory $ProjectRoot -WindowStyle Hidden

  $deadline = (Get-Date).AddSeconds($PrazoSegundos)
  do {
    Start-Sleep -Seconds 2
    if (Test-Dashboard) { break }
  } while ((Get-Date) -lt $deadline)

  if (-not (Test-Dashboard)) {
    Start-Process "notepad.exe" -ArgumentList $LogPath
    throw "O dashboard nao respondeu em $PrazoSegundos segundos. Log: $LogPath"
  }
}

Start-Process $DashboardUrl
