# Tài liệu API (REST Endpoints)

## 1. Hệ thống & Sức khỏe
| Method | Endpoint | Quyền | Mô tả |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Công khai | Kiểm tra kết nối PostgreSQL & uptime (`200` / `503`) |

## 2. Xác thực & Hồ sơ
| Method | Endpoint | Quyền | Mô tả |
| --- | --- | --- | --- |
| `POST` | `/api/auth/forgot-password` | Công khai | Gửi email đặt lại mật khẩu (token 30 phút) |
| `POST` | `/api/auth/reset-password` | Công khai | Đặt lại mật khẩu bằng token |
| `GET/PATCH` | `/api/profile` | Đã đăng nhập | Xem / cập nhật tên, avatar |
| `POST` | `/api/profile/change-password` | Đã đăng nhập | Đổi mật khẩu (chính sách mật khẩu mạnh) |

## 3. Sự kiện, Địa điểm, Diễn giả & Upload
| Method | Endpoint | Quyền | Mô tả |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Công khai / Admin | Danh sách sự kiện (hỗ trợ `?scope=admin&paginated=true&page=1&search=...`) |
| `POST` | `/api/events` | ADMIN, ORGANIZER | Tạo sự kiện mới (kèm `ticketTypes`, `agenda`, `speakerIds`) |
| `PATCH/DELETE` | `/api/events/[id]` | ADMIN, ORGANIZER (chính chủ) | Cập nhật hoặc hủy sự kiện |
| `POST` | `/api/events/[id]/duplicate` | ADMIN, ORGANIZER | Nhân bản sự kiện thành bản nháp |
| `POST` | `/api/events/bulk` | ADMIN, ORGANIZER | Thao tác hàng loạt (`PUBLISH` / `DRAFT` / `CANCEL`) |
| `GET` | `/api/events/[id]/calendar` | Công khai | Tải file lịch `.ics` |
| `GET/POST` | `/api/venues` | Admin / Organizer | Danh sách & tạo địa điểm |
| `PATCH/DELETE` | `/api/venues/[id]` | Admin / Organizer (DELETE chỉ ADMIN) | Sửa / xóa địa điểm (chặn xóa nếu còn sự kiện — `409`) |
| `GET/POST` | `/api/speakers` | Admin / Organizer | Quản lý diễn giả |
| `POST` | `/api/upload` | ADMIN, ORGANIZER | Upload ảnh cover (JPG/PNG/WebP/AVIF ≤ 5MB) |

## 4. Đăng ký, Check-in, Báo cáo & Audit Log
| Method | Endpoint | Quyền | Mô tả |
| --- | --- | --- | --- |
| `POST` | `/api/events/[id]/register` | Công khai | Đăng ký tham dự (chống spam honeypot + rate limit, trả về `waitlistPosition`) |
| `POST` | `/api/registrations/[code]/cancel` | Công khai (có mã vé) | Hủy vé & tự động đôn Waitlist |
| `POST` | `/api/checkin` | ADMIN, ORGANIZER, STAFF | Check-in QR (xác thực HMAC, chống race condition) |
| `GET` | `/api/checkin/stats?eventId=...` | ADMIN, ORGANIZER, STAFF | Thống kê realtime & 10 lượt check-in gần nhất |
| `GET` | `/api/checkin/search?eventId=...&q=...` | ADMIN, ORGANIZER, STAFF | Tìm khách thủ công theo tên/email/SĐT |
| `POST` | `/api/checkin/undo` | ADMIN, ORGANIZER | Hoàn tác check-in (bắt buộc lý do, ghi Audit Log) |
| `GET` | `/api/reports/summary` | ADMIN, ORGANIZER, STAFF | Số liệu Executive Dashboard (`groupBy`/`aggregate`) |
| `GET` | `/api/events/[id]/export?format=xlsx\|csv` | ADMIN, ORGANIZER | Xuất Excel 2 sheet hoặc CSV UTF-8 BOM |
| `GET` | `/api/audit-logs` | ADMIN | Lọc, phân trang & xuất CSV Audit Log |
| `POST` | `/api/cron/reminders` | CRON_SECRET / ADMIN | Gửi email nhắc lịch trước 24h |
