# Minh chứng UI thông báo V2 - TV5

Ngày chạy: **21/12/2026**. Người thực hiện: **TV5 - Nguyễn Đức Nguyên**.
Phạm vi: đúng hai dòng UI còn chờ ở mục 4 của UC-17 trong danh sách minh chứng nhóm; không nhận phần Auth UC-01..04 trong đợt này.

## Môi trường và dữ liệu

- Code được kiểm chứng: `e1de006ae34c78aa4e766be7dc6f83f780a2db2e`, nhánh tích hợp `v2` đã có PR #79 và #80.
- Chrome local, viewport **1440 × 1050**, chạy đủ Light/Dark.
- Ứng dụng production local `http://localhost:3021` sau `npm run build`. Dev server bị HMR làm gián đoạn lượt đầu, nên kết quả chốt dưới đây chỉ lấy từ lượt production hoàn tất.
- Snapshot SQLite riêng `prisma/tv5-ui-notification-20261221.db`, tạo từ `prisma/test.db` khi không có test đang chạy. Không đọc/ghi `prisma/dev.db` để tạo minh chứng; không commit DB hoặc cookie.
- Hai tài khoản fixture riêng: người bán nhận thông báo và người mua gửi yêu cầu trên tin của người bán. Các bài phân trang dùng 24 thông báo: mua/đổi/chat/kiểm duyệt, 16 chưa đọc. Script xóa fixture sau khi kết thúc.

## Kết quả đối chiếu hai dòng còn thiếu

**16/16 lượt Pass**: 8 kịch bản × 2 theme. Có 18 ảnh, gồm hai ảnh trạng thái đang cập nhật. [JSON UI](notification-ui-results.json) ghi assertion từng lượt; [JSON visibility](notification-visibility-results.json) ghi số GET trước/sau khi ẩn tab. Không phát hiện `pageerror` ở runner Playwright.

| Mã minh chứng | Nội dung đã kiểm tra | Light | Dark |
|---|---|---|---|
| V2-NOTIFY-01 | Mở chuông tại `/transactions`, bấm Xem tất cả thông báo tới `/notifications`; đúng theme, total 24, trang mặc định 10 dòng | [Ảnh](V2-NOTIFY-01-light.png) | [Ảnh](V2-NOTIFY-01-dark.png) |
| V2-NOTIFY-02 | Lọc Giao dịch + Chưa đọc: 8 kết quả; limit=5, trang 1 có 5, trang 2 có 3; giữ bộ lọc và không lặp item | [Ảnh](V2-NOTIFY-02-light.png) | [Ảnh](V2-NOTIFY-02-dark.png) |
| V2-NOTIFY-03 | Nhóm Chat/Kiểm duyệt có 6 dòng mỗi nhóm; xóa lọc về 24; đọc một tin nhận PATCH 200, chuyển `/transactions`, DB unread 16→15 và tin không còn trong lọc chưa đọc | [Ảnh](V2-NOTIFY-03-light.png) | [Ảnh](V2-NOTIFY-03-dark.png) |
| V2-NOTIFY-04 | Giữ request PATCH chưa gửi tới server: nút Đang cập nhật bị khóa, aria-busy=true; cho request đi tiếp nhận 200, DB unread=0, lọc chưa đọc rỗng | [Kết quả](V2-NOTIFY-04-light.png), [đang chờ](V2-NOTIFY-loading-light.png) | [Kết quả](V2-NOTIFY-04-dark.png), [đang chờ](V2-NOTIFY-loading-dark.png) |
| V2-NOTIFY-05 | Chặn riêng PATCH read-all như mất mạng: hiện lỗi, nút dùng lại được, DB vẫn 16 chưa đọc | [Ảnh](V2-NOTIFY-05-light.png) | [Ảnh](V2-NOTIFY-05-dark.png) |
| V2-NOTIFY-06 | Bỏ chặn mạng, bấm lại: ghi thành công, unread=0 | [Ảnh](V2-NOTIFY-06-light.png) | [Ảnh](V2-NOTIFY-06-dark.png) |
| V2-NOTIFY-07 | Đứng yên tại `/transactions`; tài khoản người mua khác gửi yêu cầu qua API thật nhận 201; badge người bán tự tăng 0→1 trong cửa sổ đợi 22 giây, không reload thủ công | [Ảnh](V2-NOTIFY-07-light.png) | [Ảnh](V2-NOTIFY-07-dark.png) |
| V2-NOTIFY-08 | Chuyển sang tab khác thật, document.hidden=true; thêm yêu cầu mua từ người khác khi tab ẩn; 18 giây không có GET thông báo mới. Quay lại tab cập nhật badge 1→2 trong 5 giây | [Ảnh](V2-NOTIFY-08-light.png) | [Ảnh](V2-NOTIFY-08-dark.png) |

Ca visibility sử dụng CDP thuần và kích hoạt target/tab Chromium, không ghi đè `document.hidden`, không phát `visibilitychange` giả, không rút ngắn chu kỳ 15 giây của ứng dụng. JSON lưu thời gian thực và số request của riêng target nhận thông báo. Ảnh chụp trạng thái đã quay lại; bằng chứng không polling lúc ẩn nằm trong số đo JSON, không suy ra chỉ từ ảnh.

## Phạm vi kết luận

- Hai dòng **Trang /notifications Light/Dark** và **Badge tại /transactions hoặc /chat** đủ minh chứng cho phạm vi đã nêu; chọn `/transactions` theo điều kiện “hoặc”, không khẳng định đã kiểm tra `/chat` trong lượt này.
- Loading/error được kiểm chứng ở thao tác ghi thông báo: request chậm, nút chờ, lỗi kết nối và thử lại. Không chủ động gây lỗi truy vấn server để kiểm tra riêng Next.js `error.tsx`, không dùng kết quả này thay minh chứng mọi server error boundary hoặc mobile.
- Lỗi mạng hiển thị thực tế `Failed to fetch`; ca đạt vì lỗi được hiển thị, giữ dữ liệu và mở lại nút. Đây không phải xác nhận thông báo lỗi đã được Việt hóa.
- Chưa sửa hạn chế optimistic update khi bấm một tin trong dropdown chuông của TV4; kiểm tra đọc một tin ở đây thao tác trên trang `/notifications`.
- Không sửa code nghiệp vụ, schema, package, Auth hoặc component của TV4. Các fixture thông báo không thay bằng chứng phát thông báo thật: ca badge sử dụng POST yêu cầu mua thật từ tài khoản khác.

## Tái hiện

Yêu cầu Chrome và module Playwright đã có sẵn ngoài repo. Runner Playwright nhận `TV5_PLAYWRIGHT_MODULE` nếu đường dẫn khác; không thêm dependency vào `package.json`. Runner CDP dùng Chrome + WebSocket của Node 22, cổng debug trống tự chọn và profile tạm riêng.

1. Chạy `npm run check`; khi hoàn tất, copy `prisma/test.db` sang một tên DB riêng có tiền tố `tv5-ui-notification-`. Không copy khi Vitest còn ghi DB.
2. Đặt `DATABASE_URL=file:./tv5-ui-notification-20261221.db`, cấu hình JWT_SECRET riêng tối thiểu 32 byte trong phiên shell; chạy `npx prisma db push --skip-generate` trên DB này, không đổi `.env`.
3. `npm run build`, rồi chạy `npm run start -- --port 3021` trong cùng môi trường DB/secret. Nếu đổi cổng, đặt `TV5_E2E_URL` cho runner.
4. Từ thư mục gốc, chạy **tuần tự**, không chạy hai runner cùng lúc vì dùng chung fixture:

```powershell
node docs/03-kiemthu/use-cases/UC-17-quan-ly-thong-bao/evidence/run-notification-ui.mjs
node docs/03-kiemthu/use-cases/UC-17-quan-ly-thong-bao/evidence/run-notification-visibility.mjs
```

Hai runner tự tạo/dọn các tài khoản, tin, yêu cầu và thông báo có ID riêng, lưu ảnh/JSON trong thư mục evidence này. Xem kết quả JSON và exit code; không cập nhật Pass nếu runner có Fail.

## Kiểm tra trước PR

- `npm run check`: **typecheck + ESLint + 675/675 test, 18/18 file đạt**.
- `npm run build`: đạt; còn 6 cảnh báo filesystem tracing sẵn có của Listing/upload, không nằm trong đợt minh chứng TV5.
- Các ảnh phân trang, lỗi mạng và badge Light/Dark đã được mở kiểm tra. Kết quả áp dụng snapshot code và các assertion ở bảng, không suy rộng thành toàn bộ UI dự án đã được nghiệm thu.
