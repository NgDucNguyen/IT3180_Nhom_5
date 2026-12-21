# TV1 – Kết quả kiểm thử tài khoản và hồ sơ ngày 21/12/2026

**44/45 ca gốc đạt. TC-03.1.1.2-1 chưa đạt ở cả hai chế độ vì ảnh bìa mới trả HTTP 404.** Giữ nguyên 14 dòng bổ sung V2 đã có trong bốn bảng.

Mã nguồn [a27d020](https://github.com/NgDucNguyen/IT3180_Nhom_5/commit/a27d0207b2c448cbc45e9ac306c4451e80d33daa). Next.js 16.4.6 production local, Node 24.24.0, Chromium headless 158.0.8127.0, khung nhìn 1360 × 1100. Tách riêng SQLite cho trình duyệt, Vitest gốc và bài bổ sung. Không dùng prisma/dev.db.

| Nhóm | Kết quả |
|---|---|
| API và Vitest | 35/35 dòng gốc đạt khi đối chiếu [bộ gốc](../../../../../../tests/auth.test.ts) và [kiểm tra bổ sung](api.md). |
| Giao diện đã có bằng chứng | Dùng [biên bản TV5](../v2-browser-execution.md) cho đăng nhập, mất mạng khi đăng nhập và đổi mật khẩu. Biên bản TV5 có next=/profile. Khi chuẩn bị ca đăng xuất, TV1 đăng nhập không có next và xác nhận HTTP 200 cùng đích /listings ở cả hai chế độ. |
| 7 ca giao diện bổ sung | 12/14 lượt đạt. [Kết quả và SHA-256 của ảnh](results.json). |
| Kiểm tra toàn dự án | npm run build đạt. npm run check đạt TypeScript, ESLint và 680/680 bài trên 18 tệp. Tệp thử bổ sung nằm ngoài lần chạy này. Môi trường chặn IPC của tsx CLI nên trình chạy cục bộ gọi cùng tệp seed bằng node --import tsx. |

## Kết quả trên trình duyệt

| Mã ca | Kiểm tra thực tế | Sáng | Tối |
|---|---|---|---|
| TC-01.1.4.1-1 | Ngắt POST đăng ký trước máy chủ. Biểu mẫu giữ họ tên, email và hai ô mật khẩu. Nút gửi hoạt động lại. | [Pass](TC-01.1.4.1-1-light.png) | [Pass](TC-01.1.4.1-1-dark.png) |
| TC-02.1.1.2-1 | Đăng nhập thường rồi đăng xuất từ menu. POST trả 200, cookie phiên biến mất, trang chuyển sang /login và GET me trả 401. | [Pass](TC-02.1.1.2-1-light.png) | [Pass](TC-02.1.1.2-1-dark.png) |
| TC-03.1.1.2-1 | POST media trả 201 và chỉ cập nhật coverUrl. GET ảnh mới trả 404, giao diện hiển thị bìa mặc định. | [Fail](TC-03.1.1.2-1-light.png) | [Fail](TC-03.1.1.2-1-dark.png) |
| TC-03.1.2.1-1 | Từ ảnh đại diện hiển thị được, gỡ ảnh trả 200. SQLite lưu null và giao diện hiện chữ M. | [Pass](TC-03.1.2.1-1-light.png) | [Pass](TC-03.1.2.1-1-dark.png) |
| TC-03.1.2.2-1 | Từ bìa hiển thị được, gỡ bìa trả 200. SQLite lưu null và giao diện hiện bìa mặc định. | [Pass](TC-03.1.2.2-1-light.png) | [Pass](TC-03.1.2.2-1-dark.png) |
| TC-03.1.4.1-1 | Đổi tên rồi ngắt PATCH me. Có lỗi kết nối, nút Lưu hoạt động lại và dữ liệu cũ giữ nguyên. | [Pass](TC-03.1.4.1-1-light.png) | [Pass](TC-03.1.4.1-1-dark.png) |
| TC-04.1.4.1-1 | Ngắt PATCH password. Có lỗi kết nối, nút đổi mật khẩu hoạt động lại và hash trong SQLite không đổi. | [Pass](TC-04.1.4.1-1-light.png) | [Pass](TC-04.1.4.1-1-dark.png) |

## Tái hiện lỗi ảnh bìa

1. Chạy bản build bằng next start, đăng nhập bằng tài khoản thử và mở /profile.
2. Chọn PNG hợp lệ 960 × 250 làm bìa. Kiểm tra POST /api/auth/me/media trả 201 và SQLite lưu coverUrl, avatarUrl vẫn null.
3. Theo dõi GET /uploads/profiles/cover-….png. Trình duyệt nhận 404 dù tệp đã được ghi. Ảnh không hiển thị, giao diện quay lại bìa mặc định. Khi chuẩn bị dữ liệu cũng ghi nhận ảnh đại diện mới có biểu hiện tương tự.

Để kiểm tra độc lập hai thao tác gỡ, dùng tài khoản có sẵn ảnh trước lúc khởi động máy chủ. Xác nhận GET trả 200 và cả hai ảnh hiển thị trước khi thao tác. Các ca mất mạng chặn đúng yêu cầu tại trình duyệt trước khi đến máy chủ. Kiểm tra thông báo, trạng thái nút và dữ liệu sau thao tác.
