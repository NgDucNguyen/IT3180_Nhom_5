# Kế hoạch Kiểm thử Tổng thể (Test Plan) — Sprint 1 & Sprint 2

- **Dự án**: ElectroSwap C2C — Sàn thương mại điện tử & Trao đổi thiết bị cũ (IT3180 — Nhóm 5)
- **Phụ trách**: Thành viên 8 (QA / Test Lead & Owner phân hệ F08 — Báo cáo vi phạm & Quản trị Admin)
- **Tài liệu truy vết 2 chiều**: [specs/traceability-matrix.md](../../specs/traceability-matrix.md) (tổng hợp 8 Feature · 29 UC · 34 US · 73 AC · 96 TC)

---

## 1. Mục tiêu kiểm thử

- Đảm bảo tính đúng đắn, an toàn dữ liệu và kiểm soát phân quyền cho toàn bộ 8 phân hệ nghiệp vụ từ Sprint 1 đến Sprint 2 (`F01` – `F08`).
- Kiểm tra chặt chẽ các quy tắc chuyển đổi trạng thái (State Machine) của tin đăng (`Listing`), yêu cầu mua (`PurchaseRequest`), đề nghị trao đổi (`ExchangeOffer`), giao dịch (`Transaction`) và báo cáo vi phạm (`Report`).
- Xác minh cơ chế bảo vệ chống tấn công CSRF (`assertSameOrigin`), xác thực phiên (`requireUser` / `requireAdmin`), chống tự thao tác trái phép và ngăn rò rỉ dữ liệu nhạy cảm (`passwordHash`).

---

## 2. Phạm vi kiểm thử theo phân hệ (8 Features — 96 Test Cases)

Toàn bộ danh sách Acceptance Criteria (`AC`) và Test Case (`TC`) được quản lý tập trung và đồng bộ tự động qua script `node scripts/trace-specs.mjs` tại [specs/traceability-matrix.md](../../specs/traceability-matrix.md):

| Feature | Phân hệ | File kiểm thử Vitest | Số TC | Trọng tâm kiểm thử |
|---|---|---|---:|---|
| `F01` | Xác thực & Hồ sơ người dùng | `tests/auth.test.ts` | 14 | Đăng ký, đăng nhập, khóa tài khoản (`LOCKED`), CSRF, cập nhật hồ sơ |
| `F02` | Nền tảng, Danh mục & Thương hiệu | `tests/api-catalog.test.ts`, `tests/listing-state.test.ts` | 9 | CRUD danh mục/thương hiệu Admin, State Machine chuyển trạng thái |
| `F03` | Đăng tin & Quản lý tin bán | `tests/listing.test.ts` | 9 | Tạo tin mặc định `PENDING`, sửa/ẩn tin, chống lách duyệt |
| `F04` | Khám phá, Tìm kiếm, Lọc & Giỏ hàng | `tests/discovery.test.ts`, `tests/cart.test.ts` | 8 | Tìm kiếm, bộ lọc đa tiêu chí, chỉ hiển thị tin `ACTIVE`, giỏ hàng |
| `F05` | Yêu cầu mua (Phía người mua) | `tests/purchase.test.ts` | 9 | Gửi yêu cầu mua, thương lượng giá, chặn mua trùng/tự mua, hủy đơn |
| `F06` | Xử lý đơn mua & Lịch sử giao dịch | `tests/transaction.test.ts` | 22 | Chấp nhận đơn (chống double-booking), xác nhận 2 chiều `PURCHASE`/`EXCHANGE` |
| `F07` | Đề nghị Trao đổi thiết bị | `tests/exchange.test.ts` | 14 | Đề nghị đổi ngang/bù tiền, khóa đồng thời 2 tin trong transaction |
| `F08` | Báo cáo vi phạm & Quản trị Admin | `tests/report-admin.test.ts` | 11 | Báo cáo tin vi phạm, duyệt/từ chối tin `PENDING`, xử lý báo cáo + gỡ tin, khóa/mở user |

---

## 3. Chiến lược kiểm thử & Quy tắc nghiệp vụ cốt lõi

1. **Kiểm thử tự động hóa API & Integration (Vitest + Prisma + SQLite):**
   - Mỗi test case được định danh duy nhất theo chuẩn `TC-Fxx-xx-xx-x [AC-Fxx-xx-xx]` để truy vết 1-1 với đặc tả trong `specs/*/spec.md`.
   - Mọi test suite tự khởi tạo dữ liệu cô lập với `randomUUID()` trong `beforeAll` và dọn dẹp sạch trong `afterAll`, không ảnh hưởng dữ liệu seed mẫu của nhóm.
2. **Kiểm thử luồng tích hợp liên phân hệ (End-to-End Flow):**
   - Kiểm thử luồng 3 tác nhân (`tests/three-actors.test.ts`): Người bán đăng tin (`PENDING`) $\rightarrow$ Admin duyệt (`ACTIVE`) $\rightarrow$ Người mua gửi yêu cầu mua/trao đổi $\rightarrow$ Hai bên xác nhận hoàn tất giao dịch.
3. **Quy tắc bảo mật & toàn vẹn giao dịch (`F08` — Admin & Report):**
   - Mọi endpoint `/api/admin/**` và `/api/reports` (GET) bắt buộc kiểm tra `requireAdmin(request)` (trả `401` nếu chưa đăng nhập, `403` nếu là `USER` thường).
   - Các thao tác ghi (`POST`, `PATCH`) bắt buộc kiểm tra `assertSameOrigin(request)`.
   - Chặn người dùng tự báo cáo tin đăng của chính mình (`403 FORBIDDEN`).
   - Khi Admin chọn `RESOLVED` kèm `rejectListing: true`, cập nhật trạng thái báo cáo và chuyển tin đăng sang `REJECTED` trong cùng một `prisma.$transaction`.
   - Chặn Admin tự khóa chính mình hoặc khóa tài khoản có quyền `ADMIN` khác (`403 FORBIDDEN`).

---

## 4. Môi trường & Lệnh thực thi kiểm thử

- **Môi trường**: Node.js + Next.js 16 (App Router) + Prisma ORM + SQLite local (`prisma/dev.db`), Vitest.
- **Tài khoản kiểm thử / Demo**:
  - Quản trị viên (Admin): `admin@nhom5.vn`
  - Người bán / Người mua mẫu: `an@nhom5.vn`, `mua@nhom5.vn`
- **Các lệnh kiểm tra chất lượng trước khi Merge PR**:
  ```bash
  npx vitest run
  node scripts/trace-specs.mjs
  npm run check
  npm run build