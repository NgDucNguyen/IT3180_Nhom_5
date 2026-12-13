# 03. Thiết kế Lớp & Cơ chế Nghiệp vụ Cốt lõi

Tài liệu đặc tả tầng **Business Logic (`src/features/**`)**, tầng **Shared Core (`src/lib/**`)**, nguyên lý thiết kế hướng đối tượng, mẫu thiết kế (Design Patterns) và các thuật toán lõi của hệ thống Elade.

---

## 1. Nguyên lý thiết kế hướng đối tượng

| Nguyên lý | Áp dụng cụ thể trong dự án |
| :--- | :--- |
| **High Cohesion - Low Coupling** | Tách biệt 3 lớp: Route Handlers chỉ kiểm tra Origin/Session/Input rồi ủy thác; Feature Services thực thi quy tắc nghiệp vụ và transaction; Shared Core (`src/lib/*`) cung cấp State Machine, Auto-Moderation, Notifications và AuditLog độc lập. |
| **SRP (Single Responsibility)** | Mỗi tệp giữ đúng 1 trách nhiệm: `listing-state.ts` quản lý quy tắc chuyển trạng thái; `auto-moderation.ts` chấm điểm rủi ro; `transaction/rules.ts` đánh giá quyền và thời hạn giao dịch; `catalog/validation.ts` kiểm tra dữ liệu danh mục/thương hiệu. |
| **OCP (Open/Closed)** | Bộ tiêu chí chấm điểm trong `auto-moderation.ts` và bảng chuyển trạng thái trong `listing-state.ts` có thể mở rộng thêm quy tắc/trạng thái mới qua cấu hình mà không phá vỡ luồng gọi tại Route Handlers. |
| **LSP (Liskov Substitution)** | Các lớp lỗi miền (`AuthError`, `CatalogError`, `ListingError`, `PurchaseError`, `TransactionServiceError`, `ExchangeError`, `ChatError`, `ReviewError`, `AdminReportError`) đều kế thừa `Error` với cấu trúc `{ code, message, status }` để ánh xạ đồng nhất sang HTTP Response. |
| **ISP (Interface Segregation)** | Định nghĩa các `Prisma.Select` và DTO chuyên biệt (`PUBLIC_USER_SELECT`, `SELLER_LISTING_SELECT`, `TRANSACTION_SELECT`) để mỗi màn hình/API chỉ nhận đúng trường cần thiết và không bao giờ rò rỉ `passwordHash`. |
| **DIP & Pure Functions** | Các hàm quy tắc thuần túy (`listing-state.ts`, `evaluateListingContentRisk`, `transaction/rules.ts`, `slugifyCatalogName`) không phụ thuộc trực tiếp vào DB hay framework HTTP, cho phép kiểm thử đơn vị độc lập với Vitest. |
| **Law of Demeter** | Route Handlers và UI không chọc sâu vào cấu trúc nội bộ của module khác mà chỉ gọi qua điểm xuất công khai (`index.ts` hoặc `service.ts` / `queries.ts`). |

---

## 2. Các mẫu thiết kế (Design Patterns) áp dụng

| Mẫu thiết kế | Vai trò trong kiến trúc | Thành phần áp dụng | Lợi ích trực tiếp |
| :--- | :--- | :--- | :--- |
| **Singleton** | Đảm bảo chỉ tồn tại duy nhất 1 thực thể `PrismaClient` trong toàn tiến trình Node.js (kể cả khi Next.js HMR). | `src/lib/prisma.ts` | Ngăn tràn kết nối và lỗi khóa tệp `dev.db` trên SQLite. |
| **State Machine (Transition Table)** | Tập trung hóa toàn bộ chuyển trạng thái hợp lệ cho `Listing`, `PurchaseRequest`, `ExchangeOffer`, `Transaction`, `Report`, `User`. | `src/lib/listing-state.ts` | Ngăn chuyển trạng thái sai luật (nhảy cóc, sửa tin `SOLD`, xử lý lại đơn đã `ACCEPTED`). |
| **Facade** | Che giấu quy trình nhiều bước phức tạp (khóa DB, từ chối cạnh tranh, gửi thông báo, ghi nhật ký) sau 1 hàm dịch vụ. | `mergeCatalogCategory()`, `acceptPurchaseRequest()`, `acceptExchangeOffer()`, `reconcileExpiredTransactions()` | Route Handlers ngắn gọn; đảm bảo toàn bộ nghiệp vụ chạy trong 1 `$transaction`. |
| **Strategy / Rule Evaluator** | Đóng gói các quy tắc đánh giá rủi ro nội dung và đánh giá thời hạn giao dịch treo thành các hàm luật độc lập. | `evaluateListingAutoModeration()`, `evaluateTransactionDeadline()` | Dễ hiệu chỉnh ngưỡng tại `AUTO_MODERATION_THRESHOLDS` và `TRANSACTION_TIMEOUT_MS`. |
| **DTO & Projection Mapper** | Biến đổi dữ liệu Prisma (lược bỏ `_count`, `passwordHash`, parse JSON an toàn) sang định dạng API nhất quán. | `serializeListing()`, `getCatalogCategories()`, `serializeMessage()` | Bảo mật dữ liệu và tách biệt cấu trúc DB khỏi hợp đồng JSON. |

---

## 3. Thiết kế lớp chi tiết & Bất biến (`<<invariant>>`)

### Hình 3.1 — Sơ đồ Lớp thiết kế tầng Nghiệp vụ & Lõi dùng chung (`classDiagram`)

```mermaid
classDiagram
    class ListingStateMachine {
        +canTransitionListing(from, to) boolean
        +assertListingTransition(from, to) void
        +canTransitionPurchaseRequest(from, to) boolean
        +canTransitionExchangeOffer(from, to) boolean
        +canTransitionTransaction(from, to) boolean
        +isTransactionOpenForParticipants(status) boolean
        +isTransactionTerminal(status) boolean
        +canTransitionReport(from, to) boolean
        +canTransitionUserStatus(from, to) boolean
        +isTransactionReadyToComplete(params) boolean
    }
    class AutoModerationEngine {
        +evaluateListingContentRisk(input) ContentRiskResult
        +evaluateListingAutoModeration(db, input) AutoModerationResult
    }
    class CatalogService {
        +createCatalogCategory(input, adminId) CatalogCategoryItem
        +updateCatalogCategory(id, input, adminId) CatalogCategoryItem
        +deleteCatalogCategory(id, adminId) DeleteResult
        +mergeCatalogCategory(sourceId, targetId, adminId) CatalogCategoryItem
        +findOrCreateCatalogCategory(tx, rawName) CategoryRef
        +findOrCreateCatalogBrand(tx, rawName) BrandRef
    }
    class ListingService {
        +createListing(sellerId, input) SellerListing
        +editListing(sellerId, id, input, expectedUpdatedAt) SellerListing
        +toggleListingVisibility(sellerId, id, expectedUpdatedAt) SellerListing
        +deleteListing(sellerId, id, expectedUpdatedAt) DeleteListingResult
    }
    class TransactionService {
        +acceptPurchaseRequest(sellerId, reqId) TransactionDTO
        +rejectPurchaseRequest(sellerId, reqId) PurchaseRequestDTO
        +confirmTransaction(actorId, txId) TransactionDTO
        +cancelTransaction(actorId, txId, reason) TransactionDTO
        +disputeTransaction(actorId, txId, reason) TransactionDTO
        +reconcileExpiredTransactions(now) ReconcileSummary
        +remindTransactionPartner(actorId, txId) TransactionDTO
        +cancelTransactionByAdmin(adminId, txId, reason) TransactionDTO
        +completeTransactionByAdmin(adminId, txId, reason) TransactionDTO
    }
    class ExchangeService {
        +createExchangeOffer(proposerId, input) ExchangeOfferDTO
        +acceptExchangeOffer(receiverId, offerId) Transaction
        +updateExchangeOfferStatus(actorId, offerId, action) ExchangeOfferDTO
    }
    class AdminReportService {
        +createListingReport(reporterId, input) ReportResult
        +moderateListingByAdmin(listingId, action, adminId, reason) Listing
        +resolveReportByAdmin(reportId, input, adminId) Report
        +updateUserStatusByAdmin(adminId, targetId, status) User
    }

    class AuditLogHelper {
        +recordAdminAudit(input, tx) void
    }

    ListingService ..> AutoModerationEngine : cham diem Lop 1
    ListingService ..> ListingStateMachine : kiem tra trang thai
    TransactionService ..> ListingStateMachine : khoa hoan tat mo lai tin
    ExchangeService ..> ListingStateMachine : khoa dong thoi 2 tin
    AdminReportService ..> ListingStateMachine : duyet go tin bao cao khoa user
    AdminReportService ..> TransactionService : doi soat giao dich qua han
    AdminReportService ..> AuditLogHelper : ghi nhat ky kiem duyet
    CatalogService ..> AuditLogHelper : ghi nhat ky danh muc
```

Biểu đồ lớp thiết kế thể hiện các dịch vụ nghiệp vụ trọng tâm và mối liên kết phụ thuộc về hai thành phần lõi là `ListingStateMachine` và `AutoModerationEngine`.

### 3.2. Đặc tả lớp tầng Business Logic & Shared Core

| Lớp / Module | Phụ thuộc chính | Phương thức công khai tiêu biểu | Bất biến (`<<invariant>>`) |
|---|---|---|---|
| **`ListingStateMachine`** (`src/lib/listing-state.ts`) | `constants.ts` | `canTransitionListing()`, `canTransitionTransaction()`, `isTransactionOpenForParticipants()`, `canTransitionReport()`, `canTransitionUserStatus()` | `SOLD`, `EXCHANGED`, `COMPLETED`, `CANCELLED`, `RESOLVED`, `DISMISSED`, `ACCEPTED`, `REJECTED` là trạng thái cuối; thành viên chỉ thao tác khi `IN_PROGRESS`; `DISPUTED` chỉ Admin mới được phân xử. |
| **`AutoModerationEngine`** (`src/lib/auto-moderation.ts`) | `prisma`, `constants.ts` | `evaluateListingContentRisk()`, `evaluateListingAutoModeration()` | Điểm rủi ro luôn nằm trong `0..100`; `riskScore <= 29` tự duyệt `ACTIVE`, `>= 30` đưa vào `PENDING`; giá `< 50.000đ` luôn bị gắn cờ nghi giá ảo. |
| **`CatalogService`** (`src/features/catalog/service.ts`) | `prisma`, `audit-log.ts`, `validation.ts` | `create/update/delete/mergeCatalogCategory()`, `create/update/delete/mergeCatalogBrand()`, `findOrCreateCatalog*()` | Không xóa danh mục/thương hiệu khi `listingCount > 0`; không cho phép gộp khi `sourceId === targetId`; mọi thao tác Admin đều ghi `AdminAuditLog`; `icon` không chứa emoji thô. |
| **`ListingService`** (`src/features/listing/service.ts`) | `prisma`, `auto-moderation.ts`, `listing-state.ts`, `notifications.ts` | `createListing()`, `getSellerListings()`, `editListing()`, `toggleListingVisibility()`, `deleteListing()` | Không sửa/ẩn tin ở `IN_TRANSACTION`, `SOLD`, `EXCHANGED`; sửa/ẩn tin `ACTIVE` tự từ chối `PurchaseRequest`/`ExchangeOffer` `PENDING` kèm thông báo; chỉ xóa `PENDING`/`HIDDEN`/`REJECTED` chưa có lịch sử giao dịch/hoạt động liên quan. |
| **`PurchaseService`** (`src/features/purchase/service.ts`) | `prisma`, `listing-state.ts`, `notifications.ts` | `createPurchaseRequest()`, `getBuyerPurchaseRequests()`, `cancelPurchaseRequest()` | Không gửi yêu cầu trên tin của chính mình hoặc tin không `ACTIVE`; không trùng `PENDING` cùng người/cùng tin. |
| **`TransactionService`** (`src/features/transaction/service.ts`) | `prisma`, `rules.ts`, `listing-state.ts`, `notifications.ts`, `audit-log.ts` | `acceptPurchaseRequest()`, `confirmTransaction()`, `cancelTransaction()`, `disputeTransaction()`, `reconcileExpiredTransactions()`, `remindTransactionPartner()`, `cancelTransactionByAdmin()`, `completeTransactionByAdmin()` | Một tin đăng chỉ tham gia tối đa 1 giao dịch đang mở (`IN_PROGRESS`/`DISPUTED`); `COMPLETED` luôn set `Listing -> SOLD/EXCHANGED` và lưu `resolutionType`; giao dịch `DISPUTED` đóng băng bộ đếm 7 ngày / 72 giờ; nhắc đối tác giãn cách tối thiểu `12 giờ`. |
| **`ExchangeService`** (`src/features/exchange/service.ts`) | `prisma`, `listing-state.ts`, `notifications.ts` | `createExchangeOffer()`, `acceptExchangeOffer()`, `updateExchangeOfferStatus()` | Máy mục tiêu bắt buộc `allowExchange = true`; khi `ACCEPTED` khóa đồng thời cả 2 máy và từ chối đơn cạnh tranh trong 1 transaction. |
| **`AdminReportService`** (`src/features/admin/service.ts`) | `prisma`, `listing-state.ts`, `auto-moderation.ts`, `notifications.ts`, `audit-log.ts` | `createListingReport()`, `moderateListingByAdmin()`, `resolveReportByAdmin()`, `updateUserStatusByAdmin()` | Tin `ACTIVE` đủ `>= 3` báo cáo `PENDING` độc lập tự chuyển `PENDING`; khóa tài khoản tự ẩn tin `ACTIVE -> HIDDEN` và từ chối đơn `PENDING`. |

---

## 4. Đặc tả chi tiết phương thức & thuật toán cốt lõi

### 4.1. `evaluateListingAutoModeration(db, input)` (Kiểm duyệt tự động Lớp 1)
- **Tiền điều kiện:** Tin đăng vừa qua bước kiểm tra kiểu dữ liệu cơ bản (`title`, `description`, `price`, `imagesJson`, `categoryId`, `sellerId`).
- **Hậu điều kiện:** Trả `{ decision: "AUTO_APPROVED" | "MANUAL_REVIEW", riskScore: number, reasons: string[] }`.
- **Luồng xử lý chi tiết:**
  1. Truy vấn song song qua `Promise.all`: tuổi tài khoản người bán, `category.slug`, thống kê giá danh mục (`_avg`, `_min`, `_max`, `_count`), số tin tin cậy đã có, số giao dịch `COMPLETED`, thống kê `Review`, số tin `REJECTED` trong 30 ngày, số báo cáo `PENDING`, số tin đăng trong 10 phút gần đây và 30 tiêu đề tin đang mở.
  2. Chấm điểm nội dung (`evaluateListingContentRisk`):
     - Từ khóa lừa đảo/cọc trước/link ngoài sàn (`HIGH_RISK_KEYWORDS`, `EXTERNAL_LINK_PATTERN`): `+75`.
     - Giá `< 50.000đ`: `+35`.
     - Lệch mặt bằng giá danh mục (`< 0.15x` hoặc `> 5x` trung bình khi có `>= 2` mẫu): `+35`, **loại trừ** các danh mục biên độ giá rộng (`linh-kien-phu-kien`, `phu-kien`, `linh-kien`) hoặc danh mục có độ phân tán thực tế `maxPrice / minPrice >= 10` để tránh gắn cờ oan cáp sạc và màn hình/GPU trong cùng danh mục.
     - Chưa có ảnh sản phẩm thật (chỉ dùng placeholder): `+30`.
     - Mô tả `< 30` ký tự: `+20`; viết hoa toàn bộ / lặp ký tự spam: `+20`.
  3. Chấm điểm uy tín & chống spam:
     - Có tin từng `REJECTED` trong 30 ngày hoặc có báo cáo `PENDING`: `+40`.
     - Tài khoản mới `< 1 giờ` chưa có lịch sử giao dịch/tin/đánh giá: `+35`.
     - Trùng tiêu đề đang hoạt động hoặc đăng `>= 5` tin trong 10 phút: `+40`.
     - Thành viên uy tín (có lịch sử tốt, không vi phạm, điểm nội dung `< 30`): thưởng `-10`.
  4. Giới hạn điểm trong `[0, 100]`: nếu `<= 29` trả `AUTO_APPROVED` (đưa thẳng sang `ACTIVE`), ngược lại trả `MANUAL_REVIEW` (đưa vào `PENDING` kèm danh sách lý do cho Admin).

### 4.2. `acceptExchangeOffer(receiverId, offerId)` (Khóa đồng thời 2 thiết bị trao đổi)
- **Tiền điều kiện:** Người gọi là `receiverId`, tài khoản `ACTIVE`, `ExchangeOffer` tồn tại ở trạng thái `PENDING`.
- **Hậu điều kiện:** Sinh 1 bản ghi `Transaction (type = EXCHANGE, status = IN_PROGRESS)`, khóa cả 2 máy sang `IN_TRANSACTION`, từ chối toàn bộ đơn cạnh tranh trên cả 2 máy và thông báo tới các bên.
- **Luồng xử lý chi tiết:** Thực hiện trong `prisma.$transaction`: (1) cập nhật `ExchangeOffer` từ `PENDING` sang `ACCEPTED` với điều kiện trạng thái cũ; (2) khóa nguyên tử `targetListingId` và `offeredListingId` từ `ACTIVE` sang `IN_TRANSACTION` bằng `updateMany` (nếu `count !== 1` lập tức rollback + `409 CONFLICT`); (3) từ chối hàng loạt `ExchangeOffer` và `PurchaseRequest` `PENDING` khác gắn vào 1 trong 2 máy; (4) tạo `Transaction` và phát thông báo.

### 4.3. `reconcileExpiredTransactions(now)` (Đối soát giao dịch treo)
- **Tiền điều kiện:** Giao dịch đang ở trạng thái `IN_PROGRESS` (các giao dịch đã chuyển sang `DISPUTED` được đóng băng hoàn toàn, không tham gia đối soát tự động).
- **Hậu điều kiện:** Tự động đóng các giao dịch quá hạn, ghi nhận `resolutionType` (`AUTO_CANCELLED` / `AUTO_COMPLETED`), đồng bộ lại trạng thái `Listing` và gửi thông báo.
- **Luồng xử lý chi tiết:**
  1. Nếu `status === IN_PROGRESS`, `buyerConfirmed === false && sellerConfirmed === false` và `now - createdAt >= 7 ngày`: chuyển `Transaction -> CANCELLED` (`resolutionType = AUTO_CANCELLED`), mở lại các tin `IN_TRANSACTION -> ACTIVE` và gửi thông báo tự động hủy cho cả hai bên.
  2. Nếu `status === IN_PROGRESS`, có đúng 1 bên đã xác nhận (`firstConfirmedAt != null`) và `now - firstConfirmedAt >= 72 giờ`: chuyển `Transaction -> COMPLETED` (`resolutionType = AUTO_COMPLETED`), set `completedAt = now`, chuyển tin chính/phụ sang `SOLD` hoặc `EXCHANGED`, và gửi thông báo hoàn tất tự động.

### 4.4. `mergeCatalogCategory()` & `mergeCatalogBrand()` (Gộp danh mục / thương hiệu rác)
- **Tiền điều kiện:** Admin `ACTIVE`, `sourceId !== targetId`, cả nguồn và đích tồn tại.
- **Luồng xử lý chi tiết:** Trong `prisma.$transaction`: chuyển toàn bộ `Listing` từ `sourceId` sang `targetId` bằng `updateMany`, xóa bản ghi nguồn, truy vấn lại bản ghi đích với `_count.listings` mới nhất và ghi `AdminAuditLog` (`MERGE_CATEGORY` / `MERGE_BRAND`) kèm `movedListingsCount`.

---

## 5. Sơ đồ luồng cơ chế lõi đặc thù của Elade

### Hình 5.1 — Sơ đồ luồng Kiểm duyệt tự động 2 lớp (`flowchart TD`)

```mermaid
flowchart TD
    START(["Thành viên đăng tin mới - UC-07"]) --> L1["Lớp 1: Chấm điểm rủi ro 0..100 - Từ khóa, giá hợp lệ, ảnh thật, mô tả, uy tín, chống spam"]
    L1 --> D1{"riskScore <= 29?"}
    D1 -- "[Có - Tin an toàn]" --> ACT["Tự duyệt -> ACTIVE và gửi thông báo duyệt tự động"]
    D1 -- "[Không - riskScore >= 30]" --> PEN["Đưa vào PENDING kèm danh sách lý do chờ Admin duyệt - UC-24"]
    ACT --> L2{"Nhận >= 3 báo cáo PENDING độc lập - UC-23?"}
    L2 -- "[Có - Lớp 2 Hậu kiểm]" --> HOLD["Tự chuyển ACTIVE -> PENDING và báo chủ tin chờ Admin kiểm tra"]
    L2 -- "[Không]" --> LIVE["Tiếp tục hiển thị công khai trên sàn"]
```

Biểu đồ mô tả sự phối hợp giữa tiền kiểm tự động Lớp 1 khi đăng tin và hậu kiểm cộng đồng Lớp 2 khi tin đang hiển thị công khai.

### Hình 5.2 — Sơ đồ tuần tự Khóa đồng thời 2 thiết bị trao đổi (`sequenceDiagram`)

```mermaid
sequenceDiagram
    autonumber
    actor Receiver as Người nhận đề nghị
    participant API as "API: PATCH /api/exchange-offers/[id]/accept"
    participant SVC as "ExchangeService"
    participant DB as "Prisma / SQLite"

    Receiver->>+API: Bấm Chấp nhận đề nghị trao đổi
    API->>+SVC: acceptExchangeOffer(receiverId, offerId)
    SVC->>+DB: BEGIN $transaction
    SVC->>DB: updateMany ExchangeOffer PENDING -> ACCEPTED
    SVC->>DB: updateMany TargetListing ACTIVE -> IN_TRANSACTION
    SVC->>DB: updateMany OfferedListing ACTIVE -> IN_TRANSACTION

    alt [Bất kỳ máy nào không còn ACTIVE hoặc count != 1]
        DB-->>SVC: Rollback toàn bộ giao dịch
        SVC-->>API: ExchangeError(CONFLICT, 409)
        API-->>Receiver: 409 CONFLICT
    else [Khóa đồng thời cả 2 máy thành công]
        SVC->>DB: Từ chối ExchangeOffer và PurchaseRequest cạnh tranh
        SVC->>DB: Tạo Transaction type=EXCHANGE và Notification
        DB-->>SVC: Commit thành công
        SVC-->>API: Transaction mới
        API-->>Receiver: 200 OK { data: transaction }
    end
    deactivate DB
    deactivate SVC
    deactivate API
```

Biểu đồ tuần tự minh họa cơ chế khóa nguyên tử đồng thời cả `targetListing` và `offeredListing`, bảo đảm không phát sinh giao dịch chồng chéo trên cùng một thiết bị.
