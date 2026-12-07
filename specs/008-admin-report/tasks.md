# Tasks Sprint 2: F08 — Báo cáo vi phạm & Quản trị Admin (TV8)

- **Feature**: `F08` · **Owner**: TV8 · **Branch**: `feat/tv8-test-report-admin`
- **Spec**: [spec.md](spec.md)
- **Vùng được phép sửa (AGENTS.md)**: `src/features/report/**`, `src/features/admin/**`, `src/app/api/reports/**`, `src/app/api/admin/**`, `src/app/admin/**`, `tests/README.md`, `tests/report-admin.test.ts`, `docs/srs/test-plan.md`, `docs/srs/module-tv8-admin-report.md`, `specs/008-admin-report/**`.

## Checklist Sprint 2

### Phase 1 — Báo cáo tin vi phạm (`UC-F08-01`)
- [x] **T001** `[US-F08-01-01]` Hoàn thiện logic và API `src/app/api/reports/route.ts` (`POST`): gọi `requireUser`, validate `reason` không rỗng (`400`), kiểm tra tin tồn tại (`404`), chặn tự báo cáo tin của mình (`403`), tạo `Report` trạng thái `PENDING` → trả `201`.

### Phase 2 — API Quản trị Admin (`UC-F08-02`, `UC-F08-03`, `UC-F08-04`)
- [x] **T002** `[US-F08-02-01]` Hoàn thiện API kiểm duyệt tin tại `src/app/api/admin/listings/route.ts` (`GET` danh sách tin lọc theo `status`) và `src/app/api/admin/listings/[id]/approve/route.ts`, `src/app/api/admin/listings/[id]/reject/route.ts` (`PATCH` duyệt `PENDING → ACTIVE` hoặc từ chối `PENDING → REJECTED` qua `assertListingTransition`), bắt buộc `requireAdmin`.
- [x] **T003** `[US-F08-03-01]` Hoàn thiện API xử lý báo cáo tại `src/app/api/reports/route.ts` (`GET`) và `src/app/api/reports/[id]/route.ts` (`PATCH`): bắt buộc `requireAdmin`; khi `status = RESOLVED` kèm `rejectListing: true`, chạy trong `prisma.$transaction` để chuyển tin (`ACTIVE`/`HIDDEN`/`PENDING`) sang `REJECTED`; khi `DISMISSED` giữ nguyên tin.
- [x] **T004** `[US-F08-04-01]` Hoàn thiện API quản trị user tại `src/app/api/admin/users/route.ts` (`GET` không lộ `passwordHash`) và `src/app/api/admin/users/[id]/status/route.ts` (`PATCH` đổi `ACTIVE ↔ LOCKED`): bắt buộc `requireAdmin`, chặn Admin tự khóa mình (`403`) và chặn khóa tài khoản có `role = "ADMIN"` (`403`).

### Phase 3 — Giao diện Admin & Modal Báo cáo
- [x] **T005** `[UC-F08-02]` `[UC-F08-03]` `[UC-F08-04]` Xây dựng trang `src/app/admin/page.tsx` gồm các tab: Duyệt tin `PENDING`, Xử lý báo cáo vi phạm (có tùy chọn "Từ chối tin vi phạm" + ghi chú `adminNote`), Quản trị tài khoản (Khóa/Mở khóa user) và Xác minh Shop Uy Tín.
- [x] **T006** `[UC-F08-01]` Xây dựng component Modal báo cáo trong `src/features/report/components/` sẵn sàng gắn vào Action Slot TV8 trên `/listings/[id]`.

### Phase 4 — Kiểm thử, Test Plan & Truy vết (`AC` → `TC`)
- [x] **T007** `[TC-F08-01-01-1]`..`[TC-F08-04-01-2-1]` Viết đầy đủ 11 test case trong `tests/report-admin.test.ts`, mỗi `it(...)` gắn đúng mã `TC-F08-... [AC-F08-...]`.
- [x] **T008** `[F08]` Cập nhật `docs/srs/test-plan.md` tổng hợp chiến lược kiểm thử Sprint 2 và tham chiếu trực tiếp tới `specs/traceability-matrix.md`.
- [x] **T009** `[F08]` Đổi trạng thái toàn bộ 11 TC trong `specs/008-admin-report/spec.md` sang `Pass` và sẵn sàng đồng bộ `node scripts/trace-specs.mjs`.