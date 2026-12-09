@echo off
cd /d "[PATH_LOKAL_DIHAPUS]\frontend"
start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:5173"
npm run dev
