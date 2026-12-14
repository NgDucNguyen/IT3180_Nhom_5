# Kịch bản Video Demo Elade (TV6)

- **Thời lượng mục tiêu:** 7 phút 40 giây; tối đa 8 phút kể cả chuyển cảnh.
- **Ứng dụng:** local `http://localhost:3000`.
- **Mục tiêu:** giới thiệu xuyên suốt các luồng chính của Sprint 1, 2 và 3; dùng thao tác nhanh và dữ liệu chuẩn bị sẵn, không đọc từng bước kiểm thử.
- **Vai trò:** hai tài khoản thành viên (mua/bán) và một tài khoản Admin, đăng nhập sẵn trong ba profile trình duyệt riêng.
- **Quyền riêng tư:** không quay màn hình đăng nhập có dữ liệu, mật khẩu, email, số điện thoại, token hoặc thông tin cá nhân.

## 1. Chuẩn bị trước khi ghi hình

1. Dùng database demo có thể xóa; chỉ chạy `npm run db:reset` trước khi chuẩn bị dữ liệu, không reset sau đó. Khởi động bằng `npm run dev`.
2. Đăng nhập sẵn hai thành viên và Admin ở ba profile độc lập. Thành viên có thể vừa mua vừa bán; không cần tạo/nâng cấp Shop.
3. Seed mặc định đã có tin `ACTIVE`/`PENDING`, một yêu cầu mua `PENDING`, một báo cáo `PENDING`, một hội thoại mẫu và một giao dịch mua đã hoàn tất có đánh giá. Dùng yêu cầu mua seed cho luồng giao dịch; dùng báo cáo seed hoặc tạo báo cáo cho tin demo.
4. Seed không tạo `ExchangeOffer` hay giao dịch `IN_PROGRESS`/`DISPUTED`. Chuẩn bị trước một đề nghị trao đổi có hai tin `ACTIVE` (một tin bật nhận trao đổi), một giao dịch riêng để hủy và một giao dịch riêng để chuyển sang `DISPUTED`. Không tạo các dữ liệu này trong lúc quay.
5. Chuẩn bị ảnh mẫu trên máy, tin cần so sánh, tin `PENDING` cho Admin duyệt và các tab đúng sẵn tại ba profile. Không phụ thuộc vào trạng thái của tin vừa tạo: kiểm duyệt tự động có thể đưa tin sang `ACTIVE` hoặc `PENDING`.
6. Chọn độ phân giải desktop, tắt thông báo hệ điều hành và đóng cửa sổ/tab không liên quan. Nếu đổi mật khẩu trong phần quay bổ sung, làm ở cuối và không để lộ ô nhập hoặc giá trị.

## 2. Kịch bản chính — khoảng 7:40

| Thời gian | Profile / màn hình | Lời dẫn và thao tác | Kết quả cần thấy |
|---|---|---|---|
| `00:00–00:20` | Trang chủ | Giới thiệu Elade là sàn C2C mua bán, trao đổi thiết bị. Lướt giao diện, chuyển Light/Dark nếu thao tác ổn định; nêu nhanh đăng nhập và phân quyền theo vai trò. | Thương hiệu, giao diện và vai trò thành viên/Admin. |
| `00:20–01:05` | Thành viên — `/listings`, chi tiết tin | Tìm theo từ khóa; lọc nhanh danh mục/thương hiệu; đổi Lưới/Danh sách. Mở một tin, lướt gallery và mở Lightbox. | Kết quả lọc, giá/tình trạng/thông số và ảnh chi tiết rõ ràng. |
| `01:05–01:35` | Thành viên — `/saved`, `/compare` | Lưu tin, mở danh sách đã lưu; chọn hai tin và mở so sánh. | Tin được lưu; giá, tình trạng và cấu hình được đặt cạnh nhau. |
| `01:35–02:20` | Thành viên — `/listings/create`, `/seller/listings` | Tạo tin demo với danh mục/thương hiệu, tình trạng, thông số; tải nhiều ảnh, chọn ảnh bìa và lưu. Chuyển nhanh qua danh sách tin của tôi, chỉ trạng thái tin và thao tác sửa/ẩn. | Ảnh đúng thứ tự; tin được tạo theo kết quả kiểm duyệt; sửa nội dung tin đã duyệt gửi duyệt lại. |
| `02:20–03:45` | Hai thành viên — yêu cầu mua và `/transactions` | Buyer mở yêu cầu mua đang chờ và gửi nếu chưa có; Seller chấp nhận. Chuyển profile, hai bên xác nhận lần lượt; mở chuông thông báo và bộ lọc lịch sử trong một cut ngắn. | Yêu cầu thành `ACCEPTED`, tin bị khóa; giao dịch chỉ `COMPLETED` sau xác nhận thứ hai và tin thành `SOLD`; thông báo và bộ lọc giao dịch phản ánh đúng trạng thái. |
| `03:45–04:30` | Hai thành viên — `/exchanges`, `/transactions` | Mở đề nghị trao đổi đã chuẩn bị, chỉ hai thiết bị và tiền bù (nếu có); bên nhận chấp nhận, hai bên xác nhận nhanh. | Hai tin cùng bị khóa; giao dịch trao đổi hoàn tất thì cả hai tin thành `EXCHANGED`; đề nghị có thông báo. |
| `04:30–04:50` | Thành viên — giao dịch khác | Mở giao dịch mua `IN_PROGRESS` đã chuẩn bị và hủy; chỉ kết quả trước/sau bằng cut nhanh. | Giao dịch thành `CANCELLED`, tin liên quan mở lại `ACTIVE`. |
| `04:50–05:20` | Thành viên — chi tiết tin và `/chat` | Từ tin đăng mở chat với người bán, gửi một tin ngắn kèm ngữ cảnh sản phẩm; chuyển nhanh sang hộp thư. | Hội thoại 1-1 hiển thị tin nhắn và sản phẩm liên quan; tin nhắn tạo thông báo cho đối tác. |
| `05:20–06:00` | Thành viên — giao dịch hoàn tất, `/users/[id]`, `/profile` | Mở giao dịch vừa hoàn tất, gửi đánh giá sao kèm thẻ nhận xét; mở hồ sơ công khai của đối tác và lướt nhanh thống kê hồ sơ cá nhân. | Mỗi bên đánh giá một lần; điểm uy tín, nhận xét và thống kê hồ sơ hiển thị. |
| `06:00–06:55` | Thành viên và Admin — tin vi phạm, `/admin` | Thành viên gửi báo cáo hoặc dùng báo cáo demo đã có. Admin duyệt tin `PENDING`, xử lý báo cáo; chèn nhanh tab quản lý danh mục/thương hiệu, thống kê và nhật ký kiểm duyệt. | Báo cáo/tin đổi trạng thái; thao tác Admin có thông báo và được ghi nhật ký. |
| `06:55–07:25` | Thành viên và Admin — giao dịch tranh chấp | Trên giao dịch `DISPUTED` đã chuẩn bị, chỉ lý do tranh chấp; Admin chọn hoàn tất hoặc hủy và nhập lý do phân xử. | Giao dịch rời trạng thái tranh chấp theo quyết định Admin; tin được cập nhật tương ứng và có thể kiểm tra nhật ký. |
| `07:25–07:40` | Trang chủ | Kết luận ngắn về mua bán, trao đổi, chat, đánh giá uy tín và kiểm duyệt cộng đồng. | Nêu rõ nền tảng không có thanh toán online, vận chuyển, ký quỹ hoặc đấu giá. |

## 3. Đối chiếu phạm vi ba Sprint

| Sprint | Nội dung xuất hiện trong video |
|---|---|
| Sprint 1 | Nền tảng và vai trò; khám phá/tìm kiếm/lọc; trang chi tiết; tạo và quản lý tin; danh mục/thương hiệu. |
| Sprint 2 | Hồ sơ thành viên; tin đã lưu; yêu cầu mua; giao dịch hai chiều và hủy; đề nghị trao đổi; báo cáo và kiểm duyệt Admin. |
| Sprint 3 và các phần đã tích hợp trên `main` | Upload nhiều ảnh/ảnh bìa, Lightbox, so sánh, NotificationBell, bộ lọc giao dịch, thống kê hồ sơ/Admin, nhật ký kiểm duyệt, chat 1-1, đánh giá công khai và xử lý tranh chấp. |

E2E là hoạt động kiểm thử, không phải thao tác người dùng để trình bày trong video. Với giới hạn 5–8 phút, video thể hiện luồng đại diện cho từng phân hệ, không đi qua toàn bộ trường hợp lỗi, quyền truy cập hay mọi bộ lọc.

## 4. Quay bổ sung nếu còn thời lượng

- Hồ sơ `/profile`: cập nhật thông tin cá nhân và nêu chức năng đổi mật khẩu; nếu thực hiện đổi mật khẩu, quay ở cuối và không ghi lại thông tin nhập.
- Admin khóa/mở khóa một tài khoản demo; không dùng tài khoản thật.
- Mở bộ lọc giao dịch theo loại/trạng thái hoặc đánh dấu thông báo đã đọc.
- Nếu không chuẩn bị được luồng tranh chấp, bỏ đoạn `06:55–07:25`; không mô tả `DISPUTED` như tính năng chưa triển khai vì phiên bản trên `main` đã có xử lý tranh chấp.

## 5. Sau khi quay

- Xem lại toàn bộ video để bảo đảm không lộ thông tin đăng nhập, dữ liệu cá nhân hoặc nội dung ngoài phạm vi.
- Kiểm tra thời lượng cuối nằm trong 5–8 phút; cắt thời gian chờ, tải trang và chuyển profile, không cắt mất trạng thái trước/sau của giao dịch.
- Lưu video ở vị trí dùng chung của nhóm; không đưa thông tin đăng nhập hoặc liên kết riêng tư vào repository.
