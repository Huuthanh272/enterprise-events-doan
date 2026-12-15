# Hướng dẫn sử dụng theo Vai trò (User Guide)

## 1. Khách tham dự (Công khai)
1. Truy cập trang chủ `/` để tìm kiếm và lọc sự kiện theo thời gian, địa điểm hoặc loại hình.
2. Nhấn **Xem chi tiết & Đăng ký** để xem đếm ngược, chương trình (Agenda), diễn giả, nhà tài trợ và bản đồ Google Maps.
3. Chọn hạng vé mong muốn, điền thông tin, tick đồng ý xử lý dữ liệu cá nhân (Nghị định 13/2023/NĐ-CP) và nhấn **Xác nhận Đăng ký**.
4. Nhận **Vé QR Boarding Pass** (có thể in PDF, lưu Apple/Google Wallet, thêm vào lịch `.ics` hoặc hủy đăng ký nếu bận).

## 2. Nhân sự Check-in (`STAFF`)
- Đăng nhập bằng tài khoản `STAFF` → hệ thống tự động điều hướng tới `/admin/checkin`.
- Chọn sự kiện được phân công, bật **Camera Quét QR** (hoặc nhập mã thủ công / tìm kiếm khách quên vé theo tên, email, SĐT).
- Phản hồi tức thì: **Xanh** (thành công + nút in thẻ đeo), **Vàng** (đã check-in), **Đỏ** (không hợp lệ).
- Khi mất mạng, hệ thống tự động lưu hàng đợi offline và đồng bộ lại khi có kết nối.

## 3. Người tổ chức sự kiện (`ORGANIZER`)
- Khởi tạo & chỉnh sửa sự kiện qua **Wizard 5 bước** tại `/admin/events` (upload ảnh bìa 16:9, soạn mô tả Markdown, kéo thả Agenda, quản lý loại vé & giá).
- Quản lý địa điểm tại `/admin/venues`, theo dõi phân công nhân sự tại `/admin/staff-assignments`.
- Xem Executive Dashboard (`/admin`), báo cáo chi tiết từng sự kiện (`/admin/reports/[id]`) và xuất **Excel / CSV / PDF**.
- Có quyền **Hoàn tác check-in** (bắt buộc nhập lý do).

## 4. Quản trị viên hệ thống (`ADMIN`)
- Toàn quyền của `ORGANIZER` trên tất cả sự kiện.
- Quản lý tài khoản người dùng (tạo mới, phân vai trò, khóa/mở khóa tài khoản) tại `/admin/users`.
- Truy vết, lọc, xem chi tiết diff và xuất CSV **Nhật ký Hệ thống (Audit Log)** tại `/admin/audit-logs`.
