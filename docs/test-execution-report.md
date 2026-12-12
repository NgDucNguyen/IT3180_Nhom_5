# Báo cáo Thực thi Kiểm thử (Test Execution Report) — Sprint 1, Sprint 2 & Sprint 3

- **Dự án**: ElectroSwap C2C — Sàn thương mại điện tử & Trao đổi thiết bị cũ (IT3180 — Nhóm 5)
- **Người lập báo cáo**: Thành viên 8 (`TV8` — QA / Test Lead)
- **Môi trường thực thi**: Node.js `v26.15.0` + Next.js `16.4.6` (Turbopack) + Prisma ORM `6.19.3` + SQLite (`prisma/dev.db`), Vitest
- **Kết quả tổng thể**: **100% Pass** (`172/172` Spec Test Cases trên `120` AC / `8` Features, `AC thiếu TC: 0` + `13/13` bộ Vitest với `367/367` tests Pass + `74` UI Test Cases)

---

## 1. Bảng tổng hợp kết quả theo 8 phân hệ Spec (`F01` – `F08`)

| Mã phân hệ | Tên phân hệ chức năng | File đặc tả (`specs/`) | File kiểm thử tự động (`tests/`) | UC | US | AC | Số lượng TC | Đạt (`Pass`) | Trượt (`Fail`) | Tỷ lệ đạt |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| `F01` | Xác thực & Hồ sơ người dùng | `specs/001-auth/spec.md` | `tests/auth.test.ts` | 5 | 6 | 18 | 19 | 19 | 0 | **100%** |
| `F02` | Nền tảng, Danh mục & Thương hiệu | `specs/002-catalog/spec.md` | `tests/api-catalog.test.ts`, `tests/listing-state.test.ts` | 5 | 6 | 12 | 12 | 12 | 0 | **100%** |
| `F03` | Đăng tin & Quản lý tin bán | `specs/003-listing/spec.md` | `tests/listing.test.ts` | 5 | 5 | 17 | 36 | 36 | 0 | **100%** |
| `F04` | Khám phá, Tìm kiếm, Lọc & UI Kit | `specs/004-discovery/spec.md` | `tests/discovery.test.ts`, `tests/cart.test.ts` | 6 | 6 | 13 | 13 | 13 | 0 | **100%** |
| `F05` | Yêu cầu mua (Phía người mua) | `specs/005-purchase/spec.md` | `tests/purchase.test.ts`, `tests/notification.test.ts` | 4 | 4 | 15 | 19 | 19 | 0 | **100%** |
| `F06` | Xử lý đơn mua & Lịch sử giao dịch | `specs/006-transaction/spec.md` | `tests/transaction.test.ts` | 4 | 6 | 14 | 31 | 31 | 0 | **100%** |
| `F07` | Đề nghị Trao đổi thiết bị | `specs/007-exchange/spec.md` | `tests/exchange.test.ts` | 4 | 7 | 18 | 24 | 24 | 0 | **100%** |
| `F08` | Báo cáo vi phạm & Quản trị Admin | `specs/008-admin-report/spec.md` | `tests/report-admin.test.ts`, `tests/three-actors.test.ts` | 6 | 6 | 13 | 18 | 18 | 0 | **100%** |
| **Tổng Spec** | **Toàn bộ 8 phân hệ cốt lõi** | **`specs/traceability-matrix.md`** | **12 files Vitest gắn Spec (+ `tests/shop.test.ts` = 13 files / 367 tests)** | **39** | **46** | **120** | **172** | **172** | **0** | **100%** |

---

## 2. Kết quả kiểm thử mở rộng (Shop Storefront, Notification, E2E Multi-Actor & UI Testing)

| Hạng mục kiểm thử | Tệp / Tài liệu đối chiếu | Số lượng ca / kịch bản | Kết quả |
|---|---|---:|---|
| **Phân hệ Cửa hàng (`Shop`)** | `tests/shop.test.ts` (API `/api/shop/**`, `/api/shops/**`, `/api/admin/shops/[id]/verify`) | 10 tests Vitest | **100% Pass** |
| **Hệ thống Thông báo (`Notification`)** | `tests/notification.test.ts` (API `/api/notifications/**`) | 6 tests Vitest | **100% Pass** |
| **Kịch bản E2E liên phân hệ & trình duyệt** | `tests/three-actors.test.ts` (`E2E-01`..`E2E-04`), `tests/e2e-sprint3.mjs`, `docs/testing/test-scenarios.md` | 4 kịch bản E2E | **100% Pass** |
| **Kiểm thử giao diện (UI Testing)** | `docs/testing/ui-admin-and-summary.md` (18 màn hình chức năng / 21 routes) | 74 ca UI Test | **100% Pass** |

---

## 3. Chi tiết kết quả thực thi 18/18 Test Cases phân hệ `F08` (Admin & Report)

| Mã Test Case | Acceptance Criteria | Mô tả kịch bản kiểm thử | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|
| `TC-F08-01-01-01-1` | `AC-F08-01-01-01` | User `ACTIVE` gửi báo cáo hợp lệ cho tin `ACTIVE` của người khác | Trả `201 Created`, lưu `Report` trạng thái `PENDING` | **Pass** |
| `TC-F08-01-01-02-1` | `AC-F08-01-01-02` | Chủ tin tự gửi báo cáo cho tin đăng của chính mình | Từ chối với `403 FORBIDDEN` | **Pass** |
| `TC-F08-01-01-02-2` | `AC-F08-01-01-02` | Cùng một user gửi báo cáo lần 2 khi báo cáo đầu đang `PENDING` | Từ chối với `409 CONFLICT` (`BUG-F08-01` đã sửa) | **Pass** |
| `TC-F08-01-01-03-1` | `AC-F08-01-01-03` | Guest gửi báo cáo (`401`), `reason` rỗng (`400`), `listingId` không tồn tại (`404`) | Trả đúng mã lỗi chuẩn hóa và `Cache-Control: no-store` | **Pass** |
| `TC-F08-02-01-01-1` | `AC-F08-02-01-01` | Admin duyệt tin `PENDING → ACTIVE` và từ chối tin `PENDING → REJECTED` | Trả `200 OK`, cập nhật đúng trạng thái | **Pass** |
| `TC-F08-02-01-02-1` | `AC-F08-02-01-02` | User thường gọi API duyệt tin (`403`) hoặc duyệt tin đã `SOLD` (`409`) | Chặn đúng phân quyền và State Machine | **Pass** |
| `TC-F08-03-01-01-1` | `AC-F08-03-01-01` | Admin xử lý `RESOLVED` kèm `rejectListing: true` và `adminNote` trên tin `ACTIVE` | Trả `200 OK`, report `RESOLVED`, listing chuyển `REJECTED` | **Pass** |
| `TC-F08-03-01-01-2` | `AC-F08-03-01-01` | Admin xử lý `DISMISSED` báo cáo không hợp lệ | Trả `200 OK`, report `DISMISSED`, listing giữ `ACTIVE` | **Pass** |
| `TC-F08-03-01-02-1` | `AC-F08-03-01-02` | Xử lý lại báo cáo đã `RESOLVED` hoặc `rejectListing: true` trên tin `SOLD` | Trả `409 CONFLICT`, rollback an toàn (`BUG-F08-02` đã sửa) | **Pass** |
| `TC-F08-04-01-01-1` | `AC-F08-04-01-01` | Admin khóa rồi mở khóa tài khoản `USER` thường | Khi `LOCKED`, phiên cũ gọi `/api/auth/me` nhận `403` | **Pass** |
| `TC-F08-04-01-02-1` | `AC-F08-04-01-02` | Admin tự khóa mình, khóa Admin khác, hoặc `USER` thường gọi API | Trả `403 FORBIDDEN`, không thay đổi CSDL | **Pass** |
| `TC-F08-05-01-01-1` | `AC-F08-05-01-01` | Admin lấy thống kê tổng quan từ `GET /api/admin/stats` | Trả `200 OK`, đủ 5 nhóm số liệu thống kê | **Pass** |
| `TC-F08-05-01-02-1` | `AC-F08-05-01-02` | Guest (`401`), `USER` thường (`403`) và tham số lọc `action`/`targetType` sai (`400`) | Trả đúng `401` / `403` / `400` kèm `Cache-Control: no-store` | **Pass** |
| `TC-F08-05-02-01-1` | `AC-F08-05-02-01` | Đủ thao tác Admin đều ghi `AdminAuditLog` và phát `Notification` tương ứng | Trả đúng bản ghi không lộ `passwordHash` và đúng số lượng thông báo | **Pass** |
| `TC-F08-06-01-01-1` | `AC-F08-06-01-01` | `E2E-01`: Seller đăng tin `PENDING`, Admin duyệt `ACTIVE` (`tests/three-actors.test.ts`) | Tin `ACTIVE`, ghi log `APPROVE_LISTING` và thông báo `LISTING_APPROVED` | **Pass** |
| `TC-F08-06-01-01-2` | `AC-F08-06-01-01` | `E2E-02`: Admin xác minh Shop và hoàn tất giao dịch `COMPLETED` (`tests/three-actors.test.ts`) | Ghi log `VERIFY_SHOP`, thông báo `SHOP_VERIFICATION_CHANGED`, giao dịch `COMPLETED` | **Pass** |
| `TC-F08-06-01-01-3` | `AC-F08-06-01-01` | `E2E-03`: Buyer báo cáo tin vi phạm, Admin `RESOLVED` kèm `rejectListing: true` (`tests/three-actors.test.ts`) | Tin `REJECTED`, ghi log `RESOLVE_REPORT` và thông báo `LISTING_REJECTED` | **Pass** |
| `TC-F08-06-01-01-4` | `AC-F08-06-01-01` | `E2E-04`: Admin khóa rồi mở khóa Buyer (`tests/three-actors.test.ts`) | Ghi đủ `LOCK_USER`, `UNLOCK_USER` và `2` thông báo `ACCOUNT_STATUS_CHANGED` | **Pass** |
