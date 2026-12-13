# Use Case: Trò chuyện trực tiếp 1-1 theo cặp người dùng

## 1. Thông tin chung
- **Mã Use Case:** UC-13
- **Mức quan trọng:** Cao
- **Tác nhân:** Thành viên (`USER`, tương thích ngược `SELLER`)
- **Sự kiện kích hoạt:** Thành viên nhấn nút **Chat với người bán** trên trang chi tiết `/listings/[id]`, mở cửa sổ **Pop-up Chat góc dưới bên trái** (`FloatingChatWidget`), hoặc truy cập trang hộp thư toàn màn hình `/chat`.

## 2. Mô tả ngắn gọn
Use Case cho phép hai Thành viên trao đổi trực tiếp 1-1 trong **duy nhất 1 hội thoại chung** (xác định bởi khóa chuẩn hóa `participantKey = sorted(userA, userB)`), không bị tách rời theo từng sản phẩm. Khi mở chat từ một sản phẩm cụ thể, hệ thống tự động đính kèm thẻ **"Tư vấn sản phẩm"** ngay trên cửa sổ Pop-up góc trái và gắn `Message.listingId` vào tin nhắn gửi đi; hỗ trợ polling gần thời gian thực, mở rộng sang `/chat`, đánh dấu đã đọc và đồng bộ thông báo chuông.

## 3. Tiền điều kiện
- Người gửi đã đăng nhập với vai trò **Thành viên** (`USER` hoặc `SELLER`), tài khoản ở trạng thái `ACTIVE` (chặn `ADMIN`).
- Khi khởi tạo hội thoại từ một tin đăng: tin đăng phải tồn tại, đang ở trạng thái `ACTIVE`, không phải tin của chính người gửi và tài khoản người bán đang `ACTIVE`.

## 4. Luồng sự kiện cơ sở (Mở pop-up chat đính kèm sản phẩm và gửi tin nhắn)
1. Trên trang chi tiết `/listings/[id]`, Thành viên A nhấn nút **Chat với người bán**.
2. Hệ thống mở **Pop-up Chat nổi góc trái** (`FloatingChatWidget`) kèm thanh ngữ cảnh đính kèm sản phẩm đang xem, đồng thời gọi `POST /api/conversations` với `{ listingId }`.
3. Hệ thống thực hiện luồng con **S-1: Kiểm tra điều kiện và tạo hoặc mở lại hội thoại duy nhất theo cặp người dùng**.
4. Hệ thống trả về chi tiết hội thoại kèm tối đa **150 tin nhắn mới nhất** (sắp xếp tăng dần theo thời gian để hiển thị tự nhiên từ cũ đến mới).
5. Thành viên A nhập nội dung tin nhắn và bấm gửi (`POST /api/conversations/[id]/messages` kèm `content` và `listingId` đang đính kèm).
6. Hệ thống thực hiện luồng con **S-2: Lưu tin nhắn, cập nhật hội thoại và đồng bộ thông báo cho đối tác**.
7. Giao diện hiển thị ngay bong bóng tin nhắn kèm thẻ sản phẩm đính kèm; khi đối tác mở hội thoại, hệ thống gọi `PATCH /api/conversations/[id]/read` đánh dấu đã đọc cả tin nhắn lẫn thông báo `NEW_CHAT_MESSAGE` tương ứng.

## 5. Các luồng con
- **S-1: Kiểm tra điều kiện và tạo hoặc mở lại hội thoại duy nhất**
  1. Kiểm tra `assertSameOrigin`, `requireUser`, chặn tài khoản `ADMIN` (`403 FORBIDDEN`).
  2. Tìm `Listing` kèm trạng thái `seller.status`: chặn không tồn tại (`404`), tự chat tin mình (`400`), tin chưa `ACTIVE` (`409`), chủ tin bị `LOCKED` (`403`).
  3. Tính `participantKey = [userId, listing.sellerId].sort().join(":")`.
  4. Thực hiện `conversation.upsert({ where: { participantKey } })`: nếu đã có hội thoại cũ giữa 2 người thì mở lại cùng `conversationId` và cập nhật `listingId` sang sản phẩm mới nhất; nếu chưa có thì tạo mới.
  5. Nếu có `initialMessage`, lưu bản ghi `Message` gắn `listingId` và tạo/cập nhật thông báo `NEW_CHAT_MESSAGE` trong cùng `prisma.$transaction`.
- **S-2: Lưu tin nhắn, cập nhật hội thoại và đồng bộ thông báo**
  1. Kiểm tra quyền tham gia hội thoại (`buyerId` hoặc `sellerId`), chặn `ADMIN` và chặn gửi nếu tài khoản đối tác đang bị `LOCKED` (`403 FORBIDDEN`).
  2. Trong `prisma.$transaction`: tạo `Message` (gắn `listingId` nếu hợp lệ), cập nhật `Conversation.lastMessageAt`, tự đánh dấu đã đọc mọi tin nhắn cũ của đối tác (`isRead = true`).
  3. Kiểm tra thông báo `NEW_CHAT_MESSAGE` chưa đọc cùng đường dẫn `/chat?id={convId}`: nếu đã tồn tại thì **cập nhật lại nội dung xem trước mới nhất và `createdAt`**; nếu chưa có thì tạo thông báo mới.
- **S-3: Mở rộng toàn màn hình và đánh dấu đã đọc**
  1. Thành viên bấm biểu tượng **Mở rộng** trên `FloatingChatWidget` để chuyển sang `/chat?id={convId}`.
  2. Gọi `PATCH /api/conversations/[id]/read` để đặt `isRead = true` cho cả tin nhắn nhận được lẫn thông báo `NEW_CHAT_MESSAGE` của hội thoại đó trong cùng transaction.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1 | Ở bước 1 | Khách vãng lai bấm **Chat với người bán** | Điều hướng sang `/login` (hoặc API trả `401 UNAUTHENTICATED`) | Kết thúc UC |
| 2 | Ở bước 3 (`S-1`) | Thành viên bấm chat trên chính tin của mình | Trả `400 VALIDATION_ERROR` (*"Bạn không thể nhắn tin với chính tin đăng của mình."*) | Kết thúc UC |
| 3 | Ở bước 3 (`S-1`) | Tài khoản là `ADMIN`, hoặc tài khoản đối tác đang `LOCKED`, hoặc người ngoài truy cập hội thoại | Trả `403 FORBIDDEN` kèm thông báo cụ thể | Kết thúc UC |
| 4 | Ở bước 3 (`S-1`) | Tin đăng không tồn tại hoặc không còn `ACTIVE` (`PENDING`/`REJECTED`/`HIDDEN`) | Trả `404 NOT_FOUND` hoặc `409 CONFLICT` | Kết thúc UC |
| 5 | Ở bước 5 | Nội dung tin nhắn rỗng hoặc vượt quá độ dài cho phép (`> 1000` ký tự) | Trả `400 VALIDATION_ERROR`, giữ nguyên ô nhập | Quay lại bước 5 |
| 6 | Ở bước 4 | Hai người dùng đã nhắn hơn 150 tin nhắn trước đó | `getConversationMessages()` lấy `orderBy: createdAt desc, take: 150` rồi đảo chiều `.reverse()` để luôn hiển thị **150 tin mới nhất** theo đúng thứ tự thời gian | Tiếp tục bước 5 |
| 7 | Ở bước 5 | Mất kết nối khi gửi tin nhắn | Giữ lại văn bản người dùng đã gõ, hiển thị lỗi kết nối và cho gửi lại | Quay lại bước 5 |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `listingId` | Mã tin đăng đang tư vấn / mở hội thoại | Có (khi mở chat), Không (khi gửi tin tiếp) | Chuỗi ID hợp lệ | `lst-iphone15pm` |
| 2 | `initialMessage` | Tin nhắn mở đầu tùy chọn khi tạo hội thoại | Không | Chuỗi tối đa `1000` ký tự | `Máy này còn bảo hành không bạn?` |
| 3 | `content` | Nội dung tin nhắn gửi trong hội thoại | Có (khi gửi tin) | Chuỗi sau `trim()` từ `1..1000` ký tự | `Hẹn xem máy chiều nay ở Cầu Giấy nhé` |
| 4 | `summary` | Chế độ chỉ lấy tổng số tin chưa đọc (`GET /api/conversations?summary=1`) | Không | `"1"` | `1` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `conversation` | Thông tin hội thoại duy nhất giữa 2 người | `{ id, listingId, otherUser, listing, lastMessageAt }` | `{ id: "clx...", otherUser: { fullName } }` |
| 2 | `messages[]` | Tối đa 150 tin nhắn mới nhất theo thứ tự thời gian tăng dần | Mảng `ChatMessageItem` (kèm thẻ `listing` nếu đính kèm) | `[{ id, senderId, content, isRead, listing }]` |
| 3 | `totalUnread` | Tổng số tin nhắn chưa đọc trên toàn hộp thư | Số nguyên `>= 0` (hiển thị badge ở Header) | `2` |
| 4 | `updatedCount` | Số tin nhắn vừa chuyển sang đã đọc | Số nguyên `>= 0` | `1` |

## 9. Hậu điều kiện
- Tồn tại **duy nhất 1** bản ghi `Conversation` cho mỗi cặp người dùng (`participantKey`), dù họ hỏi nhiều sản phẩm khác nhau.
- Bản ghi `Message` mới được lưu kèm `listingId` (nếu có), `Conversation.lastMessageAt` được cập nhật, thông báo `NEW_CHAT_MESSAGE` được tạo mới hoặc cập nhật preview mới nhất cho người nhận.
- Khi đối tác đọc hội thoại, cả tin nhắn và thông báo chat tương ứng đều chuyển sang `isRead = true`.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| **US-13.1** | Thành viên | Là Thành viên, tôi muốn bấm "Chat với người bán" để mở ngay pop-up trò chuyện góc trái có đính kèm sản phẩm và gộp chung 1 hội thoại duy nhất cho mỗi cặp người dùng để trao đổi liên tục mà không bị rời trang. | **Cao** - Kênh thương lượng trực tiếp cốt lõi của sàn C2C không thanh toán trung gian. | Đồng bộ tin nhắn mới bằng cơ chế polling định kỳ (near-realtime), không yêu cầu máy chủ WebSocket riêng ở môi trường local. |

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-13.1`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-13.1.1** | Happy Path | Thành viên A mở chat trên tin 1 và sau đó mở chat trên tin 2 của cùng Thành viên B (cả 2 tin đều `ACTIVE`). | Gửi `POST /api/conversations` cho tin 1, tiếp tục cho tin 2, rồi gửi tin nhắn kèm `listingId` tin 2. | Cả 2 lần trả về **cùng 1 `conversationId`**, hộp thư B chỉ có 1 dòng hội thoại duy nhất với `totalUnread = 2`, tin nhắn mang đúng thẻ đính kèm từng sản phẩm. |
| **AC-13.1.2** | Alternative | Thành viên B trả lời tin nhắn và Thành viên A mở đọc hội thoại (`PATCH /api/conversations/[id]/read`) hoặc mở rộng sang `/chat`. | Gửi phản hồi và gọi đánh dấu đã đọc. | `updatedCount = 1`, `totalUnread = 0` và thông báo `NEW_CHAT_MESSAGE` tương ứng cũng được đánh dấu `isRead = true`. |
| **AC-13.1.3** | Exception | Guest chưa đăng nhập, `ADMIN`, tự chat tin của mình, người ngoài đọc/gửi hội thoại, tin đang `PENDING`, hoặc chủ tin bị `LOCKED`. | Gửi request tới `/api/conversations/**`. | Trả đúng `401` (Guest), `400` (tự chat tin mình / nội dung rỗng), `403` (Admin / người ngoài / chủ tin bị khóa), `409` (tin chưa `ACTIVE`). |
| **AC-13.1.4** | Timeout | Mất kết nối tạm thời khi đang gửi tin nhắn trên `FloatingChatWidget`. | Thành viên bấm gửi. | Không mất nội dung đã gõ trong ô nhập, hiển thị thông báo lỗi gửi để thử lại. |
| **AC-13.1.5** | Conflict | Hai người dùng mở chat đồng thời cùng 1 thời điểm hoặc hội thoại đã vượt quá 150 tin nhắn (`155` tin). | Thực thi `upsert` theo `participantKey` và gọi `GET /api/conversations/[id]/messages`. | Chỉ tồn tại duy nhất 1 hội thoại (`@unique participantKey`); `GET` trả đúng **150 tin nhắn mới nhất** (`tin 6 .. tin 155`) theo thứ tự thời gian tăng dần. |

## 11. Các sơ đồ phân tích của Use Case

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

#### Hình 13.1 - Sơ đồ Hoạt động UC-13: Mở hội thoại 1-1 và gửi tin nhắn [TV4]

```mermaid
flowchart TD
    subgraph Actor["Thành viên"]
        Start(("Bắt đầu")) --> A1["Bấm Chat với người bán trên chi tiết tin đăng"]
        A4["Nhập nội dung trên Pop-up Chat và bấm gửi"] --> A5["Xem tin nhắn kèm thẻ sản phẩm đính kèm"]
        A5 --> End(("Kết thúc"))
        A6["Nhận thông báo lỗi phân quyền hoặc trạng thái"] --> End
    end

    subgraph System["Hệ thống Elade"]
        A1 --> S1{"Đã đăng nhập, không phải ADMIN và tin ACTIVE?"}
        S1 -- "[Không hợp lệ]" --> E1["Trả 400 / 401 / 403 / 409"]
        E1 --> A6
        S1 -- "[Hợp lệ và người bán ACTIVE]" --> S2["Tính participantKey và upsert hội thoại duy nhất"]
        S2 --> S3["Lấy 150 tin nhắn mới nhất và đảo chiều tăng dần"]
        S3 --> A4
        A4 --> S4{"Nội dung hợp lệ và đối tác còn ACTIVE?"}
        S4 -- "[Không hợp lệ]" --> E2["Trả lỗi và giữ nguyên nội dung ô nhập"]
        E2 --> A4
        S4 -- "[Hợp lệ]" --> S5["Lưu Message kèm listingId, cập nhật lastMessageAt và thông báo"]
        S5 --> A5
    end
```

*Diễn giải:* Sơ đồ hoạt động làm rõ cơ chế kiểm tra quyền/trạng thái ở cả bước mở hội thoại lẫn bước gửi tin nhắn và lấy đúng 150 tin nhắn mới nhất.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

#### Hình 13.2 - Sơ đồ Lớp phân tích UC-13: Trò chuyện 1-1 [TV4]

```mermaid
classDiagram
    class ChatService {
        +buildParticipantKey(userA, userB) String
        +getUnreadChatCount(userId) Int
        +listUserConversations(userId) ConversationList
        +getOrCreateConversation(userId, listingId, initialMessage) ConversationDetail
        +getConversationMessages(userId, conversationId) ConversationDetail
        +sendMessage(userId, conversationId, content, attachedListingId) ChatMessageItem
        +markConversationRead(userId, conversationId) ReadResult
    }
    class User {
        +String id
        +String fullName
        +String role
        +String status
    }
    class Conversation {
        +String id
        +String participantKey
        +DateTime lastMessageAt
        +DateTime createdAt
    }
    class Message {
        +String id
        +String content
        +Boolean isRead
        +DateTime createdAt
    }
    class Listing {
        +String id
        +String title
        +Int price
        +String status
    }
    class Notification {
        +String id
        +String type
        +String message
        +Boolean isRead
    }

    ChatService ..> Conversation : tạo hoặc mở lại theo participantKey
    ChatService ..> Notification : đồng bộ thông báo NEW_CHAT_MESSAGE
    User "2" --> "0..*" Conversation : tham gia
    Conversation "1" *-- "0..*" Message : chứa
    User "1" --> "0..*" Message : gửi
    Listing "0..1" <-- "0..*" Message : đính kèm tư vấn
```

*Diễn giải:* `Conversation` chứa các `Message` theo quan hệ hợp thành (`*--`) với khóa duy nhất `participantKey`, mỗi `Message` có thể đính kèm `0..1` `Listing` đang tư vấn.

### 11.3. Sơ đồ Tuần tự (Sequence Diagram)

#### Hình 13.3 - Sơ đồ Tuần tự UC-13: Mở hội thoại, gửi tin nhắn và đồng bộ đã đọc [TV4]

```mermaid
sequenceDiagram
    autonumber
    actor Buyer as "Thành viên A"
    participant UI as "UI: FloatingChatWidget / ChatWorkspace"
    participant API as "API: /api/conversations"
    participant SVC as "Service: chat/service"
    participant DB as "Prisma / SQLite"

    Buyer->>+UI: Bấm Chat với người bán trên tin đăng
    UI->>+API: POST /api/conversations { listingId }
    API->>+SVC: getOrCreateConversation(userId, listingId)
    SVC->>+DB: Kiểm tra sender, listing và seller.status
    DB-->>-SVC: Dữ liệu kiểm tra
    alt [ADMIN, tin của mình, tin không ACTIVE hoặc người bán LOCKED]
        SVC-->>API: Ném ChatError (400 / 403 / 404 / 409)
        API-->>UI: { error: { code, message } }
        UI-->>Buyer: Hiển thị thông báo lỗi
    else [Hợp lệ]
        SVC->>+DB: $transaction: upsert Conversation theo participantKey
        DB-->>-SVC: conversationId
        SVC->>+DB: Truy vấn 150 tin nhắn mới nhất (orderBy desc + reverse)
        DB-->>-SVC: Danh sách tin nhắn
        SVC-->>-API: ConversationDetail + messages[]
        API-->>-UI: 201 Created { data }
        UI-->>-Buyer: Mở Pop-up góc trái kèm thẻ sản phẩm
    end

    Buyer->>+UI: Gửi tin nhắn mới
    UI->>+API: POST /api/conversations/{id}/messages { content, listingId }
    API->>+SVC: sendMessage(userId, id, content, listingId)
    SVC->>+DB: $transaction: tạo Message, cập nhật Conversation, tạo/cập nhật Notification
    DB-->>-SVC: ChatMessageItem mới
    SVC-->>-API: ChatMessageItem
    API-->>-UI: 201 Created { data }
    UI-->>-Buyer: Hiển thị bong bóng tin nhắn mới
```

*Diễn giải:* Sơ đồ tuần tự thể hiện rõ hai thao tác lõi: `upsert` hội thoại duy nhất theo `participantKey` và transaction gửi tin kèm cập nhật thông báo xem trước mới nhất.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

#### Hình 13.4 - Sơ đồ Máy trạng thái tin nhắn trò chuyện (`Message.isRead`) [TV4]

```mermaid
stateDiagram-v2
    [*] --> UNREAD : Gửi tin nhắn mới [isRead = false]
    UNREAD --> READ : Đối tác mở hội thoại / gọi PATCH read hoặc gửi phản hồi [isRead = true]
    READ --> [*]
```

*Diễn giải:* Trạng thái đọc tin nhắn chuyển một chiều từ `UNREAD` (`isRead = false`) sang `READ` (`isRead = true`) và đồng thời cập nhật `isRead = true` cho thông báo `NEW_CHAT_MESSAGE` tương ứng.
