# Tasks Sprint 2: F03 — Đăng tin & Quản lý tin bán (TV3)

- **Feature**: `F03` · **Owner**: TV3 · **Branch**: `feat/tv3-sprint2-listing-rules`
- **Spec**: [spec.md](spec.md)
- **Vùng được phép sửa (AGENTS.md)**: `src/features/listing/**`, `src/app/api/listings/**`, `src/app/listings/create/**`, `src/app/seller/listings/**`, `src/app/my-listings/**`, `docs/srs/README.md`, `docs/srs/overview.md`, `docs/srs/module-tv3-listing.md`, `tests/listing.test.ts`, `specs/003-listing/**`.

## Checklist Sprint 2

### Phase 1 — Siết quy tắc sửa tin đang `HIDDEN` (`AC-F03-03-01-01`)
- [ ] **T001** `[US-F03-03-01]` Cập nhật logic `PATCH /api/listings/[id]` trong `src/features/listing/service.ts`: khi nội dung tin đang `HIDDEN` thay đổi, đưa trạng thái về `PENDING` (chờ Admin duyệt lại, chống lách duyệt bằng ẩn → sửa → bỏ ẩn).
- [ ] **T002** `[US-F03-03-01]` Cập nhật thông báo trên UI `src/app/seller/listings/` khi sửa tin `HIDDEN` báo rõ tin đã chuyển về "Chờ duyệt lại".

### Phase 2 — Kiểm thử & Truy vết (`AC` → `TC`)
- [ ] **T003** `[TC-F03-03-01-01-2]` `[AC-F03-03-01-01]` Bổ sung test Vitest sửa nội dung tin `HIDDEN` → chuyển sang `PENDING` trong `tests/listing.test.ts`.
- [ ] **T004** `[F03]` Gắn mã `TC-F03-... [AC-F03-...]` vào tên các `it(...)` trong `tests/listing.test.ts` khớp 100% với `specs/003-listing/spec.md`.
- [ ] **T005** `[F03]` Đổi trạng thái `TC-F03-03-01-01-2` sang `Pass` trong `specs/003-listing/spec.md`, chạy `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`.
