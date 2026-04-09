# -----------------------------------
# Stage 1: Build the React Application
# -----------------------------------
FROM node:20-alpine AS build

WORKDIR /app

# Khai báo biến môi trường API cho môi trường Docker (Cấu hình Nginx sẽ Map về Backend)
ENV VITE_API_URL=http://localhost:2709

# Copy tệp config tải thư viện
COPY package.json package-lock.json* ./

# Cài đặt node_modules
RUN npm ci

# Copy toàn bộ code Giao diện
COPY . .

# Build Vite/React thành các file JS/CSS mã hóa rác (Minified & Obfuscated)
RUN npm run build

# -----------------------------------
# Stage 2: Serve with Nginx Server
# -----------------------------------
FROM nginx:alpine

# Tạo file cấu hình Nginx để phù hợp với React Router (SPA)
RUN echo "server { \
    listen 80; \
    server_name localhost; \
    location / { \
        root /usr/share/nginx/html; \
        index index.html index.htm; \
        try_files \$uri \$uri/ /index.html; \
    } \
    location /api/ { \
        proxy_pass http://backend:2709; \
        proxy_set_header Host \$host; \
        proxy_set_header X-Real-IP \$remote_addr; \
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for; \
    } \
}" > /etc/nginx/conf.d/default.conf

# Copy toàn bộ file tĩnh đã tối ưu từ bước trên
COPY --from=build /app/dist /usr/share/nginx/html

# Expose HTTP port 80
EXPOSE 80

# Chạy Nginx 
CMD ["nginx", "-g", "daemon off;"]
