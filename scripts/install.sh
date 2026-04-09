#!/bin/bash

# Kiểm tra quyền root (hoặc có thể chạy bằng sudo)
if [ "$EUID" -ne 0 ]; then
  echo "Vui lòng chạy script với quyền root (sudo bash install.sh)"
  exit 1
fi

echo "=============================================="
echo "CÀI ĐẶT LARK ATTENDANCE TỰ ĐỘNG (OFFLINE)"
echo "=============================================="

# Check if docker exists
if ! command -v docker &> /dev/null
then
    echo "Lỗi: Docker chưa được cài đặt trên máy chủ Linux này!"
    echo "Hãy cài Docker trước khi tiếp tục."
    exit 1
fi

echo "[1/3] Đang tải hệ thống Docker Images từ file nén (Không dùng Mạng)..."
docker load -i images.tar

echo "[2/3] Dọn dẹp các thùng chứa cũ (Nếu có bị kẹt)..."
docker compose down

echo "[3/3] Khởi chạy Hệ Sinh Thái Attendance Ngầm..."
docker compose up -d

echo "=============================================="
echo "THÀNH CÔNG! HỆ THỐNG ĐÃ SẴN SÀNG CHẠY."
echo "- Bạn có thể truy cập Frontend Web tại: http://<IP_SERVER_CỦA_BẠN>:2708"
echo "=============================================="
