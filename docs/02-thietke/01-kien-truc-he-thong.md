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

Bảng dưới đây đồng bộ mã định danh NFR với tài liệu phân tích [00-phan-tich-chung.md](../01-phantich/00-phan-tich-chung.md) và ánh xạ trực tiếp sang giải pháp kiến trúc thực thi:

| Mã | Yêu cầu | Mục tiêu và đo lường | Giải pháp kiến trúc đáp ứng |
|---|---|---|---|
| **NFR-SC-01** | Bảo vệ mật khẩu, phiên đăng nhập và lập tức vô hiệu hóa quyền truy cập khi tài khoản bị khóa. | Mật khẩu 8–72 byte băm `bcryptjs` (cost 10); `JWT HS256` trong cookie `httpOnly/SameSite` (7 ngày); trạng thái `LOCKED` chặn phiên tức thì. | `src/lib/auth.ts` ký JWT HMAC-SHA256 trong cookie `httpOnly` + `SameSite=Lax`; `getCurrentUser()` đối chiếu trực tiếp `status === "ACTIVE"` trong DB ở mọi request; `select` tường minh không trả `passwordHash`. |
| **NFR-SC-02** | Ngăn chặn các lỗ hổng web phổ biến và kiểm soát an toàn tệp hình ảnh tải lên. | Kiểm tra Origin chống CSRF, không chèn HTML thô (chống XSS); chỉ nhận ảnh JPG/PNG/WebP ≤ 5 MB, tối đa 5 ảnh/tin. | Kiểm tra `assertSameOrigin` trên mọi API ghi; cấm `dangerouslySetInnerHTML`; kiểm tra MIME kết hợp magic bytes (JPG/PNG/WebP) và đổi tên tệp bằng UUID khi lưu `public/uploads/`. |
| **NFR-IN-01** | Đảm bảo toàn vẹn dữ liệu khi nhiều người thao tác đồng thời và chống lách kiểm duyệt. | **0 giao dịch trùng** nhờ khóa nguyên tử (`$transaction`/CAS); sửa tin đang mở/ẩn bắt buộc về `PENDING`; tối đa 1 đánh giá/bên/giao dịch. | `prisma.$transaction` kết hợp cập nhật có điều kiện (`updateMany` kèm trạng thái/CAS); khóa đồng thời 2 tin khi trao đổi; tự đối soát giao dịch treo 7 ngày / 72 giờ; ràng buộc `@unique` trên `participantKey`, `(transactionId, reviewerId)`, `(userId, listingId)`. |
| **NFR-AU-01** | Ghi nhận đầy đủ nhật ký các thao tác quản trị để phục vụ đối chiếu và kiểm toán. | **100%** thao tác duyệt/gỡ tin, khóa tài khoản, xử lý tranh chấp, sửa danh mục lưu vào `AdminAuditLog` (người thực hiện, thời điểm, lý do). | Bảng `admin_audit_logs` ghi nguyên tử trong cùng `prisma.$transaction` thông qua helper dùng chung `recordAdminAudit()` (`src/lib/audit-log.ts`). |
| **NFR-PF-01** | Kiểm soát khối lượng truy vấn và dữ liệu trả về để đảm bảo phản hồi ổn định. | Phân trang API mặc định 20, tối đa **100 bản ghi/trang**; `select` tường minh cột cần thiết; so sánh tối đa 3 thiết bị cùng lúc. | Đánh chỉ mục tổ hợp (`@@index`) trong `prisma/schema.prisma`; chuẩn hóa `getPagination()` giới hạn `limit <= 100`; tránh N+1 bằng `_count`, `groupBy` / `aggregate` và Server Components cho trang công khai. |
| **NFR-US-01** | Giao diện trực quan, tương thích đa màn hình và bảo toàn thao tác khi gặp sự cố mạng. | Hỗ trợ chế độ Sáng/Tối (Light/Dark Mode), responsive desktop/mobile; giữ nguyên dữ liệu biểu mẫu đang nhập khi lỗi mạng hoặc nhập liệu. | Design System Tailwind CSS v4 (Warm Brown Light / Warm Espresso Dark + bộ SVG tự vẽ tại `src/components/ui/Icons.tsx`); giữ state form ở Client Components và hiển thị lỗi chuẩn hóa từ `{ error }`. |
| **NFR-MT-01** | Kiến trúc tách bạch, dễ cài đặt cục bộ và sẵn sàng nâng cấp hạ tầng về sau. | Modular Monolith 4 tầng (8 phân hệ), `TypeScript strict` (0 lỗi), 100% test Vitest đạt; cài đặt cục bộ ≤ 4 lệnh; sẵn sàng nâng cấp PostgreSQL/WebSocket. | Phân tách mã nguồn theo Feature-Sliced Vertical Modules (`src/features/<module>/`), tập trung hằng số và State Machine tại `src/lib/`, cô lập truy vấn sau Prisma Client Singleton (`src/lib/prisma.ts`). |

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

## 4. Sơ đồ Thành phần & Sơ đồ Gói (Component & Package Diagram)

### Hình 4.1 — Sơ đồ Thành phần toàn hệ thống Elade (`cmp`)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'fontFamily': 'Times New Roman', 'primaryColor': '#ffffff', 'primaryBorderColor': '#000000', 'primaryTextColor': '#000000', 'lineColor': '#000000', 'clusterBkg': '#fafafa', 'clusterBorder': '#999999'}}}%%
flowchart LR
    subgraph T1["1. Tầng trình diễn"]
        UI_DISC["«giao diện» Khám phá và So sánh (Tìm kiếm, lọc, xem tin)"]
        UI_MEM["«giao diện» Thành viên và Giao dịch (Đăng tin, mua/đổi, chat)"]
        UI_ADM["«giao diện» Quản trị hệ thống (Duyệt tin, báo cáo, tranh chấp)"]
    end

    IF_API(("REST API"))

    subgraph T2["2. Tầng xử lý nghiệp vụ"]
        SVC_AUTH["«dịch vụ» Tài khoản và Danh mục (Xác thực, hồ sơ, danh mục)"]
        SVC_DEAL["«dịch vụ» Giao dịch và Tương tác (Mua/đổi, trò chuyện, đánh giá)"]
        SVC_ADM["«dịch vụ» Kiểm duyệt và Quản trị (Báo cáo, tranh chấp, nhật ký)"]
        SVC_LIST["«dịch vụ» Tin đăng và Tìm kiếm (Đăng tin, tiền kiểm, so sánh)"]
    end

    IF_DAL(("Truy cập dữ liệu"))
    IF_FILE(("Lưu ảnh"))

    subgraph T3["3. Tầng truy cập dữ liệu"]
        DAL_ORM["«truy cập dữ liệu» Bộ truy cập CSDL (Ánh xạ đối tượng - ORM)"]
        DAL_FILE["«truy cập dữ liệu» Quản lý tệp tin (Kiểm tra và xử lý ảnh)"]
    end

    IF_SQL(("SQL"))
    IF_FS(("Đọc / Ghi tệp"))

    subgraph T4["4. Tầng lưu trữ dữ liệu"]
        DB[("«dữ liệu» Cơ sở dữ liệu (SQLite cục bộ - 15 bảng)")]
        FS[("«dữ liệu» Kho lưu trữ ảnh (Thư mục tệp cục bộ)")]
    end

    UI_DISC --- IF_API
    UI_MEM --- IF_API
    UI_ADM --- IF_API

    IF_API --- SVC_AUTH
    IF_API --- SVC_DEAL
    IF_API --- SVC_ADM
    IF_API --- SVC_LIST

    SVC_AUTH --- IF_DAL
    SVC_DEAL --- IF_DAL
    SVC_ADM --- IF_DAL
    SVC_LIST --- IF_DAL
    SVC_LIST --- IF_FILE

    IF_DAL --- DAL_ORM
    IF_FILE --- DAL_FILE

    DAL_ORM --- IF_SQL
    IF_SQL --- DB
    DAL_FILE --- IF_FS
    IF_FS --- FS

    classDef comp fill:#ffffff,stroke:#000000,stroke-width:1px,color:#000000;
    classDef iface fill:#ffffff,stroke:#000000,stroke-width:1.2px,color:#000000;
    class UI_DISC,UI_MEM,UI_ADM,SVC_AUTH,SVC_DEAL,SVC_ADM,SVC_LIST,DAL_ORM,DAL_FILE,DB,FS comp;
    class IF_API,IF_DAL,IF_FILE,IF_SQL,IF_FS iface;
```

**Lý do lựa chọn kiến trúc và nguyên tắc phụ thuộc giữa 4 tầng:**
- **Kiến trúc nguyên khối mô-đun (Modular Monolith) 4 tầng:** Phân tách rõ 4 cấu phần (*Trình diễn - Xử lý nghiệp vụ - Truy cập dữ liệu - Lưu trữ dữ liệu*), giúp 8 thành viên phát triển song song, dễ bảo trì mà tránh độ phức tạp vận hành của hệ phân tán.
- **Liên kết lỏng qua giao diện chuẩn (`REST API`, `Truy cập dữ liệu`, `SQL`):** Tầng trình diễn chỉ giao tiếp qua `REST API` chuẩn hóa, không truy cập trực tiếp CSDL; tầng nghiệp vụ đi qua bộ truy cập dữ liệu tập trung nên có thể nâng cấp/thay thế hạ tầng lưu trữ (ví dụ từ SQLite sang PostgreSQL) mà không ảnh hưởng các tầng phía trên.
- **Triển khai cục bộ (Local-first):** Cơ sở dữ liệu SQLite (`15 bảng`) và kho ảnh cục bộ chạy gọn trong cùng máy chủ nội bộ, dễ cài đặt và đảm bảo tính toàn vẹn giao dịch mà không phụ thuộc dịch vụ đám mây.

### Hình 4.2 — Sơ đồ Gói toàn hệ thống Elade (`pkg`)

```mermaid
%%{init: {'theme': 'neutral', 'themeVariables': {'fontFamily': 'Times New Roman'}}}%%
flowchart TB
    UI_API["«gói» Giao diện & Cổng API - Trang Web và tiếp nhận yêu cầu"]
    SHARED_UI["«gói» Giao diện dùng chung - Bố cục, nút bấm, biểu tượng"]

    subgraph FEATURES["«gói» Các phân hệ nghiệp vụ"]
        direction TB
        subgraph ROW1[" "]
            direction LR
            F1["Tài khoản & Hồ sơ"]
            F2["Danh mục & Thương hiệu"]
            F3["Quản lý tin đăng"]
            F4["Khám phá, Chat & Đánh giá"]
        end
        subgraph ROW2[" "]
            direction LR
            F5["Yêu cầu mua & Thông báo"]
            F6["Quản lý giao dịch"]
            F7["Đề nghị trao đổi"]
            F8["Báo cáo & Kiểm duyệt"]
        end
    end

    CORE["«gói» Lõi nghiệp vụ dùng chung - Xác thực, trạng thái, kiểm duyệt, thông báo"]
    DATA["«gói» Quản lý & Lưu trữ dữ liệu - Mô hình và cơ sở dữ liệu"]

    UI_API -.->|"«import»"| SHARED_UI
    UI_API -.->|"«access»"| FEATURES
    FEATURES -.->|"«access»"| CORE
    CORE -.->|"«access»"| DATA

    style ROW1 fill:transparent,stroke:none
    style ROW2 fill:transparent,stroke:none
```

**Nguyên tắc phân gói và phụ thuộc 1 chiều:**
- **Phụ thuộc một chiều từ trên xuống dưới:** Gói `Giao diện & Cổng API` nhập các thành phần từ `Giao diện dùng chung` (`«import»`) và truy cập `Các phân hệ nghiệp vụ` (`«access»`); các phân hệ nghiệp vụ chỉ gọi xuống `Lõi nghiệp vụ dùng chung`, và lõi dùng chung mới truy cập `Quản lý & Lưu trữ dữ liệu`.
- **Cấm phụ thuộc ngược và phụ thuộc vòng tròn:** Tầng dưới không bao giờ gọi ngược lên tầng trên; 8 phân hệ nghiệp vụ được tổ chức độc lập theo chiều dọc để dễ bảo trì và phân công song song.

---

## 5. Sơ đồ Triển khai (Deployment Diagram)

### Hình 5.1 — Sơ đồ Triển khai hệ thống Elade trên Render (`dep`)

```mermaid
%%{init: {'theme': 'neutral', 'themeVariables': {'fontFamily': 'Times New Roman'}}}%%
flowchart LR
    subgraph CLIENT["«Thiết bị» Máy khách - PC / Điện thoại"]
        subgraph BROWSER["«Môi trường thực thi» Trình duyệt Web"]
            UI["«thành phẩm» Giao diện Web Elade"]
        end
    end

    subgraph RENDER["«Nền tảng đám mây» Máy chủ ứng dụng Render - Web Service"]
        subgraph NODE["«Môi trường thực thi» Node.js - Linux"]
            APP["«thành phẩm» Ứng dụng Web Elade - Next.js"]
            ORM["«thành phẩm» Trình kết nối CSDL - Prisma ORM"]
        end
        subgraph STORAGE["«Môi trường lưu trữ» Ổ đĩa lưu trữ Render"]
            UPLOADS["«thành phẩm» Thư mục ảnh tải lên - Ảnh tin & hồ sơ"]
            DB["«thành phẩm» Cơ sở dữ liệu SQLite - Tệp dữ liệu hệ thống"]
        end
    end

    UI ---|"HTTPS"| APP
    APP -.-> ORM
    APP ---|"Đọc / Ghi tệp"| UPLOADS
    ORM ---|"Truy vấn SQL"| DB
```

**Mô tả các nút triển khai trên nền tảng đám mây Render:**
- **Máy khách (`PC / Điện thoại`):** Người dùng truy cập trực tiếp qua trình duyệt Web với giao thức `HTTPS` được Render cấp chứng chỉ bảo mật tự động; trình duyệt quản lý giao diện hiển thị, chế độ Sáng/Tối và gửi cookie phiên đăng nhập `httpOnly` trên mỗi yêu cầu.
- **Máy chủ ứng dụng Render (`Web Service` - `Node.js`):** Chạy trọn gói ứng dụng Web Elade (Next.js) và trình kết nối CSDL (Prisma ORM) trong cùng môi trường thực thi Linux; hỗ trợ chạy tương đương trên máy cục bộ (`localhost:3000`) trong quá trình phát triển và kiểm thử.
- **Ổ đĩa lưu trữ (`Render Storage`):** Lưu trữ tệp cơ sở dữ liệu SQLite và thư mục ảnh tin đăng/hồ sơ tải lên; thiết kế cô lập qua Prisma ORM giúp sẵn sàng tách riêng sang máy chủ CSDL PostgreSQL khi mở rộng quy mô.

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
