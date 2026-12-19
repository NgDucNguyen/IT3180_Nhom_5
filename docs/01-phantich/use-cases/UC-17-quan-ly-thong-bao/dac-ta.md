# Use Case: Quản lý thông báo cá nhân

## 1. Thông tin chung

- **Mã Use Case:** UC-17.
- **Mức quan trọng:** Cao.
- **Tác nhân chính:** Người dùng đã đăng nhập, gồm thành viên hoặc quản trị viên với tài khoản ACTIVE.
- **Tác nhân phụ:** Không có tác nhân ngoài hệ thống. Các module phát thông báo là thành phần nội bộ, không phải Actor.
- **Sự kiện kích hoạt:** Mở chuông hoặc `/notifications`, chọn bộ lọc/trang, chọn thông báo hoặc đánh dấu tất cả đã đọc; chuông tự cập nhật khi tab hiển thị.
- **Phụ trách:** TV5 sở hữu API/service; TV4 sở hữu NotificationBell và trình bày trên Navbar.
- **Truy vết cũ:** `UC-F05-04` trong [SRS TV5 lưu trữ](../../../_archive-sprint3/srs/module-tv5-purchase.md).
- **Mã nguồn V2:** [trang thông báo](../../../../src/app/notifications/page.tsx), [client](../../../../src/features/notification/components/NotificationsPageClient.tsx), [smart polling](../../../../src/features/notification/hooks/use-notification-polling.ts).
- **Mã nguồn:** [service](../../../../src/features/notification/service.ts), [GET route](../../../../src/app/api/notifications/route.ts), [NotificationBell](../../../../src/components/layout/NotificationBell.tsx), [test](../../../../tests/notification.test.ts).

## 2. Mô tả ngắn gọn

Người dùng đọc thông báo dành cho mình, xem số chưa đọc, đánh dấu một hoặc tất cả thông báo đã đọc.
Trang `/notifications` và API hỗ trợ phân trang, lọc chưa đọc/nhóm nghiệp vụ; link được kiểm soát trước khi trả về.
Thông báo chỉ là dữ liệu cập nhật, không cấp quyền thực hiện thao tác nghiệp vụ tại trang đích.

## 3. Tiền điều kiện

- Có phiên JWT hợp lệ trong cookie httpOnly; tài khoản đang ACTIVE.
- Có thể chưa có thông báo; danh sách rỗng và unreadCount bằng 0 là kết quả hợp lệ.
- Đánh dấu một thông báo yêu cầu ID tồn tại và thuộc người dùng hiện tại.
- API ghi kiểm tra Same-Origin; không nhận userId do client gửi làm chủ sở hữu.

## 4. Luồng sự kiện cơ sở (Xem và chọn một thông báo)

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Người dùng đã đăng nhập | Mở chuông trên Navbar. |
| 2 | Hệ thống | Thực hiện S-1: xác thực, truy vấn trang thông báo cá nhân, tổng số theo bộ lọc và tổng chưa đọc. |
| 3 | Hệ thống | Hiển thị danh sách, tiêu đề, nội dung, thời gian, dấu chưa đọc và badge. |
| 4 | Người dùng đã đăng nhập | Chọn một thông báo để mở nội dung liên quan. |
| 5 | Hệ thống | Nếu thông báo chưa đọc, thực hiện S-2: PATCH đánh dấu đã đọc đúng chủ sở hữu. |
| 6 | Hệ thống | Đóng chuông, điều hướng tới link an toàn; lần truy vấn sau xác nhận lại unreadCount từ server. |

NotificationBell hiện dùng cập nhật lạc quan ở bước 5 và điều hướng dù PATCH lỗi.
Riêng trang `/notifications` chờ PATCH thành công trước khi điều hướng; lỗi giữ người dùng ở danh sách và hiện thông báo.
Không đồng nhất hai cách xử lý UI này với bảo đảm của API.

## 5. Các luồng con

**S-1: Truy vấn danh sách và số chưa đọc**

1. `GET /api/notifications` gọi `requireUser`, `parseNotificationFilters`, `listNotifications`.
2. Scope luôn là user.id từ phiên; kết hợp unreadOnly và group nếu có, sắp xếp createdAt rồi id giảm dần.
3. Đọc items, total và unreadCount bằng transaction truy vấn. total theo bộ lọc;
   unreadCount theo toàn bộ thông báo chưa đọc của người dùng, độc lập nhóm/trang.
4. Chỉ select id, type, title, message, link, isRead, createdAt.
5. `safeNotificationLink` loại link ngoài/không an toàn. Truy vấn gộp các ID tin trên trang;
   nếu `/listings/[id]` không tồn tại thì thay đích trả về bằng `/listings`, không sửa bản ghi DB.
6. API trả 200 với data/no-store. NotificationBell hiện gọi limit=8 và không truyền group/unreadOnly;
   API mặc định limit=10. Bộ lọc nằm trên `/notifications`; chuông dẫn đến trang này qua "Xem tất cả thông báo".

**S-2: Đánh dấu một thông báo đã đọc**

1. PATCH `/api/notifications/[id]/read` kiểm tra nguồn, phiên và params.
2. `markNotificationRead` mở transaction, đọc ID và userId; 404 nếu thiếu, 403 nếu sai chủ.
3. updateMany theo id và userId sang isRead=true; count khác 1 trả 404.
4. Trả 200 `{ data: { id, isRead: true } }`. Gọi lại với thông báo đã đọc vẫn 200, không tăng/giảm sai dữ liệu.

**S-3: Đánh dấu tất cả thông báo của mình đã đọc**

1. Người dùng chọn "Đánh dấu tất cả đã đọc"; PATCH `/api/notifications/read-all` kiểm tra nguồn/phiên.
2. `markAllNotificationsRead` updateMany với userId của phiên và isRead=false.
3. Trả 200 `{ data: { updatedCount } }`. Cập nhật toàn bộ của người dùng, không chỉ trang/nhóm đang xem.
4. Không xóa thông báo; gọi lại khi không còn chưa đọc trả updatedCount=0.

**S-4: Xem/lọc tại `/notifications` (V2)**

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Người dùng | Mở trực tiếp `/notifications` hoặc chọn "Xem tất cả thông báo" trên chuông. |
| 2 | Server Component | Lấy phiên bằng `getCurrentUser`; thiếu phiên hoặc AuthError chuyển `/login?next=/notifications`. |
| 3 | Server Component | Đọc group/unreadOnly/page/limit, gọi `parseNotificationFilters` rồi `listNotifications(user.id, filters)` trực tiếp; không tự gọi HTTP GET. |
| 4 | Hệ thống | Hiển thị danh sách cá nhân, tổng số theo bộ lọc, tổng chưa đọc, trạng thái rỗng và Pagination. |
| 5 | Người dùng | Chọn nhóm Tất cả/Giao dịch/Chat/Kiểm duyệt/Mua hàng/Trao đổi, tùy chọn Chưa đọc và số lượng mỗi trang, bấm Áp dụng bộ lọc. |
| 6 | Hệ thống | Form GET đặt lại trang 1; nhóm Giao dịch (`transaction`) gộp purchase và exchange. `all` chỉ là giá trị của form, được page bỏ trước khi gọi parser. |
| 7 | Người dùng | Chọn thông báo hoặc Đánh dấu tất cả đã đọc. Client gọi PATCH tương ứng, chỉ báo thành công sau response.ok và refresh dữ liệu server. |

- **3a:** Bộ lọc sai: ErrorState và liên kết xóa bộ lọc; lỗi tải ngoài dự kiến dùng `error.tsx` và nút thử lại.
- **4a:** Page vượt tổng trang: redirect về trang cuối hợp lệ, giữ bộ lọc. Đang tải hiển thị `loading.tsx`.
- **7a:** Thông báo đã đọc: điều hướng không PATCH. PATCH 401 chuyển login; lỗi khác hiện thông báo, mở lại nút, không báo thành công.
- **7b:** Đọc tất cả áp dụng toàn bộ thông báo cá nhân, kể cả ngoài nhóm/trang đang xem; không chỉ các items đang hiển thị.

**S-5: Smart polling của chuông (V2)**

1. `useNotificationPolling` truy vấn ngay khi khởi tạo hoặc đổi user/pathname nếu tab hiển thị, sau đó lên lịch 15 giây sau khi lần trước kết thúc.
2. `document.hidden = true`: xóa timer, abort request polling. Khi tab hiển thị lại: truy vấn ngay; unmount/đổi phiên/đường dẫn dọn lịch và listener cũ.
3. Mỗi lần tải mới hủy request trước; kết quả bị abort không cập nhật state. Lỗi mạng nền không xóa dữ liệu đã tải và lịch vẫn thử lại.
4. Badge cập nhật dù chuông đóng, kể cả đứng yên tại `/transactions` hay `/chat`. Không dùng SSE hoặc thêm endpoint `/stream`.
5. Nếu đã bấm Xem thêm, polling chỉ cập nhật badge/total, không thu gọn danh sách về trang đầu; mở lại chuông sẽ tải trang đầu mới nhất.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 2a | Bước 2 | Thiếu phiên / tài khoản LOCKED | API trả 401 UNAUTHENTICATED / 403 FORBIDDEN | Kết thúc UC |
| 2b | Bước 2 | group hoặc unreadOnly không hợp lệ; page tràn số an toàn | 400 VALIDATION_ERROR, không ghi DB | Bước 1 |
| 2c | Bước 2 | Không có thông báo phù hợp | 200, items rỗng; total=0 theo bộ lọc; badge vẫn theo tất cả chưa đọc | Bước 3 |
| 2d | Bước 2 | Client API yêu cầu group/unreadOnly hoặc trang tiếp | Kết hợp bộ lọc, giữ phân quyền; chuông hiện có nút Xem thêm, chưa có điều khiển group | Bước 3 |
| 2e | Bước 2 | Link độc hại, legacy không thuộc nhóm trang cho phép hoặc tin bị xóa | Link lỗi về `/`; tin đã xóa về `/listings`; không đổi link gốc | Bước 3 |
| 4a | Bước 4 | Người dùng chọn đánh dấu tất cả | Thực hiện S-3, chỉ cập nhật thông báo của phiên | Bước 3 |
| 5a | Bước 5 | Thông báo đã đọc | UI không cần PATCH; gọi API lại vẫn 200/isRead=true | Bước 6 |
| 5b | Bước 5 | ID không tồn tại / sai chủ | API trả 404 NOT_FOUND / 403 FORBIDDEN, không sửa người khác | Kết thúc thao tác ghi |
| 5c | Bước 5 | Hai lần đánh dấu đã đọc cùng ID | Cả hai có thể 200 vì idempotent; không cần trả 409 cho thao tác đọc lặp | Bước 6 |
| 5d | Bước 5 hoặc S-3 | Mất phản hồi mạng / máy chủ lỗi | Kết quả DB cần xác nhận bằng GET; không suy ra rollback chỉ từ lỗi mạng | Bước 1 |

Giới hạn UI được kiểm tra từ code TV4: GET 401 xóa danh sách/badge; GET 403 và lỗi mạng có thông báo tải lỗi.
Đọc một tin cập nhật lạc quan và chưa kiểm tra response.ok/hoàn tác badge khi PATCH lỗi.
Đọc tất cả kiểm tra response.ok, báo lỗi khi thất bại và mở lại nút trong finally.
Phần tích hợp hook và liên kết `/notifications` trong NotificationBell được thực hiện ở TV5-03 sau khi đồng bộ TV4 V2.
Giới hạn cập nhật lạc quan khi bấm một tin trên chuông vẫn còn; trang `/notifications` dùng xử lý chờ PATCH như S-4.

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | Cookie phiên | Danh tính người nhận thông báo | Có | Phiên hợp lệ, ACTIVE; ADMIN cũng đọc được thông báo của mình | Cookie httpOnly |
| 2 | `page` | Trang truy vấn | Không | Mặc định 1, chuẩn hóa số dương và kiểm tra safe integer | `2` |
| 3 | `limit` | Số thông báo mỗi trang | Không | Không truyền: 10; cap 100; theo getPagination | `8` trên chuông hiện tại |
| 4 | `unreadOnly` | Chỉ lấy chưa đọc | Không | Chuỗi đúng `true` hoặc `false`, mặc định false | `true` |
| 5 | `group` | Nhóm nghiệp vụ | Không | purchase, exchange, chat, moderation, transaction; không truyền để lấy tất cả | `transaction` gộp mua và trao đổi |
| 6 | `[id]` | Thông báo cần đọc | Có khi S-2 | Tồn tại và đúng chủ sở hữu | `notification-demo-id` |

API ghi không yêu cầu body/userId. Tham số userId bên ngoài bị bỏ qua.
Chi tiết chuẩn hóa limit: bỏ trống tham số dùng 10; truyền giá trị lỗi/không dương có thể về 20
theo helper chung; số dương dưới 1 floor thành 0 được module sửa thành 10.
Page/skip vượt safe integer trả 400. Không giả định mọi giá trị limit sai đều trả 400.

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `data.items` | Trang thông báo cá nhân | Array của id/type/title/message/link/isRead/createdAt | `[]` |
| 2 | `data.page`, `limit`, `total` | Trang và số lượng theo bộ lọc | Number | `1, 10, 3` |
| 3 | `data.unreadCount` | Tổng chưa đọc của người dùng, độc lập bộ lọc/trang | Number / badge do TV4 định dạng | `5` |
| 4 | `data.id`, `isRead` | Kết quả đánh dấu một tin | JSON | `{ "id": "notification-demo-id", "isRead": true }` |
| 5 | `data.updatedCount` | Số dòng vừa đổi từ chưa đọc sang đã đọc | Number | `0` khi gọi lại |
| 6 | `error.code`, `message` | Lỗi thay cho data | JSON chuẩn `{ error }` | `FORBIDDEN` |

Mọi phản hồi route có no-store; không trả userId hoặc dữ liệu tài khoản nhạy cảm trong items.

## 9. Hậu điều kiện

- **Xem thành công:** chỉ trả thông báo của phiên; không tự đánh dấu đã đọc, không sửa link gốc.
- **Đọc thành công:** isRead=true cho đúng ID của chủ sở hữu hoặc các dòng chưa đọc của người dùng ở thời điểm updateMany.
  Một thông báo mới đến sau lệnh read-all vẫn có thể chưa đọc; không hứa badge luôn 0 vĩnh viễn.
- **Thất bại quyền/đầu vào:** không sửa dữ liệu ngoài phạm vi; lỗi trong transaction đọc một tin rollback cập nhật đó.
- **Mất phản hồi:** không thể xác định commit chỉ bằng UI; GET xác nhận số chưa đọc thật.
- **Lưu trữ:** giữ thông báo đã đọc để đối chiếu; không có API DELETE, nút dọn hoặc retention tự động trong phạm vi hiện tại.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| US-17.1 | Người dùng đã đăng nhập | Là người dùng, tôi muốn xem/lọc thông báo của mình và đánh dấu đã đọc để theo dõi cập nhật liên quan. | Cao - biết phản hồi mua, đổi, giao dịch, chat, kiểm duyệt | TV5 cung cấp API, trang thông báo và hook polling; chuông tích hợp với TV4. Đã đọc không có nghĩa đã xóa. |

### 10.2. Acceptance Criteria

#### User Story ID: `US-17.1`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| AC-17.1.1 | Happy Path | Người dùng có dữ liệu và có thông báo người khác | GET phân trang/lọc group, unreadOnly | Chỉ dữ liệu của phiên; total đúng bộ lọc; unreadCount độc lập trang/nhóm; đủ 18 type trong bốn nhóm |
| AC-17.1.2 | Alternative | Danh sách rỗng hoặc thông báo đã đọc | GET rỗng, PATCH lặp hoặc read-all lặp | GET 200/items rỗng; PATCH cùng ID 200/isRead=true; read-all không còn chưa đọc trả updatedCount=0 |
| AC-17.1.3 | Exception | Phiên/nguồn/bộ lọc/ID sai hoặc link không an toàn | Gọi API | 400/401/403/404 đúng nguyên nhân; không sửa người khác; link lỗi về `/`, tin mất về `/listings`, DB link gốc giữ nguyên |
| AC-17.1.4 | Timeout | Mạng gián đoạn khi GET hoặc PATCH | Xem/đánh dấu đọc | GET thủ công hiện lỗi/thử lại; polling lỗi giữ dữ liệu và thử lại; trang thông báo chờ PATCH và hiện lỗi; chuông còn giới hạn cập nhật lạc quan |
| AC-17.1.5 | Conflict | Hai lần đánh dấu cùng thông báo của mình hoặc thông báo mới đến trong lúc read-all | Gửi thao tác ghi | Không sinh trạng thái ngược hay lộ thông báo người khác; đọc lặp idempotent, có thể cùng 200; tin mới sau read-all không bị coi đã đọc trước khi tạo |

Truy vết backend: TC-F05-04-01-01-1 đến TC-F05-04-01-05-1 và TC-17.1.1-1,
TC-17.1.3-1 trong tests/notification.test.ts. Đã bổ sung TC-17.1.5-1/2 để kiểm tra
hai PATCH đồng thời và thông báo mới sau read-all. Các ca UI/mạng đã chạy bằng Chrome
headless; lỗi PATCH một tin vẫn cho điều hướng và không ghi isRead, đúng giới hạn đã
mô tả, không có nghĩa UI đã hoàn tác lạc quan.
Tính nguyên tử khi phát thông báo mua/hủy thuộc [UC-15](../UC-15-gui-yeu-cau-mua/dac-ta.md)
và [UC-16](../UC-16-xem-va-huy-yeu-cau-mua/dac-ta.md).

## 11. Các sơ đồ phân tích của Use Case

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

#### Hình 17.1 - Xem và đánh dấu thông báo cá nhân [TV5]

```mermaid
flowchart TD
    subgraph User["Người dùng đã đăng nhập"]
        Start((" ")) --> A1["1. Mở chuông"]
        A4{"4. Chọn thao tác?"}
        A6["Nhận kết quả hoặc chuyển trang"] --> Finish(((" ")))
    end
    subgraph System["Hệ thống Elade"]
        A1 --> S2["2. GET theo phiên, phân trang và bộ lọc API"]
        S2 --> D2{"Truy vấn hợp lệ?"}
        D2 -->|"[Không]"| E1["Trả lỗi xác thực, dữ liệu hoặc kết nối"]
        D2 -->|"[Có]"| S3["3. Hiển thị items, total và badge; chuẩn hóa link"]
        S3 --> A4
        A4 -->|"[Đóng chuông]"| M{"Hợp luồng kết quả"}
        A4 -->|"[Một thông báo]"| D4{"Thông báo chưa đọc?"}
        D4 -->|"[Không]"| S6["6. Đóng chuông và điều hướng link an toàn"]
        D4 -->|"[Có]"| S5["5. UI cập nhật lạc quan; PATCH kiểm tra nguồn, phiên và chủ ID"]
        S5 --> D5{"API ghi thành công?"}
        D5 -->|"[Có]"| S51["Commit isRead=true, trả 200"]
        D5 -->|"[Không]"| E2["API không ghi sai; UI hiện tại chưa hoàn tác lạc quan"]
        S51 --> MR{"Hợp luồng trước điều hướng"}
        E2 --> MR
        MR --> S6
        A4 -->|"[Đọc tất cả]"| S7["S-3. PATCH read-all chỉ cho user của phiên"]
        S7 --> D7{"Ghi thành công?"}
        D7 -->|"[Có]"| S8["Trả updatedCount, UI đánh dấu toàn bộ đã đọc"]
        D7 -->|"[Không]"| E3["Hiện lỗi và mở lại nút read-all"]
        S6 --> M
        S8 --> M
        E1 --> M
        E3 --> M
        M --> A6
    end
    style Start fill:#111,stroke:#111
    style Finish fill:#111,stroke:#111
```

Sơ đồ giữ đúng nhánh UI cập nhật lạc quan hiện có thay vì giả định PATCH luôn thành công.
Lọc group/unreadOnly là khả năng API; chuông hiện chưa có điều khiển chọn hai bộ lọc này.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

#### Hình 17.2 - Biên thông báo, API và thực thể [TV5]

```mermaid
classDiagram
    class NotificationBell {
        <<boundary>>
        +fetchNotifications(targetPage, append) Promise
        +handleSelectItem(item) Promise
        +handleMarkAllRead() Promise
    }
    class NotificationsRoute {
        <<controller>>
        +GET(request) Promise
    }
    class NotificationReadRoute {
        <<controller>>
        +PATCH(request, context) Promise
    }
    class NotificationReadAllRoute {
        <<controller>>
        +PATCH(request) Promise
    }
    class NotificationService {
        <<service>>
        +parseNotificationFilters(params) Filters
        +listNotifications(userId, filters) Promise
        +markNotificationRead(userId, id) Promise
        +markAllNotificationsRead(userId) Promise
        +safeNotificationLink(link) String
    }
    class PrismaClient {
        <<DAM>>
    }
    class SQLite {
        <<storage>>
    }
    class User {
        +String id
        +String status
    }
    class Notification {
        +String id
        +String type
        +String title
        +String message
        +String link
        +Boolean isRead
        +DateTime createdAt
    }
    class Listing {
        +String id
    }
    NotificationBell ..> NotificationsRoute : GET
    NotificationBell ..> NotificationReadRoute : PATCH một tin
    NotificationBell ..> NotificationReadAllRoute : PATCH tất cả
    NotificationsRoute ..> NotificationService : đọc và chuẩn hóa link
    NotificationReadRoute ..> NotificationService : đánh dấu một tin
    NotificationReadAllRoute ..> NotificationService : đánh dấu tất cả
    NotificationService ..> PrismaClient : truy vấn theo userId
    PrismaClient ..> SQLite : lưu trữ
    User "1" --> "0..*" Notification : nhận
    NotificationService ..> Listing : kiểm tra đích link còn tồn tại
```

Các lớp service/route/boundary là module hàm hoặc component thật. Listing chỉ được truy vấn để kiểm tra link;
Notification không có quan hệ khóa ngoại với Listing, nên không vẽ association giả giữa hai thực thể.

### 11.3. Sơ đồ Tuần tự (Sequence Diagram)

#### Hình 17.3 - Truy vấn thông báo và cập nhật đã đọc [TV5]

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng đã đăng nhập
    participant UI as "bell:NotificationBell"
    participant API as "list:NotificationsRoute"
    participant Read as "one:NotificationReadRoute"
    participant All as "all:NotificationReadAllRoute"
    participant SVC as "service:NotificationService"
    participant P as "prisma:PrismaClient"
    participant DB as ":SQLite"
    User->>UI: Mở chuông
    UI->>API: GET /api/notifications?page=1&limit=8
    activate API
    API->>API: requireUser và parseNotificationFilters
    alt [Phiên hoặc bộ lọc không hợp lệ]
        API-->>UI: 400, 401 hoặc 403
        UI-->>User: Danh sách rỗng khi 401 hoặc thông báo lỗi tải
    else [Hợp lệ]
        API->>SVC: listNotifications(user.id, filters)
        activate SVC
        SVC->>P: $transaction(findMany, count filtered, count unread)
        P->>DB: Đọc theo userId của phiên
        DB-->>P: items, total, unreadCount
        P-->>SVC: Kết quả cùng phạm vi người dùng
        SVC->>SVC: safeNotificationLink cho mỗi item
        opt [Trang có link tin đăng]
            SVC->>P: listing.findMany với các ID trên trang
            P->>DB: Kiểm tra tồn tại theo danh sách ID
            DB-->>P: ID còn tồn tại
            P-->>SVC: Danh sách ID
        end
        SVC-->>API: DTO có link an toàn và số đếm
        deactivate SVC
        API-->>UI: 200 data, no-store
        UI-->>User: Danh sách và badge
    end
    deactivate API
    alt [Chọn một thông báo chưa đọc]
        User->>UI: Chọn thông báo
        UI->>UI: Cập nhật lạc quan isRead và badge
        UI->>Read: PATCH /api/notifications/{id}/read
        activate Read
        Read->>Read: assertSameOrigin và requireUser
        alt [Phiên hoặc nguồn sai]
            Read-->>UI: 401 hoặc 403
        else [Xác thực hợp lệ]
            Read->>SVC: markNotificationRead(user.id, id)
            activate SVC
            SVC->>P: Transaction findUnique và updateMany theo chủ
            P->>DB: Đọc chủ ID và cập nhật isRead=true nếu đúng chủ
            DB-->>P: Kết quả hoặc lỗi
            P-->>SVC: Commit hoặc rollback
            alt [Đúng chủ và tồn tại]
                SVC-->>Read: id, isRead=true
                Read-->>UI: 200 data, kể cả đã đọc từ trước
            else [Sai chủ hoặc thiếu ID]
                SVC-->>Read: NotificationError 403 hoặc 404
                Read-->>UI: error tương ứng
            end
            deactivate SVC
        end
        deactivate Read
        UI-->>User: Điều hướng link an toàn dù PATCH thất bại ở UI hiện tại
    else [Chọn đọc tất cả]
        User->>UI: Đánh dấu tất cả đã đọc
        UI->>All: PATCH /api/notifications/read-all
        activate All
        All->>All: assertSameOrigin và requireUser
        alt [Nguồn hoặc phiên sai]
            All-->>UI: 401 hoặc 403
        else [Xác thực hợp lệ]
            All->>SVC: markAllNotificationsRead(user.id)
            activate SVC
            SVC->>P: notification.updateMany(userId, isRead=false)
            P->>DB: Đổi thông báo chưa đọc của phiên
            DB-->>P: count
            P-->>SVC: count
            SVC-->>All: updatedCount
            deactivate SVC
            All-->>UI: 200 data
        end
        deactivate All
        UI-->>User: Cập nhật đã đọc khi thành công hoặc báo lỗi khi thất bại
    else [Đóng chuông hoặc chọn thông báo đã đọc]
        UI-->>User: Không cần ghi, đóng hoặc điều hướng
    end
```

Chỉ lớp nội bộ xử lý DB, người dùng là Actor duy nhất. Hình 17.3 mô tả chuông;
luồng chọn nhóm ở trang thông báo V2 được mô tả riêng dưới đây. Lỗi máy chủ/mạng xem mục 6.

#### Hình 17.4 - Xem/lọc trang thông báo và ghi đã đọc trong V2 [TV5]

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng
    participant Page as "page:NotificationsPage"
    participant Client as "ui:NotificationsPageClient"
    participant API as "route:NotificationReadRoute"
    participant SVC as "service:NotificationService"
    participant P as "prisma:PrismaClient"
    User->>Page: Mở /notifications hoặc gửi form bộ lọc GET
    activate Page
    Page->>Page: getCurrentUser, parseNotificationFilters
    alt [Thiếu phiên hoặc bộ lọc sai]
        Page-->>User: Chuyển login hoặc ErrorState
    else [Hợp lệ]
        Page->>SVC: listNotifications(user.id, filters)
        SVC->>P: Transaction items, total theo lọc, unreadCount toàn bộ
        P-->>SVC: Dữ liệu chỉ của phiên
        SVC-->>Page: DTO có link an toàn
        Page-->>Client: Items với createdAt dạng ISO và số đếm
        Client-->>User: Danh sách hoặc EmptyState, bộ lọc và phân trang
    end
    deactivate Page
    opt [Chọn một thông báo chưa đọc]
        User->>Client: Mở thông báo
        Client->>API: PATCH /api/notifications/{id}/read
        API->>SVC: markNotificationRead sau kiểm tra phiên và nguồn
        SVC->>P: Kiểm tra chủ ID và updateMany trong transaction
        P-->>SVC: Kết quả ghi
        SVC-->>API: DTO hoặc lỗi
        API-->>Client: 200 hoặc error
        alt [PATCH thành công]
            Client-->>User: Điều hướng link và router.refresh
        else [401 hoặc lỗi khác]
            Client-->>User: Login hoặc hiện lỗi, mở lại nút
        end
    end
```

Trang gọi service trực tiếp ở Server Component. PATCH đọc tất cả dùng route read-all và cùng nguyên tắc chỉ báo thành công sau response.ok.

#### Hình 17.5 - Tự cập nhật chuông và dừng khi tab ẩn [TV5]

```mermaid
sequenceDiagram
    autonumber
    participant Tab as "browser:Document"
    participant Hook as "hook:NotificationPolling"
    participant Bell as "ui:NotificationBell"
    participant API as "route:NotificationsRoute"
    Tab->>Hook: Khởi tạo hoặc visibilitychange
    alt [Tab hiển thị]
        Hook->>Bell: refresh(signal)
        Bell->>API: GET page=1, limit=8, AbortSignal
        API-->>Bell: Items, total, unreadCount hoặc lỗi
        Bell->>Bell: Nếu chưa abort thì cập nhật badge và dữ liệu phù hợp
        Bell-->>Hook: Request kết thúc
        Hook->>Hook: Hẹn lần tiếp theo sau 15 giây
    else [Tab ẩn hoặc cleanup]
        Hook->>Hook: Xóa timer, abort request hiện tại
        Note over Hook,API: Không lên lịch request mới khi tab ẩn; abort không đảm bảo server đã dừng xử lý
    end
```

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

Không áp dụng máy trạng thái PurchaseRequest trong UC này: đọc thông báo không chấp nhận/hủy yêu cầu mua.
Notification chỉ có cờ `isRead` từ false sang true và phép gán true lặp idempotent;
không có enum `UNREAD`/`READ` trong constants, nên không tự thêm máy trạng thái phức tạp hoặc API đánh dấu chưa đọc.
Vòng đời PurchaseRequest tham chiếu ở UC-15/UC-16; các sự kiện phát thông báo thuộc module nguồn.
