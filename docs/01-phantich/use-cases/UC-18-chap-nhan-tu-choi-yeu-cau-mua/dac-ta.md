# Use Case: Chấp nhận hoặc từ chối yêu cầu mua

> Chủ sở hữu nghiệp vụ: **TV6**. Đặc tả theo Template 2. Lớp `RouteHandler` và `TransactionService` trong sơ đồ là thành phần biên/điều khiển tương ứng với route và module service hiện có, không hàm ý mã nguồn được cài đặt bằng OOP.

## 1. Thông tin chung

- **Mã Use Case:** UC-18.
- **Mức quan trọng:** Cao.
- **Tác nhân:** Tác nhân chính là Người bán (thành viên sở hữu tin); tác nhân phụ là Người mua gửi yêu cầu và những thành viên có đề nghị cạnh tranh nhận thông báo kết quả.
- **Sự kiện kích hoạt:** Người bán mở yêu cầu mua nhận được tại `/transactions` và chọn chấp nhận hoặc từ chối.

## 2. Mô tả ngắn gọn

Người bán quyết định một yêu cầu mua `PENDING` trên tin `ACTIVE`. Khi chấp nhận, hệ thống khóa tin, tạo giao dịch `PURCHASE` và từ chối các yêu cầu mua cùng tin cùng các đề nghị trao đổi `PENDING` có tin đó ở vai trò mục tiêu hoặc tin đem đổi. Khi từ chối, chỉ yêu cầu được chọn chuyển sang `REJECTED`.

## 3. Tiền điều kiện

- Người bán có phiên đăng nhập hợp lệ, tài khoản đang hoạt động và là chủ tin của yêu cầu. ADMIN không thực hiện nghiệp vụ mua bán.
- Yêu cầu tồn tại và còn `PENDING`.
- Để **chấp nhận**, tin liên quan phải còn `ACTIVE`; để **từ chối**, service yêu cầu yêu cầu còn `PENDING` và đúng chủ tin, không yêu cầu tin còn `ACTIVE`.
- Request ghi phải cùng nguồn gốc. Backend lấy danh tính người bán từ phiên, không nhận `sellerId` từ body.

## 4. Luồng sự kiện cơ sở (Người bán xử lý yêu cầu mua)

| STT | Thực hiện bởi | Hành động |
| --- | --- | --- |
| 1 | Người bán | Mở danh sách yêu cầu mua nhận được và chọn một yêu cầu `PENDING`. |
| 2 | Hệ thống Elade | Hiển thị tin, người mua, giá đề nghị và lựa chọn chấp nhận hoặc từ chối. |
| 3 | Người bán | Chọn một hành động và xác nhận. |
| 4 | Hệ thống Elade | Thực hiện S-1: kiểm tra phiên, quyền sở hữu, trạng thái yêu cầu và, nếu chấp nhận, trạng thái `ACTIVE` của tin. |
| 5 | Hệ thống Elade | Thực hiện S-2: trong một transaction, cập nhật yêu cầu được chọn; với nhánh chấp nhận thì khóa tin, từ chối các yêu cầu/đề nghị cạnh tranh và tạo `Transaction`. |
| 6 | Hệ thống Elade | Ghi notification phù hợp trong transaction, trả kết quả và cập nhật giao diện của Người bán. |

## 5. Các luồng con

- **S-1: Kiểm tra quyền và trạng thái**
  1. Tìm yêu cầu theo `id`; không tồn tại thì trả `404 NOT_FOUND`.
  2. Chấp nhận yêu cầu chỉ khi người gọi là chủ tin, request đang `PENDING`, listing đang `ACTIVE` và request chưa có transaction.
  3. Từ chối yêu cầu chỉ khi người gọi là chủ tin và request đang `PENDING`.
- **S-2: Chấp nhận yêu cầu**
  1. Trong `prisma.$transaction`, chuyển listing `ACTIVE -> IN_TRANSACTION` và request được chọn `PENDING -> ACCEPTED`.
  2. Chuyển các PurchaseRequest `PENDING` khác trên cùng listing sang `REJECTED`.
  3. Tìm ExchangeOffer `PENDING` mà `targetListingId` **hoặc** `offeredListingId` bằng listing được chấp nhận; chuyển các offer đó sang `REJECTED` và thông báo từng proposer.
  4. Tạo một Transaction loại `PURCHASE`, trạng thái `IN_PROGRESS`, buyer là người gửi yêu cầu và seller là chủ tin.
  5. Ghi notification chấp nhận cho buyer và notification từ chối cho từng yêu cầu/đề nghị cạnh tranh trong cùng transaction.
- **S-3: Từ chối yêu cầu**
  1. Chuyển request được chọn `PENDING -> REJECTED`.
  2. Gửi `PURCHASE_REQUEST_REJECTED` cho buyer; không khóa listing, không tạo Transaction và không tự từ chối các request/offer khác.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
| --- | --- | --- | --- | --- |
| 3a | Bước 3 | Người bán đóng hộp xác nhận | Không gửi request ghi; dữ liệu giữ nguyên | Kết thúc UC |
| 4a | Bước 4 / S-1 | Chưa đăng nhập, tài khoản không hợp lệ hoặc sai nguồn | Trả `401 UNAUTHENTICATED` hoặc `403 FORBIDDEN`; không ghi dữ liệu | Kết thúc UC |
| 4b | Bước 4 / S-1 | Người gọi không phải chủ tin | Trả `403 FORBIDDEN` | Kết thúc UC |
| 4c | Bước 4 / S-1 | Không tìm thấy yêu cầu | Trả `404 NOT_FOUND` | Kết thúc UC |
| 4d | Bước 4 / S-1 | Request không còn `PENDING`, listing không còn `ACTIVE` khi chấp nhận, hoặc đã có transaction | Trả `409 CONFLICT`; không tạo transaction thứ hai | Tải lại danh sách |
| 5a | Bước 5 / S-2 | Listing hoặc đề nghị cạnh tranh vừa đổi trạng thái | Transaction nghiệp vụ rollback, trả `409 CONFLICT` | Tải lại danh sách |
| 5b | Bước 5 | Notification helper lỗi | Rollback các thay đổi nằm trong transaction; trả lỗi máy chủ | Kiểm tra trạng thái trước khi thử lại |
| 5c | Bước 5 | Hai thao tác chấp nhận cùng listing chạy gần đồng thời | Chỉ một thao tác khóa listing thành công; thao tác còn lại nhận `409 CONFLICT` | Tải lại danh sách |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| 1 | `id` path | ID của PurchaseRequest | Có | Request tồn tại và còn `PENDING` | `cuid-purchase-request` |
| 2 | `sellerId` | Danh tính người bán | Không gửi trong body | Backend lấy từ phiên đăng nhập | `user.id` |
| 3 | `action` | Chấp nhận hoặc từ chối | Có, thể hiện qua endpoint | `POST .../accept` hoặc `POST .../reject`; không cần JSON body | `accept` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
| --- | --- | --- | --- | --- |
| 1 | Transaction DTO | Kết quả chấp nhận | `{ data: Transaction }`, HTTP `201`; status `IN_PROGRESS`, type `PURCHASE` | `{ "status": "IN_PROGRESS", "type": "PURCHASE" }` |
| 2 | PurchaseRequest | Kết quả từ chối | `{ data: { id, status } }`, HTTP `200`; status `REJECTED` | `{ "id": "cuid-purchase-request", "status": "REJECTED" }` |
| 3 | Notification | Kết quả xử lý | Notification cho buyer/request hoặc proposer/offer cạnh tranh; link tới trang tương ứng | `PURCHASE_REQUEST_ACCEPTED` |
| 4 | API error | Kết quả thất bại | `{ error: { code, message } }` | `409 CONFLICT` |

## 9. Hậu điều kiện

- Chấp nhận thành công: request được chọn `ACCEPTED`; listing `IN_TRANSACTION`; có đúng một Transaction gắn với PurchaseRequest; các yêu cầu mua cùng tin và đề nghị trao đổi `PENDING` liên quan bị từ chối cùng notification tương ứng.
- Từ chối thành công: request được chọn `REJECTED`; listing không đổi; không tạo Transaction; buyer nhận notification.
- Thất bại trong transaction: không để lại cập nhật listing/request/offer/transaction/notification một phần.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
| --- | --- | --- | --- | --- |
| **US-18.1** | Người bán | Là người bán, tôi muốn chấp nhận một yêu cầu mua hợp lệ để bắt đầu giao dịch và khóa thiết bị. | **Cao** - Bảo đảm mỗi tin chỉ thuộc tối đa một giao dịch đang xử lý. | Chấp nhận chỉ áp dụng với request `PENDING` và listing `ACTIVE`. |
| **US-18.2** | Người bán | Là người bán, tôi muốn từ chối yêu cầu mua không phù hợp để thông báo kết quả rõ ràng cho người mua. | **Cao** - Kết thúc yêu cầu mà không khóa tin. | Từ chối không tự xử lý các yêu cầu khác trên listing. |

### 10.2. Acceptance Criteria

#### User Story ID: `US-18.1`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-18.1.1** | Happy Path | Chủ tin có request `PENDING`, listing `ACTIVE` | Gọi accept | HTTP `201`; request thành `ACCEPTED`, listing thành `IN_TRANSACTION`, tạo một Transaction `PURCHASE/IN_PROGRESS` và báo buyer. |
| **AC-18.1.2** | Alternative | Có PurchaseRequest khác và ExchangeOffer `PENDING` liên quan listing ở vai trò target hoặc offered | Chấp nhận request được chọn | Các bản ghi cạnh tranh thành `REJECTED`, proposer/buyer tương ứng nhận notification; offer không liên quan giữ nguyên. |
| **AC-18.1.3** | Exception | Thiếu phiên, sai chủ tin, ID không tồn tại hoặc trạng thái không hợp lệ | Gọi accept | Trả lần lượt `401`, `403`, `404` hoặc `409`; không tạo transaction hay ghi một phần. |
| **AC-18.1.4** | Conflict | Hai seller action cạnh tranh cùng listing hoặc update offer cạnh tranh không còn khớp | Gọi accept đồng thời | Tối đa một lần khóa listing và tạo transaction; thao tác xung đột trả `409 CONFLICT`, transaction rollback. |

#### User Story ID: `US-18.2`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-18.2.1** | Happy Path | Chủ tin có request `PENDING` | Gọi reject | HTTP `200`; chỉ request đó thành `REJECTED`, buyer nhận notification; listing không đổi. |
| **AC-18.2.2** | Exception | Request không tồn tại, không thuộc listing của actor hoặc không còn `PENDING` | Gọi reject | Trả `404`, `403` hoặc `409` tương ứng; không phát notification mới. |

## 11. Các sơ đồ phân tích của Use Case

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

#### Hình 18.1 — Activity Diagram xử lý yêu cầu mua [TV6]

```mermaid
flowchart TD
    subgraph SELLER["Người bán"]
        START(("Bắt đầu")) --> A1["Mở yêu cầu mua nhận được"]
        A2["Chọn chấp nhận hoặc từ chối"]
        A3["Xem kết quả xử lý"]
    end
    subgraph BUYER["Người mua"]
        B1["Nhận notification kết quả"]
    end
    subgraph SYSTEM["Hệ thống Elade"]
        A1 --> S1["Tải yêu cầu và listing"]
        S1 --> S2{"Yêu cầu tồn tại và còn PENDING?"}
        S2 -- "[Không]" --> E1["Trả 404 hoặc 409"]
        S2 -- "[Có]" --> A2
        A2 --> D1{"Người bán chọn gì?"}
        D1 -- "[Chấp nhận]" --> S3{"Đúng chủ tin và listing ACTIVE?"}
        D1 -- "[Từ chối]" --> S4{"Đúng chủ tin?"}
        S3 -- "[Không]" --> E2["Trả 403 hoặc 409"]
        S3 -- "[Có]" --> S5["Khóa listing và chấp nhận request"]
        S5 --> S6["Từ chối request và ExchangeOffer cạnh tranh"]
        S6 --> S7["Tạo Transaction PURCHASE và notification trong transaction"]
        S4 -- "[Không]" --> E2
        S4 -- "[Có]" --> S8["Từ chối request được chọn và báo buyer"]
        S7 --> M{"Transaction nghiệp vụ ghi thành công?"}
        S8 --> M
        M -- "[Không]" --> E3["Rollback và trả 409 hoặc 500"]
        M -- "[Có]" --> O["Trả kết quả thành công"]
        E1 --> A3
        E2 --> A3
        E3 --> A3
        O --> B1
        B1 --> A3
        A3 --> END(("Kết thúc"))
    end
```

Biểu đồ có một nút bắt đầu và mô tả hai nhánh accept/reject, gồm cả việc auto-reject đề nghị trao đổi ở cả hai vai trò listing.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

#### Hình 18.2 — Class Diagram các lớp tham gia xử lý yêu cầu mua [TV6]

```mermaid
classDiagram
    class PurchaseRequest {
        +String id
        +String listingId
        +String buyerId
        +String status
    }
    class ExchangeOffer {
        +String id
        +String targetListingId
        +String offeredListingId
        +String proposerId
        +String status
    }
    class Listing {
        +String id
        +String sellerId
        +String status
    }
    class Transaction {
        +String id
        +String type
        +String status
        +String purchaseRequestId
    }
    class User {
        +String id
        +String role
    }
    class Notification {
        +String id
        +String userId
        +String type
    }
    class PurchaseRequestRouteHandler {
        +POST(request) NextResponse
    }
    class TransactionService {
        +acceptPurchaseRequest(sellerUserId, requestId) TransactionDTO
        +rejectPurchaseRequest(sellerUserId, requestId) PurchaseRequestResult
    }
    PurchaseRequestRouteHandler ..> TransactionService : "ủy thác nghiệp vụ"
    TransactionService ..> PurchaseRequest : "đọc và chuyển trạng thái"
    TransactionService ..> ExchangeOffer : "từ chối offer cạnh tranh"
    TransactionService ..> Listing : "khóa tin"
    TransactionService ..> Transaction : "tạo giao dịch"
    TransactionService ..> Notification : "ghi thông báo"
    User "1" --> "0..*" PurchaseRequest : "gửi"
    Listing "1" --> "0..*" PurchaseRequest : "nhận"
    Listing "1" --> "0..*" ExchangeOffer : "là target hoặc offered"
    PurchaseRequest "0..1" --> "0..1" Transaction : "nguồn tạo"
```

Các thực thể khớp với Prisma; route handler và service là boundary/control logic của module, không phải class runtime trong TypeScript.

### 11.3. Sơ đồ Tuần tự (Sequence Diagram)

#### Hình 18.3 — Sequence Diagram chấp nhận hoặc từ chối yêu cầu mua [TV6]

```mermaid
sequenceDiagram
    autonumber
    actor Seller as "Người bán"
    actor Buyer as "Người mua"
    participant UI as "UI: /transactions"
    participant API as "API: purchase-requests/[id]/accept hoặc reject"
    participant SVC as "Service: transaction/service.ts"
    participant DB as "Prisma / SQLite"

    Seller->>+UI: Chọn accept hoặc reject
    UI->>+API: POST requestId kèm Cookie JWT
    API->>API: assertSameOrigin() và requireUser()
    API->>+SVC: acceptPurchaseRequest() hoặc rejectPurchaseRequest()
    SVC->>+DB: BEGIN; đọc request, listing và chủ sở hữu
    alt [Seller chấp nhận và dữ liệu hợp lệ]
        SVC->>DB: Listing ACTIVE thành IN_TRANSACTION; request thành ACCEPTED
        SVC->>DB: Từ chối PurchaseRequest và ExchangeOffer PENDING cạnh tranh
        SVC->>DB: Tạo Transaction PURCHASE và notification
        DB-->>SVC: COMMIT; trả Transaction DTO
        SVC-->>API: Transaction DTO
        API-->>UI: 201 { data: transaction }
        UI-->>Seller: Cập nhật danh sách giao dịch
        SVC-->>Buyer: Notification chấp nhận hoặc từ chối cạnh tranh
    else [Seller từ chối request PENDING]
        SVC->>DB: Request thành REJECTED; tạo notification cho buyer
        DB-->>SVC: COMMIT; trả { id, status }
        SVC-->>API: PurchaseRequest result
        API-->>UI: 200 { data: result }
        UI-->>Seller: Cập nhật yêu cầu
        SVC-->>Buyer: Notification từ chối yêu cầu
    else [Không có quyền, sai trạng thái hoặc xung đột]
        DB-->>SVC: ROLLBACK nếu transaction đã bắt đầu
        SVC-->>API: Ném lỗi 403 hoặc 409
        API-->>UI: { error: { code, message } }
        UI-->>Seller: Hiển thị lỗi và cho tải lại
    end
    deactivate DB
    deactivate SVC
    deactivate API
```

Các endpoint, service và transaction trong biểu đồ đều tồn tại; notification là tác dụng phụ được ghi trong cùng transaction nghiệp vụ.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

#### Hình 18.4 — State Machine của PurchaseRequest [TV6]

```mermaid
stateDiagram-v2
    [*] --> PENDING : Người mua gửi yêu cầu
    PENDING --> ACCEPTED : Người bán chấp nhận [listing ACTIVE]
    PENDING --> REJECTED : Người bán từ chối [đúng chủ tin]
    PENDING --> REJECTED : Người bán chọn yêu cầu khác [cùng listing]
    PENDING --> CANCELLED : Người mua hủy [request còn PENDING]
    ACCEPTED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
```

Sơ đồ tập trung vào vòng đời PurchaseRequest; nhánh chấp nhận tạo Transaction `IN_PROGRESS` và chuyển Listing `ACTIVE -> IN_TRANSACTION` như mô tả ở Activity Diagram.

## 12. Cập nhật Elade V2

- **Khóa nguyên tử & kiểm tra TTL 7 ngày:** Cả `acceptPurchaseRequest` và `rejectPurchaseRequest` đều kiểm tra quyền chủ tin trước, sau đó kiểm tra hạn `PURCHASE_REQUEST_TTL_MS` (7 ngày). Nếu đã quá hạn, hệ thống chuyển trạng thái sang `CANCELLED` bằng `updateMany`, commit rồi mới trả `409 CONFLICT` (không bị rollback). Thao tác chuyển `PENDING -> ACCEPTED` / `REJECTED` dùng `updateMany` kèm điều kiện `status: PENDING` và kiểm tra `count === 1`.
- **Chặn người mua bị khóa:** `acceptPurchaseRequest` từ chối `403 FORBIDDEN` nếu `buyer.status !== USER_STATUS.ACTIVE`.
- **Thông báo đúng bên thứ 3:** Khi từ chối `ExchangeOffer` cạnh tranh trong `acceptPurchaseRequest`, nếu tin bị khóa là `offeredListingId` thì thông báo gửi cho `receiverId`, ngược lại gửi cho `proposerId`, tránh tự gửi thông báo cho chính người bán vừa chấp nhận đơn mua.
