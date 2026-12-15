# Kiến trúc Hệ thống (Architecture)

## 1. Kiến trúc phân lớp
Ứng dụng tuân theo mô hình phân lớp rõ ràng trên **Next.js 16 App Router**:
- **Proxy Layer (`src/proxy.ts`)**: Bảo vệ tuyến `/admin/*`, xác thực JWT session, điều hướng theo vai trò, chặn truy cập trái phép (HTTP 403).
- **Presentation Layer (`src/app/`, `src/components/`)**: Server Components tải dữ liệu nhanh kết hợp Client Components tương tác (Wizard, Recharts, Camera QR).
- **API Layer (`src/app/api/`)**: Route Handlers kiểm tra quyền qua `requirePermission()`, validate đầu vào bằng Zod (`src/lib/validators.ts`), xử lý lỗi thống nhất (`handleApiError`).
- **Service Layer (`src/services/`)**: Chứa toàn bộ logic nghiệp vụ (`event.service.ts`, `registration.service.ts`, `checkin.service.ts`, `report.service.ts`, `audit.service.ts`) sử dụng Prisma `$transaction`.
- **Infrastructure Layer (`src/lib/`)**: `db.ts`, `auth.ts`, `permissions.ts`, `qr.ts`, `mail.ts`, `rate-limit.ts`.

## 2. Sơ đồ luồng xử lý Check-in QR

```mermaid
sequenceDiagram
  participant S as Staff (Tablet/Mobile)
  participant API as POST /api/checkin
  participant QR as QR HMAC Verifier
  participant DB as PostgreSQL (Transaction)

  S->>API: Gửi payload QR (EE1.code.sig)
  API->>QR: verifyQrPayload() (timingSafeEqual)
  QR-->>API: Hợp lệ -> code
  API->>DB: Transaction tạo CheckIn (unique registrationId)
  alt Chưa check-in
    DB-->>API: 200 OK + Thông tin khách
  else Đã check-in / Race condition P2002
    DB-->>API: 409 ALREADY_CHECKED_IN
  end
```
