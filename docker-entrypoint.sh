#!/bin/sh
set -e

echo "[entrypoint] Chạy Prisma migrations..."
npx prisma migrate deploy

if [ "$RUN_SEED" = "true" ]; then
  echo "[entrypoint] Nạp dữ liệu mẫu (idempotent)..."
  npx tsx prisma/seed.ts || echo "[entrypoint] Bỏ qua lỗi seed (có thể dữ liệu đã tồn tại)"
fi

echo "[entrypoint] Khởi động Enterprise Events Server..."
exec node server.js
