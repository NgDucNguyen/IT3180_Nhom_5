# Tasks Sprint 2: F05 — Yêu cầu mua phía người mua (TV5)

- **Feature**: `F05` · **Owner**: TV5 · **Branch**: `feat/tv5-sprint2-purchase`
- **Spec**: [spec.md](spec.md)
- **Vùng được phép sửa (AGENTS.md)**: `src/features/purchase/**`, `src/app/api/purchase-requests/route.ts`, `src/app/api/purchase-requests/[id]/cancel/**`, `src/app/buyer/requests/**`, `src/app/my-requests/**`, `docs/srs/module-tv5-purchase.md`, `tests/purchase.test.ts`, `specs/005-purchase/**`.

## Checklist Sprint 2

### Phase 1 — Service & Validation (`UC-F05-01`, `UC-F05-02`, `UC-F05-03`)
- [x] **T001** `[US-F05-01-01]` Tạo `src/features/purchase/validation.ts`: validate `listingId`, `offeredPrice` (số nguyên `0` hoặc `1..2147483647`), `message` (chuỗi tối đa 500 ký tự hoặc null).
- [x] **T002** `[US-F05-01-01]` Tạo `src/features/purchase/service.ts` — hàm tạo `PurchaseRequest` trong `prisma.$transaction`: kiểm tra tin tồn tại (`404`), không phải tin của chính mình (`403`), tin đang `ACTIVE` (`409`), chưa có yêu cầu `PENDING` của cùng buyer trên cùng tin (`409` — vẫn cho gửi lại nếu trước đó đã `CANCELLED`/`REJECTED`).
- [x] **T003** `[US-F05-02-01]` Hàm liệt kê `PurchaseRequest` của buyer hiện tại: hỗ trợ lọc `status` (`PENDING`/`ACCEPTED`/`REJECTED`/`CANCELLED`), phân trang `page`/`limit`, sắp xếp `createdAt desc`, `select` an toàn kèm thông tin `listing` và `seller` (tuyệt đối không lộ `passwordHash`).
- [x] **T004** `[US-F05-03-01]` Hàm hủy `PurchaseRequest`: kiểm tra tồn tại (`404`), ownership `buyerId === user.id` (`403`), gọi `assertPurchaseRequestTransition(status, CANCELLED)` (`409` nếu không còn `PENDING`).

### Phase 2 — API Route Handlers
- [x] **T005** `[US-F05-01-01]` `[US-F05-02-01]` Tạo `src/app/api/purchase-requests/route.ts` (`POST` trả `201`, `GET` trả `200 { data: { items, page, limit, total } }`), dùng `requireUser` (TV1) và `ok/fail/handleApiError` (TV2).
- [x] **T006** `[US-F05-03-01]` Tạo `src/app/api/purchase-requests/[id]/cancel/route.ts` (`PATCH` trả `200`), kiểm tra same-origin và `requireUser`.

### Phase 3 — Giao diện người mua
- [x] **T007** `[US-F05-02-01]` `[US-F05-03-01]` Xây dựng trang `src/app/buyer/requests/page.tsx` (và alias `/my-requests`): danh sách yêu cầu mua, bộ lọc `status`, phân trang, `StatusBadge`, `PriceText`, nút "Hủy yêu cầu" kèm `ConfirmDialog` từ `@/components/ui`.
- [x] **T008** `[US-F05-01-01]` Xây dựng component form/modal gửi yêu cầu mua trong `src/features/purchase/components/` sẵn sàng gắn vào Action Slot TV5 trên `/listings/[id]`.

### Phase 4 — Kiểm thử & Truy vết (`AC` → `TC`)
- [x] **T009** `[TC-F05-01-01-01-1]`..`[TC-F05-03-01-02-1]` Viết đầy đủ 9 test case trong `tests/purchase.test.ts`, mỗi `it(...)` bắt buộc gắn đúng mã `TC-F05-... [AC-F05-...]`, tự dọn dữ liệu test sau khi chạy.
- [x] **T010** `[F05]` Đổi trạng thái các TC trong `specs/005-purchase/spec.md` sang `Pass`, chạy `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`.
