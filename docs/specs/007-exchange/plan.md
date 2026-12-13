# Kế hoạch kỹ thuật F07 — TV7

## Phạm vi thực hiện

T001–T008 đã được thực hiện trong Sprint 2 và merge vào main qua PR #10. Sprint 3 rà soát đặc tả, biểu đồ, hồ sơ kiểm thử và kết quả truy vết trên nhánh feat/tv7-final-deliverables.

## Kiến trúc

- Next.js 16 Route Handlers, params bất đồng bộ, Prisma 6 và SQLite.
- `src/features/exchange/service.ts`: tạo, phân trang, chấp nhận,
  từ chối và hủy; tái sử dụng validation Sprint 1.
- Giữ ExchangeError và ánh xạ HTTP/AuthError trong service hiện có.
- Route chỉ xác thực bằng requireUser, đọc đầu vào rồi gọi service.
- Dùng select tường minh, không trả passwordHash; response riêng tư no-store.
- Không đổi schema, dependency hoặc code thành viên khác.

## Tính nguyên tử

- Tạo đề nghị: kiểm tra dữ liệu và trùng PENDING trong transaction.
- Chấp nhận: đọc lại quyền/trạng thái, kiểm tra điều kiện X/Y, khóa có điều kiện
  hai tin và kiểm tra count, cập nhật có điều kiện offer, auto-reject mọi offer
  và yêu cầu mua PENDING khác liên quan hai tin, tạo Transaction EXCHANGE.
- Mọi lỗi rollback; xung đột ghi SQLite trả CONFLICT để người dùng tải lại.
- Từ chối/hủy chỉ cập nhật offer PENDING đúng quyền, không sửa tin.
- Dùng assertExchangeOfferTransition thay cho tên assertRequestTransition
  trong task vì helper thực tế của TV2 là assertExchangeOfferTransition.

## Hợp đồng

- POST /api/exchange-offers: targetListingId, offeredListingId,
  cashTopUp mặc định 0, message tùy chọn; trả 201.
- GET /api/exchange-offers?box=sent|received|all&page=1&limit=20:
  mặc định sent; trả items, page, limit, total của user hiện tại.
- POST /api/exchange-offers/[id]/accept|reject|cancel; giữ PATCH tương thích UI.
- Giữ includeOwn=true và danh sách thiết bị của người dùng cho form đã có.
- Phần tải lại danh sách UI đọc đủ các trang và cập nhật bộ đếm theo state mới.
- Danh tính proposer lấy từ cookie, receiver lấy từ chủ X.

## Giao diện Phase 3

- Giữ hai tab gửi/nhận và tab tất cả hiện có, cập nhật số chờ theo state mới.
- Mọi thao tác chấp nhận/từ chối/hủy dùng ConfirmDialog chung.
- ExchangeOfferModal thuộc TV7 nhận X qua props, nạp Y qua includeOwn=true,
  gửi POST, báo lỗi và cập nhật danh sách; tái sử dụng Modal/Select/Input/Textarea.
- /exchanges cung cấp bộ chọn tối đa 50 tin ACTIVE nhận trao đổi mới nhất
  của người khác; liên kết Khám phá để xem thêm. /exchange dùng cùng trang.
- Trang chi tiết tin dùng modal ở Slot 2 trong ListingActionSlots. Trang /exchanges dùng ExchangeOfferModal qua ExchangesWorkspace.
- Test render server kiểm tra nội dung/quyền; test API kiểm tra danh sách Y.
- Đã thử trình duyệt Edge headless: tạo, hủy, từ chối, chấp nhận qua alias,
  không có Y; kiểm tra dữ liệu khóa hai tin và chụp ảnh desktop/mobile.

## Kiểm thử API

Vitest gọi route thật với cookie ký bằng helper TV1 và fixture DB riêng TV7.
Kiểm tra gửi, phân trang, phân quyền, đầu vào, accept, auto-reject, rollback,
chặn xử lý lại, reject/cancel không đổi tin. Dọn theo ID fixture, không xóa seed.
Mỗi test có TC-F07 và AC-F07 tương ứng trong spec.

## Xác minh

Chạy npm run check, npm run build và node scripts/trace-specs.mjs.
Chỉ đánh Pass các TC đã có bằng chứng chạy thành công.

## Kết quả xác minh Sprint 3

| Kiểm tra | Kết quả |
|---|---|
| `npm.cmd run check` | TypeScript đạt. 12/12 file và 277/277 lượt test đạt với bản sao SQLite cục bộ. |
| `npm.cmd run test -- tests/exchange.test.ts` | 39/39 lượt test F07 đạt. |
| `node scripts/trace-specs.mjs --feature F07` | 14/14 mã TC được gắn với Vitest. |
| Kiểm thử UI thủ công | Có 10 ca và hai ảnh minh họa sẵn có. Chưa chạy lại các ca thủ công trong đợt này. |

Chi tiết truy vết ở [spec.md](spec.md), trạng thái đầu việc ở [tasks.md](tasks.md).


## Sprint 3 Wave 1 — Thông báo trao đổi

- Thêm UC-F07-04 trước khi triển khai. Tái sử dụng `createNotification`, `createNotifications` và `NOTIFICATION_TYPE` từ Wave 0 của TV2.
- `createExchangeOffer` tạo đề nghị và thông báo RECEIVED cho chủ X trong cùng transaction.
- `acceptExchangeOffer` khóa X/Y, cập nhật đề nghị được chọn và đọc ID/người gửi của các đề nghị hoặc yêu cầu mua cạnh tranh PENDING. Chỉ cập nhật các ID đã đọc với điều kiện PENDING, kiểm tra số bản ghi và rollback khi có xung đột.
- Tạo giao dịch EXCHANGE, báo ACCEPTED cho proposer và báo REJECTED cho từng yêu cầu thực sự bị từ chối. Các thông báo có thể có chung người nhận nếu người đó có nhiều yêu cầu, mỗi thông báo tương ứng một yêu cầu.
- `updateExchangeOfferStatus` xử lý reject/cancel qua helper và trạng thái có điều kiện hiện có, gửi thông báo cho đối phương sau khi cập nhật thành công.
- Tất cả helper nhận `tx` của nghiệp vụ, vì vậy lỗi ghi thông báo làm rollback cả thao tác. Xử lý lại đề nghị đã kết thúc hoặc gửi trùng không tạo thông báo mới.
- Các ca TC-F07-04 kiểm tra chính xác người nhận, loại, link, isRead=false, auto-reject ở bốn vị trí X/Y, quyền, lặp thao tác và rollback từng hành động khi helper lỗi.
- Kết quả: 54/54 lượt test F07, 309/309 toàn repo và production build mặc định đạt. Bộ Sequence Diagram có SD-09 về phát/đọc thông báo và SD-10 về upload/lưu gallery. API đọc/chuông/upload thuộc hợp đồng của TV3/TV4/TV5 và chờ tích hợp Wave 2.
