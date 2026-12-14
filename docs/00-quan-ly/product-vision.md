# Product Vision — ElectroSwap C2C

ElectroSwap giúp người mua và chủ Shop tìm, đăng bán và trao đổi thiết bị điện tử trên cùng một sàn C2C. Tin đăng chuẩn hóa thông tin thiết bị. Hai bên nhìn thấy trạng thái yêu cầu và giao dịch từ lúc gửi đề nghị đến khi xác nhận hoàn tất. Quản trị viên có công cụ để duyệt tin, xử lý báo cáo và quản lý tài khoản.

Ứng dụng chạy local. Người tham gia tự thỏa thuận việc thanh toán và bàn giao bên ngoài hệ thống. Phạm vi và quy tắc hoàn tất giao dịch được ghi trong [Project Proposal](../PROJECTPROPOSAL.md).

## Các bên liên quan

| Bên liên quan | Nhu cầu | Dấu hiệu đáp ứng |
|---|---|---|
| Khách vãng lai | Tìm hiểu thiết bị và gian hàng trước khi tham gia | Xem, tìm kiếm, lọc và mở trang chi tiết công khai |
| Người mua | So sánh, lưu lựa chọn và theo dõi yêu cầu | Giỏ quan tâm theo tài khoản, yêu cầu mua và lịch sử giao dịch |
| Chủ Shop | Quản lý gian hàng, tin đăng và yêu cầu nhận được | Hồ sơ Shop, trạng thái kiểm duyệt và thao tác chấp nhận hoặc từ chối |
| Người trao đổi | Chọn thiết bị hợp lệ và thấy rõ trạng thái hai tin | Đề nghị đổi kèm tiền bù, khóa hai tin khi chấp nhận và xác nhận hai phía |
| Quản trị viên | Hạn chế tin vi phạm và quyền truy cập sai | Duyệt tin, xác minh Shop, xử lý báo cáo, khóa và mở khóa tài khoản |
| Nhóm dự án và giảng viên | Tái hiện luồng demo và truy vết đầu ra | Dữ liệu mẫu, đặc tả, kiểm thử và liên kết bằng chứng theo phân hệ |

## Kịch bản tầm nhìn

| Mã | Tác nhân | Kịch bản và kết quả mong đợi | Phạm vi |
|---|---|---|---|
| VIS-01 | Khách | Khám phá tin đang hoạt động từ trang chủ. | F04 |
| VIS-02 | Khách | Tìm thiết bị theo từ khóa, danh mục, thương hiệu và tình trạng. | F02, F04 |
| VIS-03 | Khách | Xem giá, thông số, tình trạng thiết bị và gian hàng người bán. | F04, Shop |
| VIS-04 | Khách | Đăng ký, đăng nhập và nhận quyền sử dụng hồ sơ cá nhân. | F01 |
| VIS-05 | Người dùng | Sửa tên, số điện thoại, ảnh đại diện và thấy tên mới trên Navbar. | F01 |
| VIS-06 | Người mua | Lưu và bỏ lưu một tin trong giỏ quan tâm của mình. | F04, Cart |
| VIS-07 | Người mua | Mở Shop để đăng bán và tiếp tục mua thiết bị ở Shop khác. | Shop |
| VIS-08 | Chủ Shop | Cập nhật thông tin gian hàng và xem trang công khai của Shop. | Shop |
| VIS-09 | Chủ Shop | Đăng tin, sửa hoặc đổi trạng thái hiển thị theo quy tắc duyệt. | F03 |
| VIS-10 | Quản trị viên | Xem tin chờ duyệt rồi duyệt hoặc từ chối tin. | F08 |
| VIS-11 | Người mua | Gửi yêu cầu theo giá niêm yết hoặc thương lượng, xem và hủy yêu cầu đang chờ. | F05 |
| VIS-12 | Chủ Shop | Xử lý yêu cầu mua, giữ một tin cho một giao dịch khi chấp nhận. | F06 |
| VIS-13 | Hai bên giao dịch | Mỗi bên xác nhận hoàn tất hoặc hủy theo trạng thái giao dịch. | F06 |
| VIS-14 | Hai chủ thiết bị | Đề nghị đổi hai thiết bị có thể kèm tiền bù, khóa cả hai tin và xác nhận trao đổi. | F06, F07 |
| VIS-15 | Người dùng và quản trị viên | Gửi báo cáo tin vi phạm, ghi nhận kết quả xử lý và gỡ tin nếu phù hợp. | F08 |
| VIS-16 | Quản trị viên | Quản lý tài khoản, danh mục, thương hiệu và xác minh Shop. | F02, F08, Shop |

[Đặc tả F01–F08](../specs/README.md) · [Product Backlog](agile/product-backlog.md)
