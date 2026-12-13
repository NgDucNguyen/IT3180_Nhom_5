# Test Cases — UC-01 — Đăng ký tài khoản

- **Nguồn đặc tả** [`UC-01`](../../../01-phantich/use-cases/UC-01-dang-ky-tai-khoan/dac-ta.md)
- **Endpoint liên quan** `POST /api/auth/register`. [Hợp đồng API TV1](../../../02-thietke/_api-tv1-auth.md)
- **Quy tắc thiết kế kiểm chứng** Dùng tài khoản thử riêng, cô lập dữ liệu mỗi ca và kiểm tra trạng thái trước/sau thao tác ghi. Với ca mạng, chặn yêu cầu trước khi tới máy chủ trừ khi ca nêu khác. Cột kết quả ghi trạng thái thực thi của từng ca trong tài liệu này.

## 1. `US-01.1` — Đăng ký tài khoản

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
|---|---|---|---|---|---|---|---|
| `TC-01.1.1.1-1` | `AC-01.1.1.1` | Happy Path | Email chưa tồn tại và cấu hình hợp lệ | Gửi email có khoảng trắng hai đầu và chữ hoa, mật khẩu hợp lệ | `201`, lưu email chuẩn hóa, hash bcrypt và cấp cookie httpOnly | Vitest | Chưa chạy |
| `TC-01.1.2.1-1` | `AC-01.1.2.1` | Alternative | Email mới | Bỏ trường `phone` | `201`, `phone=null` | API | Chưa chạy |
| `TC-01.1.2.2-1` | `AC-01.1.2.2` | Alternative | Email mới | Gửi thêm `role=ADMIN` | `201`, tài khoản vẫn có role `USER` | Vitest | Chưa chạy |
| `TC-01.1.3.1-1` | `AC-01.1.3.1` | Exception | Email có 255 ký tự, đúng mẫu còn lại | Gửi đăng ký trực tiếp qua API | `400 VALIDATION_ERROR`, không tạo tài khoản | API | Chưa chạy |
| `TC-01.1.3.2-1` | `AC-01.1.3.2` | Exception | Email có 254 ký tự, đúng mẫu và chưa dùng | Gửi đăng ký với mật khẩu 7 ký tự ASCII | `400 VALIDATION_ERROR`, không tạo tài khoản | API | Chưa chạy |
| `TC-01.1.3.3-1` | `AC-01.1.3.3` | Exception | Mật khẩu có 73 byte UTF-8 | Gửi đăng ký | `400 VALIDATION_ERROR` | API | Chưa chạy |
| `TC-01.1.2.3-1` | `AC-01.1.2.3` | Alternative | Email đúng mẫu dài 254 ký tự và mật khẩu 8 byte ASCII | Gửi đăng ký | `201` | API | Chưa chạy |
| `TC-01.1.2.4-1` | `AC-01.1.2.4` | Alternative | Email mới và mật khẩu 72 byte ASCII | Gửi đăng ký | `201` | API | Chưa chạy |
| `TC-01.1.4.1-1` | `AC-01.1.4.1` | Timeout | Biểu mẫu hợp lệ, request bị ngắt trước khi tới máy chủ | Gửi biểu mẫu | Hiện lỗi kết nối, giữ dữ liệu, nút gửi khả dụng | UI | Chưa chạy |
| `TC-01.1.5.1-1` | `AC-01.1.5.1` | Conflict | Chưa có email, hai yêu cầu chung email chuẩn hóa | Gửi đồng thời | Một `201`, một `409 CONFLICT`, DB có đúng một tài khoản | Vitest concurrency | Chưa chạy |

## 2. Phân vùng tương đương và giá trị biên

| Dữ liệu | Phân vùng hợp lệ | Phân vùng không hợp lệ |
|---|---|---|
| Email sau trim | Khớp mẫu email, đến 254 đơn vị UTF-16 | Thiếu @, thiếu dấu chấm sau @, có khoảng trắng nội bộ hoặc từ 255 đơn vị UTF-16 |
| Mật khẩu đăng ký | Từ 8 đơn vị UTF-16 và đến 72 byte UTF-8 | 7 đơn vị UTF-16 hoặc 73 byte UTF-8 |
| Họ tên sau trim | 2, 100 đơn vị UTF-16 | 1, 101 đơn vị UTF-16 |
