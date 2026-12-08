# Tasks Sprint 2: F03 — Đăng tin & Quản lý tin bán (TV3)

- **Feature**: `F03` · **Owner**: TV3 · **Branch**: `feat/tv3-sprint2-listing-rules`
- **Spec**: [spec.md](spec.md)
- **Vùng được phép sửa (AGENTS.md)**: `src/features/listing/**`, `src/app/api/listings/**`, `src/app/listings/create/**`, `src/app/seller/listings/**`, `src/app/my-listings/**`, `docs/srs/README.md`, `docs/srs/overview.md`, `docs/srs/module-tv3-listing.md`, `tests/listing.test.ts`, `specs/003-listing/**`.

## Checklist Sprint 2

### Phase 1 — Siết quy tắc sửa tin đang `HIDDEN` (`AC-F03-03-01-01`)
- [X] **T001** `[US-F03-03-01]` Cập nhật logic `PATCH /api/listings/[id]` trong `src/features/listing/service.ts`: khi nội dung tin đang `HIDDEN` thay đổi, đưa trạng thái về `PENDING` (chờ Admin duyệt lại, chống lách duyệt bằng ẩn → sửa → bỏ ẩn).
- [X] **T002** `[US-F03-03-01]` Cập nhật thông báo trên UI `src/app/seller/listings/` khi sửa tin `HIDDEN` báo rõ tin đã chuyển về "Chờ duyệt lại".

### Phase 2 — Kiểm thử & Truy vết (`AC` → `TC`)
- [X] **T003** `[TC-F03-03-01-01-2]` `[AC-F03-03-01-01]` Bổ sung test Vitest sửa nội dung tin `HIDDEN` → chuyển sang `PENDING` trong `tests/listing.test.ts`.
- [X] **T004** `[F03]` Gắn mã `TC-F03-... [AC-F03-...]` vào tên các `it(...)` trong `tests/listing.test.ts` khớp 100% với `specs/003-listing/spec.md`.
- [X] **T005** `[F03]` Đổi trạng thái `TC-F03-03-01-01-2` sang `Pass` trong `specs/003-listing/spec.md`, chạy `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`.

## Kiểm chứng ngày 2026-12-08

- F03: 81/81 biến thể Vitest pass, gồm 29 kịch bản TC liên kết với 12 AC.
- Toàn bộ Vitest (`npm test`): 278/278 pass, 11 file test.
- Browser Sprint 2 (đã chạy ngày 2026-12-07): pass trên desktop 1280px và mobile 390px; cảnh báo HIDDEN,
  lưu không đổi, HIDDEN → PENDING, thông báo duyệt lại, chặn bỏ ẩn, alias và 4 ảnh
  giữ local để đính kèm PR; PNG đã được ignore theo yêu cầu người dùng.
- `npm run check`: Pass, không lỗi TypeScript; 278/278 test Vitest pass.
- `npm run build`: Pass toàn bộ các bước biên dịch, TypeScript và sinh trang.
- `node scripts/trace-specs.mjs`: pass, 8 feature / 77 AC / 116 TC, không AC thiếu TC.
  F03: 29/29 TC đã gắn Vitest, 12/12 AC có TC; các TC F03 đều Pass.
- Đã nhận bản sửa TV8 từ `main` trong commit `37506ee`: fixture dùng
  `Object.values(CONDITION)[0]` thay cho tên hằng số không tồn tại. TV3 không sửa
  `tests/report-admin.test.ts`.
- T001–T005 đã hoàn tất; trạng thái Pass của TC và các kiểm tra toàn repository
  đều dựa trên kết quả chạy thực tế sau khi cập nhật bản sửa TV8.
- Không có `.specify/extensions.yml`, nên không có hook triển khai cần chạy.
