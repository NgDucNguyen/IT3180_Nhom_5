# Use Case: Gửi yêu cầu mua

## 1. Thông tin chung

- **Mã Use Case:** UC-15.
- **Mức quan trọng:** Cao.
- **Tác nhân chính:** Người mua, là thành viên `USER` hoặc `SELLER` đang `ACTIVE`.
- **Tác nhân phụ:** Người bán, nhận thông báo khi có yêu cầu mới đủ điều kiện phát thông báo.
- **Sự kiện kích hoạt:** Người mua chọn gửi yêu cầu tại tin đăng hoặc gửi lại từ danh sách yêu cầu.
- **Phụ trách:** TV5; đối chiếu mã cũ `UC-F05-01` trong [SRS TV5 lưu trữ](../../../_archive-sprint3/srs/module-tv5-purchase.md).
- **Mã nguồn:** [service](../../../../src/features/purchase/service.ts), [validation](../../../../src/features/purchase/validation.ts), [form](../../../../src/features/purchase/components/PurchaseRequestForm.tsx), [test](../../../../tests/purchase.test.ts).

## 2. Mô tả ngắn gọn

Người mua gửi đề nghị mua một tin đăng đang mở bán, theo giá niêm yết hoặc giá thương lượng.
Hệ thống tạo `PurchaseRequest` ở trạng thái `PENDING` và thông báo người bán theo chính sách chống spam.
Đây là yêu cầu mua, chưa phải giao dịch; chấp nhận/từ chối và tạo `Transaction` thuộc TV6.

## 3. Tiền điều kiện

- Có phiên JWT hợp lệ trong cookie httpOnly; tài khoản đang `ACTIVE`, không phải `ADMIN`.
- Tin đăng tồn tại, `status = ACTIVE`, người mua không phải chủ tin.
- Tài khoản chủ tin đang `ACTIVE`; tin còn `ACTIVE` không đủ điều kiện nếu chủ tin bị `LOCKED`.
- Không còn yêu cầu `PENDING` chưa hết hạn của cùng `buyerId` trên cùng `listingId`.
  Nếu có yêu cầu quá hạn bảy ngày, hệ thống đối soát trong transaction trước khi kiểm tra trùng.

## 4. Luồng sự kiện cơ sở (Gửi yêu cầu theo giá niêm yết)

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Người mua | Chọn gửi yêu cầu trên thiết bị muốn mua. |
| 2 | Hệ thống | Hiển thị form với tên thiết bị, giá niêm yết, lựa chọn giá và lời nhắn. |
| 3 | Người mua | Chọn giá niêm yết hoặc nhập giá thương lượng, nhập lời nhắn tùy chọn, xác nhận gửi. |
| 4 | Hệ thống | Thực hiện S-1: kiểm tra nguồn gửi, phiên, dữ liệu, quyền và tin đăng. |
| 5 | Hệ thống | Thực hiện S-2: tuần tự hóa ghi, đối soát hết hạn, kiểm tra trùng, tạo yêu cầu và thông báo nguyên tử. |
| 6 | Hệ thống | Trả `201 { data: PurchaseRequestDTO }`, form hiện thành công; khi dùng modal, callback đóng modal và làm mới trang. |

## 5. Các luồng con

**S-1: Kiểm tra điều kiện gửi**

1. Route gọi `assertSameOrigin`, `requireUser`, `parseCreatePurchaseRequestInput`.
2. Dữ liệu hợp lệ: `listingId` không rỗng; `offeredPrice` là số nguyên 0..2.147.483.647; `message` tối đa 500 ký tự trước trim.
3. Service kiểm tra lại người mua tồn tại, `ACTIVE`, không phải `ADMIN`; tin tồn tại, khác chủ và `ACTIVE`; chủ tin cũng phải `ACTIVE`.
4. Nếu giá dương thấp hơn 10% giá niêm yết, form cảnh báo trước khi gửi; đây **không phải** điều kiện từ chối ở API.

**S-2: Ghi yêu cầu và thông báo**

1. `runPurchaseWrite` xếp hàng trong tiến trình Node.js và mở transaction SQLite Serializable.
   Việc kiểm tra người mua/tin ở S-1 phía service cũng nằm trong transaction này.
2. `expirePurchaseRequests` chuyển các yêu cầu `PENDING` của cùng cặp đã đủ bảy ngày sang `CANCELLED`, thông báo hai bên.
3. Kiểm tra yêu cầu `PENDING` còn lại; nếu có, từ chối `409 CONFLICT`.
4. Giá 0 được thay bằng giá niêm yết tại thời điểm truy vấn; giá dương giữ giá đề nghị.
5. Tạo yêu cầu `PENDING`, lấy `buyerId` từ phiên; bỏ qua `buyerId`/`status` do client tự gửi.
6. Nếu cặp người mua/tin đã có yêu cầu được tạo trong 60 giây vừa qua, gộp thông báo bằng cách không phát thêm;
   ngược lại gọi `createNotification` với `PURCHASE_REQUEST_RECEIVED`, người nhận là chủ tin, link `/transactions`.
7. Commit; lỗi ghi thông báo hoàn tác toàn bộ transaction, gồm cả đối soát ở bước 2.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 3a | Bước 3 | Người mua đóng modal | Không gửi POST, không tạo dữ liệu | Kết thúc UC |
| 3b | Bước 3 | Giá dương dưới 10% giá niêm yết | Hiện cảnh báo; vẫn cho thương lượng khi giá đúng miền số nguyên | Bước 3 |
| 4a | Bước 4 | JSON, giá, mã tin hoặc lời nhắn sai | `400 VALIDATION_ERROR`; form hiển thị lỗi, giữ dữ liệu | Bước 3 |
| 4b | Bước 4 | Thiếu phiên/phiên hết hạn | API `401 UNAUTHENTICATED`; form chuyển `/login` | Kết thúc UC |
| 4c | Bước 4 | ADMIN, tài khoản bị khóa, tự mua hoặc sai nguồn | `403 FORBIDDEN`; không tạo yêu cầu | Kết thúc UC |
| 4d | Bước 4 | Tin không tồn tại / không còn ACTIVE | Lần lượt `404 NOT_FOUND` / `409 CONFLICT` | Bước 3 hoặc kết thúc |
| 4e | Bước 4 | Chủ tin bị LOCKED dù tin vẫn ACTIVE | `409 CONFLICT`; không tạo yêu cầu hoặc thông báo | Kết thúc UC |
| 5a | Bước 5 | Có PENDING chưa hết hạn hoặc hai lần gửi đồng thời | Chỉ một lần tạo thành công; lần sau `409 CONFLICT` trong tiến trình local | Bước 3 |
| 5b | Bước 5 | Có yêu cầu đã hết hạn | Tự hủy yêu cầu cũ và xét tạo bản ghi mới trong cùng transaction | Tiếp tục bước 5 |
| 5c | Bước 5 | Gửi lại trong cửa sổ chống spam | Vẫn tạo yêu cầu hợp lệ; không phát thêm thông báo nhận yêu cầu | Bước 6 |
| 5d | Bước 5 | Lỗi ghi DB/thông báo | Rollback, trả lỗi máy chủ; không báo gửi thành công | Bước 3 |
| 6a | Bước 6 | Mất kết nối/không nhận được phản hồi | Form mở lại nút khi fetch kết thúc lỗi và giữ dữ liệu; tải danh sách kiểm tra trước khi gửi lại | UC-16 |

Không có timeout chủ động bằng bộ đếm ở form. Mất phản hồi không chứng minh DB chưa commit;
không tự báo thất bại đồng nghĩa không tồn tại yêu cầu.

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | Cookie phiên | Danh tính người mua | Có | Phiên hợp lệ, tài khoản ACTIVE, không ADMIN | Cookie httpOnly; không ghi giá trị JWT vào tài liệu |
| 2 | `listingId` | Mã tin muốn mua | Có | Chuỗi trim không rỗng, tin tồn tại/ACTIVE, khác chủ | `listing-demo-id` |
| 3 | `offeredPrice` | Giá đề nghị, VND | Có | Number nguyên 0..2.147.483.647; không ép chuỗi/null/boolean | `0` hoặc `10500000` |
| 4 | `message` | Lời nhắn | Không | Chuỗi tối đa 500 ký tự trước trim; null/bỏ trống hợp lệ | `Có thể xem máy tối nay không?` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `data.id`, `listingId`, `buyerId` | Định danh yêu cầu, tin, người mua của phiên | JSON string | `request-demo-id` |
| 2 | `data.status` | Trạng thái mới | JSON string / StatusBadge | `PENDING` |
| 3 | `data.offeredPrice` | Giá đã giải nghĩa | JSON number / PriceText | `11000000` nếu gửi 0 và tin giá 11 triệu |
| 4 | `data.message` | Lời nhắn đã trim | String hoặc null | `Muốn mua thiết bị` |
| 5 | `data.createdAt`, `updatedAt` | Thời điểm ghi | Chuỗi ngày giờ ISO qua API | `2026-12-13T10:00:00.000Z` |
| 6 | `data.listing`, `buyer`, `transaction` | Tin, người bán, người mua được select; chưa có giao dịch | JSON DTO; transaction null | `transaction: null` |
| 7 | `error.code`, `error.message` | Phản hồi lỗi thay cho data | JSON chuẩn `{ error }` | `CONFLICT` |

DTO không chứa passwordHash. `buyer.phone` trả `null` với yêu cầu `PENDING` hoặc `REJECTED`, kể cả DTO sau POST.
Không thay đổi số điện thoại gốc trong DB. API dùng Cache-Control no-store; hợp đồng chi tiết dựa trên `PURCHASE_REQUEST_SELECT`.

## 9. Hậu điều kiện

- **Thành công:** có yêu cầu mới `PENDING`; Listing không bị khóa và chưa có Transaction mới.
  Thông báo người bán được tạo nếu không bị gộp trong cửa sổ 60 giây.
- **Thất bại nghiệp vụ/DB:** transaction đang thực thi được rollback, không tạo yêu cầu thành công một phần;
  thao tác đã commit trước đó của bên khác được giữ nguyên. Đóng form không gửi request thì DB không đổi.
- **Mất phản hồi:** trạng thái commit chưa xác định ở client; phải kiểm tra UC-16.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| US-15.1 | Người mua | Là người mua, tôi muốn gửi yêu cầu theo giá niêm yết hoặc thương lượng để người bán xem xét. | Cao - khởi đầu mua bán | Ngưỡng 10% chỉ cảnh báo; local một tiến trình. TV2 phụ trách ràng buộc DB nếu mở rộng đa tiến trình. |
| US-15.2 | Người mua | Là người mua, tôi muốn gửi lại sau khi yêu cầu cũ kết thúc mà không làm spam người bán. | Trung bình - tiếp tục thương lượng | Không mở lại bản ghi cuối; gộp thông báo 60 giây, không cấm gửi lại hợp lệ. |

### 10.2. Acceptance Criteria

#### User Story ID: `US-15.1`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| AC-15.1.1 | Happy Path | Thành viên ACTIVE, tin ACTIVE khác chủ, không trùng | Gửi giá 0 và lời nhắn hợp lệ | 201, một PENDING của phiên, giá bằng niêm yết; Listing giữ ACTIVE; phát thông báo theo cửa sổ |
| AC-15.1.2 | Alternative | Chọn giá thương lượng | Nhập giá nguyên dương hoặc giá 0 | Giá dương được giữ; 0 theo niêm yết; dưới 10% có cảnh báo UI; đóng modal không tạo yêu cầu |
| AC-15.1.3 | Exception | Đầu vào sai hoặc sai quyền/tin | Gọi POST | Đúng 400/401/403/404; ADMIN bị chặn cả khi gọi service trực tiếp; không tạo thông báo nhận yêu cầu |
| AC-15.1.4 | Timeout | Mạng lỗi hoặc phiên hết hạn | Gửi form | Khi fetch kết thúc lỗi, mở lại nút, giữ nội dung, báo lỗi; 401 chuyển login; kiểm tra danh sách vì commit có thể đã xảy ra |
| AC-15.1.5 | Conflict | Hai hoặc ba POST cùng buyer/listing trong tiến trình local | Gửi đồng thời | Đúng một 201, các lần sau 409, một PENDING và một thông báo; tin không ACTIVE cũng trả 409 |

#### User Story ID: `US-15.2`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| AC-15.2.1 | Alternative | Yêu cầu cũ CANCELLED/REJECTED hoặc đủ bảy ngày, tin ACTIVE | Gửi lại nhiều lần sau mỗi lần hủy | Tạo ID mới, không hồi sinh ID cũ; thông báo cùng cặp được hạn chế trong 60 giây; lỗi thông báo rollback transaction |

Truy vết hiện có: TC-F05-01-* và TC-F05-04-* cùng TC-15.1.2-1, TC-15.1.3-1,
TC-15.1.5-1, TC-15.2.1-1 trong tests/purchase.test.ts. AC về UI/mất mạng cần kiểm thử tay,
không tự suy ra Pass từ kiểm thử API. Chính sách deadline đầy đủ xem [UC-16](../UC-16-xem-va-huy-yeu-cau-mua/dac-ta.md).

Kết quả chạy bổ sung 13/12/2026: các ca UI/mạng đã được thực thi bằng Chrome headless.
TC-15.1.2-4 **Fail ở modal chi tiết của TV4**, trong khi form gửi lại của TV5 cảnh báo đúng;
AC về cảnh báo vẫn giữ nguyên kỳ vọng, không được coi đã nghiệm thu toàn bộ.
Xem [báo cáo và ảnh](../../../03-kiemthu/use-cases/UC-15-gui-yeu-cau-mua/evidence/test-execution.md).

## 11. Các sơ đồ phân tích của Use Case

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

#### Hình 15.1 - Hoạt động gửi yêu cầu mua [TV5]

```mermaid
flowchart TD
    subgraph Buyer["Người mua"]
        Start((" ")) --> A1["1. Chọn gửi yêu cầu"]
        A3["3. Chọn giá, nhập lời nhắn"] --> D0{"Xác nhận gửi?"}
        A6["Nhận kết quả hoặc kiểm tra lại danh sách"] --> Finish(((" ")))
    end
    subgraph System["Hệ thống Elade"]
        A1 --> S2["2. Hiển thị form và giá niêm yết"]
        S2 --> A3
        D0 -->|"[Đóng form]"| M{"Hợp luồng kết quả"}
        D0 -->|"[Gửi]"| S4["4. Kiểm tra nguồn, phiên, dữ liệu và quyền"]
        S4 --> D1{"Đủ điều kiện?"}
        D1 -->|"[Không hợp lệ]"| E1["Trả 400, 401, 403, 404 hoặc 409"]
        D1 -->|"[Hợp lệ]"| S5["5. Xếp hàng ghi và mở transaction"]
        S5 --> S51["Đối soát yêu cầu đủ bảy ngày và kiểm tra trùng"]
        S51 --> D2{"Còn PENDING trùng?"}
        D2 -->|"[Có]"| E2["Rollback và trả 409 CONFLICT"]
        D2 -->|"[Không]"| S52["Tạo yêu cầu PENDING và thông báo theo cửa sổ 60 giây"]
        S52 --> D3{"Ghi thành công?"}
        D3 -->|"[Không]"| E3["Rollback và trả lỗi DB hoặc thông báo"]
        D3 -->|"[Có]"| S6["6. Commit và trả 201 cùng DTO"]
        E1 --> M
        E2 --> M
        E3 --> M
        S6 --> M
        M --> A6
    end
    style Start fill:#111,stroke:#111
    style Finish fill:#111,stroke:#111
```

Các hành động đánh số khớp mục 4. Lỗi kết nối ở bước 6 yêu cầu kiểm tra lại danh sách;
không suy diễn rollback từ việc trình duyệt chưa nhận phản hồi.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

#### Hình 15.2 - Thành phần và thực thể tham gia gửi yêu cầu [TV5]

```mermaid
classDiagram
    class PurchaseRequestForm {
        <<boundary>>
        +handleSubmit(event) Promise
    }
    class PurchaseRequestsRoute {
        <<controller>>
        +POST(request) Promise
    }
    class PurchaseService {
        <<service>>
        +createPurchaseRequest(buyerId, rawInput) Promise
        -expirePurchaseRequests(tx, scope, now) Promise
    }
    class PurchaseWrite {
        <<service>>
        +runPurchaseWrite(operation) Promise
    }
    class NotificationHelper {
        <<service>>
        +createNotification(input, tx) Promise
    }
    class PrismaClient {
        <<DAM>>
    }
    class SQLite {
        <<storage>>
    }
    class User {
        +String id
        +String role
        +String status
    }
    class Listing {
        +String id
        +Int price
        +String status
    }
    class PurchaseRequest {
        +String id
        +Int offeredPrice
        +String message
        +String status
        +DateTime createdAt
    }
    class Notification {
        +String id
        +String type
        +Boolean isRead
    }
    PurchaseRequestForm ..> PurchaseRequestsRoute : POST JSON
    PurchaseRequestsRoute ..> PurchaseService : ủy thác
    PurchaseService ..> PurchaseWrite : điều phối ghi
    PurchaseWrite ..> PrismaClient : transaction
    PurchaseService ..> NotificationHelper : phát thông báo
    NotificationHelper ..> PrismaClient : cùng transaction
    PrismaClient ..> SQLite : lưu trữ
    User "1" --> "0..*" Listing : sở hữu
    User "1" --> "0..*" PurchaseRequest : gửi
    Listing "1" --> "0..*" PurchaseRequest : nhận
    User "1" --> "0..*" Notification : nhận
    PurchaseService ..> PurchaseRequest : tạo và đối soát
```

Các lớp boundary/controller/service là mô hình hóa component hoặc module hàm có thật,
không khẳng định mã nguồn khai báo class TypeScript tương ứng. Các thuộc tính là tập con phân tích;
`message` có thể null, không có khóa ngoại trực tiếp từ Notification tới PurchaseRequest.

### 11.3. Sơ đồ Tuần tự (Sequence Diagram)

#### Hình 15.3 - Gửi yêu cầu, kiểm tra trùng và commit nguyên tử [TV5]

```mermaid
sequenceDiagram
    autonumber
    actor Buyer as Người mua
    participant UI as "form:PurchaseRequestForm"
    participant API as "route:PurchaseRequestsRoute"
    participant SVC as "service:PurchaseService"
    participant W as "writer:PurchaseWrite"
    participant N as "helper:NotificationHelper"
    participant P as "prisma:PrismaClient"
    participant DB as ":SQLite"
    Buyer->>UI: Chọn tin, nhập giá và xác nhận
    UI->>API: POST /api/purchase-requests
    activate API
    API->>API: assertSameOrigin, requireUser, parseCreatePurchaseRequestInput
    alt [Nguồn, phiên hoặc đầu vào sai]
        API-->>UI: 400, 401 hoặc 403
        UI-->>Buyer: Hiện lỗi hoặc chuyển login
    else [Qua kiểm tra route]
        API->>SVC: createPurchaseRequest(user.id, input)
        activate SVC
        SVC->>W: runPurchaseWrite(operation)
        activate W
        W->>P: $transaction(operation, Serializable)
        P->>DB: BEGIN và truy vấn người mua, tin đăng
        DB-->>P: Dữ liệu hiện tại
        P-->>SVC: Kết quả qua transaction client
        alt [ADMIN, khóa tài khoản, tự mua hoặc tin không hợp lệ]
            SVC-->>W: PurchaseError 403, 404 hoặc 409
        else [Đủ điều kiện nghiệp vụ]
            SVC->>SVC: expirePurchaseRequests(tx, scope, now)
            Note over SVC,N: Hết hạn nếu có: cập nhật và thông báo hai bên trong cùng tx
            SVC->>P: purchaseRequest.findFirst(PENDING cùng cặp)
            P-->>SVC: Yêu cầu trùng hoặc null
            alt [Còn yêu cầu PENDING]
                SVC-->>W: PurchaseError 409 CONFLICT
            else [Không trùng]
                SVC->>P: purchaseRequest.create(PENDING, resolvedPrice)
                P->>DB: Ghi yêu cầu mua
                DB-->>P: Bản ghi mới
                P-->>SVC: PurchaseRequestDTO
                opt [Không có yêu cầu cùng cặp được tạo trong 60 giây]
                    SVC->>N: createNotification(sellerId, RECEIVED, tx)
                    N->>P: notification.create(data)
                    P->>DB: Ghi thông báo
                    DB-->>P: Hoàn tất ghi hoặc lỗi
                    P-->>N: Kết quả ghi
                    N-->>SVC: Hoàn tất hoặc ném lỗi
                end
                SVC-->>W: DTO hoặc lỗi ghi
            end
        end
        alt [Callback hoàn tất không lỗi]
            W->>P: Hoàn tất callback để commit
            P->>DB: COMMIT
            W-->>SVC: DTO
            SVC-->>API: DTO
            API-->>UI: 201 data
            UI-->>Buyer: Hiển thị gửi thành công
        else [Callback lỗi hoặc xung đột DB]
            P->>DB: ROLLBACK
            W-->>SVC: Lỗi nghiệp vụ hoặc lỗi DB
            SVC-->>API: Ném lỗi
            API-->>UI: error code và message
            UI-->>Buyer: Giữ dữ liệu và thông báo lỗi
        end
        deactivate W
        deactivate SVC
    end
    deactivate API
```

Luồng giao dịch được trình bày ở mức trách nhiệm; COMMIT/ROLLBACK do Prisma điều khiển,
không phải SQL thô do feature gọi. Các nhánh lỗi không có đường trả thành công.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

#### Hình 15.4 - Vòng đời PurchaseRequest và ranh giới TV5/TV6 [TV5]

```mermaid
stateDiagram-v2
    [*] --> PENDING : Gửi yêu cầu [thành viên hợp lệ, tin ACTIVE, không trùng] / tạo bản ghi
    PENDING --> CANCELLED : Người mua hủy [đúng chủ] / thông báo theo cửa sổ
    PENDING --> CANCELLED : Đối soát [đủ bảy ngày] / thông báo hai bên
    PENDING --> ACCEPTED : Người bán chấp nhận [TV6 kiểm tra hợp lệ] / tạo Transaction
    PENDING --> REJECTED : Người bán từ chối hoặc luồng đóng yêu cầu [đủ điều kiện] / giữ trạng thái cuối
    ACCEPTED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
```

Gửi lại tạo thực thể mới, không chuyển CANCELLED/REJECTED về PENDING.
Chuyển ACCEPTED/REJECTED được tham chiếu để mô tả vòng đời, không phải API mới do TV5 sở hữu.
