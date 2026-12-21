# Test Cases — UC-03 — Cập nhật hồ sơ và ảnh

- **Nguồn đặc tả** [`UC-03`](../../../01-phantich/use-cases/UC-03-cap-nhat-ho-so-va-anh/dac-ta.md)
- **Endpoint liên quan** `GET /api/auth/me`, `PATCH /api/auth/me`, `POST /api/auth/me/media`. [Hợp đồng API TV1](../../../02-thietke/04-hop-dong-api.md)
- **Quy tắc thiết kế kiểm chứng** Dùng tài khoản thử riêng, cô lập dữ liệu mỗi ca và kiểm tra trạng thái trước/sau thao tác ghi. Với ca mạng, chặn yêu cầu trước khi tới máy chủ trừ khi ca nêu khác. Cột kết quả ghi trạng thái thực thi của từng ca trong tài liệu này.

## 1. `US-03.1` — Cập nhật hồ sơ và ảnh

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
|---|---|---|---|---|---|---|---|
| `TC-03.1.1.1-1` | `AC-03.1.1.1` | Happy Path | Có phiên ACTIVE | PATCH me chỉ với fullName mới hợp lệ | `200`, lưu tên đã trim và giữ các trường còn lại | Vitest · [auth.test.ts L385](../../../../tests/auth.test.ts#L385) · [Kiểm tra bổ sung](evidence/tv1-20261221/api.md) | Pass |
| `TC-03.1.1.2-1` | `AC-03.1.1.2` | Happy Path | Có phiên ACTIVE và tệp PNG hợp lệ | Tải tệp với kind cover | `201`, URL mới chỉ lưu vào coverUrl và ảnh được hiển thị | API + UI · [auth.test.ts L77](../../../../tests/auth.test.ts#L77) · [Biên bản TV1](evidence/tv1-20261221/verification.md) · [Light](evidence/tv1-20261221/TC-03.1.1.2-1-light.png) · [Dark](evidence/tv1-20261221/TC-03.1.1.2-1-dark.png) (GET ảnh trả 404) | Fail |
| `TC-03.1.2.1-1` | `AC-03.1.2.1` | Alternative | Đang có ảnh đại diện | Gỡ avatar trên hồ sơ | `200`, avatarUrl là null và UI hiện chữ cái đầu | UI · [Biên bản TV1](evidence/tv1-20261221/verification.md) · [Light](evidence/tv1-20261221/TC-03.1.2.1-1-light.png) · [Dark](evidence/tv1-20261221/TC-03.1.2.1-1-dark.png) | Pass |
| `TC-03.1.2.2-1` | `AC-03.1.2.2` | Alternative | Đang có ảnh bìa | Gỡ cover trên hồ sơ | `200`, coverUrl là null và UI hiện bìa gradient | UI · [Biên bản TV1](evidence/tv1-20261221/verification.md) · [Light](evidence/tv1-20261221/TC-03.1.2.2-1-light.png) · [Dark](evidence/tv1-20261221/TC-03.1.2.2-1-dark.png) | Pass |
| `TC-03.1.2.3-1` | `AC-03.1.2.3` | Alternative | PNG có chữ ký đúng và dài đúng 5.242.880 byte | Gửi multipart phù hợp | `201` theo kiểm tra kích thước và chữ ký hiện tại | API · [auth.test.ts L77](../../../../tests/auth.test.ts#L77) · [Kiểm tra bổ sung](evidence/tv1-20261221/api.md) | Pass |
| `TC-03.1.3.1-1` | `AC-03.1.3.1` | Exception | Không có cookie | Gọi GET me | `401 UNAUTHENTICATED` | Vitest · [auth.test.ts L594](../../../../tests/auth.test.ts#L594) · [Kiểm tra bổ sung](evidence/tv1-20261221/api.md) | Pass |
| `TC-03.1.3.2-1` | `AC-03.1.3.2` | Exception | Có phiên, payload PATCH chứa role | Gọi PATCH me | `400`, role và hồ sơ không đổi | API · [auth.test.ts L408](../../../../tests/auth.test.ts#L408) | Pass |
| `TC-03.1.3.3-1` | `AC-03.1.3.3` | Exception | Tệp dài 0 byte | Gửi upload | `400`, không lưu URL | API · [auth.test.ts L93](../../../../tests/auth.test.ts#L93) · [Kiểm tra bổ sung](evidence/tv1-20261221/api.md) | Pass |
| `TC-03.1.3.4-1` | `AC-03.1.3.4` | Exception | PNG dài 5.242.881 byte | Gửi upload | `400`, không lưu URL | API · [auth.test.ts L93](../../../../tests/auth.test.ts#L93) · [Kiểm tra bổ sung](evidence/tv1-20261221/api.md) | Pass |
| `TC-03.1.3.5-1` | `AC-03.1.3.5` | Exception | Tệp khai MIME PNG nhưng có chữ ký JPG | Gửi upload | `400`, không lưu URL | API · [auth.test.ts L93](../../../../tests/auth.test.ts#L93) · [Kiểm tra bổ sung](evidence/tv1-20261221/api.md) | Pass |
| `TC-03.1.3.6-1` | `AC-03.1.3.6` | Exception | Tệp khai PNG nhưng không có chữ ký hỗ trợ | Gửi upload | `400`, không lưu URL | API · [auth.test.ts L93](../../../../tests/auth.test.ts#L93) · [Kiểm tra bổ sung](evidence/tv1-20261221/api.md) | Pass |
| `TC-03.1.4.1-1` | `AC-03.1.4.1` | Timeout | Request sửa hồ sơ bị ngắt trước máy chủ | Bấm Lưu | Báo lỗi kết nối, mở lại nút Lưu | UI · [Biên bản TV1](evidence/tv1-20261221/verification.md) · [Light](evidence/tv1-20261221/TC-03.1.4.1-1-light.png) · [Dark](evidence/tv1-20261221/TC-03.1.4.1-1-dark.png) | Pass |
| `TC-03.1.5.1-1` | `AC-03.1.5.1` | Conflict | Tài khoản bị khóa giữa xác thực phiên và ghi PATCH | Gửi PATCH me với điều kiện cạnh tranh tái lập | `403 FORBIDDEN`, thuộc tính hồ sơ không đổi | Vitest · [auth.test.ts L450](../../../../tests/auth.test.ts#L450) | Pass |
| `TC-03.1.5.2-1` | `AC-03.1.5.2` | Conflict | Tài khoản bị khóa sau khi xác thực upload nhưng trước update | Gửi POST media với điều kiện cạnh tranh tái lập | `403 FORBIDDEN`, URL cũ giữ nguyên và tệp mới được dọn | Vitest với SQLite, khóa thật trước update · [auth.test.ts L112](../../../../tests/auth.test.ts#L112) · [Kiểm tra bổ sung](evidence/tv1-20261221/api.md) | Pass |

## 2. Phân vùng tương đương và giá trị biên

| Dữ liệu | Phân vùng hợp lệ | Phân vùng không hợp lệ |
|---|---|---|
| Kích thước ảnh | 1–5.242.880 byte ở bước kiểm tra dung lượng | 0 hoặc từ 5.242.881 byte |
| Magic bytes | JPEG `FF D8 FF`, PNG `89 50 4E 47 0D 0A 1A 0A`, WebP `RIFF` tại 0 và `WEBP` tại 8 | Thiếu chữ ký, chữ ký khác hoặc không khớp MIME đã khai báo |
| URL ảnh | Đường dẫn nội bộ, HTTP(S) hợp lệ hoặc null | Chuỗi trên 2048 điểm mã Unicode, chứa dấu gạch chéo ngược/ký tự điều khiển hoặc URL có thông tin xác thực |

## Hồi quy V2 - TV5 tiếp nhận TV1 (20/12/2026)

| Mã TC V2 | Điều kiện/thao tác | Kết quả mong đợi | Bằng chứng trong tests/auth.test.ts | Kết quả |
|---|---|---|---|---|
| TC-03-V2-01 | Upload PNG/JPEG/WebP, đổi avatar, giữ tham chiếu user khác | 201, URL đúng loại ảnh, file cũ hết tham chiếu được dọn | TC-03-V2-01: upload PNG/JPEG/WebP, thay ảnh dọn file cũ và giữ ảnh khác còn được tham chiếu | Pass (tự động) |
| TC-03-V2-02 | Guest/CSRF/LOCKED, sai magic/MIME/kind, file rỗng, hơn 5 MiB, multipart hơn 6 MiB | 401/403/400 tương ứng, không lưu ảnh mới | TC-03-V2-02: chặn Guest, CSRF, LOCKED, sai MIME/magic/kind, file rỗng và quá 5 MB | Pass (tự động) |
| TC-03-V2-03 | DB ghi lỗi hoặc P2025 | 500/403, dọn file mới và giữ avatar trước đó | TC-03-V2-03: lỗi DB và P2025 dọn file mới, giữ ảnh đã lưu trước đó | Pass (tự động) |

Kết quả đối chiếu: npm.cmd run check đạt 670/670 test trong 18 file trên prisma/test.db cô lập. Không dùng dev.db để chạy Vitest. Test lỗi DB chỉ thay method update trong phạm vi ca kiểm thử và khôi phục sau đó; các truy vấn còn lại dùng SQLite thật.

Kết quả ngày 21/12/2026 có liên kết tại từng dòng. [Biên bản TV1](evidence/tv1-20261221/verification.md) phân biệt kết quả API và giao diện.

Mã TC V2 trong bảng đối chiếu trực tiếp tên test; giữ mã TC-F01 lịch sử để không đứt truy vết.

### Thực thi giao diện V2 ngày 20/12/2026

Đã kiểm tra Light/Dark: city tùy chỉnh còn được chọn, upload PNG thành công, form nhận URL avatar mới,
lưu tên/SĐT không gửi lại avatarUrl và không làm mất ảnh đã upload.
[Báo cáo 14/14 lượt Pass và ảnh](evidence/v2-browser-execution.md).
Loading/error boundary khi truy vấn server lỗi và các viewport khác chưa được chủ động kiểm tra trong lượt này.
