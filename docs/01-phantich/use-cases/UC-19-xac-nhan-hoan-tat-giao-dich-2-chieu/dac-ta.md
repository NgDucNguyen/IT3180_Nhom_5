# Use Case: Xác nhận hoàn tất giao dịch 2 chiều

> Chủ sở hữu nghiệp vụ: **TV6**. Bám Template 2. Route Handler và service trong biểu đồ là thành phần phần mềm hiện có; entity tương ứng với Prisma.

## 1. Thông tin chung

- **Mã Use Case:** UC-19.
- **Mức quan trọng:** Cao.
- **Tác nhân:** Tác nhân chính là Người mua hoặc Người bán tham gia giao dịch; tác nhân phụ là đối tác nhận notification. Mỗi lần xác nhận chỉ do một thành viên khởi phát.
- **Sự kiện kích hoạt:** Một bên mở giao dịch `IN_PROGRESS` tại `/transactions` và xác nhận phần bàn giao/nhận thiết bị của mình.

## 2. Mô tả ngắn gọn

Mỗi thành viên xác nhận độc lập; giao dịch chỉ hoàn tất khi cả buyer và seller đã xác nhận. Xác nhận đầu tiên ghi `firstConfirmedAt` và bắt đầu hạn 72 giờ; nếu đối tác không phản hồi, lần đối soát tiếp theo có thể tự hoàn tất. Giao diện cho phép nhắc đối tác, tối đa một lần mỗi 12 giờ.

## 3. Tiền điều kiện

- Người gọi có phiên thành viên hợp lệ và là buyer hoặc seller của Transaction.
- Transaction ở `IN_PROGRESS`; nếu `DISPUTED`, thao tác xác nhận/nhắc của thành viên bị chặn `409 CONFLICT`.
- Listing chính đang `IN_TRANSACTION`; với giao dịch `EXCHANGE`, listing phụ cũng phải tồn tại và đang bị khóa để hoàn tất.
- Các thay đổi xác nhận, listing, Transaction và notification được ghi trong transaction CSDL.

## 4. Luồng sự kiện cơ sở (Hai bên xác nhận hoàn tất)

| STT | Thực hiện bởi | Hành động |
| --- | --- | --- |
| 1 | Người mua hoặc Người bán | Mở giao dịch `IN_PROGRESS` và xác nhận đã thực hiện phần bàn giao/nhận thiết bị. |
| 2 | Hệ thống Elade | Kiểm tra phiên, tư cách tham gia và trạng thái Transaction. |
| 3 | Hệ thống Elade | Bật cờ xác nhận của người gọi; nếu đây là xác nhận đầu tiên thì lưu `firstConfirmedAt` và báo đối tác. |
| 4 | Người còn lại | Sau khi hoàn tất phần của mình, xác nhận giao dịch. |
| 5 | Hệ thống Elade | Khi cả hai cờ đều `true`, chuyển listing PURCHASE sang `SOLD` hoặc cả hai listing EXCHANGE sang `EXCHANGED`, rồi chuyển Transaction sang `COMPLETED`. |
| 6 | Hệ thống Elade | Lưu `completedAt`, `resolutionType=MUTUAL_CONFIRMED`, lý do kết thúc và notification cho hai bên. |
| 7 | Hệ thống Elade | Trả Transaction DTO để giao diện cập nhật và cho phép đánh giá đối tác. |

## 5. Các luồng con

- **S-1: Ghi nhận xác nhận đầu tiên**
  1. `PATCH /api/transactions/[id]/confirm` kiểm tra Same-Origin, phiên và thành viên của giao dịch.
  2. Cập nhật đúng cờ `buyerConfirmed` hoặc `sellerConfirmed` bằng update có điều kiện.
  3. Nếu chưa đủ hai cờ, giữ `IN_PROGRESS`; chỉ lần xác nhận đầu tiên đặt `firstConfirmedAt`; tạo notification cho đối tác.
- **S-2: Hoàn tất khi đủ hai xác nhận**
  1. Kiểm tra listing chính và, với EXCHANGE, listing phụ vẫn ở `IN_TRANSACTION`.
  2. Chuyển listing chính thành `SOLD` cho PURCHASE hoặc `EXCHANGED` cho EXCHANGE; với EXCHANGE cập nhật cả hai thiết bị.
  3. Chuyển Transaction `IN_PROGRESS -> COMPLETED`, set `completedAt`, `MUTUAL_CONFIRMED` và `resolutionReason`.
  4. Gửi notification hoàn tất cho buyer và seller trong cùng transaction.
- **S-3: Nhắc đối tác**
  1. UI chỉ hiển thị nút nhắc sau khi thành viên hiện tại đã xác nhận và đối tác chưa xác nhận.
  2. `POST /api/transactions/[id]/remind` kiểm tra người gọi thuộc giao dịch, trạng thái `IN_PROGRESS`, đối tác chưa xác nhận và đã qua cooldown 12 giờ từ `lastRemindedAt`.
  3. Cập nhật `lastRemindedAt` và gửi notification tới đối tác trong cùng transaction. Cooldown được lưu trên Transaction, dùng chung cho hai thành viên.
- **S-4: Tự hoàn tất 72 giờ**
  1. Trước khi liệt kê giao dịch ở `/transactions` hoặc một số lượt đọc Admin, hệ thống chạy `reconcileExpiredTransactions(now, { userId, batchSize: 50 })`.
  2. Ngoài ra, trước khi ghi trong `confirmTransaction` và `remindTransactionPartner`, hệ thống đối soát deadline ngay trong transaction DB (`reconcileTransactionRowInTx`). Nếu đã quá hạn 72 giờ (1/2) hoặc 7 ngày (0/2), hệ thống tự hoàn tất/tự hủy, commit rồi mới trả `409 CONFLICT` để chặn hồi sinh hoặc lật ngược giao dịch quá hạn.
  3. Thao tác nhắc đối tác khóa nguyên tử `lastRemindedAt` bằng `updateMany` kèm điều kiện `OR: [{ lastRemindedAt: null }, { lastRemindedAt: { lt: cutoff } }]`.
  4. `GET /api/transactions` hỗ trợ phân trang chuẩn `?page=1&limit=20` thông qua `getPagination`, trả `{ data: { items, page, limit, total } }`.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
| --- | --- | --- | --- | --- |
| 2a | Bước 2 / S-1 | Thiếu phiên hoặc người gọi không phải buyer/seller | Trả `401 UNAUTHENTICATED` hoặc `403 FORBIDDEN` | Kết thúc UC |
| 2b | Bước 2 / S-1 | Transaction không tồn tại | Trả `404 NOT_FOUND` | Kết thúc UC |
| 2c | Bước 2 / S-1 | Transaction đã kết thúc hoặc `DISPUTED` | Trả `409 CONFLICT`; không sửa listing/Transaction | Tải lại trạng thái |
| 3a | Bước 3 | Người gọi đã xác nhận trước đó và Transaction vẫn `IN_PROGRESS` | Trả DTO hiện tại theo hành vi idempotent; không tạo notification lặp | Bước 7 |
| 5a | Bước 5 / S-2 | Listing EXCHANGE thứ hai thiếu hoặc một listing không còn `IN_TRANSACTION` | Rollback các thay đổi và trả `409 CONFLICT` | Tải lại trạng thái |
| 5b | Bước 5 / S-2 | Hai cập nhật xác nhận/hoàn tất chạy cạnh tranh | Chỉ một lần hoàn tất; request đến sau đọc trạng thái và trả `409` nếu không còn thao tác hợp lệ | Tải lại trạng thái |
| 3b | S-3 | Chưa đủ 12 giờ từ lần nhắc trước hoặc đối tác đã xác nhận | Trả `409 CONFLICT`, không gửi notification | Chờ đối tác hoặc tải lại |
| 3c | Bước 3-7 | Mạng lỗi hoặc kết quả timeout không rõ | Hiển thị lỗi kết nối; tải lại giao dịch trước khi thử lại để tránh hiểu nhầm trạng thái | Tải lại danh sách |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| 1 | `id` path | ID Transaction cần xác nhận hoặc nhắc | Có | Transaction tồn tại; actor là buyer/seller; status `IN_PROGRESS` | `cuid-transaction` |
| 2 | `actorId` | ID thành viên thực hiện | Không gửi trong body | Lấy từ phiên; phải là `buyerId` hoặc `sellerId` | `user.id` |
| 3 | `body` của confirm/remind | Payload thao tác | Không | Hai endpoint không cần JSON body | Không có |
| 4 | `role`, `type`, `status` query | Bộ lọc GET `/api/transactions` | Không | role: `all`/`buyer`/`seller`; type: `PURCHASE`/`EXCHANGE`; status theo Transaction Status | `?role=buyer&type=PURCHASE&status=IN_PROGRESS` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
| --- | --- | --- | --- | --- |
| 1 | Transaction DTO | Trạng thái sau xác nhận, nhắc hoặc GET | JSON trong `data`; gồm hai cờ, `firstConfirmedAt`, `lastRemindedAt`, status và listing | `buyerConfirmed=true` |
| 2 | `completedAt` | Thời điểm hoàn tất | ISO DateTime hoặc null trước khi hoàn tất | `2026-12-13T10:00:00.000Z` |
| 3 | `resolutionType` | Phương thức kết thúc | `MUTUAL_CONFIRMED` hoặc `AUTO_COMPLETED` | `MUTUAL_CONFIRMED` |
| 4 | Notification | Báo xác nhận/nhắc/hoàn tất cho đúng thành viên | Notification lưu trong DB, link `/transactions` | `TRANSACTION_COMPLETED` |
| 5 | API error | Lỗi chuẩn hóa | `{ error: { code, message } }` | `409 CONFLICT` |

## 9. Hậu điều kiện

- Sau xác nhận đầu tiên: một cờ xác nhận `true`, `firstConfirmedAt` được đặt một lần, Transaction vẫn `IN_PROGRESS`, listing vẫn bị khóa.
- Sau xác nhận thứ hai: Transaction `COMPLETED`; PURCHASE chuyển listing sang `SOLD`, EXCHANGE chuyển cả hai listing sang `EXCHANGED`; lưu `completedAt` và resolution `MUTUAL_CONFIRMED`.
- Sau tự hoàn tất: cùng trạng thái listing và cờ xác nhận, nhưng resolution là `AUTO_COMPLETED`.
- Xác nhận lặp trong khi còn `IN_PROGRESS` không phát sinh notification mới. Xác nhận khi trạng thái đã terminal hoặc `DISPUTED` không được coi là idempotent thành công và trả conflict.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
| --- | --- | --- | --- | --- |
| **US-19.1** | Người mua / Người bán | Là một bên tham gia giao dịch, tôi muốn xác nhận phần giao dịch của mình để chỉ hoàn tất khi hai bên cùng xác nhận. | **Cao** - Ghi nhận rõ hai chiều bàn giao và mở quyền đánh giá. | PURCHASE hoàn tất một tin; EXCHANGE hoàn tất đồng thời hai tin. |
| **US-19.2** | Người mua / Người bán | Là thành viên đã xác nhận, tôi muốn nhắc đối tác và biết thời hạn phản hồi. | **Cao** - Giảm giao dịch bị treo nhưng giới hạn spam. | Cooldown 12 giờ lưu chung trên Transaction; auto-complete 72 giờ được reconcile khi có lượt đọc. |

### 10.2. Acceptance Criteria

#### User Story ID: `US-19.1`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-19.1.1** | Happy Path | Transaction `IN_PROGRESS`, chưa ai xác nhận | Một bên xác nhận | Cờ của actor thành `true`, `firstConfirmedAt` được set, status/listing chưa hoàn tất và đối tác nhận notification. |
| **AC-19.1.2** | Happy Path | PURCHASE có một xác nhận và listing `IN_TRANSACTION` | Bên còn lại xác nhận | Transaction `COMPLETED`, hai cờ true, listing `SOLD`, `completedAt` và `MUTUAL_CONFIRMED` được lưu. |
| **AC-19.1.3** | Happy Path | EXCHANGE có một xác nhận, cả hai listing `IN_TRANSACTION` | Bên còn lại xác nhận | Transaction `COMPLETED`; cả listing chính và phụ thành `EXCHANGED` trong cùng transaction. |
| **AC-19.1.4** | Alternative | Actor đã xác nhận, Transaction còn `IN_PROGRESS` | Actor gửi confirm lặp | Trả DTO hiện tại, không đổi cờ và không gửi notification lặp. |
| **AC-19.1.5** | Exception / Conflict | Không phải participant, Transaction không tồn tại/đã kết thúc/`DISPUTED`, hoặc listing không còn khóa | Gọi confirm | Trả `403`, `404` hoặc `409` tương ứng; không chốt một phần listing. |

#### User Story ID: `US-19.2`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-19.2.1** | Happy Path | Transaction `IN_PROGRESS`, đối tác chưa xác nhận, không có reminder trong 12 giờ gần nhất | Gửi remind | Cập nhật `lastRemindedAt`, gửi đúng một notification cho đối tác. |
| **AC-19.2.2** | Boundary | Thời gian từ `lastRemindedAt` nhỏ hơn 12 giờ | Gửi remind | Trả `409 CONFLICT`, không gửi notification. |
| **AC-19.2.3** | Boundary | Thời gian từ `lastRemindedAt` đúng 12 giờ hoặc lớn hơn | Gửi remind | Cho phép nhắc nếu đối tác chưa xác nhận và giao dịch còn `IN_PROGRESS`. |
| **AC-19.2.4** | Boundary | Một bên xác nhận; `now` ngay trước mốc 72 giờ từ `firstConfirmedAt` | Chạy reconciliation | Giữ `IN_PROGRESS`, không chuyển listing và không báo hoàn tất. |
| **AC-19.2.5** | Boundary | Một bên xác nhận; `now >= firstConfirmedAt + 72 giờ` và reconciliation được kích hoạt | Đọc danh sách giao dịch/Admin phù hợp | Auto-complete, hai cờ true, listing `SOLD`/`EXCHANGED`, resolution `AUTO_COMPLETED`. |

## 11. Các sơ đồ phân tích của Use Case

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

#### Hình 19.1 — Activity Diagram xác nhận hoàn tất hai chiều [TV6]

```mermaid
flowchart TD
    subgraph BUYER["Người mua"]
        START(("Bắt đầu")) --> B1["Mở giao dịch và xác nhận phần của mình"]
        B2["Đọc trạng thái giao dịch"]
    end
    subgraph SELLER["Người bán"]
        S1["Xác nhận phần của mình khi hoàn tất bàn giao"]
        S2["Nhận notification xác nhận hoặc nhắc"]
    end
    subgraph SYSTEM["Hệ thống Elade"]
        B1 --> V1["Kiểm tra participant và status IN_PROGRESS"]
        V1 --> D1{"Actor và trạng thái hợp lệ?"}
        D1 -- "[Không]" --> E1["Trả 403, 404 hoặc 409"]
        D1 -- "[Có]" --> C1["Ghi cờ xác nhận của actor"]
        C1 --> D2{"Đủ buyerConfirmed và sellerConfirmed?"}
        D2 -- "[Có]" --> C2["Chốt listing SOLD hoặc cả hai EXCHANGED"]
        C2 --> C3["Đặt COMPLETED, completedAt và MUTUAL_CONFIRMED"]
        D2 -- "[Chưa]" --> C4["Đặt firstConfirmedAt nếu đây là lần đầu"]
        C4 --> N1["Thông báo đối tác và hiển thị hạn 72 giờ"]
        N1 --> D3{"Đối tác xác nhận trước hạn?"}
        D3 -- "[Có]" --> S1
        S1 --> C5["Ghi cờ thứ hai và hoàn tất trong transaction"]
        D3 -- "[Chưa, còn hạn]" --> B2
        B2 --> D4{"Đã đủ điều kiện nhắc hoặc quá hạn?"}
        D4 -- "[Nhắc và cooldown đã hết]" --> R1["Cập nhật lastRemindedAt và báo đối tác"]
        D4 -- "[Quá 72 giờ và có lượt đọc reconcile]" --> R2["Tự hoàn tất, chuyển listing và ghi AUTO_COMPLETED"]
        D4 -- "[Chưa đủ điều kiện]" --> W1["Tiếp tục chờ đối tác và giữ giao dịch IN_PROGRESS"]
        R1 --> S2
        R2 --> C3
        C5 --> C3
        W1 --> B2
        C3 --> OK["Thông báo hai bên và trả DTO hoàn tất"]
        E1 --> OUT["Hiển thị kết quả hoặc lỗi"]
        OK --> OUT
        OUT --> END(("Kết thúc"))
    end
```

Biểu đồ tập trung luồng buyer xác nhận trước; seller có thể là bên xác nhận đầu tiên theo cùng quy tắc. Reconciliation 72 giờ chỉ chạy khi có lượt đọc phù hợp, không phải timer nền.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

#### Hình 19.2 — Class Diagram xác nhận và hoàn tất Transaction [TV6]

```mermaid
classDiagram
    class User {
        +String id
        +String fullName
    }
    class Transaction {
        +String id
        +String type
        +String status
        +Boolean buyerConfirmed
        +Boolean sellerConfirmed
        +DateTime firstConfirmedAt
        +DateTime lastRemindedAt
        +DateTime completedAt
        +String resolutionType
    }
    class Listing {
        +String id
        +String status
    }
    class Notification {
        +String id
        +String userId
        +String type
    }
    class TransactionRouteHandler {
        +PATCH confirm(request, id) NextResponse
        +POST remind(request, id) NextResponse
    }
    class TransactionService {
        +confirmTransaction(actorId, transactionId) TransactionDTO
        +remindTransactionPartner(actorId, transactionId) TransactionDTO
        +reconcileExpiredTransactions(now) ReconcileSummary
    }
    TransactionRouteHandler ..> TransactionService : "ủy thác nghiệp vụ"
    TransactionService ..> Transaction : "xác nhận và kết thúc"
    TransactionService ..> Listing : "chuyển trạng thái"
    TransactionService ..> Notification : "gửi notification"
    User "1" --> "0..*" Transaction : "là buyer"
    User "1" --> "0..*" Transaction : "là seller"
    Listing "1" --> "0..*" Transaction : "listing chính"
    Listing "0..1" --> "0..*" Transaction : "listing phụ"
    User "1" --> "0..*" Notification : "nhận"
```

Mỗi Transaction gắn một buyer và seller; EXCHANGE có thêm listing phụ. Route và service là các thành phần logic của ứng dụng.

### 11.3. Sơ đồ Tuần tự (Sequence Diagram)

#### Hình 19.3 — Sequence Diagram xác nhận, nhắc và auto-complete [TV6]

```mermaid
sequenceDiagram
    autonumber
    actor Buyer as "Người mua"
    actor Seller as "Người bán"
    participant UI as "UI: /transactions"
    participant API as "API: GET transactions, PATCH confirm, POST remind"
    participant SVC as "Service: transaction/service.ts"
    participant DB as "Prisma / SQLite"

    Buyer->>+UI: Xác nhận phần giao dịch của mình
    UI->>+API: PATCH /api/transactions/[id]/confirm
    API->>API: assertSameOrigin() và requireUser()
    API->>+SVC: confirmTransaction(buyerId, transactionId)
    SVC->>+DB: Transaction updateMany theo buyerId và IN_PROGRESS
    SVC->>DB: Đọc cờ xác nhận hiện tại
    alt [Mới có một bên xác nhận]
        SVC->>DB: Lưu firstConfirmedAt nếu chưa có và Notification cho Seller
        DB-->>SVC: Transaction còn IN_PROGRESS
        SVC-->>API: Transaction DTO có một cờ true
        API-->>UI: 200 { data: transaction }
        UI-->>Buyer: Hiển thị hạn 72 giờ và nút nhắc
    else [Cả hai bên đã xác nhận]
        SVC->>DB: Chuyển Listing thành SOLD hoặc cả hai EXCHANGED
        SVC->>DB: Đặt COMPLETED, completedAt, MUTUAL_CONFIRMED
        SVC->>DB: Notification hoàn tất cho hai bên
        DB-->>SVC: COMMIT
        SVC-->>API: Transaction DTO hoàn tất
        API-->>UI: 200 { data: transaction }
        UI-->>Buyer: Hiển thị hoàn tất và quyền đánh giá
    else [Actor không hợp lệ hoặc status không còn IN_PROGRESS]
        DB-->>SVC: Không cập nhật
        SVC-->>API: Ném lỗi 403 hoặc 409
        API-->>UI: { error: { code, message } }
        UI-->>Buyer: Hiển thị lỗi và yêu cầu tải lại
    end
    deactivate DB
    deactivate SVC
    deactivate API

    opt [Seller mở giao dịch sau notification]
        Seller->>UI: Mở hoặc tải lại /transactions
        UI->>API: GET /api/transactions
        API->>SVC: listUserTransactions(sellerId)
        SVC->>DB: Đọc trạng thái Transaction mới nhất
        DB-->>SVC: Transaction COMPLETED
        SVC-->>API: Transaction DTO
        API-->>UI: 200 { data: transactions }
        UI-->>Seller: Hiển thị trạng thái hoàn tất
    end

    opt [Đối tác chưa xác nhận và reminder cooldown đã hết]
        Buyer->>UI: Chọn Nhắc đối tác
        UI->>API: POST /api/transactions/[id]/remind
        API->>SVC: remindTransactionPartner(actorId, transactionId)
        SVC->>DB: Cập nhật lastRemindedAt và ghi Notification
        DB-->>SVC: COMMIT
        SVC-->>UI: 200 { data: transaction }
    end
```

Luồng 72 giờ được kích hoạt bởi `reconcileExpiredTransactions()` trước một số lượt đọc; không có worker nền. UI đọc lại DTO mới để hiển thị trạng thái cho cả hai bên.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

#### Hình 19.4 — State Machine của Transaction [TV6]

```mermaid
stateDiagram-v2
    [*] --> IN_PROGRESS : PurchaseRequest hoặc ExchangeOffer được chấp nhận [listing ACTIVE] / khóa tin
    IN_PROGRESS --> COMPLETED : Bên thứ hai xác nhận [buyerConfirmed và sellerConfirmed] / chốt listing
    IN_PROGRESS --> COMPLETED : Đối soát [một bên xác nhận và now >= firstConfirmedAt + 72 giờ] / AUTO_COMPLETED
    IN_PROGRESS --> DISPUTED : Thành viên báo tranh chấp [reason hợp lệ] / đóng băng
    IN_PROGRESS --> CANCELLED : Thành viên hủy [reason nếu đối tác đã xác nhận] / mở khóa listing
    IN_PROGRESS --> CANCELLED : Đối soát [không ai xác nhận và now >= createdAt + 7 ngày] / AUTO_CANCELLED
    DISPUTED --> COMPLETED : Admin phân xử hoàn tất [reason hợp lệ] / ADMIN_COMPLETED
    DISPUTED --> CANCELLED : Admin phân xử hủy [reason hợp lệ] / ADMIN_CANCELLED
    COMPLETED --> [*]
    CANCELLED --> [*]
```

Các trạng thái và chuyển đổi khớp `TransactionStatus` và `listing-state.ts`; `DISPUTED` không tham gia auto-reconciliation cho đến khi Admin phân xử.
