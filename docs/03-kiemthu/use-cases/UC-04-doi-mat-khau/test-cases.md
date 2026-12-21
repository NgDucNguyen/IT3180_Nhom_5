# Test Cases — UC-04 — Đổi mật khẩu

- **Nguồn đặc tả** [`UC-04`](../../../01-phantich/use-cases/UC-04-doi-mat-khau/dac-ta.md)
- **Endpoint liên quan** `PATCH /api/auth/password`. [Hợp đồng API TV1](../../../02-thietke/04-hop-dong-api.md)
- **Quy tắc thiết kế kiểm chứng** Dùng tài khoản thử riêng, cô lập dữ liệu mỗi ca và kiểm tra trạng thái trước/sau thao tác ghi. Với ca mạng, chặn yêu cầu trước khi tới máy chủ trừ khi ca nêu khác. Cột kết quả ghi trạng thái thực thi của từng ca trong tài liệu này.

## 1. `US-04.1` — Đổi mật khẩu

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
|---|---|---|---|---|---|---|---|
| `TC-04.1.1.1-1` | `AC-04.1.1.1` | Happy Path | Có phiên ACTIVE và mật khẩu hiện tại đúng | Gửi mật khẩu mới hợp lệ, xác nhận khớp | `200`, hash mới, xóa cookie và UI chuyển tới trang đăng nhập | Vitest + UI · [auth.test.ts L718](../../../../tests/auth.test.ts#L718) · [Biên bản TV5](../UC-03-cap-nhat-ho-so-va-anh/evidence/v2-browser-execution.md) · [Light](evidence/V2-password-changed-light.png) · [Dark](evidence/V2-password-changed-dark.png) | Pass |
| `TC-04.1.2.1-1` | `AC-04.1.2.1` | Alternative | Tài khoản dùng mật khẩu seed 6 ký tự | Đổi sang mật khẩu mới dài 8 ký tự ASCII | `200`, chấp nhận mật khẩu hiện tại ngắn | API · [auth.test.ts L718](../../../../tests/auth.test.ts#L718) · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |
| `TC-04.1.2.2-1` | `AC-04.1.2.2` | Alternative | Có phiên ACTIVE | Đổi sang mật khẩu mới dài đúng 72 byte UTF-8 | `200` | API · [auth.test.ts L755](../../../../tests/auth.test.ts#L755) · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |
| `TC-04.1.3.1-1` | `AC-04.1.3.1` | Exception | Mật khẩu mới có 7 điểm mã | Gửi đổi mật khẩu | `400`, giữ hash cũ | API · [auth.test.ts L755](../../../../tests/auth.test.ts#L755) · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |
| `TC-04.1.3.2-1` | `AC-04.1.3.2` | Exception | Mật khẩu mới có 73 byte UTF-8 | Gửi đổi mật khẩu | `400`, giữ hash cũ | API · [auth.test.ts L755](../../../../tests/auth.test.ts#L755) · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |
| `TC-04.1.3.3-1` | `AC-04.1.3.3` | Exception | Mật khẩu mới trùng mật khẩu hiện tại | Gửi đổi mật khẩu | `400`, giữ hash cũ | API · [auth.test.ts L755](../../../../tests/auth.test.ts#L755) | Pass |
| `TC-04.1.3.4-1` | `AC-04.1.3.4` | Exception | Mật khẩu xác nhận không khớp | Gửi đổi mật khẩu | `400`, giữ hash cũ | API · [auth.test.ts L755](../../../../tests/auth.test.ts#L755) | Pass |
| `TC-04.1.3.5-1` | `AC-04.1.3.5` | Exception | Có phiên nhưng mật khẩu hiện tại sai | Gửi yêu cầu hợp lệ về định dạng | `401 UNAUTHENTICATED`, giữ hash cũ | Vitest · [auth.test.ts L743](../../../../tests/auth.test.ts#L743) | Pass |
| `TC-04.1.3.6-1` | `AC-04.1.3.6` | Exception | Có phiên của tài khoản LOCKED | Gửi đổi mật khẩu | `403 FORBIDDEN`, giữ hash cũ | Vitest · [auth.test.ts L784](../../../../tests/auth.test.ts#L784) | Pass |
| `TC-04.1.4.1-1` | `AC-04.1.4.1` | Timeout | Request bị ngắt trước máy chủ | Gửi biểu mẫu đổi mật khẩu | Báo lỗi kết nối, cho thao tác lại, DB giữ hash cũ | UI · [Biên bản TV1](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/verification.md) · [Light](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/TC-04.1.4.1-1-light.png) · [Dark](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/TC-04.1.4.1-1-dark.png) | Pass |
| `TC-04.1.5.1-1` | `AC-04.1.5.1` | Conflict | Hai request đã xác minh cùng hash cũ | Cho hai request cập nhật đồng thời | Một `200`, một `409 CONFLICT`, hash lưu là của yêu cầu thành công | Vitest concurrency · [auth.test.ts L798](../../../../tests/auth.test.ts#L798) · [Kiểm tra bổ sung](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/api.md) | Pass |

## 2. Phân vùng tương đương và giá trị biên

| Dữ liệu | Phân vùng hợp lệ | Phân vùng không hợp lệ |
|---|---|---|
| Mật khẩu hiện tại | 1–72 byte UTF-8 và khớp hash | 0 byte, 73 byte hoặc sai mật khẩu |
| Mật khẩu mới | 8 điểm mã đến 72 byte UTF-8, khác mật khẩu cũ | 7 điểm mã, 73 byte hoặc trùng mật khẩu cũ |
| Xác nhận | Bằng mật khẩu mới | Khác mật khẩu mới |

## Hồi quy V2 - TV5 tiếp nhận TV1 (20/12/2026)

| Mã TC V2 | Điều kiện/thao tác | Kết quả mong đợi | Bằng chứng trong tests/auth.test.ts | Kết quả |
|---|---|---|---|---|
| TC-04-V2-01 | Đổi mật khẩu thành công, truy cập lại bằng JWT cũ | tokenVersion tăng 1; JWT cũ 401; login mật khẩu mới cấp tv mới và truy cập được | TV1-01: đổi mật khẩu thu hồi phiên khác và đăng nhập lại dùng phiên bản mới | Pass (tự động) |
| TC-04-V2-02 | Mật khẩu hiện tại sai, newPassword sai biên hoặc đổi đồng thời | 401/400/409 theo ca, không ghi sai hash | Các test TC-F01-05-01-02-1, TC-F01-05-01-03-1, TC-F01-05-01-05-1 đã có | Pass (tự động) |

Kết quả đối chiếu: npm.cmd run check đạt 670/670 test trong 18 file trên prisma/test.db cô lập. Không dùng dev.db để chạy Vitest. Test lỗi DB chỉ thay method update trong phạm vi ca kiểm thử và khôi phục sau đó; các truy vấn còn lại dùng SQLite thật.

Kết quả ngày 21/12/2026 có liên kết tại từng dòng. [Biên bản TV1](../UC-03-cap-nhat-ho-so-va-anh/evidence/tv1-20261221/verification.md) phân biệt kết quả API và giao diện.

Mã TC V2 trong bảng đối chiếu trực tiếp tên test; giữ mã TC-F01 lịch sử để không đứt truy vết.

### Thực thi giao diện V2 ngày 20/12/2026

Đã kiểm tra đổi mật khẩu ở Light/Dark: chuyển `/login?passwordChanged=1`, phiên trên browser context khác nhận 401,
đăng nhập lại được bằng mật khẩu mới.
[Báo cáo chung 14/14 lượt Pass](../UC-03-cap-nhat-ho-so-va-anh/evidence/v2-browser-execution.md).
Các ca giao diện âm/biên ngoài báo cáo giữ trạng thái cũ.
