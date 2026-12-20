# Bộ Kiểm thử Tự động (Vitest Test Suites) — ElectroSwap C2C

Thư mục `tests/` chứa toàn bộ các bộ kiểm thử đơn vị (Unit), kiểm thử tích hợp API + Prisma/SQLite (Integration) và kiểm thử luồng khép kín nhiều tác nhân (E2E).

## 1. Danh sách 12 file kiểm thử

| STT | File kiểm thử | Phân hệ | Nội dung kiểm thử chính |
|---:|---|---|---|
| 1 | `tests/auth.test.ts` | `F01` Auth & Profile | Đăng ký, đăng nhập, phiên JWT `httpOnly`, khóa tài khoản `LOCKED`, chống CSRF & leo thang quyền `ADMIN` |
| 2 | `tests/api-catalog.test.ts` | `F02` Catalog | Truy vấn danh mục/thương hiệu công khai và CRUD danh mục/thương hiệu phía Admin |
| 3 | `tests/listing-state.test.ts` | `F02` State Machine | Kiểm thử hộp trắng toàn bộ bảng chuyển trạng thái `assertListingTransition` và `canTransitionListing` |
| 4 | `tests/listing.test.ts` | `F03` Listing | Đăng tin mặc định `PENDING`, lọc tin cá nhân, ẩn/hiện tin, sửa tin `HIDDEN`/`ACTIVE`/`REJECTED` quay về `PENDING` |
| 5 | `tests/discovery.test.ts` | `F04` Discovery | Tìm kiếm từ khóa, lọc đa tiêu chí, phân trang, chỉ hiển thị tin `ACTIVE` |
| 6 | `tests/cart.test.ts` | `F04` Cart | Thêm/xóa giỏ quan tâm, chặn thêm tin của chính mình hoặc tin không `ACTIVE` |
| 7 | `tests/shop.test.ts` | `Shop` Storefront | Nâng cấp `USER → SELLER`, cập nhật hồ sơ Shop, xem gian hàng công khai, Admin gắn/gỡ huy hiệu Shop Uy Tín |
| 8 | `tests/purchase.test.ts` | `F05` Purchase | Gửi yêu cầu mua, thương lượng giá, hủy yêu cầu, chặn tự mua và chặn gửi trùng `PENDING` |
| 9 | `tests/transaction.test.ts` | `F06` Transaction | Chấp nhận đơn chống tranh chấp (double-booking), xác nhận hoàn tất 2 chiều và hủy giao dịch |
| 10 | `tests/exchange.test.ts` | `F07` Exchange | Đề nghị trao đổi 2 thiết bị (đổi ngang / kèm tiền bù), khóa đồng thời 2 tin trong transaction |
| 11 | `tests/report-admin.test.ts` | `F08` Report & Admin | Báo cáo vi phạm (chặn tự báo cáo & trùng `PENDING`), duyệt/từ chối tin, xử lý báo cáo + gỡ tin, khóa/mở user |
| 12 | `tests/three-actors.test.ts` | `E2E` Multi-Actor | Kịch bản tích hợp liên phân hệ khép kín giữa `Seller` ↔ `Admin` ↔ `Buyer` |

## 2. Quy tắc viết Test & Truy vết

- Mỗi khối `it("TC-Fxx-xx-xx-xx-x [AC-Fxx-xx-xx-xx]: ...")` đều gắn đúng mã Test Case và Acceptance Criteria tương ứng trong `specs/*/spec.md`.
- Mọi test đều tự sinh dữ liệu cô lập bằng `randomUUID()` và dọn sạch bản ghi trong `afterAll` để không làm bẩn `prisma/dev.db`.
- Chạy lệnh `npx vitest run` để thực thi toàn bộ test suite và `node scripts/trace-specs.mjs` để cập nhật `specs/traceability-matrix.md`.
## E2E V2 Smoke Check (`tests/e2e-v2.mjs`)

1. Khởi động ứng dụng ở local (`npm.cmd run dev` hoặc `npm.cmd run start`).
2. Chạy kiểm tra khói các route & RBAC cơ bản:
   ```powershell
   $env:BASE_URL="http://127.0.0.1:3000"
   node tests/e2e-v2.mjs
   ```
