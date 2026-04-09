@echo off
echo ==============================================
echo BAT DAU DONG GOI UNG DUNG LARK ATTENDANCE
echo ==============================================

echo [1/4] Xay dung Image Backend (Ma hoa Binary)...
docker build -t attendance-backend:latest ./backend

echo [2/4] Xay dung Image Frontend (Ma hoa Minify)...
docker build -t attendance-frontend:latest ./frontend

echo [3/4] Trich xuat Image ra file Offline (images.tar)...
if not exist "deploy_build" mkdir deploy_build
docker save -o deploy_build/images.tar attendance-backend:latest attendance-frontend:latest

echo [4/4] Dong goi thanh file Cai dat cuoi cung...
copy docker-compose.yml deploy_build\
mkdir deploy_build\backend
copy backend\.env deploy_build\backend\.env
copy scripts\install.sh deploy_build\

echo Dang nen file...
tar -czf app-deploy-package.tar.gz -C deploy_build .

echo Xoa thu muc phu...
rmdir /s /q deploy_build

echo ==============================================
echo HOAN TAT! File cua ban la: app-deploy-package.tar.gz
echo Mang file nay len Server Linux va chay: bash install.sh
echo ==============================================
pause
