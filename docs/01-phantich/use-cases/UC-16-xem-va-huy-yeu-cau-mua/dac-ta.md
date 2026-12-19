# Use Case: Xem và hủy yêu cầu mua

## 1. Thông tin chung

- **Mã Use Case:** UC-16.
- **Mức quan trọng:** Cao.
- **Tác nhân chính:** Người mua, là thành viên `USER`/`SELLER` đang `ACTIVE`.
- **Tác nhân phụ:** Người bán, nhận thông báo hủy hoặc hết hạn theo chính sách.
- **Sự kiện kích hoạt:** Người mua mở danh sách, thay bộ lọc/trang hoặc xác nhận hủy yêu cầu.
- **Phụ trách:** TV5; tổng hợp chức năng cũ `UC-F05-02` và `UC-F05-03`.
- **Mã nguồn:** [page](../../../../src/app/buyer/requests/page.tsx), [view](../../../../src/features/purchase/components/BuyerRequestsView.tsx), [service](../../../../src/features/purchase/service.ts), [test](../../../../tests/purchase.test.ts).

## 2. Mô tả ngắn gọn

Người mua theo dõi các yêu cầu của mình, lọc theo trạng thái và chuyển trang.
Người mua có thể hủy yêu cầu còn `PENDING`; hệ thống đối soát yêu cầu quá hạn khi đọc danh sách.
Luồng không chấp nhận/từ chối yêu cầu của người bán, không hủy Transaction đã phát sinh.

## 3. Tiền điều kiện

- Có phiên hợp lệ, tài khoản đang ACTIVE; trang người mua không dành cho ADMIN.
- Xem danh sách không yêu cầu phải có dữ liệu trước; kết quả rỗng là hợp lệ.
- Khi hủy, yêu cầu phải tồn tại, thuộc người mua hiện tại và còn PENDING tại thời điểm cập nhật.

## 4. Luồng sự kiện cơ sở (Xem danh sách rồi hủy một yêu cầu)

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Người mua | Truy cập `/buyer/requests`, chọn trạng thái hoặc trang cần xem. |
| 2 | Hệ thống | Kiểm tra phiên/quyền, đọc tham số bằng `parsePurchaseRequestFilters`. |
| 3 | Hệ thống | Thực hiện S-1: đối soát hết hạn theo phạm vi người mua rồi lấy danh sách và tổng số. |
| 4 | Hệ thống | Hiển thị tin, người bán, giá đề nghị/niêm yết, lời nhắn, huy hiệu trạng thái và phân trang. |
| 5 | Người mua | Chọn hủy một yêu cầu PENDING trong danh sách. |
| 6 | Hệ thống | Mở hộp thoại xác nhận, nêu rõ yêu cầu sẽ chuyển sang đã hủy. |
| 7 | Người mua | Xác nhận hủy. |
| 8 | Hệ thống | Thực hiện S-2: xác thực lại, kiểm tra quyền/trạng thái và hủy nguyên tử. |
| 9 | Hệ thống | Trả 200, thông báo đã hủy, đóng hộp thoại và tải lại cả danh sách/tổng số; điều chỉnh trang nếu cần. |

## 5. Các luồng con

**S-1: Đối soát và truy vấn danh sách**

1. Server Component lấy phiên bằng `getCurrentUser`, gọi trực tiếp `getBuyerPurchaseRequests(user.id, filters)`;
   không tự HTTP GET tới API của chính ứng dụng.
2. Trong transaction ghi riêng, tìm các yêu cầu của người mua có PENDING và `createdAt <= now - 604800000 ms`.
3. Cập nhật có điều kiện từng bản ghi sang CANCELLED; chỉ khi cập nhật một dòng thành công mới thông báo hai bên.
   Người mua nhận link `/buyer/requests`, người bán `/transactions`, type PURCHASE_REQUEST_CANCELLED.
4. Không đổi Listing, không chạm trạng thái cuối. Nếu thông báo lỗi, rollback phần đối soát và không trả danh sách thành công.
5. Truy vấn count và items cùng điều kiện buyerId/status, sắp xếp createdAt giảm dần, rồi id giảm dần; dùng select DTO.
6. Route GET `/api/purchase-requests` cung cấp cùng truy vấn phân trang cho hộp gửi. Tham số buyerId/mine không thay danh tính phiên.
   `box=received` gọi `getPurchaseRequestPage(user.id, "received", filters)`, đối soát theo chủ tin và trả cùng cấu trúc phân trang.
   Phạm vi hộp nhận là `listing.sellerId = user.id`; hộp gửi là `buyerId = user.id`, không theo ID tự truyền từ client.
   `listPurchaseRequests(userId, box)` vẫn trả mảng cho nơi gọi service trực tiếp của TV6; không nhầm hợp đồng này với API GET.

**S-2: Hủy yêu cầu mua**

1. PATCH `/api/purchase-requests/[id]/cancel` kiểm tra Same-Origin, `requireUser` và lấy id từ params Promise.
2. `runPurchaseWrite` mở transaction; `cancelPurchaseRequest` kiểm tra tồn tại và buyerId.
3. Dùng `assertPurchaseRequestTransition` và `updateMany` với id, buyerId, status PENDING.
   Count khác 1 hoặc trạng thái cuối trả 409, không ghi đè phản hồi của người bán.
4. Nếu chưa có yêu cầu khác cùng buyer/listing CANCELLED với updatedAt trong 60 giây, phát thông báo hủy cho chủ tin.
   Gộp thông báo không thay kết quả hủy. Lỗi thông báo rollback trạng thái hủy.
5. Commit, trả DTO yêu cầu CANCELLED. Không xóa yêu cầu và không đổi Listing/Transaction.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 2a | Bước 2 | Guest hoặc tài khoản LOCKED ở page | Chuyển `/login`; API tương ứng trả 401 hoặc 403 | Kết thúc UC |
| 2b | Bước 2 | ADMIN vào page | Hiện thông báo dành cho quản trị, liên kết `/admin`; không chạy truy vấn danh sách mua | Kết thúc UC |
| 2c | Bước 2 | Status không hợp lệ hoặc page/skip tràn số an toàn | Page hiện ErrorState và liên kết xóa bộ lọc; API trả 400 VALIDATION_ERROR | Bước 1 |
| 3a | Bước 3 | Có yêu cầu chờ đủ bảy ngày | Tự hủy có điều kiện và thông báo hai bên một lần | Bước 4 |
| 3b | Bước 3 | Đối soát gặp lỗi DB/thông báo | Rollback transaction đối soát; không trình bày dữ liệu như đã thành công | Kết thúc UC |
| 4a | Bước 4 | Danh sách rỗng | Hiện EmptyState và lối khám phá/xóa bộ lọc | Bước 1 hoặc kết thúc |
| 4b | Bước 4 | Trang vượt tổng trang sau khi dữ liệu đổi | Page chuyển về trang cuối hợp lệ, giữ status/limit; API có thể trả items rỗng | Bước 1 |
| 6a | Bước 6 | Người mua đóng hoặc hủy bỏ hộp thoại | Không gửi PATCH, trạng thái giữ nguyên | Bước 4 |
| 8a | Bước 8 | Phiên hết hạn, khóa tài khoản hoặc sai nguồn | 401/403; UI chuyển login khi 401, còn lại hiện lỗi | Kết thúc UC hoặc bước 4 |
| 8b | Bước 8 | ID không tồn tại / không thuộc người mua | 404 NOT_FOUND / 403 FORBIDDEN | Bước 4 |
| 8c | Bước 8 | Người bán vừa chấp nhận/từ chối hoặc yêu cầu đã hủy | 409 CONFLICT; không sửa trạng thái cuối; UI đóng hộp thoại và refresh | Bước 1 |
| 8d | Bước 8 | Lỗi ghi thông báo/DB | Rollback, trả lỗi máy chủ, UI báo lỗi | Bước 4 |
| 9a | Bước 9 | Mất phản hồi kết nối | Kết thúc trạng thái chờ khi fetch lỗi, giữ lỗi rõ ràng; tải lại để xác nhận DB | Bước 1 |

Không giả định API GET và page có cùng mã HTTP cho lỗi hiển thị. Các nhánh page dùng redirect/ErrorState;
không bịa alias `/my-requests` vì đường dẫn này không còn page trong bản code được đối chiếu.

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | Phiên | Danh tính người xem/người hủy | Có | Cookie JWT hợp lệ, tài khoản ACTIVE | Không nhận buyerId từ client làm quyền truy cập |
| 2 | `status` | Bộ lọc yêu cầu | Không | PENDING, ACCEPTED, REJECTED, CANCELLED; bỏ qua để lấy tất cả | `PENDING` |
| 3 | `page`, `limit` | Phân trang | Không | Mặc định 1/20; chuẩn hóa bằng getPagination, giới hạn limit 100, kiểm tra số an toàn | `page=2&limit=5` |
| 4 | `box` | Chế độ API | Không | sent mặc định hoặc received; received tương thích TV6 | `sent` |
| 5 | `[id]` | Yêu cầu cần hủy | Có khi hủy | Tồn tại và thuộc phiên, còn PENDING | `request-demo-id` |

Giá trị page/limit dương được floor; không hợp lệ/không dương dùng mặc định helper.
Riêng số dương dưới 1 được module sửa page về 1, limit về 20; số trang tràn số an toàn trả 400.
PATCH không cần body hay buyerId.

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `items` | Yêu cầu của người mua, gồm tin/người bán, buyer, transaction được select | Mảng DTO / thẻ yêu cầu | `[]` khi không có dữ liệu |
| 2 | `page`, `limit`, `total` | Thông tin phân trang cùng bộ lọc | Number / thông báo khoảng và Pagination | `1, 20, 3` |
| 3 | `status`, `offeredPrice`, `listing.price` | Trạng thái và hai giá để đối chiếu | StatusBadge, PriceText | `PENDING`, `10500000`, `11000000` |
| 4 | `data` của PATCH | DTO yêu cầu sau hủy | JSON `{ data }` | `status: CANCELLED` |
| 5 | `error` | Lỗi API | `{ code, message }`, no-store | `409 CONFLICT` |

Page nhận object từ service; GET hộp gửi bọc `{ data: { items, page, limit, total } }`.
GET `box=received` cũng trả `{ data: { items, page, limit, total } }`, áp dụng `status`, thứ tự `createdAt DESC, id DESC` và `no-store`.
`total` dùng cùng phạm vi người sở hữu/bộ lọc với items. Trang API vượt phạm vi trả items rỗng; Server Component điều chỉnh về trang hợp lệ.
Không trả passwordHash. `buyer.phone = null` khi yêu cầu `PENDING`/`REJECTED`, ở cả API sent/received và service trả danh sách cho Server Component.
Với `ACCEPTED`, DTO giữ phone đã select; che dữ liệu ở DTO không xóa phone gốc trong User.

## 9. Hậu điều kiện

- **Xem thành công:** chỉ nhận dữ liệu thuộc phạm vi phiên; các yêu cầu quá hạn đã được đối soát nếu có.
  Vì có lazy reconcile, xem danh sách không phải thao tác hoàn toàn không ghi DB.
- **Hủy thành công:** bản ghi CANCELLED được giữ làm lịch sử; không còn nút hủy của yêu cầu đó;
  thông báo chủ tin được phát nếu không bị gộp. Listing và Transaction không đổi do thao tác hủy của TV5.
- **Thất bại:** không ghi đè trạng thái cuối hoặc sửa yêu cầu người khác; lỗi thông báo rollback thao tác đang thực thi.
  Lỗi mạng có thể xảy ra sau commit, nên client cần tải lại.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| US-16.1 | Người mua | Là người mua, tôi muốn xem/lọc yêu cầu đã gửi và hủy yêu cầu còn chờ để quản lý ý định mua. | Cao - kiểm soát yêu cầu cá nhân | Page gọi service trực tiếp; accept/reject thuộc TV6; hủy từ UI cũ không được ghi đè ACCEPTED. |
| US-16.2 | Người mua | Là người mua, tôi muốn yêu cầu không được phản hồi tự hết hạn để có thể thương lượng lại. | Cao - tránh chờ vô hạn | Lazy reconcile, không cron. TV6 cần kiểm tra cùng deadline trước accept nếu gọi trực tiếp ID cũ. |

### 10.2. Acceptance Criteria

#### User Story ID: `US-16.1`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| AC-16.1.1 | Happy Path | Người mua có yêu cầu và dữ liệu người khác | Mở danh sách, lọc, chuyển trang rồi xác nhận hủy PENDING | Chỉ thấy yêu cầu của phiên, count cùng bộ lọc, thứ tự mới trước; hủy trả 200/CANCELLED, Listing không đổi |
| AC-16.1.2 | Alternative | Danh sách rỗng hoặc hộp thoại hủy đang mở | Xem kết quả rỗng/đóng hộp thoại; gửi lại sau yêu cầu cuối nếu muốn | EmptyState hợp lệ; đóng hộp thoại không gửi PATCH; gửi lại tham chiếu UC-15 |
| AC-16.1.3 | Exception | Sai status, thiếu phiên, khóa, sai chủ hoặc thiếu ID | Đọc/hủy qua API | 400/401/403/404 đúng nguyên nhân; không sửa yêu cầu của người khác; page dùng redirect hoặc ErrorState tương ứng |
| AC-16.1.4 | Timeout | Phiên hết hạn hoặc mạng mất trong lúc hủy | Xác nhận hủy | 401 chuyển login; fetch lỗi thì mở lại thao tác và báo lỗi; refresh xác định kết quả thay vì giả định rollback |
| AC-16.1.5 | Conflict | Hai lần hủy hoặc UI còn PENDING sau khi người bán chấp nhận | Gửi PATCH | Hủy trùng chỉ một 200; lần sau 409. Khi accept đã commit, hủy 409, giữ ACCEPTED và Transaction/Listing IN_TRANSACTION |

#### User Story ID: `US-16.2`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| AC-16.2.1 | Happy Path | PENDING đủ 604800000 ms trong phạm vi truy vấn | Tải danh sách | Đổi CANCELLED, thông báo hai bên một lần, không đổi Listing; tải lại không nhân thông báo |
| AC-16.2.2 | Alternative | Chưa đủ bảy ngày hoặc đã ACCEPTED/REJECTED/CANCELLED | Đối soát | Không tự đổi trạng thái cuối/yêu cầu còn hạn; không đối soát ngoài phạm vi |
| AC-16.2.3 | Exception | Ghi thông báo hết hạn lỗi | Đối soát | Rollback trạng thái và thông báo trong transaction đó; không báo thành công |

Kiểm chứng backend: TC-F05-02-*, TC-F05-03-*, TC-16.1.5-1/2, TC-16.2.1-1,
TC-16.2.3-1 trong tests/purchase.test.ts. Bài test accept rồi hủy kiểm tra **UI cũ sau commit**,
không tuyên bố là test đua hai transaction trên nhiều tiến trình. UI/mạng cần kiểm thử tay.

## 11. Các sơ đồ phân tích của Use Case

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

#### Hình 16.1 - Xem, đối soát và hủy yêu cầu mua [TV5]

```mermaid
flowchart TD
    subgraph Buyer["Người mua"]
        Start((" ")) --> A1["1. Mở trang hoặc thay bộ lọc"]
        D5{"5. Chọn hủy yêu cầu PENDING?"}
        D7{"7. Xác nhận hủy?"}
        A9["Nhận kết quả và xem danh sách mới"] --> Finish(((" ")))
    end
    subgraph System["Hệ thống Elade"]
        A1 --> S2["2. Kiểm tra phiên, quyền và bộ lọc"]
        S2 --> D2{"Hợp lệ?"}
        D2 -->|"[Không]"| E1["Redirect hoặc ErrorState; API trả lỗi tương ứng"]
        D2 -->|"[Có]"| S3["3. Đối soát bảy ngày, thông báo hai bên và truy vấn danh sách"]
        S3 --> D3{"Đối soát và truy vấn thành công?"}
        D3 -->|"[Không]"| E2["Rollback phần đối soát và báo lỗi"]
        D3 -->|"[Có]"| S4["4. Hiển thị thẻ, trạng thái, hai giá và phân trang"]
        S4 --> D5
        D5 -->|"[Không]"| M{"Hợp luồng kết quả"}
        D5 -->|"[Có]"| S6["6. Mở hộp thoại xác nhận"]
        S6 --> D7
        D7 -->|"[Đóng hộp thoại]"| M
        D7 -->|"[Xác nhận]"| S8["8. PATCH và kiểm tra quyền, PENDING trong transaction"]
        S8 --> D8{"Hủy hợp lệ và ghi thành công?"}
        D8 -->|"[Không]"| E3["Không ghi đè; trả 401, 403, 404, 409 hoặc lỗi máy chủ"]
        D8 -->|"[Có]"| S9["9. Commit CANCELLED, thông báo theo cửa sổ và trả 200"]
        S9 --> S10["Đóng hộp thoại, refresh danh sách và tổng số"]
        E1 --> M
        E2 --> M
        E3 --> M
        S10 --> M
        M --> A9
    end
    style Start fill:#111,stroke:#111
    style Finish fill:#111,stroke:#111
```

Nhánh không chọn hủy và đóng hộp thoại không gửi PATCH. Đối soát ở bước 3 có transaction riêng;
lỗi hủy không hoàn tác một lần đối soát đã commit trước đó.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

#### Hình 16.2 - Thành phần xem/hủy và các thực thể liên quan [TV5]

```mermaid
classDiagram
    class BuyerRequestsPage {
        <<boundary>>
        +BuyerRequestsPage(searchParams) Promise
    }
    class BuyerRequestsView {
        <<boundary>>
        +handleCancel() Promise
    }
    class CancelRoute {
        <<controller>>
        +PATCH(request, context) Promise
    }
    class PurchaseService {
        <<service>>
        +getBuyerPurchaseRequests(buyerId, filters) Promise
        +listPurchaseRequests(userId, box) Promise
        +cancelPurchaseRequest(buyerId, requestId) Promise
        -expirePurchaseRequests(tx, scope, now) Promise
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
    }
    class Listing {
        +String id
        +String status
    }
    class PurchaseRequest {
        +String id
        +String status
        +Int offeredPrice
        +DateTime createdAt
        +DateTime updatedAt
    }
    class Transaction {
        +String id
        +String status
    }
    class Notification {
        +String id
        +String type
    }
    BuyerRequestsPage ..> PurchaseService : gọi trực tiếp
    BuyerRequestsPage ..> BuyerRequestsView : truyền DTO
    BuyerRequestsView ..> CancelRoute : PATCH
    CancelRoute ..> PurchaseService : ủy thác hủy
    PurchaseService ..> NotificationHelper : cùng transaction
    PurchaseService ..> PrismaClient : đọc và ghi có điều kiện
    NotificationHelper ..> PrismaClient : ghi thông báo
    PrismaClient ..> SQLite : lưu trữ
    User "1" --> "0..*" PurchaseRequest : gửi
    User "1" --> "0..*" Listing : sở hữu
    Listing "1" --> "0..*" PurchaseRequest : nhận
    PurchaseRequest "0..1" -- "0..1" Transaction : nguồn mua của giao dịch
    User "1" --> "0..*" Notification : nhận
```

Các service/page/route mô hình hóa module hàm thật, không thêm lớp runtime.
Transaction có thể thuộc trao đổi nên liên kết với PurchaseRequest là tùy chọn ở cả hai phía;
một yêu cầu mua chỉ sinh tối đa một Transaction. TV5 chỉ đọc liên kết này trong DTO.

### 11.3. Sơ đồ Tuần tự (Sequence Diagram)

#### Hình 16.3 - Server Component đọc trực tiếp service và đối soát [TV5]

```mermaid
sequenceDiagram
    autonumber
    actor Buyer as Người mua
    participant Page as "page:BuyerRequestsPage"
    participant SVC as "service:PurchaseService"
    participant N as "helper:NotificationHelper"
    participant P as "prisma:PrismaClient"
    participant DB as ":SQLite"
    Buyer->>Page: GET /buyer/requests?status=PENDING
    activate Page
    Page->>Page: getCurrentUser và parsePurchaseRequestFilters
    alt [Thiếu phiên, khóa, ADMIN hoặc bộ lọc sai]
        Page-->>Buyer: Redirect hoặc thông báo/ErrorState phù hợp
    else [Được xem danh sách]
        Page->>SVC: getBuyerPurchaseRequests(user.id, filters)
        activate SVC
        Note over SVC,P: runPurchaseWrite mở transaction đối soát Serializable
        SVC->>P: purchaseRequest.findMany(PENDING quá hạn của buyer)
        P->>DB: Đọc yêu cầu đủ bảy ngày
        DB-->>P: Danh sách quá hạn
        P-->>SVC: Dữ liệu trong phạm vi
        loop [Mỗi yêu cầu quá hạn]
            SVC->>P: purchaseRequest.updateMany(id, PENDING, cutoff)
            P-->>SVC: count
            opt [count bằng 1]
                SVC->>N: createNotification cho hai bên, cùng tx
                N->>P: notification.create
                P->>DB: Ghi thông báo hết hạn
                DB-->>P: Kết quả ghi
                P-->>N: Kết quả ghi
                N-->>SVC: Hoàn tất hoặc ném lỗi
            end
        end
        alt [Đối soát thất bại]
            P->>DB: ROLLBACK đối soát
            SVC-->>Page: Ném lỗi
            Page-->>Buyer: Không trả trang danh sách thành công
        else [Đối soát thành công]
            P->>DB: COMMIT đối soát
            SVC->>P: $transaction count và findMany cùng bộ lọc
            P->>DB: Đếm và đọc trang dữ liệu
            DB-->>P: total và items
            P-->>SVC: total và items
            SVC-->>Page: items, page, limit, total
            Page-->>Buyer: Trang yêu cầu hoặc redirect trang cuối hợp lệ
        end
        deactivate SVC
    end
    deactivate Page
```

Không có lifeline API GET trung gian vì page không tự gọi API. Hộp nhận của TV6 dùng
listPurchaseRequests với phạm vi seller, được mô tả ở luồng con S-1.

#### Hình 16.4 - Hủy và xử lý trạng thái đã được người bán phản hồi [TV5]

```mermaid
sequenceDiagram
    autonumber
    actor Buyer as Người mua
    participant UI as "view:BuyerRequestsView"
    participant API as "route:CancelRoute"
    participant SVC as "service:PurchaseService"
    participant N as "helper:NotificationHelper"
    participant P as "prisma:PrismaClient"
    participant DB as ":SQLite"
    Buyer->>UI: Chọn hủy và xem hộp thoại
    alt [Đóng hộp thoại]
        UI-->>Buyer: Giữ nguyên dữ liệu, không gửi PATCH
    else [Xác nhận hủy]
        UI->>API: PATCH /api/purchase-requests/{id}/cancel
        activate API
        API->>API: assertSameOrigin và requireUser
        alt [Phiên hoặc nguồn không hợp lệ]
            API-->>UI: 401 hoặc 403
        else [Được xác thực]
            API->>SVC: cancelPurchaseRequest(user.id, id)
            activate SVC
            Note over SVC,P: runPurchaseWrite mở transaction
            SVC->>P: purchaseRequest.findUnique(id)
            P->>DB: Đọc chủ sở hữu và trạng thái
            DB-->>P: Bản ghi hoặc null
            P-->>SVC: Kết quả
            alt [Thiếu, sai chủ hoặc không còn PENDING]
                Note right of SVC: Callback ném PurchaseError 404, 403 hoặc 409
            else [Còn PENDING và đúng chủ]
                SVC->>SVC: assertPurchaseRequestTransition(PENDING, CANCELLED)
                SVC->>P: purchaseRequest.updateMany(id, buyerId, PENDING)
                P->>DB: Cập nhật có điều kiện sang CANCELLED
                DB-->>P: count
                P-->>SVC: count
                alt [count khác 1]
                    Note right of SVC: Callback ném PurchaseError 409 CONFLICT
                else [count bằng 1]
                    opt [Không có hủy cùng cặp trong 60 giây]
                        SVC->>N: createNotification(sellerId, CANCELLED, tx)
                        N->>P: notification.create
                        P->>DB: Ghi thông báo
                        DB-->>P: Hoàn tất hoặc lỗi
                        P-->>N: Kết quả ghi
                        N-->>SVC: Hoàn tất hoặc ném lỗi
                    end
                    Note right of SVC: Callback hoàn tất với DTO hoặc ném lỗi ghi
                end
            end
            alt [Không có lỗi trong callback]
                P->>DB: COMMIT
                SVC-->>API: DTO sau commit
                API-->>UI: 200 data với CANCELLED
            else [Lỗi nghiệp vụ hoặc lỗi ghi]
                P->>DB: ROLLBACK
                SVC-->>API: Ném lỗi sau rollback
                API-->>UI: error tương ứng, không ghi đè trạng thái cuối
            end
            deactivate SVC
        end
        deactivate API
        UI-->>Buyer: Báo kết quả và refresh sau thành công hoặc 409/404
    end
```

COMMIT/ROLLBACK do lớp điều phối và Prisma thực hiện. Nếu người bán đã chấp nhận,
không có lệnh hủy Transaction hay trả Listing về ACTIVE từ luồng này.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

#### Hình 16.5 - Chuyển trạng thái khi hủy hoặc đối soát hết hạn [TV5]

```mermaid
stateDiagram-v2
    [*] --> PENDING : Gửi yêu cầu [UC-15 hợp lệ] / tạo bản ghi mới
    PENDING --> CANCELLED : Xác nhận hủy [đúng buyer và còn PENDING] / thông báo theo cửa sổ
    PENDING --> CANCELLED : Tải danh sách hoặc gửi lại [tuổi ít nhất bảy ngày] / thông báo hai bên
    PENDING --> ACCEPTED : Chủ tin chấp nhận [TV6 kiểm tra hợp lệ] / tạo Transaction
    PENDING --> REJECTED : Chủ tin từ chối hoặc luồng đóng yêu cầu [hợp lệ] / giữ lịch sử
    ACCEPTED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
```

Hai sự kiện hủy có chung trạng thái đích CANCELLED, không tự thêm EXPIRED vào constants.
Các yêu cầu cuối không có cạnh quay lại; gửi lại thuộc [UC-15](../UC-15-gui-yeu-cau-mua/dac-ta.md).
