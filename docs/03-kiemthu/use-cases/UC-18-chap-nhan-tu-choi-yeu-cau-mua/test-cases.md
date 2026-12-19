# Test Cases - UC-18: Chấp nhận hoặc từ chối yêu cầu mua

- **Nguồn đặc tả:** [UC-18-chap-nhan-tu-choi-yeu-cau-mua/dac-ta.md](../../../01-phantich/use-cases/UC-18-chap-nhan-tu-choi-yeu-cau-mua/dac-ta.md)
- **Endpoint liên quan:** `POST /api/purchase-requests/[id]/accept`, `POST /api/purchase-requests/[id]/reject`
- **Quy tắc thiết kế kiểm chứng:** Chỉ seller của tin được xử lý request `PENDING`; accept khóa listing và tạo đúng một giao dịch trong cùng transaction; mọi PurchaseRequest và ExchangeOffer cạnh tranh trên listing phải bị từ chối và thông báo cho người đề nghị.

> **Cách đọc kết quả:** `Pass` chỉ xác nhận test Vitest service/rules tương ứng trong `tests/transaction.test.ts`; không khẳng định UI hoặc route-level auth/HTTP đã được chạy. Biên chưa có test trực tiếp ghi `Chưa chạy`.

---

## 1. `US-18.1` - Chấp nhận yêu cầu mua và xử lý đề nghị cạnh tranh

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-18.1.1-1** | `AC-18.1.1` | Happy Path | Seller là chủ tin; listing `ACTIVE`; request buyer `PENDING` | Chạy `acceptPurchaseRequest(sellerId, requestId)` | Service tạo `PURCHASE/IN_PROGRESS`, cập nhật request `ACCEPTED`, khóa listing `IN_TRANSACTION`; buyer nhận `PURCHASE_REQUEST_ACCEPTED`. Route dự kiến trả `201 { data }`. | `Vitest` service | Pass |
| **TC-18.1.2-1** | `AC-18.1.2` | Alternative | Cùng listing có PurchaseRequest khác và 2 ExchangeOffer `PENDING`: listing được accept là `targetListingId` ở offer A và `offeredListingId` ở offer B | Accept request được chọn; kiểm tra update và notification | Request mua cạnh tranh và cả hai offer thành `REJECTED`; proposer của từng offer nhận `EXCHANGE_OFFER_REJECTED`; offer không liên quan giữ nguyên. | `Vitest` service | Pass |
| **TC-18.1.3-1** | `AC-18.1.3` | Exception | Actor không phải seller; hoặc request không còn `PENDING`; hoặc listing không còn `ACTIVE` | Gọi rule/service accept với từng dữ liệu sai | Sai chủ tin trả domain `403`; sai trạng thái trả `409`; không tạo transaction. Route mapping/API chưa được xác minh bởi các test rule. | `Vitest` rules | Pass |
| **TC-18.1.3-2** | `AC-18.1.3` | Exception | Guest hoặc ID request không tồn tại | Gửi POST accept ở mức route | Dự kiến `401 UNAUTHENTICATED` hoặc `404 NOT_FOUND`, không tạo transaction. | `Vitest` route/API | Chưa chạy |
| **TC-18.1.4-1** | `AC-18.1.4` | Conflict | Hai seller action đồng thời trên cùng listing hoặc competing offer đổi trạng thái trước update có điều kiện | Gửi song song hai accept hoặc mock update cạnh tranh | Tối đa một lần khóa listing/tạo Transaction; request thua `409`; không lưu một phần. | `Vitest` concurrency | Chưa chạy |

## 2. `US-18.2` - Từ chối yêu cầu mua

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: | :---: |
| **TC-18.2.1-1** | `AC-18.2.1` | Happy Path | Seller là chủ tin; request buyer `PENDING` | Chạy `rejectPurchaseRequest(sellerId, requestId)` | Request thành `REJECTED`; buyer nhận notification `PURCHASE_REQUEST_REJECTED`; listing không đổi. Route dự kiến trả `200 { data }`. | `Vitest` service | Pass |
| **TC-18.2.2-1** | `AC-18.2.2` | Exception | Request đã `ACCEPTED` hoặc actor không phải chủ tin | Gọi rule reject với trạng thái/actor sai | Trả domain `409` hoặc `403`; không tạo notification. | `Vitest` rules | Pass |
| **TC-18.2.2-2** | `AC-18.2.2` | Exception | Guest hoặc request ID không tồn tại | Gửi POST reject ở mức route | Trả `401`, `403` (CSRF) hoặc `404` với error envelope chuẩn trên `prisma/test.db` thật. | `Vitest` SQLite route | Pass |

## 3. Kiểm thử bổ sung Elade V2 (`tests/transaction-routes.test.ts` trên `prisma/test.db`)

| Mã TC | Mã AC | Loại | Kịch bản kiểm thử | Kết quả mong đợi | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :---: |
| **TC-18-V2-01** | `AC-18.2.1` | Concurrency | Hai request `POST .../reject` gọi song song trên cùng request `PENDING` | Đúng 1 request trả `200`, 1 request trả `409`; DB giữ `REJECTED`. | Pass |
| **TC-18-V2-02** | `AC-18.2.2` | Boundary | Request `PENDING` quá hạn TTL 7 ngày | `POST .../reject` trả `409` và DB thực sự chuyển `CANCELLED` (không rollback). | Pass |
| **TC-18-V2-03** | `AC-18.1.3` | Security | Chấp nhận yêu cầu từ tài khoản người mua `LOCKED` | `POST .../accept` trả `403 FORBIDDEN`. | Pass |
| **TC-18-V2-04** | `AC-18.1.2` | Alternative | Từ chối `ExchangeOffer` cạnh tranh khi tin bị khóa ở vai trò `offeredListingId` | Gửi thông báo cho đúng bên thứ 3 (`receiverId`), không tự báo cho người bán. | Pass |
