# Kiểm thử giao diện Auth V2 - 20/12/2026

TV5 kiểm tra phần tiếp nhận TV1 trên nhánh `feat/tv5-v2-auth-takeover` bằng Chrome headless, viewport 1440 × 1080, server local cổng 3017.
CSDL riêng `prisma/tv1-ui-review-20261220.db`, tài khoản fixture tạo riêng, không sử dụng hoặc thay đổi `prisma/dev.db`.

## Kết quả

**14/14 lượt Pass**: 7 kịch bản ở mỗi chế độ Light/Dark. Không ghi nhận sự kiện JavaScript `pageerror`.
[Kết quả JSON](v2-browser-results.json) lưu từng lượt và đường dẫn ảnh.

| Kịch bản | Kiểm chứng thực tế | Light | Dark |
|---|---|---|---|
| Đăng ký qua form | Tạo tài khoản, chuyển `/listings`, `/api/auth/me` trả 200 | [Ảnh](../../UC-01-dang-ky-tai-khoan/evidence/V2-register-success-light.png) | [Ảnh](../../UC-01-dang-ky-tai-khoan/evidence/V2-register-success-dark.png) |
| Upload rồi lưu tên/SĐT | Upload PNG 201, form nhận URL mới; PATCH tên/SĐT không gửi lại avatarUrl; DB giữ avatar và city tùy chỉnh | [Ảnh](V2-profile-saved-light.png) | [Ảnh](V2-profile-saved-dark.png) |
| Đổi mật khẩu | Chuyển `/login?passwordChanged=1`; phiên khác đang đăng nhập nhận 401 ở `/api/auth/me` | [Ảnh](../../UC-04-doi-mat-khau/evidence/V2-password-changed-light.png) | [Ảnh](../../UC-04-doi-mat-khau/evidence/V2-password-changed-dark.png) |
| Login có next, Hiện/Ẩn | `/login?next=/profile` chuyển `/profile`; nút đổi type input và padding bên phải tối thiểu 48px | Pass | Pass |
| Logout-all | Hủy hộp thoại không mất phiên; xác nhận chuyển login; phiên khác nhận 401 | [Ảnh](../../UC-02-dang-nhap-dang-xuat/evidence/V2-logout-all-light.png) | [Ảnh](../../UC-02-dang-nhap-dang-xuat/evidence/V2-logout-all-dark.png) |
| Mất mạng khi login | Hiện thông báo không thể kết nối, nút gửi được mở lại | [Ảnh](../../UC-02-dang-nhap-dang-xuat/evidence/V2-login-offline-light.png) | [Ảnh](../../UC-02-dang-nhap-dang-xuat/evidence/V2-login-offline-dark.png) |
| ADMIN đăng nhập | Dù next=/profile vẫn chuyển `/admin` | Pass | Pass |

Ảnh hồ sơ Light/Dark đã được xem lại: các form và mục Bảo mật hiển thị rõ, không ghi nhận chữ hoặc nút bị chồng trong viewport đã kiểm tra.
Ảnh avatar màu đỏ là fixture PNG một pixel, không phải lỗi ảnh đại diện.

## Giới hạn và tái kiểm tra

- Bảng này xác nhận 14 lượt nêu trên; không đánh dấu mọi ca UI ở bảng test gốc là Pass.
- Chưa chủ động kích hoạt riêng loading/error boundary của Server Component bằng lỗi truy vấn server, chưa kiểm tra responsive trên điện thoại hoặc mọi nhánh lỗi upload qua UI.
- Các biên dung lượng, MIME, magic bytes, P2025, Unicode, CSRF và rate-limit đã có test tự động trong `tests/auth.test.ts`.
- Bài chạy sử dụng trình duyệt/công cụ ở thư mục tạm, không thêm dependency vào `package.json`. Bộ chọn bỏ qua form Next.js giữ ẩn khi chuyển trang.
- Khi kiểm tra lại: dùng DB riêng, chạy app local; thực hiện tuần tự các kịch bản của bảng, tạo hai browser context cho thu hồi phiên, lưu ảnh mới và đối chiếu JSON/response thực nhận.
