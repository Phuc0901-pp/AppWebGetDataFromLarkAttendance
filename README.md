# Lark Attendance Dashboard

> Hệ thống tự động hóa thu thập và phân tích dữ liệu **Chấm Công** từ **Lark (Feishu)** - Xây dựng bởi **RAITEK JSC**

![Dashboard Preview](./frontend/src/assets/logo1.png)

---

## 📋 Mục lục

- [Tổng quan](#-tổng-quan)
- [Kiến trúc hệ thống](#️-kiến-trúc-hệ-thống)
- [Yêu cầu hệ thống](#-yêu-cầu-hệ-thống)
- [Cài đặt & Chạy nhanh](#-cài-đặt--chạy-nhanh)
  - [Cách 1: Docker (Khuyến nghị)](#cách-1-docker-khuyến-nghị)
  - [Cách 2: Chạy thủ công Local](#cách-2-chạy-thủ-công-local)
- [Cấu hình biến môi trường](#️-cấu-hình-biến-môi-trường)
- [Hướng dẫn sử dụng](#-hướng-dẫn-sử-dụng)
- [Mã lỗi & Hướng giải quyết](#-mã-lỗi--hướng-giải-quyết)
- [Cập nhật ứng dụng](#-cập-nhật-ứng-dụng)

---

## Tổng quan

Ứng dụng giúp tự động hóa việc:
- **Lấy dữ liệu chấm công** từ API Lark Attendance theo khoảng thời gian
- **Đồng bộ danh sách nhân viên và phòng ban** vào cơ sở dữ liệu nội bộ
- **Hiển thị bảng Dashboard** phân tích trực quan: Đi làm, Vắng mặt, Đi muộn, Tăng ca
- **Đồng bộ dữ liệu sang Lark Bitable** (Cơ sở dữ liệu nội bộ của Lark)
- **Xem nhanh trên Web Lark** trực tiếp từ Dashboard

---

## Kiến trúc hệ thống

```
┌───────────────────────────────────────────────┐
│              Trình duyệt (Browser)             │
│         React + TypeScript + Nginx             │
│              Port 2708 (HTTP)                  │
└─────────────────────┬─────────────────────────┘
                      │ /api/* (Proxy)
┌─────────────────────▼─────────────────────────┐
│         Backend API (Golang)                   │
│        RESTful JSON API Server                 │
│              Port 2709                         │
└─────────────────────┬─────────────────────────┘
                      │ OAuth 2.0
┌─────────────────────▼─────────────────────────┐
│            Lark Open Platform API              │
│  (Attendance, HRIS, Bitable, Messaging)        │
└───────────────────────────────────────────────┘
```

---

## Yêu cầu hệ thống

| Thành phần | Phiên bản tối thiểu |
|---|---|
| Docker | 20.10+ |
| Docker Compose | 2.0+ |
| RAM | 1 GB |
| Disk | 2 GB |

> **Lưu ý:** Không cần cài Node.js hay Go trên máy chủ khi dùng Docker.

---

## Cài đặt & Chạy nhanh

### Cách 1: Docker (Khuyến nghị)

Đây là cách triển khai **offline hoàn toàn** - không cần Internet trên server đích.

#### Bước 1: Trên máy phát triển (Windows + Docker Desktop)

```bat
# Chạy script đóng gói trong thư mục gốc dự án
scripts\package.bat
```

> Script sẽ tự build, tối ưu mã nguồn và tạo file `app-deploy-package.tar.gz`

#### Bước 2: Tải file lên Server Linux

```bash
# Sử dụng SCP hoặc tool yêu thích để tải file
scp app-deploy-package.tar.gz user@your-server:/home/user/app/
```

#### Bước 3: Giải nén và cài đặt trên Server

```bash
# Tạo thư mục và giải nén
mkdir -p ~/app/lark-attendance && cd ~/app/lark-attendance
tar -xzvf ~/app-deploy-package.tar.gz

# Chỉnh sửa file cấu hình trước khi chạy
nano .env   # Điền các thông tin Lark App

# Cài đặt
sudo bash install.sh
```

#### Kết quả mong đợi:
```
[+] Running 3/3
 ✔ Network lark_default           Created
 ✔ Container lark-attendance-api  Started
 ✔ Container lark-attendance-web  Started
==============================================
THÀNH CÔNG! HỆ THỐNG ĐÃ SẴN SÀNG CHẠY.
- Truy cập tại: http://<IP_SERVER>:2708
==============================================
```

---

### Cách 2: Chạy thủ công Local

#### Backend

```bash
cd backend

# Sao chép và điền thông tin cấu hình
cp .env.example .env

# Tải thư viện và chạy
go mod download
go run ./cmd/server/main.go
# Backend khởi động tại http://localhost:2709
```

#### Frontend

```bash
cd frontend

# Cài đặt thư viện
npm install

# Chạy dev server
npm run dev
# Frontend khởi động tại http://localhost:5173
```

---

## ⚙️ Cấu hình biến môi trường

Tạo file `backend/.env` dựa theo mẫu sau:

```env
# ===========================
# LARK APPLICATION CONFIG
# ===========================
LARK_APP_ID=cli_xxxxxxxxxxxxxxxx
LARK_APP_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# ===========================
# LARK BITABLE (Database)
# ===========================
BITABLE_APP_TOKEN=Axxxxxxxxxxxxxxxxxxxxxxxx
BITABLE_TABLE_ATTENDANCE=tblxxxxxxxxxxxxxxxxxx
BITABLE_TABLE_EMPLOYEES=tblxxxxxxxxxxxxxxxxxx
BITABLE_TABLE_DEPARTMENTS=tblxxxxxxxxxxxxxxxxxx

# ===========================
# SERVER CONFIG
# ===========================
PORT=2709
FRONTEND_URL=http://localhost:2708
```

### Cách lấy thông tin Lark:

1. Đăng nhập **Lark Developer Console**: https://open.larksuite.com/
2. Tạo **Custom App** → Lấy `App ID` và `App Secret`
3. Cấp quyền (Permissions):
   - `attendance:attendance.task:readonly`
   - `contact:user.base:readonly`
   - `contact:department.base:readonly`
   - `bitable:app`
4. Tạo **Bitable App** → Lấy `App Token` và `Table ID`

---

## 📱 Hướng dẫn sử dụng

### Đăng nhập hệ thống
- Tài khoản mặc định: **`admin`** / Mật khẩu: **`admin`**

### Tab 1: Quản lý Chấm Công
| Thao tác | Mô tả |
|---|---|
| **Chọn khoảng thời gian** | Dùng bộ lọc "Từ ngày - Đến ngày" |
| **Lấy dữ liệu** | Nhấn nút "**Đồng bộ Base**" để kéo dữ liệu từ Lark API |
| **Xem trên Web** | Nhấn "**Xem trên Web**" mở Bitable trực tiếp trong Lark |
| **Tìm kiếm** | Nhập tên nhân viên hoặc tên nhóm vào ô tìm kiếm |
| **Lọc theo nhóm** | Chọn nhóm chấm công cụ thể từ bộ lọc dropdown |

### Tab 2: Nhóm & Nhân sự
- Xem danh sách toàn bộ nhân sự
- Tra cứu thông tin: Mã NV, Email, SĐT, Phòng ban, Ngày gia nhập

### Tab 3: Quản lý Phòng ban
- Xem cấu trúc phòng ban trong tổ chức

### Đăng xuất
- Nhấn nút **"Đăng xuất"** ở góc phải Header

---

## Mã lỗi & Hướng giải quyết

### Lỗi trên giao diện (Frontend)

| Thông báo lỗi | Nguyên nhân | Hướng giải quyết |
|---|---|---|
| `Offline` (Header đỏ) | Backend không phản hồi | Kiểm tra container backend bằng `docker logs lark-attendance-api` |
| `Unknown error` | Dữ liệu trả về không đúng định dạng | Xem mục **HTTP 405** bên dưới |
| `Chưa có dữ liệu` | Chưa lấy dữ liệu hoặc khoảng ngày trống kết quả | Bấm "Đồng bộ Base" để kéo lại |
| `Loading...` kéo dài | Backend đang xử lý hoặc mạng chậm | Chờ tối đa 60s, sau đó F5 lại |

---

### Lỗi HTTP

#### HTTP 405 - Method Not Allowed
```
POST /api/attendance/sync HTTP/1.1 405
```
**Nguyên nhân:** Nginx của Frontend không có cấu hình Proxy để chuyển tiếp request đến Backend.

**Giải quyết:** Kiểm tra `frontend/Dockerfile` phải có block `location /api/`:
```nginx
location /api/ {
    proxy_pass http://backend:2709;
}
```
Sau đó đóng gói lại và triển khai mới.

---

#### HTTP 401 - Unauthorized
```json
{ "success": false, "error": "invalid access token" }
```
**Nguyên nhân:** `LARK_APP_ID` hoặc `LARK_APP_SECRET` sai/hết hạn.

**Giải quyết:**
1. Vào Lark Developer Console kiểm tra App credentials
2. Xác nhận App đã được **activate** và **approved**
3. Update lại file `.env` và restart container: `docker compose restart`

---

#### HTTP 403 - Forbidden
```json
{ "success": false, "error": "permission denied" }
```
**Nguyên nhân:** App chưa được cấp đủ quyền API.

**Giải quyết:**
1. Vào Lark Developer Console → **Permissions & Scopes**
2. Thêm các scope còn thiếu (xem mục [Cấu hình biến môi trường](#️-cấu-hình-biến-môi-trường))
3. Xuất bản lại phiên bản App

---

#### HTTP 500 - Internal Server Error
**Nguyên nhân:** Lỗi nội bộ server (sai cấu hình Bitable, lỗi kết nối...).

**Giải quyết:**
```bash
# Xem log chi tiết của Backend
docker logs lark-attendance-api --tail 100
```
Tìm dòng có chứa `ERROR` để xác định nguyên nhân cụ thể.

---

### Lỗi Docker / Triển khai

#### `open images.tar: no such file or directory`
**Nguyên nhân:** File đóng gói bị thiếu `images.tar` (thường xảy ra nếu script build thất bại ở giữa chừng).

**Giải quyết:** Đóng gói lại từ đầu trên máy phát triển:
```bat
scripts\package.bat
```

---

#### `env file backend/.env not found`
**Nguyên nhân:** Cấu trúc thư mục sau giải nén không có subfolder `backend/`.

**Giải quyết:** Đảm bảo `docker-compose.yml` tham chiếu đúng đường dẫn `.env`. Hoặc tạo tay:
```bash
mkdir backend && cp .env backend/.env
```

---

#### Container khởi động rồi tắt ngay
```bash
docker logs lark-attendance-api
# → exit code: 1
```
**Nguyên nhân thường gặp:**
- Thiếu biến môi trường bắt buộc trong `.env`
- Port 2709 đã bị chiếm bởi tiến trình khác

**Giải quyết:**
```bash
# Kiểm tra port bị chiếm
sudo ss -tulpn | grep 2709

# Dừng tiến trình đang chiếm port
sudo kill <PID>

# Khởi động lại
docker compose up -d
```

---

## Cập nhật ứng dụng

Khi có phiên bản mới:

```bash
# Trên máy phát triển: đóng gói lại
scripts\package.bat

# Tải lên server, giải nén vào thư mục mới
tar -xzvf app-deploy-package.tar.gz

# Dừng phiên bản cũ
docker compose down

# Xóa Image cũ (quan trọng!)
docker rmi attendance-frontend:latest attendance-backend:latest

# Load Image mới và khởi động
sudo bash install.sh
```

---

## Liên hệ hỗ trợ

- **Developer:** Phạm Hoàng Phúc

---

*Dự án được xây dựng bởi Phạm Hoàng Phúc - 2026*
