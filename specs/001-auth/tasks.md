# Tasks Sprint 2: F01 — Xác thực & Hồ sơ người dùng (TV1)

- **Feature**: `F01` · **Owner**: TV1 · **Branch**: `feat/tv1-sprint2-profile`
- **Spec**: [spec.md](spec.md)
- **Vùng được phép sửa (AGENTS.md)**: `src/features/auth/**`, `src/app/api/auth/**`, `src/app/(auth)/**`, `src/app/profile/**`, `src/lib/auth.ts`, `src/middleware.ts`, `docs/srs/module-tv1-auth.md`, `tests/auth.test.ts`, `specs/001-auth/**`.
- **Lưu ý phối hợp**: Nếu tạo `PATCH /api/profile` (ngoài `src/app/api/auth/**`), đặt tại `src/app/api/auth/profile/route.ts` hoặc thống nhất với TV2 cập nhật bảng phân vùng trước.

## Checklist Sprint 2

### Phase 1 — Cập nhật hồ sơ cá nhân (`US-F01-04-02`)
- [ ] **T001** `[US-F01-04-02]` Thêm hàm validate `fullName` (2–100 ký tự), `phone` (8–15 chữ số hoặc null), `avatarUrl` (đường dẫn nội bộ hoặc http/https, hoặc null) trong `src/features/auth/validation.ts`.
- [ ] **T002** `[US-F01-04-02]` Tạo API cập nhật hồ sơ (`PATCH /api/auth/profile` hoặc `PATCH /api/profile` sau khi chốt phân vùng): gọi `requireUser`, kiểm tra same-origin, chỉ cập nhật 3 trường cho phép (`fullName`, `phone`, `avatarUrl`), tuyệt đối bỏ qua `role`/`status`/`email`, trả `{ data: safeUser }`.
- [ ] **T003** `[US-F01-04-02]` Nâng cấp trang `src/app/profile/page.tsx` thêm form chỉnh sửa hồ sơ dùng UI kit `@/components/ui`, hiển thị lỗi validation, trạng thái đang lưu và phản hồi sau khi lưu.

### Phase 2 — Kiểm thử & Truy vết (`AC` → `TC`)
- [ ] **T004** `[TC-F01-04-02-01-1]` `[AC-F01-04-02-01]` Viết test Vitest happy path cập nhật hồ sơ trong `tests/auth.test.ts`.
- [ ] **T005** `[TC-F01-04-02-02-1]` `[AC-F01-04-02-02]` Viết test Vitest negative/security (Guest `401`, LOCKED `403`, dữ liệu sai `400`, gửi `role: "ADMIN"` bị bỏ qua) trong `tests/auth.test.ts`.
- [ ] **T006** `[F01]` Gắn mã `TC-F01-... [AC-F01-...]` vào tên các `it(...)` hiện có trong `tests/auth.test.ts` khớp 100% với `specs/001-auth/spec.md`.
- [ ] **T007** `[F01]` Đổi trạng thái các TC đã pass trong `specs/001-auth/spec.md` sang `Pass`, chạy `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`.
