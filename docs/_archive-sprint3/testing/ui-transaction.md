# Đặc tả kiểm thử giao diện — Giao dịch (TV6)

- **Dự án:** ElectroSwap C2C — IT3180, Nhóm 5
- **Phân hệ:** Đơn bán nhận được và lịch sử giao dịch
- **Màn hình:** `/transactions`, alias `/my-transactions`
- **Môi trường:** Local `http://127.0.0.1:3000`, SQLite demo riêng đã seed, Chrome
- **Kích thước gợi ý:** 1440 × 960
- **Người thực hiện:** TV6

## 1. Dữ liệu và điều kiện chuẩn bị

Chỉ chạy trên cơ sở dữ liệu local. Dùng tài khoản demo trong `prisma/seed.ts`;
không ghi mật khẩu vào tài liệu hoặc ảnh chụp. Chuẩn bị:

- Một tài khoản `USER` làm người mua và một tài khoản `SELLER` làm người bán.
- Một yêu cầu mua `PENDING` trên tin `ACTIVE` để kiểm tra thao tác chấp nhận/từ chối.
- Một giao dịch `PURCHASE` đang `IN_PROGRESS`; xác nhận lần lượt bằng tài khoản
  buyer rồi seller, đăng nhập lại mỗi khi đổi vai trò. Không mở hai tab cùng phiên
  để giả lập hai người dùng vì cookie sẽ dùng chung.
- Một giao dịch `PURCHASE` độc lập đang `IN_PROGRESS` để kiểm tra hủy.
- Một giao dịch `EXCHANGE` đang `IN_PROGRESS`, có hai listing liên quan.
- Một tài khoản `ADMIN` để kiểm tra thông báo không có giao dịch.

Không dùng dữ liệu tài khoản thật. Trước khi chụp ảnh hoặc quay video, cần che email,
số điện thoại và thông tin định danh khác nếu xuất hiện trên màn hình.

## 2. Bảng 10 ca kiểm thử UI (`UI-TXN-01` → `UI-TXN-10`)

| Mã | Màn hình | Thao tác và điều kiện | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|---|
| `UI-TXN-01` | `/transactions`, `/my-transactions` | Mở từng đường dẫn khi chưa đăng nhập | Cả hai đường dẫn chuyển khách đến `/login`; không hiển thị dữ liệu giao dịch | Cả hai URL đều chuyển tới `/login`; không thấy nội dung giao dịch. | Đạt |
| `UI-TXN-02` | `/transactions` | Đăng nhập bằng tài khoản `ADMIN` rồi mở trang | Hiển thị thông báo tài khoản quản trị không có giao dịch mua bán và liên kết về `/admin` | Trang hiển thị empty state dành cho Admin và liên kết `/admin`. | Đạt |
| `UI-TXN-03` | `/transactions` | Đăng nhập `SELLER` không có yêu cầu/giao dịch; lần lượt mở tab nhận yêu cầu và tab giao dịch | Tab yêu cầu hiển thị empty state phù hợp; tab giao dịch hiển thị “Chưa có giao dịch nào” và nút khám phá sản phẩm | Tài khoản seller sạch dữ liệu thấy đúng empty state ở cả hai tab và liên kết khám phá. | Đạt |
| `UI-TXN-04` | `/transactions` | Seller mở yêu cầu `PENDING`, chọn **Từ chối** | Yêu cầu chuyển `REJECTED`; thao tác không tạo Transaction; giao diện cập nhật trạng thái và ẩn nút xử lý | Yêu cầu hiển thị “Từ chối yêu cầu”, số chờ duyệt về 0, nút xử lý biến mất; DB không có Transaction cho yêu cầu. | Đạt |
| `UI-TXN-05` | `/transactions` | Seller chọn **Chấp nhận & Khóa máy** cho yêu cầu hợp lệ | Tạo giao dịch `PURCHASE` `IN_PROGRESS`; trang chuyển sang tab giao dịch; listing bị khóa và các yêu cầu `PENDING` khác trên listing bị từ chối | Chấp nhận tạo giao dịch và khóa listing. Với hai yêu cầu cùng listing ROG, yêu cầu được chọn tạo giao dịch; yêu cầu còn lại thành `REJECTED`, số chờ duyệt về 0 và nút xử lý bị ẩn. | Đạt |
| `UI-TXN-06` | `/transactions`, `/my-transactions` | Chuyển các bộ lọc **Tất cả giao dịch**, **Đơn tôi đi mua**, **Đơn Shop bán**; mở alias `/my-transactions` | Mỗi bộ lọc chỉ hiển thị giao dịch có vai trò tương ứng; alias hiển thị cùng nội dung và thao tác với `/transactions` | Bộ lọc buyer/seller chỉ hiển thị đúng giao dịch theo vai trò; alias `/my-transactions` hiển thị cùng danh sách sau khi mở tab giao dịch. | Đạt |
| `UI-TXN-07` | `/transactions` | Buyer mở giao dịch `IN_PROGRESS`, bấm **Xác nhận phần của tôi**, xác nhận trong dialog | Dialog giải thích cần cả hai bên xác nhận; sau khi buyer xác nhận, cờ buyer được bật, giao dịch vẫn `IN_PROGRESS`, UI hiển thị “Bạn đã xác nhận · Chờ bên kia” | Dialog nêu rõ cần cả buyer và seller xác nhận; buyer flag bật, seller còn chờ, giao dịch vẫn `IN_PROGRESS` và UI hiển thị “Bạn đã xác nhận · Chờ bên kia”. | Đạt |
| `UI-TXN-08` | `/transactions` | Seller đăng nhập bằng phiên riêng sau khi buyer đã xác nhận, mở cùng giao dịch và xác nhận | UI cho biết buyer đã xác nhận; nút seller là **Xác nhận & Hoàn tất giao dịch**; sau xác nhận thứ hai, trạng thái là `COMPLETED`, listing là `SOLD` (xác minh ở trang quản lý tin), nút xác nhận/hủy không còn | Seller đăng nhập lại bằng tài khoản riêng sau buyer, thấy buyer đã xác nhận và đúng nút/dialog; sau xác nhận, UI hiển thị “Giao dịch hoàn tất”, cả hai cờ đã bật và không còn nút xác nhận/hủy. DB xác nhận listing `SOLD`. | Đạt |
| `UI-TXN-09` | `/transactions` | Với giao dịch mua khác còn `IN_PROGRESS`, bấm **Hủy giao dịch** rồi xác nhận trong dialog | Dialog nêu listing sẽ được mở lại; giao dịch thành `CANCELLED`, listing trở lại `ACTIVE`, thao tác xác nhận/hủy không còn | Dialog nêu thiết bị được mở lại; giao dịch hiển thị “Giao dịch đã huỷ”, không còn thao tác; DB xác nhận listing trở lại `ACTIVE`. | Đạt |
| `UI-TXN-10` | `/transactions` | Mở giao dịch `EXCHANGE`; kiểm tra listing phụ và tiền bù (nếu có), lần lượt xác nhận từ hai tài khoản; thử hủy với một giao dịch trao đổi khác | Hiển thị cả hai thiết bị; dialog xác nhận/hủy nêu rõ tác động lên cả hai listing; xác nhận đủ hai bên đưa cả hai sang `EXCHANGED`, còn hủy đưa cả hai về `ACTIVE` | Đã kiểm tra hai listing và tiền bù 500.000 ₫; dialog nêu đúng tác động lên cả hai thiết bị. Xác nhận hai bên đưa giao dịch sang “Giao dịch hoàn tất”, cả hai listing `EXCHANGED`; giao dịch đổi khác bị hủy, ẩn thao tác và DB xác nhận cả hai listing trở lại `ACTIVE`. | Đạt |

## 3. Danh mục ảnh bằng chứng cần chụp

Ảnh dự kiến lưu tại `docs/screenshots/transaction/`. Chỉ dùng dữ liệu demo đã ẩn danh.

| Tên ảnh | Ca kiểm thử | Nội dung cần thấy |
|---|---|---|
| `01-buyer-confirmed-waiting.png` | `UI-TXN-07` | Buyer đã xác nhận, seller còn chờ, giao dịch vẫn đang thực hiện |
| `02-seller-confirmation-dialog.png` | `UI-TXN-08` | Dialog xác nhận hoàn tất; trạng thái buyer xác nhận trước dialog được thể hiện ở ảnh 01 |
| `03-transaction-completed.png` | `UI-TXN-08` | Giao dịch hoàn tất, hai cờ xác nhận và badge trạng thái rõ ràng |

Đã chạy đủ 10 ca bằng dữ liệu demo trên SQLite riêng, không dùng `prisma/dev.db`.
Các trạng thái cuối và trạng thái listing đã được đối chiếu trực tiếp trong DB.
Ba ảnh bằng chứng đã được chụp lại; thông tin liên hệ bị ẩn trước khi lưu.
