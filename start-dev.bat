@echo off
echo 启动代码灵犀开发环境...
echo.

echo 1. 启动后端服务...
cd lingxi-backend
start "Backend Server" cmd /k "npm run dev"
cd ..

echo 2. 等待2秒...
timeout /t 2 /nobreak > nul

echo 3. 启动前端服务...
cd lingxi-frontend
start "Frontend Server" cmd /k "pnpm dev"
cd ..

echo.
echo ✅ 开发环境启动完成！
echo 🌐 前端地址: http://localhost:5173
echo 🔧 后端地址: http://localhost:3000
echo.
pause

