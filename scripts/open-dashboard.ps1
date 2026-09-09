$ErrorActionPreference = "Stop"

$ProjectRoot = "C:\Projetos\Metodo3R"
$DashboardUrl = "http://127.0.0.1:3000/producao"
$HealthUrl = "http://127.0.0.1:3000/producao"
$LogPath = Join-Path $env:TEMP "metodo3r-dashboard-dev.log"

function Test-Dashboard {
  try {
    $response = Invoke-WebRequest -UseBasicParsing -Uri $HealthUrl -Method Head -TimeoutSec 3
    return [int]$response.StatusCode -ge 200 -and [int]$response.StatusCode -lt 500
  } catch {
    return $false
  }
}

if (-not (Test-Path $ProjectRoot)) {
  throw "Projeto nao encontrado: $ProjectRoot"
}

if (-not (Test-Dashboard)) {
  $command = "cd /d `"$ProjectRoot`" && .\node_modules\.bin\next.cmd dev -p 3000 > `"$LogPath`" 2>&1"
  Start-Process -FilePath "cmd.exe" -ArgumentList "/c", $command -WorkingDirectory $ProjectRoot -WindowStyle Hidden

  $deadline = (Get-Date).AddSeconds(90)
  do {
    Start-Sleep -Seconds 2
    if (Test-Dashboard) {
      Start-Process $DashboardUrl
      exit 0
    }
  } while ((Get-Date) -lt $deadline)

  Start-Process "notepad.exe" -ArgumentList $LogPath
  throw "Dashboard nao respondeu em 90 segundos. Log: $LogPath"
}

Start-Process $DashboardUrl
