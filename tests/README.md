# Bộ Kiểm thử Tự động (Vitest & E2E) — ElectroSwap C2C

Thư mục `tests/` chứa toàn bộ các bộ kiểm thử đơn vị (Unit), kiểm thử tích hợp API + Prisma/SQLite (Integration), kiểm thử luồng khép kín nhiều tác nhân và script kiểm tra khói E2E cho phiên bản V2.

## 1. Danh sách 18 file kiểm thử Vitest

| STT | File kiểm thử | Phân hệ | Nội dung kiểm thử chính |
|---:|---|---|---|
| 1 | `tests/admin-seed.test.ts` | Admin Seed | Kiểm tra khởi tạo dữ liệu quản trị viên mẫu và tính idempotent |
| 2 | `tests/api-catalog.test.ts` | Catalog (`UC-05..06`) | Truy vấn danh mục/thương hiệu công khai và CRUD/gộp phía Admin |
| 3 | `tests/auth.test.ts` | Auth & Profile (`UC-01..04`) | Đăng ký, đăng nhập, phiên JWT `httpOnly`, khóa tài khoản `LOCKED`, đổi mật khẩu, chống leo thang quyền `ADMIN` |
| 4 | `tests/auto-moderation.test.ts` | Moderation (`UC-24`) | Cơ chế chấm điểm rủi ro và tự động gắn cờ/duyệt tin đăng |
| 5 | `tests/cart.test.ts` | Saved / Cart (`UC-12`) | Thêm/xóa tin đã lưu, chặn thêm tin của chính mình hoặc tin không `ACTIVE` |
| 6 | `tests/chat.test.ts` | Chat (`UC-13`) | Hội thoại, gửi/nhận tin nhắn, đánh dấu đã đọc và phân quyền thành viên |
| 7 | `tests/discovery.test.ts` | Discovery (`UC-10..11`) | Tìm kiếm từ khóa, lọc đa tiêu chí, phân trang, chỉ hiển thị tin `ACTIVE` |
| 8 | `tests/exchange.test.ts` | Exchange (`UC-21..22`) | Đề nghị trao đổi 2 thiết bị (đổi ngang / kèm tiền bù), khóa đồng thời 2 tin trong transaction |
| 9 | `tests/listing-state.test.ts` | Listing State Machine | Kiểm thử hộp trắng bảng chuyển trạng thái `assertListingTransition` và `canTransitionListing` |
| 10 | `tests/listing.test.ts` | Listing (`UC-07..09`) | Đăng tin, lọc tin cá nhân, ẩn/hiện/sửa tin và tải ảnh |
| 11 | `tests/notification.test.ts` | Notification (`UC-17`) | Truy vấn thông báo, đánh dấu đã đọc đơn lẻ và toàn bộ |
| 12 | `tests/purchase.test.ts` | Purchase (`UC-18..19`) | Gửi yêu cầu mua, thương lượng giá, hủy/chấp nhận/từ chối yêu cầu |
| 13 | `tests/report-admin.test.ts` | Report & Admin (`UC-23..26`) | Báo cáo vi phạm, duyệt/từ chối tin, xử lý báo cáo + gỡ tin, khóa/mở user, audit log và thống kê |
| 14 | `tests/review.test.ts` | Review (`UC-14`) | Đánh giá sau giao dịch hoàn tất và tính điểm uy tín |
| 15 | `tests/shop.test.ts` | Hồ sơ thành viên (tương thích ngược) | Kiểm thử API `/api/shop/*` và `/api/shops/*` còn giữ tương thích với V2 |
| 16 | `tests/three-actors.test.ts` | E2E Multi-Actor | Kịch bản tích hợp liên phân hệ khép kín giữa `Seller` ↔ `Admin` ↔ `Buyer` |
| 17 | `tests/transaction-routes.test.ts` | Transaction Routes (`UC-20`) | Kiểm thử các API route xác nhận, hủy, tranh chấp và nhắc nhở giao dịch |
| 18 | `tests/transaction.test.ts` | Transaction (`UC-20`) | Chấp nhận đơn chống tranh chấp (double-booking), xác nhận 2 chiều và hủy giao dịch treo |

## 2. File hỗ trợ và script kiểm tra E2E / trình duyệt

- `tests/global-setup.ts`: thiết lập môi trường dữ liệu trước khi chạy Vitest.
- `tests/e2e-v2.mjs`: kiểm tra khói (smoke check) các route chính và RBAC cơ bản trên server local.
- `tests/listing-browser-rebuild-check.mjs`: script kiểm tra giao diện danh sách/tin đăng trên trình duyệt.
- `tests/purchase-browser/`: script kiểm tra giao diện luồng yêu cầu mua trên trình duyệt.

## 3. Lệnh chạy kiểm thử

- Chạy kiểm tra đầy đủ (TypeScript + ESLint + Vitest):
  ```powershell
  npm.cmd run check
  ```
- Chạy riêng từng bước:
  ```powershell
  npm.cmd run typecheck
  npm.cmd run lint
  npm.cmd run test
  ```
- Chạy E2E V2 smoke check (`tests/e2e-v2.mjs`):
  1. Khởi động ứng dụng ở local (`npm.cmd run dev` hoặc `npm.cmd run start`).
  2. Chạy script:
     ```powershell
     $env:BASE_URL="http://127.0.0.1:3000"
     node tests/e2e-v2.mjs
     ```

## 4. Quy tắc viết Test

- Mỗi test đều tự sinh dữ liệu cô lập bằng `randomUUID()` và dọn sạch bản ghi trong `afterAll` để không làm bẩn database test.
- Test tự động (Vitest / ESLint / TypeScript) xanh **không thay thế** kiểm thử giao diện (UI) thủ công trên trình duyệt.
