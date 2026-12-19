# Use Case: Hủy giao dịch và xử lý giao dịch treo

> Chủ sở hữu nghiệp vụ: **TV6**. Đặc tả theo Template 2. Giao diện/API Admin thuộc TV8; tài liệu này phân biệt rõ service đang có với phần Admin endpoint/UI cần tích hợp.

## 1. Thông tin chung

- **Mã Use Case:** UC-20.
- **Mức quan trọng:** Cao.
- **Tác nhân:** Tác nhân chính là Người mua hoặc Người bán tham gia giao dịch; tác nhân phụ là đối tác nhận notification và Quản trị viên xử lý giao dịch treo/tranh chấp.
- **Sự kiện kích hoạt:** Thành viên hủy giao dịch hoặc báo tranh chấp; lượt đọc danh sách kích hoạt đối soát giao dịch quá hạn; hoặc Admin thực hiện phân xử.

## 2. Mô tả ngắn gọn

Thành viên có thể hủy giao dịch `IN_PROGRESS`; nếu đối tác đã xác nhận thì phải cung cấp lý do và UI cảnh báo trước khi hủy. Thành viên cũng có thể báo tranh chấp với lý do bắt buộc để chuyển sang `DISPUTED`, khóa thao tác hai bên và đóng băng bộ đếm. Giao dịch không có xác nhận tự hủy sau 7 ngày; giao dịch có đúng một xác nhận tự hoàn tất sau 72 giờ, nhưng các việc tự động chỉ được đối soát khi có lượt đọc phù hợp.

## 3. Tiền điều kiện

- Thành viên có phiên hợp lệ và là buyer hoặc seller của Transaction `IN_PROGRESS`.
- Hủy bởi thành viên: lý do không bắt buộc nếu đối tác chưa xác nhận; bắt buộc nếu đối tác đã xác nhận; tối đa 500 ký tự.
- Báo tranh chấp: lý do trim không rỗng, tối đa 500 ký tự. Transaction còn `IN_PROGRESS`.
- Giao dịch `EXCHANGE` liên quan hai listing đang `IN_TRANSACTION`; khi hủy phải mở lại cả hai. Giao dịch `PURCHASE` mở lại một listing.
- Admin cancel được service cho phép khi status `IN_PROGRESS` hoặc `DISPUTED`. Admin complete chỉ được service cho phép khi status `DISPUTED`.
- `resolutionType` và `resolutionReason` đã có trong schema. Admin API/UI hoàn tất tranh chấp chưa được expose; xem Assumption/Open Question tại US-20.2.

## 4. Luồng sự kiện cơ sở (Hủy, báo tranh chấp hoặc xử lý treo)

| STT | Thực hiện bởi | Hành động |
| --- | --- | --- |
| 1 | Người mua hoặc Người bán | Mở giao dịch và chọn Hủy giao dịch hoặc Báo tranh chấp; hoặc mở danh sách để xem trạng thái treo. |
| 2 | Hệ thống Elade | Kiểm tra phiên, tư cách tham gia và status `IN_PROGRESS`; với hủy, kiểm tra xác nhận của đối tác và lý do. |
| 3 | Thành viên | Khi hủy đã có một xác nhận, đọc cảnh báo và nhập lý do; khi báo tranh chấp, nhập lý do bắt buộc. |
| 4 | Hệ thống Elade | Thực hiện S-1: cập nhật Transaction có điều kiện trong transaction CSDL. |
| 5 | Hệ thống Elade | Với hủy, mở lại listing chính và, với EXCHANGE, listing phụ; với tranh chấp, ghi `DISPUTED`, `disputedAt`, `disputedById`, `disputeReason`. |
| 6 | Hệ thống Elade | Ghi resolution/notification/audit phù hợp trong cùng transaction và trả kết quả. |
| 7 | Quản trị viên | Với giao dịch `DISPUTED`, xem xét chứng cứ và chọn phân xử hủy hoặc hoàn tất khi Admin API/UI được tích hợp. |

## 5. Các luồng con

- **S-1: Thành viên hủy giao dịch**
  1. `PATCH /api/transactions/[id]/cancel` đọc `request.text()`; nếu body rỗng (0 byte) xem như không truyền lý do; nếu JSON hỏng, sai cấu trúc hoặc `reason` không phải chuỗi thì trả `400 VALIDATION_ERROR` (không nuốt lỗi).
  2. Chỉ participant của giao dịch `IN_PROGRESS` được hủy. Nếu giao dịch đã quá hạn 7 ngày (0/2) hoặc 72 giờ (1/2), hệ thống tự hủy/tự hoàn tất ngay, commit rồi mới trả `409 CONFLICT`. Nếu đối tác đã xác nhận, lý do phải không rỗng; mọi lý do phải không quá 500 ký tự.
  3. Cập nhật Transaction sang `CANCELLED`, `resolutionType=USER_CANCELLED`, lưu lý do (hoặc null khi được phép).
  4. Mở listing chính `IN_TRANSACTION -> ACTIVE` (hoặc chuyển sang `HIDDEN` nếu chủ tin đang `LOCKED`, tuân thủ state machine 2 bước `IN_TRANSACTION -> ACTIVE -> HIDDEN`); với EXCHANGE áp dụng tương tự cho listing phụ; thông báo đối tác với lý do nếu có.
  5. Nếu xác nhận hoàn tất thắng race trước, cancel không còn điều kiện `IN_PROGRESS` và trả `409`.
- **S-2: Thành viên báo tranh chấp**
  1. `POST /api/transactions/[id]/dispute` kiểm tra Same-Origin, phiên, participant, đối soát deadline trước khi ghi và kiểm tra reason.
  2. Cập nhật nguyên tử status `IN_PROGRESS -> DISPUTED`, ghi `disputedAt`, `disputedById`, `disputeReason`.
  3. Gửi notification đối tác. Hiện tại notification dùng `TRANSACTION_CONFIRMED_BY_PARTNER` để tái sử dụng type có sẵn.
  4. Participant không thể confirm, cancel hoặc remind khi `DISPUTED`; deadline evaluator trả `CLOSED`, reconciliation không chọn trạng thái này.
  5. Trên giao diện `/transactions`, người dùng lọc được trạng thái `DISPUTED`; lỗi thao tác hiển thị trực tiếp bên trong `ConfirmDialog` và hỗ trợ đầy đủ Dark Mode.
- **S-3: Lazy reconciliation giao dịch treo**
  1. `reconcileExpiredTransactions()` chỉ quét Transaction `IN_PROGRESS`.
  2. Nếu cả hai cờ xác nhận false và `now >= createdAt + 7 ngày`, đổi sang `CANCELLED`, `AUTO_CANCELLED`, mở lại listing (một hoặc hai) và báo hai bên.
  3. Nếu đúng một cờ true và `now >= firstConfirmedAt + 72 giờ`, đổi sang `COMPLETED`, đặt hai cờ true, chuyển listing sang `SOLD`/`EXCHANGED` và ghi `AUTO_COMPLETED`.
  4. Hiện reconciliation chạy khi đọc `/transactions`/`GET /api/transactions` hoặc một số luồng đọc Admin; không có cron/job nền và không được gọi từ `/listings/[id]`.
- **S-4: Admin phân xử**
  1. `cancelTransactionByAdmin()` cho phép `IN_PROGRESS` hoặc `DISPUTED -> CANCELLED`, mở lại một/hai listing, ghi `ADMIN_CANCELLED`, AdminAuditLog `CANCEL_TRANSACTION` và notification cho hai bên.
  2. `completeTransactionByAdmin()` nhận `DISPUTED -> COMPLETED`, đặt cả hai cờ xác nhận, `completedAt`, `ADMIN_COMPLETED`, chốt listing thành `SOLD`/`EXCHANGED`, ghi `COMPLETE_TRANSACTION` và notification hai bên.
  3. Chưa có route HTTP/UI Admin gọi `completeTransactionByAdmin()`; TV8 cần tích hợp trước khi luồng Admin hoàn tất tranh chấp sử dụng được end-to-end.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
| --- | --- | --- | --- | --- |
| 2a | Bước 2 / S-1, S-2 | Chưa đăng nhập hoặc người gọi không phải participant | Trả `401 UNAUTHENTICATED` hoặc `403 FORBIDDEN` | Kết thúc UC |
| 2b | Bước 2 | Transaction không tồn tại | Trả `404 NOT_FOUND` | Kết thúc UC |
| 2c | Bước 2 | Status đã kết thúc hoặc là `DISPUTED` khi thành viên gọi confirm/cancel/remind | Trả `409 CONFLICT`; không mở khóa hoặc ghi thêm notification | Tải lại trạng thái |
| 3a | Bước 3 / S-1 | Đối tác đã xác nhận nhưng lý do rỗng | Trả `400 VALIDATION_ERROR`; UI yêu cầu nhập lý do | Quay lại bước 3 |
| 3b | Bước 3 / S-1, S-2 | Lý do vượt 500 ký tự hoặc dispute reason chỉ có khoảng trắng | Trả `400 VALIDATION_ERROR`; không đổi status | Quay lại bước 3 |
| 4a | Bước 4 / S-1, S-2 | Transaction đổi status đồng thời hoặc listing không còn khóa | Rollback transaction; trả `409 CONFLICT` | Tải lại dữ liệu |
| 4b | Bước 4-6 | Hủy cạnh tranh với xác nhận hoàn tất | Thao tác thắng được commit; thao tác thua nhận `409`, không hoàn tác kết quả đã commit | Tải lại trạng thái |
| 4c | S-3 | Không có request đọc phù hợp sau deadline | Chưa có job nền; listing có thể còn `IN_TRANSACTION` cho tới lần đọc/reconcile sau | Mở trang giao dịch/Admin phù hợp |
| 7a | Bước 7 / S-4 | Admin dashboard hiện chỉ liệt kê `IN_PROGRESS` và chưa có API/UI hoàn tất `DISPUTED` | Không thể xử lý end-to-end qua dashboard; cần TV8 mở rộng | Chờ tích hợp Admin |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| 1 | `id` path | Transaction cần hủy hoặc báo tranh chấp | Có | Transaction tồn tại; actor là buyer/seller; status `IN_PROGRESS` | `cuid-transaction` |
| 2 | `reason` cancel | Lý do hủy thành viên | Có điều kiện | Bắt buộc nếu đối tác đã xác nhận; nếu có thì tối đa 500 ký tự | `Đối tác chưa bàn giao thiết bị` |
| 3 | `reason` dispute | Lý do báo tranh chấp | Có | Chuỗi sau trim không rỗng, tối đa 500 ký tự | `Thiết bị nhận được không đúng mô tả` |
| 4 | `reason` Admin | Lý do phân xử | Có ở service complete; không bắt buộc ở Admin cancel | Complete yêu cầu 1..500 ký tự; cancel mặc định ghi lý do Admin nếu bỏ trống | `Đã xác minh giao nhận` |
| 5 | `actorId` / `adminId` | Người thực hiện | Không gửi tự do trong body | Lấy từ phiên thành viên/Admin ở tầng route | `user.id` |
| 6 | `now` | Mốc thời gian kiểm thử/đối soát | Không từ request client | Mặc định đồng hồ máy chủ; test service có thể truyền Date | `now` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
| --- | --- | --- | --- | --- |
| 1 | `status` | Trạng thái sau thao tác | `CANCELLED`, `DISPUTED` hoặc `COMPLETED` | `DISPUTED` |
| 2 | `disputedAt`, `disputedById`, `disputeReason` | Dấu vết báo tranh chấp | ISO DateTime, actor ID và lý do | `disputeReason: ...` |
| 3 | `resolutionType` | Phương thức kết thúc | `USER_CANCELLED`, `AUTO_CANCELLED`, `AUTO_COMPLETED`, `ADMIN_CANCELLED`, `ADMIN_COMPLETED` | `AUTO_CANCELLED` |
| 4 | `resolutionReason` | Lý do kết thúc | Chuỗi hoặc null khi user hủy không cần lý do | `Tự động hủy sau 7 ngày...` |
| 5 | Listing status | Kết quả khóa/mở thiết bị | Hủy -> `ACTIVE`; mua xong -> `SOLD`; đổi xong -> `EXCHANGED` | Hai listing được mở lại |
| 6 | Notification / AdminAuditLog | Thông báo cho thành viên và log Admin | Ghi trong transaction; log cho Admin cancellation/completion | `CANCEL_TRANSACTION` |

## 9. Hậu điều kiện

- User cancel: status `CANCELLED`, resolution `USER_CANCELLED`, mở lại listing và báo đối tác.
- Dispute: status `DISPUTED`, lưu actor/time/reason; thiết bị vẫn khóa, participant actions và tự động deadline bị đóng băng cho đến khi Admin xử lý.
- Auto-cancel 7 ngày: status `CANCELLED`, resolution `AUTO_CANCELLED`, listing mở lại và hai bên nhận notification.
- Auto-complete 72 giờ: status `COMPLETED`, resolution `AUTO_COMPLETED`, listing chốt `SOLD`/`EXCHANGED` và hai bên nhận notification.
- Admin resolution: ghi `ADMIN_CANCELLED` hoặc `ADMIN_COMPLETED`, audit action tương ứng và notification hai bên. Luồng hoàn tất Admin chưa có endpoint/UI để gọi.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
| --- | --- | --- | --- | --- |
| **US-20.1** | Người mua / Người bán | Là thành viên, tôi muốn hủy giao dịch hoặc báo tranh chấp có lý do để xử lý bất đồng minh bạch. | **Cao** - Bảo vệ giao dịch sau khi một bên đã xác nhận. | Hủy vẫn là hành động đơn phương; lý do là bắt buộc khi đối tác đã xác nhận nhưng không thay cho cơ chế đồng thuận. |
| **US-20.2** | Thành viên / Admin | Là thành viên hoặc Admin, tôi muốn xử lý giao dịch quá hạn hoặc tranh chấp để giải phóng thiết bị và lưu kết quả. | **Cao** - Tránh khóa listing vô hạn và có audit cho quyết định Admin. | Reconciliation hiện lazy, không có background job; Admin complete cần TV8 expose API/UI. |

### 10.2. Acceptance Criteria

#### User Story ID: `US-20.1`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-20.1.1** | Happy Path | Thành viên là participant; Transaction `IN_PROGRESS`; chưa có partner confirmation | Hủy với hoặc không có lý do | HTTP `200`; status `CANCELLED`, `USER_CANCELLED`; listing PURCHASE hoặc cả hai listing EXCHANGE trở lại `ACTIVE`; partner nhận notification. |
| **AC-20.1.2** | Exception | Đối tác đã xác nhận | Hủy không có lý do hoặc lý do chỉ khoảng trắng | HTTP `400 VALIDATION_ERROR`; không cập nhật transaction/listing. |
| **AC-20.1.3** | Happy Path | Transaction `IN_PROGRESS`, actor là participant | Báo dispute với lý do hợp lệ | HTTP `200`; status `DISPUTED`, ghi `disputedAt/by/reason`, báo đối tác và giữ listing ở `IN_TRANSACTION`. |
| **AC-20.1.4** | Exception | Transaction `DISPUTED` | Buyer/seller confirm, cancel hoặc remind | HTTP `409 CONFLICT`; status, listing và timer không đổi. |
| **AC-20.1.5** | Conflict | Confirm cuối và cancel xảy ra cạnh tranh | Gửi hai thao tác gần đồng thời | Một giao dịch thắng; thao tác còn lại nhận `409`; không có trạng thái/listing cập nhật một phần. |

#### User Story ID: `US-20.2`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-20.2.1** | Boundary | 0/2 xác nhận, `now = createdAt + 7 ngày` | Reconciliation được kích hoạt | `CANCELLED/AUTO_CANCELLED`; mở 1 listing PURCHASE hoặc cả 2 listing EXCHANGE; notification hai bên. |
| **AC-20.2.2** | Boundary / Assumption | 0/2 xác nhận, còn trước 7 ngày hoặc không có trang đọc kích hoạt đối soát | Reconciliation/read | Trước hạn giữ `IN_PROGRESS`; nếu không có lượt đọc phù hợp, không cam kết timer chạy nền, listing có thể còn khóa. |
| **AC-20.2.3** | Boundary | Đúng một bên xác nhận; `now = firstConfirmedAt + 72 giờ` | Reconciliation được kích hoạt | `COMPLETED/AUTO_COMPLETED`, hai cờ true và listing sang `SOLD`/`EXCHANGED`. |
| **AC-20.2.4** | Alternative | Transaction `DISPUTED` đã vượt cả mốc 7 ngày và 72 giờ | Reconciliation hoặc participant action | Deadline trả `CLOSED`; không auto-cancel/complete; participant action trả `409`. |
| **AC-20.2.5** | Admin | Transaction `DISPUTED`, Admin cancel với lý do | Admin gọi cancel service/API hiện có | `CANCELLED/ADMIN_CANCELLED`; mở listing(s), ghi `CANCEL_TRANSACTION`, thông báo cả hai bên. |
| **AC-20.2.6** | Admin / Integration | Transaction `DISPUTED`, Admin có quyết định hoàn tất | TV8 tích hợp route/UI gọi service | `COMPLETED/ADMIN_COMPLETED`; hai cờ true, listing `SOLD`/`EXCHANGED`, audit `COMPLETE_TRANSACTION`, thông báo hai bên. Hiện chưa có endpoint/UI; chưa nghiệm thu end-to-end. |

## 11. Các sơ đồ phân tích của Use Case

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

#### Hình 20.1 — Activity Diagram hủy, tranh chấp và xử lý giao dịch treo [TV6]

```mermaid
flowchart TD
    subgraph BUYER["Người mua"]
        START(("Bắt đầu")) --> B1["Mở giao dịch IN_PROGRESS"]
        B2["Chọn Hủy hoặc Báo tranh chấp"]
        B3["Nhập lý do theo yêu cầu"]
        B4["Nhận kết quả và notification"]
    end
    subgraph SELLER["Người bán"]
        S1["Nhận thông báo hủy hoặc tranh chấp"]
        S2["Xác nhận hoàn tất nếu giao dịch còn IN_PROGRESS"]
    end
    subgraph SYSTEM["Hệ thống Elade"]
        B1 --> V1["Kiểm tra participant và trạng thái"]
        V1 --> D1{"Actor thuộc giao dịch và status IN_PROGRESS?"}
        D1 -- "[Không]" --> E1["Trả 403, 404 hoặc 409"]
        D1 -- "[Có]" --> B2
        B2 --> D2{"Thành viên chọn hành động nào?"}
        D2 -- "[Hủy]" --> D3{"Đối tác đã xác nhận?"}
        D2 -- "[Báo tranh chấp]" --> B3
        D3 -- "[Có]" --> B3
        D3 -- "[Chưa]" --> C1["Ghi USER_CANCELLED và mở listing"]
        B3 --> D4{"Lý do hợp lệ và tối đa 500 ký tự?"}
        D4 -- "[Không]" --> E2["Trả 400 VALIDATION_ERROR"]
        D4 -- "[Lý do hợp lệ; đã chọn hủy]" --> C1
        D4 -- "[Lý do hợp lệ; đã chọn báo tranh chấp]" --> C2["Ghi DISPUTED và disputedAt/by/reason"]
        C1 --> C3["Thông báo đối tác; transaction commit"]
        C2 --> C4["Thông báo đối tác; đóng băng action và deadline"]
        C3 --> B4
        C4 --> S1
        E1 --> B4
        E2 --> B3
        C5["Đọc /transactions hoặc /admin sau deadline"] --> D5{"Điều kiện reconciliation nào đúng?"}
        D5 -- "[0/2 xác nhận và đủ 7 ngày]" --> C6["AUTO_CANCELLED; mở listing(s)"]
        D5 -- "[1/2 xác nhận và đủ 72 giờ]" --> C7["AUTO_COMPLETED; chốt listing(s)"]
        D5 -- "[DISPUTED hoặc chưa tới hạn]" --> C8["Không tự đổi trạng thái"]
        C6 --> B4
        C7 --> B4
        C8 --> B4
        S2 --> V1
        B4 --> END(("Kết thúc"))
    end
    subgraph ADMIN["Quản trị viên"]
        A1["Mở trang Admin hoặc xem giao dịch tranh chấp"]
        A2["Chọn hủy hoặc hoàn tất tranh chấp"]
    end
    A1 --> C5
    A1 --> A2
    C4 --> A1
    A2 --> D6{"Admin action có API/UI khả dụng?"}
    D6 -- "[Hủy: route hiện có]" --> C9["ADMIN_CANCELLED; mở listing(s) và ghi audit"]
    D6 -- "[Hoàn tất: route/UI TV8 chưa tích hợp]" --> C10["Service ADMIN_COMPLETED có sẵn; chờ TV8 expose"]
    C9 --> B4
    C10 --> B4
```

Nút bắt đầu duy nhất nằm ở lane Người mua; thao tác thành viên có thể do Người bán khởi phát theo cùng quy tắc. Nhánh Admin completion được đánh dấu rõ là chưa có API/UI.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

#### Hình 20.2 — Class Diagram xử lý cancel, dispute và Admin resolution [TV6]

```mermaid
classDiagram
    class Transaction {
        +String id
        +String status
        +Boolean buyerConfirmed
        +Boolean sellerConfirmed
        +DateTime disputedAt
        +String disputedById
        +String disputeReason
        +String resolutionType
        +String resolutionReason
    }
    class Listing {
        +String id
        +String status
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
    class AdminAuditLog {
        +String id
        +String action
        +String targetId
    }
    class TransactionRouteHandler {
        +PATCH cancel(request, id) NextResponse
        +POST dispute(request, id) NextResponse
    }
    class TransactionService {
        +cancelTransaction(actorId, transactionId, reason) TransactionDTO
        +disputeTransaction(actorId, transactionId, reason) TransactionDTO
        +reconcileExpiredTransactions(now) ReconcileSummary
        +cancelTransactionByAdmin(adminId, transactionId, reason) TransactionDTO
        +completeTransactionByAdmin(adminId, transactionId, reason) TransactionDTO
    }
    TransactionRouteHandler ..> TransactionService : "ủy thác nghiệp vụ"
    TransactionService ..> Transaction : "cancel, dispute, reconcile"
    TransactionService ..> Listing : "mở khóa hoặc chốt listing"
    TransactionService ..> Notification : "thông báo các bên"
    TransactionService ..> AdminAuditLog : "ghi audit khi Admin phân xử"
    User "1" --> "0..*" Transaction : "là buyer"
    User "1" --> "0..*" Transaction : "là seller"
    User "1" --> "0..*" AdminAuditLog : "admin actor"
    Listing "1" --> "0..*" Transaction : "listing chính"
    Listing "0..1" --> "0..*" Transaction : "listing phụ"
    User "1" --> "0..*" Notification : "nhận"
```

`completeTransactionByAdmin()` hiện là service method; class diagram không đại diện cho một route Admin hoàn tất đã được triển khai.

### 11.3. Sơ đồ Tuần tự (Sequence Diagram)

#### Hình 20.3 — Sequence Diagram cancel/dispute, reconciliation và Admin [TV6]

```mermaid
sequenceDiagram
    autonumber
    actor Buyer as "Người mua"
    actor Seller as "Người bán"
    actor Admin as "Quản trị viên"
    participant UI as "UI: /transactions hoặc /admin"
    participant API as "API: transaction và Admin routes"
    participant SVC as "Service: transaction/service.ts"
    participant DB as "Prisma / SQLite"

    Buyer->>+UI: Chọn Hủy hoặc Báo tranh chấp
    UI->>+API: PATCH cancel hoặc POST dispute
    API->>API: assertSameOrigin() và requireUser()
    API->>+SVC: cancelTransaction() hoặc disputeTransaction()
    SVC->>+DB: Đọc Transaction; kiểm tra participant và IN_PROGRESS
    alt [Hủy hợp lệ]
        SVC->>DB: Ghi CANCELLED, USER_CANCELLED và resolutionReason
        SVC->>DB: Mở listing chính và listing phụ nếu là EXCHANGE
        SVC->>DB: Ghi Notification cho đối tác
        DB-->>SVC: COMMIT
        SVC-->>API: Transaction DTO
        API-->>UI: 200 { data: transaction }
        UI-->>Buyer: Hiển thị trạng thái đã hủy
    else [Dispute reason hợp lệ]
        SVC->>DB: Ghi DISPUTED, disputedAt, disputedById và disputeReason
        SVC->>DB: Ghi notification đối tác
        DB-->>SVC: COMMIT
        SVC-->>API: Transaction DTO DISPUTED
        API-->>UI: 200 { data: transaction }
        UI-->>Buyer: Đóng băng thao tác và timer
    else [Sai quyền, lý do hoặc trạng thái]
        DB-->>SVC: Không commit thay đổi nghiệp vụ
        SVC-->>API: Ném lỗi 400, 403, 404 hoặc 409
        API-->>UI: { error: { code, message } }
        UI-->>Buyer: Hiển thị lỗi
    end
    deactivate DB
    deactivate SVC
    deactivate API

    opt [Đối tác mở giao dịch sau notification]
        Seller->>UI: Mở hoặc tải lại /transactions
        UI->>API: GET /api/transactions
        API->>SVC: listUserTransactions(partnerId)
        SVC->>DB: Đọc trạng thái Transaction
        DB-->>SVC: Transaction mới nhất
        SVC-->>API: Transaction DTO
        API-->>UI: 200 { data: transactions }
        UI-->>Seller: Hiển thị trạng thái mới
    end

    opt [GET transactions hoặc đọc trang Admin kích hoạt reconciliation]
        UI->>API: GET danh sách giao dịch
        API->>SVC: listUserTransactions() gọi reconcileExpiredTransactions()
        SVC->>DB: Chỉ quét IN_PROGRESS và kiểm tra deadline
        alt [0/2 xác nhận, đủ 7 ngày]
            SVC->>DB: AUTO_CANCELLED; mở listing(s); notification hai bên
        else [1/2 xác nhận, đủ 72 giờ]
            SVC->>DB: AUTO_COMPLETED; chốt listing(s); notification hai bên
        else [DISPUTED hoặc chưa đến hạn]
            SVC->>DB: Không thay đổi trạng thái
        end
    end

    opt [Admin hủy giao dịch treo hoặc DISPUTED]
        Admin->>UI: Chọn Hủy và nhập lý do
        UI->>API: PATCH /api/admin/transactions/[id]/cancel
        API->>SVC: cancelTransactionByAdmin()
        SVC->>DB: CANCELLED, ADMIN_CANCELLED, unlock listing(s), audit và notifications
        DB-->>SVC: COMMIT
    end
```

Không vẽ lời gọi API hoàn tất tranh chấp vì endpoint Admin chưa tồn tại; service method đã có và cần TV8 expose trước khi dùng qua UI.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

#### Hình 20.4 — State Machine hủy, tranh chấp và xử lý Transaction treo [TV6]

```mermaid
stateDiagram-v2
    [*] --> IN_PROGRESS : PurchaseRequest hoặc ExchangeOffer được chấp nhận [listing ACTIVE] / khóa tin
    IN_PROGRESS --> DISPUTED : Thành viên báo tranh chấp [reason hợp lệ] / lưu dấu vết và đóng băng
    IN_PROGRESS --> CANCELLED : Thành viên hủy [reason nếu đối tác đã xác nhận] / mở listing(s)
    IN_PROGRESS --> CANCELLED : Reconciliation [0/2 xác nhận và now >= createdAt + 7 ngày] / AUTO_CANCELLED
    IN_PROGRESS --> COMPLETED : Reconciliation [1/2 xác nhận và now >= firstConfirmedAt + 72 giờ] / AUTO_COMPLETED
    IN_PROGRESS --> COMPLETED : Hai bên xác nhận [buyerConfirmed và sellerConfirmed] / MUTUAL_CONFIRMED
    DISPUTED --> CANCELLED : Admin phân xử hủy [reason hợp lệ] / ADMIN_CANCELLED
    DISPUTED --> COMPLETED : Admin phân xử hoàn tất [reason hợp lệ] / ADMIN_COMPLETED
    COMPLETED --> [*]
    CANCELLED --> [*]
```

`DISPUTED` không tự chuyển trạng thái theo hạn 7 ngày/72 giờ. Tên trạng thái và chuyển đổi khớp state machine hiện có; việc gọi service hoàn tất Admin vẫn cần API/UI TV8.
