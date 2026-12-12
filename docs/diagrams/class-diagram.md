# Sơ đồ Lớp (Class Diagram) — ElectroSwap C2C

> **Tác giả:** TV2 — System / DB Architect · **Cập nhật:** Sprint 3 / Final
> **Quy chuẩn:** UML 2.5 (`classDiagram`), mẫu kiến trúc **Boundary – Control – Entity (BCE)**, tuân thủ `diagram-standards.md` và `prisma/schema.prisma`.

---

## 1. SƠ ĐỒ LỚP THỰC THỂ MIỀN (DOMAIN ENTITY CLASS DIAGRAM — 12 LỚP)

### Hình 1.1 — Sơ đồ Lớp Thực thể Miền (12 lớp từ `prisma/schema.prisma`)

```mermaid
classDiagram
    class User {
        +String id
        +String email
        -String passwordHash
        +String fullName
        +String phone
        +String avatarUrl
        +String role
        +String status
        +DateTime createdAt
        +DateTime updatedAt
        +updateProfile(fullName, phone, avatarUrl) void
        +changePassword(currentPassword, newPassword) void
        +upgradeToSeller(shopInput) Shop
        +lockByAdmin() void
        +unlockByAdmin() void
    }

    class Shop {
        +String id
        +String ownerId
        +String name
        +String slug
        +String avatarUrl
        +String tagline
        +String description
        +String city
        +String address
        +String contactPhone
        +String bannerTheme
        +Boolean isVerified
        +DateTime createdAt
        +DateTime updatedAt
        +updateStorefront(input) void
        +setVerified(verified: Boolean) void
    }

    class Category {
        +String id
        +String name
        +String slug
        +String description
        +String icon
        +create(input) Category
        +update(input) Category
    }

    class Brand {
        +String id
        +String name
        +String slug
        +String logoUrl
        +create(input) Brand
        +update(input) Brand
    }

    class Listing {
        +String id
        +String sellerId
        +String categoryId
        +String brandId
        +String title
        +String description
        +Int price
        +String condition
        +String specsJson
        +String imagesJson
        +Boolean allowExchange
        +String exchangePreference
        +String status
        +DateTime createdAt
        +DateTime updatedAt
        +editContent(input) void
        +hide() void
        +unhide() void
        +approve() void
        +reject() void
        +lockForTransaction() void
    }

    class CartItem {
        +String id
        +String userId
        +String listingId
        +DateTime createdAt
        +addToCart(userId, listingId) CartItem
        +removeFromCart(userId, listingId) void
    }

    class PurchaseRequest {
        +String id
        +String listingId
        +String buyerId
        +Int offeredPrice
        +String message
        +String status
        +DateTime createdAt
        +DateTime updatedAt
        +accept() Transaction
        +reject() void
        +cancel() void
    }

    class ExchangeOffer {
        +String id
        +String targetListingId
        +String offeredListingId
        +String proposerId
        +String receiverId
        +Int cashTopUp
        +String message
        +String status
        +DateTime createdAt
        +DateTime updatedAt
        +accept() Transaction
        +reject() void
        +cancel() void
    }

    class Transaction {
        +String id
        +String type
        +String listingId
        +String secondaryListingId
        +String buyerId
        +String sellerId
        +String purchaseRequestId
        +String exchangeOfferId
        +Boolean buyerConfirmed
        +Boolean sellerConfirmed
        +String status
        +DateTime completedAt
        +DateTime createdAt
        +confirmByParty(userId) void
        +cancelByParty(userId) void
    }

    class Report {
        +String id
        +String reporterId
        +String listingId
        +String reason
        +String description
        +String status
        +String adminNote
        +DateTime createdAt
        +resolve(rejectListing: Boolean, adminNote) void
        +dismiss(adminNote) void
    }

    class Notification {
        +String id
        +String userId
        +String type
        +String title
        +String message
        +String link
        +Boolean isRead
        +DateTime createdAt
        +create(input, tx) void
        +markRead(userId, id) void
        +markAllRead(userId) Int
    }

    class AdminAuditLog {
        +String id
        +String adminId
        +String action
        +String targetType
        +String targetId
        +String reason
        +String metadataJson
        +DateTime createdAt
        +record(input, tx) void
        +listLogs(filters) PageResult
    }

    User "1" *-- "0..1" Shop : owns
    User "1" --> "0..*" Listing : sells
    Category "1" --> "0..*" Listing : classifies
    Brand "0..1" --> "0..*" Listing : manufactures

    User "1" *-- "0..*" CartItem : saves
    Listing "1" *-- "0..*" CartItem : savedIn

    User "1" --> "0..*" PurchaseRequest : sends
    Listing "1" --> "0..*" PurchaseRequest : receives

    User "1" --> "0..*" ExchangeOffer : proposes
    User "1" --> "0..*" ExchangeOffer : receives
    Listing "1" --> "0..*" ExchangeOffer : targetListing
    Listing "1" --> "0..*" ExchangeOffer : offeredListing

    PurchaseRequest "0..1" --> "0..1" Transaction : spawns
    ExchangeOffer "0..1" --> "0..1" Transaction : spawns
    User "1" --> "0..*" Transaction : buysIn
    User "1" --> "0..*" Transaction : sellsIn
    Listing "1" --> "0..*" Transaction : primaryListing
    Listing "0..*" <-- "0..*" Transaction : secondaryListing

    User "1" --> "0..*" Report : submits
    Listing "1" --> "0..*" Report : reportedIn

    User "1" *-- "0..*" Notification : receives
    User "1" --> "0..*" AdminAuditLog : records
```

*Diễn giải:* Sơ đồ mô tả đầy đủ **12 lớp thực thể miền** khớp 100% với `prisma/schema.prisma`. Quan hệ `User *-- Shop`, `User *-- CartItem`, `Listing *-- CartItem` và `User *-- Notification` sử dụng **Composition (`*--`)** tương ứng ràng buộc `onDelete: Cascade` trong DB; còn `AdminAuditLog` giữ lịch sử kiểm duyệt gắn với `User` (`adminId`) nhằm bảo toàn vết kiểm toán. Các thực thể `CartItem`, `PurchaseRequest` và `ExchangeOffer` đóng vai trò lớp liên kết trung gian mang thuộc tính riêng.

---

## 2. SƠ ĐỒ KIẾN TRÚC LỚP THIẾT KẾ (BOUNDARY – CONTROL – ENTITY)

### Hình 2.1 — Sơ đồ Kiến trúc Lớp Thiết kế theo mẫu BCE

```mermaid
classDiagram
    class NextAppPages {
        <<boundary>>
        +HomeAndDiscoveryPages() JSX
        +CompareDevicesPage() JSX
        +AuthAndProfilePages() JSX
        +SellerAndShopPages() JSX
        +BuyerAndCartPages() JSX
        +TransactionAndExchangePages() JSX
        +AdminModerationPage() JSX
    }

    class AppSessionProvider {
        <<boundary>>
        -SessionUserDTO user
        -Set~String~ cartListingIds
        +refreshAll() Promise
        +addToCart(listingId) Promise
        +removeFromCart(listingId) Promise
        +logout() Promise
    }

    class ApiRouteHandlers {
        <<boundary>>
        +authAndPasswordRoutes() NextResponse
        +catalogRoutes() NextResponse
        +listingAndUploadRoutes() NextResponse
        +shopAndCartRoutes() NextResponse
        +purchaseAndNotificationRoutes() NextResponse
        +exchangeAndTransactionRoutes() NextResponse
        +reportAndAdminRoutes() NextResponse
    }

    class AuthGuardAndCsrf {
        <<control>>
        +assertSameOrigin(request) void
        +createSessionToken(userId) String
        +verifySessionToken(token) String
        +getCurrentUser(request) User
        +requireUser(request) User
        +requireSeller(request) User
        +requireAdmin(request) User
    }

    class ApiResponseHelper {
        <<control>>
        +ok(data, status) NextResponse
        +fail(code, message, status) NextResponse
        +handleApiError(error) NextResponse
        +getPagination(searchParams) PageInfo
    }

    class FeatureServices {
        <<control>>
        +CatalogService
        +ListingService & Upload
        +DiscoveryQueries & Compare
        +ShopService
        +CartService
        +PurchaseService
        +NotificationService
        +TransactionService
        +ExchangeService
        +AdminReportService
    }

    class DomainValidatorsAndRules {
        <<control>>
        +validateListingInput() Input
        +validatePasswordChange() Input
        +validateUploadImages() Buffer
        +validatePurchaseRequest() Input
        +validateExchangeOffer() Input
        +checkAcceptPurchaseRequest() RuleResult
        +checkCanActOnTransaction() RuleResult
        +applyConfirmation() ConfirmState
    }

    class ListingStateMachine {
        <<control>>
        +canTransitionListing(from, to) Boolean
        +assertListingTransition(from, to) void
        +canTransitionPurchaseRequest(from, to) Boolean
        +canTransitionExchangeOffer(from, to) Boolean
        +canTransitionTransaction(from, to) Boolean
        +isTransactionReadyToComplete(params) Boolean
        +createNotification(input, tx) Promise
        +recordAdminAudit(input, tx) Promise
    }

    class PrismaClientSingleton {
        <<entity>>
        -PrismaClient instance
        +user() Delegate
        +shop() Delegate
        +category() Delegate
        +brand() Delegate
        +listing() Delegate
        +cartItem() Delegate
        +purchaseRequest() Delegate
        +exchangeOffer() Delegate
        +transaction() Delegate
        +report() Delegate
        +notification() Delegate
        +adminAuditLog() Delegate
        +$transaction(fn) Promise
    }

    class SqliteDomainTables {
        <<entity>>
        +users
        +shops
        +categories
        +brands
        +listings
        +cart_items
        +purchase_requests
        +exchange_offers
        +transactions
        +reports
        +notifications
        +admin_audit_logs
    }

    NextAppPages ..> AppSessionProvider : subscribes
    NextAppPages ..> ApiRouteHandlers : fetchJSON
    NextAppPages ..> FeatureServices : SSR queries
    AppSessionProvider ..> ApiRouteHandlers : calls /api/auth/me & /api/cart

    ApiRouteHandlers ..> AuthGuardAndCsrf : verifies session & origin
    ApiRouteHandlers ..> FeatureServices : delegates use case
    ApiRouteHandlers ..> ApiResponseHelper : formats JSON response

    FeatureServices ..> DomainValidatorsAndRules : validates rules
    FeatureServices ..> ListingStateMachine : guards state transition
    FeatureServices --> PrismaClientSingleton : queries & writes

    AuthGuardAndCsrf --> PrismaClientSingleton : checks user status
    PrismaClientSingleton --> SqliteDomainTables : Prisma ORM / SQLite I/O
```

*Diễn giải:* Kiến trúc **BCE (Boundary – Control – Entity)** tách biệt rõ giao diện/Route Handler (`<<boundary>>`), luồng kiểm soát nghiệp vụ và state machine (`<<control>>`), và tầng truy cập dữ liệu đóng gói qua `PrismaClientSingleton` (`<<entity>>`). Thiết kế tuân thủ **Single Responsibility (SRP)** và **Dependency Inversion (DIP)** giúp tầng trên phụ thuộc một chiều xuống tầng dưới, đạt **High Cohesion** trong từng feature và **Low Coupling** giữa 8 phân hệ của nhóm.

---

## 3. BẢNG ÁNH XẠ LỚP THIẾT KẾ ↔ MÃ NGUỒN THỰC TẾ

| Nhóm BCE | Thành phần trong sơ đồ | Vị trí mã nguồn trong Repo |
|---|---|---|
| `<<boundary>>` | `NextAppPages` | `src/app/**/page.tsx` (22 routes, gồm `/compare`) + `src/components/ui/*` + `src/components/layout/NotificationBell.tsx` + `src/features/*/components/*` |
| `<<boundary>>` | `AppSessionProvider` | `src/features/cart/components/AppSessionProvider.tsx` + `src/features/cart/events.ts` |
| `<<boundary>>` | `ApiRouteHandlers` | `src/app/api/**/route.ts` (43 files / 53 HTTP endpoints) |
| `<<control>>` | `AuthGuardAndCsrf` | `src/lib/auth.ts` + `src/features/auth/validation.ts` (`assertSameOrigin`) |
| `<<control>>` | `ApiResponseHelper` | `src/lib/api-response.ts` (`ok`, `fail`, `handleApiError`, `getPagination`) |
| `<<control>>` | `FeatureServices` | `src/features/*/service.ts` + `src/features/listing/upload.ts` + `src/features/discovery/compare.ts` + `queries.ts` |
| `<<control>>` | `DomainValidatorsAndRules` | `src/features/*/validation.ts` + `password-validation.ts` + `src/features/transaction/rules.ts` |
| `<<control>>` | `ListingStateMachine` | `src/lib/listing-state.ts` + `src/lib/constants.ts` + `src/lib/notifications.ts` + `src/lib/audit-log.ts` |
| `<<entity>>` | `PrismaClientSingleton` | `src/lib/prisma.ts` (`globalForPrisma.prisma`) |
| `<<entity>>` | `SqliteDomainTables` | `prisma/schema.prisma` (12 models) → `prisma/dev.db` |
