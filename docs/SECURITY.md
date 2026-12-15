# Chính sách & Cơ chế Bảo mật (Security)

1. **Xác thực & Phiên làm việc**:
   - Mật khẩu băm bằng `bcryptjs` (cost 10), bắt buộc chính sách mật khẩu mạnh (≥ 8 ký tự, chữ hoa, chữ thường, số, ký tự đặc biệt).
   - Cookie phiên `httpOnly`, `sameSite: lax`, `secure` trên production.
   - Khóa tạm thời 15 phút sau 5 lần đăng nhập sai liên tiếp; ghi Audit Log `LOGIN_SUCCESS` / `LOGIN_FAILED` / `LOGOUT`.
   - Token đặt lại mật khẩu có hạn 30 phút, chỉ lưu hash `SHA-256` trong DB.
2. **Phân quyền & Chống IDOR**:
   - Ma trận quyền tập trung tại `src/lib/permissions.ts` (`can()`, `canAccessAdminPath()`).
   - Bảo vệ 2 lớp: `src/proxy.ts` ở biên mạng và `requirePermission()` / `assertPermission()` ở mọi API Route & Service.
3. **Chống giả mạo & Chống spam**:
   - Mã QR được ký số `HMAC-SHA256` (`EE1.<code>.<sig>`) và kiểm tra bằng `crypto.timingSafeEqual`.
   - Form đăng ký công khai tích hợp Honeypot và Rate Limiting (Upstash Redis / in-memory fallback).
4. **Chống XSS / HTML Injection & Security Headers**:
   - Toàn bộ dữ liệu người dùng đưa vào email HTML đều được `escapeHtml()`.
   - Cấu hình `CSP`, `HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` trong `next.config.ts`.
5. **Bảo vệ dữ liệu cá nhân**:
   - Form đăng ký yêu cầu xác nhận đồng ý theo **Nghị định 13/2023/NĐ-CP**.
   - Audit Log tự động ẩn (`[REDACTED]`) các trường mật khẩu/token.
