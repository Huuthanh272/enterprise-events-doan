# ĐỀ CƯƠNG ĐỒ ÁN TỐT NGHIỆP

**Ngành Công nghệ thông tin**

## 1. THÔNG TIN CHUNG

| Mục | Nội dung |
| :--- | :--- |
| **Tên đề tài tiếng Việt** | Xây dựng Hệ thống Đăng ký và Quản lý Sự kiện Doanh nghiệp (Enterprise Events) |
| **Tên đề tài tiếng Anh** | Design and Implementation of an Enterprise Event Registration and Management System |
| **Sinh viên thực hiện** | `[Họ và tên – Mã sinh viên]` |
| **Lớp/Ngành** | `[Lớp – Công nghệ thông tin]` |
| **Giảng viên hướng dẫn** | `[Họ và tên, học hàm/học vị]` |
| **Thời gian thực hiện** | Từ ngày `[..../..../....]` đến ngày `[..../..../....]` |

## 2. LÝ DO CHỌN ĐỀ TÀI

Các doanh nghiệp thường xuyên tổ chức hội nghị, hội thảo và workshop với số lượng khách lớn. Để vận hành tốt, Ban tổ chức cần kiểm soát chặt sức chứa hội trường và hạn mức từng hạng vé, xử lý danh sách chờ khi có khách hủy, phát hành vé điện tử an toàn, điều phối nhân viên trực quầy và check-in nhanh tại cửa (kể cả khi mạng không ổn định), đồng thời có số liệu tổng hợp ngay sau sự kiện.

Đề tài xây dựng một hệ thống Web khép kín đáp ứng toàn bộ các nhu cầu trên. Kết quả mang lại lợi ích cho khách tham dự (đăng ký nhanh, vé QR tiện lợi), Ban tổ chức (giảm thao tác thủ công, chủ động điều phối), nhân viên trực quầy (check-in chính xác, chống vé giả và quét trùng) và doanh nghiệp (số liệu minh bạch, có nhật ký truy vết). Đề tài vừa có tính ứng dụng thực tế, vừa đặt ra các bài toán kỹ thuật đáng nghiên cứu như xử lý đồng thời, ký số chống giả mạo, phân quyền theo dữ liệu và hoạt động ngoại tuyến.

## 3. MỤC TIÊU ĐỀ TÀI

### 3.1. Mục tiêu tổng quát
Xây dựng hoàn chỉnh hệ thống Web quản lý trọn vòng đời sự kiện doanh nghiệp, từ tạo sự kiện, đăng ký và phát hành vé QR, phân công nhân sự đến check-in và báo cáo thống kê.

### 3.2. Mục tiêu cụ thể
- Khảo sát và phân tích quy trình tổ chức sự kiện doanh nghiệp, xác định yêu cầu của 4 nhóm người dùng.
- Thiết kế kiến trúc phân lớp, cơ sở dữ liệu và cơ chế phân quyền theo vai trò (RBAC) kết hợp kiểm tra quyền sở hữu dữ liệu.
- Xây dựng các chức năng: đăng ký kèm danh sách chờ tự động, vé QR ký số `HMAC-SHA256`, phân công nhân sự và thông báo, check-in bằng camera có hỗ trợ ngoại tuyến, Dashboard thống kê, xuất báo cáo và nhật ký hệ thống.
- Kiểm thử bằng kiểm thử đơn vị và kiểm thử đầu cuối, đánh giá theo các tiêu chí ở mục 8.

## 4. ĐỐI TƯỢNG VÀ PHẠM VI

### 4.1. Đối tượng nghiên cứu/đối tượng sử dụng
- **Đối tượng nghiên cứu:** quy trình tổ chức, đăng ký và check-in sự kiện doanh nghiệp; các kỹ thuật giao dịch cơ sở dữ liệu, ký số HMAC và phân quyền RBAC.
- **Đối tượng sử dụng:** Khách tham dự (không cần tài khoản), Người tổ chức sự kiện (`ORGANIZER`), Nhân viên trực check-in (`STAFF`), Quản trị viên (`ADMIN`).

### 4.2. Phạm vi đề tài
- **Phạm vi nghiệp vụ:** quản lý sự kiện, địa điểm, hạng vé; đăng ký và danh sách chờ; vé QR; phân công nhân sự và thông báo; check-in, in thẻ đeo, chứng nhận tham dự; Dashboard, xuất báo cáo Excel/CSV/PDF; quản lý tài khoản và nhật ký hệ thống.
- **Đối tượng người dùng:** quản trị viên, người tổ chức sự kiện, nhân viên trực check-in, khách tham dự.
- **Phạm vi dữ liệu:** dữ liệu mẫu tự xây dựng gồm 5 tài khoản nội bộ, 4 địa điểm, nhiều sự kiện, hạng vé và lượt đăng ký mô phỏng; dữ liệu cá nhân xử lý theo Nghị định 13/2023/NĐ-CP.
- **Phạm vi công nghệ:** ứng dụng Web Fullstack Next.js 16, TypeScript, PostgreSQL 16, Prisma ORM.
- **Nội dung chưa thực hiện:** chưa tích hợp cổng thanh toán trực tuyến (doanh thu tính theo vé xác nhận); chưa kết nối trực tiếp máy in nhiệt; chưa hỗ trợ mô hình nhiều doanh nghiệp dùng chung (multi-tenant).

## 5. PHƯƠNG PHÁP VÀ CÔNG NGHỆ DỰ KIẾN

### 5.1. Phương pháp thực hiện
- **Khảo sát tài liệu:** nghiên cứu tài liệu Next.js, Prisma/PostgreSQL, chuẩn HMAC và mô hình RBAC; tham khảo các nền tảng quản lý sự kiện hiện có.
- **Phân tích yêu cầu:** xác định chức năng theo từng vai trò, các tình huống thực tế tại hội trường (hết chỗ, khách hủy vé, quên vé, mất mạng, quét trùng).
- **Phân tích, thiết kế:** mô hình hóa bằng sơ đồ Use Case, sơ đồ tuần tự và sơ đồ thực thể liên kết (ERD).
- **Xây dựng sản phẩm:** phát triển theo từng phân hệ, mỗi phân hệ hoàn thành thì kiểm thử ngay.
- **Kiểm thử, đánh giá:** kiểm thử đơn vị cho quy tắc nghiệp vụ và bảo mật; kiểm thử đầu cuối cho luồng chính; đối chiếu kết quả với tiêu chí ở mục 8.

### 5.2. Công nghệ, công cụ dự kiến

| Hạng mục | Công nghệ/công cụ dự kiến | Mục đích sử dụng |
| :--- | :--- | :--- |
| Ngôn ngữ lập trình | TypeScript | Lập trình cả giao diện và máy chủ, kiểm soát kiểu dữ liệu |
| Cơ sở dữ liệu | PostgreSQL 16, Prisma ORM | Lưu trữ dữ liệu quan hệ, giao dịch chống xử lý trùng |
| Framework/nền tảng | Next.js 16, React 19, Tailwind CSS, NextAuth v5 | Xây dựng giao diện, API, xác thực và phân quyền |
| Thiết kế/kiểm thử | Draw.io, Vitest, Playwright, ESLint | Vẽ sơ đồ thiết kế, kiểm thử đơn vị, kiểm thử đầu cuối |
| Quản lý mã nguồn | Git/GitHub, Docker | Quản lý phiên bản, đóng gói triển khai |

Công nghệ có thể được điều chỉnh trong quá trình thực hiện sau khi thống nhất với giảng viên hướng dẫn.

## 6. NỘI DUNG THỰC HIỆN

- **Tìm hiểu cơ sở lý thuyết:** kiến trúc Next.js App Router, giao dịch ACID trong PostgreSQL, chữ ký số HMAC-SHA256, xác thực JWT, mô hình RBAC.
- **Khảo sát và phân tích yêu cầu:** quy trình của 4 nhóm người dùng, yêu cầu chức năng và phi chức năng (bảo mật, toàn vẹn dữ liệu, hoạt động khi mất mạng).
- **Thiết kế giải pháp:** kiến trúc 4 lớp (Proxy – Giao diện – API – Nghiệp vụ), CSDL 11 bảng, luồng đăng ký – danh sách chờ – check-in.
- **Xây dựng/triển khai:** cổng sự kiện công khai và vé QR; quản lý sự kiện (Wizard 5 bước), địa điểm, khách đăng ký; phân công nhân sự, email và chuông thông báo; trạm check-in; Dashboard, báo cáo, quản lý tài khoản, nhật ký hệ thống.
- **Kiểm thử/thực nghiệm:** kịch bản hết chỗ và đôn danh sách chờ, chống trùng email, vé QR bị sửa, 2 máy quét cùng một vé, check-in khi mất mạng, truy cập trái quyền.
- **Hoàn thiện sản phẩm và báo cáo:** sửa lỗi, tối ưu giao diện, viết báo cáo, tài liệu hướng dẫn và slide bảo vệ.

## 7. SẢN PHẨM DỰ KIẾN

- ☑ Báo cáo đồ án tốt nghiệp.
- ☑ Mã nguồn chương trình: dự án Next.js/TypeScript, bàn giao qua kho GitHub `[đường dẫn]`.
- ☑ Hệ thống/ứng dụng: Web Enterprise Events với 4 phân hệ người dùng, chạy được trên máy tính và thiết bị di động.
- ☑ Cơ sở dữ liệu: PostgreSQL 11 bảng kèm script tạo dữ liệu mẫu.
- ☑ Kết quả thực nghiệm/đánh giá: kết quả kiểm thử đơn vị, kiểm thử đầu cuối và bảng đối chiếu tiêu chí.
- ☑ Tài liệu hướng dẫn cài đặt và sử dụng.
- ☐ Sản phẩm khác: không.

## 8. TIÊU CHÍ ĐÁNH GIÁ KẾT QUẢ

1. **Đáp ứng chức năng:** 100% chức năng trong phạm vi (mục 4.2) hoạt động đúng; kiểm tra bằng kịch bản demo theo từng vai trò.
2. **Toàn vẹn dữ liệu:** không vượt sức chứa sự kiện và hạn mức hạng vé khi nhiều người đăng ký cùng lúc; mỗi vé chỉ check-in được 1 lần; kiểm tra bằng kiểm thử đơn vị và thử gửi yêu cầu đồng thời.
3. **Bảo mật:** vé QR bị sửa dù 1 ký tự đều bị từ chối; người dùng không truy cập được dữ liệu ngoài quyền; khóa tài khoản sau 5 lần đăng nhập sai; kiểm tra bằng kiểm thử đơn vị và kiểm thử đầu cuối.
4. **Độ tin cậy khi vận hành:** lượt check-in lúc mất mạng được lưu tạm và đồng bộ đầy đủ khi có mạng, không bị tính trùng; kiểm tra bằng cách ngắt mạng trên trình duyệt.
5. **Chất lượng mã nguồn:** đạt kiểm tra TypeScript và ESLint, toàn bộ test đạt.

## 9. KẾ HOẠCH THỰC HIỆN

| Tuần/giai đoạn | Nội dung công việc | Kết quả dự kiến | Xác nhận GVHD |
| :--- | :--- | :--- | :--- |
| Tuần 1 | Tìm hiểu đề tài, tài liệu Next.js, PostgreSQL, HMAC, RBAC | Danh mục tài liệu, mô tả vấn đề | |
| Tuần 2-3 | Khảo sát quy trình sự kiện, phân tích yêu cầu 4 vai trò | Tài liệu yêu cầu, sơ đồ Use Case | |
| Tuần 4-5 | Thiết kế kiến trúc, CSDL, luồng xử lý, giao diện | Sơ đồ ERD, sơ đồ tuần tự, bản thiết kế | |
| Tuần 6-7 | Xây dựng các phân hệ chức năng | Phiên bản hệ thống ban đầu | |
| Tuần 8 | Kiểm thử đơn vị, kiểm thử đầu cuối, sửa lỗi | Kết quả kiểm thử | |
| Tuần 9 | Hoàn thiện sản phẩm, viết báo cáo và tài liệu hướng dẫn | Báo cáo, sản phẩm hoàn chỉnh | |
| Tuần 10 | Chuẩn bị slide, kịch bản demo và bảo vệ | Slide, kịch bản trình bày | |

## 10. DỰ KIẾN BỐ CỤC BÁO CÁO

- **Chương 1. Giới thiệu đề tài:** bối cảnh, lý do chọn đề tài, mục tiêu, đối tượng, phạm vi, phương pháp và bố cục báo cáo.
- **Chương 2. Cơ sở lý thuyết và các công trình liên quan:** Next.js, PostgreSQL và Prisma, giao dịch ACID, HMAC-SHA256, JWT và RBAC; các nền tảng quản lý sự kiện hiện có.
- **Chương 3. Phân tích và thiết kế hệ thống:** yêu cầu theo vai trò, sơ đồ Use Case, sơ đồ tuần tự, kiến trúc 4 lớp, thiết kế CSDL, thiết kế giao diện.
- **Chương 4. Xây dựng và triển khai:** cài đặt các phân hệ chức năng, kịch bản kiểm thử, đóng gói triển khai.
- **Chương 5. Đánh giá kết quả và kết luận:** kết quả đạt được, hạn chế, hướng phát triển (thanh toán trực tuyến, multi-tenant, máy in nhiệt) và kết luận.

## 11. TÀI LIỆU THAM KHẢO DỰ KIẾN

1. Vercel, “Next.js Documentation,” https://nextjs.org/docs, truy cập `[ngày]`.
2. Prisma Data, “Prisma ORM Documentation,” https://www.prisma.io/docs, truy cập `[ngày]`.
3. The PostgreSQL Global Development Group, “PostgreSQL 16 Documentation – Concurrency Control,” https://www.postgresql.org/docs/16/mvcc.html, truy cập `[ngày]`.
4. H. Krawczyk, M. Bellare, R. Canetti, “HMAC: Keyed-Hashing for Message Authentication,” RFC 2104, IETF, 1997.
5. D. F. Ferraiolo, R. Sandhu và cộng sự, “Proposed NIST Standard for Role-Based Access Control,” ACM Transactions on Information and System Security, 2001.
6. Chính phủ Việt Nam, “Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân,” 2023.

## 12. CAM KẾT VỀ HỌC THUẬT VÀ VIỆC SỬ DỤNG CÔNG CỤ AI

Sinh viên cam kết nội dung đề cương và đồ án được thực hiện trung thực, có trích dẫn đầy đủ các nguồn tài liệu đã sử dụng. Trong quá trình thực hiện, sinh viên có sử dụng công cụ AI `[Tên công cụ]` để hỗ trợ `[ví dụ: gợi ý mã nguồn, rà soát lỗi, soạn thảo tài liệu]`; sinh viên chịu trách nhiệm kiểm tra độ chính xác, bản quyền và tính bảo mật của mọi nội dung đưa vào sản phẩm.

&nbsp;

| GIẢNG VIÊN HƯỚNG DẪN | SINH VIÊN THỰC HIỆN |
| :---: | :---: |
| (Ký và ghi rõ họ tên) | (Ký và ghi rõ họ tên) |
