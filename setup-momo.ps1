$ngrokUrl = Read-Host "Paste Ngrok URL here (e.g., https://abc123.ngrok-free.app)"

if ($ngrokUrl) {
    $ngrokUrl = $ngrokUrl.Trim().Replace("http://", "https://")
    
    $envPath = ".\server\.env"
    $envContent = Get-Content $envPath -Raw
    
    $ipnUrl = "$ngrokUrl/api/wallet/deposit/ipn"
    $redirectUrl = "$ngrokUrl/wallet"
    
    $envContent = $envContent -replace "MOMO_IPN_URL=.*", "MOMO_IPN_URL=$ipnUrl"
    $envContent = $envContent -replace "MOMO_REDIRECT_URL=.*", "MOMO_REDIRECT_URL=$redirectUrl"
    
    $envContent | Set-Content $envPath -NoNewline
    
    Write-Host ""
    Write-Host "===== UPDATED =====" -ForegroundColor Green
    Write-Host "IPN URL: $ipnUrl" -ForegroundColor Cyan
    Write-Host "Redirect: $redirectUrl" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Restarting server..." -ForegroundColor Yellow
    
    Get-Process -Name node -ErrorAction SilentlyContinue | Stop-Process -Force
    Start-Sleep -Seconds 2
    
    Write-Host "Done! Server will restart automatically." -ForegroundColor Green
    Write-Host "Access wallet at: http://localhost:5173/wallet" -ForegroundColor Cyan
}
