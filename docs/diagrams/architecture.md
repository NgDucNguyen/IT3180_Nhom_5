# Sơ đồ Kiến trúc Hệ thống — ElectroSwap C2C

> **Tác giả:** TV2 — System / DB Architect · **Cập nhật:** Sprint 3 / Final
> **Stack:** Next.js 16 (App Router) · React 19 · TypeScript (`strict: true`) · Tailwind CSS v4 · Prisma 6 · SQLite 3

---

## 1. SƠ ĐỒ COMPONENT DIAGRAM TOÀN HỆ THỐNG

### Hình 1.1 — Sơ đồ Kiến trúc Thành phần (Component Diagram)

```mermaid
flowchart TB
    subgraph Client["<<component>> Tầng Giao diện (Browser / Client Components)"]
        UI_Pages["Next.js App Router Pages (22 routes: /, /listings, /compare, /shops, /cart, /admin...)"]
        UI_Kit["Shared UI & Layout Kit (TV4: Navbar, NotificationBell, Lightbox, ListingCard, StatusBadge)"]
        Client_Observer["Session, Cart & Compare Observer (TV4: AppSessionProvider + CompareBar + CustomEvents)"]
    end

    subgraph Server["<<component>> Tầng Ứng dụng Next.js 16 (Node.js Server Runtime)"]
        RSC["Server Components (SSR Queries cho /, /listings, /compare, /shops)"]
        API["API Route Handlers (53 endpoints: auth+password, catalog, listings+upload, shop, cart, purchase, notifications, exchange, transaction, report, admin+stats/audit)"]
        AuthSec["Auth & CSRF Guard (src/lib/auth.ts JWT HS256 + assertSameOrigin)"]
        subgraph Features["<<component>> Domain Feature Services (src/features/*)"]
            ModCore["auth (TV1) | catalog (TV2) | listing & upload (TV3)"]
            ModMarket["discovery & compare (TV4) | shop (TV4) | cart (TV4)"]
            ModTrade["purchase & notification (TV5) | transaction (TV6) | exchange (TV7) | report & admin (TV8)"]
        end
        SharedLib["Shared Kernel (src/lib/* - TV2: constants.ts, listing-state.ts, api-response.ts, notifications.ts, audit-log.ts)"]
    end

    subgraph Data["<<component>> Tầng Dữ liệu & Lưu trữ Local"]
        Prisma["Prisma Client 6 Singleton (src/lib/prisma.ts)"]
        SQLite[("SQLite Database (prisma/dev.db - 12 bảng)")]
        StaticFiles["Static & Upload Assets (public/images/* + public/uploads/listings/*)"]
    end

    UI_Pages --> UI_Kit
    UI_Pages --> Client_Observer
    Client_Observer -- "GET /api/auth/me, /api/cart & /api/notifications" --> API
    UI_Pages -- "Fetch JSON { data } / { error }" --> API
    UI_Pages -- "Render SSR" --> RSC
    UI_Pages -- "Static HTTP" --> StaticFiles

    RSC --> Features
    API --> AuthSec
    API --> Features
    API --> SharedLib
    API -- "Lưu ảnh JPG/PNG/WebP (UUID)" --> StaticFiles
    AuthSec --> Prisma
    Features --> SharedLib
    Features --> Prisma
    Prisma -- "SQLite File I/O" --> SQLite
```

*Diễn giải:* Sơ đồ Component đã đồng bộ toàn bộ nâng cấp Sprint 3 trên **11 phân hệ**, **22 route trang**, **43 file `route.ts` / 53 API endpoints** và **12 bảng SQLite**: bổ sung `Notification` & `AdminAuditLog`, trang so sánh `/compare` + `CompareBar`, `NotificationBell` + `/api/notifications/**`, `Lightbox`, đổi mật khẩu (`PATCH /api/auth/password`), upload ảnh cục bộ (`POST /api/listings/upload` → `public/uploads/listings/`), helper dùng chung `src/lib/notifications.ts` & `src/lib/audit-log.ts`, cùng thống kê và nhật ký Admin (`/api/admin/stats`, `/api/admin/audit-logs`).

### Bảng Giao diện Component (Provided / Required Interfaces)

| Component | Provided Interface | Required Interface |
|---|---|---|
| **UI Pages & Shared UI (`src/app`, `src/components`)** | Giao diện 22 màn hình người dùng (bao gồm `/compare`, `NotificationBell`, `Lightbox`) | JSON API `{ data }` / `{ error }`, SSR Query Functions, `AppSessionContext` |
| **API Route Handlers (`src/app/api/**`)** | 53 HTTP REST endpoints chuẩn hóa `{ data }` / `{ error }` (gồm 7 API Sprint 3) | `AuthGuard`, `FeatureServices`, `api-response.ts` |
| **Auth & CSRF Guard (`src/lib/auth.ts`, `auth/validation.ts`)** | `requireUser`, `requireSeller`, `requireAdmin`, `assertSameOrigin` | `PrismaClientSingleton` (kiểm tra `status = ACTIVE/LOCKED`), `JWT_SECRET` |
| **Feature Services (`src/features/*`)** | Hàm nghiệp vụ & truy vấn cho 11 phân hệ (gồm `notification` & `listing/upload`) | `PrismaClientSingleton`, `ListingStateMachine`, `Constants`, `Notifications/AuditLog` |
| **Shared Kernel (`src/lib/*`)** | `constants.ts`, `listing-state.ts`, `api-response.ts`, `notifications.ts`, `audit-log.ts`, `prisma.ts` | `@prisma/client`, `prisma/dev.db` |

---

## 2. SƠ ĐỒ PACKAGE DIAGRAM & CHIỀU PHỤ THUỘC

### Hình 2.1 — Sơ đồ Package Diagram (Phụ thuộc một chiều chống Circular Dependency)

```mermaid
flowchart TD
    subgraph pkg_app["<<package>> src/app"]
        app_pages["Pages & Layouts (22 route pages, gồm /compare)"]
        app_api["API Route Handlers (43 route.ts / 53 endpoints)"]
    end

    subgraph pkg_components["<<package>> src/components"]
        comp_layout["layout (Navbar, NotificationBell, Footer, Container)"]
        comp_ui["ui (Button, Card, ListingCard, StatusBadge...)"]
    end

    subgraph pkg_features["<<package>> src/features"]
        feat_core["auth | catalog | listing | discovery"]
        feat_shop_cart["shop | cart (Service + AppSessionProvider + Events)"]
        feat_trade["purchase | notification | transaction | exchange | report | admin"]
    end

    subgraph pkg_lib["<<package>> src/lib (Shared Foundation - TV2 & TV1)"]
        lib_auth["auth.ts (JWT + RBAC)"]
        lib_state["listing-state.ts (State Machine)"]
        lib_resp["api-response.ts (ok/fail/handleApiError)"]
        lib_notify["notifications.ts & audit-log.ts (Transactional Helpers)"]
        lib_const["constants.ts (Single Source of Truth)"]
        lib_prisma["prisma.ts (Prisma Singleton)"]
    end

    subgraph pkg_prisma["<<package>> prisma"]
        prisma_schema["schema.prisma (12 models) & seed.ts"]
        prisma_db[("dev.db (SQLite 3)")]
    end

    app_pages -. "<<use>>" .-> comp_layout
    app_pages -. "<<use>>" .-> comp_ui
    app_pages -. "<<import>>" .-> feat_core
    app_pages -. "<<import>>" .-> feat_shop_cart
    app_pages -. "<<import>>" .-> feat_trade

    app_api -. "<<import>>" .-> feat_core
    app_api -. "<<import>>" .-> feat_shop_cart
    app_api -. "<<import>>" .-> feat_trade
    app_api -. "<<use>>" .-> lib_auth
    app_api -. "<<use>>" .-> lib_resp

    comp_layout -. "<<use>>" .-> feat_shop_cart
    comp_ui -. "<<import>>" .-> lib_const

    feat_core -. "<<use>>" .-> lib_state
    feat_core -. "<<use>>" .-> lib_const
    feat_core -. "<<access>>" .-> lib_prisma

    feat_shop_cart -. "<<use>>" .-> lib_const
    feat_shop_cart -. "<<access>>" .-> lib_prisma

    feat_trade -. "<<use>>" .-> lib_state
    feat_trade -. "<<use>>" .-> lib_notify
    feat_trade -. "<<use>>" .-> lib_const
    feat_trade -. "<<access>>" .-> lib_prisma

    lib_auth -. "<<import>>" .-> lib_const
    lib_auth -. "<<access>>" .-> lib_prisma
    lib_state -. "<<import>>" .-> lib_const
    lib_notify -. "<<import>>" .-> lib_const
    lib_notify -. "<<access>>" .-> lib_prisma
    lib_prisma -. "<<bind>>" .-> prisma_schema
    prisma_schema --> prisma_db
```

*Diễn giải:* Hệ thống tuân thủ chặt chẽ kiến trúc phân tầng **1 chiều (`app → features → lib → prisma`)**. Tầng `src/lib/*` không bao giờ import ngược lên `features` hay `app` (ngoại lệ duy nhất là `lib/auth.ts` dùng lớp lỗi `AuthError` của `features/auth/errors.ts`), đảm bảo không có phụ thuộc vòng tròn, duy trì **High Cohesion** theo từng phân hệ dọc và **Low Coupling** giữa 8 thành viên.

---

## 3. LUỒNG XỬ LÝ REQUEST CHUẨN (SEQUENCE DIAGRAM)

### Hình 3.1 — Sequence Diagram chuẩn xử lý HTTP Request có xác thực

```mermaid
sequenceDiagram
    actor User as "Người dùng (Browser)"
    participant Route as "Route Handler (/api/*)"
    participant Guard as "Auth & Origin Guard (auth.ts)"
    participant Service as "Feature Service (src/features/*)"
    participant Lib as "Shared Lib (listing-state / api-response / notifications / audit-log)"
    participant Prisma as "Prisma Singleton (src/lib/prisma.ts)"
    participant DB as "SQLite (prisma/dev.db)"

    User->>+Route: Gửi HTTP Request (kèm Cookie electroswap_session)
    opt [Method thay đổi dữ liệu: POST / PATCH / DELETE]
        Route->>Guard: assertSameOrigin(request)
    end
    opt [Endpoint yêu cầu đăng nhập / phân quyền]
        Route->>+Guard: requireUser / requireSeller / requireAdmin
        Guard->>+Prisma: Truy vấn user.status (chống dùng token khi đã LOCKED)
        Prisma-->>-Guard: PublicUser hoặc throw 401/403
        Guard-->>-Route: Đối tượng User hợp lệ
    end
    Route->>+Service: Gọi hàm xử lý nghiệp vụ
    Service->>Lib: Kiểm tra trạng thái (canTransition* / assert*Transition)
    alt [Dữ liệu hoặc chuyển trạng thái không hợp lệ]
        Lib-->>Service: Throw Error / trả về từ chối
        Service-->>Route: Ném lỗi nghiệp vụ
        Route->>Lib: fail hoặc handleApiError(error)
        Lib-->>User: HTTP 400 / 403 / 404 / 409 { error: { code, message } }
    else [Hợp lệ]
        Service->>+Prisma: Thực thi truy vấn (select tường minh / $transaction)
        opt [Có phát thông báo hoặc ghi nhật ký kiểm duyệt]
            Service->>Lib: createNotification / recordAdminAudit (truyền tx)
            Lib->>Prisma: Ghi Notification / AdminAuditLog trong cùng $transaction
        end
        Prisma->>+DB: SQL Query
        DB-->>-Prisma: Kết quả bản ghi
        Prisma-->>-Service: Dữ liệu an toàn (không có passwordHash)
        Service-->>-Route: Trả kết quả DTO
        Route->>Lib: ok(data, 200 | 201)
        Lib-->>-User: HTTP 200 / 201 { data: ... }
    end
```

*Diễn giải:* Mọi Route Handler xử lý thay đổi trạng thái đều đi qua kiểm tra nguồn gốc `assertSameOrigin`, xác thực phiên JWT + kiểm tra lại `status` người dùng trong SQLite, kiểm tra hợp đồng State Machine, rồi mới ghi dữ liệu nguyên tử qua `prisma.$transaction` (kèm `createNotification` / `recordAdminAudit` dùng chung `tx` để bảo đảm cùng commit hoặc cùng rollback).

---

## 4. NGUYÊN TẮC KIẾN TRÚC BẮT BUỘC

1. **Một kết nối Prisma duy nhất (`src/lib/prisma.ts`):** Mọi module bắt buộc `import { prisma } from "@/lib/prisma"`, tuyệt đối không khởi tạo `new PrismaClient()` ở nơi khác để tránh khóa file SQLite khi Next.js hot-reload.
2. **State Machine tập trung (`src/lib/constants.ts` & `src/lib/listing-state.ts`):** Do SQLite không hỗ trợ `enum`, mọi giá trị trạng thái, vai trò (`USER`, `SELLER`, `ADMIN`), loại thông báo (`NOTIFICATION_TYPE`), hành động kiểm duyệt (`AUDIT_ACTION`, `AUDIT_TARGET_TYPE`) và bảng chuyển trạng thái của `Listing`, `PurchaseRequest`, `ExchangeOffer`, `Transaction` được kiểm soát tập trung tại tầng `src/lib/`.
3. **Chuẩn hóa phản hồi API (`src/lib/api-response.ts`):** Toàn bộ **53 API endpoints** (trên 43 file `route.ts`) trả về đúng cấu trúc `{ data }` hoặc `{ error: { code, message } }`.
4. **Hiệu ứng phụ đồng bộ giao dịch (`src/lib/notifications.ts` & `src/lib/audit-log.ts`):** Mọi lời gọi phát thông báo và ghi nhật ký quản trị đều nhận tham số `tx?: Prisma.TransactionClient` để gắn chặt vào transaction nghiệp vụ.
5. **Phân vùng sở hữu theo chiều dọc (Vertical Slice per Member):** Mỗi thành viên sở hữu trọn vẹn `src/features/<module>`, `src/app/api/<module>`, trang UI và file `tests/<module>.test.ts` tương ứng; tổng cộng **11 phân hệ** (`auth`, `catalog`, `listing`, `discovery`, `shop`, `cart`, `purchase`, `notification`, `transaction`, `exchange`, `report/admin`) trên **12 bảng CSDL**.
