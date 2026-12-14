# Kiểm thử giao diện yêu cầu mua — TV5

## 1. Phạm vi và môi trường

| Nội dung | Thông tin |
|---|---|
| Dự án | ElectroSwap C2C — Nhóm 5, IT3180 |
| Phân hệ | F05 — Yêu cầu mua phía người mua |
| Người thực hiện | TV5 thao tác thủ công, kết quả đối chiếu qua ảnh chụp |
| Ngày ghi nhận | 10/12/2026 |
| Môi trường | Ứng dụng local tại http://localhost:3000, SQLite |
| Trình duyệt | Google Chrome desktop, chưa ghi nhận số phiên bản |
| Tài khoản thao tác | Vũ Anh Đức, giao diện hiển thị vai trò Người mua |
| Màn hình | /listings/[id], /buyer/requests, /my-requests |
| Bằng chứng | 12 ảnh trong ../screenshots/purchase/ |

Kết quả dưới đây được ghi từ các ảnh chụp khi người kiểm thử thao tác trên web.
Pass xác nhận các tiêu chí giao diện qua ảnh và xác nhận thao tác của người kiểm thử.
HTTP 201 của thao tác tạo và HTTP 200 của thao tác hủy chưa được chụp trong Network.
Ảnh UI-PUR-04 quan sát được HTTP 409 của thao tác gửi trùng.

## 2. Dữ liệu và thứ tự thực hiện

| Dữ liệu | Giá trị ghi nhận |
|---|---|
| Tin mua đúng giá | Sạc Anker 65W GaN + cáp USB-C 2m, Shop Bình Mobile & Gear |
| Giá mua đúng giá | Đề xuất 450.000 đ, niêm yết 450.000 đ |
| Tin thương lượng | iPad Air kiểm thử giỏ hàng, người bán Cart seller |
| Giá thương lượng | Đề xuất 10.500.000 đ, niêm yết 11.000.000 đ |
| Lời nhắn mua đúng giá | Kiểm thử TV5 mua đúng giá niêm yết |
| Lời nhắn thương lượng | Kiểm thử TV5 đề xuất giá thương lượng |
| Yêu cầu hủy | Yêu cầu Sạc Anker được tạo ở UI-PUR-02 |

Ảnh đầu phiên ghi nhận 2 yêu cầu sau khi gửi mua Sạc Anker, sau đó 3 yêu cầu
sau khi gửi mua iPad. Bộ lọc PENDING tại UI-PUR-07 trả 2 yêu cầu.
Trước UI-PUR-08, người kiểm thử bổ sung dữ liệu để tổng đạt 7 yêu cầu.
Sau khi hủy Sạc Anker, tổng vẫn là 7. Bộ lọc CANCELLED ở UI-PUR-10 trả 2 yêu cầu.
Các số đếm phản ánh từng thời điểm chụp.

## 3. Kết quả 10 ca kiểm thử

| Mã | Use Case | Thao tác và kết quả mong đợi | Kết quả thực tế | Trạng thái | Bằng chứng |
|---|---|---|---|---|---|
| UI-PUR-01 | UC-F05-01 | Mở tin Sạc Anker và bấm gửi yêu cầu. Modal hiển thị đúng tin, giá, trường lời nhắn và nút xác nhận | Modal mở với đúng tên tin, giá nhập sẵn 450000 và giá niêm yết 450.000 đ. Có trường lời nhắn và nút xác nhận | Pass | [Ảnh 01](../screenshots/purchase/ui-pur-01-purchase-modal.png) |
| UI-PUR-02 | UC-F05-01 | Gửi yêu cầu mua đúng giá niêm yết 450.000 đ, sau đó xem danh sách. Yêu cầu có trạng thái PENDING và giữ đúng lời nhắn | Sạc Anker xuất hiện với giá đề xuất và niêm yết đều 450.000 đ, đúng lời nhắn, trạng thái Chờ người bán phản hồi và nút Hủy yêu cầu | Pass | [Ảnh 02](../screenshots/purchase/ui-pur-02-listed-price.png) |
| UI-PUR-03 | UC-F05-01 | Gửi yêu cầu mua iPad với giá thương lượng 10.500.000 đ. Danh sách hiển thị riêng giá đề xuất và niêm yết | iPad xuất hiện với giá đề xuất 10.500.000 đ, giá niêm yết 11.000.000 đ, đúng lời nhắn thương lượng và trạng thái chờ | Pass | [Ảnh 03](../screenshots/purchase/ui-pur-03-offered-price.png) |
| UI-PUR-04 | UC-F05-01 | Gửi lại yêu cầu trên iPad khi yêu cầu cũ còn PENDING. Hiển thị lỗi trùng và giữ số lượng yêu cầu | Modal báo đã có yêu cầu đang chờ phản hồi. Network hiển thị purchase-requests trả 409. Ảnh danh sách sau đó vẫn ghi tổng 3 yêu cầu và iPad xuất hiện đầu danh sách | Pass | [Ảnh lỗi 04](../screenshots/purchase/ui-pur-04-duplicate.png), [danh sách sau lỗi](../screenshots/purchase/ui-pur-05-request-list.png) |
| UI-PUR-05 | UC-F05-02 | Mở danh sách tất cả trạng thái. Kiểm tra thông tin yêu cầu và thứ tự mới nhất trước | Tổng 3 yêu cầu. iPad mới gửi hiển thị trước Sạc Anker. Các thẻ có tên tin, người bán, trạng thái, hai mức giá, lời nhắn và nút hủy | Pass | [Ảnh 05](../screenshots/purchase/ui-pur-05-request-list.png) |
| UI-PUR-06 | UC-F05-02 | Mở /my-requests bằng cùng tài khoản. Hiển thị cùng danh sách như /buyer/requests | Thanh địa chỉ là /my-requests, tài khoản Vũ Anh Đức, tổng 3 yêu cầu. Hai thẻ iPad và Sạc Anker có thứ tự cùng thông tin khớp trang trước | Pass | [Ảnh 06](../screenshots/purchase/ui-pur-06-alias.png) |
| UI-PUR-07 | UC-F05-02 | Lọc PENDING rồi xóa bộ lọc. URL và kết quả phải đổi theo lựa chọn, xóa lọc trở lại danh sách đầy đủ | Bộ lọc hiển thị Chờ người bán phản hồi. URL có status=PENDING&limit=20. Danh sách trả đúng 2 yêu cầu đang chờ là iPad và Sạc Anker. Người kiểm thử xác nhận Xóa bộ lọc trở về Tất cả trạng thái và danh sách đầy đủ, tổng hiện tại 7 yêu cầu | Pass | [Ảnh 07](../screenshots/purchase/ui-pur-07-status-filter.png) |
| UI-PUR-08 | UC-F05-02 | Chọn limit=5, chuyển từ trang 1 sang trang 2. Số đếm đúng, giữ limit và các trang không lặp bản ghi | Chọn 5 yêu cầu mỗi trang trên tổng 7 yêu cầu. Trang 1 hiển thị 1–5 trong 7, có Sony, Dell và Asus ở phần đầu. Trang 2 hiển thị 6–7 trong 7, có Sạc Anker và yêu cầu cũ đã hủy. URL trang 2 giữ limit=5 và có page=2. Người kiểm thử xác nhận 5 bản ghi trang 1 không trùng 2 bản ghi trang 2 | Pass | [Trang 1](../screenshots/purchase/ui-pur-08-page-1.png), [trang 2](../screenshots/purchase/ui-pur-08-page-2.png) |
| UI-PUR-09 | UC-F05-03 | Mở hộp thoại hủy Sạc Anker, đóng lần đầu để giữ PENDING, mở lại và xác nhận. Yêu cầu chuyển sang CANCELLED, tổng giữ nguyên | Hộp thoại hiển thị Hủy yêu cầu mua này, có nút Hủy bỏ và Xác nhận hủy. Sau xác nhận, trang báo Đã hủy yêu cầu mua. Sạc Anker chuyển sang Đã hủy yêu cầu, thay nút hủy bằng Gửi lại yêu cầu và tổng vẫn là 7. Khi kiểm tra bổ sung với yêu cầu còn chờ, người kiểm thử xác nhận bấm Hủy bỏ giữ nguyên PENDING | Pass | [Hộp thoại](../screenshots/purchase/ui-pur-09-cancel-dialog.png), [kết quả hủy](../screenshots/purchase/ui-pur-09-cancel-success.png) |
| UI-PUR-10 | UC-F05-02, UC-F05-03 | Lọc CANCELLED. Yêu cầu vừa hủy còn trong lịch sử, giữ giá và lời nhắn, có nút gửi lại khi tin còn mở bán | URL có status=CANCELLED&limit=5. Hiển thị 2 yêu cầu đã hủy. Sạc Anker giữ giá 450.000 đ và lời nhắn, có Gửi lại yêu cầu, không còn nút hủy | Pass | [Ảnh 10](../screenshots/purchase/ui-pur-10-cancelled-filter.png) |

Ca UI-PUR-02 kiểm tra mua đúng giá niêm yết qua form thực tế của trang chi tiết,
với giá nhập 450000. Quy ước API offeredPrice bằng 0 được kiểm tra riêng trong
TC-F05-01-01-01-1 tại tests/purchase.test.ts.

## 4. Ảnh minh chứng

### UI-PUR-01 — Mở modal

![Modal gửi yêu cầu mua](../screenshots/purchase/ui-pur-01-purchase-modal.png)

### UI-PUR-02 — Mua đúng giá niêm yết

![Yêu cầu Sạc Anker đúng giá niêm yết](../screenshots/purchase/ui-pur-02-listed-price.png)

### UI-PUR-03 — Giá thương lượng

![Yêu cầu iPad với giá thương lượng](../screenshots/purchase/ui-pur-03-offered-price.png)

### UI-PUR-04 — Chặn gửi trùng

![Thông báo gửi trùng cùng HTTP 409](../screenshots/purchase/ui-pur-04-duplicate.png)

### UI-PUR-05 — Danh sách đã gửi

![Danh sách yêu cầu của người mua](../screenshots/purchase/ui-pur-05-request-list.png)

### UI-PUR-06 — Đường dẫn thay thế

![Danh sách tại my-requests](../screenshots/purchase/ui-pur-06-alias.png)

### UI-PUR-07 — Lọc trạng thái

![Lọc yêu cầu PENDING](../screenshots/purchase/ui-pur-07-status-filter.png)

### UI-PUR-08 — Phân trang

![Trang 1 có khoảng hiển thị 1–5 trong 7](../screenshots/purchase/ui-pur-08-page-1.png)

![Trang 2 có khoảng hiển thị 6–7 trong 7](../screenshots/purchase/ui-pur-08-page-2.png)

### UI-PUR-09 — Xác nhận hủy

![Hộp thoại xác nhận hủy](../screenshots/purchase/ui-pur-09-cancel-dialog.png)

![Thông báo và trạng thái hủy thành công](../screenshots/purchase/ui-pur-09-cancel-success.png)

### UI-PUR-10 — Lịch sử đã hủy

![Bộ lọc CANCELLED và yêu cầu Sạc Anker đã hủy](../screenshots/purchase/ui-pur-10-cancelled-filter.png)

## 5. Tổng hợp kết quả

| Chỉ số | Kết quả |
|---|---|
| Tổng số ca có bằng chứng | 10 |
| Pass đủ tiêu chí giao diện | 10 |
| Cần xác nhận bước phụ | 0 |
| Fail được ghi nhận | 0 |
| Số ảnh minh chứng | 12 |

Người kiểm thử đã xác nhận ba bước bổ sung trong ngày 10/12/2026.
UI-PUR-07 xóa bộ lọc trở về Tất cả trạng thái và tổng hiện tại 7 yêu cầu.
UI-PUR-08 đối chiếu đủ hai trang, xác nhận các bản ghi không lặp.
UI-PUR-09 thử Hủy bỏ với một yêu cầu còn PENDING, xác nhận trạng thái giữ nguyên.
Ba bước này được ghi nhận theo xác nhận trực tiếp của người kiểm thử.

## 6. Tham chiếu

- [SRS TV5](../srs/module-tv5-purchase.md), các UC-F05-01 đến UC-F05-03.
- [Đặc tả F05](../../specs/005-purchase/spec.md).
- [Test tự động F05](../../tests/purchase.test.ts).
