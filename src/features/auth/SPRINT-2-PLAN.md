# TV1 — Sprint 2: Hồ sơ cá nhân

- Nhánh: `feat/tv1-profile-sprint2`, đã fast-forward lên `origin/main` tại `0dd3836`.
- Đặc tả và checklist: [F01](../../../specs/001-auth/spec.md) · [Tasks Sprint 2](../../../specs/001-auth/tasks.md).

## Hợp đồng hồ sơ

- `PATCH /api/auth/me` kiểm tra origin và phiên, rồi cập nhật `fullName`, `phone` hoặc `avatarUrl` của tài khoản trong phiên. Điều kiện cập nhật yêu cầu tài khoản vẫn đang `ACTIVE` tại thời điểm ghi.
- Payload có trường ngoài danh sách cho phép trả `400`. Chuỗi rỗng hoặc `null` xóa số điện thoại hoặc ảnh đại diện. Ảnh nhận đường dẫn nội bộ bắt đầu bằng `/` hoặc URL HTTP(S).
- Form tại `/profile` hiển thị trạng thái lưu và lỗi. Khi lưu thành công, form làm mới trang và thông báo cho Navbar cập nhật tên.

## Kiểm thử và truy vết

- `npm run check` bằng Node 22 với SQLite thử nghiệm: 251/251 pass, gồm 74 ca Auth.
- `node scripts/trace-specs.mjs --feature F01`: 14/14 mã test case liên kết với Vitest, bao phủ 13 tiêu chí của F01.
- Build production bằng `npm run build -- --webpack` thành công. Turbopack mặc định bị môi trường chặn mở cổng worker.
- Chrome trên dev server đã kiểm tra đăng ký, đăng nhập, sửa hồ sơ với đường dẫn ảnh nội bộ, đồng bộ tên trên Navbar, tải lại trang, đăng xuất và bố cục 375px. Ảnh kiểm thử nằm trong [evidence](evidence/).

## Phối hợp

Trang hồ sơ và API dùng các guard phía server. Nếu nhóm bổ sung lớp redirect toàn cục, TV1 và TV2 cần thống nhất phân vùng `src/proxy.ts` theo Next.js 16.
