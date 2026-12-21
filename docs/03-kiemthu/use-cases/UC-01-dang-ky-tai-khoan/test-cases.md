# Test Cases — UC-01 — Đăng ký tài khoản

- **Nguồn đặc tả** [`UC-01`](../../../01-phantich/use-cases/UC-01-dang-ky-tai-khoan/dac-ta.md)
- **Endpoint liên quan** `POST /api/auth/register`. [Hợp đồng API TV1](../../../02-thietke/04-hop-dong-api.md)
- **Quy tắc thiết kế kiểm chứng** Dùng tài khoản thử riêng, cô lập dữ liệu mỗi ca và kiểm tra trạng thái trước/sau thao tác ghi. Với ca mạng, chặn yêu cầu trước khi tới máy chủ trừ khi ca nêu khác. Cột kết quả ghi trạng thái thực thi của từng ca trong tài liệu này.

## 1. `US-01.1` — Đăng ký tài khoản

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
|---|---|---|---|---|---|---|---|
| `TC-01.1.1.1-1` | `AC-01.1.1.1` | Happy Path | Email chưa tồn tại và cấu hình hợp lệ | Gửi email có khoảng trắng hai đầu và chữ hoa, mật khẩu hợp lệ | `201`, lưu email chuẩn hóa, hash bcrypt và cấp cookie httpOnly | Vitest · [auth.test.ts L481](../../../../tests/auth.test.ts#L481) | Pass |
| `TC-01.1.2.1-1` | `AC-01.1.2.1` | Alternative | Email mới | Bỏ trường `phone` | `201`, `phone=null` | API · [auth.test.ts L563](../../../../tests/auth.test.ts#L563) | Pass |
| `TC-01.1.2.2-1` | `AC-01.1.2.2` | Alternative | Email mới | Gửi thêm `role=ADMIN` | `201`, tài khoản vẫn có role `USER` | Vitest · [auth.test.ts L505](../../../../tests/auth.test.ts#L505) | Pass |
| `TC-01.1.3.1-1` | `AC-01.1.3.1` | Exception | Email có 255 ký tự, đúng mẫu còn lại | Gửi đăng ký trực tiếp qua API | `400 VALIDATION_ERROR`, không tạo tài khoản | API · [auth.test.ts L530](../../../../tests/auth.test.ts#L530) · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |
| `TC-01.1.3.2-1` | `AC-01.1.3.2` | Exception | Email có 254 ký tự, đúng mẫu và chưa dùng | Gửi đăng ký với mật khẩu 7 ký tự ASCII | `400 VALIDATION_ERROR`, không tạo tài khoản | API · [auth.test.ts L530](../../../../tests/auth.test.ts#L530) · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |
| `TC-01.1.3.3-1` | `AC-01.1.3.3` | Exception | Mật khẩu có 73 byte UTF-8 | Gửi đăng ký | `400 VALIDATION_ERROR` | API · [auth.test.ts L530](../../../../tests/auth.test.ts#L530) · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |
| `TC-01.1.2.3-1` | `AC-01.1.2.3` | Alternative | Email đúng mẫu dài 254 ký tự và mật khẩu 8 byte ASCII | Gửi đăng ký | `201` | API · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |
| `TC-01.1.2.4-1` | `AC-01.1.2.4` | Alternative | Email mới và mật khẩu 72 byte ASCII | Gửi đăng ký | `201` | API · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |
| `TC-01.1.4.1-1` | `AC-01.1.4.1` | Timeout | Biểu mẫu hợp lệ, request bị ngắt trước khi tới máy chủ | Gửi biểu mẫu | Hiện lỗi kết nối, giữ dữ liệu, nút gửi khả dụng | UI · [Biên bản TV1](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/verification.md) · [Light](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/TC-01.1.4.1-1-light.png) · [Dark](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/TC-01.1.4.1-1-dark.png) | Pass |
| `TC-01.1.5.1-1` | `AC-01.1.5.1` | Conflict | Chưa có email, hai yêu cầu chung email chuẩn hóa | Gửi đồng thời | Một `201`, một `409 CONFLICT`, DB có đúng một tài khoản | Vitest concurrency · [auth.test.ts L523](../../../../tests/auth.test.ts#L523) · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |

## 2. Phân vùng tương đương và giá trị biên

| Dữ liệu | Phân vùng hợp lệ | Phân vùng không hợp lệ |
|---|---|---|
| Email sau trim | Khớp mẫu email, đến 254 đơn vị UTF-16 | Thiếu @, thiếu dấu chấm sau @, có khoảng trắng nội bộ hoặc từ 255 đơn vị UTF-16 |
| Mật khẩu đăng ký | Từ 8 điểm mã Unicode và đến 72 byte UTF-8 | 7 đơn vị UTF-16 hoặc 73 byte UTF-8 |
| Họ tên sau trim | 2, 100 đơn vị UTF-16 | 1, 101 đơn vị UTF-16 |

## Hồi quy V2 - TV5 tiếp nhận TV1 (20/12/2026)

| Mã TC V2 | Điều kiện/thao tác | Kết quả mong đợi | Bằng chứng trong tests/auth.test.ts | Kết quả |
|---|---|---|---|---|
| TC-01-V2-01 | Mật khẩu 4 emoji và tên có Cc/Cf | 400, không ghi dữ liệu | TV1-04: chặn Unicode vô hình, mật khẩu 4 emoji, Referer lạ và same-site thiếu Origin | Pass (tự động) |
| TC-01-V2-02 | Register lần thứ sáu trong cửa sổ | 429 RATE_LIMITED, không tạo user thứ sáu | TC-02-V2-04: login thành công reset hạn mức, register lần thứ sáu trả 429 | Pass (tự động) |
| TC-01-V2-03 | 8 emoji hợp lệ và Referer ngoài origin | Đủ 8 điểm mã được parser chấp nhận; request Referer lạ bị chặn 403 | TC-01-V2-03: 8 điểm mã Unicode hợp lệ; đăng ký qua Referer lạ bị chặn trước khi ghi | Pass (tự động) |

Kết quả đối chiếu: npm.cmd run check đạt 670/670 test trong 18 file trên prisma/test.db cô lập. Không dùng dev.db để chạy Vitest. Test lỗi DB chỉ thay method update trong phạm vi ca kiểm thử và khôi phục sau đó; các truy vấn còn lại dùng SQLite thật.

Kết quả ngày 21/12/2026 có liên kết tại từng dòng. [Biên bản TV1](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/verification.md) phân biệt kết quả API và giao diện.

Mã TC V2 trong bảng đối chiếu trực tiếp tên test; giữ mã TC-F01 lịch sử để không đứt truy vết.

### Thực thi giao diện V2 ngày 20/12/2026

Đã kiểm tra đăng ký bằng form ở Light/Dark: tạo tài khoản, chuyển `/listings`, API hồ sơ trả 200.
[Báo cáo chung 14/14 lượt Pass](../UC-03-cap-nhat-ho-so-va-anh/evidence/v2-browser-execution.md).
Các ca âm/biên UI ngoài phạm vi báo cáo vẫn giữ trạng thái cũ, không suy ra đã chạy từ test API.
