# 04. Hợp đồng API (REST API Contract) - Phần đóng góp TV5

Tài liệu đóng góp theo **Template 6** để TV2 tích hợp vào `04-hop-dong-api.md`.
Phạm vi chỉ gồm sáu API của Yêu cầu mua và Thông báo, tương ứng UC-15, UC-16, UC-17.
Giữ số mục 7 cho nhóm TV5 theo khuôn tổng hợp; không sửa hợp đồng của thành viên khác.

Đối chiếu mã nguồn ngày **13/12/2026**, sau commit `aeedd20` trên nhánh
`feat/tv5-docs-and-business-fixes`. ID và thời gian trong ví dụ là dữ liệu minh họa,
không bảo đảm tồn tại trong DB seed và không chứa giá trị cookie/JWT thật.

## 1. Quy ước chung (API Conventions)

- **Base URL:** `http://localhost:3000`; mọi path phía dưới đã gồm tiền tố `/api`.
- **Định dạng:** JSON; client gửi POST với `Content-Type: application/json`.
  Các PATCH trong tài liệu không yêu cầu body. Route không định nghĩa lỗi 415 riêng.
- **Xác thực:** cookie `electroswap_session` theo `AUTH_COOKIE_NAME` hiện tại,
  JWT HMAC-SHA256, httpOnly, SameSite=Lax. Tên cookie cũ còn giữ để tương thích;
  không tự thay thành tên mới trong client. Browser dùng credentials cùng origin,
  không lấy token từ localStorage hoặc truyền buyerId/userId thay quyền của phiên.
- **Trạng thái tài khoản:** `requireUser` kiểm tra phiên và ACTIVE từ DB ở mỗi lần gọi.
  POST mua kiểm tra thêm không ADMIN ở service. API thông báo cho phép ADMIN đọc thông báo của mình.
- **Chống CSRF:** POST/PATCH gọi `assertSameOrigin`; `Sec-Fetch-Site: cross-site`
  hoặc Origin khác protocol/Host của request trả 403. Helper hiện không bắt buộc
  phải có Origin khi header này vắng; không mô tả thiếu Origin là lỗi bắt buộc.
- **Cache:** cả phản hồi thành công và lỗi của sáu route có `Cache-Control: no-store`.
- **Ngày giờ:** Date được JSON hóa thành chuỗi ISO 8601 UTC. Giá là số nguyên VND, không gửi chuỗi có dấu phân cách.
- **Trường lạ:** parser POST chỉ lấy listingId/offeredPrice/message; buyerId/status gửi thêm bị bỏ qua.
  Các query không được dùng như buyerId, mine hoặc userId không làm thay đổi scope của phiên.

Khuôn thành công:

```json
{ "data": {} }
```

Khuôn lỗi:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Trạng thái yêu cầu mua không hợp lệ."
  }
}
```

Data có thể là object hoặc mảng tùy endpoint. Helper chung cho phép error.details
tùy chọn; lỗi nghiệp vụ hiện tại của TV5 chủ yếu trả code/message.

| HTTP | error.code | Khi nào dùng trong phạm vi TV5 |
|---|---|---|
| 200 OK | - | Truy vấn hoặc cập nhật đã thành công |
| 201 Created | - | Tạo yêu cầu mua mới |
| 400 Bad Request | VALIDATION_ERROR | Đầu vào/bộ lọc không hợp lệ |
| 401 Unauthorized | UNAUTHENTICATED | Thiếu phiên, JWT sai/hết hạn hoặc không tìm thấy tài khoản phiên |
| 403 Forbidden | FORBIDDEN | Khóa tài khoản, sai nguồn, sai chủ hoặc ADMIN gửi yêu cầu mua |
| 404 Not Found | NOT_FOUND | Thiếu tin, yêu cầu hoặc thông báo đang được truy cập theo ID |
| 409 Conflict | CONFLICT | Trùng PENDING, trạng thái không cho phép hoặc xung đột DB được ánh xạ |
| 500 Internal Server Error | INTERNAL_ERROR | Lỗi không mong đợi theo helper chung |

## 2. Bảng tổng hợp Endpoint

| Nhóm / Module | Method & Path | Mã UC | Quyền truy cập | Mô tả ngắn |
|---|---|---|---|---|
| purchase (TV5) | `POST /api/purchase-requests` | UC-15 | Thành viên ACTIVE, không ADMIN | Tạo yêu cầu mua tin ACTIVE khác chủ |
| purchase (TV5) | `GET /api/purchase-requests` | UC-16 | Tài khoản ACTIVE; scope theo phiên | Lấy hộp gửi phân trang hoặc hộp nhận tương thích TV6 |
| purchase (TV5) | `PATCH /api/purchase-requests/[id]/cancel` | UC-16 | Chủ yêu cầu, ACTIVE | Hủy yêu cầu còn PENDING |
| notification (TV5) | `GET /api/notifications` | UC-17 | Tài khoản ACTIVE | Lấy thông báo của mình, lọc và đếm chưa đọc |
| notification (TV5) | `PATCH /api/notifications/[id]/read` | UC-17 | Chủ thông báo, ACTIVE | Đánh dấu một thông báo đã đọc |
| notification (TV5) | `PATCH /api/notifications/read-all` | UC-17 | Tài khoản ACTIVE | Đánh dấu toàn bộ thông báo chưa đọc của mình |

Accept/reject yêu cầu và các API Transaction thuộc TV6. Không thêm API xóa thông báo
hay đổi hợp đồng hộp nhận của TV6 trong tài liệu này.

## 7. Nhóm Purchase & Notification (UC-15 .. UC-17 - TV5)

### 7.0. DTO dùng chung và phân trang

**PurchaseRequestDTO** được select tại purchase/service.ts:

| Trường | Kiểu JSON | Ý nghĩa |
|---|---|---|
| id, listingId, buyerId | string | ID yêu cầu, tin, người mua |
| offeredPrice | number | Giá đề nghị sau giải nghĩa 0; không phải giá niêm yết luôn luôn |
| message | string hoặc null | Lời nhắn đã trim, chuỗi trắng chuyển null |
| status | string | PENDING, ACCEPTED, REJECTED, CANCELLED |
| createdAt, updatedAt | string ISO | Thời điểm tạo và cập nhật |
| listing | object | id, title, price, condition, status, imagesJson, sellerId, seller |
| listing.imagesJson | string hoặc null | Chuỗi JSON ảnh theo schema; không phải array đã parse |
| listing.seller | object | id, fullName, shop |
| listing.seller.shop | object hoặc null | name, slug, isVerified; legacy giữ tương thích, không yêu cầu người bán nâng cấp |
| buyer | object | id, fullName, phone; phone có thể null |
| transaction | object hoặc null | id, status của giao dịch liên quan; POST mới trả null |

**NotificationItemDTO:** chỉ id/type/title/message/link/isRead/createdAt;
không trả userId trong item. Cả hai DTO không có passwordHash.

**Chuẩn hóa phân trang hiện tại:**

| Tham số | Mua - hộp gửi | Thông báo |
|---|---|---|
| page khi không truyền | 1 | 1 |
| limit khi không truyền | 20 | 10 |
| page/limit dương có phần lẻ | Floor, sau đó sửa kết quả 0 về page 1/limit 20 | Floor, sau đó sửa kết quả 0 về page 1/limit 10 |
| page lỗi, rỗng, không dương, không hữu hạn | Về 1 | Về 1 |
| limit lỗi, rỗng, không dương, không hữu hạn | Về 20 | Về 20 do helper chung; khác với bỏ hẳn tham số |
| limit vượt 100 | Cap 100 | Cap 100 |
| page hoặc skip không phải safe integer | 400 VALIDATION_ERROR | 400 VALIDATION_ERROR |
| Trang vượt tổng trang | 200/items rỗng | 200/items rỗng |

Đây là chuẩn hóa thực tế của getPagination và parser từng module, không phải mọi
tham số sai đều trả 400. Trang `/buyer/requests` có thể redirect về trang cuối hợp lệ;
API GET không thực hiện redirect đó.

### 7.1. `POST /api/purchase-requests` (UC-15)

**Quyền:** phiên ACTIVE của thành viên USER hoặc SELLER; ADMIN bị từ chối.

**Request Body (application/json):**

```json
{
  "listingId": "listing-demo-id",
  "offeredPrice": 0,
  "message": "Có thể xem thiết bị tối nay không?"
}
```

| Trường | Bắt buộc | Kiểm tra |
|---|---|---|
| listingId | Có | String trim không rỗng; tin tồn tại và ACTIVE, khác chủ |
| offeredPrice | Có | Number nguyên 0..2.147.483.647; không ép string, boolean hoặc null |
| message | Không | String tối đa 500 ký tự trước trim; null/bỏ qua hợp lệ; trim rỗng thành null |

**Response 201 Created**, ví dụ tin giá niêm yết 11.000.000 VND:

```json
{
  "data": {
    "id": "request-demo-id",
    "listingId": "listing-demo-id",
    "buyerId": "buyer-demo-id",
    "offeredPrice": 11000000,
    "message": "Có thể xem thiết bị tối nay không?",
    "status": "PENDING",
    "createdAt": "2026-12-13T10:00:00.000Z",
    "updatedAt": "2026-12-13T10:00:00.000Z",
    "listing": {
      "id": "listing-demo-id",
      "title": "iPad Air minh họa",
      "price": 11000000,
      "condition": "GOOD",
      "status": "ACTIVE",
      "imagesJson": "[]",
      "sellerId": "seller-demo-id",
      "seller": {
        "id": "seller-demo-id",
        "fullName": "Người bán minh họa",
        "shop": null
      }
    },
    "buyer": {
      "id": "buyer-demo-id",
      "fullName": "Người mua minh họa",
      "phone": null
    },
    "transaction": null
  }
}
```

**Quy tắc xử lý:**

1. Giá 0 là đồng ý niêm yết ở thời điểm service truy vấn tin. Giá dương giữ giá thương lượng.
   Dưới 10% chỉ có cảnh báo trên form, không có lỗi 400 vì tỷ lệ giá tại API.
2. Xếp hàng ghi trong tiến trình Node.js, transaction SQLite Serializable kiểm tra trùng và tạo bản ghi.
   Cùng buyer/listing có PENDING còn hạn thì 409; người mua khác vẫn được gửi.
3. Trước kiểm tra trùng, đối soát PENDING cùng cặp đủ bảy ngày sang CANCELLED và thông báo hai bên trong cùng transaction.
4. Gửi lại sau CANCELLED/REJECTED tạo ID mới, không đổi bản ghi cuối về PENDING.
5. Tạo PURCHASE_REQUEST_RECEIVED cho chủ tin, link `/transactions`, trừ khi cùng cặp đã có yêu cầu được tạo trong 60 giây.
   Gộp thông báo không chặn tạo yêu cầu hợp lệ và không được suy từ HTTP 201 rằng luôn có thêm một notification.
6. Yêu cầu mới và các thông báo trong callback cùng commit/rollback. Không khóa Listing, không tạo Transaction ở POST này.

| HTTP / code | Điều kiện và message hiện tại |
|---|---|
| 400 VALIDATION_ERROR | JSON không parse được: `Nội dung JSON không hợp lệ.`; các lỗi giá/message/listingId theo validation |
| 401 UNAUTHENTICATED | `Vui lòng đăng nhập.` |
| 403 FORBIDDEN | ADMIN/không ACTIVE ở service: `Chỉ thành viên đang hoạt động được gửi yêu cầu mua.`; tự mua: `Bạn không thể tự gửi yêu cầu mua thiết bị của chính mình.`; khóa hoặc sai nguồn theo AuthError |
| 404 NOT_FOUND | `Sản phẩm không tồn tại.` |
| 409 CONFLICT | Tin không ACTIVE: `Sản phẩm này hiện không ở trạng thái mở bán.`; trùng: `Bạn đã gửi yêu cầu mua đang chờ phản hồi cho sản phẩm này.`; lỗi DB xung đột được ánh xạ |
| 500 INTERNAL_ERROR | Lỗi không mong đợi: `Đã có lỗi xảy ra, vui lòng thử lại.` |

**Ví dụ lỗi gửi trùng:**

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "Bạn đã gửi yêu cầu mua đang chờ phản hồi cho sản phẩm này."
  }
}
```

### 7.2. `GET /api/purchase-requests` (UC-16)

**Quyền:** tài khoản ACTIVE; hộp gửi theo user.id, hộp nhận theo chủ tin là user.id.
Route GET chỉ requireUser, **không có nhánh cấm ADMIN riêng** như POST hoặc page người mua.

**Request:** không có body.

```http
GET /api/purchase-requests?box=sent&status=PENDING&page=1&limit=20
```

| Query | Mặc định | Điều kiện/hành vi |
|---|---|---|
| box | sent | Chỉ sent hoặc received; giá trị khác kể cả chuỗi rỗng trả 400 |
| status | Không lọc | PENDING/ACCEPTED/REJECTED/CANCELLED; chuỗi khác hoặc rỗng trả 400 |
| page, limit | 1, 20 | Theo mục 7.0 |
| mine, buyerId | Không sử dụng | Không cần truyền; không thay người mua của phiên |

**Response 200 OK - hộp gửi có một yêu cầu:**

```json
{
  "data": {
    "items": [
      {
        "id": "request-demo-id",
        "listingId": "listing-demo-id",
        "buyerId": "buyer-demo-id",
        "offeredPrice": 11000000,
        "message": "Có thể xem thiết bị tối nay không?",
        "status": "PENDING",
        "createdAt": "2026-12-13T10:00:00.000Z",
        "updatedAt": "2026-12-13T10:00:00.000Z",
        "listing": {
          "id": "listing-demo-id",
          "title": "iPad Air minh họa",
          "price": 11000000,
          "condition": "GOOD",
          "status": "ACTIVE",
          "imagesJson": "[]",
          "sellerId": "seller-demo-id",
          "seller": {
            "id": "seller-demo-id",
            "fullName": "Người bán minh họa",
            "shop": null
          }
        },
        "buyer": {
          "id": "buyer-demo-id",
          "fullName": "Người mua minh họa",
          "phone": null
        },
        "transaction": null
      }
    ],
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

Hộp gửi sắp xếp createdAt giảm dần, rồi id giảm dần; total cùng bộ lọc status.
Trang rỗng trả items=[], total vẫn là tổng theo bộ lọc, không phải số phần tử trên trang.

**Hợp đồng tương thích hộp nhận:**

```http
GET /api/purchase-requests?box=received
```

Ví dụ hộp nhận rỗng:

```json
{ "data": [] }
```

Khi có dữ liệu, data là mảng PurchaseRequestDTO, **không** là object items/page/limit/total.
Hộp nhận không phân trang, sắp xếp createdAt giảm dần; status/page/limit vẫn được parser
kiểm tra nhưng các giá trị hợp lệ không được áp dụng vào truy vấn listPurchaseRequests.
Giữ hành vi này để không làm hỏng consumer TV6, không tự mô tả mọi hộp đều phân trang.

**Tác dụng phụ lazy reconcile:** GET hộp gửi tự hủy PENDING của người mua đủ bảy ngày;
hộp nhận tự hủy PENDING quá hạn trên tin của người bán. Đối soát là transaction riêng
trước truy vấn, thông báo hai bên một lần, không đổi Listing/Transaction.
Do đó GET này không phải phép đọc hoàn toàn không ghi DB. Lỗi đối soát không trả danh sách thành công.

| HTTP / code | Điều kiện |
|---|---|
| 400 VALIDATION_ERROR | box/status sai hoặc page/skip tràn số an toàn |
| 401 UNAUTHENTICATED | Không có phiên hợp lệ |
| 403 FORBIDDEN | Tài khoản LOCKED |
| 409 CONFLICT | Xung đột DB tại transaction đối soát được runPurchaseWrite ánh xạ |
| 500 INTERNAL_ERROR | Lỗi DB/thông báo ngoài ánh xạ cụ thể |

Không có dữ liệu không phải lỗi 404. Page `/buyer/requests` gọi service trực tiếp,
không gọi GET này từ Server Component; alias `/my-requests` không còn tồn tại trong bản được đối chiếu.

### 7.3. `PATCH /api/purchase-requests/[id]/cancel` (UC-16)

**Quyền:** phiên ACTIVE, đúng buyerId của yêu cầu, trạng thái còn PENDING.

**Request:** path id bắt buộc; không cần body, buyerId, status hoặc giá.

```http
PATCH /api/purchase-requests/request-demo-id/cancel
```

**Response 200 OK**, cùng DTO như POST nhưng status/updatedAt đã đổi:

```json
{
  "data": {
    "id": "request-demo-id",
    "listingId": "listing-demo-id",
    "buyerId": "buyer-demo-id",
    "offeredPrice": 11000000,
    "message": "Có thể xem thiết bị tối nay không?",
    "status": "CANCELLED",
    "createdAt": "2026-12-13T10:00:00.000Z",
    "updatedAt": "2026-12-13T10:05:00.000Z",
    "listing": {
      "id": "listing-demo-id",
      "title": "iPad Air minh họa",
      "price": 11000000,
      "condition": "GOOD",
      "status": "ACTIVE",
      "imagesJson": "[]",
      "sellerId": "seller-demo-id",
      "seller": {
        "id": "seller-demo-id",
        "fullName": "Người bán minh họa",
        "shop": null
      }
    },
    "buyer": {
      "id": "buyer-demo-id",
      "fullName": "Người mua minh họa",
      "phone": null
    },
    "transaction": null
  }
}
```

Kiểm tra chuyển trạng thái bằng helper, rồi updateMany với id/buyerId/status=PENDING;
count khác 1 trả 409. Không ghi đè ACCEPTED/REJECTED/CANCELLED, không xóa yêu cầu,
không hủy Transaction và không đưa Listing về ACTIVE nếu đã có giao dịch của TV6.

Trong cùng transaction, phát PURCHASE_REQUEST_CANCELLED cho chủ tin với link `/transactions`
trừ khi có yêu cầu khác cùng buyer/listing đã CANCELLED với updatedAt trong 60 giây.
Lỗi thông báo rollback việc hủy. Gọi hủy lần hai **không idempotent theo HTTP thành công**: trả 409.

| HTTP / code | Điều kiện và message |
|---|---|
| 401 UNAUTHENTICATED | Không có phiên hợp lệ |
| 403 FORBIDDEN | Khóa/sai nguồn; sai chủ: `Bạn không có quyền hủy yêu cầu mua của người khác.` |
| 404 NOT_FOUND | `Không tìm thấy yêu cầu mua.` |
| 409 CONFLICT | Trạng thái cuối: `Chỉ có thể hủy yêu cầu đang ở trạng thái chờ phản hồi.`; count không bằng 1: `Yêu cầu mua đã được xử lý, không thể hủy.`; xung đột DB được ánh xạ |
| 500 INTERNAL_ERROR | Lỗi ghi DB/thông báo ngoài ánh xạ |

### 7.4. `GET /api/notifications` (UC-17)

**Quyền:** phiên ACTIVE, gồm cả ADMIN; chỉ thông báo của user.id hiện tại.

**Request:** không có body.

```http
GET /api/notifications?page=1&limit=10&unreadOnly=true&group=purchase
```

| Query | Mặc định | Điều kiện |
|---|---|---|
| page, limit | 1, 10 | Theo mục 7.0; lưu ý bỏ limit khác với truyền limit lỗi |
| unreadOnly | false | Chỉ chuỗi true/false, phân biệt hoa thường; chuỗi rỗng/sai trả 400 |
| group | Không lọc | purchase/exchange/chat/moderation; chuỗi rỗng/sai trả 400 |
| userId | Không sử dụng | Không thể lấy thông báo người khác bằng query |

**Response 200 OK**, ví dụ chỉ một thông báo chưa đọc khớp nhóm:

```json
{
  "data": {
    "items": [
      {
        "id": "notification-demo-id",
        "type": "PURCHASE_REQUEST_RECEIVED",
        "title": "Có yêu cầu mua mới",
        "message": "Người mua minh họa gửi yêu cầu mua iPad Air minh họa.",
        "link": "/transactions",
        "isRead": false,
        "createdAt": "2026-12-13T10:00:00.000Z"
      }
    ],
    "unreadCount": 3,
    "page": 1,
    "limit": 10,
    "total": 1
  }
}
```

Ví dụ trên có hai thông báo chưa đọc khác ngoài nhóm purchase, nên unreadCount=3 nhưng total=1.
Số badge không phải số items của trang. Sắp xếp createdAt giảm dần rồi id giảm dần.
GET không đánh dấu đọc, không tự xóa thông báo.

**Ánh xạ đầy đủ 18 loại vào nhóm:**

| group | NOTIFICATION_TYPE |
|---|---|
| purchase | PURCHASE_REQUEST_RECEIVED, PURCHASE_REQUEST_ACCEPTED, PURCHASE_REQUEST_REJECTED, PURCHASE_REQUEST_CANCELLED |
| purchase | TRANSACTION_CONFIRMED_BY_PARTNER, TRANSACTION_COMPLETED, TRANSACTION_CANCELLED, REVIEW_RECEIVED |
| exchange | EXCHANGE_OFFER_RECEIVED, EXCHANGE_OFFER_ACCEPTED, EXCHANGE_OFFER_REJECTED, EXCHANGE_OFFER_CANCELLED |
| chat | NEW_CHAT_MESSAGE |
| moderation | LISTING_APPROVED, LISTING_REJECTED, REPORT_RESOLVED, ACCOUNT_STATUS_CHANGED, SHOP_VERIFICATION_CHANGED |

Nhóm purchase bao gồm thông báo giao dịch chung theo type; không suy đoán mua/đổi
từ nội dung message để phân loại lại Transaction. Không truyền group vẫn trả tất cả
type của người dùng, kể cả dữ liệu legacy ngoài bảng phân loại nếu đã có trong DB.

**Điều hướng an toàn:**

- Không trả URL ngoài, protocol-relative, backslash/ký tự điều khiển hoặc mã hóa nguy hiểm;
  các link không thuộc nhóm trang cho phép về `/`.
- Với link `/listings/[id]` không còn tồn tại, trả `/listings`; kiểm tra ID gộp theo trang.
- Không sửa link gốc trong DB. Trang đích vẫn tự kiểm tra quyền; link thông báo không cấp quyền.
- Không cam kết đã kiểm tra tồn tại mọi loại tài nguyên hoặc mọi subroute bằng API này.

| HTTP / code | Điều kiện và message |
|---|---|
| 400 VALIDATION_ERROR | `Nhóm thông báo không hợp lệ.`, `Bộ lọc chưa đọc không hợp lệ.`, `Số trang không hợp lệ.` |
| 401 UNAUTHENTICATED | Không có phiên hợp lệ |
| 403 FORBIDDEN | Tài khoản LOCKED |
| 500 INTERNAL_ERROR | Lỗi truy vấn ngoài ánh xạ cụ thể của helper chung |

Không có thông báo trả 200/items=[], không phải 404. API không nhận thao tác delete hoặc mark-read qua GET.

### 7.5. `PATCH /api/notifications/[id]/read` (UC-17)

**Quyền:** phiên ACTIVE, thông báo thuộc user.id của phiên.

**Request:** id trên path, không cần body/userId.

```http
PATCH /api/notifications/notification-demo-id/read
```

**Response 200 OK:**

```json
{
  "data": {
    "id": "notification-demo-id",
    "isRead": true
  }
}
```

Transaction kiểm tra ID và chủ, updateMany với id/userId. Phép gán isRead=true
idempotent: gọi lại trả 200 cùng data, không thêm thông báo và không đọc tin người khác.
Response không có unreadCount; muốn số đếm thật sau cập nhật, gọi GET.

| HTTP / code | Điều kiện và message |
|---|---|
| 401 UNAUTHENTICATED | Không có phiên hợp lệ |
| 403 FORBIDDEN | Khóa/sai nguồn; sai chủ: `Bạn không có quyền đọc thông báo của người khác.` |
| 404 NOT_FOUND | `Không tìm thấy thông báo.`; gồm ID thiếu hoặc count cập nhật không bằng 1 |
| 500 INTERNAL_ERROR | Lỗi DB ngoài ánh xạ cụ thể |

Không trả 409 chỉ vì thông báo đã đọc. Không có body validation riêng hay API đảo isRead về false.

### 7.6. `PATCH /api/notifications/read-all` (UC-17)

**Quyền:** phiên ACTIVE; chỉ phạm vi user.id của phiên.

**Request:** không body, không id và không cần group/page/limit.

```http
PATCH /api/notifications/read-all
```

**Response 200 OK**, ví dụ vừa đổi ba thông báo:

```json
{
  "data": {
    "updatedCount": 3
  }
}
```

**Gọi lại khi không có thông báo mới:**

```json
{
  "data": {
    "updatedCount": 0
  }
}
```

updateMany chỉ lọc userId/isRead=false; cập nhật toàn bộ của mình, không giới hạn
trang/nhóm hiển thị. Không xóa dữ liệu. Một thông báo được tạo sau câu update có thể
vẫn chưa đọc; updatedCount không phải tổng số thông báo của người dùng.

| HTTP / code | Điều kiện |
|---|---|
| 401 UNAUTHENTICATED | Không có phiên hợp lệ |
| 403 FORBIDDEN | Tài khoản LOCKED hoặc sai nguồn |
| 500 INTERNAL_ERROR | Lỗi DB ngoài ánh xạ cụ thể |

Không có dữ liệu hoặc tất cả đã đọc vẫn 200/updatedCount=0, không phải 404/409.

### 7.7. Tích hợp và các giới hạn cần giữ khi tổng hợp

- Page `/buyer/requests` gọi service trực tiếp, dùng chung luật đối soát với API nhưng
  không phải consumer HTTP GET nội bộ. UI ADMIN vào page nhận thông báo riêng;
  không suy ra GET API cũng cấm ADMIN.
- NotificationBell của TV4 hiện gọi GET với limit=8, chưa có điều khiển group/unreadOnly.
  Chọn một tin cập nhật lạc quan rồi điều hướng dù PATCH lỗi; không coi hành vi UI đó
  là bằng chứng server đã ghi isRead. API đọc một/read-all trả data như trên.
- Lazy TTL bảy ngày thuộc các điểm đọc/gửi của TV5. Service accept trực tiếp của TV6
  cần kiểm tra deadline tương ứng trước accept; TV5 không tuyên bố đã sửa phần TV6.
- Hàng đợi TV5 bảo vệ trong một tiến trình local; không có partial UNIQUE trong schema.
  Nếu cần nhiều tiến trình/nguồn ghi khác, đề xuất TV2 thiết kế ràng buộc DB và kiểm thử đa tiến trình.
- Khi mất phản hồi POST/PATCH, DB có thể đã commit; client tải lại để xác nhận rồi mới lặp thao tác.
- Chính sách lưu trữ hiện tại giữ thông báo đã đọc; không có DELETE, dọn tự động hay nút xóa được mô tả như đã hoàn thành.

## 11. Danh mục mã lỗi nghiệp vụ

| error.code | HTTP | Endpoint liên quan | Mô tả ngắn |
|---|---|---|---|
| VALIDATION_ERROR | 400 | POST mua, GET mua, GET thông báo | Dữ liệu hoặc bộ lọc sai theo parser; helper chung còn có ánh xạ lỗi validation |
| UNAUTHENTICATED | 401 | Cả sáu endpoint | Không có phiên hợp lệ |
| FORBIDDEN | 403 | Cả sáu endpoint | Tài khoản khóa; API ghi có kiểm tra nguồn; POST mua chặn ADMIN/tự mua; PATCH theo ID kiểm tra chủ |
| NOT_FOUND | 404 | POST mua, PATCH hủy, PATCH đọc một | Thiếu tin/yêu cầu/thông báo; P2025 ở helper chung cũng ánh xạ 404 |
| CONFLICT | 409 | POST mua, PATCH hủy, GET mua khi đối soát | Trùng PENDING, trạng thái cuối, tin không ACTIVE, P2034/P1008 qua runPurchaseWrite; P2002/P2003 qua helper chung |
| INTERNAL_ERROR | 500 | Cả sáu endpoint | Lỗi chưa được ánh xạ; message chung, không lộ stack/DB ra client |

Lỗi ở lớp dùng chung có thể được handleApiError ánh xạ theo P2002/P2003/P2025;
bảng từng endpoint phía trên mô tả các lỗi nghiệp vụ chính, không cố định mọi lỗi DB thành 500.

**Nguồn kiểm chứng:**

- [UC-15 - Gửi yêu cầu mua](../01-phantich/use-cases/UC-15-gui-yeu-cau-mua/dac-ta.md)
- [UC-16 - Xem và hủy yêu cầu mua](../01-phantich/use-cases/UC-16-xem-va-huy-yeu-cau-mua/dac-ta.md)
- [UC-17 - Quản lý thông báo](../01-phantich/use-cases/UC-17-quan-ly-thong-bao/dac-ta.md)
- [Purchase route](../../src/app/api/purchase-requests/route.ts), [cancel route](../../src/app/api/purchase-requests/[id]/cancel/route.ts)
- [Notification GET](../../src/app/api/notifications/route.ts), [read route](../../src/app/api/notifications/[id]/read/route.ts), [read-all route](../../src/app/api/notifications/read-all/route.ts)
- [Purchase service](../../src/features/purchase/service.ts), [validation](../../src/features/purchase/validation.ts), [write coordinator](../../src/features/purchase/write.ts)
- [Notification service](../../src/features/notification/service.ts), [API helper](../../src/lib/api-response.ts)
- [Purchase tests](../../tests/purchase.test.ts), [notification tests](../../tests/notification.test.ts)
