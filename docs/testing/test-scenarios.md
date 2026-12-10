# Kịch bản Kiểm thử Tích hợp Liên phân hệ (E2E Test Scenarios)

- **Dự án**: ElectroSwap C2C (IT3180 — Nhóm 5)
- **Người lập**: Thành viên 8 (`TV8` — QA / Test Lead)
- **Tệp thực thi tương ứng**: `tests/three-actors.test.ts` & kịch bản kiểm thử thủ công đa phiên

---

## 1. Danh mục 4 kịch bản kiểm thử End-to-End (`E2E-01` .. `E2E-04`)

| Mã kịch bản | Tên kịch bản nghiệp vụ | Các phân hệ tham gia | Tác nhân tham gia | Kết quả |
|---|---|---|---|---|
| `E2E-01` | Vòng đời mua bán tiêu chuẩn từ lúc mở Shop, đăng tin, duyệt tin đến hoàn tất giao dịch 2 chiều | `F01`, `Shop`, `F03`, `F08`, `F04`, `F05`, `F06` | `Seller`, `Admin`, `Buyer` | **Pass** |
| `E2E-02` | Vòng đời trao đổi 2 thiết bị kèm tiền bù (`cashTopUp`) và khóa đồng thời 2 tin đăng | `F01`, `F03`, `F08`, `F07`, `F06` | `Seller A`, `Seller B`, `Admin` | **Pass** |
| `E2E-03` | Xử lý tranh chấp đồng thời (2 người mua cùng đặt 1 tin) và hủy giao dịch khôi phục trạng thái tin | `F05`, `F06`, `F03` | `Buyer 1`, `Buyer 2`, `Seller` | **Pass** |
| `E2E-04` | Phát hiện tin vi phạm, người dùng gửi báo cáo, Admin gỡ tin (`REJECTED`) và khóa tài khoản vi phạm | `F03`, `F08`, `F01` | `Buyer`, `Admin`, `Violator` | **Pass** |

---

## 2. Chi tiết từng kịch bản kiểm thử

### Kịch bản `E2E-01`: Đăng tin → Admin duyệt → Người mua đặt mua → Xác nhận 2 chiều
1. **Bước 1 (`Seller`)**: Đăng nhập, nâng cấp mở Shop (`POST /api/shop/upgrade`), tạo tin bán mới (`POST /api/listings`) $\rightarrow$ tin ở trạng thái `PENDING`, chưa hiển thị tại `GET /api/listings`.
2. **Bước 2 (`Admin`)**: Đăng nhập tài khoản Admin, duyệt tin (`PATCH /api/admin/listings/[id]/approve`) $\rightarrow$ tin chuyển `ACTIVE` và xuất hiện trên trang tìm kiếm.
3. **Bước 3 (`Buyer`)**: Tìm kiếm tin, thêm vào giỏ quan tâm (`POST /api/cart`), sau đó gửi yêu cầu mua (`POST /api/purchase-requests`) $\rightarrow$ tạo `PurchaseRequest` trạng thái `PENDING`.
4. **Bước 4 (`Seller` & `Buyer`)**: Người bán chấp nhận yêu cầu (`PATCH /api/purchase-requests/[id]/accept`) $\rightarrow$ tin chuyển `IN_TRANSACTION`, tạo `Transaction` trạng thái `IN_PROGRESS`. Cả hai bên lần lượt gọi `PATCH /api/transactions/[id]/confirm` $\rightarrow$ giao dịch chuyển `COMPLETED`, tin chuyển `SOLD`.

### Kịch bản `E2E-02`: Đề nghị trao đổi thiết bị 2 chiều
1. **Bước 1**: Hai người bán đều có tin `ACTIVE` (`allowExchange = true`).
2. **Bước 2**: Người đề nghị gửi `POST /api/exchange-offers` gắn tin của mình làm thiết bị đổi kèm tiền bù `cashTopUp = 2000000`.
3. **Bước 3**: Chủ tin nhận đề nghị bấm chấp nhận (`PATCH /api/exchange-offers/[id]/accept`) $\rightarrow$ cả 2 tin cùng chuyển `IN_TRANSACTION` trong cùng `prisma.$transaction`.
4. **Bước 4**: Hai bên xác nhận hoàn tất giao dịch $\rightarrow$ cả 2 tin cùng chuyển sang `EXCHANGED`.

### Kịch bản `E2E-03`: Chống tranh chấp Double-Booking & Hủy giao dịch
1. **Bước 1**: `Buyer 1` và `Buyer 2` cùng gửi yêu cầu mua vào 1 tin `ACTIVE`.
2. **Bước 2**: `Seller` chấp nhận yêu cầu của `Buyer 1` $\rightarrow$ yêu cầu của `Buyer 2` tự động chuyển sang `REJECTED`; nếu `Seller` cố tình chấp nhận tiếp `Buyer 2` sẽ bị chặn với `409 CONFLICT`.
3. **Bước 3**: Một trong hai bên hủy giao dịch (`PATCH /api/transactions/[id]/cancel`) $\rightarrow$ giao dịch chuyển `CANCELLED` và tin đăng tự động khôi phục về `ACTIVE`.

### Kịch bản `E2E-04`: Báo cáo vi phạm → Admin gỡ tin & Khóa tài khoản
1. **Bước 1 (`Buyer`)**: Gửi báo cáo vi phạm (`POST /api/reports`) lên một tin `ACTIVE`; kiểm tra gửi lặp lại lần 2 bị chặn `409 CONFLICT`.
2. **Bước 2 (`Admin`)**: Xử lý báo cáo (`PATCH /api/reports/[id]`) với `status: "RESOLVED"`, `rejectListing: true` $\rightarrow$ báo cáo đóng `RESOLVED` và tin chuyển `REJECTED`, biến mất khỏi trang công khai.
3. **Bước 3 (`Admin`)**: Khóa tài khoản vi phạm (`PATCH /api/admin/users/[id]/status` với `status: "LOCKED"`) $\rightarrow$ phiên đang mở của tài khoản đó gọi `GET /api/auth/me` lập tức nhận `403 FORBIDDEN`.