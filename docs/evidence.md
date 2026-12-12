# Hồ sơ Bằng chứng Kiểm thử (Test Evidence) — ElectroSwap C2C

- **Dự án**: ElectroSwap C2C (IT3180 — Nhóm 5)
- **Người tổng hợp**: Thành viên 8 (`TV8` — QA / Test Lead)

---

## 1. Bằng chứng Kiểm thử Tự động & Kiểm tra Chất lượng Mã nguồn

### 1.1. Kết quả chạy bộ kiểm thử tự động (`npx vitest run` & `tests/e2e-sprint3.mjs`)
- **Tổng số bộ kiểm thử (Test Files)**: `12 passed (12)`
  - `tests/auth.test.ts` — Pass
  - `tests/api-catalog.test.ts` — Pass
  - `tests/listing-state.test.ts` — Pass
  - `tests/listing.test.ts` — Pass
  - `tests/discovery.test.ts` — Pass
  - `tests/cart.test.ts` — Pass
  - `tests/shop.test.ts` — Pass
  - `tests/purchase.test.ts` — Pass
  - `tests/transaction.test.ts` — Pass
  - `tests/exchange.test.ts` — Pass
  - `tests/report-admin.test.ts` — Pass (`14/14` ca kiểm thử F08 `UC-F08-01`..`UC-F08-05`, bao gồm lọc `audit-logs` `400`, `AdminAuditLog` không lộ `passwordHash` và `Notification`)
  - `tests/three-actors.test.ts` — Pass (`7` khối tích hợp 3 tác nhân + `4` ca `TC-F08-06-01-01-1`..`TC-F08-06-01-01-4` cho `E2E-01`..`E2E-04` kèm `AdminAuditLog` và `Notification`)
- **Script E2E trình duyệt (`tests/e2e-sprint3.mjs`)**: Dùng driver ngoài `PLAYWRIGHT_MODULE || "playwright-core"` (không thêm dependency vào `package.json`), xác minh `401` (`Cache-Control: no-store`) với Guest, `403` với Buyer, cấu trúc JSON `/api/admin/stats` (gồm `HIDDEN`, `IN_TRANSACTION`), `400` với `action=INVALID_ACTION`, `/api/admin/audit-logs` không lộ `passwordHash`, nhãn `Đang ẩn (HIDDEN)` / `Đang giao dịch (IN_TRANSACTION)` và tab **Nhật ký kiểm duyệt** trên `/admin`.

### 1.2. Kết quả đồng bộ Ma trận Truy vết (`node scripts/trace-specs.mjs`)
- Tệp kết quả: [specs/traceability-matrix.md](../specs/traceability-matrix.md)
- Tổng hợp: **8/8 phân hệ (`F01`–`F08`)** liên kết đầy đủ `Use Case → User Story → Acceptance Criteria → Test Case` với tỷ lệ bao phủ **103/103 (100%)**.

### 1.3. Kết quả kiểm tra kiểu tĩnh & đóng gói (`npm run check` & `npm run build`)
- `npm run check` (`tsc --noEmit`): `0 errors` trên toàn bộ thư mục `src/` và `tests/`.
- `npm run build` (`next build`): Biên dịch thành công toàn bộ 21 trang UI tĩnh/động và 46 API Route Handlers.

---

## 2. Danh mục Ảnh chụp Màn hình & Bằng chứng Giao diện theo Phân hệ

| Phân hệ | Đường dẫn lưu trữ bằng chứng trong Repo | Nội dung ghi nhận |
|---|---|---|
| `F01` Auth & Profile | `docs/testing/ui-auth-profile.md` | Giao diện đăng nhập điền nhanh 5 tài khoản demo, thông báo khóa tài khoản `LOCKED`, cập nhật hồ sơ `/profile` |
| `F03` Listing | `src/features/listing/evidence/` | Màn hình tạo tin `/listings/create`, quản lý tin `/seller/listings`, trạng thái `PENDING` sau khi chỉnh sửa |
| `F04` & `Shop` | `docs/screenshots/discovery-shop/`, `docs/ui/wireframes-and-screens.md` | Trang chủ, bộ lọc `/listings`, chi tiết tin 3 Action Slots, giỏ quan tâm `/cart`, gian hàng `/shops/[slug]` |
| `F05` Purchase | `docs/screenshots/purchase/`, `docs/testing/ui-purchase.md` | Modal gửi yêu cầu mua, danh sách đơn mua `/buyer/requests` và thao tác hủy đơn |
| `F06` Transaction | `docs/screenshots/transaction/`, `docs/testing/ui-transaction.md` | Giao diện xác nhận hoàn tất giao dịch 2 chiều `/transactions` |
| `F07` Exchange | `specs/007-exchange/screenshots/` | `exchange-modal.png` (chọn máy đổi + tiền bù), `exchanges-mobile.png` (giao diện responsive) |
| `F08` Admin & Report | `docs/testing/ui-admin-and-summary.md` | Modal báo cáo vi phạm trên `/listings/[id]`, giao diện quản trị `/admin` (Duyệt tin, Báo cáo, Người dùng, Shop Uy Tín, thống kê `HIDDEN`/`IN_TRANSACTION` và tab **Nhật ký kiểm duyệt**) |

---

## 3. Dữ liệu Seed chuẩn hóa phục vụ tái hiện kiểm thử (`prisma/seed.ts`)

- **5 tài khoản mẫu (Mật khẩu: `123456`)**: `admin@nhom5.vn` (`ADMIN`), `an@nhom5.vn` (`SELLER` — Shop Uy Tín), `binh@nhom5.vn` (`SELLER`), `chi@nhom5.vn` (`SELLER`), `mua@nhom5.vn` (`USER`).
- **5 danh mục & 6 thương hiệu**: Đầy đủ dữ liệu mẫu để tái hiện ngay mọi ca kiểm thử mà không cần nhập liệu thủ công từ đầu.