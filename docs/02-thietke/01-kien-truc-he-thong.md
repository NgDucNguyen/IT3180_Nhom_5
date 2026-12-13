# Thiết kế Kiến trúc Hệ thống

## 1. Chiến lược thiết kế & Công nghệ lựa chọn

### 1.1. Chiến lược thiết kế
- **Phát triển hệ thống theo kiến trúc Modular Monolith trên nền tảng Full-stack Next.js App Router:** Tích hợp đồng bộ giao diện Web (Server Components mặc định kết hợp Client Components tương tác), tầng Backend Route Handlers (`src/app/api/**`), tầng dịch vụ nghiệp vụ chia theo phân hệ dọc (`src/features/**`), máy trạng thái tập trung (`src/lib/listing-state.ts`), cơ chế kiểm duyệt tự động 2 lớp (`src/lib/auto-moderation.ts`) và tầng lưu trữ SQLite cục bộ qua Prisma ORM.
- **Vận hành hoàn toàn trên máy cục bộ (Local-first):** Chạy độc lập tại `http://localhost:3000` với tệp cơ sở dữ liệu `prisma/dev.db`, không phụ thuộc dịch vụ đám mây, cổng thanh toán trực tuyến hay vận chuyển trung gian.
- **Mô hình phân quyền 2 vai trò tinh gọn:** Thành viên (`USER`, giữ tương thích ngược `SELLER`) vừa đăng tin bán/trao đổi vừa mua hàng, lưu tin, trò chuyện 1-1 và đánh giá đối tác; Quản trị viên (`ADMIN`) kiểm duyệt tin, xử lý báo cáo vi phạm, quản trị danh mục/thương hiệu, khóa/mở khóa tài khoản và xử lý giao dịch treo.

### 1.2. Công nghệ lựa chọn (Tech Stack)

| Thành phần | Công nghệ lựa chọn |
|---|---|
| **Framework Full-stack** | Next.js 16 (App Router, Server Components mặc định) |
| **Ngôn ngữ** | TypeScript (`strict: true`, cấm `any`) |
| **Giao diện (UI)** | Tailwind CSS v4 (Light Mode Warm Brown & Dark Mode Warm Espresso + bộ SVG Icon tự vẽ) |
| **ORM & CSDL** | Prisma 6 (Singleton Client tại `src/lib/prisma.ts`) + SQLite (`prisma/dev.db`, 15 bảng) |
| **Xác thực & Bảo mật** | JWT ký HMAC-SHA256 lưu trong cookie `httpOnly` (`SameSite=Lax`), băm mật khẩu `bcryptjs` (cost 10), kiểm tra Same-Origin |
| **Lưu trữ tệp** | Hệ thống tệp cục bộ (`public/uploads/listings/`, `public/uploads/profiles/`, `public/images/catalog/`) |
| **Kiểm thử** | Vitest (`tests/*.test.ts` - Unit, API Integration & Concurrency tests) |

---

## 2. Các yêu cầu phi chức năng (Non-Functional Requirements)

| Nhóm yêu cầu | Mã | Mô tả yêu cầu cụ thể | Giải pháp kiến trúc đáp ứng |
|---|---|---|---|
| **Hiệu năng** | NFR-01 | Trang khám phá, danh mục và chi tiết phản hồi nhanh ở môi trường local (`< 500 ms`); tránh truy vấn N+1 khi đếm tin đăng, đánh giá và tin nhắn chưa đọc. | Đánh chỉ mục tổ hợp (`@@index`) trong `prisma/schema.prisma`; dùng `select` đúng cột cần thiết; đếm trực tiếp qua `_count` và gộp truy vấn thống kê bằng `groupBy` / `aggregate`. |
| **Bảo mật** | NFR-02 | Chống lộ `passwordHash`, chống XSS/CSRF, hiệu lực khóa tài khoản tức thì và chặn tệp ảnh giả mạo định dạng. | Cookie `httpOnly` + `SameSite=Lax`; kiểm tra `assertSameOrigin` trên mọi API ghi; `getCurrentUser()` đối chiếu lại `status === "ACTIVE"` trong DB; kiểm tra magic bytes (JPG/PNG/WebP) khi upload ảnh và đổi tên tệp bằng UUID. |
| **Truy vết hoạt động** | NFR-03 | Lưu vết đầy đủ mọi thao tác kiểm duyệt tin, xử lý báo cáo, quản lý danh mục/thương hiệu, khóa tài khoản và hủy giao dịch treo của Admin. | Bảng `admin_audit_logs` ghi nguyên tử trong cùng `prisma.$transaction` qua helper dùng chung `recordAdminAudit()`. |
| **Toàn vẹn & Đồng thời** | NFR-04 | Một tin đăng chỉ nằm trong tối đa 1 giao dịch `IN_TRANSACTION`; giao dịch trao đổi khóa đồng thời cả 2 thiết bị; giao dịch treo được tự xử lý sau 7 ngày / 72 giờ. | `prisma.$transaction` kết hợp cập nhật có điều kiện (`updateMany` kèm trạng thái cũ); ràng buộc `@unique` trên `participantKey`, `(transactionId, reviewerId)`, `(userId, listingId)`. |
| **Khả năng bảo trì** | NFR-05 | 8 thành viên phát triển song song 8 phân hệ dọc mà không xung đột mã nguồn và trạng thái nghiệp vụ. | Phân tách mã nguồn theo Feature-Sliced Vertical Modules (`src/features/<module>/`) + tập trung toàn bộ hằng số và State Machine tại `src/lib/`. |
| **Khả năng mở rộng** | NFR-06 | Dễ chuyển đổi từ SQLite sang PostgreSQL hoặc nâng cấp chat polling sang WebSocket/SSE khi mở rộng phạm vi triển khai. | Cô lập truy vấn sau Prisma Client Singleton và tách tầng Service (`src/features/**`) độc lập với Route Handlers. |

---

## 3. Kiến trúc tổng thể & Mô-đun hóa hệ thống

### 3.1. Mô hình kiến trúc 3 tầng (3-Tier Architecture)
1. **Tầng trình diễn (Presentation Tier):** Trình duyệt Web hiển thị giao diện Next.js App Router (Server Components nạp dữ liệu ban đầu kết hợp Client Components tương tác), quản lý chủ đề Sáng/Tối, danh sách so sánh cục bộ và polling thông báo / chat 1-1.
2. **Tầng ứng dụng (Application Tier):** Tiến trình Node.js chạy Next.js 16 gồm 3 lớp phân cấp phụ thuộc một chiều:
   - `Route Handlers & Pages (src/app/)`: tiếp nhận HTTP Request, kiểm tra Same-Origin, xác thực phiên và ủy thác xử lý.
   - `Feature Services & Rules (src/features/**)`: thực thi quy tắc nghiệp vụ, kiểm tra đầu vào và điều phối giao dịch nguyên tử.
   - `Shared Core Libraries (src/lib/)`: cung cấp kết nối DB Singleton, hằng số chuẩn, State Machine, Auto-Moderation, Audit Log và Notification helper.
3. **Tầng dữ liệu (Data Tier):** Cơ sở dữ liệu quan hệ SQLite (`prisma/dev.db`) truy cập duy nhất qua Prisma Client Singleton và kho tệp tĩnh cục bộ (`public/uploads/**`, `public/images/**`).

### 3.2. Phân chia 8 mô-đun nghiệp vụ (Modular Monolith)

| Mô-đun | Thành viên | Ca sử dụng phụ trách | Trách nhiệm chính |
|---|---|---|---|
| `auth` | TV1 | `UC-01` .. `UC-04` | Đăng ký, đăng nhập/đăng xuất JWT `httpOnly`, cập nhật hồ sơ, tải ảnh đại diện/ảnh bìa, đổi mật khẩu. |
| `catalog` & `lib` | TV2 | `UC-05` .. `UC-06` | Schema 15 bảng, hằng số chuẩn, State Machine (`Listing`, `PurchaseRequest`, `ExchangeOffer`, `Transaction`, `Report`, `User`), Auto-Moderation 2 lớp, Notification/AuditLog helpers và CRUD + xóa/gộp Danh mục & Thương hiệu. |
| `listing` | TV3 | `UC-07` .. `UC-09` | Đăng tin, tải ảnh thiết bị, tự nhập danh mục/thương hiệu/tình trạng, chỉnh sửa, ẩn/bỏ ẩn, xóa tin có điều kiện và quản lý tin đăng. |
| `discovery`, `cart`, `chat`, `review` | TV4 | `UC-10` .. `UC-14` | Khám phá, tìm kiếm, lọc nâng cao, so sánh cấu hình, tin đã lưu (`/saved`), trang cá nhân công khai (`/users/[id]`), chat 1-1 đính kèm sản phẩm và đánh giá sao. *(Giữ `features/shop` tương thích ngược ở mức API legacy.)* |
| `purchase` & `notification` | TV5 | `UC-15` .. `UC-17` | Gửi/xem/hủy yêu cầu mua trả giá và quản lý trung tâm thông báo toàn sàn. |
| `transaction` | TV6 | `UC-18` .. `UC-20` | Chấp nhận/từ chối yêu cầu mua, xác nhận giao dịch 2 chiều, hủy giao dịch, báo tranh chấp `DISPUTED`, nhắc đối tác và đối soát tự động 7 ngày / 72 giờ. |
| `exchange` | TV7 | `UC-21` .. `UC-22` | Gửi/hủy/từ chối/chấp nhận đề nghị trao đổi 2 thiết bị kèm tiền bù và khóa đồng thời 2 tin đăng. |
| `report` & `admin` | TV8 | `UC-23` .. `UC-26` | Báo cáo tin vi phạm (kích hoạt hậu kiểm Lớp 2), kiểm duyệt tin đăng, khóa/mở khóa tài khoản, phân xử giao dịch treo/`DISPUTED`, thống kê và nhật ký kiểm duyệt. |

---

## 4. Sơ đồ Thành phần (Component Diagram)

### Hình 4.1 — Sơ đồ Thành phần toàn hệ thống Elade (`cmp`)

```mermaid
flowchart TB
    subgraph UI["<<giao diện>> Presentation Tier - Next.js Pages và Client Components"]
        UI_PUB["<<component>> Khám phá, Chi tiết tin và So sánh"]
        UI_MEM["<<component>> Hồ sơ, Đăng tin, Tin đã lưu, Chat 1-1, Giao dịch, Trao đổi"]
        UI_ADM["<<component>> Bảng điều khiển Quản trị"]
    end

    subgraph API["<<API>> Next.js Route Handlers"]
        API_AUTH["<<component>> Auth và Profile API"]
        API_CAT["<<component>> Catalog API - Categories và Brands"]
        API_LIST["<<component>> Listing và Upload API"]
        API_SOC["<<component>> Saved, Chat và Review API"]
        API_DEAL["<<component>> Purchase, Exchange và Transaction API"]
        API_ADM["<<component>> Report, Notification và Admin API"]
    end

    subgraph SVC["<<dịch vụ>> Business Logic Layer - Feature Services và Shared Core"]
        SVC_MODS["<<component>> 8 Feature Services - auth, catalog, listing, discovery, chat, review, purchase, transaction, exchange, admin"]
        SVC_CORE["<<component>> Shared Core - auth, listing-state, auto-moderation, notifications, audit-log, constants, api-response"]
    end

    subgraph DATA["<<dữ liệu>> Persistence và Local Storage"]
        PRISMA["<<component>> Prisma Client Singleton - src/lib/prisma.ts"]
        SQLITE[("SQLite DB - prisma/dev.db")]
        FS[("Kho tệp cục bộ - public/uploads")]
    end

    UI_PUB --> API_CAT
    UI_PUB --> API_LIST
    UI_MEM --> API_AUTH
    UI_MEM --> API_LIST
    UI_MEM --> API_SOC
    UI_MEM --> API_DEAL
    UI_ADM --> API_CAT
    UI_ADM --> API_ADM

    API_AUTH --> SVC_MODS
    API_CAT --> SVC_MODS
    API_LIST --> SVC_MODS
    API_SOC --> SVC_MODS
    API_DEAL --> SVC_MODS
    API_ADM --> SVC_MODS

    SVC_MODS --> SVC_CORE
    SVC_MODS --> PRISMA
    SVC_CORE --> PRISMA
    PRISMA --> SQLITE
    API_AUTH --> FS
    API_LIST --> FS
```

**Mô tả các thành phần và nguyên tắc phụ thuộc:**
- **Tầng trình diễn (`UI`):** Giao tiếp với Backend thuần túy qua REST API JSON (`{ data }` / `{ error }`) và `multipart/form-data` khi tải ảnh; không truy cập trực tiếp Prisma Client.
- **Tầng API (`Route Handlers`):** Cung cấp điểm vào HTTP chuẩn hóa, thực hiện `assertSameOrigin`, xác thực JWT cookie qua `src/lib/auth.ts`, kiểm tra đầu vào rồi ủy thác xuống `Feature Services`.
- **Tầng Nghiệp vụ (`Feature Services` & `Shared Core`):** Phụ thuộc một chiều từ trên xuống dưới; `Shared Core` không bao giờ phụ thuộc ngược lên `src/features/**` hay `src/app/**`, loại bỏ hoàn toàn phụ thuộc vòng tròn.
- **Tầng Dữ liệu (`Data Tier`):** Mọi truy vấn đi qua duy nhất 1 thực thể `prisma` trong `src/lib/prisma.ts`, tránh cạn kết nối hoặc xung đột khóa tệp SQLite khi Next.js HMR.

---

## 5. Sơ đồ Triển khai (Deployment Diagram)

### Hình 5.1 — Sơ đồ Triển khai cục bộ hệ thống Elade (`dep`)

```mermaid
flowchart LR
    subgraph CLIENT["<<device>> Máy khách cục bộ"]
        BROWSER["<<executionEnvironment>> Trình duyệt Web - Next.js Client Bundle"]
    end

    subgraph HOST["<<device>> Máy chủ cục bộ - localhost:3000"]
        subgraph NODE["<<executionEnvironment>> Node.js Runtime"]
            APP["<<artifact>> Elade Next.js 16 App Router Server"]
            ORM["<<artifact>> Prisma Client 6 Engine"]
        end
        subgraph STORAGE["<<device>> Hệ thống tệp cục bộ"]
            DB[("<<artifact>> prisma/dev.db - SQLite 15 bảng")]
            UPLOADS[("<<artifact>> public/uploads - Ảnh tin và hồ sơ")]
        end
    end

    BROWSER -- "HTTP localhost:3000 - REST JSON và Cookie JWT httpOnly" --> APP
    APP -- "Prisma Client API" --> ORM
    ORM -- "SQLite File I/O" --> DB
    APP -- "Node fs/promises File I/O" --> UPLOADS
```

**Mô tả các nút triển khai và vận hành cục bộ:**
- **Trình duyệt Web (`Web Browser`):** Nạp HTML/JS từ Next.js Server, lưu chủ đề Light/Dark và danh sách mã tin so sánh (`/compare`) trong `localStorage`, gửi cookie `httpOnly` tự động trên mỗi request cùng nguồn gốc.
- **Máy chủ Node.js (`Node.js Runtime`):** Chạy qua `npm run dev` (phát triển) hoặc `npm run build && npm run start` (kiểm tra sản xuất) tại cổng `3000`, đọc cấu hình `DATABASE_URL` và `JWT_SECRET` từ `.env`.
- **Lưu trữ cục bộ (`Local File System`):** Chứa tệp `prisma/dev.db` và các ảnh tải lên dưới `public/uploads/listings/` và `public/uploads/profiles/`. Không sử dụng Docker, Cloud hay máy chủ CSDL rời theo đúng phạm vi local của dự án.

---

## 6. Cấu trúc thư mục mã nguồn

```text
IT3180_Nhom_5/
├── docs/                           # Tài liệu 3 giai đoạn + tài liệu dự án
│   ├── 01-phantich/                # Phân tích hệ thống & 26 thư mục Use Case
│   ├── 02-thietke/                 # Kiến trúc, CSDL, Lớp & Nghiệp vụ, Hợp đồng API, Giao diện
│   └── 03-kiemthu/                 # Kế hoạch kiểm thử tổng thể & 26 bộ Test Case
├── prisma/
│   ├── schema.prisma               # Lược đồ CSDL 15 bảng (SQLite)
│   ├── seed.ts                     # Nạp dữ liệu mẫu idempotent
│   ├── seed-catalog.ts             # Dữ liệu sản phẩm & người dùng mở rộng
│   └── dev.db                      # Tệp CSDL SQLite cục bộ
├── public/
│   ├── images/                     # Bộ nhận diện SVG ELADE & ảnh minh họa sản phẩm
│   └── uploads/                    # Ảnh người dùng tải lên (listings/, profiles/)
├── src/
│   ├── app/
│   │   ├── (auth)/                 # /login, /register
│   │   ├── admin/                  # /admin
│   │   ├── api/                    # 54 Route Handlers cho toàn bộ 8 phân hệ
│   │   ├── buyer/requests/         # /buyer/requests
│   │   ├── chat/                   # /chat
│   │   ├── compare/                # /compare
│   │   ├── exchanges/              # /exchanges
│   │   ├── listings/               # /listings, /listings/[id], /listings/create
│   │   ├── profile/                # /profile
│   │   ├── saved/                  # /saved (Tin đã lưu)
│   │   ├── seller/listings/        # /seller/listings
│   │   ├── transactions/           # /transactions
│   │   └── users/[id]/             # /users/[id]
│   ├── components/                 # layout/ và ui/ (Navbar, Icons, Button, Modal...)
│   ├── features/                   # 13 thư mục feature thuộc 8 phân hệ dọc
│   └── lib/                        # prisma, auth, constants, api-response, listing-state, auto-moderation, notifications, audit-log
└── tests/                          # Bộ kiểm thử tự động Vitest (16 file test)
```
