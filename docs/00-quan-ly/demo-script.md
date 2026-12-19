# Kịch bản Video Demo Elade V2 (TV6)

- **Thời lượng mục tiêu:** 7 phút 40 giây; tối đa 8 phút kể cả chuyển cảnh.
- **Ứng dụng:** local `http://localhost:3000`.
- **Mục tiêu:** giới thiệu xuyên suốt các luồng chính của phiên bản Elade V2 (mô hình 2 vai trò: Thành viên và Quản trị viên), dùng thao tác nhanh và dữ liệu seed V2 chuẩn.
- **Vai trò:** hai tài khoản thành viên (vừa mua vừa bán) và một tài khoản Admin, đăng nhập sẵn trong ba profile trình duyệt riêng.
- **Quyền riêng tư:** không quay màn hình đăng nhập có dữ liệu, mật khẩu, email, số điện thoại, token hoặc thông tin cá nhân.

## 1. Chuẩn bị trước khi ghi hình

1. Dùng database demo có thể xóa; chạy `npm run db:reset` trước khi chuẩn bị dữ liệu và khởi động bằng `npm run dev`.
2. Đăng nhập sẵn ba profile trình duyệt độc lập (mật khẩu demo chung trong seed):
   - Thành viên mua: `mua@nhom5.vn` (Phạm Minh Mua, Hà Nội)
   - Thành viên bán: `an@nhom5.vn` (Nguyễn Văn An, Hà Nội) hoặc `binh@nhom5.vn` (TP. Hồ Chí Minh) / `chi@nhom5.vn` (Đà Nẵng)
   - Quản trị viên: `admin@nhom5.vn` (Quản trị viên)
3. **Dữ liệu seed V2 mặc định đã có sẵn (không cần tạo tay):**
   - `115` tin đăng (gồm tin `ACTIVE`, `PENDING`, `lst-demo-hidden-1` ở trạng thái `HIDDEN`, `lst-demo-rejected-1` ở trạng thái `REJECTED`, `lst-demo-disputed-1` bị khóa tranh chấp).
   - `2` tin đã lưu mẫu (`cartItems`).
   - `1` yêu cầu mua `PENDING` và `1` đề nghị trao đổi `PENDING` (`eo-demo-1`).
   - `3` giao dịch mẫu đủ cả 3 trạng thái: `tx-demo-completed-1` (`COMPLETED`, `resolutionType: "MUTUAL_CONFIRMED"`, kèm 2 đánh giá sao), `tx-demo-inprogress-1` (`IN_PROGRESS`), và `tx-demo-disputed-1` (`DISPUTED` với lý do "Thiết bị nhận được có vết xước màn hình không ghi trong mô tả.").
   - `1` hội thoại chat mẫu, `1` báo cáo vi phạm `PENDING` và `1` bản ghi nhật ký kiểm duyệt.
4. Chuẩn bị ảnh mẫu trên máy để quay nhanh bước đăng tin và mở sẵn các tab tại ba profile. Lưu ý không phụ thuộc cứng vào trạng thái của tin mới đăng vì kiểm duyệt tự động lớp 1 có thể duyệt sang `ACTIVE` hoặc chuyển sang `PENDING`.
5. Chọn độ phân giải desktop, tắt thông báo hệ điều hành và đóng cửa sổ/tab không liên quan. Đổi mật khẩu (nếu quay) đặt ở cuối và che giá trị nhập.

## 2. Kịch bản chính - khoảng 7:40

| Thời gian | Profile / màn hình | Lời dẫn và thao tác | Kết quả cần thấy |
|---|---|---|---|
| `00:00-00:20` | Trang chủ `/` | Giới thiệu Elade là nền tảng C2C mua bán, trao đổi thiết bị điện tử. Lướt giao diện, chuyển **Light Mode (Warm Brown) / Dark Mode (Warm Espresso)**; nêu mô hình 2 vai trò Thành viên và Admin. | Thương hiệu Elade, giao diện sáng/tối mượt mà, phân quyền rõ ràng. |
| `00:20-01:05` | Thành viên - `/listings`, `/listings/[id]` | Tìm theo từ khóa; lọc nhanh danh mục/thương hiệu; đổi chế độ Lưới/Danh sách. Mở một tin, lướt gallery và Lightbox; nêu cơ chế ẩn tin của tài khoản bị khóa. | Kết quả lọc chính xác; ảnh chi tiết, giá, tình trạng và thông số rõ ràng. |
| `01:05-01:35` | Thành viên - `/saved`, `/compare` | Mở 2 tin đã lưu sẵn từ seed V2, lưu thêm 1 tin và mở trang so sánh cấu hình. | Danh sách đã lưu cập nhật; bảng so sánh đặt cạnh giá, tình trạng và cấu hình. |
| `01:35-02:20` | Thành viên - `/listings/create`, `/seller/listings` | Tạo tin demo (danh mục/thương hiệu, tình trạng, thông số, tải nhiều ảnh, chọn ảnh bìa). Chuyển qua `/seller/listings` chỉ nhanh trạng thái `ACTIVE`, `HIDDEN` (`lst-demo-hidden-1`) và `REJECTED` (`lst-demo-rejected-1`). | Ảnh đúng thứ tự; tin qua kiểm duyệt tự động; sửa tin đã duyệt hoặc `REJECTED` sẽ gửi duyệt lại. |
| `02:20-03:45` | Hai thành viên - `/buyer/requests`, `/transactions` | Mở yêu cầu mua `PENDING` từ seed V2 tại `/transactions` (tab "Yêu cầu mua nhận được"), chấp nhận và khóa máy. Chuyển sang giao dịch `IN_PROGRESS` (`tx-demo-inprogress-1`), hai bên xác nhận lần lượt; lọc giao dịch theo vai trò/loại/trạng thái (gồm cả `DISPUTED`) và mở chuông thông báo. | Yêu cầu thành `ACCEPTED`, tin bị khóa; giao dịch chỉ `COMPLETED` khi đủ 2 xác nhận và tin thành `SOLD`; lỗi thao tác (nếu có) hiển thị ngay bên trong hộp thoại xác nhận. |
| `03:45-04:30` | Hai thành viên - `/exchanges`, `/transactions` | Mở đề nghị trao đổi `eo-demo-1` (`PENDING`) đã có sẵn trong seed V2, chỉ hai thiết bị và tiền bù; bên nhận chấp nhận và hai bên xác nhận nhanh. | Cả hai thiết bị cùng bị khóa `IN_TRANSACTION`; hoàn tất thì cả hai thành `EXCHANGED`; thông báo gửi tới đúng đối tác. |
| `04:30-04:50` | Thành viên - `/transactions` (hủy giao dịch) | Dùng một giao dịch `IN_PROGRESS`, mở hộp thoại hủy và xác nhận hủy; nêu rõ cơ chế tự động hủy sau 7 ngày (0/2 xác nhận), tự hoàn tất sau 72 giờ (1/2 xác nhận) và ẩn tin `HIDDEN` nếu chủ tin đang bị khóa. | Giao dịch chuyển `CANCELLED`, tin liên quan mở lại `ACTIVE` (hoặc `HIDDEN` nếu người bán bị khóa). |
| `04:50-05:20` | Thành viên - `/listings/[id]`, `/chat` | Từ chi tiết tin mở chat 1-1 với người bán, gửi tin nhắn kèm ngữ cảnh sản phẩm; mở hộp thư `/chat`. | Hội thoại hiển thị tin nhắn, ngữ cảnh sản phẩm và tạo thông báo cho đối tác. |
| `05:20-06:00` | Thành viên - `/transactions`, `/users/[id]`, `/profile` | Mở giao dịch hoàn tất `tx-demo-completed-1` (`MUTUAL_CONFIRMED`) để xem trạng thái đã đánh giá sao; mở hồ sơ công khai đối tác và lướt nhanh thống kê tại `/profile`. | Mỗi bên đánh giá 1 lần trên giao dịch hoàn tất; điểm uy tín và hồ sơ hiển thị đồng nhất. |
| `06:00-06:55` | Thành viên và Admin - `/admin` | Thành viên gửi báo cáo hoặc dùng báo cáo `PENDING` từ seed V2. Admin duyệt tin `PENDING`, xử lý báo cáo vi phạm; lướt nhanh tab danh mục/thương hiệu, thống kê và nhật ký kiểm duyệt. | Trạng thái tin/báo cáo thay đổi đồng bộ; mọi thao tác quản trị ghi `AdminAuditLog`. |
| `06:55-07:25` | Thành viên và Admin - tranh chấp `tx-demo-disputed-1` | Mở bộ lọc trạng thái `DISPUTED` tại `/transactions` để chỉ lý do tranh chấp của `tx-demo-disputed-1` (bộ đếm đã đóng băng). Chuyển sang `/admin`, phân xử hoàn tất hoặc hủy kèm lý do bắt buộc. | Giao dịch rời `DISPUTED` theo quyết định Admin; tin chuyển `SOLD`/`EXCHANGED` hoặc mở lại `ACTIVE`/`HIDDEN`; nhật ký lưu rõ quyết định. |
| `07:25-07:40` | Trang chủ `/` | Kết luận ngắn về 5 trụ cột: mua bán, trao đổi, chat 1-1, đánh giá uy tín và kiểm duyệt 2 lớp. | Nêu rõ phạm vi: không có thanh toán online, vận chuyển, ký quỹ hoặc đấu giá. |

## 3. Đối chiếu phạm vi Elade V2

| Hạng mục | Nội dung thể hiện trong video |
|---|---|
| Mô hình 2 vai trò | Thành viên (`USER`) vừa mua vừa bán không cần tạo/nâng cấp Shop; Quản trị viên (`ADMIN`) kiểm duyệt và phân xử. |
| Khám phá & Tương tác | Tìm kiếm, bộ lọc ngang, Lưới/Danh sách, `/saved`, `/compare`, gallery Lightbox, chat 1-1 `/chat`. |
| Giao dịch an toàn (TV6) | Khóa nguyên tử `updateMany`, chặn TTL 7 ngày cho yêu cầu mua, đối soát deadline ngay trước khi ghi, bảo vệ seller `LOCKED -> HIDDEN`, bộ lọc `DISPUTED`, phân trang `/api/transactions` và lỗi hiển thị trực tiếp trong `ConfirmDialog`. |
| Kiểm thử & Kiểm duyệt | Kiểm duyệt tự động 2 lớp, báo cáo vi phạm, `AdminAuditLog`, và route-handler integration test chạy trên `prisma/test.db` cô lập. |

## 4. Lưu ý kiểm tra sau `npm run db:reset`

- Kiểm tra lại `tx-demo-completed-1`, `tx-demo-inprogress-1`, `tx-demo-disputed-1` trên `/transactions` ở cả **Light Mode** và **Dark Mode**.
- Kiểm tra `eo-demo-1` xuất hiện đúng tại `/exchanges`.
- Kiểm tra nút **Hủy** và **Báo tranh chấp** hiển thị lỗi ngay bên trong `ConfirmDialog` khi bỏ trống lý do bắt buộc (hoặc khi gọi thao tác bị chặn `409`).
- Không lộ thông tin đăng nhập, mật khẩu hoặc token trong video trước khi nộp/lưu trữ.
