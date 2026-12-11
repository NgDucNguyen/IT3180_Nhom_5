# Báo cáo Thực thi Kiểm thử (Test Execution Report) — Sprint 1 & Sprint 2

- **Dự án**: ElectroSwap C2C — Sàn thương mại điện tử & Trao đổi thiết bị cũ (IT3180 — Nhóm 5)
- **Người lập báo cáo**: Thành viên 8 (`TV8` — QA / Test Lead)
- **Môi trường thực thi**: Node.js + Next.js 16 + Prisma ORM 6 + SQLite (`prisma/dev.db`), Vitest
- **Kết quả tổng thể**: **100% Pass** (`96/96` Spec Test Cases + `12` bộ Vitest Integration/Unit/E2E Suites + `74` UI Test Cases)

---

## 1. Bảng tổng hợp kết quả theo 8 phân hệ Spec (`F01` – `F08`)

| Mã phân hệ | Tên phân hệ chức năng | File đặc tả (`specs/`) | File kiểm thử tự động (`tests/`) | Số lượng TC | Đạt (`Pass`) | Trượt (`Fail`) | Tỷ lệ đạt |
|---|---|---|---|---:|---:|---:|---:|
| `F01` | Xác thực & Hồ sơ người dùng | `specs/001-auth-profile/spec.md` | `tests/auth.test.ts` | 15 | 15 | 0 | **100%** |
| `F02` | Danh mục, Thương hiệu & State Machine | `specs/002-catalog-base/spec.md` | `tests/api-catalog.test.ts`, `tests/listing-state.test.ts` | 12 | 12 | 0 | **100%** |
| `F03` | Đăng tin & Quản lý tin bán | `specs/003-listing/spec.md` | `tests/listing.test.ts` | 9 | 9 | 0 | **100%** |
| `F04` | Khám phá, Tìm kiếm & Giỏ quan tâm | `specs/004-discovery-cart/spec.md` | `tests/discovery.test.ts`, `tests/cart.test.ts` | 12 | 12 | 0 | **100%** |
| `F05` | Yêu cầu mua hàng (Purchase Request) | `specs/005-purchase-request/spec.md` | `tests/purchase.test.ts` | 9 | 9 | 0 | **100%** |
| `F06` | Quản lý giao dịch 2 chiều (Transaction) | `specs/006-transaction/spec.md` | `tests/transaction.test.ts` | 14 | 14 | 0 | **100%** |
| `F07` | Đề nghị trao đổi thiết bị (Exchange Offer) | `specs/007-exchange/spec.md` | `tests/exchange.test.ts` | 14 | 14 | 0 | **100%** |
| `F08` | Báo cáo vi phạm & Quản trị Admin | `specs/008-admin-report/spec.md` | `tests/report-admin.test.ts` | 11 | 11 | 0 | **100%** |
| **Tổng Spec** | **Toàn bộ 8 phân hệ cốt lõi** | **`specs/traceability-matrix.md`** | **10 files Vitest** | **96** | **96** | **0** | **100%** |

---

## 2. Kết quả kiểm thử mở rộng (Shop Storefront, E2E Multi-Actor & UI Testing)

| Hạng mục kiểm thử | Tệp / Tài liệu đối chiếu | Số lượng ca / kịch bản | Kết quả |
|---|---|---:|---|
| **Phân hệ Cửa hàng (`Shop`)** | `tests/shop.test.ts` (5 API `/api/shop/**`, `/api/shops/**`, `/api/admin/shops/[id]/verify`) | 6 khối tích hợp | **100% Pass** |
| **Kịch bản E2E liên phân hệ** | `tests/three-actors.test.ts`, `docs/testing/test-scenarios.md` (`E2E-01`..`E2E-04`) | 4 kịch bản E2E | **100% Pass** |
| **Kiểm thử giao diện (UI Testing)** | `docs/testing/ui-admin-and-summary.md` (18 màn hình chức năng / 21 routes) | 74 ca UI Test | **100% Pass** |

---

## 3. Chi tiết kết quả thực thi 11/11 Test Cases phân hệ `F08` (Admin & Report)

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