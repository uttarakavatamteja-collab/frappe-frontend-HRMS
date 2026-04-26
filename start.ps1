# Start HRMS Application Automatically

Write-Host "Starting HRMS Application..."

# Navigate to the project root
Set-Location $PSScriptRoot

# Install dependencies
Write-Host "Installing backend dependencies..."
Set-Location backend
npm install
Set-Location ..

Write-Host "Installing frontend dependencies..."
Set-Location frontend
npm install
Set-Location ..

# Start Docker services (PostgreSQL and Redis)
Write-Host "Starting PostgreSQL and Redis..."
docker-compose up postgres redis -d

# Wait for services to be ready
Start-Sleep -Seconds 10

# Setup database
Write-Host "Setting up database..."
Set-Location backend
npm run db:migrate
npm run db:rls
npm run db:seed
Set-Location ..

# Start backend in background
Write-Host "Starting backend..."
Start-Job -ScriptBlock {
    Set-Location "$using:PSScriptRoot\backend"
    npm run dev
} | Out-Null

# Start frontend in background
Write-Host "Starting frontend..."
Start-Job -ScriptBlock {
    Set-Location "$using:PSScriptRoot\frontend"
    npm run dev
} | Out-Null

Write-Host "All services started. Open http://localhost:3000 in your browser."
Write-Host "Make sure Frappe/ERPNext is running on http://localhost:8000 for full functionality."