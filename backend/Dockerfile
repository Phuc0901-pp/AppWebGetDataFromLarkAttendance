# -----------------------------------
# Stage 1: Build the Go Binary
# -----------------------------------
FROM golang:alpine AS builder

# Thiết lập thư mục làm việc trong container
WORKDIR /app

# Tải và cài đặt các dependencies (go.mod, go.sum...)
COPY go.mod go.sum ./
RUN go mod download

# Copy toàn bộ source code
COPY . .

# Biên dịch ứng dụng (CGO_ENABLED=0 thiết lập build tĩnh)
# -ldflags="-s -w": Loại bỏ bảng symbol và debug -> Rất khó dịch ngược mã, tối giản bảo mật
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o backend-app ./cmd/server/main.go

# -----------------------------------
# Stage 2: Create a minimal run image
# -----------------------------------
FROM alpine:latest

# Cài đặt chứng chỉ SSL và Múi giờ
RUN apk --no-cache add ca-certificates tzdata
ENV TZ=Asia/Ho_Chi_Minh

WORKDIR /app

# Chỉ copy Cục nhị phân (Binary) đã mã hóa từ bước build
COPY --from=builder /app/backend-app .
# Copy luôn mẫu .env để ứng dụng có thể đọc cấu hình gốc
COPY --from=builder /app/.env .

# Mở cổng Backend (Thường là 2709)
EXPOSE 2709

# Khởi động siêu việt
CMD ["./backend-app"]
