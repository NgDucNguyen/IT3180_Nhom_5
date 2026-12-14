# Tasks F05 — Yêu cầu mua và thông báo cá nhân (TV5)

- **Feature**: `F05` · **Owner**: TV5 · **Branch**: `feat/tv5-sprint3-notifications`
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

## Checklist Sprint 3

- **Nhánh**: feat/tv5-sprint3-notifications
- **Use Case**: UC-F05-04
- **User Story**: US-F05-04-01
- **Vùng bổ sung**: src/features/notification/**, src/app/api/notifications/**, tests/notification.test.ts

### Phase 1 — Đặc tả

- [x] **T011** Cập nhật spec.md với UC-F05-04, US, AC, TC, hợp đồng API và bảng truy vết Sprint 3.

### Phase 2 — API thông báo

- [x] **T012** Tạo src/features/notification/service.ts và errors.ts, triển khai danh sách cá nhân có phân trang, unreadOnly, unreadCount và select tường minh.
- [x] **T013** Tạo GET src/app/api/notifications/route.ts, xác thực bằng requireUser, mặc định page=1 và limit=10, trả đúng hợp đồng.
- [x] **T014** Tạo PATCH src/app/api/notifications/[id]/read/route.ts, kiểm tra tồn tại và quyền sở hữu, hỗ trợ gọi lại an toàn.
- [x] **T015** Tạo PATCH src/app/api/notifications/read-all/route.ts, chỉ cập nhật thông báo chưa đọc của người đang đăng nhập và trả updatedCount.

### Phase 3 — Phát thông báo mua hàng

- [x] **T016** Tích hợp createNotification với tx khi tạo yêu cầu mua, gửi PURCHASE_REQUEST_RECEIVED cho chủ tin với link /transactions.
- [x] **T017** Tích hợp createNotification với tx khi hủy yêu cầu mua thành công, gửi PURCHASE_REQUEST_CANCELLED cho chủ tin với link /transactions.

### Phase 4 — Kiểm thử và bàn giao

- [x] **T018** Viết tests/notification.test.ts và bổ sung tests/purchase.test.ts theo 10 TC Sprint 3. Gắn đúng TC-F05-04-... [AC-F05-04-...], kiểm tra rollback và tự dọn dữ liệu test.
- [ ] **T019** Chạy npm run check, npm run build và node scripts/trace-specs.mjs. Cập nhật TC đã đạt sang Pass và kiểm tra tích hợp API với NotificationBell của TV4.

Kết quả ngày 12/12/2026 trên DB kiểm thử riêng `tv5-sprint2-check-a951d006.db`:
`npm run check` đạt 304/304 test, `npm run build` đạt, truy vết 129/129 TC đã
gắn Vitest và không có AC thiếu TC. Cả 10 TC của UC-F05-04 đã Pass.
T019 còn chờ kiểm tra ghép nối thực tế với NotificationBell của TV4.
