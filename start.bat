@echo off
echo Starting HRMS Application...

REM Navigate to the project root
cd /d "%~dp0"

REM Install dependencies
echo Installing backend dependencies...
cd backend
call npm install
cd ..

echo Installing frontend dependencies...
cd frontend
call npm install
cd ..

REM Start Docker services (PostgreSQL and Redis)
echo Starting PostgreSQL and Redis...
docker-compose up postgres redis -d

REM Wait for services to be ready
timeout /t 10 /nobreak > nul

REM Setup database
echo Setting up database...
cd backend
call npm install
call npm run db:migrate
call npm run db:rls
call npm run db:seed
cd ..

REM Start backend in background
echo Starting backend...
start cmd /k "cd backend && npm run dev"

REM Start frontend in background
echo Starting frontend...
start cmd /k "cd frontend && npm run dev"

echo All services started. Open http://localhost:3000 in your browser.
echo Make sure Frappe/ERPNext is running on http://localhost:8000 for full functionality.
pause