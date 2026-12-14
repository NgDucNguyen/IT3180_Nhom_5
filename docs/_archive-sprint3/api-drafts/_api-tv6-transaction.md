# 04. Hợp đồng API - Phân hệ Giao dịch (TV6)

> **Phạm vi đóng góp:** Các endpoint giao dịch TV6 và endpoint Admin hủy giao dịch đang treo. Tài liệu này bổ sung phần TV6 theo Template 6 của [DOCS-TEMPLATE.md](../DOCS-TEMPLATE.md); không thay thế khung API tổng của TV2.

## 1. Quy ước chung (API Conventions)

- **Base URL:** `http://localhost:3000`; các đường dẫn bên dưới đã gồm tiền tố `/api`.
- **Content-Type:** `application/json; charset=utf-8` khi có body.
- **Xác thực:** JWT trong cookie `httpOnly`; endpoint thành viên yêu cầu `requireUser`, Admin endpoint yêu cầu `requireAdmin`.
- **Chống CSRF:** Mọi endpoint ghi kiểm tra `assertSameOrigin`.
- **Khuôn phản hồi:**

```json
{
  "data": {}
}
```

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "Giao dịch vừa được cập nhật. Vui lòng tải lại."
  }
}
```

- Endpoint giao dịch đặt `Cache-Control: no-store`; response thành công có HTTP `200`, ngoại trừ accept PurchaseRequest trả `201`.
- Mọi body mẫu dưới đây là JSON. Endpoint confirm/remind và accept/reject không yêu cầu body.

## 2. Bảng tổng hợp Endpoint TV6

| Method & Path | Mã UC | Quyền truy cập | Mô tả |
| :--- | :---: | :--- | :--- |
| `POST /api/purchase-requests/[id]/accept` | `UC-18` | Thành viên đăng nhập, là seller của listing | Chấp nhận request, khóa listing, tạo Transaction và từ chối các yêu cầu/offer cạnh tranh |
| `POST /api/purchase-requests/[id]/reject` | `UC-18` | Thành viên đăng nhập, là seller của listing | Từ chối một request đang `PENDING` |
| `GET /api/transactions` | `UC-19`, `UC-20` | Thành viên đăng nhập | Đọc giao dịch của actor; gọi lazy reconciliation trước khi liệt kê |
| `PATCH /api/transactions/[id]/confirm` | `UC-19` | Buyer hoặc seller của Transaction | Ghi xác nhận một phía hoặc hoàn tất khi đủ hai xác nhận |
| `PATCH /api/transactions/[id]/cancel` | `UC-20` | Buyer hoặc seller của Transaction | Hủy `IN_PROGRESS`, bắt buộc lý do nếu đối tác đã xác nhận |
| `POST /api/transactions/[id]/remind` | `UC-19` | Buyer hoặc seller của Transaction | Nhắc đối tác chưa xác nhận; cooldown 12 giờ |
| `POST /api/transactions/[id]/dispute` | `UC-20` | Buyer hoặc seller của Transaction | Báo tranh chấp và đóng băng hành động/deadline |
| `PATCH /api/admin/transactions/[id]/cancel` | `UC-20` | Admin | Hủy giao dịch `IN_PROGRESS` hoặc `DISPUTED`, mở listing, ghi audit |

### 2.1. Quy ước DTO và trạng thái

- Response trả JSON `{ "data": ... }` hoặc `{ "error": { "code", "message" } }`.
- Transaction status dùng `IN_PROGRESS`, `DISPUTED`, `COMPLETED`, `CANCELLED`; các kiểu và status khác được kiểm tra bằng constants hiện hành.
- Transaction DTO trả về có buyer/seller, listing chính và listing phụ (nếu có), hai cờ xác nhận, `firstConfirmedAt`, `lastRemindedAt`, `disputedAt`, `disputedById`, `disputeReason`, `resolutionType`, `resolutionReason`, `completedAt` và `createdAt`.
- Với PURCHASE, hoàn tất chốt listing thành `SOLD`; với EXCHANGE, cả hai listing thành `EXCHANGED`. Hủy mở lại listing chính và listing phụ của EXCHANGE về `ACTIVE`.
- `GET /api/transactions` trả mảng DTO, không phân trang. Tham số `role` không hợp lệ hiện được chuẩn hóa về `all`; `type` hoặc `status` không hợp lệ trả `400`.

## 8. Nhóm Giao dịch (UC-18 .. UC-20 - TV6)

### 8.1. `POST /api/purchase-requests/[id]/accept` (`UC-18`)

- **Quyền:** Thành viên đăng nhập; chỉ seller sở hữu listing được chấp nhận.
- **Headers:** Cookie phiên đăng nhập; Same-Origin bắt buộc.
- **Path parameter:** `id` là ID PurchaseRequest.
- **Request Body:** Không yêu cầu.
- **Xử lý:** Chỉ request `PENDING` trên listing `ACTIVE`; khóa listing, chuyển request được chọn thành `ACCEPTED`, tạo `PURCHASE/IN_PROGRESS`. Trong cùng transaction từ chối PurchaseRequest `PENDING` cạnh tranh và mọi ExchangeOffer `PENDING` có listing này ở `targetListingId` hoặc `offeredListingId`; thông báo từng người đề nghị.
- **Response `201 Created`:**

```json
{
  "data": {
    "id": "clx-transaction",
    "type": "PURCHASE",
    "listingId": "clx-listing",
    "buyerId": "clx-buyer",
    "sellerId": "clx-seller",
    "status": "IN_PROGRESS",
    "buyerConfirmed": false,
    "sellerConfirmed": false
  }
}
```

- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`, `500 INTERNAL_ERROR`.

### 8.2. `POST /api/purchase-requests/[id]/reject` (`UC-18`)

- **Quyền:** Thành viên đăng nhập; chỉ seller sở hữu listing được từ chối.
- **Request Body:** Không yêu cầu.
- **Response `200 OK`:**

```json
{
  "data": {
    "id": "clx-purchase-request",
    "status": "REJECTED"
  }
}
```

- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT` khi request không còn `PENDING`, `500 INTERNAL_ERROR`.

### 8.3. `GET /api/transactions` (`UC-19`, `UC-20`)

- **Quyền:** Thành viên đăng nhập; chỉ trả giao dịch actor là buyer hoặc seller.
- **Query parameters:**

| Tên | Bắt buộc | Giá trị / Mặc định | Mô tả |
| :--- | :---: | :--- | :--- |
| `role` | Không | `all`; chấp nhận `buyer`, `seller` | Lọc vai trò của actor; giá trị khác được coi là `all` |
| `type` | Không | Bỏ qua nếu không truyền | Transaction type hợp lệ (`PURCHASE`, `EXCHANGE`); giá trị sai trả `400` |
| `status` | Không | Bỏ qua nếu không truyền | Transaction status hợp lệ; giá trị sai trả `400` |

- **Xử lý:** Gọi `listUserTransactions()`, reconcile giao dịch quá hạn trước khi đọc danh sách, sau đó lọc và trả danh sách mới nhất. Đây là lazy reconciliation, không bảo đảm chạy đúng thời điểm nếu không có lượt đọc phù hợp.
- **Response `200 OK`:**

```json
{
  "data": [
    {
      "id": "clx-transaction",
      "type": "EXCHANGE",
      "status": "IN_PROGRESS",
      "buyerConfirmed": true,
      "sellerConfirmed": false,
      "firstConfirmedAt": "2026-12-10T10:00:00.000Z",
      "lastRemindedAt": null,
      "resolutionType": null,
      "resolutionReason": null
    }
  ]
}
```

- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `400 VALIDATION_ERROR` cho `type`/`status` sai, `500 INTERNAL_ERROR`.

### 8.4. `PATCH /api/transactions/[id]/confirm` (`UC-19`)

- **Quyền:** Buyer hoặc seller của Transaction `IN_PROGRESS`.
- **Request Body:** Không yêu cầu.
- **Xử lý:** Chỉ bật cờ của actor. Xác nhận đầu tiên đặt `firstConfirmedAt` và thông báo đối tác; nếu cả hai bên xác nhận thì chốt listing, đặt `COMPLETED`, `completedAt`, `resolutionType=MUTUAL_CONFIRMED`, `resolutionReason` và thông báo hai bên. Confirm lặp của actor đã xác nhận được trả DTO hiện tại khi giao dịch vẫn `IN_PROGRESS` (idempotent).
- **Response `200 OK`:** Transaction DTO sau xác nhận hoặc sau khi hoàn tất.
- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT` nếu trạng thái không còn thao tác được, gồm `DISPUTED`; `500 INTERNAL_ERROR`.

### 8.5. `PATCH /api/transactions/[id]/cancel` (`UC-20`)

- **Quyền:** Buyer hoặc seller của Transaction `IN_PROGRESS`.
- **Request Body:**

```json
{
  "reason": "Đối tác chưa bàn giao thiết bị"
}
```

- `reason` là tùy chọn nếu đối tác chưa xác nhận; bắt buộc nếu đối tác đã xác nhận. Khi có giá trị, tối đa 500 ký tự sau trim.
- **Xử lý:** Chuyển status sang `CANCELLED`, ghi `resolutionType=USER_CANCELLED` và `resolutionReason`; mở listing chính và listing phụ nếu là EXCHANGE; gửi notification cho đối tác.
- **Response `200 OK`:** Transaction DTO ở trạng thái `CANCELLED`.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR` nếu reason bắt buộc nhưng thiếu hoặc dài quá 500 ký tự; `401`, `403`, `404`, `409 CONFLICT` nếu Transaction không còn `IN_PROGRESS`/đã `DISPUTED` hoặc có race; `500 INTERNAL_ERROR`.

### 8.6. `POST /api/transactions/[id]/remind` (`UC-19`)

- **Quyền:** Buyer hoặc seller của Transaction `IN_PROGRESS`.
- **Request Body:** Không yêu cầu.
- **Xử lý:** Đối tác phải chưa xác nhận; `lastRemindedAt` phải rỗng hoặc đã qua ít nhất 12 giờ. Cập nhật timestamp và gửi một notification cho đối tác. Cooldown được lưu chung trên Transaction.
- **Response `200 OK`:** Transaction DTO với `lastRemindedAt` mới.
- **Lỗi có thể trả:** `401`, `403`, `404`; `409 CONFLICT` nếu đối tác đã xác nhận, giao dịch không còn mở hoặc chưa hết cooldown; `500 INTERNAL_ERROR`.

### 8.7. `POST /api/transactions/[id]/dispute` (`UC-20`)

- **Quyền:** Buyer hoặc seller của Transaction `IN_PROGRESS`.
- **Request Body:**

```json
{
  "reason": "Thiết bị nhận được không đúng mô tả"
}
```

- **Kiểm tra:** `reason` phải là chuỗi không rỗng sau trim, tối đa 500 ký tự.
- **Xử lý:** Cập nhật có điều kiện `IN_PROGRESS -> DISPUTED`; lưu `disputedAt`, `disputedById`, `disputeReason`; notification được gửi cho đối tác. Participant không thể confirm/cancel/remind và deadline reconciliation bị đóng băng đến khi Admin phân xử.
- **Response `200 OK`:** Transaction DTO ở trạng thái `DISPUTED`.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401`, `403`, `404`, `409 CONFLICT` nếu status vừa thay đổi hoặc không còn `IN_PROGRESS`, `500 INTERNAL_ERROR`.

### 8.8. `PATCH /api/admin/transactions/[id]/cancel` (`UC-20`)

- **Quyền:** Admin đã xác thực; Same-Origin bắt buộc.
- **Request Body:** Có thể gửi lý do; body rỗng được chấp nhận. Service dùng lý do mặc định nếu thiếu/rỗng và cắt tối đa 500 ký tự.

```json
{
  "reason": "Đã xác minh giao dịch không thể tiếp tục"
}
```

- **Xử lý:** Chỉ hủy Transaction `IN_PROGRESS` hoặc `DISPUTED`; lưu `ADMIN_CANCELLED` và lý do, mở listing chính/phụ nếu còn `IN_TRANSACTION`, ghi AdminAuditLog `CANCEL_TRANSACTION`, gửi notification hai bên.
- **Response `200 OK`:** Transaction DTO ở trạng thái `CANCELLED`.
- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT` nếu trạng thái terminal hoặc cập nhật đồng thời, `500 INTERNAL_ERROR`.

## 11. Danh mục mã lỗi nghiệp vụ liên quan TV6

| Mã lỗi (`error.code`) | HTTP | Endpoint liên quan | Điều kiện |
| :--- | :---: | :--- | :--- |
| `VALIDATION_ERROR` | `400` | cancel, dispute, GET transactions | Lý do sai biên; `type`/`status` query không hợp lệ |
| `UNAUTHENTICATED` | `401` | Tất cả endpoint có quyền thành viên/Admin | Thiếu phiên hoặc JWT không hợp lệ |
| `FORBIDDEN` | `403` | accept/reject hoặc thao tác Transaction | Không phải seller chủ listing, không phải participant, không phải Admin |
| `NOT_FOUND` | `404` | Tất cả route có `[id]` | Request hoặc Transaction không tồn tại |
| `CONFLICT` | `409` | Các endpoint ghi giao dịch | State machine không cho phép, deadline/cooldown chưa tới, hoặc cập nhật đồng thời |
| `INTERNAL_ERROR` | `500` | Tất cả endpoint | Lỗi máy chủ không mong đợi |

## Phạm vi chưa được expose qua HTTP

- Service `completeTransactionByAdmin(adminId, transactionId, reason)` hỗ trợ `DISPUTED -> COMPLETED`, chốt `SOLD`/`EXCHANGED`, ghi `ADMIN_COMPLETED`, audit `COMPLETE_TRANSACTION` và thông báo hai bên.
- Hiện chưa có route Admin/API/UI gọi service này. Không xem đây là endpoint khả dụng; cần TV8 tích hợp Admin workflow trước khi nghiệm thu end-to-end.
- `reconcileExpiredTransactions()` không phải endpoint riêng hoặc background job. Nó được gọi trong một số lượt đọc; trang chi tiết listing không bảo đảm tự đối soát giao dịch quá hạn.
