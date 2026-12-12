# ERD & Từ điển Dữ liệu — ElectroSwap C2C

> **Tác giả:** TV2 — System / DB Architect · **Cập nhật:** Sprint 3 (Wave 0)
> **Nguồn:** `prisma/schema.prisma` · **DBMS:** SQLite 3 (qua Prisma 6)
>
> File này là **nguồn tham chiếu chính** cho mọi thành viên. Nếu ERD và
> `schema.prisma` khác nhau, **schema.prisma là đúng** — báo TV2 để cập nhật.

---

## 1. SƠ ĐỒ ERD (MỨC LOGIC / VẬT LÝ — 12 BẢNG)

### Hình 1.1 — Sơ đồ ERD 12 bảng hệ thống ElectroSwap C2C

```mermaid
erDiagram
    USER ||--o| SHOP : "sở hữu cửa hàng (1-1)"
    USER ||--o{ LISTING : "đăng bán"
    USER ||--o{ CART_ITEM : "lưu giỏ hàng"
    USER ||--o{ PURCHASE_REQUEST : "gửi yêu cầu mua (buyer)"
    USER ||--o{ EXCHANGE_OFFER : "đề nghị trao đổi (proposer)"
    USER ||--o{ EXCHANGE_OFFER : "nhận đề nghị (receiver)"
    USER ||--o{ TRANSACTION : "mua (buyer)"
    USER ||--o{ TRANSACTION : "bán (seller)"
    USER ||--o{ REPORT : "gửi báo cáo"
    USER ||--o{ NOTIFICATION : "nhận thông báo"
    USER ||--o{ ADMIN_AUDIT_LOG : "thực hiện kiểm duyệt (admin)"

    CATEGORY ||--o{ LISTING : "phân loại"
    BRAND ||--o{ LISTING : "thuộc hãng"

    LISTING ||--o{ CART_ITEM : "được lưu vào giỏ"
    LISTING ||--o{ PURCHASE_REQUEST : "nhận yêu cầu mua"
    LISTING ||--o{ EXCHANGE_OFFER : "là thiết bị mục tiêu (target)"
    LISTING ||--o{ EXCHANGE_OFFER : "là thiết bị đem đổi (offered)"
    LISTING ||--o{ TRANSACTION : "giao dịch chính"
    LISTING ||--o{ TRANSACTION : "giao dịch phụ (trao đổi)"
    LISTING ||--o{ REPORT : "bị báo cáo"

    PURCHASE_REQUEST |o--o| TRANSACTION : "sinh ra"
    EXCHANGE_OFFER |o--o| TRANSACTION : "sinh ra"

    USER {
        string id PK "cuid()"
        string email UK "unique"
        string passwordHash "bcrypt, cost 10"
        string fullName
        string phone "nullable"
        string avatarUrl "nullable"
        string role "USER | SELLER | ADMIN"
        string status "ACTIVE | LOCKED"
        datetime createdAt
        datetime updatedAt
    }

    SHOP {
        string id PK "cuid()"
        string ownerId FK "unique, CASCADE"
        string name
        string slug UK "unique"
        string avatarUrl "nullable"
        string tagline "nullable"
        string description "nullable"
        string city "default Hà Nội"
        string address "nullable"
        string contactPhone "nullable"
        string bannerTheme "indigo | emerald | amber | rose | slate"
        boolean isVerified "default false"
        datetime createdAt
        datetime updatedAt
    }

    CATEGORY {
        string id PK "cuid()"
        string name
        string slug UK "unique"
        string description "nullable"
        string icon "nullable, emoji"
    }

    NOTIFICATION {
        string id PK "cuid()"
        string userId FK "CASCADE"
        string type "NOTIFICATION_TYPE"
        string title
        string message
        string link "internal path"
        boolean isRead "default false"
        datetime createdAt
    }

    ADMIN_AUDIT_LOG {
        string id PK "cuid()"
        string adminId FK "users(id)"
        string action "AUDIT_ACTION"
        string targetType "LISTING|REPORT|USER|SHOP|CATEGORY|BRAND"
        string targetId
        string reason "nullable"
        string metadataJson "nullable"
        datetime createdAt
    }

    BRAND {
        string id PK "cuid()"
        string name
        string slug UK "unique"
        string logoUrl "nullable"
    }

    LISTING {
        string id PK "cuid()"
        string sellerId FK
        string categoryId FK
        string brandId FK "nullable"
        string title
        string description
        int price "VND"
        string condition "NEW | LIKE_NEW | GOOD | FAIR"
        string specsJson "nullable, JSON string"
        string imagesJson "nullable, JSON string"
        boolean allowExchange "default false"
        string exchangePreference "nullable"
        string status "PENDING | ACTIVE | IN_TRANSACTION | SOLD | EXCHANGED | REJECTED | HIDDEN"
        datetime createdAt
        datetime updatedAt
    }

    CART_ITEM {
        string id PK "cuid()"
        string userId FK "unique(userId, listingId), CASCADE"
        string listingId FK "CASCADE"
        datetime createdAt
    }

    PURCHASE_REQUEST {
        string id PK "cuid()"
        string listingId FK
        string buyerId FK
        int offeredPrice "VND, 0 = theo giá niêm yết"
        string message "nullable"
        string status "PENDING | ACCEPTED | REJECTED | CANCELLED"
        datetime createdAt
        datetime updatedAt
    }

    EXCHANGE_OFFER {
        string id PK "cuid()"
        string targetListingId FK "thiết bị X muốn lấy"
        string offeredListingId FK "thiết bị Y đem đổi"
        string proposerId FK "người đề nghị"
        string receiverId FK "chủ tin X"
        int cashTopUp "VND, mặc định 0"
        string message "nullable"
        string status "PENDING | ACCEPTED | REJECTED | CANCELLED"
        datetime createdAt
        datetime updatedAt
    }

    TRANSACTION {
        string id PK "cuid()"
        string type "PURCHASE | EXCHANGE"
        string listingId FK "thiết bị chính"
        string secondaryListingId FK "nullable, chỉ khi EXCHANGE"
        string buyerId FK
        string sellerId FK
        string purchaseRequestId FK "nullable, unique"
        string exchangeOfferId FK "nullable, unique"
        boolean buyerConfirmed "mặc định false"
        boolean sellerConfirmed "mặc định false"
        string status "IN_PROGRESS | COMPLETED | CANCELLED"
        datetime completedAt "nullable"
        datetime createdAt
    }

    REPORT {
        string id PK "cuid()"
        string reporterId FK
        string listingId FK
        string reason "lý do ngắn"
        string description "nullable"
        string status "PENDING | RESOLVED | DISMISSED"
        string adminNote "nullable"
        datetime createdAt
    }
```

*Diễn giải:* Sơ đồ ERD gồm **12 bảng** ánh xạ trực tiếp từ `prisma/schema.prisma` theo quy tắc ánh xạ R1–R8 và đạt chuẩn hóa 3NF. Trong đó `Shop` mở rộng hồ sơ 1–0..1 cho `User` khi nâng cấp lên `SELLER`, `CartItem` đóng vai trò bảng liên kết N–M giữa `User` và `Listing` với ràng buộc duy nhất theo cặp `(userId, listingId)`, còn `Notification` và `AdminAuditLog` phục vụ thông báo trong ứng dụng và nhật ký kiểm duyệt quản trị.

---

## 2. QUAN HỆ CHI TIẾT

| # | Quan hệ | Cardinality | Xóa dây chuyền / Ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|
| 1 | `User` → `Listing` | 1 : N | Restrict | Một người bán đăng nhiều tin |
| 2 | `Category` → `Listing` | 1 : N | Restrict | Danh mục chứa nhiều tin |
| 3 | `Brand` → `Listing` | 0..1 : N | Nullable FK | Thương hiệu (**nullable** cho linh kiện/phụ kiện vô danh) |
| 4 | `User` → `PurchaseRequest` | 1 : N | Restrict | Người mua gửi nhiều yêu cầu |
| 5 | `Listing` → `PurchaseRequest` | 1 : N | Restrict | Một tin nhận nhiều yêu cầu (tối đa 1 được chấp nhận) |
| 6 | `User` → `ExchangeOffer` (proposer) | 1 : N | Restrict | Người đề nghị trao đổi |
| 7 | `User` → `ExchangeOffer` (receiver) | 1 : N | Restrict | Chủ tin nhận đề nghị |
| 8 | `Listing` → `ExchangeOffer` (target) | 1 : N | Restrict | Thiết bị X được nhắm tới |
| 9 | `Listing` → `ExchangeOffer` (offered) | 1 : N | Restrict | Thiết bị Y đem đi đổi |
| 10 | `PurchaseRequest` ↔ `Transaction` | 1 : 0..1 | `UNIQUE(purchaseRequestId)` | Yêu cầu được chấp nhận sinh 1 giao dịch |
| 11 | `ExchangeOffer` ↔ `Transaction` | 1 : 0..1 | `UNIQUE(exchangeOfferId)` | Đề nghị được chấp nhận sinh 1 giao dịch |
| 12 | `Listing` → `Transaction` (chính / phụ) | 1 : N | Restrict | Trao đổi dùng tới **2** listing |
| 13 | `User` → `Transaction` (buyer / seller) | 1 : N | Restrict | Lịch sử giao dịch 2 chiều |
| 14 | `User` → `Report` | 1 : N | Restrict | Người dùng báo cáo vi phạm |
| 15 | `Listing` → `Report` | 1 : N | Restrict | Một tin có thể bị báo cáo nhiều lần |
| 16 | `User` ↔ `Shop` | 1 : 0..1 | `UNIQUE(ownerId)`, `ON DELETE CASCADE` | Hồ sơ cửa hàng gắn 1-1 với tài khoản nâng cấp `SELLER` |
| 17 | `User` → `CartItem` | 1 : N | `ON DELETE CASCADE` | Giỏ hàng cá nhân lưu tin quan tâm theo từng người dùng |
| 18 | `Listing` → `CartItem` | 1 : N | `ON DELETE CASCADE` | Một tin có thể nằm trong giỏ của nhiều người dùng (tối đa 1 lần/người) |
| 19 | `User` → `Notification` | 1 : N | `ON DELETE CASCADE` | Người dùng nhận thông báo trong ứng dụng (đơn mua, trao đổi, duyệt tin) |
| 20 | `User` → `AdminAuditLog` | 1 : N | Restrict | Quản trị viên ghi nhận lịch sử kiểm duyệt & thao tác quản trị |

### Vì sao `Transaction` có 2 cột listing?

| Loại giao dịch | `listingId` | `secondaryListingId` |
|---|---|---|
| `PURCHASE` | Thiết bị được mua | `NULL` |
| `EXCHANGE` | Thiết bị X (của người nhận đề nghị) | Thiết bị Y (của người đề nghị) |

Thiết kế này cho phép dùng **một bảng duy nhất** cho cả mua bán và trao đổi, đồng thời giữ được ràng buộc "một thiết bị chỉ nằm trong tối đa 1 giao dịch `IN_PROGRESS`".

---

## 3. RÀNG BUỘC DỮ LIỆU (DB-LEVEL & APPLICATION-LEVEL)

| Ràng buộc | Cách hiện thực | Ghi chú |
|---|---|---|
| Email không trùng | `UNIQUE(email)` | Prisma `@unique` trên `users` |
| Slug danh mục/hãng/cửa hàng không trùng | `UNIQUE(slug)` | Prisma `@unique` trên `categories`, `brands`, `shops` |
| Mỗi người dùng tối đa 1 cửa hàng | `UNIQUE(ownerId)` | Prisma `@unique` trên `shops` + `onDelete: Cascade` |
| Mỗi người dùng lưu mỗi tin tối đa 1 lần trong giỏ | `UNIQUE(userId, listingId)` | Prisma `@@unique([userId, listingId])` trên `cart_items` |
| Mỗi yêu cầu mua sinh tối đa 1 giao dịch | `UNIQUE(purchaseRequestId)` | Prisma `@unique` trên `transactions` |
| Mỗi đề nghị trao đổi sinh tối đa 1 giao dịch | `UNIQUE(exchangeOfferId)` | Prisma `@unique` trên `transactions` |
| Khóa ngoại hợp lệ | FK của Prisma | SQLite bật `PRAGMA foreign_keys = ON` |
| Không trùng listing khi chốt giao dịch | **Logic nghiệp vụ nguyên tử** (`prisma.$transaction`) | Kiểm tra & khóa trạng thái `ACTIVE → IN_TRANSACTION` trong cùng transaction |

> **Lưu ý SQLite:** SQLite không hỗ trợ `enum` và Prisma `db push` không sinh `CHECK` / `partial unique index`. Vì vậy:
> - **Giá trị hợp lệ** của trạng thái/vai trò được quản lý tập trung tại `src/lib/constants.ts` và kiểm tra bằng `src/lib/listing-state.ts`.
> - **Chống double-booking** (1 listing nằm trong 2 giao dịch) được bảo vệ bên trong `prisma.$transaction(async (tx) => ...)` khi chấp nhận yêu cầu mua (TV6) hoặc đề nghị trao đổi (TV7).

---

## 4. TỪ ĐIỂN DỮ LIỆU (LOGICAL SCHEMA & TABLE SPEC — 12 BẢNG)

### 4.1. Bảng `users` (Model `User`)

| STT | Tên cột (Prisma / DB) | Kiểu dữ liệu | Ràng buộc (PK/FK/UK/NOT NULL/DEFAULT) | Mô tả |
|---|---|---|---|---|
| 1 | `id` | `String` (`TEXT`) | `PK`, `NOT NULL`, `DEFAULT cuid()` | Định danh duy nhất của người dùng |
| 2 | `email` | `String` (`TEXT`) | `UK`, `NOT NULL` | Email đăng nhập (chuẩn hóa chữ thường) |
| 3 | `passwordHash` | `String` (`TEXT`) | `NOT NULL` | Mật khẩu băm `bcryptjs` (cost 10), cấm trả ra client |
| 4 | `fullName` | `String` (`TEXT`) | `NOT NULL` | Họ tên hiển thị của người dùng |
| 5 | `phone` | `String?` (`TEXT`) | `NULL` | Số điện thoại liên hệ |
| 6 | `avatarUrl` | `String?` (`TEXT`) | `NULL` | Đường dẫn ảnh đại diện |
| 7 | `role` | `String` (`TEXT`) | `NOT NULL`, `DEFAULT "USER"`, `INDEX` | Vai trò: `USER`, `SELLER`, `ADMIN` |
| 8 | `status` | `String` (`TEXT`) | `NOT NULL`, `DEFAULT "ACTIVE"`, `INDEX` | Trạng thái tài khoản: `ACTIVE`, `LOCKED` |
| 9 | `createdAt` | `DateTime` (`DATETIME`) | `NOT NULL`, `DEFAULT now()` | Thời điểm tạo tài khoản |
| 10 | `updatedAt` | `DateTime` (`DATETIME`) | `NOT NULL`, `@updatedAt` | Thời điểm cập nhật hồ sơ gần nhất |

### 4.2. Bảng `shops` (Model `Shop`)

| STT | Tên cột (Prisma / DB) | Kiểu dữ liệu | Ràng buộc (PK/FK/UK/NOT NULL/DEFAULT) | Mô tả |
|---|---|---|---|---|
| 1 | `id` | `String` (`TEXT`) | `PK`, `NOT NULL`, `DEFAULT cuid()` | Định danh cửa hàng |
| 2 | `ownerId` | `String` (`TEXT`) | `FK → users(id)`, `UK`, `NOT NULL`, `ON DELETE CASCADE` | Chủ sở hữu cửa hàng (1-1 với `User`) |
| 3 | `name` | `String` (`TEXT`) | `NOT NULL` | Tên hiển thị cửa hàng |
| 4 | `slug` | `String` (`TEXT`) | `UK`, `NOT NULL`, `INDEX` | Đường dẫn định danh URL (`/shops/[slug]`) |
| 5 | `avatarUrl` | `String?` (`TEXT`) | `NULL` | Ảnh đại diện / logo cửa hàng |
| 6 | `tagline` | `String?` (`TEXT`) | `NULL` | Khẩu hiệu mô tả ngắn gian hàng |
| 7 | `description` | `String?` (`TEXT`) | `NULL` | Giới thiệu chi tiết cửa hàng |
| 8 | `city` | `String` (`TEXT`) | `NOT NULL`, `DEFAULT "Hà Nội"` | Tỉnh/thành phố hoạt động |
| 9 | `address` | `String?` (`TEXT`) | `NULL` | Địa chỉ giao dịch trực tiếp |
| 10 | `contactPhone` | `String?` (`TEXT`) | `NULL` | Số điện thoại liên hệ của cửa hàng |
| 11 | `bannerTheme` | `String` (`TEXT`) | `NOT NULL`, `DEFAULT "indigo"` | Chủ đề màu banner (`indigo`, `emerald`, `amber`, `rose`, `slate`) |
| 12 | `isVerified` | `Boolean` (`BOOLEAN`) | `NOT NULL`, `DEFAULT false` | Huy hiệu "Shop Uy Tín" do Admin xác minh |
| 13 | `createdAt` | `DateTime` (`DATETIME`) | `NOT NULL`, `DEFAULT now()` | Thời điểm mở cửa hàng |
| 14 | `updatedAt` | `DateTime` (`DATETIME`) | `NOT NULL`, `@updatedAt` | Thời điểm cập nhật thông tin cửa hàng |

### 4.3. Bảng `categories` (Model `Category`)

| STT | Tên cột (Prisma / DB) | Kiểu dữ liệu | Ràng buộc (PK/FK/UK/NOT NULL/DEFAULT) | Mô tả |
|---|---|---|---|---|
| 1 | `id` | `String` (`TEXT`) | `PK`, `NOT NULL`, `DEFAULT cuid()` | Định danh danh mục thiết bị |
| 2 | `name` | `String` (`TEXT`) | `NOT NULL` | Tên danh mục tiếng Việt (VD: Điện thoại, Laptop) |
| 3 | `slug` | `String` (`TEXT`) | `UK`, `NOT NULL` | Slug URL phục vụ lọc (`dien-thoai`, `laptop`...) |
| 4 | `description` | `String?` (`TEXT`) | `NULL` | Mô tả ngắn danh mục |
| 5 | `icon` | `String?` (`TEXT`) | `NULL` | Biểu tượng emoji hiển thị trên UI |

### 4.4. Bảng `brands` (Model `Brand`)

| STT | Tên cột (Prisma / DB) | Kiểu dữ liệu | Ràng buộc (PK/FK/UK/NOT NULL/DEFAULT) | Mô tả |
|---|---|---|---|---|
| 1 | `id` | `String` (`TEXT`) | `PK`, `NOT NULL`, `DEFAULT cuid()` | Định danh thương hiệu |
| 2 | `name` | `String` (`TEXT`) | `NOT NULL` | Tên thương hiệu (Apple, Samsung, Dell...) |
| 3 | `slug` | `String` (`TEXT`) | `UK`, `NOT NULL` | Slug URL duy nhất của thương hiệu |
| 4 | `logoUrl` | `String?` (`TEXT`) | `NULL` | Đường dẫn logo thương hiệu |

### 4.5. Bảng `listings` (Model `Listing`)

| STT | Tên cột (Prisma / DB) | Kiểu dữ liệu | Ràng buộc (PK/FK/UK/NOT NULL/DEFAULT) | Mô tả |
|---|---|---|---|---|
| 1 | `id` | `String` (`TEXT`) | `PK`, `NOT NULL`, `DEFAULT cuid()` | Định danh tin đăng thiết bị |
| 2 | `sellerId` | `String` (`TEXT`) | `FK → users(id)`, `NOT NULL`, `INDEX` | Người bán đăng tin |
| 3 | `categoryId` | `String` (`TEXT`) | `FK → categories(id)`, `NOT NULL`, `INDEX` | Danh mục thiết bị |
| 4 | `brandId` | `String?` (`TEXT`) | `FK → brands(id)`, `NULL`, `INDEX` | Thương hiệu (cho phép `NULL` với linh kiện không hãng) |
| 5 | `title` | `String` (`TEXT`) | `NOT NULL` | Tiêu đề tin đăng |
| 6 | `description` | `String` (`TEXT`) | `NOT NULL` | Mô tả chi tiết tình trạng thiết bị |
| 7 | `price` | `Int` (`INTEGER`) | `NOT NULL` | Giá bán niêm yết tính bằng VND (số nguyên) |
| 8 | `condition` | `String` (`TEXT`) | `NOT NULL`, `DEFAULT "GOOD"` | Tình trạng: `NEW`, `LIKE_NEW`, `GOOD`, `FAIR` |
| 9 | `specsJson` | `String?` (`TEXT`) | `NULL` | Chuỗi JSON cặp thông số kỹ thuật (`{"ram":"16GB"}`) |
| 10 | `imagesJson` | `String?` (`TEXT`) | `NULL` | Chuỗi JSON mảng đường dẫn ảnh thiết bị |
| 11 | `allowExchange` | `Boolean` (`BOOLEAN`) | `NOT NULL`, `DEFAULT false` | Cờ cho phép người khác đề nghị trao đổi thiết bị |
| 12 | `exchangePreference` | `String?` (`TEXT`) | `NULL` | Mong muốn trao đổi của người bán |
| 13 | `status` | `String` (`TEXT`) | `NOT NULL`, `DEFAULT "PENDING"`, `INDEX(status, createdAt)` | Trạng thái vòng đời: `PENDING`, `ACTIVE`, `IN_TRANSACTION`, `SOLD`, `EXCHANGED`, `REJECTED`, `HIDDEN` |
| 14 | `createdAt` | `DateTime` (`DATETIME`) | `NOT NULL`, `DEFAULT now()` | Thời điểm tạo tin |
| 15 | `updatedAt` | `DateTime` (`DATETIME`) | `NOT NULL`, `@updatedAt` | Thời điểm cập nhật tin gần nhất |

### 4.6. Bảng `cart_items` (Model `CartItem`)

| STT | Tên cột (Prisma / DB) | Kiểu dữ liệu | Ràng buộc (PK/FK/UK/NOT NULL/DEFAULT) | Mô tả |
|---|---|---|---|---|
| 1 | `id` | `String` (`TEXT`) | `PK`, `NOT NULL`, `DEFAULT cuid()` | Định danh mục lưu trong giỏ hàng |
| 2 | `userId` | `String` (`TEXT`) | `FK → users(id)`, `NOT NULL`, `UK(userId, listingId)`, `INDEX(userId, createdAt)`, `ON DELETE CASCADE` | Người dùng lưu tin quan tâm |
| 3 | `listingId` | `String` (`TEXT`) | `FK → listings(id)`, `NOT NULL`, `UK(userId, listingId)`, `INDEX`, `ON DELETE CASCADE` | Tin đăng được lưu (chỉ nhận tin `ACTIVE` của người khác) |
| 4 | `createdAt` | `DateTime` (`DATETIME`) | `NOT NULL`, `DEFAULT now()` | Thời điểm thêm vào giỏ hàng |

### 4.7. Bảng `purchase_requests` (Model `PurchaseRequest`)

| STT | Tên cột (Prisma / DB) | Kiểu dữ liệu | Ràng buộc (PK/FK/UK/NOT NULL/DEFAULT) | Mô tả |
|---|---|---|---|---|
| 1 | `id` | `String` (`TEXT`) | `PK`, `NOT NULL`, `DEFAULT cuid()` | Định danh yêu cầu mua |
| 2 | `listingId` | `String` (`TEXT`) | `FK → listings(id)`, `NOT NULL`, `INDEX(listingId, status)` | Tin đăng được đặt mua |
| 3 | `buyerId` | `String` (`TEXT`) | `FK → users(id)`, `NOT NULL`, `INDEX` | Người mua gửi yêu cầu |
| 4 | `offeredPrice` | `Int` (`INTEGER`) | `NOT NULL` | Giá đề nghị (VND); `0` nghĩa là đồng ý đúng giá niêm yết |
| 5 | `message` | `String?` (`TEXT`) | `NULL` | Lời nhắn hẹn xem máy / thương lượng |
| 6 | `status` | `String` (`TEXT`) | `NOT NULL`, `DEFAULT "PENDING"` | Trạng thái: `PENDING`, `ACCEPTED`, `REJECTED`, `CANCELLED` |
| 7 | `createdAt` | `DateTime` (`DATETIME`) | `NOT NULL`, `DEFAULT now()` | Thời điểm gửi yêu cầu |
| 8 | `updatedAt` | `DateTime` (`DATETIME`) | `NOT NULL`, `@updatedAt` | Thời điểm xử lý yêu cầu |

### 4.8. Bảng `exchange_offers` (Model `ExchangeOffer`)

| STT | Tên cột (Prisma / DB) | Kiểu dữ liệu | Ràng buộc (PK/FK/UK/NOT NULL/DEFAULT) | Mô tả |
|---|---|---|---|---|
| 1 | `id` | `String` (`TEXT`) | `PK`, `NOT NULL`, `DEFAULT cuid()` | Định danh đề nghị trao đổi |
| 2 | `targetListingId` | `String` (`TEXT`) | `FK → listings(id)`, `NOT NULL`, `INDEX(targetListingId, status)` | Thiết bị X mà người đề nghị muốn nhận |
| 3 | `offeredListingId` | `String` (`TEXT`) | `FK → listings(id)`, `NOT NULL`, `INDEX(offeredListingId, status)` | Thiết bị Y của người đề nghị đem ra trao đổi |
| 4 | `proposerId` | `String` (`TEXT`) | `FK → users(id)`, `NOT NULL`, `INDEX` | Người gửi đề nghị trao đổi (chủ thiết bị Y) |
| 5 | `receiverId` | `String` (`TEXT`) | `FK → users(id)`, `NOT NULL`, `INDEX` | Người nhận đề nghị (chủ thiết bị X; bắt buộc khác `proposerId`) |
| 6 | `cashTopUp` | `Int` (`INTEGER`) | `NOT NULL`, `DEFAULT 0` | Tiền bù thêm (VND); `0` nếu trao đổi ngang |
| 7 | `message` | `String?` (`TEXT`) | `NULL` | Ghi chú đính kèm đề nghị |
| 8 | `status` | `String` (`TEXT`) | `NOT NULL`, `DEFAULT "PENDING"` | Trạng thái: `PENDING`, `ACCEPTED`, `REJECTED`, `CANCELLED` |
| 9 | `createdAt` | `DateTime` (`DATETIME`) | `NOT NULL`, `DEFAULT now()` | Thời điểm gửi đề nghị |
| 10 | `updatedAt` | `DateTime` (`DATETIME`) | `NOT NULL`, `@updatedAt` | Thời điểm xử lý đề nghị |

### 4.9. Bảng `transactions` (Model `Transaction`)

| STT | Tên cột (Prisma / DB) | Kiểu dữ liệu | Ràng buộc (PK/FK/UK/NOT NULL/DEFAULT) | Mô tả |
|---|---|---|---|---|
| 1 | `id` | `String` (`TEXT`) | `PK`, `NOT NULL`, `DEFAULT cuid()` | Định danh giao dịch phát sinh |
| 2 | `type` | `String` (`TEXT`) | `NOT NULL` | Loại giao dịch: `PURCHASE` hoặc `EXCHANGE` |
| 3 | `listingId` | `String` (`TEXT`) | `FK → listings(id)`, `NOT NULL`, `INDEX` | Thiết bị chính (tin được mua hoặc thiết bị X) |
| 4 | `secondaryListingId` | `String?` (`TEXT`) | `FK → listings(id)`, `NULL` | Thiết bị phụ Y (chỉ có giá trị khi `type = EXCHANGE`) |
| 5 | `buyerId` | `String` (`TEXT`) | `FK → users(id)`, `NOT NULL`, `INDEX` | Bên mua (hoặc người đề nghị trao đổi) |
| 6 | `sellerId` | `String` (`TEXT`) | `FK → users(id)`, `NOT NULL`, `INDEX` | Bên bán (hoặc người nhận đề nghị trao đổi) |
| 7 | `purchaseRequestId` | `String?` (`TEXT`) | `FK → purchase_requests(id)`, `UK`, `NULL` | Nguồn phát sinh nếu là giao dịch mua |
| 8 | `exchangeOfferId` | `String?` (`TEXT`) | `FK → exchange_offers(id)`, `UK`, `NULL` | Nguồn phát sinh nếu là giao dịch trao đổi |
| 9 | `buyerConfirmed` | `Boolean` (`BOOLEAN`) | `NOT NULL`, `DEFAULT false` | Cờ xác nhận hoàn tất từ phía người mua / người đề nghị |
| 10 | `sellerConfirmed` | `Boolean` (`BOOLEAN`) | `NOT NULL`, `DEFAULT false` | Cờ xác nhận hoàn tất từ phía người bán / người nhận |
| 11 | `status` | `String` (`TEXT`) | `NOT NULL`, `DEFAULT "IN_PROGRESS"`, `INDEX` | Trạng thái: `IN_PROGRESS`, `COMPLETED`, `CANCELLED` |
| 12 | `completedAt` | `DateTime?` (`DATETIME`) | `NULL` | Thời điểm cả 2 bên cùng xác nhận hoàn tất |
| 13 | `createdAt` | `DateTime` (`DATETIME`) | `NOT NULL`, `DEFAULT now()` | Thời điểm tạo giao dịch |

### 4.10. Bảng `reports` (Model `Report`)

| STT | Tên cột (Prisma / DB) | Kiểu dữ liệu | Ràng buộc (PK/FK/UK/NOT NULL/DEFAULT) | Mô tả |
|---|---|---|---|---|
| 1 | `id` | `String` (`TEXT`) | `PK`, `NOT NULL`, `DEFAULT cuid()` | Định danh báo cáo vi phạm |
| 2 | `reporterId` | `String` (`TEXT`) | `FK → users(id)`, `NOT NULL`, `INDEX` | Người dùng gửi báo cáo |
| 3 | `listingId` | `String` (`TEXT`) | `FK → listings(id)`, `NOT NULL`, `INDEX` | Tin đăng bị báo cáo |
| 4 | `reason` | `String` (`TEXT`) | `NOT NULL` | Mã/nhãn lý do vi phạm (VD: `FAKE_ITEM`, `SCAM`, `WRONG_SPECS`) |
| 5 | `description` | `String?` (`TEXT`) | `NULL` | Mô tả chi tiết bằng chứng từ người báo cáo |
| 6 | `status` | `String` (`TEXT`) | `NOT NULL`, `DEFAULT "PENDING"`, `INDEX` | Trạng thái xử lý: `PENDING`, `RESOLVED`, `DISMISSED` |
| 7 | `adminNote` | `String?` (`TEXT`) | `NULL` | Ghi chú kết luận của Quản trị viên |
| 8 | `createdAt` | `DateTime` (`DATETIME`) | `NOT NULL`, `DEFAULT now()` | Thời điểm tạo báo cáo |

### 4.11. Bảng `notifications` (Model `Notification`)

| STT | Tên cột (Prisma / DB) | Kiểu dữ liệu | Ràng buộc (PK/FK/UK/NOT NULL/DEFAULT) | Mô tả |
|---|---|---|---|---|
| 1 | `id` | `String` (`TEXT`) | `PK`, `NOT NULL`, `DEFAULT cuid()` | Định danh thông báo |
| 2 | `userId` | `String` (`TEXT`) | `FK → users(id) ON DELETE CASCADE`, `NOT NULL`, `INDEX` | Người nhận thông báo |
| 3 | `type` | `String` (`TEXT`) | `NOT NULL` | Mã loại thông báo (`NOTIFICATION_TYPE`) |
| 4 | `title` | `String` (`TEXT`) | `NOT NULL` | Tiêu đề ngắn hiển thị trên chuông thông báo |
| 5 | `message` | `String` (`TEXT`) | `NOT NULL` | Nội dung chi tiết thông báo |
| 6 | `link` | `String` (`TEXT`) | `NOT NULL` | Đường dẫn điều hướng nội bộ (bắt đầu bằng `/`) |
| 7 | `isRead` | `Boolean` (`BOOLEAN`) | `NOT NULL`, `DEFAULT false`, `INDEX` | Trạng thái đã đọc hay chưa |
| 8 | `createdAt` | `DateTime` (`DATETIME`) | `NOT NULL`, `DEFAULT now()`, `INDEX` | Thời điểm phát sinh thông báo |

### 4.12. Bảng `admin_audit_logs` (Model `AdminAuditLog`)

| STT | Tên cột (Prisma / DB) | Kiểu dữ liệu | Ràng buộc (PK/FK/UK/NOT NULL/DEFAULT) | Mô tả |
|---|---|---|---|---|
| 1 | `id` | `String` (`TEXT`) | `PK`, `NOT NULL`, `DEFAULT cuid()` | Định danh bản ghi nhật ký kiểm duyệt |
| 2 | `adminId` | `String` (`TEXT`) | `FK → users(id)`, `NOT NULL`, `INDEX` | Quản trị viên thực hiện thao tác |
| 3 | `action` | `String` (`TEXT`) | `NOT NULL` | Hành động quản trị (`AUDIT_ACTION`) |
| 4 | `targetType` | `String` (`TEXT`) | `NOT NULL`, `INDEX` | Loại đối tượng (`LISTING`, `REPORT`, `USER`, `SHOP`, `CATEGORY`, `BRAND`) |
| 5 | `targetId` | `String` (`TEXT`) | `NOT NULL`, `INDEX` | ID bản ghi bị tác động |
| 6 | `reason` | `String?` (`TEXT`) | `NULL` | Lý do / ghi chú kèm thao tác quản trị |
| 7 | `metadataJson` | `String?` (`TEXT`) | `NULL` | Dữ liệu ngữ cảnh bổ sung dạng JSON |
| 8 | `createdAt` | `DateTime` (`DATETIME`) | `NOT NULL`, `DEFAULT now()`, `INDEX` | Thời điểm ghi nhận thao tác |

### 4.13. Đánh giá Chuẩn hóa (1NF–3NF) & Ánh xạ R1–R8
- **1NF:** Mỗi ô chứa giá trị nguyên tử; các thực thể danh mục (`categories`), hãng (`brands`), cửa hàng (`shops`), giỏ hàng (`cart_items`) đều tách bảng chuẩn. Trên SQLite không có kiểu `JSON` native, `specsJson` và `imagesJson` được lưu dưới dạng chuỗi JSON chuẩn hóa để giữ tối giản hạ tầng local (không phát sinh bảng EAV/ảnh phụ khi chưa cần truy vấn từng thông số riêng lẻ).
- **2NF & 3NF:** Tất cả các bảng đều dùng khóa chính đơn cột `id` (`cuid()`), không có phụ thuộc hàm bộ phận; không có thuộc tính không khóa phụ thuộc bắc cầu vào thuộc tính không khóa khác (thông tin Shop tách sang `shops`, thông tin danh mục/hãng tách sang `categories`/`brands`).

---

## 5. SƠ ĐỒ MÁY TRẠNG THÁI (STATE MACHINE DIAGRAMS)

### Hình 5.1 — Sơ đồ trạng thái Listing (`src/lib/listing-state.ts`)

```mermaid
stateDiagram-v2
    [*] --> PENDING : Người bán tạo tin
    PENDING --> ACTIVE : Admin duyệt
    PENDING --> REJECTED : Admin từ chối [có lý do]
    REJECTED --> PENDING : Người bán sửa và gửi lại
    ACTIVE --> HIDDEN : Người bán ẩn tin
    ACTIVE --> PENDING : Người bán sửa nội dung [duyệt lại]
    ACTIVE --> REJECTED : Admin gỡ tin vi phạm
    HIDDEN --> ACTIVE : Người bán bỏ ẩn
    HIDDEN --> PENDING : Người bán sửa nội dung [chống lách kiểm duyệt]
    HIDDEN --> REJECTED : Admin gỡ tin vi phạm
    ACTIVE --> IN_TRANSACTION : Chấp nhận yêu cầu mua hoặc trao đổi
    IN_TRANSACTION --> ACTIVE : Hủy giao dịch
    IN_TRANSACTION --> SOLD : Hoàn tất giao dịch mua [2 bên xác nhận]
    IN_TRANSACTION --> EXCHANGED : Hoàn tất trao đổi [2 bên xác nhận]
    SOLD --> [*]
    EXCHANGED --> [*]
```

*Diễn giải:* Mọi cạnh chuyển trạng thái trên khớp 100% với bảng `LISTING_TRANSITIONS` trong `src/lib/listing-state.ts`. `SOLD` và `EXCHANGED` là hai trạng thái kết thúc vĩnh viễn.

### Hình 5.2 — Sơ đồ trạng thái Transaction (`src/lib/listing-state.ts`)

```mermaid
stateDiagram-v2
    [*] --> IN_PROGRESS : Chấp nhận PurchaseRequest hoặc ExchangeOffer
    IN_PROGRESS --> COMPLETED : Xác nhận hoàn tất [buyerConfirmed && sellerConfirmed]
    IN_PROGRESS --> CANCELLED : Một trong hai bên hủy giao dịch
    COMPLETED --> [*]
    CANCELLED --> [*]
```

*Diễn giải:* Giao dịch chỉ chuyển sang `COMPLETED` khi đủ cả hai cờ `buyerConfirmed` và `sellerConfirmed`; khi đó các tin đăng liên quan chuyển sang `SOLD` hoặc `EXCHANGED`. Nếu chuyển sang `CANCELLED`, các tin đăng quay lại `ACTIVE`.

### Hình 5.3 — Sơ đồ trạng thái Report (`src/features/admin/service.ts`)

```mermaid
stateDiagram-v2
    [*] --> PENDING : Người dùng gửi báo cáo tin [chưa có báo cáo PENDING trùng]
    PENDING --> RESOLVED : Admin xử lý vi phạm [tùy chọn gỡ tin REJECTED]
    PENDING --> DISMISSED : Admin bác bỏ báo cáo
    RESOLVED --> [*]
    DISMISSED --> [*]
```

*Diễn giải:* Mỗi cặp `(reporterId, listingId)` chỉ tồn tại tối đa một báo cáo ở trạng thái `PENDING`. Admin xử lý dứt điểm sang `RESOLVED` (có thể kèm gỡ tin đang `ACTIVE`/`HIDDEN`/`PENDING` sang `REJECTED`) hoặc `DISMISSED`.

### Hình 5.4 — Sơ đồ trạng thái User (`src/features/admin/service.ts`)

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Đăng ký tài khoản mới
    ACTIVE --> LOCKED : Admin khóa tài khoản [không tự khóa chính mình]
    LOCKED --> ACTIVE : Admin mở khóa tài khoản
```

*Diễn giải:* Trạng thái người dùng được kiểm tra lại trực tiếp từ CSDL trong `getCurrentUser()` (`src/lib/auth.ts`) trên mọi HTTP request, đảm bảo tài khoản bị chuyển sang `LOCKED` bị chặn ngay lập tức dù cookie phiên cũ chưa hết hạn.

---

## 6. DỮ LIỆU SEED (`prisma/seed.ts`)

| Loại | Số lượng | Chi tiết |
|---|---|---|
| **User** | **5** | 1 `ADMIN` (`admin@nhom5.vn`), 1 `USER` (`mua@nhom5.vn`), 3 `SELLER` (`an@nhom5.vn`, `binh@nhom5.vn`, `chi@nhom5.vn`) — mật khẩu `123456` |
| **Shop** | **3** | `an-tech-store` (Đã xác minh), `binh-mobile-gear` (Đã xác minh), `chi-gaming-audio-hub` (Chưa xác minh) |
| **Category** | **5** | Điện thoại, Laptop, Máy tính bảng, Tai nghe & Đồng hồ, Linh kiện & Phụ kiện |
| **Brand** | **6** | Apple, Samsung, Dell, Asus, Sony, Xiaomi |
| **Listing** | **11** | 9 `ACTIVE`, 1 `PENDING` (`lst-tab-s9`), 1 `SOLD` (`lst-watch-s9`); 6 tin `allowExchange = true`; 1 tin `brandId = null` (`lst-sac-anker`) |
| **PurchaseRequest** | **1** | `pr-demo-1` (`mua@nhom5.vn` đặt mua `lst-iphone15pm`, trạng thái `PENDING`) |
| **Report** | **1** | `rep-demo-1` (`mua@nhom5.vn` báo cáo `lst-xiaomi14`, trạng thái `PENDING`) |
| **Notification** | **2** | `notif-demo-buyer-1` (`mua@nhom5.vn` — `LISTING_APPROVED`), `notif-demo-seller-1` (`an@nhom5.vn` — `PURCHASE_REQUEST_RECEIVED`) |
| **AdminAuditLog** | **2** | `audit-demo-1` (Admin duyệt `lst-iphone15pm`), `audit-demo-2` (Admin xác minh Shop `an-tech-store`) |

Lệnh chạy: `npm run db:seed` (idempotent — dùng `upsert`, chạy nhiều lần không nhân đôi dữ liệu).

---

## 7. GHI CHÚ KỸ THUẬT

1. **Tiền tệ:** `Int`, đơn vị **VND**. Không dùng `Float` để tránh sai số dấu phẩy động.
2. **Ngày giờ:** `DateTime` (Prisma lưu dạng ISO-8601 trong SQLite).
3. **JSON:** `specsJson` / `imagesJson` là `String` chứa JSON — phải `JSON.parse` an toàn khi đọc (xem `parseSpecsJson`, `parseImagesJson` trong `src/features/discovery/utils.ts`).
4. **Xóa mềm:** `Listing` dùng `HIDDEN`/`REJECTED`, `User` dùng `LOCKED` — **không** xóa cứng bản ghi đã phát sinh giao dịch.
5. **Index:** Đã đánh chỉ mục cho các cột lọc phổ biến (`role`, `status`, `slug`, `sellerId`, `categoryId`, `brandId`, `(categoryId, status)`, `(brandId, status)`, `buyerId`, `listingId`, `userId`, `(userId, isRead, createdAt)`, `(adminId, createdAt)`, `(targetType, targetId)`) để truy vấn không quét toàn bảng.
