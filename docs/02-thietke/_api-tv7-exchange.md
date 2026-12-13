# 04. Hợp đồng API - Phần đóng góp TV7: Đề nghị Trao đổi

> Theo Template 6. Phần API TV7 đã được tổng hợp vào [Mục 9 của hợp đồng API chung](./04-hop-dong-api.md). File này giữ đặc tả chi tiết trong vùng TV7; kết quả kiểm chứng được ghi tại [verification.md](../specs/007-exchange/verification.md).

## 1. Quy ước chung (API Conventions)

- Base URL local: `http://localhost:3000`; JSON `Content-Type: application/json; charset=utf-8`, cookie JWT httpOnly `electroswap_session`, SameSite=Lax. Request ghi gọi `assertSameOrigin` trước `requireUser`; khi thiếu Origin, helper chung có xử lý Sec-Fetch-Site, không tự quy định bắt buộc có header Origin.
- Mọi API trao đổi yêu cầu tài khoản ACTIVE, USER/SELLER. ADMIN bị chặn 403 ở cả đọc và ghi qua `assertExchangeMember`; tài khoản khóa do `requireUser` chặn.
- Response có `Cache-Control: no-store`. Không trả `passwordHash`; DTO dùng select cụ thể. ID là chuỗi CUID nội bộ dùng cho URL/liên kết, không đưa vào lời thông báo cho người dùng.
- Thành công: `{ "data": ... }`. Thất bại: `{ "error": { "code": "CONFLICT", "message": "Thông điệp tiếng Việt" } }`.
- `POST` là hợp đồng chính cho accept/reject/cancel; `PATCH` là alias tương thích có cùng auth, CSRF, hành vi và response. Không có DELETE hoặc GET theo ID trong phân hệ này.
- Không có thanh toán online. `cashTopUp` chỉ ghi nhận số VND B bù A, không phải số tiền server tự chuyển.

- Khi tạo hoặc chấp nhận: X/Y khác nhau và ACTIVE; X thuộc A, bật allowExchange=true; Y thuộc B, không bắt buộc bật allowExchange. Reject/cancel chỉ yêu cầu đúng receiver/proposer và đề nghị PENDING chưa hết hạn, không yêu cầu tin còn ACTIVE.
- `cashTopUp` là số nguyên VND từ `0` đến `2.147.483.647`, luôn do **B trả A**. Không cho nhập số âm để đảo chiều. Nếu B muốn nhận tiền bù: hủy đề nghị cũ nếu còn `PENDING`, bật Nhận trao đổi cho Y, nhờ A gửi đề nghị ngược lại và nhập khoản A bù. Giá niêm yết không tự quyết định tiền bù; ứng dụng không thu hoặc thanh toán tiền.
- Mỗi cặp X/Y có tối đa một đề nghị `PENDING`, kiểm tra **cả hai chiều**. Mỗi `offeredListingId` có tối đa **5** đề nghị `PENDING`; đếm và tạo trong cùng DB transaction.
- Đề nghị có thời hạn **7 × 24 giờ từ `createdAt`**. Đủ hạn (`now >= createdAt + 7 ngày`) chuyển `PENDING -> CANCELLED`, thông báo hai bên. Chỉ đối soát đề nghị có người truy cập là proposer hoặc receiver, trước đọc danh sách/tạo/chấp nhận/từ chối/hủy. Đây là **đối soát khi truy cập**, không phải cron hay timer nền; khi không có truy cập, DB có thể tạm còn `PENDING` quá hạn nhưng không được chấp nhận thành giao dịch.
- Không thêm `EXPIRED`, không sửa Prisma schema hay helper chung của TV2. Thông báo hết hạn dùng `EXCHANGE_OFFER_CANCELLED`, phân biệt bằng tiêu đề/nội dung. Hai lần đọc lại không phát thông báo lặp.
- Mỗi thao tác ghi nghiệp vụ và thông báo của thao tác đó cùng transaction. Riêng đối soát hết hạn có transaction độc lập chạy trước: kết quả tự hủy đã commit vẫn giữ nếu thao tác tiếp theo trả `409`. Lỗi helper thông báo trong transaction nào rollback transaction đó.
- UI giới hạn chờ request ghi 15 giây, giữ form/đề nghị đang xác nhận và nhả nút khi request lỗi. Timeout ở client không chứng minh server chưa commit; phải kiểm tra danh sách trước khi gửi lại.

## 2. Bảng tổng hợp Endpoint

| Nhóm / Module | Method & Path | Mã UC | Quyền truy cập | Mô tả ngắn |
| --- | --- | --- | --- | --- |
| exchange (TV7) | `GET /api/exchange-offers` | UC-21, UC-22 | Thành viên ACTIVE | Danh sách theo actor, đối soát hạn; có thể lấy máy đem đổi |
| exchange (TV7) | `POST /api/exchange-offers` | UC-21 | Thành viên gửi | Tạo đề nghị PENDING |
| exchange (TV7) | `POST /api/exchange-offers/[id]/accept` | UC-22 | Receiver đồng thời là chủ X | Khóa hai máy, từ chối chéo và tạo giao dịch |
| exchange (TV7) | `POST /api/exchange-offers/[id]/reject` | UC-22 | Receiver | Từ chối đề nghị PENDING |
| exchange (TV7) | `POST /api/exchange-offers/[id]/cancel` | UC-21 | Proposer | Hủy đề nghị PENDING |

## 9. Nhóm Exchange (`UC-21`, `UC-22` - TV7)

### 9.1. `GET /api/exchange-offers`

**Quyền:** USER/SELLER ACTIVE; chỉ đọc đề nghị mà actor là proposer/receiver. Đối soát hạn theo actor trước khi trả danh sách; vì vậy GET có thể ghi kết quả tự hủy đề nghị quá hạn và thông báo trong transaction riêng. Không cache và không gọi URL này để ghi tùy ý theo ID người khác.

| Query | Miền giá trị và mặc định | Hành vi |
| --- | --- | --- |
| `box` | `sent` mặc định; `received`, `all` | Giá trị khác 400; lọc bằng user.id từ phiên |
| `page` | Mặc định 1 | Theo getPagination: số hữu hạn >0 lấy floor, còn lại 1 |
| `limit` | Mặc định 20, tối đa 100 | Số hữu hạn >0 lấy floor rồi min(100); giữ nguyên hành vi helper, không hứa chặn mọi số thập phân bằng 400 |
| `includeOwn` | Chỉ chuỗi `true` bật | Thêm ownListings ACTIVE của actor, không lọc allowExchange; thêm offers alias của items cho client cũ |

**Request:** `GET /api/exchange-offers?box=all&page=1&limit=20&includeOwn=true`

**Response `200 OK`:**
```json
{
  "data": {
    "items": [], "page": 1, "limit": 20, "total": 0,
    "offers": [],
    "ownListings": [{ "id": "c-demo-y", "title": "Laptop đem đổi", "price": 10000000, "condition": "GOOD" }]
  }
}
```

Không includeOwn thì không có offers/ownListings. Sắp xếp `createdAt desc, id desc`. ownListings chỉ gồm id,title,price,condition, không có dữ liệu người khác. Lỗi: 400 box sai, 401/403, 409 nếu đối soát tranh chấp, 500 nếu lỗi bất ngờ; không có 404 vì danh sách rỗng trả 200.

### 9.2. `POST /api/exchange-offers` (`UC-21`)

**Quyền:** Thành viên gửi B. Không tin `proposerId`, `receiverId`, `status` hay `createdAt` trong body; service tự gán proposer từ phiên, receiver từ sellerId của X, trạng thái PENDING và thời gian DB.

**Request Body:**
```json
{ "targetListingId": "c-demo-x", "offeredListingId": "c-demo-y", "cashTopUp": 100000, "message": "Đổi kèm phụ kiện gốc" }
```

Hai ID là string trim không rỗng; X khác Y. cashTopUp bỏ trống =0, phải là JSON number integer trong [0,2147483647]; null/chuỗi số/số âm/số lẻ/overflow bị chặn. message string hoặc null, trim <=500; bỏ trống/trắng =null. Không nhận body null/array/JSON hỏng.

**Response `201 Created`:**
```json
{
  "data": {
    "id": "c-demo-offer", "targetListingId": "c-demo-x", "offeredListingId": "c-demo-y",
    "proposerId": "c-demo-b", "receiverId": "c-demo-a", "cashTopUp": 100000,
    "message": "Đổi kèm phụ kiện gốc", "status": "PENDING",
    "createdAt": "2026-12-13T00:00:00.000Z", "updatedAt": "2026-12-13T00:00:00.000Z",
    "targetListing": { "id": "c-demo-x", "title": "Điện thoại X", "price": 11000000, "status": "ACTIVE", "allowExchange": true, "imagesJson": "[]", "sellerId": "c-demo-a" },
    "offeredListing": { "id": "c-demo-y", "title": "Laptop Y", "price": 10000000, "status": "ACTIVE", "allowExchange": false, "imagesJson": "[]", "sellerId": "c-demo-b" },
    "proposer": { "id": "c-demo-b", "fullName": "Thành viên B", "shop": null },
    "receiver": { "id": "c-demo-a", "fullName": "Thành viên A", "shop": null },
    "transaction": null
  }
}
```

Các ID c-demo-* chỉ minh họa cấu trúc; khi gọi thật dùng ID từ GET. `imagesJson` là chuỗi JSON theo schema, không tự chuyển thành array. `shop`, nếu có, chỉ chứa name/slug. Hai tin không bị khóa; tạo đúng một Notification RECEIVED cho A, link /exchanges. Thao tác tạo và thông báo cùng transaction.

**Lỗi:** 400 parser/biên; 401/403 quyền/CSRF; 404 thiếu X/Y; 409 trạng thái/allowExchange/cặp trùng hai chiều/đủ 5 trên Y/tranh chấp; 500 helper lỗi rollback tạo.

### 9.3. `POST /api/exchange-offers/[id]/accept` (`UC-22`)

**Quyền:** A là receiver và vẫn là chủ X; proposer vẫn sở hữu Y. **Request:** path id, cookie phiên, cùng nguồn; body không bắt buộc (handler không parse body). `PATCH` alias tương đương.

**Response `200 OK`:**
```json
{
  "data": {
    "id": "c-demo-transaction", "status": "IN_PROGRESS", "type": "EXCHANGE",
    "listingId": "c-demo-x", "secondaryListingId": "c-demo-y", "exchangeOfferId": "c-demo-offer",
    "buyerId": "c-demo-b", "sellerId": "c-demo-a"
  }
}
```

Trong cùng transaction: X/Y ACTIVE -> IN_TRANSACTION với count=1 mỗi tin; offer PENDING -> ACCEPTED có điều kiện; tất cả offer cạnh tranh PENDING ở bốn vị trí X/Y và purchase request PENDING trên X/Y -> REJECTED, kiểm tra số dòng; tạo Transaction; ghi thông báo. Không sửa đơn không liên quan hay trạng thái cuối. Mỗi exchangeOfferId có tối đa một Transaction do unique nguồn và kiểm tra trạng thái.

`buyerId=proposerId`, `sellerId=receiverId`: dùng cho xác nhận hai chiều/review của TV6/TV4; không tự sang COMPLETED. SQLite không có SELECT FOR UPDATE; cơ chế là transaction cộng cập nhật có điều kiện và kiểm tra count, không mô tả hai câu UPDATE chạy song song.

**Lỗi:** 401/404; 403 khi sai receiver, A không còn là chủ X, ADMIN/tài khoản khóa hoặc lỗi nguồn; 409 khi offer đã xử lý/hết hạn, Y đổi chủ, X không nhận đổi, tin không ACTIVE, count sai, unique hoặc tranh chấp Prisma P2034/P1008/P2028; 500 helper lỗi. Rollback cả hai tin, offer, hai nhóm cạnh tranh, Transaction và Notification. Đối soát quá hạn chạy trước đã commit vẫn giữ CANCELLED khi accept trả 409.

### 9.4. `POST /api/exchange-offers/[id]/reject` (`UC-22`)

**Quyền:** Receiver A. **Request:** path id, phiên thành viên, cùng nguồn; không yêu cầu body. `PATCH` alias tương đương.

**Response `200 OK`:** ExchangeOfferDTO như 9.2, đổi `status="REJECTED"`, `updatedAt` là thời điểm cập nhật; X/Y giữ nguyên trạng thái hiện có, transaction vẫn null. Ghi một Notification REJECTED cho B, message chứa tên X/Y, link /exchanges trong cùng tx.

**Lỗi:** 401 thiếu phiên; 403 sai receiver/ADMIN/khóa/CSRF; 404 thiếu offer; 409 không PENDING, hết hạn hoặc tranh chấp; 500 thông báo lỗi rollback REJECTED. Không cho proposer gọi reject thay cancel.

### 9.5. `POST /api/exchange-offers/[id]/cancel` (`UC-21`)

**Quyền:** Proposer B. **Request:** path id, phiên thành viên, cùng nguồn; không yêu cầu body. `PATCH` alias tương đương.

**Response `200 OK`:** ExchangeOfferDTO như 9.2, đổi `status="CANCELLED"`, `updatedAt` mới; X/Y không đổi, không tạo Transaction. Ghi một Notification CANCELLED cho A, message chứa tên X/Y, link /exchanges.

**Lỗi:** 401/403/404; 409 không PENDING/hết hạn/tranh chấp; 500 thông báo lỗi rollback hủy. Đề nghị đã ACCEPTED phải xử lý Transaction tại phân hệ TV6, không gọi cancel đề nghị để mở khóa.

### 9.6. Thông báo và tích hợp

| Sự kiện | Người nhận | Type | Link | Nội dung chính |
| --- | --- | --- | --- | --- |
| Tạo đề nghị | A | EXCHANGE_OFFER_RECEIVED | /exchanges | Tên máy mục tiêu X |
| Chấp nhận | B | EXCHANGE_OFFER_ACCEPTED | /transactions | Tên máy mục tiêu X |
| Từ chối | B | EXCHANGE_OFFER_REJECTED | /exchanges | Tên máy Y và X |
| Hủy thủ công | A | EXCHANGE_OFFER_CANCELLED | /exchanges | Tên máy Y và X |
| Hết hạn | A và B | EXCHANGE_OFFER_CANCELLED | /exchanges | Tên Y/X và lý do sau 7 ngày |
| Auto-reject exchange cạnh tranh | Proposer mỗi đơn | EXCHANGE_OFFER_REJECTED | /exchanges | Tên target/offered của chính đơn bị từ chối |
| Auto-reject purchase cạnh tranh | Buyer mỗi đơn | PURCHASE_REQUEST_REJECTED | /buyer/requests | Tên listing của chính yêu cầu mua bị từ chối |

Mọi thông báo mới isRead=false; một thông báo cho mỗi đơn bị tác động, không gộp theo user vì một user có thể có nhiều đơn. Không nhúng CUID vào message. API đọc/đánh dấu thông báo và Navbar thuộc TV5/TV4, TV7 chỉ gọi helper dùng chung với tx.

## 11. Danh mục mã lỗi nghiệp vụ

| Mã lỗi | HTTP | Endpoint | Mô tả |
| --- | --- | --- | --- |
| VALIDATION_ERROR | 400 | GET/POST tạo | JSON/box/ID rỗng/tiền bù/message sai |
| UNAUTHENTICATED | 401 | Tất cả | Thiếu cookie, JWT sai/hết hạn |
| FORBIDDEN | 403 | Tất cả | ADMIN/tài khoản khóa; ghi khác nguồn; sai chủ máy hoặc sai actor hành động |
| NOT_FOUND | 404 | POST tạo/accept/reject/cancel | Không tồn tại tin hoặc offer |
| CONFLICT | 409 | Tất cả khi có đối soát/ghi | Trùng hai chiều, đủ 5, trạng thái/allowExchange/hạn, tranh chấp nguyên tử |
| INTERNAL_ERROR | 500 | Tất cả | Lỗi bất ngờ hoặc helper Notification; transaction tương ứng rollback |

Nguồn đối chiếu: `src/app/api/exchange-offers/route.ts`, `[id]/{accept,reject,cancel}/route.ts`, `src/features/exchange/service.ts`, `validation.ts`, `src/lib/auth.ts`, `api-response.ts`, `listing-state.ts`, `notifications.ts` và `prisma/schema.prisma`. Không sửa các file dùng chung khi biên soạn phần đóng góp này.
