# Ca kiểm thử giao diện F07 — Đề nghị trao đổi thiết bị

**Phụ trách:** TV7 · **Phạm vi:** Slot 2 trên trang chi tiết tin và các tab Đã gửi / Đã nhận tại `/exchanges`.

## Chuẩn bị

- **A** là người nhận đề nghị, sở hữu tin **X** đang `ACTIVE` và bật nhận trao đổi. **B** là người gửi, sở hữu tin **Y** đang `ACTIVE` và một tin khác đang `HIDDEN`. Dùng hai phiên trình duyệt riêng cho A và B.
- Chuẩn bị thêm một tin `ACTIVE` tắt nhận trao đổi, một tài khoản người bán chưa có tin `ACTIVE` và các cặp tin độc lập cho ca chấp nhận, từ chối và hủy. Với ca chấp nhận, dùng một đề nghị `PENDING` của B gửi A và một đề nghị cạnh tranh liên quan tới một trong hai tin.
- Ký hiệu `/listings/[id]` trong bảng là trang chi tiết của tin cần kiểm tra. Dùng trình duyệt desktop cho các ca thông thường và viewport **390 px** cho ca cuối.

## Danh sách ca kiểm thử

| Mã | Mục tiêu | Thao tác | Kết quả mong đợi |
|---|---|---|---|
| UI-EXC-01 | Kiểm tra điều kiện sử dụng Slot 2 | Mở X khi chưa đăng nhập, bấm **Đề nghị trao đổi thiết bị**. Sau đó đăng nhập B và mở tin `ACTIVE` đã tắt nhận trao đổi. | Khi chưa đăng nhập, thao tác chuyển sang `/login`. Với tin đã tắt nhận trao đổi, nút bị vô hiệu hóa. |
| UI-EXC-02 | Mở modal và kiểm tra danh sách Y | Đăng nhập B, mở X, bấm nút ở Slot 2. Quan sát khi tải và mở danh sách chọn thiết bị. | Modal hiển thị tên X và thông báo tải trong khi chờ. Bộ chọn có tin `ACTIVE` của B, gồm Y. Tin `HIDDEN` của B và tin của A không xuất hiện. |
| UI-EXC-03 | Kiểm tra modal khi không có thiết bị hợp lệ | Dùng tài khoản người bán chưa có tin `ACTIVE`, mở X và mở modal ở Slot 2. | Modal thông báo chưa có sản phẩm `ACTIVE`, có liên kết **Đăng thêm thiết bị ngay** và không hiển thị nút gửi. |
| UI-EXC-04 | Gửi đề nghị hợp lệ từ Slot 2 | Đăng nhập B, chọn Y, nhập tiền bù 500.000 đồng và lời nhắn rồi gửi. Bấm liên kết **Theo dõi Đề nghị trao đổi** và mở tab **Đề nghị đã gửi**. | Modal đóng, trang chi tiết báo gửi thành công. Đề nghị mới ở trạng thái `PENDING`, hiển thị đúng X, Y và tiền bù. |
| UI-EXC-05 | Hiển thị lỗi tiền bù và đề nghị trùng | Với một cặp chưa có đề nghị, nhập `-1` rồi gửi. Tiếp theo gửi thành công với `0`, mở lại modal và gửi tiếp cùng cặp khi đề nghị đầu còn `PENDING`. | Cả tiền âm và lần gửi trùng đều hiện thông báo lỗi trong modal. Modal vẫn mở và danh sách chỉ có một đề nghị `PENDING` cho cặp đó. |
| UI-EXC-06 | Lọc hộp gửi, hộp nhận và kiểm tra quyền thao tác | Cho một tài khoản có ít nhất một đề nghị đã gửi và một đề nghị đã nhận, đều `PENDING`. Tại `/exchanges`, lần lượt bấm **Đề nghị đã gửi** và **Đề nghị đã nhận**. | Số đếm và thẻ khớp từng tab. Thẻ gửi chỉ có **Hủy đề nghị**. Thẻ nhận có **Chấp nhận trao đổi** và **Từ chối**. Mỗi thẻ hiển thị đúng hai thiết bị và tiền bù. |
| UI-EXC-07 | Chấp nhận đề nghị và quan sát trạng thái giao dịch | Đăng nhập A, vào tab **Đề nghị đã nhận**, bấm **Chấp nhận trao đổi** rồi **Xác nhận trao đổi**. Kiểm tra thẻ đề nghị và mở liên kết giao dịch. | Trang báo chấp nhận thành công, đề nghị chuyển `ACCEPTED`, hai tin hiển thị đang giao dịch và đề nghị cạnh tranh chuyển `REJECTED` nếu có trong hộp. Thẻ đã chấp nhận có liên kết đến `/transactions` và ẩn các nút xử lý đề nghị. |
| UI-EXC-08 | Từ chối đề nghị nhận được | Đăng nhập A, chọn một đề nghị `PENDING` độc lập trong tab **Đề nghị đã nhận**. Bấm **Từ chối** rồi xác nhận. | Hiện thông báo đã từ chối. Thẻ chuyển `REJECTED`, ẩn các nút xử lý và hai tin giữ nguyên trạng thái. |
| UI-EXC-09 | Hủy đề nghị đã gửi | Đăng nhập B, chọn một đề nghị `PENDING` độc lập trong tab **Đề nghị đã gửi**. Mở hộp xác nhận hủy rồi đóng hộp. Mở lại và xác nhận hủy. | Đóng hộp lần đầu giữ đề nghị `PENDING`. Sau khi xác nhận, hiện thông báo đã hủy, thẻ chuyển `CANCELLED` và nút hủy biến mất. Hai tin giữ nguyên trạng thái. |
| UI-EXC-10 | Kiểm tra bố cục trên điện thoại và tab rỗng | Mở `/exchanges` ở viewport 390 px với tài khoản có đề nghị đã nhận nhưng chưa gửi. Mở cả hai tab, cuộn qua các thẻ và kiểm tra trạng thái rỗng. | Các tab và nội dung chính sử dụng được mà không cần cuộn ngang. Thẻ vẫn đọc được tên X, Y, trạng thái và tiền bù. Tab đã gửi hiển thị số đếm 0 và thông báo **Chưa có đề nghị trao đổi nào**. |

## Ảnh bằng chứng hiện có

### Hình 1 — Modal tạo đề nghị tại trang Đề nghị trao đổi

![Modal nhập thiết bị Y, tiền bù và lời nhắn](../../specs/007-exchange/screenshots/exchange-modal.png)

Ảnh chụp modal mở từ `/exchanges`. Ảnh minh họa các trường chung của luồng gửi đề nghị trong UI-EXC-02 và UI-EXC-04. Các thao tác ở Slot 2 cần được kiểm tra trên `/listings/[id]`.

### Hình 2 — Trang Đề nghị trao đổi ở bố cục điện thoại

![Trang trao đổi trên điện thoại với tab Đã nhận và các trạng thái đề nghị](../../specs/007-exchange/screenshots/exchanges-mobile.png)

Ảnh cho thấy tab Đã nhận, số đếm của hai tab, trạng thái của các đề nghị đã xử lý và liên kết giao dịch. Đối chiếu UI-EXC-06 đến UI-EXC-10. Ảnh đang chọn tab Đã nhận, do đó bước mở tab Đã gửi để xem trạng thái rỗng vẫn cần thực hiện.

## Truy vết và trạng thái thực thi

- [Đặc tả F07](../../specs/007-exchange/spec.md) mô tả các yêu cầu về gửi, chấp nhận, từ chối, hủy và giao diện quản lý đề nghị.
- [Slot 2 tại trang chi tiết](../../src/features/discovery/components/ListingActionSlots.tsx) và [giao diện hai tab](../../src/features/exchange/components/ExchangesWorkspace.tsx) là các điểm vào được dùng trong 10 ca.
- [Test tự động F07](../../tests/exchange.test.ts) có `TC-F07-03-01-01-1` cho giao diện theo vai trò, thao tác trên đề nghị đã kết thúc và trạng thái rỗng. `TC-F07-03-01-02-1` kiểm tra danh sách Y ở API và render tĩnh modal dùng tại `/exchanges`.
- Bảng ghi **kết quả mong đợi**. Cả 10 ca chưa được chạy lại trên trình duyệt cho lần nộp này. Hai ảnh là bằng chứng sẵn có, dùng để đối chiếu các trạng thái nhìn thấy trong ảnh.
