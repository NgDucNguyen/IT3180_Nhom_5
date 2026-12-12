# Tasks Sprint 2: F01 — Xác thực & Hồ sơ người dùng (TV1)

- **Feature**: `F01` · **Owner**: TV1 · **Branch**: `feat/tv1-profile-sprint2`
- **Spec**: [spec.md](spec.md)
- **Vùng được phép sửa (AGENTS.md)**: `src/features/auth/**`, `src/app/api/auth/**`, `src/app/(auth)/**`, `src/app/profile/**`, `src/lib/auth.ts`, `src/middleware.ts`, `docs/srs/module-tv1-auth.md`, `tests/auth.test.ts`, `specs/001-auth/**`.
- **Hợp đồng cập nhật hồ sơ**: `PATCH /api/auth/me` lấy tài khoản từ phiên, cùng route với thao tác đọc hồ sơ.

## Checklist Sprint 2

### Phase 1 — Cập nhật hồ sơ cá nhân (`US-F01-04-02`)
- [x] **T001** `[US-F01-04-02]` Kiểm tra `fullName` (2–100 ký tự), `phone` (8–15 chữ số hoặc null) và `avatarUrl` (đường dẫn nội bộ, HTTP(S) hoặc null) trong `src/features/auth/profile-validation.ts`.
- [x] **T002** `[US-F01-04-02]` Triển khai `PATCH /api/auth/me` với `requireUser` và kiểm tra same-origin. Chỉ nhận `fullName`, `phone`, `avatarUrl` và trả user an toàn. Từ chối trường ngoài danh sách với `400`.
- [x] **T003** `[US-F01-04-02]` Nâng cấp trang `src/app/profile/page.tsx` thêm form chỉnh sửa hồ sơ dùng UI kit `@/components/ui`, hiển thị lỗi validation, trạng thái đang lưu và phản hồi sau khi lưu.

### Phase 2 — Kiểm thử & Truy vết (`AC` → `TC`)
- [x] **T004** `[TC-F01-04-02-01-1]` `[AC-F01-04-02-01]` Viết test Vitest happy path cập nhật hồ sơ trong `tests/auth.test.ts`.
- [x] **T005** `[TC-F01-04-02-02-1]` `[AC-F01-04-02-02]` Kiểm tra Guest `401`, tài khoản khóa hoặc khác origin `403`, dữ liệu sai hoặc có trường ngoài danh sách `400`, đồng thời giữ nguyên hồ sơ.
- [x] **T006** `[F01]` Gắn 14 mã `TC-F01-... [AC-F01-...]` vào tên test trong `tests/auth.test.ts`, bao phủ toàn bộ tiêu chí của F01.
- [x] **T007** `[F01]` Cập nhật trạng thái TC thành `Pass` và xác nhận `npm run check`, `npm run build -- --webpack` và `node scripts/trace-specs.mjs`. Turbopack mặc định bị môi trường chặn mở cổng worker.

## Checklist Sprint 3 · `feat/tv1-sprint3-password-agile`

- [x] **T008** `[US-F01-05-01]` Đặc tả đổi mật khẩu, kiểm tra đầu vào, phân quyền, yêu cầu đồng thời và xóa cookie.
- [x] **T009** `[AC-F01-05-01-01..05]` Triển khai validation và `PATCH /api/auth/password` với ghi có điều kiện theo hash hiện tại và trạng thái tài khoản.
- [x] **T010** `[US-F01-05-01]` Thêm form tại `/profile`, hiển thị lỗi và chuyển về `/login` với thông báo thành công.
- [x] **T011** `[TC-F01-05-01-01-1..TC-F01-05-01-05-1]` Kiểm thử API trong `tests/auth.test.ts`, gồm đăng nhập lại, lỗi và đổi mật khẩu đồng thời.
- [x] **T012** Đồng bộ ba tài liệu Agile theo mốc `5b25e27` và cập nhật kế hoạch Wave 0–2.
- [x] **T013** Chạy typecheck, Vitest, build, truy vết và kiểm thử trình duyệt cho luồng đổi mật khẩu.

Kết quả: `npm run check` đạt 306/306 test, truy vết liên kết 124/124 mã TC và Chrome xác nhận luồng desktop/mobile. Build production đạt với `npm run build -- --webpack`. Turbopack mặc định gặp lỗi quyền mở cổng nội bộ trong môi trường kiểm thử. [Ảnh form](../../src/features/auth/evidence/change-password-sprint3.png).
