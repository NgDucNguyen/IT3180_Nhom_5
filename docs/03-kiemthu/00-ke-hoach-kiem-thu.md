# Giai đoạn 3: Kế hoạch Kiểm thử Tổng thể (Test Plan)

Tài liệu định nghĩa chiến lược kiểm thử, bảng Phân vùng tương đương (EP) và Phân tích giá trị biên (BVA), bộ dữ liệu kiểm thử chuẩn và Ma trận truy vết 2 chiều cho toàn bộ 26 Use Case của hệ thống **Elade**.

## 1. Nguyên tắc & Kỹ thuật Thiết kế Test Case

1. **Truy vết hai chiều:** Mọi Test Case đều gắn mã AC gốc trong `dac-ta.md` (đủ 5 loại: Happy Path, Alternative, Exception, Timeout, Conflict).
2. **Tính đơn nguyên:** Mỗi dòng Test Case kiểm tra đúng 1 kịch bản hoặc 1 điều kiện biên độc lập.
3. **Bảng Phân vùng tương đương (EP) & Phân tích giá trị biên (BVA):**

| Tham số kiểm tra | Biên dưới lỗi | Biên hợp lệ | Biên trên lỗi | Mã TC kiểm chứng |
| --- | --- | --- | --- | --- |
| Mật khẩu đăng ký / đổi | 7 ký tự | 8 .. 72 ký tự | Rỗng hoặc quá dài | `TC-01.1.3-1`, `TC-04.1.3-1` |
| Giá bán thiết bị | <= 0 VND | >= 1.000 VND | Số âm hoặc sai kiểu | `TC-07.1.3-1` |
| Số ảnh tải lên tin đăng | 0 ảnh (+30 điểm rủi ro) | 1 .. 5 ảnh, mỗi ảnh <= 5MB | 6 ảnh hoặc sai magic bytes | `TC-07.1.3-2`, `TC-07.1.3-3` |
| Điểm rủi ro kiểm duyệt Lớp 1 | - | 0 .. 29 (tự duyệt ACTIVE) | 30 .. 100 (giữ PENDING) | `TC-07.2.1`, `TC-07.2.2` |
| Ngưỡng hậu kiểm cộng đồng Lớp 2 | 1 .. 2 báo cáo | >= 3 báo cáo PENDING độc lập | Trùng người báo cáo (409) | `TC-23.1.1-1`, `TC-23.1.5-1` |
| Thời hạn giao dịch treo | < 7 ngày / < 72 giờ | >= 7 ngày / >= 72 giờ | Đã COMPLETED hoặc CANCELLED | `TC-19.2.1`, `TC-20.2.1` |
| Giãn cách nhắc đối tác | < 12 giờ (409) | >= 12 giờ (200) | - | `TC-19.2.2`, `TC-19.2.3` |
| Số sao đánh giá | 0 sao | 1 .. 5 sao | 6 sao hoặc số thập phân | `TC-14.2.1`, `TC-14.2.3` |
| Số thiết bị so sánh | 0 .. 1 máy | 2 .. 3 máy | 4 máy | `TC-11.1.1`, `TC-11.1.3` |

## 2. Các cấp độ kiểm thử & Kết quả chạy thực tế

| Cấp độ | Công cụ thực thi | Mục tiêu kiểm chứng | Kết quả ghi nhận (21/12/2026) |
| --- | --- | --- | --- |
| Unit & Pure Rule Test | Vitest (`npm.cmd run check`) | State Machine, Auto-Moderation, quy tắc giao dịch & so sánh | Đạt (18/18 tệp, 663/663 test pass (31.47s, 20/12/2026)
| API & Service Integration Test | Vitest + Prisma SQLite local | Mã HTTP, phân quyền, Same-Origin CSRF, DB transaction và AuditLog | Đạt (`report-admin.test.ts`: 17/17; `three-actors.test.ts`: 11/11) |
| Concurrency & Race Condition Test | Vitest (Promise.all) | Khóa đồng thời, hủy chéo và chống gửi trùng (409 CONFLICT) | Đạt |
| UI / UX Manual & Responsive Test | Trình duyệt Desktop & Mobile | Light/Dark Mode, biểu mẫu giữ dữ liệu khi lỗi, trạng thái rỗng SVG | Kiểm tra theo checklist UI |

## 3. Bộ Dữ liệu Kiểm thử Chuẩn (Test Seed Data)

| Tài khoản (Email) | Họ tên | Khu vực | Vai trò | Vai trò kiểm thử chính |
| --- | --- | --- | --- | --- |
| `admin@nhom5.vn` | Quản trị viên | Hà Nội | `ADMIN` | Kiểm duyệt tin, xử lý báo cáo, khóa tài khoản, hủy giao dịch treo |
| `mua@nhom5.vn` | Phạm Minh Mua | Hà Nội | `USER` | Lưu tin, gửi yêu cầu mua, trò chuyện, đánh giá |
| `an@nhom5.vn` | Nguyễn Văn An | Hà Nội | `USER` | Đăng bán và xử lý đơn mua hoặc trao đổi |
| `binh@nhom5.vn` | Trần Thị Bình | TP. Hồ Chí Minh | `USER` | Trao đổi chéo khu vực và kiểm thử xung đột đồng thời |
| `chi@nhom5.vn` | Lê Minh Chi | Đà Nẵng | `USER` | Kiểm thử báo cáo vi phạm và hậu kiểm Lớp 2 |

## 4. Ma trận Truy vết Tổng hợp (RTM — 26 Use Cases)

| Mã UC | Tên Use Case | Phụ trách | Tài liệu Test Case |
| --- | --- | :---: | --- |
| `UC-01` | Đăng ký tài khoản | TV1 | [test-cases.md](./use-cases/UC-01-dang-ky-tai-khoan/test-cases.md) |
| `UC-02` | Đăng nhập / Đăng xuất | TV1 | [test-cases.md](./use-cases/UC-02-dang-nhap-dang-xuat/test-cases.md) |
| `UC-03` | Cập nhật hồ sơ và ảnh | TV1 | [test-cases.md](./use-cases/UC-03-cap-nhat-ho-so-va-anh/test-cases.md) |
| `UC-04` | Đổi mật khẩu | TV1 | [test-cases.md](./use-cases/UC-04-doi-mat-khau/test-cases.md) |
| `UC-05` | Quản lý danh mục thiết bị | TV2 | [test-cases.md](./use-cases/UC-05-quan-ly-danh-muc-thiet-bi/test-cases.md) |
| `UC-06` | Quản lý thương hiệu | TV2 | [test-cases.md](./use-cases/UC-06-quan-ly-thuong-hieu/test-cases.md) |
| `UC-07` | Đăng tin thiết bị | TV3 | [test-cases.md](./use-cases/UC-07-dang-tin-thiet-bi/test-cases.md) |
| `UC-08` | Sửa và xóa tin đăng | TV3 | [test-cases.md](./use-cases/UC-08-sua-va-xoa-tin-dang/test-cases.md) |
| `UC-09` | Quản lý và ẩn hiện tin | TV3 | [test-cases.md](./use-cases/UC-09-quan-ly-va-an-hien-tin/test-cases.md) |
| `UC-10` | Khám phá, tìm kiếm, lọc tin | TV4 | [test-cases.md](./use-cases/UC-10-kham-pha-tim-kiem-loc-tin/test-cases.md) |
| `UC-11` | So sánh cấu hình thiết bị | TV4 | [test-cases.md](./use-cases/UC-11-so-sanh-cau-hinh-thiet-bi/test-cases.md) |
| `UC-12` | Lưu tin yêu thích | TV4 | [test-cases.md](./use-cases/UC-12-luu-tin-yeu-thich/test-cases.md) |
| `UC-13` | Trò chuyện trực tiếp | TV4 | [test-cases.md](./use-cases/UC-13-tro-chuyen-truc-tiep/test-cases.md) |
| `UC-14` | Xem hồ sơ công khai và đánh giá | TV4 | [test-cases.md](./use-cases/UC-14-xem-ho-so-cong-khai-va-danh-gia/test-cases.md) |
| `UC-15` | Gửi yêu cầu mua | TV5 | [test-cases.md](./use-cases/UC-15-gui-yeu-cau-mua/test-cases.md) |
| `UC-16` | Xem và hủy yêu cầu mua | TV5 | [test-cases.md](./use-cases/UC-16-xem-va-huy-yeu-cau-mua/test-cases.md) |
| `UC-17` | Quản lý thông báo | TV5 | [test-cases.md](./use-cases/UC-17-quan-ly-thong-bao/test-cases.md) |
| `UC-18` | Chấp nhận, từ chối yêu cầu mua | TV6 | [test-cases.md](./use-cases/UC-18-chap-nhan-tu-choi-yeu-cau-mua/test-cases.md) |
| `UC-19` | Xác nhận hoàn tất giao dịch 2 chiều | TV6 | [test-cases.md](./use-cases/UC-19-xac-nhan-hoan-tat-giao-dich-2-chieu/test-cases.md) |
| `UC-20` | Hủy giao dịch và xử lý treo | TV6 | [test-cases.md](./use-cases/UC-20-huy-giao-dich-va-xu-ly-treo/test-cases.md) |
| `UC-21` | Gửi và hủy đề nghị trao đổi | TV7 | [test-cases.md](./use-cases/UC-21-gui-va-huy-de-nghi-trao-doi/test-cases.md) |
| `UC-22` | Chấp nhận, từ chối đề nghị trao đổi | TV7 | [test-cases.md](./use-cases/UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/test-cases.md) |
| `UC-23` | Báo cáo tin đăng vi phạm | TV8 | [test-cases.md](./use-cases/UC-23-bao-cao-tin-dang-vi-pham/test-cases.md) |
| `UC-24` | Kiểm duyệt tin và xử lý báo cáo | TV8 | [test-cases.md](./use-cases/UC-24-kiem-duyet-tin-va-xu-ly-bao-cao/test-cases.md) |
| `UC-25` | Quản lý tài khoản và giao dịch treo | TV8 | [test-cases.md](./use-cases/UC-25-quan-ly-tai-khoan-va-giao-dich-treo/test-cases.md) |
| `UC-26` | Xem thống kê và nhật ký kiểm duyệt | TV8 | [test-cases.md](./use-cases/UC-26-xem-thong-ke-va-nhat-ky-kiem-duyet/test-cases.md) |

## 5. Tiêu chí Nghiệm thu (Exit Criteria)

1. `npm.cmd run check` (`npm.cmd run typecheck && npm.cmd run lint && npm.cmd run test`) đạt 100% Pass (đã ghi nhận **18/18 tệp, 675/675 test pass, 31.94s, 21/12/2026**).
2. Không phát sinh 2 giao dịch `IN_PROGRESS` trên cùng 1 tin đăng khi gọi đồng thời.
3. Toàn bộ 26 cặp `dac-ta.md` và `test-cases.md` truy vết khép kín và mọi biểu đồ Mermaid render sạch không lỗi cú pháp.
