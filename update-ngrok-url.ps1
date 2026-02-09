# Auto-configure Ngrok URL for MoMo IPN

Write-Host "Finding Ngrok URL..." -ForegroundColor Yellow
Start-Sleep -Seconds 2

$maxRetries = 5
$retryCount = 0
$ngrokUrl = $null

while ($retryCount -lt $maxRetries -and -not $ngrokUrl) {
    try {
        $response = Invoke-RestMethod -Uri "http://127.0.0.1:4040/api/tunnels" -ErrorAction Stop
        if ($response.tunnels -and $response.tunnels.Count -gt 0) {
            $ngrokUrl = $response.tunnels[0].public_url.Replace("http://", "https://")
            Write-Host "Found Ngrok URL: $ngrokUrl" -ForegroundColor Green
            break
        }
    } catch {
        $retryCount++
        Write-Host "Retry $retryCount/$maxRetries..." -ForegroundColor Yellow
        Start-Sleep -Seconds 2
    }
}

if (-not $ngrokUrl) {
    Write-Host "Cannot auto-detect Ngrok URL" -ForegroundColor Red
    Write-Host "Please check Ngrok window and enter URL:" -ForegroundColor Cyan
    $ngrokUrl = Read-Host "Ngrok URL (e.g., https://abc123.ngrok-free.app)"
}

if ($ngrokUrl) {
    $ngrokUrl = $ngrokUrl.Replace("http://", "https://")
    Write-Host "Updating .env file..." -ForegroundColor Yellow
    
    $envPath = ".\server\.env"
    $envContent = Get-Content $envPath -Raw
    
    $ipnUrl = "$ngrokUrl/api/wallet/deposit/ipn"
    $redirectUrl = "$ngrokUrl/wallet"
    
    $envContent = $envContent -replace "MOMO_IPN_URL=.*", "MOMO_IPN_URL=$ipnUrl"
    $envContent = $envContent -replace "MOMO_REDIRECT_URL=.*", "MOMO_REDIRECT_URL=$redirectUrl"
    
    $envContent | Set-Content $envPath -NoNewline
    
    Write-Host "Updated .env:" -ForegroundColor Green
    Write-Host "  MOMO_IPN_URL=$ipnUrl" -ForegroundColor White
    Write-Host "  MOMO_REDIRECT_URL=$redirectUrl" -ForegroundColor White
    Write-Host ""
    Write-Host "Restarting server..." -ForegroundColor Yellow
    
    Get-Process -Name node -ErrorAction SilentlyContinue | Stop-Process -Force
    Start-Sleep -Seconds 1
    
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\server'; npm run dev"
    
    Write-Host ""
    Write-Host "SETUP COMPLETE!" -ForegroundColor Green
    Write-Host "Ngrok URL: $ngrokUrl" -ForegroundColor Cyan
    Write-Host "Server: http://localhost:9001" -ForegroundColor Cyan
    Write-Host "Wallet: http://localhost:5173/wallet" -ForegroundColor Cyan
}

