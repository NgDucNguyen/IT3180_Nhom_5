# TV1 — Kiểm thử lại lỗi 404 ảnh hồ sơ (21/12/2026)

- Base V2: `a27d0207b2c448cbc45e9ac306c4451e80d33daa`; lỗi gốc được ghi nhận tại PR #87.
- Nguyên nhân: Next.js 16.4.6 ở production lập danh sách file public khi khởi động. POST upload thành công nhưng ảnh mới không có trong danh sách đó, GET 404.
- Bản sửa: giữ nguyên thư mục lưu file, chuyển URL của ảnh mới sang `/api/auth/media/<filename>`. GET đọc file khi có yêu cầu, không cache, chỉ chấp nhận tên avatar/cover dạng UUID và đuôi JPG/PNG/WebP. Giữ nguyên quyền truy cập công khai của ảnh hồ sơ, trả MIME phù hợp, nosniff và CSP sandbox. Ảnh cũ vẫn dùng URL cũ nếu file tồn tại trước lúc khởi động server; khi thay ảnh, dọn file cũ nếu không còn tham chiếu qua bất kỳ dạng URL nào. Không sửa next.config.ts, schema hoặc code của TV khác.

## Kiểm thử giao diện

Chromium 158.0.8127.0, 1360×1100, tài khoản thử mới, SQLite cô lập. Chạy `npm run build` rồi `npm run start` một lần, upload ảnh sau khi server đang chạy; không restart/rebuild giữa các thao tác. Lặp lại trên `next dev`.

| Ca | Production Light | Production Dark | Dev Light | Dev Dark |
|---|---|---|---|---|
| TC-03.1.1.2-1: upload cover | Pass (201/200) | Pass (201/200) | Pass (201/200) | Pass (201/200) |
| Upload avatar | Pass (201/200) | Pass (201/200) | Pass (201/200) | Pass (201/200) |
| Reload trang (ảnh cover và avatar còn hiển thị) | Pass | Pass | Pass | Pass |
| Thay cover, ảnh mới 200, ảnh cũ không còn tham chiếu 404 | Pass | Pass | Pass | Pass |
| TC-03.1.2.1-1, TC-03.1.2.2-1: gỡ ảnh | Pass | Pass | Pass | Pass |

Mỗi upload kiểm tra URL lưu trong SQLite, GET công khai với phiên guest trả đúng bytes (so sánh toàn bộ nội dung), MIME image/png, no-store, nosniff và CSP sandbox; ảnh thực sự render (naturalWidth > 0). Sau reload kiểm tra cả hai ảnh, gỡ ảnh kiểm tra cả hai cột URL về null và UI bìa mặc định. Không suy ra trạng thái các ca UC khác từ lượt kiểm thử này.

- [Ảnh production Light](profile-media-light.png)
- [Ảnh production Dark](profile-media-dark.png)
- [Kết quả chi tiết production](results.json), [kết quả dev](dev-results.json).

## Kiểm thử HTTP và tự động

- Production: file PNG có sẵn trước khi start trả 200 qua cả URL cũ và Dynamic API Route mới, nội dung byte-identical; tên sai định dạng và file thiếu trả 404.
- Bổ sung 3 test trong tests/auth.test.ts: bytes/MIME/headers PNG/JPEG/WebP; tương thích tham chiếu URL cũ và mới; 404 với tên sai, path traversal, file thiếu và file đã dọn.
- `npm run build`: đạt, route mới được nhận diện dynamic.
- `npm run check`: typecheck, lint đạt; 683/683 Vitest, 18/18 tệp; Auth 103/103. Bộ test sử dụng SQLite riêng, không dùng dev.db. Do sandbox cục bộ hạn chế IPC của tsx CLI, bước seed chạy qua node --import tsx prisma/seed.ts (không sửa file cấu hình repo).

**Kết luận:** TC-03.1.1.2-1 từ Fail trước khi sửa chuyển thành Pass sau khi sửa trên cả Light và Dark. Biên bản này là lần kiểm thử sau, tách khỏi bằng chứng lịch sử PR #87 để không ghi đè kết quả trước khi sửa. Chỉ xác nhận phạm vi Auth & Hồ sơ, không thay đổi hay kết luận về ảnh tin đăng.
