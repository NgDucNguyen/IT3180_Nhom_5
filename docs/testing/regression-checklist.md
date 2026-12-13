# Checklist Kiểm thử Hồi quy (Regression Checklist) Trước Khi Phát hành

- **Dự án**: ElectroSwap C2C (IT3180 — Nhóm 5)
- **Người phụ trách**: Thành viên 8 (`TV8` — QA / Test Lead)
- **Mục đích**: Rà soát toàn diện kỹ thuật và nghiệp vụ trước khi gộp nhánh (Merge PR), gắn nhãn phát hành `v1.0.0` và trình diễn trước Giảng viên.

---

## 1. Kiểm thử Hồi quy Kỹ thuật (Technical Regression)

- [x] **Kiểm tra kiểu tĩnh TypeScript (`npm run check`)**: Chạy `tsc --noEmit` xanh 100%, không còn lỗi biên dịch trong `src/` và `tests/`.
- [x] **Đóng gói ứng dụng Production (`npm run build`)**: Build thành công Next.js `16.4.6` (Turbopack) cho toàn bộ route giao diện và API endpoints.
- [x] **Thực thi toàn bộ bộ test tự động (`npx vitest run`)**: Toàn bộ 13 file kiểm thử (`auth`, `api-catalog`, `listing-state`, `listing`, `discovery`, `cart`, `shop`, `purchase`, `notification`, `transaction`, `exchange`, `report-admin`, `three-actors`) đạt **100% Pass** (`367/367` tests Pass).
- [x] **Đồng bộ ma trận truy vết (`node scripts/trace-specs.mjs`)**: Tệp `specs/traceability-matrix.md` đạt **172/172 (100%)** Test Cases gắn trong Vitest trên `8` Features / `120` AC (`AC thiếu TC: 0`).
- [x] **Kiểm tra cấu trúc CSDL & Seed (`npm run db:reset`)**: Đủ 12 bảng dữ liệu (đã bổ sung `Notification` và `AdminAuditLog`), nạp thành công 5 tài khoản mẫu và 3 cửa hàng.

---

## 2. Kiểm thử Hồi quy Chức năng Cốt lõi (Functional Regression)

### 2.1. Xác thực, Phân quyền & Cửa hàng (`F01`, `Shop`)
- [x] Đăng nhập bằng 5 tài khoản demo (`admin@nhom5.vn`, `an@nhom5.vn`, `binh@nhom5.vn`, `chi@nhom5.vn`, `mua@nhom5.vn` / MK: `123456`) hoạt động ổn định.
- [x] Tài khoản `USER` thường bị chặn (`403`) khi truy cập `/admin` hoặc gọi `/api/admin/**`.
- [x] Tài khoản bị khóa (`LOCKED`) lập tức mất quyền truy cập tại `/api/auth/me`.
- [x] Người mua (`USER`) nâng cấp mở Shop thành công (`USER → SELLER`), huy hiệu "Shop Uy Tín" đồng bộ tức thì khi Admin bật/tắt.

### 2.2. Đăng tin, Kiểm duyệt & Tìm kiếm (`F02`, `F03`, `F04`, `F08`)
- [x] Tin mới tạo luôn có trạng thái mặc định `PENDING` và chỉ hiển thị trên `/listings` sau khi Admin duyệt sang `ACTIVE`.
- [x] Người bán sửa nội dung tin đang `ACTIVE`, `HIDDEN` hoặc `REJECTED` đều tự động quay về `PENDING` (`BUG-F03-01`).
- [x] Tìm kiếm từ khóa, lọc theo danh mục/thương hiệu/khoảng giá và lưu giỏ quan tâm `/cart` hoạt động chính xác.

### 2.3. Giao dịch Mua bán & Trao đổi (`F05`, `F06`, `F07`)
- [x] Chấp nhận yêu cầu mua khóa tin sang `IN_TRANSACTION` và tự động từ chối các đơn `PENDING` cạnh tranh khác (`BUG-F06-01`).
- [x] Chấp nhận đề nghị trao đổi khóa đồng thời cả 2 thiết bị sang `IN_TRANSACTION` và chuyển `EXCHANGED` khi cả 2 bên xác nhận hoàn tất.
- [x] Hủy giao dịch đang `IN_PROGRESS` khôi phục tin đăng về trạng thái `ACTIVE`.

### 2.4. Báo cáo vi phạm, Thống kê, Nhật ký & E2E Admin (`F08`)
- [x] Người dùng không thể tự báo cáo tin của mình (`403`) và không thể gửi trùng báo cáo `PENDING` trên cùng tin (`409` — `BUG-F08-01`).
- [x] Admin xử lý báo cáo `RESOLVED` kèm tùy chọn gỡ tin vi phạm chuyển tin sang `REJECTED` nguyên tử; hệ thống chặn xử lý lại báo cáo đã đóng hoặc gỡ tin đã bán (`409` — `BUG-F08-02`).
- [x] `GET /api/admin/stats` trả đủ 5 nhóm số liệu (bao gồm `HIDDEN` và `IN_TRANSACTION` trong `listingsByStatus`, hiển thị đúng nhãn `Đang ẩn (HIDDEN)` và `Đang giao dịch (IN_TRANSACTION)` trên `/admin`).
- [x] `GET /api/admin/audit-logs` chặn Guest (`401`) và `USER` (`403`) kèm `Cache-Control: no-store`, trả `400 VALIDATION_ERROR` khi `action` hoặc `targetType` không hợp lệ, và không lộ `passwordHash`.
- [x] Bộ 4 ca E2E `TC-F08-06-01-01-1`..`TC-F08-06-01-01-4` (`E2E-01`..`E2E-04`) trong `tests/three-actors.test.ts` xác nhận ghi đủ `AdminAuditLog` và phát đúng `Notification`; script `tests/e2e-sprint3.mjs` chạy bằng driver ngoài không thêm dependency vào `package.json`.

### 2.5. Kiểm thử ghép nối Sprint 3 Wave 2 (`F01` – `F07`)
- [x] Đổi mật khẩu tại `/profile` hoạt động ổn định và xác thực đúng phiên đăng nhập (`F01`).
- [x] Tải lên nhiều ảnh thực tế và thao tác đặt ảnh bìa hiển thị đúng thứ tự ngoài trang chi tiết (`F03`).
- [x] Trang so sánh `/compare`, trình xem ảnh Lightbox và chuông thông báo `NotificationBell` đồng bộ dữ liệu thật (`F04`).
- [x] Nhóm API `/api/notifications/**` trả danh sách thông báo phân trang và đánh dấu đã đọc chính xác (`F05`).
- [x] Thông báo giao dịch và bộ lọc loại/trạng thái trên `/transactions` hoạt động chính xác (`F06`).
- [x] Thông báo trao đổi và cơ chế tự động từ chối (`auto-reject`) các đề nghị cạnh tranh hoạt động đúng (`F07`).
