# Changelog

## [1.0.0] - 2026-11-20
### Added
- Chuyển đổi đồng bộ sang **PostgreSQL 16** + **Prisma Migrate** với dữ liệu mẫu chất lượng cao.
- Nâng cấp xác thực & RBAC: `/login` split-screen, Quên/Đặt lại mật khẩu (token 30 phút), chính sách mật khẩu mạnh, khóa tài khoản sau 5 lần sai, `src/lib/permissions.ts`, `src/proxy.ts`, trang 403 tùy biến.
- Nâng cấp quản trị sự kiện & địa điểm: Wizard 5 bước, upload & crop ảnh cover 16:9, trình soạn thảo Markdown, Agenda timeline kéo thả, Google Maps embed, phân trang & thao tác hàng loạt.
- Nâng cấp trải nghiệm công khai: Hero serif, tìm kiếm & lọc, sự kiện nổi bật, đếm ngược, SEO Open Graph + JSON-LD, email HTML thương hiệu nhúng QR inline, nhắc lịch 24h, vé Boarding Pass ký HMAC, chế độ Sáng/Tối.
- Nâng cấp Check-in QR: giao diện Tablet/Mobile, âm thanh & rung, chống race condition bằng transaction, tìm kiếm thủ công, hoàn tác có lý do, chế độ offline, in thẻ đeo.
- Nâng cấp Executive Dashboard & Báo cáo: 4 KPI có sparkline, 5 biểu đồ Recharts, truy vấn `groupBy`/`aggregate`, xuất Excel 2 sheet, CSV UTF-8 BOM, PDF.
- Nâng cấp Audit Log, Security Headers, Rate Limit (Upstash Redis/in-memory), Vitest, Playwright E2E, GitHub Actions CI, Docker Multi-stage & Caddy HTTPS.
