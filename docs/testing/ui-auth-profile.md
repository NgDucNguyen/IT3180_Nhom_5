# Kiểm thử giao diện F01 — Auth và Hồ sơ

**Mốc kiểm chứng:** `main` tại `ceb72cb`, ngày 10/12/2026. Chạy tương tác trên Chrome bằng Playwright, Next.js dev với Webpack, Node.js 24 và SQLite tạm đã seed. Một tài khoản mẫu được chuyển sang `LOCKED` trên DB tạm cho ca 03. Các bước dưới đây có thể lặp lại thủ công.

**Kết quả: 12/12 Pass.** DB seed có năm tài khoản mẫu. Trên commit được kiểm tra, form đăng nhập có bốn nút điền nhanh (Admin, Người mua, An Tech Store, Bình Mobile). Tài khoản Chi được nhập trực tiếp ở ca khóa tài khoản.

| Mã | Route / Điều kiện | Thao tác | Kết quả đã quan sát | Trạng thái |
|---|---|---|---|---|
| UI-AUTH-01 | `/login`, khách | Lần lượt bấm từng nút demo hiện có. | Cả bốn nút điền email tương ứng và mật khẩu mẫu. Trang vẫn ở `/login`. | Pass |
| UI-AUTH-02 | `/login`, tài khoản hợp lệ | Đổi mật khẩu đã điền thành giá trị sai rồi gửi. | Hiện lỗi email hoặc mật khẩu không đúng, không điều hướng. | Pass |
| UI-AUTH-03 | `/login`, tài khoản Chi bị khóa trong DB tạm | Nhập email và mật khẩu đúng, bấm Đăng nhập. | API trả 403, form hiện thông báo khóa, trình duyệt không nhận cookie phiên. | Pass |
| UI-AUTH-04 | Khách chưa đăng nhập | Truy cập trực tiếp `/profile`. | Chuyển tới `/login`. | Pass |
| UI-AUTH-05 | `/register`, email mới | Nhập dữ liệu hợp lệ ngoại trừ số điện thoại `--------`, bấm Đăng ký. | Form báo cần 8–15 chữ số và giữ trang đăng ký. | Pass |
| UI-AUTH-06 | Tiếp tục ca 05 | Thay số điện thoại bằng `+84 912 345 678` rồi gửi lại. | Chuyển tới `/listings`, có cookie phiên httpOnly. | Pass |
| UI-AUTH-07 | Tài khoản mới đã có phiên | Mở `/profile`. | Hiển thị email đã đăng ký và vai trò Người mua. | Pass |
| UI-AUTH-08 | Hồ sơ của tài khoản mới | Sửa điện thoại thành `--------`, bấm Lưu, rồi tải lại. | Hiện lỗi 8–15 chữ số và sau tải lại vẫn thấy số đã lưu trước đó. | Pass |
| UI-AUTH-09 | Hồ sơ đang sửa | Nhập tên, số điện thoại hợp lệ và đường dẫn ảnh nội bộ. Bấm Lưu. | Hiện “Đã cập nhật hồ sơ.” và Navbar hiển thị tên mới. | Pass |
| UI-AUTH-10 | Tiếp tục ca 09 | Tải lại hồ sơ rồi thu viewport còn 375 px. | Ba giá trị mới vẫn hiển thị trong form. Trang không tràn ngang. | Pass |
| UI-AUTH-11 | Có phiên | Bấm Đăng xuất trong hồ sơ rồi mở lại `/profile`. | Cookie phiên đã bị bỏ. Cả hai thao tác đưa người dùng tới `/login`. | Pass |
| UI-AUTH-12 | Tài khoản mới đã đăng xuất, viewport 375 px | Đăng nhập đúng, mở hồ sơ kiểm tra tên mới, đăng xuất rồi mở lại form đăng nhập và đăng ký. | Đăng nhập chuyển tới danh sách tin, hồ sơ giữ tên mới và cả hai form không tràn ngang. | Pass |

## Bằng chứng giao diện

Ảnh có sẵn từ các lần kiểm tra trước minh họa [đăng nhập mobile](../../src/features/auth/evidence/login-mobile.png), [đăng ký mobile](../../src/features/auth/evidence/register-mobile.png), [hồ sơ desktop](../../src/features/auth/evidence/profile-sprint2-desktop.png) và [hồ sơ mobile](../../src/features/auth/evidence/profile-sprint2-mobile.png). Kết quả bảng trên lấy từ lần chạy ghi ở đầu tài liệu. [Script smoke test Auth có sẵn](../../tests/auth-browser.mjs) và [Vitest F01](../../tests/auth.test.ts) là bằng chứng bổ trợ.
