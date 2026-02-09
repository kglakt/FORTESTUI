# Script restart server nhanh
Write-Host "`n🔄 RESTARTING SERVER...`n" -ForegroundColor Cyan

# Kill old server process
$oldProcess = Get-NetTCPConnection -LocalPort 9001 -ErrorAction SilentlyContinue
if ($oldProcess) {
    $pid = $oldProcess.OwningProcess
    Write-Host "⏹️  Stopping old server (PID: $pid)..." -ForegroundColor Yellow
    Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1
}

# Start new server
Write-Host "▶️  Starting server with new credentials..." -ForegroundColor Green
Write-Host "   Partner Code: MOMO3XJK20260206"
Write-Host "   Endpoint: https://payment.momo.vn`n"

# Run npm dev
npm run dev
