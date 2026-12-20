# Product Vision — Elade C2C

Elade giúp người mua và thành viên đăng bán tìm, đăng bán và trao đổi thiết bị điện tử trên cùng một sàn C2C. Tin đăng chuẩn hóa thông tin thiết bị. Hai bên nhìn thấy trạng thái yêu cầu và giao dịch từ lúc gửi đề nghị đến khi xác nhận hoàn tất. Quản trị viên có công cụ để duyệt tin, xử lý báo cáo và quản lý tài khoản.

Ứng dụng chạy local. Người tham gia tự thỏa thuận việc thanh toán và bàn giao bên ngoài hệ thống. Phạm vi và quy tắc hoàn tất giao dịch được ghi trong Project Proposal (tham chiếu lịch sử V1, không còn liên kết hiện hành).

## Các bên liên quan

| Bên liên quan | Nhu cầu | Dấu hiệu đáp ứng |
|---|---|---|
| Khách vãng lai | Tìm hiểu thiết bị và hồ sơ công khai trước khi tham gia | Xem, tìm kiếm, lọc và mở trang chi tiết công khai |
| Người mua | So sánh, lưu lựa chọn và theo dõi yêu cầu | Tin đã lưu theo tài khoản, yêu cầu mua và lịch sử giao dịch |
| Thành viên đăng bán | Quản lý tin đăng và yêu cầu nhận được | Hồ sơ công khai, trạng thái kiểm duyệt và thao tác chấp nhận hoặc từ chối |
| Người trao đổi | Chọn thiết bị hợp lệ và thấy rõ trạng thái hai tin | Đề nghị đổi kèm tiền bù, khóa hai tin khi chấp nhận và xác nhận hai phía |
| Quản trị viên | Hạn chế tin vi phạm và quyền truy cập sai | Duyệt tin, kiểm duyệt nội dung, xử lý báo cáo, khóa và mở khóa tài khoản |
| Nhóm dự án và giảng viên | Tái hiện luồng demo và truy vết đầu ra | Dữ liệu mẫu, đặc tả, kiểm thử và liên kết bằng chứng theo phân hệ |

## Kịch bản tầm nhìn

| Mã | Tác nhân | Kịch bản và kết quả mong đợi | Phạm vi |
|---|---|---|---|
| VIS-01 | Khách | Khám phá tin đang hoạt động từ trang chủ. | F04 |
| VIS-02 | Khách | Tìm thiết bị theo từ khóa, danh mục, thương hiệu và tình trạng. | F02, F04 |
| VIS-03 | Khách | Xem giá, thông số, tình trạng thiết bị và hồ sơ công khai người bán. | F04 |
| VIS-04 | Khách | Đăng ký, đăng nhập và nhận quyền sử dụng hồ sơ cá nhân. | F01 |
| VIS-05 | Người dùng | Sửa tên, số điện thoại, ảnh đại diện và thấy tên mới trên Navbar. | F01 |
| VIS-06 | Người mua | Lưu và bỏ lưu một tin trong tin đã lưu của mình. | F04, Cart |
| VIS-07 | Thành viên | Đăng bán và mua thiết bị trực tiếp, không cần nâng cấp Shop. | F01, F03 |
| VIS-08 | Thành viên | Cập nhật hồ sơ và xem trang cá nhân công khai, trò chuyện theo tin đăng. | F01, F04 |
| VIS-09 | Thành viên đăng bán | Đăng tin, sửa hoặc đổi trạng thái hiển thị theo quy tắc duyệt. | F03 |
| VIS-10 | Quản trị viên | Xem tin chờ duyệt rồi duyệt hoặc từ chối tin. | F08 |
| VIS-11 | Người mua | Gửi yêu cầu theo giá niêm yết hoặc thương lượng, xem và hủy yêu cầu đang chờ. | F05 |
| VIS-12 | Thành viên đăng bán | Xử lý yêu cầu mua, giữ một tin cho một giao dịch khi chấp nhận. | F06 |
| VIS-13 | Hai bên giao dịch | Mỗi bên xác nhận hoàn tất hoặc hủy theo trạng thái giao dịch. | F06 |
| VIS-14 | Hai chủ thiết bị | Đề nghị đổi hai thiết bị có thể kèm tiền bù, khóa cả hai tin và xác nhận trao đổi. | F06, F07 |
| VIS-15 | Người dùng và quản trị viên | Gửi báo cáo tin vi phạm, ghi nhận kết quả xử lý và gỡ tin nếu phù hợp. | F08 |
| VIS-16 | Quản trị viên | Quản lý tài khoản, danh mục, thương hiệu và kiểm duyệt nội dung. | F02, F08 |

Đặc tả F01–F08 (tham chiếu lịch sử V1, không còn liên kết hiện hành) · [Product Backlog](agile/product-backlog.md)

## Phạm vi hiện hành V2

Hai nhóm quyền: USER (tương thích SELLER) và ADMIN. Thành viên tự đăng bán, mua, trao đổi, chat 1-1 và đánh giá sau giao dịch hoàn tất; ADMIN kiểm duyệt, không tham gia mua bán. Không còn yêu cầu nâng cấp Shop. Tin đã lưu dùng /saved; không sử dụng các alias đã dọn.

V2 bổ sung bảo mật phiên bằng tokenVersion, giới hạn yêu cầu Auth local, quản lý hồ sơ/ảnh, thu hồi mọi phiên và trạng thái tải/lỗi. Thông báo và phân xử giao dịch thuộc module tương ứng. Không mở rộng thanh toán online, giao hàng hoặc ký quỹ.
