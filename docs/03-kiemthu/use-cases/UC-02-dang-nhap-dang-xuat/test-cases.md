# Test Cases — UC-02 — Đăng nhập và đăng xuất

- **Nguồn đặc tả** [`UC-02`](../../../01-phantich/use-cases/UC-02-dang-nhap-dang-xuat/dac-ta.md)
- **Endpoint liên quan** `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`. [Hợp đồng API TV1](../../../02-thietke/_api-tv1-auth.md)
- **Quy tắc thiết kế kiểm chứng** Dùng tài khoản thử riêng, cô lập dữ liệu mỗi ca và kiểm tra trạng thái trước/sau thao tác ghi. Với ca mạng, chặn yêu cầu trước khi tới máy chủ trừ khi ca nêu khác. Cột kết quả ghi trạng thái thực thi của từng ca trong tài liệu này.

## 1. `US-02.1` — Đăng nhập và đăng xuất

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
|---|---|---|---|---|---|---|---|
| `TC-02.1.1.1-1` | `AC-02.1.1.1` | Happy Path | Tài khoản ACTIVE, mật khẩu đúng | Đăng nhập | `200`, cấp cookie và UI chuyển tới `/listings` | Vitest + UI | Chưa chạy |
| `TC-02.1.1.2-1` | `AC-02.1.1.2` | Happy Path | Trình duyệt có phiên | Chọn Đăng xuất | `200`, xóa cookie và UI chuyển tới `/login` | Vitest + UI | Chưa chạy |
| `TC-02.1.2.1-1` | `AC-02.1.2.1` | Alternative | Cookie đã vắng mặt | Gọi logout lại | `200`, gửi chỉ thị hết hạn cookie | Vitest | Chưa chạy |
| `TC-02.1.3.1-1` | `AC-02.1.3.1` | Exception | Tài khoản tồn tại nhưng mật khẩu sai | Gửi login | `401`, thông báo Email hoặc mật khẩu không đúng, không cấp phiên | API | Chưa chạy |
| `TC-02.1.3.2-1` | `AC-02.1.3.2` | Exception | Email chưa đăng ký | Gửi login với mật khẩu hợp lệ về định dạng | Cùng `401` và thông báo như trường hợp sai mật khẩu | Vitest | Chưa chạy |
| `TC-02.1.3.3-1` | `AC-02.1.3.3` | Exception | Tài khoản LOCKED, mật khẩu đúng | Gửi login | `403 FORBIDDEN`, không cấp phiên | Vitest | Chưa chạy |
| `TC-02.1.3.4-1` | `AC-02.1.3.4` | Exception | Tài khoản ACTIVE, request cross-site | Gọi logout | `403 FORBIDDEN`, không gửi chỉ thị hết hạn cookie | Vitest | Chưa chạy |
| `TC-02.1.4.1-1` | `AC-02.1.4.1` | Timeout | Request login bị ngắt trước khi tới máy chủ | Gửi biểu mẫu hợp lệ | Báo lỗi kết nối và cho gửi lại | UI | Chưa chạy |
| `TC-02.1.4.2-1` | `AC-02.1.4.2` | Timeout | JWT hết hạn | Gọi GET me bằng cookie đó | `401 UNAUTHENTICATED` | API | Chưa chạy |
| `TC-02.1.5.1-1` | `AC-02.1.5.1` | Conflict | Phiên vừa cấp và quản trị viên đã khóa tài khoản | Gọi GET me | `403 FORBIDDEN` theo trạng thái mới, dù JWT còn hạn | Vitest | Chưa chạy |

## 2. Phân vùng tương đương và giá trị biên

| Dữ liệu | Phân vùng hợp lệ | Phân vùng không hợp lệ |
|---|---|---|
| Email | Đúng mẫu và tối đa 254 đơn vị UTF-16 | Sai mẫu hoặc từ 255 đơn vị UTF-16 |
| Mật khẩu đăng nhập | Từ 1 đến 72 byte UTF-8, gồm mật khẩu seed ngắn | Rỗng hoặc từ 73 byte UTF-8 |
| JWT tại thời điểm kiểm tra | `exp > now` và chữ ký hợp lệ | `exp = now` hoặc chữ ký sai |
