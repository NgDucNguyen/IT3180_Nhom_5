# Thiết kế Lưu trữ Cố định (Cơ sở dữ liệu)

## 1. Lựa chọn hệ quản trị CSDL & Quy tắc ánh xạ

### 1.1. Lựa chọn hệ quản trị CSDL
- Hệ thống sử dụng **CSDL quan hệ SQLite** (`prisma/dev.db`) kết hợp **Prisma 6 ORM** (Singleton Client duy nhất tại `src/lib/prisma.ts`).
- Do SQLite thông qua Prisma không hỗ trợ kiểu `enum`, mọi cột trạng thái và phân loại đều khai báo là `String` (`TEXT`) và kiểm soát tập trung tại nguồn sự thật duy nhất `src/lib/constants.ts`.
- Mọi giá trị tiền tệ (`price`, `offeredPrice`, `cashTopUp`) lưu bằng kiểu `Int` (`INTEGER`, đơn vị VNĐ) nhằm tránh sai số làm tròn của số thực dấu phẩy động.

### 1.2. Ánh xạ từ mô hình lĩnh vực sang bảng CSDL (R1–R8)
- **R1 & R2 (Thực thể bền vững):** Ánh xạ 1-1 mỗi lớp thực thể sang 1 bảng `snake_case` số nhiều qua `@@map`: `users`, `categories`, `brands`, `listings`, `purchase_requests`, `exchange_offers`, `transactions`, `reports`, `cart_items`, `shops`, `notifications`, `admin_audit_logs`, `conversations`, `messages`, `reviews`.
- **R5 (Thuộc tính bán cấu trúc / đa trị nhẹ):** Các cấu hình kỹ thuật linh hoạt (`specsJson`), danh sách đường dẫn ảnh (`imagesJson`), thẻ đánh giá nhanh (`tagsJson`) và chi tiết bổ sung nhật ký (`metadataJson`) lưu dạng chuỗi JSON chuẩn hóa; các tập thực thể lớn cần truy vấn/lọc độc lập tách thành bảng riêng (`messages`, `notifications`, `reports`).
- **R6 (Quan hệ `N-N`):** Bảng `cart_items` biểu diễn quan hệ lưu tin giữa `users` và `listings` với khóa duy nhất tổ hợp `UNIQUE(user_id, listing_id)`; bảng `conversations` đảm bảo mỗi cặp 2 người dùng chỉ có đúng 1 cuộc hội thoại qua `UNIQUE(participant_key)`.
- **R7 (Quan hệ `1-N` & `1-1`):** Đặt khóa ngoại phía nhiều và dùng `@unique` cho quan hệ `1-1` (`transactions.purchaseRequestId`, `transactions.exchangeOfferId`, `shops.ownerId`).
- **Chiến lược tương thích ngược Legacy Shop:** Bảng `shops` được giữ lại với ghi chú `@deprecated (Legacy)` trong `prisma/schema.prisma` để không làm gián đoạn dữ liệu và các bài kiểm thử tương thích ngược sau khi hệ thống chuyển sang mô hình 2 vai trò (`USER` / `ADMIN`).

---

## 2. Sơ đồ CSDL quan hệ (ERD mức logic)

Để dễ theo dõi và tránh chồng chéo đường nối, lược đồ 15 bảng của hệ thống Elade được tách thành **2 cụm nghiệp vụ** (đồng bộ phong cách tối giản, font `Times New Roman`, có đầy đủ `PK`, `FK`, `UK`, bội số và ràng buộc `{XOR}`):

### Hình 2.1 — Sơ đồ CSDL quan hệ Cụm 1: Thương mại & Giao dịch (8 bảng cốt lõi)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'fontFamily': 'Times New Roman', 'primaryColor': '#ffffff', 'primaryBorderColor': '#1a1a1a', 'primaryTextColor': '#000000', 'lineColor': '#1a1a1a', 'secondaryColor': '#f2f2f2', 'tertiaryColor': '#ffffff'}}}%%
erDiagram
    categories ||--o{ listings : "phân loại"
    brands |o--o{ listings : "thuộc hãng"
    users ||--o{ listings : "đăng bán"
    users ||--o{ purchase_requests : "gửi mua"
    listings ||--o{ purchase_requests : "nhận mua"
    listings ||--o{ exchange_offers : "đổi 2 thiết bị"
    purchase_requests |o--o| transactions : "nguồn mua (XOR)"
    exchange_offers |o--o| transactions : "nguồn đổi (XOR)"
    users ||--o{ transactions : "tham gia mua/bán"
    listings ||--o{ transactions : "thiết bị giao dịch"
    transactions ||--o{ reviews : "được đánh giá (0..2)"
    users ||--o{ reviews : "viết / nhận đánh giá"

    users {
        string id PK "Khóa chính"
        string email UK "Email duy nhất"
        string full_name "Họ tên"
        string role "USER / ADMIN"
        string status "ACTIVE / LOCKED"
    }
    categories {
        string id PK "Khóa chính"
        string slug UK "Mã định danh URL"
        string name "Tên danh mục"
    }
    brands {
        string id PK "Khóa chính"
        string slug UK "Mã định danh URL"
        string name "Tên thương hiệu"
    }
    listings {
        string id PK "Khóa chính"
        string seller_id FK "Chủ tin đăng"
        string category_id FK "Danh mục"
        string brand_id FK "Thương hiệu (tùy chọn)"
        string title "Tiêu đề thiết bị"
        int price "Giá niêm yết (VNĐ)"
        string status "Trạng thái tin đăng"
    }
    purchase_requests {
        string id PK "Khóa chính"
        string listing_id FK "Tin muốn mua"
        string buyer_id FK "Người gửi mua"
        int offered_price "Giá đề nghị (VNĐ)"
        string status "Trạng thái đơn"
    }
    exchange_offers {
        string id PK "Khóa chính"
        string target_listing_id FK "Thiết bị muốn đổi"
        string offered_listing_id FK "Thiết bị đem đổi"
        string proposer_id FK "Người đề nghị"
        int cash_top_up "Tiền bù thêm (VNĐ)"
        string status "Trạng thái đề nghị"
    }
    transactions {
        string id PK "Khóa chính"
        string listing_id FK "Thiết bị chính"
        string buyer_id FK "Người mua / đề nghị"
        string seller_id FK "Người bán / nhận đổi"
        string purchase_request_id FK "UK - Nguồn mua (XOR)"
        string exchange_offer_id FK "UK - Nguồn đổi (XOR)"
        string type "PURCHASE / EXCHANGE"
        string status "Trạng thái giao dịch"
    }
    reviews {
        string id PK "Khóa chính"
        string transaction_id FK "Giao dịch hoàn tất"
        string reviewer_id FK "UK với transaction_id"
        string reviewee_id FK "Người được đánh giá"
        int rating "Số sao (1-5)"
        string comment "Nhận xét"
    }
```

### Hình 2.2 — Sơ đồ CSDL quan hệ Cụm 2: Tương tác & Quản trị (7 bảng còn lại + 2 bảng neo)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'fontFamily': 'Times New Roman', 'primaryColor': '#ffffff', 'primaryBorderColor': '#1a1a1a', 'primaryTextColor': '#000000', 'lineColor': '#1a1a1a', 'secondaryColor': '#f2f2f2', 'tertiaryColor': '#ffffff'}}}%%
erDiagram
    users ||--o{ notifications : "nhận thông báo"
    users ||--o{ admin_audit_logs : "ghi nhật ký"
    users ||--o{ conversations : "chat 1-1"
    users ||--o{ cart_items : "lưu tin"
    users ||--o{ reports : "gửi báo cáo"
    users ||--o| shops : "tương thích cũ (0..1)"
    conversations ||--o{ messages : "chứa tin nhắn"
    listings ||--o{ conversations : "khởi tạo chat"
    listings |o--o{ messages : "đính kèm tin"
    listings ||--o{ cart_items : "được lưu"
    listings ||--o{ reports : "bị báo cáo"

    users {
        string id PK "Bảng neo từ Cụm 1"
        string email UK "Email duy nhất"
        string role "USER / ADMIN"
    }
    listings {
        string id PK "Bảng neo từ Cụm 1"
        string seller_id FK "Chủ tin đăng"
        string status "Trạng thái tin"
    }
    notifications {
        string id PK "Khóa chính"
        string user_id FK "Người nhận"
        string type "Loại thông báo"
        string title "Tiêu đề"
        boolean is_read "Đã đọc"
    }
    conversations {
        string id PK "Khóa chính"
        string participant_key UK "Cặp chat duy nhất"
        string listing_id FK "Tin khởi tạo"
        string buyer_id FK "Thành viên 1"
        string seller_id FK "Thành viên 2"
        datetime last_message_at "Tin mới nhất"
    }
    messages {
        string id PK "Khóa chính"
        string conversation_id FK "Thuộc hội thoại"
        string sender_id FK "Người gửi"
        string listing_id FK "Tin đính kèm (tùy chọn)"
        string content "Nội dung tin nhắn"
        boolean is_read "Đã đọc"
    }
    cart_items {
        string id PK "Khóa chính"
        string user_id FK "UK với listing_id"
        string listing_id FK "Tin đã lưu"
    }
    reports {
        string id PK "Khóa chính"
        string reporter_id FK "Người báo cáo"
        string listing_id FK "Tin bị báo cáo"
        string reason "Lý do báo cáo"
        string status "Trạng thái xử lý"
    }
    admin_audit_logs {
        string id PK "Khóa chính"
        string admin_id FK "Admin thực hiện"
        string action "Duyệt / khóa / gỡ"
        string target_type "Loại đối tượng"
        string target_id "Mã đối tượng"
        string reason "Lý do xử lý"
    }
    shops {
        string id PK "Khóa chính"
        string owner_id FK "UK - Chủ sở hữu (cũ)"
        string slug UK "Giữ tương thích cũ"
    }
```

**Nguyên tắc Thiết kế & Toàn vẹn CSDL (tóm tắt):**
- **Chuẩn hóa 3NF (15 bảng):** Không lưu trường đa trị hoặc cột lặp (`1NF`); tách riêng `categories`, `brands`, `users` khỏi `listings` và `transactions` để loại bỏ dư thừa và phụ thuộc bắc cầu (`2NF`, `3NF`).
- **Khóa ngoại & Ràng buộc duy nhất (`FK` / `UK`):** Khóa ngoại ngăn dữ liệu mồ côi (`onDelete: Cascade` cho `cart_items`, `notifications`, `messages`, `reviews`; `onDelete: SetNull` cho `messages.listingId`; `onDelete: Restrict` cho `conversations.listingId` để tránh xóa nhầm 1 tin làm mất toàn bộ lịch sử chat 1-1); khóa duy nhất chặn trùng lặp nghiệp vụ (`conversations.participantKey`, `cart_items(userId, listingId)`, `reviews(transactionId, reviewerId)`, và `{XOR}` giữa `transactions.purchaseRequestId` với `transactions.exchangeOfferId`).
- **Bảo vệ CSDL & Chống bán trùng trên SQLite:** Mọi thao tác chấp nhận mua hoặc trao đổi 2 thiết bị chạy trong **giao dịch nguyên tử (`$transaction`)** kết hợp khóa ghi loại trừ của SQLite và kiểm tra điều kiện `status = 'ACTIVE'`; mọi thao tác quản trị được ghi vào `admin_audit_logs` để truy vết.

**Tóm tắt các mối quan hệ giữa 15 bảng:**
- `users` (`1`) — `listings` (`0..*`): một thành viên có thể đăng nhiều tin; khóa ngoại `sellerId` mặc định hạn chế xóa cha khi còn tin.
- `categories` (`1`) — `listings` (`0..*`): mỗi tin đăng bắt buộc thuộc đúng 1 danh mục (`categoryId`).
- `brands` (`0..1`) — `listings` (`0..*`): `brandId` cho phép `NULL` với linh kiện/phụ kiện không có thương hiệu.
- `listings` (`1`) — `purchase_requests` (`0..*`) và `users` (`1`) — `purchase_requests` (`0..*`).
- `listings` (`1`) — `exchange_offers` (`0..*`) qua 2 vai trò `targetListingId` và `offeredListingId`; `users` (`1`) — `exchange_offers` (`0..*`) qua `proposerId` và `receiverId`.
- `purchase_requests` (`0..1`) — `transactions` (`0..1`) và `exchange_offers` (`0..1`) — `transactions` (`0..1`) qua cặp khóa ngoại `@unique`.
- `transactions` (`1`) — `reviews` (`0..2`): mỗi bên trong giao dịch `COMPLETED` đánh giá tối đa 1 lần (`@@unique([transactionId, reviewerId])`), `onDelete: Cascade`.
- `users` & `listings` — `cart_items`: `onDelete: Cascade`; `users` — `notifications`: `onDelete: Cascade`; `conversations` — `messages`: `onDelete: Cascade`; `listings` — `conversations`: `onDelete: Restrict` (ngăn xóa nhầm tin đăng làm bay lịch sử chat 1-1 dùng chung giữa 2 thành viên); `listings` — `messages`: `onDelete: SetNull` để không mất lịch sử tin nhắn nếu tin đính kèm bị xóa sau này.

---

## 3. Đặc tả chi tiết 15 bảng CSDL

*(Lưu ý: Prisma mặc định giữ tên cột camelCase trong SQLite trừ khi dùng `@map`; tên bảng vật lý ánh xạ theo `@@map`.)*

### 3.1. Bảng `users` (Tài khoản người dùng)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `TEXT (CUID)` | `PRIMARY KEY` | Mã định danh người dùng |
| 2 | `email` | `TEXT` | `NOT NULL, UNIQUE` | Email đăng nhập duy nhất |
| 3 | `passwordHash` | `TEXT` | `NOT NULL` | Chuỗi băm `bcryptjs` (cost 10) |
| 4 | `fullName` | `TEXT` | `NOT NULL` | Họ và tên hiển thị |
| 5 | `phone` | `TEXT` | `NULLABLE` | Số điện thoại liên hệ |
| 6 | `city` | `TEXT` | `NOT NULL, DEFAULT 'Hà Nội'` | Khu vực giao dịch |
| 7 | `avatarUrl` | `TEXT` | `NULLABLE` | Đường dẫn ảnh đại diện |
| 8 | `coverUrl` | `TEXT` | `NULLABLE` | Đường dẫn ảnh bìa hồ sơ |
| 9 | `role` | `TEXT` | `NOT NULL, DEFAULT 'USER'` | `USER`, `SELLER` (legacy), `ADMIN` |
| 10 | `status` | `TEXT` | `NOT NULL, DEFAULT 'ACTIVE'` | `ACTIVE` hoặc `LOCKED` |
| 11 | `tokenVersion` | `INTEGER` | `NOT NULL, DEFAULT 0` | Số phiên bản JWT để thu hồi toàn bộ phiên cũ khi đổi mật khẩu hoặc `logout-all` |
| 12 | `createdAt` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo tài khoản |
| 13 | `updatedAt` | `DATETIME` | `NOT NULL` | Thời điểm cập nhật gần nhất |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | *Không có* | | | |

### 3.2. Bảng `categories` (Danh mục thiết bị)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `TEXT (CUID)` | `PRIMARY KEY` | Mã danh mục |
| 2 | `name` | `TEXT` | `NOT NULL` | Tên danh mục |
| 3 | `slug` | `TEXT` | `NOT NULL, UNIQUE` | Slug URL duy nhất |
| 4 | `description` | `TEXT` | `NULLABLE` | Mô tả ngắn danh mục |
| 5 | `icon` | `TEXT` | `NULLABLE` | Khóa SVG icon hoặc `/images/*.svg` |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | *Không có* | | | |

### 3.3. Bảng `brands` (Thương hiệu)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `TEXT (CUID)` | `PRIMARY KEY` | Mã thương hiệu |
| 2 | `name` | `TEXT` | `NOT NULL` | Tên thương hiệu |
| 3 | `slug` | `TEXT` | `NOT NULL, UNIQUE` | Slug URL duy nhất |
| 4 | `logoUrl` | `TEXT` | `NULLABLE` | Đường dẫn ảnh logo |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | *Không có* | | | |

### 3.4. Bảng `listings` (Tin đăng thiết bị)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `TEXT (CUID)` | `PRIMARY KEY` | Mã tin đăng |
| 2 | `sellerId` | `TEXT` | `NOT NULL, FK -> users(id)` | Chủ sở hữu tin đăng |
| 3 | `categoryId` | `TEXT` | `NOT NULL, FK -> categories(id)` | Danh mục thiết bị |
| 4 | `brandId` | `TEXT` | `NULLABLE, FK -> brands(id)` | Thương hiệu (tùy chọn) |
| 5 | `title` | `TEXT` | `NOT NULL` | Tiêu đề tin đăng |
| 6 | `description` | `TEXT` | `NOT NULL` | Mô tả chi tiết thiết bị |
| 7 | `price` | `INTEGER` | `NOT NULL` | Giá bán (VNĐ) |
| 8 | `condition` | `TEXT` | `NOT NULL, DEFAULT 'GOOD'` | `NEW`, `LIKE_NEW`, `GOOD`, `FAIR` |
| 9 | `specsJson` | `TEXT` | `NULLABLE` | Thông số kỹ thuật dạng JSON |
| 10 | `imagesJson` | `TEXT` | `NULLABLE` | Mảng URL ảnh dạng JSON |
| 11 | `allowExchange` | `BOOLEAN` | `NOT NULL, DEFAULT false` | Cho phép nhận đề nghị trao đổi |
| 12 | `exchangePreference` | `TEXT` | `NULLABLE` | Mong muốn trao đổi |
| 13 | `status` | `TEXT` | `NOT NULL, DEFAULT 'PENDING'` | Trạng thái vòng đời Listing |
| 14 | `createdAt` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo tin |
| 15 | `updatedAt` | `DATETIME` | `NOT NULL` | Thời điểm sửa gần nhất (kiểm soát xung đột) |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | `sellerId -> users(id)`, `categoryId -> categories(id)`, `brandId -> brands(id)` | | | |

### 3.5. Bảng `purchase_requests` (Yêu cầu mua)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `TEXT (CUID)` | `PRIMARY KEY` | Mã yêu cầu mua |
| 2 | `listingId` | `TEXT` | `NOT NULL, FK -> listings(id)` | Tin đăng mục tiêu |
| 3 | `buyerId` | `TEXT` | `NOT NULL, FK -> users(id)` | Người gửi yêu cầu |
| 4 | `offeredPrice` | `INTEGER` | `NOT NULL` | Giá đề nghị (VNĐ; `0` = theo giá niêm yết) |
| 5 | `message` | `TEXT` | `NULLABLE` | Lời nhắn đính kèm |
| 6 | `status` | `TEXT` | `NOT NULL, DEFAULT 'PENDING'` | `PENDING`, `ACCEPTED`, `REJECTED`, `CANCELLED` |
| 7 | `createdAt` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm gửi |
| 8 | `updatedAt` | `DATETIME` | `NOT NULL` | Thời điểm cập nhật |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | `listingId -> listings(id)`, `buyerId -> users(id)` | | | |

### 3.6. Bảng `exchange_offers` (Đề nghị trao đổi)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `TEXT (CUID)` | `PRIMARY KEY` | Mã đề nghị trao đổi |
| 2 | `targetListingId` | `TEXT` | `NOT NULL, FK -> listings(id)` | Thiết bị muốn nhận |
| 3 | `offeredListingId` | `TEXT` | `NOT NULL, FK -> listings(id)` | Thiết bị mang đi đổi |
| 4 | `proposerId` | `TEXT` | `NOT NULL, FK -> users(id)` | Người gửi đề nghị |
| 5 | `receiverId` | `TEXT` | `NOT NULL, FK -> users(id)` | Chủ thiết bị mục tiêu |
| 6 | `cashTopUp` | `INTEGER` | `NOT NULL, DEFAULT 0` | Tiền bù thêm (VNĐ) |
| 7 | `message` | `TEXT` | `NULLABLE` | Lời nhắn trao đổi |
| 8 | `status` | `TEXT` | `NOT NULL, DEFAULT 'PENDING'` | `PENDING`, `ACCEPTED`, `REJECTED`, `CANCELLED` |
| 9 | `createdAt` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo |
| 10 | `updatedAt` | `DATETIME` | `NOT NULL` | Thời điểm cập nhật |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | `targetListingId -> listings(id)`, `offeredListingId -> listings(id)`, `proposerId -> users(id)`, `receiverId -> users(id)` | | | |

### 3.7. Bảng `transactions` (Giao dịch)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `TEXT (CUID)` | `PRIMARY KEY` | Mã giao dịch |
| 2 | `type` | `TEXT` | `NOT NULL` | `PURCHASE` hoặc `EXCHANGE` |
| 3 | `listingId` | `TEXT` | `NOT NULL, FK -> listings(id)` | Thiết bị chính |
| 4 | `secondaryListingId` | `TEXT` | `NULLABLE, FK -> listings(id)` | Thiết bị phụ (khi `EXCHANGE`) |
| 5 | `buyerId` | `TEXT` | `NOT NULL, FK -> users(id)` | Người mua / Người đề nghị đổi |
| 6 | `sellerId` | `TEXT` | `NOT NULL, FK -> users(id)` | Người bán / Người nhận đổi |
| 7 | `purchaseRequestId` | `TEXT` | `NULLABLE, UNIQUE, FK -> purchase_requests(id)` | Nguồn từ yêu cầu mua (`1-1`) |
| 8 | `exchangeOfferId` | `TEXT` | `NULLABLE, UNIQUE, FK -> exchange_offers(id)` | Nguồn từ đề nghị trao đổi (`1-1`) |
| 9 | `buyerConfirmed` | `BOOLEAN` | `NOT NULL, DEFAULT false` | Cờ xác nhận phía người mua |
| 10 | `sellerConfirmed` | `BOOLEAN` | `NOT NULL, DEFAULT false` | Cờ xác nhận phía người bán |
| 11 | `firstConfirmedAt` | `DATETIME` | `NULLABLE` | Mốc bắt đầu đếm ngược 72 giờ |
| 12 | `lastRemindedAt` | `DATETIME` | `NULLABLE` | Mốc nhắc đối tác (giãn cách 12 giờ) |
| 13 | `status` | `TEXT` | `NOT NULL, DEFAULT 'IN_PROGRESS'` | `IN_PROGRESS`, `DISPUTED`, `COMPLETED`, `CANCELLED` |
| 14 | `disputedAt` | `DATETIME` | `NULLABLE` | Mốc đóng băng bộ đếm 7 ngày / 72 giờ khi có tranh chấp |
| 15 | `disputedById` | `TEXT` | `NULLABLE, FK -> users(id)` | Thành viên gửi báo tranh chấp (`buyerId` hoặc `sellerId`) |
| 16 | `disputeReason` | `TEXT` | `NULLABLE` | Lý do tranh chấp do thành viên gửi |
| 17 | `resolutionType` | `TEXT` | `NULLABLE` | `MUTUAL_CONFIRMED`, `AUTO_COMPLETED`, `USER_CANCELLED`, `AUTO_CANCELLED`, `ADMIN_CANCELLED`, `ADMIN_COMPLETED` |
| 18 | `resolutionReason` | `TEXT` | `NULLABLE` | Lý do hủy hoặc kết luận phân xử của Admin |
| 19 | `completedAt` | `DATETIME` | `NULLABLE` | Thời điểm hoàn tất |
| 20 | `createdAt` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm phát sinh giao dịch |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | `listingId -> listings(id)`, `secondaryListingId -> listings(id)`, `buyerId -> users(id)`, `sellerId -> users(id)`, `disputedById -> users(id)`, `purchaseRequestId -> purchase_requests(id)`, `exchangeOfferId -> exchange_offers(id)` | | | |

### 3.8. Bảng `reports` (Báo cáo vi phạm)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `TEXT (CUID)` | `PRIMARY KEY` | Mã báo cáo |
| 2 | `reporterId` | `TEXT` | `NOT NULL, FK -> users(id)` | Người gửi báo cáo |
| 3 | `listingId` | `TEXT` | `NOT NULL, FK -> listings(id)` | Tin bị báo cáo |
| 4 | `reason` | `TEXT` | `NOT NULL` | Lý do vi phạm |
| 5 | `description` | `TEXT` | `NULLABLE` | Mô tả chi tiết |
| 6 | `status` | `TEXT` | `NOT NULL, DEFAULT 'PENDING'` | `PENDING`, `RESOLVED`, `DISMISSED` |
| 7 | `adminNote` | `TEXT` | `NULLABLE` | Ghi chú xử lý của Admin |
| 8 | `createdAt` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm báo cáo |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | `reporterId -> users(id)`, `listingId -> listings(id)` | | | |

### 3.9. Bảng `cart_items` (Tin đã lưu)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `TEXT (CUID)` | `PRIMARY KEY` | Mã bản ghi lưu tin |
| 2 | `userId` | `TEXT` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Người lưu tin |
| 3 | `listingId` | `TEXT` | `NOT NULL, FK -> listings(id) ON DELETE CASCADE` | Tin được lưu |
| 4 | `createdAt` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm lưu |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | `userId -> users(id)`, `listingId -> listings(id)` (`UNIQUE(userId, listingId)`) | | | |

### 3.10. Bảng `shops` (`@deprecated Legacy` — giữ tương thích ngược)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `TEXT (CUID)` | `PRIMARY KEY` | Mã hồ sơ Shop legacy |
| 2 | `ownerId` | `TEXT` | `NOT NULL, UNIQUE, FK -> users(id) ON DELETE CASCADE` | Chủ sở hữu (`1-1`) |
| 3 | `name` | `TEXT` | `NOT NULL` | Tên Shop cũ |
| 4 | `slug` | `TEXT` | `NOT NULL, UNIQUE` | Slug Shop cũ |
| 5 | `avatarUrl` | `TEXT` | `NULLABLE` | Ảnh đại diện legacy |
| 6 | `tagline` | `TEXT` | `NULLABLE` | Khẩu hiệu legacy |
| 7 | `description` | `TEXT` | `NULLABLE` | Mô tả legacy |
| 8 | `city` | `TEXT` | `NOT NULL, DEFAULT 'Hà Nội'` | Khu vực |
| 9 | `address` | `TEXT` | `NULLABLE` | Địa chỉ legacy |
| 10 | `contactPhone` | `TEXT` | `NULLABLE` | Số điện thoại liên hệ legacy |
| 11 | `bannerTheme` | `TEXT` | `NOT NULL, DEFAULT 'indigo'` | Chủ đề màu |
| 12 | `isVerified` | `BOOLEAN` | `NOT NULL, DEFAULT false` | Cờ xác minh legacy |
| 13 | `createdAt` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo |
| 14 | `updatedAt` | `DATETIME` | `NOT NULL` | Thời điểm cập nhật |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | `ownerId -> users(id)` | | | |

### 3.11. Bảng `notifications` (Thông báo)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `TEXT (CUID)` | `PRIMARY KEY` | Mã thông báo |
| 2 | `userId` | `TEXT` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Người nhận |
| 3 | `type` | `TEXT` | `NOT NULL` | Thuộc `NOTIFICATION_TYPE` (18 loại) |
| 4 | `title` | `TEXT` | `NOT NULL` | Tiêu đề ngắn |
| 5 | `message` | `TEXT` | `NOT NULL` | Nội dung chi tiết |
| 6 | `link` | `TEXT` | `NOT NULL` | Đường dẫn nội bộ đã lọc an toàn (`/`) |
| 7 | `isRead` | `BOOLEAN` | `NOT NULL, DEFAULT false` | Trạng thái đã đọc |
| 8 | `createdAt` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm phát sinh |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | `userId -> users(id)` | | | |

### 3.12. Bảng `admin_audit_logs` (Nhật ký kiểm duyệt Admin)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `TEXT (CUID)` | `PRIMARY KEY` | Mã nhật ký |
| 2 | `adminId` | `TEXT` | `NOT NULL, FK -> users(id)` | Quản trị viên thực hiện |
| 3 | `action` | `TEXT` | `NOT NULL` | Thuộc `AUDIT_ACTION` |
| 4 | `targetType` | `TEXT` | `NOT NULL` | `LISTING`, `REPORT`, `USER`, `CATEGORY`, `BRAND`, `TRANSACTION`, `SHOP` (legacy) |
| 5 | `targetId` | `TEXT` | `NOT NULL` | Mã bản ghi chịu tác động |
| 6 | `reason` | `TEXT` | `NULLABLE` | Lý do thực hiện |
| 7 | `metadataJson` | `TEXT` | `NULLABLE` | Dữ liệu ngữ cảnh dạng JSON |
| 8 | `createdAt` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm ghi vết |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | `adminId -> users(id)` | | | |

### 3.13. Bảng `conversations` (Hội thoại 1-1)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `TEXT (CUID)` | `PRIMARY KEY` | Mã cuộc hội thoại |
| 2 | `participantKey` | `TEXT` | `NOT NULL, UNIQUE` | Cặp ID sắp xếp tăng dần (`id1:id2`) |
| 3 | `listingId` | `TEXT` | `NOT NULL, FK -> listings(id) ON DELETE RESTRICT` | Tin đăng khởi tạo ngữ cảnh (chặn xóa nhầm tin làm mất lịch sử chat 1-1) |
| 4 | `buyerId` | `TEXT` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Thành viên thứ nhất |
| 5 | `sellerId` | `TEXT` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Thành viên thứ hai |
| 6 | `lastMessageAt` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Dùng sắp xếp hộp thư |
| 7 | `createdAt` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | `listingId -> listings(id)`, `buyerId -> users(id)`, `sellerId -> users(id)` | | | |

### 3.14. Bảng `messages` (Tin nhắn 1-1)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `TEXT (CUID)` | `PRIMARY KEY` | Mã tin nhắn |
| 2 | `conversationId` | `TEXT` | `NOT NULL, FK -> conversations(id) ON DELETE CASCADE` | Thuộc hội thoại |
| 3 | `senderId` | `TEXT` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Người gửi |
| 4 | `listingId` | `TEXT` | `NULLABLE, FK -> listings(id) ON DELETE SET NULL` | Sản phẩm đính kèm theo từng tin nhắn |
| 5 | `content` | `TEXT` | `NOT NULL` | Nội dung tin nhắn |
| 6 | `isRead` | `BOOLEAN` | `NOT NULL, DEFAULT false` | Cờ đã đọc |
| 7 | `createdAt` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm gửi |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | `conversationId -> conversations(id)`, `senderId -> users(id)`, `listingId -> listings(id)` | | | |

### 3.15. Bảng `reviews` (Đánh giá uy tín sau giao dịch)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `TEXT (CUID)` | `PRIMARY KEY` | Mã đánh giá |
| 2 | `transactionId` | `TEXT` | `NOT NULL, FK -> transactions(id) ON DELETE CASCADE` | Giao dịch `COMPLETED` |
| 3 | `reviewerId` | `TEXT` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Người viết đánh giá |
| 4 | `revieweeId` | `TEXT` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Người được đánh giá |
| 5 | `rating` | `INTEGER` | `NOT NULL` | Số sao từ `1` đến `5` |
| 6 | `tagsJson` | `TEXT` | `NULLABLE` | Mảng thẻ nhận xét nhanh JSON |
| 7 | `comment` | `TEXT` | `NULLABLE` | Nhận xét tự do |
| 8 | `createdAt` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm đánh giá |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | `transactionId -> transactions(id)`, `reviewerId -> users(id)`, `revieweeId -> users(id)` (`UNIQUE(transactionId, reviewerId)`) | | | |
| **Chỉ mục duy nhất** | `(transactionId, reviewerId)` | | `UNIQUE` | Mỗi bên chỉ đánh giá 1 lần mỗi giao dịch |

---

## 4. Kiểm chứng chuẩn hóa 3NF & Tối ưu chỉ mục

### 4.1. Kiểm chứng các dạng chuẩn (1NF, 2NF, 3NF)
- **1NF:** Mọi bảng đều có khóa chính nguyên tử (`id` dạng CUID). Các tập thực thể lớn như tin nhắn (`messages`), thông báo (`notifications`), báo cáo (`reports`) được tách bảng chuẩn. Các trường JSON (`specsJson`, `imagesJson`, `tagsJson`, `metadataJson`) là phi chuẩn hóa có chủ đích cho thuộc tính bán cấu trúc/tùy biến mà SQLite không hỗ trợ kiểu mảng/JSON gốc, luôn được parse/validate trước khi lưu.
- **2NF:** Không có bảng nào dùng khóa chính tổ hợp mà tồn tại thuộc tính phụ thuộc bộ phận; mọi khóa duy nhất tổ hợp (`cart_items(userId, listingId)`, `reviews(transactionId, reviewerId)`) đều trỏ về thực thể định danh duy nhất.
- **3NF:** Không có phụ thuộc bắc cầu giữa các cột không khóa trong cùng một bảng (thông tin người bán không lặp lại trong `listings`, thông tin danh mục/thương hiệu chỉ tham chiếu qua `categoryId` / `brandId`). Riêng `ExchangeOffer.receiverId` lưu trực tiếp chủ tin mục tiêu để lập chỉ mục truy vấn hộp thư đến nhanh mà không cần join qua `listings`.

### 4.2. Chỉ mục tối ưu truy vấn (`@@index` / `@@unique`)

| Bảng | Cột đánh chỉ mục / Unique | Mục đích tối ưu |
|---|---|---|
| `users` | `UNIQUE(email)`, `(role)`, `(status)` | Đăng nhập, lọc danh sách Admin, đếm theo vai trò |
| `categories`, `brands` | `UNIQUE(slug)` | Tìm nhanh theo slug, chống trùng khi tạo/tự nhập |
| `listings` | `(sellerId)`, `(sellerId, status)`, `(sellerId, createdAt)`, `(categoryId)`, `(brandId)`, `(categoryId, status)`, `(brandId, status)`, `(status, createdAt)` | Lọc khám phá, quản lý tin cá nhân theo trạng thái/thời gian, đếm `activeListingCount`, phân trang mới nhất |
| `purchase_requests` | `(listingId, status)`, `(buyerId)`, `(buyerId, listingId, status)` | Lấy đơn chờ theo tin, kiểm tra đơn trùng của người mua, từ chối cạnh tranh khi chốt đơn |
| `exchange_offers` | `(targetListingId, status)`, `(offeredListingId, status)`, `(proposerId)`, `(receiverId)` | Danh sách đề nghị gửi/nhận, khóa và từ chối chéo cả 2 máy |
| `transactions` | `UNIQUE(purchaseRequestId)`, `UNIQUE(exchangeOfferId)`, `(status)`, `(status, createdAt)`, `(buyerId)`, `(sellerId)`, `(disputedById)`, `(listingId)`, `(secondaryListingId)` | Đảm bảo 1 đơn -> tối đa 1 giao dịch, đối soát giao dịch treo, tra cứu tin thứ hai trong trao đổi và lọc tranh chấp `DISPUTED` |
| `reports` | `(status)`, `(listingId)`, `(listingId, status)`, `(reporterId)`, `(reporterId, listingId, status)` | Kiểm tra ngưỡng 3 báo cáo Lớp 2, chặn báo cáo trùng, lọc hàng chờ Admin |
| `cart_items` | `UNIQUE(userId, listingId)`, `(userId, createdAt)`, `(listingId)` | Chống lưu trùng, tải danh sách Tin đã lưu |
| `shops` | `UNIQUE(ownerId)`, `UNIQUE(slug)` | Legacy storefront lookup |
| `notifications` | `(userId, isRead, createdAt)` | Đếm badge chưa đọc và tải thông báo mới nhất |
| `admin_audit_logs` | `(adminId, createdAt)`, `(targetType, targetId)` | Lọc nhật ký kiểm duyệt theo Admin hoặc đối tượng |
| `conversations` | `UNIQUE(participantKey)`, `(buyerId, lastMessageAt)`, `(sellerId, lastMessageAt)`, `(listingId)` | Chống trùng hội thoại 1-1 và sắp xếp hộp thư |
| `messages` | `(conversationId, createdAt)`, `(senderId)`, `(listingId)` | Nạp 150 tin nhắn mới nhất và đếm tin chưa đọc |
| `reviews` | `UNIQUE(transactionId, reviewerId)`, `(revieweeId, createdAt)`, `(reviewerId)` | Chặn đánh giá trùng, tính điểm uy tín hồ sơ công khai |

---

## 5. Thiết kế tầng truy cập dữ liệu (Prisma Singleton & Feature Services)

| Module / Service | Bảng phụ trách chính | Phương thức / Trách nhiệm truy cập |
|---|---|---|
| `src/lib/prisma.ts` | Toàn bộ 15 bảng | Khởi tạo duy nhất 1 `PrismaClient` trên `globalThis` |
| `src/features/auth/` | `users` | Đăng ký, xác thực, đọc/sửa hồ sơ, upload ảnh, đổi mật khẩu |
| `src/features/catalog/` | `categories`, `brands`, `listings`, `admin_audit_logs` | `getCatalogCategories`, `getCategoryBySlug`, `getCatalogBrands`, `getBrandBySlug`, `create/update/delete/mergeCatalog*`, `findOrCreateCatalog*` |
| `src/features/listing/` | `listings`, `categories`, `brands`, `purchase_requests`, `exchange_offers`, `notifications` | `createListing`, `getSellerListings`, `editListing`, `toggleListingVisibility` |
| `src/features/discovery/` | `listings`, `categories`, `brands`, `reviews` | `getDiscoveryCatalog`, `getHomeFeaturedData`, `searchActiveListings`, `getListingDetailById`, `getListingsForComparison` |
| `src/features/cart/`, `chat/`, `review/` | `cart_items`, `conversations`, `messages`, `reviews` | Lưu tin, chat 1-1 theo `participantKey`, đánh giá sao và thống kê uy tín |
| `src/features/purchase/` & `notification/` | `purchase_requests`, `notifications` | Tạo/liệt kê/hủy yêu cầu mua, đọc & đánh dấu thông báo |
| `src/features/transaction/` | `transactions`, `purchase_requests`, `exchange_offers`, `listings`, `notifications`, `admin_audit_logs` | `acceptPurchaseRequest`, `rejectPurchaseRequest`, `listUserTransactions`, `confirmTransaction`, `cancelTransaction`, `reconcileExpiredTransactions`, `remindTransactionPartner`, `cancelTransactionByAdmin` |
| `src/features/exchange/` | `exchange_offers`, `transactions`, `listings`, `purchase_requests`, `notifications` | `createExchangeOffer`, `listExchangeOffers`, `acceptExchangeOffer`, `updateExchangeOfferStatus` |
| `src/features/admin/` | `reports`, `listings`, `users`, `transactions`, `admin_audit_logs`, `notifications` | `createListingReport`, `moderateListingByAdmin`, `resolveReportByAdmin`, `updateUserStatusByAdmin`, `getAdminStats`, `listAdminAuditLogs` |

---

## 6. Bảo vệ CSDL: Giao dịch & Kiểm soát xung đột đồng thời

### 6.1. Khóa nguyên tử tin đăng mua (`UC-18`) và khóa đồng thời 2 thiết bị trao đổi (`UC-22`)
- Mọi thao tác chấp nhận giao dịch bọc trong `prisma.$transaction(async (tx) => ...)`.
- Khi chấp nhận yêu cầu mua hoặc đề nghị trao đổi, hệ thống thực hiện cập nhật có điều kiện:
  - Mua bán: `tx.listing.updateMany({ where: { id: listingId, status: "ACTIVE" }, data: { status: "IN_TRANSACTION" } })`.
  - Trao đổi: thực hiện tương tự cho **cả `targetListingId` và `offeredListingId`** với điều kiện `status: "ACTIVE"`.
- Nếu `count !== 1` trên bất kỳ tin nào (do đã có giao dịch khác vừa chiếm khóa trước một tích tắc), toàn bộ `$transaction` ném lỗi để **Rollback** và trả `409 CONFLICT`, đảm bảo bất biến mỗi tin chỉ nằm trong tối đa 1 giao dịch `IN_TRANSACTION`.

### 6.2. Kiểm soát xung đột sửa tin (`Optimistic Concurrency`), xác nhận 2 chiều & gộp Catalog
- **Sửa tin (`UC-08`):** Hỗ trợ kiểm tra trường `updatedAt` (Optimistic Concurrency) và chặn sửa nếu tin đã chuyển sang `IN_TRANSACTION`, `SOLD` hoặc `EXCHANGED`.
- **Xác nhận giao dịch 2 chiều (`UC-19`):** Dùng `updateMany` kiểm tra đúng trạng thái `IN_PROGRESS` trước khi cập nhật `buyerConfirmed` / `sellerConfirmed` và `completedAt`, tránh ghi đè khi hai bên bấm xác nhận/hủy đồng thời.
- **Gộp danh mục / thương hiệu (`UC-05` / `UC-06`):** `listing.updateMany` chuyển khóa ngoại sang `targetId`, `delete` bản ghi nguồn và `recordAdminAudit` nằm chung một `$transaction`, không để xảy ra tin đăng mồ côi danh mục.
