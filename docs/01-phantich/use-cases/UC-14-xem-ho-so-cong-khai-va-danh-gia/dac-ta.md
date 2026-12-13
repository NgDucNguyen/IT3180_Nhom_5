# Use Case: Xem hồ sơ công khai và đánh giá uy tín đối tác

## 1. Thông tin chung
- **Mã Use Case:** UC-14
- **Mức quan trọng:** Cao
- **Tác nhân:** `(abstract) Người dùng` (xem hồ sơ công khai `/users/[id]`); Thành viên tham gia giao dịch (gửi đánh giá sao)
- **Sự kiện kích hoạt:** Người dùng bấm vào tên/ảnh đại diện thành viên để mở `/users/[id]`, hoặc Thành viên bấm nút **Đánh giá đối tác** trên một giao dịch đã hoàn tất (`COMPLETED`) tại `/transactions`.

## 2. Mô tả ngắn gọn
Use Case bao gồm hai hoạt động gắn kết: (1) hiển thị trang cá nhân công khai của mỗi Thành viên tại `/users/[id]` với bố cục 3 khối rõ ràng (Ảnh bìa + Avatar gradient tự động, Tất cả tin đăng Đang hoạt động/Đã bán, và Khu vực Đánh giá có lọc theo vai trò); và (2) cho phép mỗi bên trong giao dịch `COMPLETED` gửi **tối đa 1 đánh giá** (`1..5` sao, thẻ nhận xét nhanh `REVIEW_TAGS`, bình luận) để xây dựng điểm uy tín công khai.

## 3. Tiền điều kiện
- Để xem hồ sơ công khai (`/users/[id]` và `GET /api/reviews?userId=...`): người dùng mục tiêu tồn tại trong CSDL (không yêu cầu đăng nhập).
- Để gửi đánh giá (`POST /api/reviews`): người đánh giá đã đăng nhập, là `buyerId` hoặc `sellerId` của giao dịch, giao dịch đang ở trạng thái `COMPLETED`, và người này chưa từng đánh giá giao dịch đó trước đây.

## 4. Luồng sự kiện cơ sở (Gửi đánh giá sau giao dịch và hiển thị trên hồ sơ công khai)
1. Trên trang Quản lý giao dịch (`/transactions`), tại thẻ giao dịch đã ở trạng thái `COMPLETED`, Thành viên nhấn nút **Đánh giá đối tác**.
2. Hệ thống mở hộp thoại `ReviewModal` hiển thị tên đối tác, tên thiết bị, dãy chọn `1..5` sao, danh sách thẻ nhận xét nhanh (`REVIEW_TAGS`) và ô bình luận.
3. Thành viên chọn số sao (`1..5`), chọn các thẻ nhận xét phù hợp, nhập bình luận *(tùy chọn)* và bấm **Gửi đánh giá**.
4. Hệ thống thực hiện luồng con **S-1: Xác thực quyền đánh giá và kiểm tra giao dịch COMPLETED**.
5. Hệ thống lưu bản ghi `Review` (ràng buộc `@@unique([transactionId, reviewerId])`) và tạo thông báo `REVIEW_RECEIVED` cho đối tác trong cùng `prisma.$transaction`.
6. Giao diện đóng `ReviewModal`, chuyển nút trên thẻ giao dịch thành nhãn **Đã đánh giá (X/5)**.
7. Khi bất kỳ người dùng nào truy cập `/users/[id]` của đối tác, hệ thống thực hiện luồng con **S-2: Tổng hợp hồ sơ công khai và điểm uy tín bằng aggregate**.

## 5. Các luồng con
- **S-1: Xác thực quyền đánh giá và kiểm tra giao dịch COMPLETED**
  1. Kiểm tra `assertSameOrigin` và `requireUser`.
  2. Kiểm tra dữ liệu đầu vào (`parseCreateReviewInput`): `transactionId` không rỗng, `rating` là số nguyên trong `1..5`, `tags` thuộc danh sách hợp lệ `REVIEW_TAGS`, `comment` tối đa `500` ký tự.
  3. Tìm `Transaction` theo `transactionId`: không thấy -> `404`; người gọi không thuộc `(buyerId, sellerId)` -> `403`; `status !== "COMPLETED"` -> `409`.
  4. Kiểm tra trùng khóa `(transactionId, reviewerId)`: nếu đã đánh giá -> `409 CONFLICT`.
  5. Tự động xác định `revieweeId` là bên đối diện (`buyerId` nếu người đánh giá là `sellerId` và ngược lại).
- **S-2: Tổng hợp hồ sơ công khai và điểm uy tín bằng aggregate**
  1. Truy vấn thông tin công khai của người dùng (`id`, `fullName`, `city`, `avatarUrl`, `coverUrl`, `createdAt`; không lộ `passwordHash`), danh sách tin đang hoạt động (`ACTIVE`) và tin đã bán/đã trao đổi (`SOLD`/`EXCHANGED`).
  2. `getUserReviewSummary(userId)` chạy song song: `prisma.review.aggregate` tính chính xác `averageRating` (làm tròn 1 chữ số thập phân) và `totalCount` trên **toàn bộ** dữ liệu đánh giá; thống kê `tagCounts[]`; và lấy tối đa 50 đánh giá mới nhất kèm `transactionType` (`PURCHASE` / `EXCHANGE`) và `reviewerRole` (`BUYER` / `SELLER`).
  3. Nếu tài khoản chưa có `avatarUrl` hoặc `coverUrl`, giao diện tự sinh màu gradient đồng bộ theo ID/tên (`avatar-gradient.ts`) và ảnh đại diện chữ cái đầu (`UserAvatar`).

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1 | Ở bước 3 | Thành viên không chọn sao hoặc gửi `rating` ngoài khoảng nguyên `1..5`, hoặc `comment > 500` ký tự | Trả `400 VALIDATION_ERROR`, giữ nguyên nội dung trong `ReviewModal` | Quay lại bước 3 |
| 2 | Ở bước 4 (`S-1`) | Chưa đăng nhập hoặc người ngoài giao dịch gọi `POST /api/reviews` | Trả `401 UNAUTHENTICATED` hoặc `403 FORBIDDEN` | Kết thúc UC |
| 3 | Ở bước 4 (`S-1`) | Giao dịch không tồn tại | Trả `404 NOT_FOUND` | Kết thúc UC |
| 4 | Ở bước 4 (`S-1`) | Giao dịch còn `IN_PROGRESS` / `CANCELLED`, hoặc đã đánh giá trước đó | Trả `409 CONFLICT` kèm thông báo cụ thể | Kết thúc UC |
| 5 | Ở bước 7 (`S-2`) | Người dùng lọc đánh giá theo **Từ người mua** / **Từ người bán** trên `/users/[id]` | `UserProfileTabs` lọc tức thì danh sách đánh giá theo `reviewerRole` và hiển thị rõ nhãn **Trao đổi · Người đề nghị / Người nhận** nếu `transactionType = EXCHANGE` | Tiếp tục bước 7 |
| 6 | Ở bước 7 (`S-2`) | Mã `id` ở `/users/[id]` không tồn tại hoặc người dùng chưa có tin/đánh giá | Nếu không tồn tại -> trang `404`; nếu chưa có tin/đánh giá -> hiển thị `EmptyUfoIllustration` | Kết thúc UC |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `transactionId` | Mã giao dịch đã hoàn tất cần đánh giá | Có (khi POST) | Chuỗi ID giao dịch `COMPLETED` | `clx-tx-01` |
| 2 | `rating` | Điểm số đánh giá | Có (khi POST) | Số nguyên từ `1` đến `5` | `5` |
| 3 | `tags` | Danh sách thẻ nhận xét nhanh | Không | Mảng chuỗi thuộc `REVIEW_TAGS` | `["Đúng mô tả", "Đúng hẹn"]` |
| 4 | `comment` | Nhận xét chi tiết | Không | Chuỗi tối đa `500` ký tự | `Máy đẹp như mô tả, giao dịch nhanh.` |
| 5 | `userId` | Mã thành viên cần xem thống kê đánh giá (`GET /api/reviews?userId=...`) | Có (khi GET) | Chuỗi ID không rỗng | `usr-an` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `averageRating` | Điểm sao trung bình chính xác trên toàn bộ đánh giá | Số thập phân 1 chữ số (`0` đến `5.0`) | `4.8` |
| 2 | `totalCount` | Tổng số lượt đánh giá nhận được | Số nguyên `>= 0` | `12` |
| 3 | `tagCounts[]` | Tần suất các thẻ nhận xét nhanh | Mảng `{ tag, count }` giảm dần theo `count` | `[{ tag: "Đúng mô tả", count: 9 }]` |
| 4 | `items[]` | Danh sách đánh giá mới nhất (tối đa 50 bản ghi) | Mảng `ReviewItem` gồm `rating`, `tags`, `comment`, `transactionType`, `reviewerRole`, `reviewer`, `listing` | `[...]` |

## 9. Hậu điều kiện
- Bản ghi `Review` mới được lưu duy nhất cho cặp `(transactionId, reviewerId)` trong bảng `reviews`.
- Đối tác (`revieweeId`) nhận được 1 thông báo `REVIEW_RECEIVED` dẫn tới `/users/[revieweeId]`.
- Điểm sao trung bình trên trang cá nhân `/users/[revieweeId]` và trên các thẻ tin đăng của đối tác tự động phản ánh kết quả mới.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| **US-14.1** | `(abstract) Người dùng` | Là Người dùng, tôi muốn xem hồ sơ công khai 3 khối của người bán (ảnh bìa, tin đang bán/đã bán, đánh giá phân vai trò) để đánh giá mức độ uy tín trước khi giao dịch. | **Cao** - Thay thế hoàn toàn mô hình mở Shop cũ bằng uy tín cá nhân minh bạch. | Tài khoản chưa đặt ảnh đại diện/ảnh bìa sẽ hiển thị gradient đồng bộ và chữ cái đầu tên; các đường dẫn Shop cũ được coi là tương thích ngược sang `/users/[id]`. |
| **US-14.2** | Thành viên | Là Thành viên đã hoàn tất giao dịch mua hoặc trao đổi, tôi muốn chấm 1-5 sao kèm thẻ nhận xét nhanh để phản hồi chất lượng đối tác. | **Cao** - Xây dựng hệ thống tín nhiệm cộng đồng cho sàn C2C. | Mỗi bên chỉ gửi 1 đánh giá duy nhất không sửa/xóa sau khi gửi; phạm vi hiện tại chưa đặt giới hạn ngày đánh giá sau `COMPLETED` (có thể cân nhắc 30 ngày ở giai đoạn sau). |

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-14.1`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-14.1.1** | Happy Path | Thành viên `an@nhom5.vn` có tin đang bán, tin đã bán và nhiều đánh giá từ cả giao dịch Mua (`PURCHASE`) lẫn Trao đổi (`EXCHANGE`). | Người dùng truy cập `/users/[id]` hoặc gọi `GET /api/reviews?userId=...`. | Hiển thị đủ 3 khối, điểm `averageRating` & `totalCount` tính chính xác qua `aggregate` (không bị cắt bởi giới hạn 50 dòng), gắn đúng nhãn vai trò `EXCHANGE`/`PURCHASE`. |
| **AC-14.1.2** | Alternative | Thành viên chưa cài ảnh đại diện/ảnh bìa hoặc chưa có đánh giá nào. | Người dùng mở `/users/[id]`. | Tự hiển thị ảnh bìa gradient đồng tông với Avatar chữ cái đầu; khối đánh giá rỗng hiển thị `EmptyUfoIllustration`. |
| **AC-14.1.3** | Exception | Gọi `GET /api/reviews` thiếu `userId` hoặc mở `/users/id-khong-ton-tai`. | Gửi truy vấn. | API trả `400 VALIDATION_ERROR`; trang `/users/[id]` trả giao diện `404`. |

#### User Story ID: `US-14.2`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-14.2.1** | Happy Path | Giao dịch `completedTxId` ở trạng thái `COMPLETED`, người mua chưa đánh giá. | Người mua gửi `POST /api/reviews` với `rating = 5`, `tags = ["Đúng mô tả"]`, `comment`. | Trả `201 Created`, lưu bản ghi `Review`, gửi thông báo `REVIEW_RECEIVED` cho người bán và cập nhật lại thống kê sao. |
| **AC-14.2.2** | Alternative | Người mua mở `ReviewModal` nhưng đổi ý. | Bấm **Đóng** hoặc nhấn `Esc`. | Hộp thoại đóng lại, không gọi API và nút **Đánh giá đối tác** vẫn giữ nguyên. |
| **AC-14.2.3** | Exception | Chưa đăng nhập, người ngoài giao dịch, giao dịch đang `IN_PROGRESS`, hoặc `rating = 0` / `6`. | Gửi `POST /api/reviews`. | Trả đúng `401` (Guest), `403` (người ngoài), `409` (chưa `COMPLETED`), `400` (`rating` ngoài `1..5`). |
| **AC-14.2.4** | Timeout | Mạng gián đoạn khi bấm **Gửi đánh giá**. | Gửi `POST /api/reviews`. | Mở khóa lại nút gửi, giữ nguyên số sao, thẻ và bình luận đã nhập trong modal. |
| **AC-14.2.5** | Conflict | Người mua đã đánh giá giao dịch `completedTxId` hoặc bấm gửi đúp đồng thời. | Gửi tiếp `POST /api/reviews` cho cùng `transactionId`. | Chặn bằng kiểm tra trùng + `@@unique([transactionId, reviewerId])`, trả `409 CONFLICT`. |

## 11. Các sơ đồ phân tích của Use Case

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

#### Hình 14.1 - Sơ đồ Hoạt động UC-14: Gửi đánh giá uy tín sau giao dịch [TV4]

```mermaid
flowchart TD
    subgraph Actor["Thành viên"]
        Start(("Bắt đầu")) --> A1["Bấm Đánh giá đối tác trên giao dịch COMPLETED"]
        A1 --> A2["Chọn số sao 1 đến 5, thẻ nhận xét và bình luận"]
        A2 --> A3["Bấm Gửi đánh giá"]
        A5["Nhận xác nhận Đã đánh giá trên thẻ giao dịch"] --> End(("Kết thúc"))
        A6["Xem thông báo lỗi và chỉnh sửa hoặc đóng hộp thoại"] --> End
    end

    subgraph System["Hệ thống Elade"]
        A3 --> S1{"Đã đăng nhập và dữ liệu đầu vào hợp lệ?"}
        S1 -- "[Sai dữ liệu hoặc chưa đăng nhập]" --> E1["Trả 400 hoặc 401"]
        E1 --> A6
        S1 -- "[Hợp lệ]" --> S2{"Giao dịch tồn tại, đúng thành viên và COMPLETED?"}
        S2 -- "[Không thuộc giao dịch]" --> E2["Trả 403 FORBIDDEN"]
        E2 --> A6
        S2 -- "[Không tìm thấy]" --> E3["Trả 404 NOT_FOUND"]
        E3 --> A6
        S2 -- "[Chưa COMPLETED hoặc đã đánh giá]" --> E4["Trả 409 CONFLICT"]
        E4 --> A6
        S2 -- "[Đủ điều kiện]" --> S3["Tạo Review và gửi thông báo REVIEW_RECEIVED trong transaction"]
        S3 --> A5
    end
```

*Diễn giải:* Sơ đồ hoạt động kiểm soát chặt chẽ điều kiện `COMPLETED`, quyền thành viên của giao dịch và ràng buộc mỗi bên chỉ đánh giá 1 lần.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

#### Hình 14.2 - Sơ đồ Lớp phân tích UC-14: Đánh giá và Hồ sơ công khai [TV4]

```mermaid
classDiagram
    class ReviewService {
        +createReview(reviewerId, input) ReviewItem
        +getUserReviewSummary(userId) UserReviewSummary
        +getUsersReviewStatsMap(userIds) Map
    }
    class Transaction {
        +String id
        +String type
        +String status
        +DateTime completedAt
    }
    class Review {
        +String id
        +Int rating
        +String tagsJson
        +String comment
        +DateTime createdAt
    }
    class User {
        +String id
        +String fullName
        +String city
        +String avatarUrl
        +String coverUrl
    }
    class Notification {
        +String id
        +String type
        +String title
        +Boolean isRead
    }

    ReviewService ..> Review : tạo và tổng hợp aggregate
    ReviewService ..> Notification : phát REVIEW_RECEIVED
    Transaction "1" --> "0..2" Review : mở quyền đánh giá sau COMPLETED
    User "1" --> "0..*" Review : viết đánh giá
    User "1" --> "0..*" Review : nhận đánh giá
```

*Diễn giải:* Một `Transaction` sau khi `COMPLETED` sinh ra tối đa 2 `Review` (1 từ mỗi bên tham gia), tổng hợp uy tín công khai cho `User`.

### 11.3. Sơ đồ Tuần tự (Sequence Diagram)

#### Hình 14.3 - Sơ đồ Tuần tự UC-14: Gửi đánh giá và tải tổng hợp uy tín [TV4]

```mermaid
sequenceDiagram
    autonumber
    actor Member as "Thành viên"
    participant UI as "UI: ReviewModal & UserProfileTabs"
    participant API as "API: /api/reviews"
    participant SVC as "Service: review/service"
    participant DB as "Prisma / SQLite"

    Member->>+UI: Chọn số sao, thẻ nhận xét và bấm Gửi đánh giá
    UI->>+API: POST /api/reviews { transactionId, rating, tags, comment }
    API->>API: assertSameOrigin() & requireUser()
    API->>+SVC: createReview(userId, input)
    SVC->>+DB: transaction.findUnique(transactionId)
    DB-->>-SVC: Dữ liệu giao dịch
    alt [Không thuộc giao dịch, chưa COMPLETED hoặc đã đánh giá]
        SVC-->>API: Ném ReviewError (403 / 404 / 409)
        API-->>UI: { error: { code, message } }
        UI-->>Member: Hiển thị thông báo lỗi
    else [Hợp lệ]
        SVC->>+DB: $transaction: review.create + notification.create(REVIEW_RECEIVED)
        DB-->>-SVC: Bản ghi Review mới
        SVC-->>-API: ReviewItem
        API-->>-UI: 201 Created { data }
        UI-->>-Member: Đóng modal và hiển thị Đã đánh giá
    end

    Member->>+UI: Mở trang cá nhân /users/[id]
    UI->>+SVC: getUserReviewSummary(userId)
    SVC->>+DB: review.aggregate(avg, count) + review.findMany(take 50)
    DB-->>-SVC: Điểm trung bình chuẩn, tổng số và danh sách đánh giá
    SVC-->>-UI: UserReviewSummary
    UI-->>-Member: Hiển thị 3 khối hồ sơ và bộ lọc đánh giá
```

*Diễn giải:* Sơ đồ tuần tự cho thấy quy trình gửi đánh giá nguyên tử cùng thông báo và quy trình tính thống kê bằng `aggregate` độc lập với giới hạn 50 bản ghi hiển thị.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

#### Hình 14.4 - Điều kiện mở khóa quyền đánh giá theo trạng thái Giao dịch (`Transaction`) [TV4]

```mermaid
stateDiagram-v2
    [*] --> IN_PROGRESS : Khởi tạo giao dịch [Chưa được đánh giá]
    IN_PROGRESS --> CANCELLED : Hủy giao dịch [Không mở đánh giá]
    IN_PROGRESS --> COMPLETED : Đủ 2 bên xác nhận hoặc tự hoàn tất 72h [Mở quyền đánh giá 1 lần mỗi bên]
    COMPLETED --> [*]
    CANCELLED --> [*]
```

*Diễn giải:* Quyền thực hiện `POST /api/reviews` chỉ được kích hoạt khi `Transaction.status` đạt trạng thái kết thúc `COMPLETED`.
