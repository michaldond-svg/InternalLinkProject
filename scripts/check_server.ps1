# Quick server health check script
Write-Host "Checking if server is running on localhost:5000..." -ForegroundColor Yellow
Write-Host ""

try {
    $response = Invoke-WebRequest -Uri 'http://localhost:5000/api/health' -UseBasicParsing -TimeoutSec 3
    Write-Host "Server is REACHABLE!" -ForegroundColor Green
    Write-Host "Status Code: $($response.StatusCode)" -ForegroundColor Green
    Write-Host "Response: $($response.Content)" -ForegroundColor Green
    exit 0
} catch {
    Write-Host "Server is NOT reachable" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Write-Host "The server is not running. Start it with:" -ForegroundColor Yellow
    Write-Host "  ..\start_server.bat" -ForegroundColor Cyan
    Write-Host "  OR navigate to server folder and run: python app.py" -ForegroundColor Cyan
    exit 1
}
