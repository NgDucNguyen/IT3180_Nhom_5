# Báo cáo Thống kê 5 Design Patterns — ElectroSwap C2C

> **Tác giả:** TV2 — System / DB Architect · **Cập nhật:** Sprint 3 / Final
> **Mục đích:** Đối chiếu đầy đủ các mẫu thiết kế (Design Patterns) được triển khai thực tế trong mã nguồn để phục vụ rà soát kiến trúc và chấm điểm Checklist đồ án IT3180 (Mục 10).

---

## TỔNG HỢP NHANH CÁC DESIGN PATTERNS

| # | Design Pattern | Số lượng áp dụng | Vị trí chính trong mã nguồn | Thành viên áp dụng |
|---|---|---|---|---|
| 1 | **Singleton** | **1 core DB singleton** + **2 module/context singletons** | `src/lib/prisma.ts`, `src/lib/constants.ts`, `src/app/layout.tsx` (`AppSessionProvider`) | TV2, TV4 |
| 2 | **MVC / Layered Architecture** | **1 kiến trúc toàn cục** xuyên suốt **11 phân hệ** | `src/app/**/page.tsx` + `src/components/*` ↔ `src/app/api/**/route.ts` ↔ `src/features/*` + `prisma/schema.prisma` | TV1–TV8 |
| 3 | **Repository / Data Access Layer** | **11 module truy vấn đóng gói** (2 `queries.ts` + 8 `service.ts` + `lib/auth.ts`) | `src/features/catalog/queries.ts`, `src/features/discovery/queries.ts`, `src/features/*/service.ts`, `src/lib/auth.ts` | TV1–TV8 |
| 4 | **Strategy** | **4 cơ chế chiến lược** | `discovery/queries.ts` (sort), `transaction/rules.ts` + `service.ts`, `lib/listing-state.ts`, `shop/components/theme.ts` + `StatusBadge.tsx` | TV2, TV4, TV6 |
| 5 | **Observer / Event-Driven Pub-Sub** | **3 kênh sự kiện toàn cục** (`AUTH_CHANGED_EVENT`, `CART_CHANGED_EVENT`, `COMPARE_CHANGED_EVENT`) | `src/features/cart/events.ts`, `src/features/discovery/compare.ts`, `AppSessionProvider`, `CompareBar`, `CompareToggleButton` | TV1, TV4 |
| 6 | **Transactional Side-Effects (`tx?`)** | **2 helper nguyên tử dùng chung** (`createNotification`, `recordAdminAudit`) | `src/lib/notifications.ts`, `src/lib/audit-log.ts`, gọi từ `purchase`, `transaction`, `exchange`, `admin`, `catalog` | TV2, TV5–TV8 |

---

## 1. SINGLETON PATTERN

### 1.1. Core DB Singleton — `globalForPrisma.prisma`
- **Vị trí:** [`src/lib/prisma.ts`](../src/lib/prisma.ts#L21-L38) — **Tác giả:** TV2
- **Vấn đề giải quyết:** Trong môi trường phát triển Next.js (`next dev`), Hot Module Replacement (HMR) nạp lại module nhiều lần. Nếu mỗi lần tạo `new PrismaClient()` mới, kết nối tới SQLite (`prisma/dev.db`) sẽ bị rò rỉ và gây lỗi khóa file (`SQLITE_BUSY`).
- **Cơ chế cài đặt:**
  - Gắn thực thể `PrismaClient` duy nhất vào đối tượng toàn cục `globalThis` thông qua `globalForPrisma.prisma`.
  - Khi `NODE_ENV !== "production"`, tái sử dụng lại `globalForPrisma.prisma` qua toán tử `??` thay vì khởi tạo mới.
  - Toàn bộ 8 thành viên bắt buộc `import { prisma } from "@/lib/prisma"` và bị cấm gọi `new PrismaClient()` ở bất kỳ file nào khác (ngoại trừ script seed chạy độc lập `prisma/seed.ts`).

### 1.2. Module & Context Singletons bổ trợ
- **Hằng số & Trạng thái duy nhất (`src/lib/constants.ts`, dòng 17–203 — TV2):** Đóng gói duy nhất tập giá trị bất biến (`as const`) cho `ROLES`, `USER_STATUS`, `LISTING_STATUS`, `CONDITION`, `PURCHASE_REQUEST_STATUS`, `EXCHANGE_OFFER_STATUS`, `TRANSACTION_TYPE`, `TRANSACTION_STATUS`, `REPORT_STATUS`, `SHOP_BANNER_THEMES`, `NOTIFICATION_TYPE`, `AUDIT_ACTION`, `AUDIT_TARGET_TYPE` và `LISTING_UPLOAD_CONFIG`.
- **Root Session Singleton (`src/app/layout.tsx`, dòng 24–28 — TV4):** Gắn duy nhất một instance `AppSessionProvider` bao bọc toàn bộ cây ứng dụng React, đảm bảo `Navbar`, `ListingCard` và mọi trang con chia sẻ chung một trạng thái phiên và giỏ hàng chỉ qua một lượt fetch khởi tạo.

---

## 2. MVC / LAYERED ARCHITECTURE PATTERN

- **Phạm vi:** **1 kiến trúc toàn cục** bao phủ toàn bộ **11 phân hệ** nghiệp vụ (`auth`, `catalog`, `listing`, `discovery`, `shop`, `cart`, `purchase`, `notification`, `transaction`, `exchange`, `report & admin`).
- **Phân tách 3 tầng rõ ràng:**
  - **View (Tầng trình bày):** `src/app/**/page.tsx` (22 route trang, gồm `/compare`), `src/components/layout/*` (gồm `NotificationBell`), `src/components/ui/*`, `src/features/*/components/*` (gồm `Lightbox`, `CompareBar`). Chỉ chịu trách nhiệm hiển thị UI và gửi HTTP fetch / gọi Server Queries; **cấm gọi Prisma trực tiếp từ Client Component (`"use client"`)**.
  - **Controller (Tầng điều phối HTTP):** `src/app/api/**/route.ts` (43 file / 53 HTTP endpoints). Tiếp nhận request, kiểm tra nguồn gốc (`assertSameOrigin`), xác thực RBAC (`requireUser` / `requireSeller` / `requireAdmin`), validate đầu vào, gọi Service và chuẩn hóa phản hồi qua `ok()` / `fail()` / `handleApiError()` (`src/lib/api-response.ts`).
  - **Model / Service (Tầng nghiệp vụ & Dữ liệu):** `src/features/*/service.ts`, `queries.ts`, `rules.ts`, `upload.ts`, `src/lib/listing-state.ts`, `src/lib/notifications.ts`, `src/lib/audit-log.ts` và **12 model** trong `prisma/schema.prisma`.

| Phân hệ | View (`src/app/**`, `components`) | Controller (`src/app/api/**`) | Model / Service (`src/features/*`) | Chủ sở hữu |
|---|---|---|---|---|
| 1. Auth & Hồ sơ | `/login`, `/register`, `/profile` (kèm đổi mật khẩu) | `/api/auth/login`, `register`, `logout`, `me`, `password` | `src/features/auth/*`, `src/lib/auth.ts` | TV1 |
| 2. Danh mục & Hãng | Dùng chung qua Discovery / Create | `/api/categories`, `/api/categories/[id]`, `/api/brands`, `/api/brands/[id]` | `src/features/catalog/queries.ts`, `service.ts` | TV2 |
| 3. Đăng tin & Quản lý bán | `/listings/create`, `/seller/listings`, `/my-listings` | `/api/listings`, `/api/listings/upload`, `/api/listings/[id]`, `/api/listings/[id]/hide` | `src/features/listing/service.ts`, `upload.ts` | TV3 |
| 4. Khám phá, So sánh & Chi tiết | `/`, `/listings`, `/listings/[id]` (Lightbox), `/compare` | Đọc qua SSR Queries + Public APIs | `src/features/discovery/queries.ts`, `compare.ts` | TV4 |
| 5. Cửa hàng (Shop) | `/shops`, `/shops/[slug]`, `/seller/upgrade`, `/seller/shop` | `/api/shop/upgrade`, `/api/shop/me`, `/api/shops`, `/api/shops/[slug]` | `src/features/shop/service.ts` | TV4 |
| 6. Giỏ hàng (Cart) | `/cart`, nút `AddToCartButton` | `/api/cart`, `/api/cart/[listingId]` | `src/features/cart/service.ts` | TV4 |
| 7. Yêu cầu mua | `/buyer/requests`, `/my-requests`, Modal mua | `/api/purchase-requests`, `/api/purchase-requests/[id]/cancel` | `src/features/purchase/service.ts` | TV5 |
| 8. Thông báo cá nhân | `NotificationBell` trên `Navbar` (TV4) | `/api/notifications`, `/api/notifications/[id]/read`, `/api/notifications/read-all` | `src/features/notification/service.ts`, `src/lib/notifications.ts` | TV5 (+TV4 UI) |
| 9. Giao dịch (2 chiều) | `/transactions`, `/my-transactions` (kèm bộ lọc) | `/api/purchase-requests/[id]/accept\|reject`, `/api/transactions/**` | `src/features/transaction/service.ts`, `rules.ts` | TV6 |
| 10. Đề nghị trao đổi | `/exchanges`, `/exchange`, Modal trao đổi | `/api/exchange-offers`, `/api/exchange-offers/[id]/accept\|reject\|cancel` | `src/features/exchange/service.ts` | TV7 |
| 11. Báo cáo & Admin | `/admin` (KPI, biểu đồ, Nhật ký), Modal báo cáo | `/api/reports/**`, `/api/admin/**` (kèm `stats`, `audit-logs`) | `src/features/admin/service.ts`, `src/lib/audit-log.ts` | TV8 |

---

## 3. REPOSITORY / DATA ACCESS LAYER PATTERN

- **Mục tiêu:** Đóng gói toàn bộ câu truy vấn Prisma ra khỏi UI và Route Handler; bắt buộc dùng `select` tường minh (chống lộ `passwordHash`) và gom các thao tác ghi đa bảng vào `prisma.$transaction`.
- **Thống kê 11 module truy vấn đóng gói thực tế:**

| STT | Module / File | Vai trò truy vấn đóng gói | Tác giả |
|---|---|---|---|
| 1 | `src/lib/auth.ts` (`PUBLIC_USER_SELECT`, `getCurrentUser`) | Truy vấn phiên người dùng an toàn, tái kiểm tra `status = ACTIVE` từ DB | TV1 |
| 2 | `src/features/catalog/queries.ts` (`getCatalogCategories`, `getCatalogBrands`, `getCategoryBySlug`, `getBrandBySlug`) | Đóng gói truy vấn đọc danh mục, thương hiệu và đếm số tin | TV2 |
| 3 | `src/features/catalog/service.ts` (`createCatalogCategory`, `updateCatalogCategory`, `createCatalogBrand`, `updateCatalogBrand`) | Đóng gói ghi danh mục & thương hiệu cho Admin (kèm audit log) | TV2 |
| 4 | `src/features/listing/service.ts` (`createListing`, `getSellerListings`, `editListing`, `toggleListingVisibility`) | Đóng gói CRUD tin đăng người bán kèm `SELLER_LISTING_SELECT` | TV3 |
| 5 | `src/features/discovery/queries.ts` (`getDiscoveryCatalog`, `getHomeFeaturedData`, `searchActiveListings`, `getListingDetailById`, `getListingsForComparison`) | Đóng gói truy vấn tìm kiếm đa tiêu chí, chi tiết tin và so sánh tối đa 3 tin `ACTIVE` qua `LISTING_CARD_SELECT` | TV4 |
| 6 | `src/features/shop/service.ts` (`upgradeUserToShop`, `getMyShop`, `updateMyShop`, `getShopStorefront`, `listPublicShops`) | Đóng gói nâng cấp tài khoản thành `SELLER` nguyên tử và truy vấn gian hàng | TV4 |
| 7 | `src/features/cart/service.ts` (`getUserCart`, `addToCart`, `removeFromCart`, `clearCart`) | Đóng gói thao tác giỏ hàng trên `cart_items` | TV4 |
| 8 | `src/features/purchase/service.ts` (`createPurchaseRequest`, `getBuyerPurchaseRequests`, `listPurchaseRequests`, `cancelPurchaseRequest`) | Đóng gói tạo/hủy yêu cầu mua, chặn mua trùng và tự mua tin của mình | TV5 |
| 9 | `src/features/notification/service.ts` (`listNotifications`, `markNotificationRead`, `markAllNotificationsRead`) | Đóng gói đọc danh sách thông báo phân trang, đếm `unreadCount` và đánh dấu đã đọc | TV5 |
| 10 | `src/features/transaction/service.ts` & `src/features/exchange/service.ts` | Đóng gói nhận đơn mua / trao đổi chống double-booking bằng `prisma.$transaction` và xác nhận/hủy giao dịch 2 chiều | TV6 & TV7 |
| 11 | `src/features/admin/service.ts` (`createListingReport`, `moderateListingByAdmin`, `resolveReportByAdmin`, `updateUserStatusByAdmin`, `setShopVerifiedByAdmin`, `getAdminStats`, `listAdminAuditLogs`) | Đóng gói xử lý báo cáo vi phạm, kiểm duyệt tin, khóa user, xác minh Shop, thống kê và nhật ký kiểm duyệt | TV8 |

---

## 4. STRATEGY PATTERN (4 CƠ CHẾ CHIẾN LƯỢC)

### 4.1. Chiến lược sắp xếp tìm kiếm (`newest` | `price_asc` | `price_desc`)
- **Vị trí:** [`src/features/discovery/queries.ts`](../src/features/discovery/queries.ts#L289-L294) — **Tác giả:** TV4
- **Cơ chế:** Ánh xạ tham số `filters.sort` thành chiến lược `orderBy` của Prisma (`price: "asc"`, `price: "desc"`, hoặc mặc định `createdAt: "desc"`) mà không tách nhiều hàm truy vấn riêng biệt.

### 4.2. Chiến lược hoàn tất / hủy giao dịch theo loại (`PURCHASE` vs `EXCHANGE`)
- **Vị trí:** [`src/features/transaction/rules.ts`](../src/features/transaction/rules.ts#L129-L133) (`getListingStatusOnComplete`) & [`src/features/transaction/service.ts`](../src/features/transaction/service.ts) — **Tác giả:** TV6
- **Cơ chế:** Tách chiến lược đích trạng thái và số lượng thiết bị cần giải phóng/chốt theo `Transaction.type`:
  - `PURCHASE`: chuyển 1 thiết bị chính (`listingId`) từ `IN_TRANSACTION` → `SOLD` (khi hoàn tất) hoặc `ACTIVE` (khi hủy).
  - `EXCHANGE`: chuyển đồng thời cả 2 thiết bị (`listingId` và `secondaryListingId`) từ `IN_TRANSACTION` → `EXCHANGED` (khi hoàn tất) hoặc `ACTIVE` (khi hủy) trong cùng `prisma.$transaction`.

### 4.3. Chiến lược bảng chuyển trạng thái (`*_TRANSITIONS`)
- **Vị trí:** [`src/lib/listing-state.ts`](../src/lib/listing-state.ts#L45-L210) — **Tác giả:** TV2
- **Cơ chế:** Thay vì viết chuỗi `if/else` rải rác, hệ thống định nghĩa 4 bảng chiến lược dạng `Record<Status, Status[]>`: `LISTING_TRANSITIONS`, `PURCHASE_REQUEST_TRANSITIONS`, `EXCHANGE_OFFER_TRANSITIONS` và `TRANSACTION_TRANSITIONS`. Các hàm `canTransition*` và `assert*Transition` dùng chung một cơ chế tra cứu bảng duy nhất.

### 4.4. Chiến lược bảng màu Shop & Nhãn trạng thái UI
- **Vị trí:**
  - [`src/features/shop/components/theme.ts`](../src/features/shop/components/theme.ts#L10-L48) (`SHOP_THEME_MAP` + `getShopThemeStyle` theo `SHOP_BANNER_THEMES` — **Tác giả:** TV4 & TV2).
  - [`src/components/ui/StatusBadge.tsx`](../src/components/ui/StatusBadge.tsx#L37-L193) (`TONE_STYLES` + `getStatusBadgeMeta` theo `StatusEntity` — **Tác giả:** TV4).
- **Cơ chế:** Tách bảng cấu hình giao diện theo khóa (`indigo`, `emerald`, `amber`, `rose`, `slate` và 6 tone màu badge `success`, `warning`, `danger`, `info`, `exchange`, `neutral`), cho phép mở rộng giao diện mới chỉ bằng cách thêm khóa vào bản đồ chiến lược.

---

## 5. OBSERVER / EVENT-DRIVEN PUB-SUB PATTERN

- **Mục tiêu:** Đồng bộ trạng thái đăng nhập (tên hiển thị, vai trò `USER`/`SELLER`, thông tin Shop) và bộ đếm giỏ hàng trên `Navbar`, `ListingCard`, trang chi tiết và `/cart` theo thời gian thực khi người dùng thao tác ở bất kỳ component nào mà không cần cài thêm thư viện state ngoài (Redux/Zustand).

### 5.1. Hai kênh sự kiện toàn cục (`src/features/cart/events.ts`)

| Kênh sự kiện | Hằng số & Tên Event | Hàm phát (Publisher Helper) | Khi nào được phát |
|---|---|---|---|
| **Kênh 1: Phiên đăng nhập & Vai trò** | `AUTH_CHANGED_EVENT = "elade:auth-changed"` | `notifyAuthChanged()` | Đăng nhập, đăng ký, đăng xuất, cập nhật hồ sơ, nâng cấp tài khoản mở Shop (`USER → SELLER`) |
| **Kênh 2: Giỏ hàng quan tâm** | `CART_CHANGED_EVENT = "elade:cart-changed"` | `notifyCartChanged()` | Thêm tin vào giỏ (`addToCart`), xóa tin khỏi giỏ (`removeFromCart`) |

### 5.2. Publishers & Subscribers trong mã nguồn

- **Publishers (Bên phát sự kiện):**
  - `src/features/auth/components/AuthForm.tsx` (dòng 70): gọi `notifyAuthChanged()` sau khi đăng nhập / đăng ký thành công (TV1).
  - `src/features/auth/components/LogoutButton.tsx` (dòng 18): gọi `notifyAuthChanged()` sau khi đăng xuất (TV1).
  - `src/features/auth/components/ProfileForm.tsx` (dòng 54): gọi `notifyAuthChanged()` sau khi cập nhật tên/SĐT (TV1).
  - `src/features/shop/components/ShopSetupForm.tsx` (dòng 201): gọi `notifyAuthChanged()` ngay sau khi nâng cấp `USER → SELLER` thành công để `Navbar` hiển thị menu Shop tức thì (TV4).
  - `src/features/cart/components/AppSessionProvider.tsx` (dòng 161, 201, 220): phát `notifyCartChanged()` / `notifyAuthChanged()` khi thêm/xóa giỏ hàng hoặc logout (TV4).
- **Subscriber (Bên lắng nghe & đồng bộ):**
  - `src/features/cart/components/AppSessionProvider.tsx` (dòng 117–130): đăng ký `window.addEventListener(AUTH_CHANGED_EVENT, onAuthChanged)` và `window.addEventListener(CART_CHANGED_EVENT, onCartChanged)` (kèm `removeEventListener` khi unmount), tự động gọi lại `refreshAll()` (`/api/auth/me`) hoặc `fetchCartForUser()` (`/api/cart`) để cập nhật React Context cho toàn bộ UI.

### Hình 5.1 — Cơ chế Observer Pub-Sub đồng bộ Session & Giỏ hàng

```mermaid
flowchart LR
    subgraph Publishers["Publishers (Các Component phát sự kiện)"]
        P1["AuthForm / LogoutButton / ProfileForm (TV1)"]
        P2["ShopSetupForm (Nâng cấp Shop - TV4)"]
        P3["AddToCartButton / CartView (TV4)"]
    end

    subgraph EventBus["Browser CustomEvent Bus (src/features/cart/events.ts)"]
        E1["AUTH_CHANGED_EVENT (elade:auth-changed)"]
        E2["CART_CHANGED_EVENT (elade:cart-changed)"]
    end

    subgraph Subscriber["Subscriber (src/features/cart/components/AppSessionProvider.tsx)"]
        S1["window.addEventListener -> refreshAll() & fetchCartForUser()"]
        UI["Cập nhật tức thì Navbar, ListingCard & /cart"]
    end

    P1 -- "notifyAuthChanged()" --> E1
    P2 -- "notifyAuthChanged()" --> E1
    P3 -- "notifyCartChanged()" --> E2
    E1 --> S1
    E2 --> S1
    S1 --> UI
```

*Diễn giải:* Mô hình Observer giúp các component độc lập của TV1 (`AuthForm`, `ProfileForm`, `LogoutButton`) và TV4 (`ShopSetupForm`, `AddToCartButton`, `Navbar`) không phụ thuộc trực tiếp vào nhau (`Low Coupling`), nhưng vẫn đồng bộ dữ liệu phiên và giỏ hàng ngay lập tức trên toàn trang. Tương tự, luồng so sánh cấu hình sử dụng thêm kênh `COMPARE_CHANGED_EVENT = "elade:compare-changed"` (`src/features/discovery/compare.ts`, `compare-storage.ts`) để đồng bộ tối đa 3 thiết bị giữa `ListingCard`, trang chi tiết, `CompareBar` và `/compare`.

---

## 6. TRANSACTIONAL SIDE-EFFECTS PATTERN (`tx?: Prisma.TransactionClient`)

- **Vị trí:** [`src/lib/notifications.ts`](../src/lib/notifications.ts#L42-L67) (`createNotification`, `createNotifications`) và [`src/lib/audit-log.ts`](../src/lib/audit-log.ts#L22-L41) (`recordAdminAudit`) — **Tác giả:** TV2.
- **Vấn đề giải quyết:** Nếu phát thông báo hoặc ghi nhật ký quản trị ở ngoài transaction chính, hệ thống có thể rơi vào trạng thái lệch dữ liệu (nghiệp vụ rollback nhưng vẫn gửi thông báo cho người dùng, hoặc thao tác Admin thành công nhưng mất dấu vết audit log).
- **Cơ chế cài đặt:**
  - Cả hai helper đều nhận tham số tùy chọn `tx?: Prisma.TransactionClient` và thực thi qua `const client = tx ?? prisma;`.
  - Khi được gọi bên trong `prisma.$transaction(async (tx) => { ... })` ở các module **TV2 (`catalog`)**, **TV5 (`purchase`)**, **TV6 (`transaction`)**, **TV7 (`exchange`)** và **TV8 (`admin`)**, thao tác nghiệp vụ chính, bản ghi `Notification` và bản ghi `AdminAuditLog` dùng chung một connection/transaction SQLite: **cùng commit khi thành công hoặc cùng rollback toàn bộ khi có lỗi**.
  - Helper `createNotification` đồng thời chuẩn hóa `sanitizeNotificationLink()` để chỉ cho phép đường dẫn nội bộ hợp lệ (bắt đầu bằng `/`, chặn `//` và ký tự xuống dòng).
