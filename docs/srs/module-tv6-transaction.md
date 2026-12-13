# Module TV6 — Xử lý đơn mua & Lịch sử giao dịch

> **Tác giả:** TV6 (Huy Tâm) · **Cập nhật:** Sprint 3 · **Nhóm 5 — IT3180**

## 1. Mục tiêu và phạm vi
Người bán chấp nhận hoặc từ chối yêu cầu mua. Chấp nhận thì hệ thống khóa tin đăng
và sinh một `Transaction` loại `PURCHASE`. Với giao dịch loại `EXCHANGE` do TV7 tạo,
TV6 xử lý xác nhận hoàn tất hai chiều hoặc hủy giao dịch và cập nhật trạng thái cả
hai tin đăng liên quan. Thanh toán, vận chuyển, gặp mặt nằm **ngoài hệ thống**
(Out of Scope).

## 2. Tác nhân
| Tác nhân | Vai trò |
|---|---|
| Người bán / bên nhận đề nghị | Chấp nhận / từ chối yêu cầu mua, xác nhận giao dịch, hủy giao dịch |
| Người mua / bên gửi đề nghị | Xác nhận giao dịch, hủy giao dịch |
| Hệ thống | Khóa listing, tự từ chối yêu cầu còn lại, đổi trạng thái |

## 3. Use Case
| Mã | Tên | Điều kiện trước | Kết quả |
|---|---|---|---|
| UC-TXN-01 | Chấp nhận yêu cầu mua | Người gọi là chủ listing; request `PENDING`; listing `ACTIVE` | Request `ACCEPTED`, listing `IN_TRANSACTION`, sinh Transaction `IN_PROGRESS` |
| UC-TXN-02 | Từ chối yêu cầu mua | Người gọi là chủ listing; request `PENDING` | Request `REJECTED`, listing giữ nguyên |
| UC-TXN-03 | Xem lịch sử giao dịch | Đã đăng nhập | Danh sách giao dịch mà mình là buyer hoặc seller |
| UC-TXN-04 | Xác nhận giao dịch | Là buyer hoặc seller; Transaction `IN_PROGRESS` | Bật cờ của mình; đủ 2 cờ thì `COMPLETED`; listing thành `SOLD` với `PURCHASE` hoặc cả hai listing thành `EXCHANGED` với `EXCHANGE` |
| UC-TXN-05 | Hủy giao dịch | Là buyer hoặc seller; Transaction `IN_PROGRESS` | `CANCELLED`; listing liên quan trở lại `ACTIVE` |

## 4. Quy tắc nghiệp vụ
1. Chỉ chủ listing mới được accept/reject (`403 FORBIDDEN` nếu sai người).
2. Chỉ request `PENDING` mới được accept/reject (`409 CONFLICT` nếu khác).
3. Chỉ listing `ACTIVE` mới được khóa. Một listing chỉ nằm trong tối đa 1 giao dịch `IN_TRANSACTION`.
4. Khi accept, mọi request `PENDING` khác trên cùng listing tự động `REJECTED`.
5. Mỗi `PurchaseRequest` sinh tối đa 1 `Transaction` (`UNIQUE(purchaseRequestId)`).
6. Chỉ `COMPLETED` khi `buyerConfirmed && sellerConfirmed`.
7. `COMPLETED` → listing `SOLD` với `PURCHASE`, hoặc cả hai listing `EXCHANGED` với `EXCHANGE`; set `completedAt`. `CANCELLED` → listing liên quan đang `IN_TRANSACTION` về `ACTIVE`.
8. `COMPLETED` và `CANCELLED` là trạng thái cuối.
9. Chỉ người thuộc giao dịch (buyer hoặc seller) mới được confirm/cancel.
10. Xác nhận lặp: nếu giao dịch còn `IN_PROGRESS` và cờ của người gọi đã `true`, API trả `200 OK` kèm trạng thái hiện tại và không đổi dữ liệu (idempotent). Nếu giao dịch đã `COMPLETED` hoặc `CANCELLED`, trả `409 CONFLICT`.
11. Confirm/cancel phân nhánh theo `type`: `PURCHASE` hoàn tất thì listing thành `SOLD`; `EXCHANGE` hoàn tất thì cả hai listing thành `EXCHANGED`. Hủy `EXCHANGE` mở khóa cả hai listing về `ACTIVE`.
12. Hủy giao dịch không mở lại các request đã bị `REJECTED` khi accept; người mua gửi yêu cầu mới.
13. Accept trên listing không còn `ACTIVE` (ví dụ đã bị ẩn) trả `409 CONFLICT` với thông báo rõ "Tin đăng không còn ở trạng thái ACTIVE"; request giữ `PENDING` và người bán có thể từ chối thủ công.
14. Tài khoản `LOCKED` bị chặn ở tầng xác thực (TV1). Giao dịch không bị kẹt vì bên còn lại luôn có thể Hủy. Admin hủy cưỡng bức nằm ngoài phạm vi hiện tại.

## 5. Sơ đồ
### 5.1 State Machine — Transaction
```mermaid
stateDiagram-v2
    [*] --> IN_PROGRESS: Người bán chấp nhận yêu cầu mua
    IN_PROGRESS --> COMPLETED: buyerConfirmed và sellerConfirmed
    IN_PROGRESS --> CANCELLED: Một bên hủy
    COMPLETED --> [*]
    CANCELLED --> [*]
```

### 5.2 State Machine — Listing (phần liên quan TV6)
```mermaid
stateDiagram-v2
    ACTIVE --> IN_TRANSACTION: Accept yêu cầu mua
    IN_TRANSACTION --> SOLD: PURCHASE COMPLETED
    IN_TRANSACTION --> EXCHANGED: EXCHANGE COMPLETED
    IN_TRANSACTION --> ACTIVE: Giao dịch CANCELLED
```

### 5.3 Activity Diagram — Chấp nhận yêu cầu mua
```mermaid
flowchart TD
    A["Người bán bấm Chấp nhận"] --> B{"Request tồn tại?"}
    B -- Không --> E1["404 NOT_FOUND"]
    B -- Có --> C{"Người bấm là chủ listing?"}
    C -- Không --> E2["403 FORBIDDEN"]
    C -- Có --> D{"Request đang PENDING?"}
    D -- Không --> E3["409 CONFLICT"]
    D -- Có --> F["Bắt đầu prisma.$transaction"]
    F --> G{"Khóa listing ACTIVE thành IN_TRANSACTION thành công?"}
    G -- Không --> E3
    G -- Có --> H["Request thành ACCEPTED"]
    H --> I["Các request PENDING khác thành REJECTED"]
    I --> J["Tạo Transaction IN_PROGRESS"]
    J --> K["Commit và trả 201"]
```

### 5.4 Activity Diagram — Xác nhận và hủy giao dịch
```mermaid
flowchart TD
    A["Người dùng bấm Xác nhận hoặc Hủy"] --> T["Bắt đầu prisma.$transaction"]
    T --> B{"Giao dịch tồn tại?"}
    B -- Không --> E1["404 NOT_FOUND"]
    B -- Có --> C{"Là buyer hoặc seller của giao dịch?"}
    C -- Không --> E2["403 FORBIDDEN"]
    C -- Có --> D{"Giao dịch đang IN_PROGRESS?"}
    D -- Không --> E3["409 CONFLICT"]
    D -- Có --> F{"Hành động?"}
    F -- Xác nhận --> G["updateMany bật riêng cờ người gọi, điều kiện IN_PROGRESS và cờ hiện tại false"]
    G --> G2{"count bằng 1?"}
    G2 -- Không --> E3
    G2 -- Có --> R["Đọc lại bản ghi trong cùng transaction"]
    R --> H{"buyerConfirmed và sellerConfirmed?"}
    H -- Chưa đủ --> I["Giữ IN_PROGRESS, commit và trả 200"]
    H -- Đủ --> J{"type giao dịch?"}
    J -- PURCHASE --> J1["COMPLETED, listing thành SOLD"]
    J -- EXCHANGE --> J2["COMPLETED, cả hai listing thành EXCHANGED"]
    F -- Hủy --> K1["updateMany đổi IN_PROGRESS thành CANCELLED, có điều kiện người gọi thuộc giao dịch"]
    K1 --> K2{"count bằng 1?"}
    K2 -- Không --> E3
    K2 -- Có --> K3["Listing liên quan IN_TRANSACTION thành ACTIVE, commit"]
```

## 6. Cơ chế xử lý đồng thời

### 6.1 Cơ chế chống Double-Booking
**Vấn đề:** hai request A và B cùng nhắm một listing, hai lần bấm accept gần như đồng thời.
**Giải pháp:** trong `prisma.$transaction`, khóa listing bằng một lệnh có điều kiện:
`updateMany({ where: { id, status: ACTIVE }, data: { status: IN_TRANSACTION } })`
rồi kiểm tra `count === 1`. Lệnh nào chạy trước thắng, lệnh sau có `count = 0` và trả `409`.
Lớp bảo vệ thứ hai: `UNIQUE(purchaseRequestId)` trên bảng Transaction.

```mermaid
sequenceDiagram
    participant S as Người bán
    participant API as API accept
    participant DB as SQLite
    S->>API: Accept request A
    S->>API: Accept request B (cùng listing)
    API->>DB: updateMany ACTIVE thành IN_TRANSACTION (A)
    DB-->>API: count = 1
    API->>DB: updateMany ACTIVE thành IN_TRANSACTION (B)
    DB-->>API: count = 0
    API-->>S: A: 201 Created
    API-->>S: B: 409 CONFLICT
```

### 6.2 Cơ chế an toàn cho Xác nhận và Hủy giao dịch
Hai luồng này cũng chạy trong `prisma.$transaction`:
- **Hủy:** cập nhật có điều kiện `id`, `status: IN_PROGRESS` và buyer/seller là người gọi
 để chuyển giao dịch sang `CANCELLED`; chỉ khi `count === 1` mới cập nhật listing. Với
 `EXCHANGE`, cả hai listing phải tồn tại và đang bị khóa; mọi lỗi cập nhật listing làm
 rollback cả thay đổi trạng thái giao dịch.
- **Xác nhận:** cập nhật có điều kiện `id`, `status: IN_PROGRESS`, vai trò người gọi và cờ
 xác nhận của họ đang `false`; chỉ ghi cờ của chính người gọi. Nếu không cập nhật được,
 đọc trạng thái mới để trả thành công idempotent khi người gọi đã xác nhận, hoặc trả
 `409 CONFLICT` khi giao dịch đã đổi trạng thái. Sau khi cập nhật được cờ, đọc lại giao
 dịch trong cùng transaction; chỉ khi cả hai cờ là `true` mới chuyển các listing bằng
 điều kiện `IN_TRANSACTION`, rồi chuyển giao dịch sang `COMPLETED` với điều kiện cả hai
 cờ vẫn `true`.
- **Kết quả:** các lần cập nhật trạng thái dùng compare-and-set (`updateMany` + kiểm tra
 `count`), vì vậy một thao tác cạnh tranh không thể ghi đè cờ của bên kia hoặc chuyển
 giao dịch đã kết thúc sang trạng thái khác. Thao tác thua điều kiện hoặc gặp lỗi tranh
 chấp transaction Prisma (`P2034`, `P1008`, `P2028`) nhận `409 CONFLICT`.
- **Thứ tự thao tác:** cập nhật có điều kiện được thực hiện trước khi đọc lại trạng thái;
 không ghi các cờ buyer/seller dựa trên một bản đọc cũ.

## 7. Danh sách API
| Method | Endpoint | Mô tả | Lỗi thường gặp |
|---|---|---|---|
| POST | `/api/purchase-requests/[id]/accept` | Chấp nhận | 401, 403, 404, 409 |
| POST | `/api/purchase-requests/[id]/reject` | Từ chối | 401, 403, 404, 409 |
| GET | `/api/transactions` | Lịch sử giao dịch; hỗ trợ lọc tùy chọn `type` và `status` | 400, 401 |
| PATCH | `/api/transactions/[id]/confirm` | Xác nhận | 401, 403, 404, 409 |
| PATCH | `/api/transactions/[id]/cancel` | Hủy | 401, 403, 404, 409 |

## 8. Phụ thuộc module khác
- TV5 tạo `PurchaseRequest` (có `offeredPrice`, `0` nghĩa là giá niêm yết). Khi tạo yêu cầu mua, TV5 phải kiểm tra listing còn `ACTIVE` một cách an toàn (trong transaction) để không sinh request `PENDING` mồ côi trên tin đã `IN_TRANSACTION`.
- TV7 tạo Transaction `EXCHANGE`; TV6 xử lý confirm/cancel theo loại giao dịch và cập nhật
  trạng thái cả hai listing liên quan.
- TV3: listing `IN_TRANSACTION` không được sửa (`isListingEditable`).
- TV1: cung cấp người dùng đang đăng nhập (từ phiên) để xác định người bán / người mua.

## 9. Bổ sung Sprint 3 — UC-F06-04: Thông báo và lọc lịch sử giao dịch

### 9.1 Mục tiêu và luồng nghiệp vụ

Người mua và người bán nhận thông báo khi yêu cầu mua hoặc giao dịch thay đổi trạng thái;
người dùng có thể lọc lịch sử theo loại và trạng thái. Các bản ghi thông báo được tạo
trong cùng `prisma.$transaction` với thay đổi nghiệp vụ, nên hoặc cùng commit hoặc cùng
rollback.

| Sự kiện | Người nhận | Loại thông báo | Điều hướng |
|---|---|---|---|
| Người bán chấp nhận yêu cầu mua | Buyer được chọn | `PURCHASE_REQUEST_ACCEPTED` | `/transactions` |
| Các yêu cầu `PENDING` cạnh tranh bị tự động từ chối khi accept | Buyer của từng yêu cầu bị từ chối | `PURCHASE_REQUEST_REJECTED` | `/buyer/requests` |
| Người bán từ chối yêu cầu mua | Buyer của yêu cầu | `PURCHASE_REQUEST_REJECTED` | `/buyer/requests` |
| Một bên xác nhận nhưng giao dịch chưa hoàn tất | Đối tác của người xác nhận | `TRANSACTION_CONFIRMED_BY_PARTNER` | `/transactions` |
| Bên thứ hai xác nhận và giao dịch hoàn tất | Cả buyer và seller | `TRANSACTION_COMPLETED` | `/transactions` |
| Buyer hoặc seller hủy giao dịch | Đối tác của người hủy | `TRANSACTION_CANCELLED` | `/transactions` |

Confirm lặp khi giao dịch vẫn `IN_PROGRESS` giữ tính idempotent và không phát sinh
thông báo trùng. Khi hoàn tất, chỉ phát thông báo hoàn tất cho hai bên; khi hủy,
chỉ đối tác nhận thông báo.

### 9.2 Bộ lọc lịch sử

`GET /api/transactions` hỗ trợ các query tùy chọn:

| Tham số | Giá trị hợp lệ | Ý nghĩa |
|---|---|---|
| `type` | `PURCHASE`, `EXCHANGE` | Lọc loại giao dịch |
| `status` | `IN_PROGRESS`, `COMPLETED`, `CANCELLED` | Lọc trạng thái |

Khi truyền đồng thời `type` và `status`, API áp dụng cả hai điều kiện trên phạm vi giao
dịch của người dùng đang đăng nhập (người dùng là buyer hoặc seller). Giá trị không hợp
lệ trả `400 VALIDATION_ERROR`; chưa đăng nhập trả `401 UNAUTHENTICATED`. Bộ lọc được
hiển thị tại `/transactions` và alias `/my-transactions`, cho phép kết hợp loại và trạng
thái với lựa chọn vai trò buyer/seller trên giao diện.

### 9.3 Use case và kiểm thử

- **Use case:** `UC-F06-04` — Theo dõi thông báo trạng thái và lọc lịch sử giao dịch.
- **Tiêu chí chấp nhận:** accept/reject và auto-reject thông báo đúng buyer; confirm một
  bên thông báo đối tác; confirm đủ hai bên thông báo cả hai; cancel thông báo đối tác;
  lọc `type`/`status` kết hợp đúng phạm vi người dùng; query không hợp lệ trả lỗi 400.
- **Kiểm thử:** `tests/transaction.test.ts`, nhóm Sprint 3 — thông báo và lọc giao dịch.