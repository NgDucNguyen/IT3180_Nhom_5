# Tasks Sprint 2: F02 — Nền tảng, Danh mục & Thương hiệu (TV2)

- **Feature**: `F02` · **Owner**: TV2 · **Branch**: `feat/tv2-sprint2-catalog-admin`
- **Spec**: [spec.md](spec.md)
- **Vùng được phép sửa (AGENTS.md)**: `prisma/**`, `src/lib/prisma.ts`, `src/lib/constants.ts`, `src/lib/api-response.ts`, `src/lib/listing-state.ts`, `src/features/catalog/**`, `src/app/api/categories/**`, `src/app/api/brands/**`, `docs/diagrams/**`, `docs/srs/module-tv2-catalog.md`, `tests/listing-state.test.ts`, `tests/api-catalog.test.ts`, `AGENTS.md`, `specs/002-catalog/**`.

## Checklist Sprint 2

### Phase 1 — Đồng bộ State Machine dùng chung
- [x] **T001** `[F02]` Thống nhất cạnh `ACTIVE → PENDING` và `HIDDEN → PENDING` trong `src/lib/listing-state.ts` (phối hợp TV3 theo `AC-F03-03-01-01`), cập nhật test trong `tests/listing-state.test.ts`.

### Phase 2 — Quản trị danh mục & thương hiệu cho Admin (`UC-F02-04` / `US-F02-04-01`)
- [x] **T002** `[US-F02-04-01]` Tạo validation & service thêm/sửa danh mục và thương hiệu trong `src/features/catalog/` (kiểm tra `name`, định dạng `slug`, chống trùng `slug` trả `409 CONFLICT`).
- [x] **T003** `[US-F02-04-01]` Cập nhật `src/app/api/categories/route.ts` (và `[id]/route.ts`) & `src/app/api/brands/route.ts` (và `[id]/route.ts`): cho phép `POST`/`PATCH` chỉ khi `requireAdmin` hợp lệ (từ `@/lib/auth`); User thường trả `403 FORBIDDEN`, Guest trả `401`.

### Phase 3 — Kiểm thử & Truy vết (`AC` → `TC`)
- [x] **T004** `[TC-F02-04-01-01-1]` `[AC-F02-04-01-01]` Viết test Vitest Admin tạo mới và sửa danh mục/thương hiệu trong `tests/api-catalog.test.ts`.
- [x] **T005** `[TC-F02-04-01-02-1]` `[AC-F02-04-01-02]` Viết test Vitest chặn `USER` thường (`403`) và trùng `slug` (`409`) trong `tests/api-catalog.test.ts`.
- [x] **T006** `[F02]` Gắn mã `TC-F02-... [AC-F02-...]` vào tên các `it(...)` trong `tests/api-catalog.test.ts` và `tests/listing-state.test.ts`.
- [x] **T007** `[F02]` Cập nhật trạng thái TC trong `specs/002-catalog/spec.md` sang `Pass`, chạy `npm run check` và `node scripts/trace-specs.mjs`.
