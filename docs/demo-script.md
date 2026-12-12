# Kịch bản Demo — Giao dịch hai chiều (TV6)

- **Thời lượng mục tiêu:** khoảng 6 phút 30 giây (được phép 5–8 phút)
- **Ứng dụng:** local `http://localhost:3000`
- **Màn hình chính:** `/transactions` và `/my-transactions`
- **Tài khoản:** hai tài khoản demo trong hai profile/trình duyệt độc lập — Profile 1
  là buyer, Profile 2 là seller
- **Dữ liệu:** một giao dịch mua `IN_PROGRESS` và một giao dịch trao đổi demo
- **Lưu ý riêng tư:** không quay màn hình đăng nhập, mật khẩu, email, số điện thoại,
  token hoặc dữ liệu cá nhân. Chỉ dùng dữ liệu demo đã ẩn danh.

## 1. Chuẩn bị trước khi ghi hình

1. Chạy ứng dụng local với database demo đã được chuẩn bị.
2. Đăng nhập buyer ở Profile 1 và seller ở Profile 2; mở `/transactions` ở cả hai.
   Không dùng hai tab chung một profile vì cookie phiên sẽ không tách buyer và seller.
3. Bảo đảm cùng một giao dịch mua đang `IN_PROGRESS`, cả hai bên chưa xác nhận.
4. Chuẩn bị riêng một giao dịch mua để trình diễn hủy và một giao dịch `EXCHANGE`
   có hai listing liên quan.
5. Đóng các tab không dùng, tắt thông báo desktop và kiểm tra không lộ dữ liệu thật.
6. Chuẩn bị quay ở kích thước desktop; không quay hoặc hiển thị trường mật khẩu.

## 2. Các bước trình diễn

| Thời gian | Tab / màn hình | Lời dẫn và thao tác | Kết quả cần thấy |
|---|---|---|---|
| `00:00–00:35` | Profile 1 và Profile 2 | Giới thiệu đây là luồng giao dịch local của marketplace. Nêu Profile 1 là buyer, Profile 2 là seller; không hiển thị thông tin đăng nhập. | Hai vai trò mở cùng trang giao dịch bằng tài khoản demo. |
| `00:35–01:20` | Profile 2 — `/transactions` | Mở tab **Yêu cầu khách đặt Shop**; chỉ nhanh yêu cầu đang chờ, sau đó chọn **Chấp nhận & Khóa máy** cho yêu cầu demo nếu cần tạo giao dịch trực tiếp. | Yêu cầu được chấp nhận, listing bị khóa và giao dịch `IN_PROGRESS` xuất hiện. Nếu đã chuẩn bị sẵn giao dịch thì bỏ qua thao tác tạo. |
| `01:20–02:10` | Profile 1 — `/my-transactions` | Tải lại trang để xem lịch sử của buyer. Chỉ vào badge trạng thái, vai trò người mua và hai dòng xác nhận buyer/seller. | Buyer thấy cùng giao dịch và trạng thái `Đang giao dịch`. Alias `/my-transactions` hoạt động như `/transactions`. |
| `02:10–03:10` | Profile 1 — giao dịch mua | Bấm **Xác nhận phần của tôi**, đọc nhanh dialog rồi xác nhận. | Cờ buyer chuyển thành đã xác nhận; giao dịch vẫn `IN_PROGRESS`; UI báo buyer đã xác nhận và đang chờ bên kia. |
| `03:10–04:10` | Profile 2 — cùng giao dịch | Chuyển sang seller, tải lại nếu cần. Xác nhận seller đã thấy cờ buyer; bấm **Xác nhận & Hoàn tất giao dịch**, xác nhận trong dialog. | Giao dịch thành `COMPLETED`; hai bên đã xác nhận; listing chuyển `SOLD`; các nút xác nhận/hủy biến mất. |
| `04:10–05:00` | Profile 1 — lịch sử | Tải lại Profile 1, dùng bộ lọc **Đơn tôi đi mua** và **Tất cả giao dịch**. | Giao dịch hoàn tất xuất hiện trong lịch sử buyer, với trạng thái đồng bộ sau khi tải lại. |
| `05:00–05:40` | Profile 1 hoặc Profile 2 — giao dịch khác | Mở giao dịch mua `IN_PROGRESS` đã chuẩn bị riêng. Chọn **Hủy giao dịch** và xác nhận. | Giao dịch chuyển `CANCELLED`, listing được mở lại về `ACTIVE`; thao tác kết thúc không còn hiển thị. |
| `05:40–06:20` | Profile 1 và Profile 2 — giao dịch trao đổi | Mở giao dịch `EXCHANGE`; chỉ ra listing chính, listing đổi kèm và tiền bù nếu có. Xác nhận lần lượt ở hai vai trò nếu thời gian cho phép. | Giao dịch trao đổi chỉ hoàn tất sau hai xác nhận; cả hai listing chuyển `EXCHANGED`. Có thể thay bước này bằng giao dịch trao đổi đã hoàn tất sẵn để giữ thời lượng. |
| `06:20–06:30` | Profile 1 | Kết luận ngắn: giao dịch chỉ hoàn tất khi buyer và seller đều xác nhận; hủy sẽ mở lại thiết bị. | Không đưa thanh toán, vận chuyển hay dữ liệu cá nhân vào nội dung demo. |

## 3. Sau khi quay

- Xem lại video để kiểm tra email/số điện thoại, mật khẩu, thông báo và dữ liệu cá nhân
  không xuất hiện.
- Lưu video ở vị trí nhóm thống nhất; người phụ trách TV6 phối hợp upload lên Google Drive
  nhóm. Không ghi thông tin đăng nhập hoặc liên kết riêng tư vào repository.
- Nếu giao dịch ở Tab 1 chưa tự cập nhật sau thao tác ở Tab 2, tải lại trang để lấy trạng
  thái mới từ server trước khi ghi hình phần kết quả.

## 4. Demo mở rộng Sprint 3

Phần này có thể quay thành đoạn nối tiếp kịch bản giao dịch. Dùng dữ liệu demo, tài khoản
buyer/seller/admin trong các profile riêng; tránh hiển thị thông tin định danh.

| Thứ tự | Profile / màn hình | Thao tác | Kết quả cần thấy |
|---|---|---|---|
| 1 | Seller — tạo hoặc sửa tin | Chọn nhiều ảnh từ máy, tải ảnh lên và đặt ảnh bìa trước khi lưu tin. | Gallery giữ đúng thứ tự ảnh; ảnh được tải lên thành công và ảnh bìa hiển thị đầu tiên. |
| 2 | Buyer — trang khám phá và `/compare` | Chọn 2–3 tin demo để so sánh. | Bảng đặt giá, tình trạng và thông số cấu hình cạnh nhau. |
| 3 | Buyer và Seller — `/transactions` | Seller chấp nhận yêu cầu mua; Buyer mở chuông thông báo và chọn thông báo mới. | Buyer nhận tin yêu cầu được chấp nhận, liên kết đưa tới lịch sử giao dịch. |
| 4 | Hai profile — `/transactions` | Buyer xác nhận trước; Seller quan sát thông báo đối tác đã xác nhận rồi xác nhận lần hai. | Đối tác nhận thông báo xác nhận; sau xác nhận thứ hai, cả hai nhận thông báo hoàn tất. |
| 5 | Buyer — bộ lọc giao dịch | Thử lọc theo **Mua bán** / **Trao đổi** và **Đang thực hiện** / **Hoàn tất** / **Đã hủy**; nếu cần mở `/my-transactions`. | Danh sách chỉ hiện giao dịch thỏa bộ lọc; alias giữ cùng giao diện. |
| 6 | Buyer — `/profile` | Thực hiện đổi mật khẩu với tài khoản demo; không để lộ các ô nhập hoặc giá trị mật khẩu trên bản ghi. | Phiên cũ bị kết thúc theo thiết kế; đăng nhập lại bằng thông tin demo mới. |
| 7 | Admin — `/admin` | Mở tổng quan và tab nhật ký kiểm duyệt sau một thao tác quản trị demo. | Thống kê hiển thị; nhật ký có hành động vừa thực hiện. |

**Lưu ý quay:** chỉ dùng dữ liệu demo đã ẩn danh. Không quay màn hình đăng nhập, mật khẩu,
email, số điện thoại, token hoặc thông tin cá nhân; không thực hiện thao tác quản trị trên
dữ liệu thật.
