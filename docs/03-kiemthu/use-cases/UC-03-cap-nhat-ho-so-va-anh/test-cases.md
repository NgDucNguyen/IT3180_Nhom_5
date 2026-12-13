# Test Cases — UC-03 — Cập nhật hồ sơ và ảnh

- **Nguồn đặc tả** [`UC-03`](../../../01-phantich/use-cases/UC-03-cap-nhat-ho-so-va-anh/dac-ta.md)
- **Endpoint liên quan** `GET /api/auth/me`, `PATCH /api/auth/me`, `POST /api/auth/me/media`. [Hợp đồng API TV1](../../../02-thietke/_api-tv1-auth.md)
- **Quy tắc thiết kế kiểm chứng** Dùng tài khoản thử riêng, cô lập dữ liệu mỗi ca và kiểm tra trạng thái trước/sau thao tác ghi. Với ca mạng, chặn yêu cầu trước khi tới máy chủ trừ khi ca nêu khác. Cột kết quả ghi trạng thái thực thi của từng ca trong tài liệu này.

## 1. `US-03.1` — Cập nhật hồ sơ và ảnh

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
|---|---|---|---|---|---|---|---|
| `TC-03.1.1.1-1` | `AC-03.1.1.1` | Happy Path | Có phiên ACTIVE | PATCH me chỉ với fullName mới hợp lệ | `200`, lưu tên đã trim và giữ các trường còn lại | Vitest | Chưa chạy |
| `TC-03.1.1.2-1` | `AC-03.1.1.2` | Happy Path | Có phiên ACTIVE và tệp PNG hợp lệ | Tải tệp với kind cover | `201`, URL mới chỉ lưu vào coverUrl và ảnh được hiển thị | API + UI | Chưa chạy |
| `TC-03.1.2.1-1` | `AC-03.1.2.1` | Alternative | Đang có ảnh đại diện | Gỡ avatar trên hồ sơ | `200`, avatarUrl là null và UI hiện chữ cái đầu | UI | Chưa chạy |
| `TC-03.1.2.2-1` | `AC-03.1.2.2` | Alternative | Đang có ảnh bìa | Gỡ cover trên hồ sơ | `200`, coverUrl là null và UI hiện bìa gradient | UI | Chưa chạy |
| `TC-03.1.2.3-1` | `AC-03.1.2.3` | Alternative | PNG có chữ ký đúng và dài đúng 5.242.880 byte | Gửi multipart phù hợp | `201` theo kiểm tra kích thước và chữ ký hiện tại | API | Chưa chạy |
| `TC-03.1.3.1-1` | `AC-03.1.3.1` | Exception | Không có cookie | Gọi GET me | `401 UNAUTHENTICATED` | Vitest | Chưa chạy |
| `TC-03.1.3.2-1` | `AC-03.1.3.2` | Exception | Có phiên, payload PATCH chứa role | Gọi PATCH me | `400`, role và hồ sơ không đổi | API | Chưa chạy |
| `TC-03.1.3.3-1` | `AC-03.1.3.3` | Exception | Tệp dài 0 byte | Gửi upload | `400`, không lưu URL | API | Chưa chạy |
| `TC-03.1.3.4-1` | `AC-03.1.3.4` | Exception | PNG dài 5.242.881 byte | Gửi upload | `400`, không lưu URL | API | Chưa chạy |
| `TC-03.1.3.5-1` | `AC-03.1.3.5` | Exception | Tệp khai MIME PNG nhưng có chữ ký JPG | Gửi upload | `400`, không lưu URL | API | Chưa chạy |
| `TC-03.1.3.6-1` | `AC-03.1.3.6` | Exception | Tệp khai PNG nhưng không có chữ ký hỗ trợ | Gửi upload | `400`, không lưu URL | API | Chưa chạy |
| `TC-03.1.4.1-1` | `AC-03.1.4.1` | Timeout | Request sửa hồ sơ bị ngắt trước máy chủ | Bấm Lưu | Báo lỗi kết nối, mở lại nút Lưu | UI | Chưa chạy |
| `TC-03.1.5.1-1` | `AC-03.1.5.1` | Conflict | Tài khoản bị khóa giữa xác thực phiên và ghi PATCH | Gửi PATCH me với điều kiện cạnh tranh tái lập | `403 FORBIDDEN`, thuộc tính hồ sơ không đổi | Vitest | Chưa chạy |
| `TC-03.1.5.2-1` | `AC-03.1.5.2` | Conflict | Tài khoản bị khóa sau khi xác thực upload nhưng trước update | Gửi POST media với điều kiện cạnh tranh tái lập | `404 NOT_FOUND`, URL cũ giữ nguyên và tệp mới có thể còn trên đĩa | Test tích hợp | Chưa chạy |

## 2. Phân vùng tương đương và giá trị biên

| Dữ liệu | Phân vùng hợp lệ | Phân vùng không hợp lệ |
|---|---|---|
| Kích thước ảnh | 1–5.242.880 byte ở bước kiểm tra dung lượng | 0 hoặc từ 5.242.881 byte |
| Magic bytes | JPEG `FF D8 FF`, PNG `89 50 4E 47 0D 0A 1A 0A`, WebP `RIFF` tại 0 và `WEBP` tại 8 | Thiếu chữ ký, chữ ký khác hoặc không khớp MIME đã khai báo |
| URL ảnh | Đường dẫn nội bộ, HTTP(S) hợp lệ hoặc null | Chuỗi trên 2048 đơn vị UTF-16, chứa dấu gạch chéo ngược/ký tự điều khiển hoặc URL có thông tin xác thực |
