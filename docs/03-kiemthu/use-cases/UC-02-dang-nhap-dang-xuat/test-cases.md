# Test Cases — UC-02 — Đăng nhập và đăng xuất

- **Nguồn đặc tả** [`UC-02`](../../../01-phantich/use-cases/UC-02-dang-nhap-dang-xuat/dac-ta.md)
- **Endpoint liên quan** `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`. [Hợp đồng API TV1](../../../02-thietke/04-hop-dong-api.md)
- **Quy tắc thiết kế kiểm chứng** Dùng tài khoản thử riêng, cô lập dữ liệu mỗi ca và kiểm tra trạng thái trước/sau thao tác ghi. Với ca mạng, chặn yêu cầu trước khi tới máy chủ trừ khi ca nêu khác. Cột kết quả ghi trạng thái thực thi của từng ca trong tài liệu này.

## 1. `US-02.1` — Đăng nhập và đăng xuất

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
|---|---|---|---|---|---|---|---|
| `TC-02.1.1.1-1` | `AC-02.1.1.1` | Happy Path | Tài khoản ACTIVE, mật khẩu đúng | Đăng nhập | `200`, cấp cookie và UI chuyển tới `/listings` | Vitest + UI · [auth.test.ts L568](../../../../tests/auth.test.ts#L568) · [Biên bản TV5](../UC-03-cap-nhat-ho-so-va-anh/evidence/v2-browser-execution.md) · [Đăng nhập mặc định](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/verification.md) | Pass |
| `TC-02.1.1.2-1` | `AC-02.1.1.2` | Happy Path | Trình duyệt có phiên | Chọn Đăng xuất | `200`, xóa cookie và UI chuyển tới `/login` | Vitest + UI · [auth.test.ts L664](../../../../tests/auth.test.ts#L664) · [Biên bản TV1](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/verification.md) · [Light](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/TC-02.1.1.2-1-light.png) · [Dark](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/TC-02.1.1.2-1-dark.png) | Pass |
| `TC-02.1.2.1-1` | `AC-02.1.2.1` | Alternative | Cookie đã vắng mặt | Gọi logout lại | `200`, gửi chỉ thị hết hạn cookie | Vitest · [auth.test.ts L664](../../../../tests/auth.test.ts#L664) · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |
| `TC-02.1.3.1-1` | `AC-02.1.3.1` | Exception | Tài khoản tồn tại nhưng mật khẩu sai | Gửi login | `401`, thông báo Email hoặc mật khẩu không đúng, không cấp phiên | API · [auth.test.ts L575](../../../../tests/auth.test.ts#L575) · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |
| `TC-02.1.3.2-1` | `AC-02.1.3.2` | Exception | Email chưa đăng ký | Gửi login với mật khẩu hợp lệ về định dạng | Cùng `401` và thông báo như trường hợp sai mật khẩu | Vitest · [auth.test.ts L581](../../../../tests/auth.test.ts#L581) · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |
| `TC-02.1.3.3-1` | `AC-02.1.3.3` | Exception | Tài khoản LOCKED, mật khẩu đúng | Gửi login | `403 FORBIDDEN`, không cấp phiên | Vitest · [auth.test.ts L619](../../../../tests/auth.test.ts#L619) · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |
| `TC-02.1.3.4-1` | `AC-02.1.3.4` | Exception | Tài khoản ACTIVE, request cross-site | Gọi logout | `403 FORBIDDEN`, không gửi chỉ thị hết hạn cookie | Vitest · [auth.test.ts L657](../../../../tests/auth.test.ts#L657) · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |
| `TC-02.1.4.1-1` | `AC-02.1.4.1` | Timeout | Request login bị ngắt trước khi tới máy chủ | Gửi biểu mẫu hợp lệ | Báo lỗi kết nối và cho gửi lại | UI · [Biên bản TV5](../UC-03-cap-nhat-ho-so-va-anh/evidence/v2-browser-execution.md) · [Light](evidence/V2-login-offline-light.png) · [Dark](evidence/V2-login-offline-dark.png) | Pass |
| `TC-02.1.4.2-1` | `AC-02.1.4.2` | Timeout | JWT hết hạn | Gọi GET me bằng cookie đó | `401 UNAUTHENTICATED` | API · [auth.test.ts L599](../../../../tests/auth.test.ts#L599) · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |
| `TC-02.1.5.1-1` | `AC-02.1.5.1` | Conflict | Phiên vừa cấp và quản trị viên đã khóa tài khoản | Gọi GET me | `403 FORBIDDEN` theo trạng thái mới, dù JWT còn hạn | Vitest · [auth.test.ts L630](../../../../tests/auth.test.ts#L630) · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |

## 2. Phân vùng tương đương và giá trị biên

| Dữ liệu | Phân vùng hợp lệ | Phân vùng không hợp lệ |
|---|---|---|
| Email | Đúng mẫu và tối đa 254 đơn vị UTF-16 | Sai mẫu hoặc từ 255 đơn vị UTF-16 |
| Mật khẩu đăng nhập | Từ 1 đến 72 byte UTF-8, gồm mật khẩu seed ngắn | Rỗng hoặc từ 73 byte UTF-8 |
| JWT tại thời điểm kiểm tra | `exp > now` và chữ ký hợp lệ | `exp = now` hoặc chữ ký sai |

## Hồi quy V2 - TV5 tiếp nhận TV1 (20/12/2026)

| Mã TC V2 | Điều kiện/thao tác | Kết quả mong đợi | Bằng chứng trong tests/auth.test.ts | Kết quả |
|---|---|---|---|---|
| TC-02-V2-01 | JWT_SECRET mẫu ngoài test; email chưa tồn tại | Từ chối cấu hình mẫu; login không tồn tại chạy bcrypt hash cost 10 rồi trả 401 | TV1-02: chặn secret mẫu ngoài test và chạy bcrypt khi email không tồn tại | Pass (tự động) |
| TC-02-V2-02 | Sliding window IP/email, hết hạn và reset | Chặn theo một trong hai bucket, hết cửa sổ/reset cho phép lại | TV1-03: sliding window chặn theo IP hoặc email, hết cửa sổ và reset cho phép lại | Pass (tự động) |
| TC-02-V2-03 | next nội bộ, ADMIN, link ngoài/mã hóa | Giữ next an toàn; ADMIN về /admin; link không hợp lệ về /listings | TV1-07: next nội bộ giữ bộ lọc, ADMIN về admin, link ngoài hoặc mã hóa độc hại về khám phá | Pass (tự động) |
| TC-02-V2-04 | Login đúng sau chín lần sai | Đăng nhập được trong hạn mức và reset; chín lần sai kế tiếp chưa bị 429 | TC-02-V2-04: login thành công reset hạn mức, register lần thứ sáu trả 429 | Pass (tự động) |
| TC-02-V2-05 | Đăng xuất mọi thiết bị, chủ khác và LOCKED | 200, xóa cookie, phiên cũ 401; user khác không bị tăng phiên bản; LOCKED 403 | TC-02-V2-05: logout-all chỉ tăng phiên bản của chủ phiên, chặn LOCKED và JWT cũ | Pass (tự động) |
| TC-02-V2-06 | Logout-all Guest/CSRF | 401/403; no-store và tăng phiên bản khi hợp lệ | TV1-08: logout-all thu hồi mọi phiên, giữ tài khoản khác và chặn Guest/CSRF | Pass (tự động) |

Kết quả đối chiếu: npm.cmd run check đạt 670/670 test trong 18 file trên prisma/test.db cô lập. Không dùng dev.db để chạy Vitest. Test lỗi DB chỉ thay method update trong phạm vi ca kiểm thử và khôi phục sau đó; các truy vấn còn lại dùng SQLite thật.

Kết quả ngày 21/12/2026 có liên kết tại từng dòng. [Biên bản TV1](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/verification.md) phân biệt kết quả API và giao diện.

Mã TC V2 trong bảng đối chiếu trực tiếp tên test; giữ mã TC-F01 lịch sử để không đứt truy vết.

### Thực thi giao diện V2 ngày 20/12/2026

Đã kiểm tra Light/Dark: next=/profile, Hiện/Ẩn và padding ô mật khẩu, ADMIN về /admin,
hủy/xác nhận logout-all và thu hồi phiên khác, lỗi mạng khi login mở lại nút gửi.
[Báo cáo chung 14/14 lượt Pass](../UC-03-cap-nhat-ho-so-va-anh/evidence/v2-browser-execution.md).
Các kịch bản chưa được nêu trong báo cáo không tự chuyển sang Pass.
