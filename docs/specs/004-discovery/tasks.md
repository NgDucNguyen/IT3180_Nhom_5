# Tasks Sprint 2–3: F04 — Khám phá, Tìm kiếm, Lọc, So sánh & UI Kit (TV4)

- **Feature**: `F04` · **Owner**: TV4 · **Branch Sprint 3**: `feat/tv4-sprint3-compare-notify-ui`
- **Spec**: [spec.md](spec.md)
- **Vùng được phép sửa (AGENTS.md)**: `src/features/discovery/**`, `src/components/layout/**`, `src/components/ui/**`, `src/app/page.tsx`, `src/app/listings/page.tsx`, `src/app/listings/loading.tsx`, `src/app/listings/error.tsx`, `src/app/listings/[id]/**`, `src/app/compare/**`, `src/app/layout.tsx`, `src/app/globals.css`, `docs/srs/module-tv4-discovery.md`, `tests/discovery.test.ts`, `specs/004-discovery/**`.

## Checklist Sprint 2

### Phase 1 — Hoàn thiện Giỏ quan tâm (`US-F04-04-01`) & Tích hợp Action Slots
- [x] **T001** `[US-F04-04-01]` Đảm bảo nút "Lưu vào giỏ / Danh sách quan tâm" (`CartItem`) trên `/listings/[id]` hiển thị rõ trạng thái đã lưu / chưa lưu, thông báo khi Guest chưa đăng nhập (`401`).
- [x] **T002** `[F04]` Kiểm tra `ListingActionSlots.tsx` sẵn sàng nhận handler/component thật từ TV5 (`tv5-purchase-action`), TV7 (`tv7-exchange-action`), TV8 (`tv8-report-action`) mà các TV khác không cần sửa `layout.tsx`.

### Phase 2 — Kiểm thử & Truy vết (`AC` → `TC`)
- [x] **T003** `[F04]` Gắn mã `TC-F04-... [AC-F04-...]` vào tên các `it(...)` trong `tests/discovery.test.ts` và `tests/cart.test.ts` khớp 100% với `specs/004-discovery/spec.md`.
- [x] **T004** `[F04]` Chạy `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`.

---

## Checklist Sprint 3

### Phase 3 — So sánh cấu hình thiết bị (`UC-F04-05` / `US-F04-05-01`)
- [x] **T005** `[US-F04-05-01]` Tạo `src/features/discovery/compare.ts` (`normalizeCompareIds`, `buildComparisonMatrix`, chịu lỗi `specsJson` null/hỏng) và truy vấn `getListingsForComparison()` trong `src/features/discovery/queries.ts` (chỉ lấy tin `ACTIVE`, không lộ `passwordHash`).
- [x] **T006** `[US-F04-05-01]` Tạo `src/features/discovery/compare-storage.ts`, `CompareToggleButton.tsx` (gắn lên `ListingCard` và `/listings/[id]`) và thanh nổi `CompareBar.tsx` (giới hạn tối đa 3 tin, báo lỗi khi chọn tin thứ 4, chuyển sang `/compare?ids=...`).
- [x] **T007** `[US-F04-05-01]` Tạo trang `src/app/compare/page.tsx` và `ComparePageClient.tsx` hiển thị bảng so sánh cạnh nhau: ảnh bìa, giá, tình trạng, hỗ trợ trao đổi, Shop/người bán, toàn bộ `specsJson`, nổi bật hàng khác biệt và nút bỏ chọn.

### Phase 4 — Chuông thông báo Navbar & Lightbox Gallery (`UC-F04-06` / `US-F04-06-01`)
- [x] **T008** `[US-F04-06-01]` Tạo `src/components/layout/notification-utils.ts` và `NotificationBell.tsx`, gắn vào `Navbar.tsx` cho người dùng đã đăng nhập theo đúng API contract Mục 4.3 (`GET /api/notifications`, `PATCH /api/notifications/[id]/read`, `PATCH /api/notifications/read-all`).
- [x] **T009** `[US-F04-06-01]` Nâng cấp `ListingImageGallery.tsx` trên `/listings/[id]` với Lightbox phóng to (đóng bằng `Esc`, chuyển ảnh bằng mũi tên trái/phải và dải thumbnail).

### Phase 5 — Kiểm thử & Nghiệm thu Sprint 3
- [x] **T010** `[UC-F04-05, UC-F04-06]` Bổ sung test Vitest gắn mã `TC-F04-05-...` và `TC-F04-06-...` vào `tests/discovery.test.ts`, cập nhật trạng thái `Pass` trong `specs/004-discovery/spec.md`.
- [x] **T011** `[F04]` Chạy xanh `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`.
