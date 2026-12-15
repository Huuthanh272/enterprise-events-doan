# Enterprise Events — Hệ thống Đăng ký & Quản lý Sự kiện Doanh nghiệp

![Build Status](https://img.shields.io/badge/build-passing-brightgreen)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791)
![License](https://img.shields.io/badge/license-MIT-gold)

> Nền tảng quản trị sự kiện doanh nghiệp toàn diện: đăng ký trực tuyến, danh sách chờ tự động, phát hành vé QR ký số `HMAC-SHA256`, check-in không chạm (hỗ trợ offline), Executive Dashboard Recharts, xuất báo cáo Excel/CSV/PDF và Audit Log chuẩn bảo mật.

---

## Tính năng nổi bật

- **Trải nghiệm Công khai cao cấp**: Trang chủ hero serif, tìm kiếm & lọc sự kiện, sự kiện nổi bật, đối tác, testimonials, chế độ Sáng/Tối, SEO Open Graph + JSON-LD `Event`, đếm ngược, bản đồ Google Maps, thêm vào lịch (`.ics` / Google Calendar).
- **Đăng ký & Vé QR Boarding Pass**: Chọn vé dạng card, đồng ý Nghị định 13/2023/NĐ-CP, chống spam (honeypot + rate limit), danh sách chờ (Waitlist) tự động đôn, email HTML thương hiệu nhúng QR inline, vé Boarding Pass in PDF & Apple/Google Wallet.
- **Xác thực & Phân quyền RBAC**: Trang `/login` split-screen, Quên/Đặt lại mật khẩu qua email (token hash 30 phút), khóa tạm thời sau 5 lần sai, ma trận quyền tập trung (`src/lib/permissions.ts`), `src/proxy.ts` (Next.js 16) bảo vệ `/admin/*`, trang 403 tùy biến.
- **Quản trị Sự kiện, Địa điểm, Loại vé**: Wizard tạo/sửa sự kiện 5 bước, upload & crop ảnh bìa 16:9, trình soạn thảo Markdown, Agenda timeline kéo thả, Google Maps embed cho địa điểm, chặn xóa địa điểm đang có sự kiện.
- **Trạm Check-in QR Tablet/Mobile**: Xác thực chữ ký HMAC, chống race condition bằng transaction, phản hồi Xanh/Vàng/Đỏ kèm âm thanh & rung, tìm kiếm thủ công, hoàn tác check-in có lý do, chế độ offline & in thẻ đeo (Badge).
- **Executive Dashboard & Báo cáo**: 4 KPI có % so sánh & sparkline, 5 biểu đồ Recharts, lọc đa chiều bằng `groupBy`/`aggregate`, xuất Excel (2 sheet, header Navy, freeze, autofilter), CSV UTF-8 BOM và PDF.

---

## Kiến trúc tổng quan

```mermaid
flowchart LR
  User["Khách tham dự / Admin / Staff"] --> Proxy["Next.js 16 Proxy (RBAC & Session)"]
  Proxy --> App["Next.js App Router (UI & API Routes)"]
  App --> Services["Business Services (Event / Registration / CheckIn / Report / Audit)"]
  Services --> Prisma["Prisma ORM"]
  Prisma --> PG[("PostgreSQL 16")]
  Services --> Mail["Nodemailer -> Mailpit / SMTP"]
  App --> RL["Rate Limiter (Upstash Redis / In-Memory)"]
```

---

## Công nghệ sử dụng

- **Frontend / Fullstack**: Next.js 16 (App Router, Standalone), React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide Icons
- **Backend & Database**: Prisma 6, PostgreSQL 16, NextAuth v5 (JWT), Zod, bcryptjs
- **Tiện ích nghiệp vụ**: `qrcode`, `html5-qrcode`, `exceljs`, `nodemailer`
- **Kiểm thử & CI/CD**: Vitest, Playwright, Docker Multi-stage, Caddy HTTPS, GitHub Actions

---

## Cài đặt & Chạy trên máy (Local Development)

1. Cài đặt thư viện:
```bash
npm install --legacy-peer-deps
```

2. Tạo file `.env` từ mẫu:
```bash
cp .env.example .env
```

3. Khởi động PostgreSQL & Mailpit bằng Docker:
```bash
docker compose up -d db mailpit
```

4. Chạy migration & nạp dữ liệu mẫu:
```bash
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

5. Chạy ứng dụng:
```bash
npm run dev
```
- Ứng dụng: `http://localhost:3000`
- Hộp thư Mailpit: `http://localhost:8025`
- Health Check: `http://localhost:3000/api/health`

---

## Chạy toàn bộ bằng Docker

```bash
docker compose up --build -d
```

Chạy bản Production kèm Reverse Proxy **Caddy + HTTPS**:
```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
```

---

## Biến môi trường

| Biến | Bắt buộc | Mô tả |
| --- | :---: | --- |
| `DATABASE_URL` | Có | Chuỗi kết nối PostgreSQL |
| `AUTH_SECRET` | Có | Chuỗi bí mật JWT (≥ 32 ký tự khi production) |
| `NEXTAUTH_URL` | Có | URL gốc của ứng dụng (VD: `http://localhost:3000`) |
| `QR_HMAC_SECRET` | Không | Khóa ký số HMAC cho mã QR (mặc định dùng `AUTH_SECRET`) |
| `CRON_SECRET` | Không | Bearer token bảo vệ API gửi email nhắc lịch 24h |
| `SMTP_HOST` / `SMTP_PORT` | Không | Cấu hình máy chủ SMTP (mặc định `mailpit:1025`) |
| `UPSTASH_REDIS_REST_URL` | Không | Redis phân tán cho Rate Limiter (fallback in-memory) |
| `RUN_SEED` | Không | `true` để tự động nạp dữ liệu mẫu khi container khởi động |

---

## Tài khoản mẫu

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| **ADMIN** | `admin@enterprise.vn` | `Admin@123` |
| **ORGANIZER** | `organizer@enterprise.vn` | `Organizer@123` |
| **STAFF** | `staff@enterprise.vn` | `Staff@123` |

---

## Kiểm thử (Testing)

```bash
npm run lint          # Kiểm tra ESLint
npx tsc --noEmit      # Kiểm tra TypeScript
npm test              # Unit & Integration test (Vitest)
npm run test:e2e      # End-to-End test (Playwright)
```

---

## Tài liệu chi tiết

- [Kiến trúc hệ thống](docs/ARCHITECTURE.md)
- [Tài liệu API](docs/API.md)
- [Thiết kế Cơ sở dữ liệu (ERD)](docs/DATABASE.md)
- [Hướng dẫn sử dụng theo vai trò](docs/USER_GUIDE.md)
- [Hướng dẫn triển khai Production](docs/DEPLOYMENT.md)
- [Chính sách & Cơ chế Bảo mật](docs/SECURITY.md)
- [Lịch sử thay đổi](CHANGELOG.md)
