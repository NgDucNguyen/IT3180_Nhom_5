# Tasks Sprint 2: F04 — Khám phá, Tìm kiếm, Lọc & UI Kit (TV4)

- **Feature**: `F04` · **Owner**: TV4 · **Branch**: `feat/tv4-sprint2-cart-slots`
- **Spec**: [spec.md](spec.md)
- **Vùng được phép sửa (AGENTS.md)**: `src/features/discovery/**`, `src/components/layout/**`, `src/components/ui/**`, `src/app/page.tsx`, `src/app/listings/page.tsx`, `src/app/listings/loading.tsx`, `src/app/listings/error.tsx`, `src/app/listings/[id]/**`, `src/app/layout.tsx`, `src/app/globals.css`, `docs/srs/module-tv4-discovery.md`, `tests/discovery.test.ts`, `specs/004-discovery/**`.

## Checklist Sprint 2

### Phase 1 — Hoàn thiện Giỏ quan tâm (`US-F04-04-01`) & Tích hợp Action Slots
- [ ] **T001** `[US-F04-04-01]` Đảm bảo nút "Lưu vào giỏ / Danh sách quan tâm" (`CartItem`) trên `/listings/[id]` hiển thị rõ trạng thái đã lưu / chưa lưu, thông báo khi Guest chưa đăng nhập (`401`).
- [ ] **T002** `[F04]` Kiểm tra `ListingActionSlots.tsx` sẵn sàng nhận handler/component thật từ TV5 (`tv5-purchase-action`), TV7 (`tv7-exchange-action`), TV8 (`tv8-report-action`) mà các TV khác không cần sửa `layout.tsx`.

### Phase 2 — Kiểm thử & Truy vết (`AC` → `TC`)
- [ ] **T003** `[F04]` Gắn mã `TC-F04-... [AC-F04-...]` vào tên các `it(...)` trong `tests/discovery.test.ts` và `tests/cart.test.ts` khớp 100% với `specs/004-discovery/spec.md`.
- [ ] **T004** `[F04]` Chạy `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`.
