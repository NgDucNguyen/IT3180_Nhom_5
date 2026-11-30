# Tasks Sprint 2: F06 — Xử lý đơn mua & Lịch sử giao dịch (TV6)

- **Feature**: `F06` · **Owner**: TV6 · **Branch**: `feat/tv6-sprint2-exchange-txn`
- **Spec**: [spec.md](spec.md)
- **Vùng được phép sửa (AGENTS.md)**: `src/features/transaction/**`, `src/app/api/transactions/**`, `src/app/transactions/**`, `src/app/my-transactions/**`, `src/app/api/purchase-requests/[id]/accept/**`, `src/app/api/purchase-requests/[id]/reject/**`, `docs/srs/module-tv6-transaction.md`, `tests/transaction.test.ts`, `specs/006-transaction/**`.

## Checklist Sprint 2

### Phase 1 — Mở rộng luồng Xác nhận & Hủy cho Giao dịch `EXCHANGE` (`US-F06-03-03`)
- [x] **T001** `[US-F06-03-03]` Cập nhật service confirm trong `src/features/transaction/`: hỗ trợ `type === "EXCHANGE"` — khi `buyerConfirmed && sellerConfirmed`, trong cùng `prisma.$transaction`, chuyển `Transaction` → `COMPLETED` (set `completedAt`) và chuyển đồng thời cả `listingId` lẫn `secondaryListingId` sang `EXCHANGED` qua `assertListingTransition`.
- [x] **T002** `[US-F06-03-03]` Cập nhật service cancel trong `src/features/transaction/`: hỗ trợ `type === "EXCHANGE"` — khi một bên hủy, trong cùng `prisma.$transaction`, chuyển `Transaction` → `CANCELLED` và mở khóa đồng thời cả `listingId` lẫn `secondaryListingId` từ `IN_TRANSACTION` về `ACTIVE`.

### Phase 2 — Giao diện Lịch sử giao dịch & Xử lý đơn mua
- [x] **T003** `[UC-F06-01]` `[UC-F06-03]` Hoàn thiện UI `src/app/transactions/page.tsx` (và alias `/my-transactions`): hiển thị cả giao dịch `PURCHASE` và `EXCHANGE` (kèm thiết bị thứ 2 nếu là trao đổi), nút Xác nhận / Hủy có `ConfirmDialog`, trạng thái xác nhận của 2 bên.

### Phase 3 — Kiểm thử & Truy vết (`AC` → `TC`)
- [x] **T004** `[TC-F06-03-03-01-1]` `[AC-F06-03-03-01]` Viết test Vitest hoàn tất giao dịch `EXCHANGE` chuyển cả 2 thiết bị sang `EXCHANGED` trong `tests/transaction.test.ts`.
- [x] **T005** `[TC-F06-03-03-02-1]` `[AC-F06-03-03-02]` Viết test Vitest hủy giao dịch `EXCHANGE` mở khóa cả 2 thiết bị về `ACTIVE` trong `tests/transaction.test.ts`.
- [x] **T006** `[F06]` Gắn mã `TC-F06-... [AC-F06-...]` vào toàn bộ `it(...)` trong `tests/transaction.test.ts` khớp 100% với `specs/006-transaction/spec.md`.
- [x] **T007** `[F06]` Đổi trạng thái các TC trong `specs/006-transaction/spec.md` sang `Pass`, chạy `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`.
