# Checklist Kiểm thử Hồi quy (Regression Checklist)

- **Dự án**: ElectroSwap C2C (IT3180 — Nhóm 5)
- **Phụ trách**: Thành viên 8 (QA / Test Lead)
- **Mục đích**: Rà soát nhanh toàn bộ các luồng cốt lõi sau khi merge code Sprint 2 và trước khi quay video / bảo vệ đồ án.

---

## 1. Kiểm tra kỹ thuật & Build (Automated Gate)

- [x] `npx vitest run` — Toàn bộ các bộ test suite chạy pass, không lỗi kết nối Prisma/SQLite.
- [x] `node scripts/trace-specs.mjs` — Ma trận truy vết 2 chiều cập nhật đầy đủ mã `TC-Fxx-...`.
- [x] `npm run check` — Không có lỗi TypeScript (`tsc --noEmit`) và ESLint.
- [x] `npm run build` — Build production Next.js thành công không lỗi.

---

## 2. Kiểm thử hồi quy chức năng theo luồng nghiệp vụ

### A. Xác thực & Phân quyền (`F01`, `F08`)
- [x] Đăng ký tài khoản mới thành công; đăng ký trùng email báo lỗi rõ ràng.
- [x] Đăng nhập bằng 3 tài khoản mẫu (`admin@nhom5.vn`, `an@nhom5.vn`, `mua@nhom5.vn`) thành công.
- [x] Tài khoản `USER` thường truy cập `/admin` hoặc gọi `/api/admin/**` bị chặn (`403`).
- [x] Tài khoản bị Admin chuyển sang `LOCKED` lập tức mất hiệu lực phiên đăng nhập.

### B. Đăng tin, Kiểm duyệt Admin & Khám phá (`F02`, `F03`, `F04`, `F08`)
- [x] Người bán tạo tin mới tại `/listings/create` $\rightarrow$ tin lưu trạng thái `PENDING`, chưa hiển thị ngoài trang chủ.
- [x] Admin vào `/admin` duyệt tin `PENDING` $\rightarrow$ tin chuyển `ACTIVE` và xuất hiện trên trang chủ + trang `/listings`.
- [x] Bộ lọc danh mục, thương hiệu, tình trạng, tầm giá và checkbox "Cho phép trao đổi" hoạt động chính xác.

### C. Mua hàng, Trao đổi & Giao dịch 2 chiều (`F05`, `F06`, `F07`)
- [x] Người mua gửi yêu cầu mua $\rightarrow$ người bán chấp nhận $\rightarrow$ tin chuyển `IN_TRANSACTION` và các yêu cầu `PENDING` khác tự động bị từ chối.
- [x] Người mua gửi đề nghị trao đổi (đổi ngang hoặc kèm tiền bù) $\rightarrow$ người bán chấp nhận $\rightarrow$ cả 2 tin cùng khóa vào giao dịch.
- [x] Khi cả 2 bên xác nhận hoàn tất giao dịch $\rightarrow$ trạng thái giao dịch chuyển `COMPLETED` và tin chuyển `SOLD` / `EXCHANGED`.

### D. Báo cáo vi phạm & Quản trị Admin (`F08`)
- [x] Người dùng báo cáo tin vi phạm của người khác thành công; tự báo cáo tin của mình bị chặn (`403`).
- [x] Admin xử lý báo cáo `RESOLVED` kèm tùy chọn gỡ tin $\rightarrow$ báo cáo đóng và tin chuyển `REJECTED`.
- [x] Admin gắn/gỡ huy hiệu "Shop Uy Tín" và khóa/mở khóa tài khoản người dùng hoạt động ổn định.