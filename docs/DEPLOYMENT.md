# Hướng dẫn Triển khai Production (Deployment)

## 1. Yêu cầu hệ thống
- Docker Engine 24+ & Docker Compose v2
- Tên miền trỏ bản ghi `A` về IP máy chủ (khi dùng Caddy HTTPS tự động)

## 2. Chuẩn bị biến môi trường
```bash
cp .env.example .env
```
Cập nhật các giá trị bắt buộc trong `.env`:
- `POSTGRES_PASSWORD`: mật khẩu mạnh cho PostgreSQL
- `AUTH_SECRET`: tạo bằng `openssl rand -base64 32` (tối thiểu 32 ký tự)
- `QR_HMAC_SECRET`: chuỗi bí mật riêng để ký mã QR
- `NEXTAUTH_URL`: `https://events.yourdomain.com`
- `DOMAIN`: `events.yourdomain.com`
- `RUN_SEED`: `false` (trên production sau lần khởi tạo đầu)

## 3. Khởi chạy với Caddy HTTPS
```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
```

## 4. Kiểm tra sức khỏe (Health Check)
```bash
curl https://events.yourdomain.com/api/health
```
Kết quả kỳ vọng: HTTP `200` với `{"status":"ok","database":"connected",...}`.
