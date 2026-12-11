# Tài liệu Quản lý Dữ liệu Kiểm thử (Test Data Specification)

- **Dự án**: ElectroSwap C2C (IT3180 — Nhóm 5)
- **Người lập**: Thành viên 8 (`TV8` — QA / Test Lead)

---

## 1. Ba nguồn dữ liệu kiểm thử của dự án

1. **Dữ liệu khởi tạo chuẩn hóa (`prisma/seed.ts`)**: Phục vụ kiểm thử thủ công UI, kiểm thử UAT và quay Video Demo.
2. **Dữ liệu sinh động cô lập trong Vitest (`randomUUID()`)**: Mỗi file `tests/*.test.ts` tự tạo tài khoản, danh mục, thương hiệu, tin đăng riêng với hậu tố UUID duy nhất trong `beforeAll` và xóa sạch trong `afterAll` để đảm bảo tính độc lập tuyệt đối.
3. **Bộ dữ liệu biên và ngoại lệ (Boundary & Negative Payloads)**: Các đầu vào rỗng, vượt độ dài tối đa, giá trị âm, tràn số nguyên 32-bit, ID giả không tồn tại và token của tài khoản bị khóa `LOCKED`.

---

## 2. Bộ 5 tài khoản mẫu trong `prisma/seed.ts`

Tất cả tài khoản mẫu dùng chung mật khẩu **`123456`** (được băm bằng `bcryptjs` khi seed):

| STT | Email | Họ tên | Vai trò (`role`) | Trạng thái | Cửa hàng (`Shop`) | Mục đích kiểm thử |
|---:|---|---|---|---|---|---|
| 1 | `admin@nhom5.vn` | Quản trị viên Nhóm 5 | `ADMIN` | `ACTIVE` | Không có | Kiểm thử toàn bộ chức năng duyệt tin, xử lý báo cáo, khóa user, xác minh Shop |
| 2 | `an@nhom5.vn` | Nguyễn Văn An | `SELLER` | `ACTIVE` | An Apple Store (Đã xác minh) | Kiểm thử chủ Shop Uy Tín, đăng tin, duyệt đơn mua, xác nhận trao đổi |
| 3 | `binh@nhom5.vn` | Trần Quốc Bình | `SELLER` | `ACTIVE` | Bình Tech Hub (Chưa xác minh) | Kiểm thử Shop thường, luồng Admin gắn/gỡ huy hiệu Shop Uy Tín |
| 4 | `chi@nhom5.vn` | Lê Minh Chi | `SELLER` | `ACTIVE` | Chi Phụ Kiện Số | Kiểm thử đa người bán và đề nghị trao đổi chéo giữa các Shop |
| 5 | `mua@nhom5.vn` | Phạm Thu Hà | `USER` | `ACTIVE` | Không có | Kiểm thử người mua tìm kiếm, lưu giỏ hàng, gửi yêu cầu mua, báo cáo vi phạm & nâng cấp mở Shop |

---

## 3. Phân bổ dữ liệu tin đăng & giao dịch mẫu

- **Danh mục (`Category`)**: 5 danh mục chuẩn (`Điện thoại`, `Laptop`, `Máy tính bảng`, `Tai nghe & Âm thanh`, `Phụ kiện & Đồng hồ`).
- **Thương hiệu (`Brand`)**: 6 thương hiệu (`Apple`, `Samsung`, `Sony`, `Dell`, `Asus`, `Xiaomi`).
- **Tin đăng (`Listing`)**: Bao phủ đầy đủ các trạng thái khởi đầu (`PENDING` để Admin demo duyệt tin, `ACTIVE` có cả tin cho phép trao đổi `allowExchange: true` và chỉ bán `allowExchange: false`, `HIDDEN`, `SOLD`).