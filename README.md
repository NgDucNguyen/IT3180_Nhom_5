# ELADE (ElectroSwap C2C) — Electronics Trading & Exchange Marketplace

> **IT3180 — Nhóm 5** · Sàn thương mại điện tử C2C mua bán & trao đổi thiết bị điện tử
> Next.js 16 (App Router) · React 19 · TypeScript (`strict: true`) · Tailwind CSS v4 · Prisma 6 · **SQLite 3**

---

## 📦 HỒ SƠ BÀN GIAO ĐỒ ÁN (KÊNH GIAO NỘP)

| Tài liệu / Kênh | Đường dẫn / Liên kết | Ghi chú |
|---|---|---|
| **Kho mã nguồn GitHub** | `main` + Pull Requests + Baseline Tag `v1.0.0` | Mã nguồn `src/`, `prisma/`, `tests/`, `docs/`, `specs/` |
| **Thư mục Google Drive chung** | `IT3180_Nhom05_ElectroSwap_Final` *(Bổ sung link Drive công khai khi nộp bài)* | Chứa Checklist Excel, Slide báo cáo, Video demo |
| **Slide thuyết trình** | `SE_05_Slide_BaoCao.pptx` / `.pdf` *(Kênh Google Drive)* | Khung đề cương tại `docs/presentation-outline.md` |
| **Video Demo hệ thống** | `SE_05_Video_Demo.mp4` *(Kênh Google Drive / YouTube Unlisted)* | Kịch bản demo chi tiết tại `docs/demo-script.md` |
| **Hướng dẫn triển khai chi tiết** | [`docs/deployment-guide.md`](./docs/deployment-guide.md) | Cấu hình `.env`, Production Build, 53 APIs & Smoke Test |

---

## ⚡ CHẠY DỰ ÁN TRONG 4 BƯỚC (DEVELOPMENT)

```bash
# 1. Cài dependencies
npm install

# 2. Tạo file biến môi trường từ mẫu (bắt buộc JWT_SECRET >= 32 ký tự)
cp .env.example .env

# 3. Tạo database SQLite từ schema (12 bảng) và nạp dữ liệu mẫu
npx prisma db push
npx prisma db seed

# 4. Chạy dev server
npm run dev
```

Mở **http://localhost:3000**

### Chạy bản Production (Local)

```bash
npm run check   # TypeScript + toàn bộ bộ test Vitest
npm run build   # Build production Next.js 16
npm run start   # Khởi chạy server production tại http://localhost:3000
```

> Nếu `npx prisma db seed` báo lỗi thiếu `tsx`, chạy lại `npm install`.
> Nếu cần khôi phục DB sạch: `npm run db:reset` (xóa DB → tạo lại → seed).

---

## 👤 TÀI KHOẢN DEMO (`prisma/seed.ts`)

| Email | Mật khẩu | Vai trò (`role`) | Ghi chú / Cửa hàng |
|---|---|---|---|
| `admin@nhom5.vn` | `123456` | `ADMIN` | Quản trị viên toàn sàn |
| `mua@nhom5.vn` | `123456` | `USER` | Phạm Minh Mua (Người mua mặc định) |
| `an@nhom5.vn` | `123456` | `SELLER` | Nguyễn Văn An — **An Tech Store** (Đã xác minh) |
| `binh@nhom5.vn` | `123456` | `SELLER` | Trần Thị Bình — **Bình Mobile & Gear** (Đã xác minh) |
| `chi@nhom5.vn` | `123456` | `SELLER` | Lê Minh Chi — **Chi Gaming & Audio Hub** (Chưa xác minh) |

> Dữ liệu seed mặc định gồm: **5 người dùng**, **3 cửa hàng (Shop)**, **5 danh mục**, **6 thương hiệu**, **11 tin đăng** (`9 ACTIVE`, `1 PENDING`, `1 SOLD`), **1 yêu cầu mua**, **1 báo cáo mẫu**, **2 thông báo** và **2 nhật ký kiểm duyệt mẫu**. Mật khẩu băm `bcryptjs` (cost 10).

---

## 🔗 DANH MỤC ĐẦY ĐỦ 53 API ENDPOINTS

Response chuẩn thống nhất trên toàn hệ thống (`src/lib/api-response.ts`):

```jsonc
{ "data": { /* ... */ } }                                   // Thành công (200 / 201)
{ "error": { "code": "VALIDATION_ERROR", "message": "…" } } // Thất bại (400/401/403/404/409/500)
```

*(43 file `route.ts` cung cấp **53 endpoints**; 3 route action của Exchange hỗ trợ đồng thời `PATCH` và alias `POST`.)*

| # | Phân hệ | Method | Endpoint | Quyền / Guard | Mô tả | Owner |
|---|---|---|---|---|---|---|
| 1 | Auth | `POST` | `/api/auth/register` | Public + Origin | Đăng ký tài khoản `USER` mới | TV1 |
| 2 | Auth | `POST` | `/api/auth/login` | Public + Origin | Đăng nhập, cấp JWT `httpOnly` cookie | TV1 |
| 3 | Auth | `POST` | `/api/auth/logout` | Public + Origin | Đăng xuất, xóa cookie phiên | TV1 |
| 4 | Auth | `GET` | `/api/auth/me` | `requireUser` | Lấy thông tin người dùng hiện tại + Shop | TV1 |
| 5 | Auth | `PATCH` | `/api/auth/me` | `requireUser` + Origin | Cập nhật hồ sơ (`fullName`, `phone`, `avatarUrl`) | TV1 |
| 6 | Auth | `PATCH` | `/api/auth/password` | `requireUser` + Origin | Đổi mật khẩu, xóa cookie phiên bắt đăng nhập lại | TV1 |
| 7 | Catalog | `GET` | `/api/categories` | Public | Danh sách danh mục kèm `listingCount` | TV2 |
| 8 | Catalog | `POST` | `/api/categories` | `requireAdmin` + Origin | Tạo danh mục mới (ghi `AdminAuditLog`) | TV2 |
| 9 | Catalog | `PATCH` | `/api/categories/[id]` | `requireAdmin` | Cập nhật danh mục (ghi `AdminAuditLog`) | TV2 |
| 10 | Catalog | `GET` | `/api/brands` | Public | Danh sách thương hiệu kèm `listingCount` | TV2 |
| 11 | Catalog | `POST` | `/api/brands` | `requireAdmin` + Origin | Tạo thương hiệu mới (ghi `AdminAuditLog`) | TV2 |
| 12 | Catalog | `PATCH` | `/api/brands/[id]` | `requireAdmin` | Cập nhật thương hiệu (ghi `AdminAuditLog`) | TV2 |
| 13 | Listing | `GET` | `/api/listings` | `requireUser` | Lấy danh sách tin đăng của tôi (`?mine=true`) | TV3 |
| 14 | Listing | `POST` | `/api/listings` | `requireSeller` + Origin | Đăng tin thiết bị mới (`PENDING`) | TV3 |
| 15 | Listing | `POST` | `/api/listings/upload` | `requireSeller` + Origin | Upload tối đa 5 ảnh JPG/PNG/WebP (≤ 5MB/ảnh) vào `public/uploads/listings/` | TV3 |
| 16 | Listing | `PATCH` | `/api/listings/[id]` | `requireUser` (Chủ tin) | Sửa tin (tin `ACTIVE`/`HIDDEN`/`REJECTED` về `PENDING`) | TV3 |
| 17 | Listing | `PATCH` | `/api/listings/[id]/hide` | `requireUser` (Chủ tin) | Ẩn / bỏ ẩn tin đăng (`ACTIVE ↔ HIDDEN`) | TV3 |
| 18 | Shop | `POST` | `/api/shop/upgrade` | `requireUser` + Origin | Nâng cấp tài khoản `USER → SELLER` và tạo Shop | TV4 |
| 19 | Shop | `GET` | `/api/shop/me` | `requireUser` | Lấy hồ sơ Shop của người dùng hiện tại | TV4 |
| 20 | Shop | `PATCH` | `/api/shop/me` | `requireSeller` + Origin | Cập nhật thông tin cửa hàng & theme banner | TV4 |
| 21 | Shop | `GET` | `/api/shops` | Public | Danh sách cửa hàng công khai | TV4 |
| 22 | Shop | `GET` | `/api/shops/[slug]` | Public | Chi tiết gian hàng công khai & tin đang bán | TV4 |
| 23 | Cart | `GET` | `/api/cart` | `requireUser` | Lấy danh sách tin đã lưu trong giỏ hàng | TV4 |
| 24 | Cart | `POST` | `/api/cart` | `requireUser` + Origin | Thêm tin `ACTIVE` vào giỏ hàng | TV4 |
| 25 | Cart | `DELETE` | `/api/cart` | `requireUser` + Origin | Xóa toàn bộ giỏ hàng | TV4 |
| 26 | Cart | `DELETE` | `/api/cart/[listingId]` | `requireUser` | Xóa 1 tin đăng khỏi giỏ hàng | TV4 |
| 27 | Purchase | `GET` | `/api/purchase-requests` | `requireUser` | Danh sách yêu cầu mua (đã gửi / đã nhận) | TV5 |
| 28 | Purchase | `POST` | `/api/purchase-requests` | `requireUser` + Origin | Gửi yêu cầu mua cho tin `ACTIVE` (kèm thông báo) | TV5 |
| 29 | Purchase | `PATCH` | `/api/purchase-requests/[id]/cancel` | `requireUser` (Buyer) | Hủy yêu cầu mua đang `PENDING` (kèm thông báo) | TV5 |
| 30 | Notification | `GET` | `/api/notifications` | `requireUser` | Danh sách thông báo cá nhân + `unreadCount` | TV5 |
| 31 | Notification | `PATCH` | `/api/notifications/[id]/read` | `requireUser` + Origin | Đánh dấu đã đọc 1 thông báo của chính mình | TV5 |
| 32 | Notification | `PATCH` | `/api/notifications/read-all` | `requireUser` + Origin | Đánh dấu tất cả thông báo cá nhân đã đọc | TV5 |
| 33 | Purchase/Txn | `POST` | `/api/purchase-requests/[id]/accept` | `requireUser` (Seller) | Chấp nhận yêu cầu mua → tạo `Transaction` (kèm thông báo) | TV6 |
| 34 | Purchase/Txn | `POST` | `/api/purchase-requests/[id]/reject` | `requireUser` (Seller) | Từ chối yêu cầu mua đang `PENDING` (kèm thông báo) | TV6 |
| 35 | Exchange | `GET` | `/api/exchange-offers` | `requireUser` | Danh sách đề nghị trao đổi (`sent` / `received`) | TV7 |
| 36 | Exchange | `POST` | `/api/exchange-offers` | `requireUser` + Origin | Tạo đề nghị trao đổi 2 thiết bị + tiền bù (kèm thông báo) | TV7 |
| 37 | Exchange | `PATCH` *(POST)* | `/api/exchange-offers/[id]/accept` | `requireUser` (Receiver) | Chấp nhận trao đổi → khóa 2 máy & tạo `Transaction` (kèm auto-reject & thông báo) | TV7 |
| 38 | Exchange | `PATCH` *(POST)* | `/api/exchange-offers/[id]/reject` | `requireUser` (Receiver) | Từ chối đề nghị trao đổi (kèm thông báo) | TV7 |
| 39 | Exchange | `PATCH` *(POST)* | `/api/exchange-offers/[id]/cancel` | `requireUser` (Proposer) | Hủy đề nghị trao đổi đang `PENDING` (kèm thông báo) | TV7 |
| 40 | Transaction | `GET` | `/api/transactions` | `requireUser` | Lịch sử & đơn giao dịch (lọc `role`, `type`, `status`) | TV6 |
| 41 | Transaction | `PATCH` | `/api/transactions/[id]/confirm` | `requireUser` (2 bên) | Xác nhận hoàn tất (đủ 2 bên → `COMPLETED`, kèm thông báo) | TV6 |
| 42 | Transaction | `PATCH` | `/api/transactions/[id]/cancel` | `requireUser` (2 bên) | Hủy giao dịch đang `IN_PROGRESS`, mở lại tin `ACTIVE` (kèm thông báo) | TV6 |
| 43 | Report | `GET` | `/api/reports` | `requireAdmin` | Danh sách báo cáo vi phạm cho Admin | TV8 |
| 44 | Report | `POST` | `/api/reports` | `requireUser` + Origin | Gửi báo cáo vi phạm đối với tin đăng | TV8 |
| 45 | Report | `PATCH` | `/api/reports/[id]` | `requireAdmin` | Xử lý báo cáo (`RESOLVED` / `DISMISSED`, ghi `AdminAuditLog`) | TV8 |
| 46 | Admin | `GET` | `/api/admin/listings` | `requireAdmin` | Danh sách tin đăng kiểm duyệt (`PENDING` / tất cả) | TV8 |
| 47 | Admin | `PATCH` | `/api/admin/listings/[id]/approve` | `requireAdmin` | Duyệt tin (`PENDING → ACTIVE`, ghi audit & thông báo) | TV8 |
| 48 | Admin | `PATCH` | `/api/admin/listings/[id]/reject` | `requireAdmin` | Từ chối / gỡ tin vi phạm (`→ REJECTED`, ghi audit & thông báo) | TV8 |
| 49 | Admin | `GET` | `/api/admin/users` | `requireAdmin` | Danh sách người dùng trên sàn | TV8 |
| 50 | Admin | `PATCH` | `/api/admin/users/[id]/status` | `requireAdmin` | Khóa / mở khóa tài khoản (`ACTIVE ↔ LOCKED`, ghi audit & thông báo) | TV8 |
| 51 | Admin | `PATCH` | `/api/admin/shops/[id]/verify` | `requireAdmin` | Gắn / gỡ huy hiệu Shop Uy Tín (`isVerified`, ghi audit & thông báo) | TV8 |
| 52 | Admin | `GET` | `/api/admin/stats` | `requireAdmin` | Thống kê tổng quan 5 nhóm số liệu cho Admin Dashboard | TV8 |
| 53 | Admin | `GET` | `/api/admin/audit-logs` | `requireAdmin` | Tra cứu nhật ký kiểm duyệt phân trang & lọc theo `action`/`targetType` | TV8 |

---

## 🗂 CẤU TRÚC THƯ MỤC

```text
├─ prisma/
│  ├─ schema.prisma              # 12 model — CHỈ TV2 được sửa
│  ├─ seed.ts                    # Dữ liệu mẫu 5 user, 3 shop, 5 danh mục, 6 hãng, 11 tin, 2 thông báo, 2 audit log
│  └─ dev.db                     # SQLite 3 (tự sinh, KHÔNG commit)
├─ public/
│  ├─ images/                    # 12 ảnh tĩnh & placeholder mặc định
│  └─ uploads/listings/          # Ảnh người bán upload trực tiếp (git ignore ảnh, giữ .gitkeep)
├─ src/
│  ├─ app/                       # 22 route pages + 53 API endpoints
│  │  ├─ layout.tsx, globals.css, page.tsx
│  │  ├─ (auth)/, profile/       # TV1
│  │  ├─ listings/, compare/     # TV4 (listings/create thuộc TV3)
│  │  ├─ shops/, cart/, seller/shop/, seller/upgrade/ # TV4
│  │  ├─ seller/listings/, my-listings/               # TV3
│  │  ├─ buyer/requests/, my-requests/                # TV5
│  │  ├─ transactions/, my-transactions/              # TV6
│  │  ├─ exchanges/, exchange/                        # TV7
│  │  ├─ admin/                                       # TV8
│  │  └─ api/**                  # 43 route.ts (53 endpoints)
│  ├─ components/
│  │  ├─ layout/                 # TV4: Navbar, NotificationBell, Footer, Container, EladeLogo
│  │  └─ ui/                     # TV4: Button, Card, Input, ListingCard, StatusBadge…
│  ├─ features/
│  │  ├─ auth/                   # TV1
│  │  ├─ catalog/                # TV2
│  │  ├─ listing/                # TV3
│  │  ├─ discovery/, shop/, cart/# TV4
│  │  ├─ purchase/, notification/# TV5
│  │  ├─ transaction/            # TV6
│  │  ├─ exchange/               # TV7
│  │  └─ report/, admin/         # TV8
│  └─ lib/
│     ├─ prisma.ts               # Prisma Client singleton (TV2)
│     ├─ constants.ts            # Trạng thái, vai trò & cấu hình upload (TV2)
│     ├─ listing-state.ts        # State Machine dùng chung (TV2)
│     ├─ api-response.ts         # Format response chuẩn (TV2)
│     ├─ notifications.ts        # Helper tạo thông báo dùng chung (TV2)
│     ├─ audit-log.ts            # Helper ghi AdminAuditLog dùng chung (TV2)
│     └─ auth.ts                 # JWT HS256 & RBAC Guards (TV1)
├─ docs/
│  ├─ diagrams/                  # ERD, Architecture/Component/Package, Class, Deployment, Use Case, Activity, Sequence
│  ├─ design-patterns.md         # Báo cáo Design Patterns áp dụng trong dự án (TV2)
│  ├─ deployment-guide.md        # Hướng dẫn cài đặt, build & vận hành local (TV2)
│  └─ srs/, ui/, testing/        # Đặc tả SRS, Wireframe & Báo cáo kiểm thử
├─ specs/                        # Spec-kit (001-auth .. 008-admin-report + traceability-matrix)
├─ tests/                        # 13 file kiểm thử Vitest (367 tests) + script E2E trình duyệt
├─ AGENTS.md                     # Luật phân vùng sở hữu cho 8 thành viên
├─ General_GUIDE.md              # Hướng dẫn chung toàn nhóm
└─ MEMBER-GUIDEBOOK.md           # Sổ tay phân công 8 thành viên
```

---

## 📜 SCRIPTS

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy dev server (`http://localhost:3000`) |
| `npm run build` | Build production Next.js 16 |
| `npm run start` | Chạy bản production đã build (`http://localhost:3000`) |
| `npm run typecheck` | Kiểm tra TypeScript (`tsc --noEmit`) |
| `npm test` | Chạy bộ test Vitest |
| `npm run check` | **typecheck + test** (bắt buộc xanh trước khi commit/PR) |
| `npm run db:push` | Đồng bộ `prisma/schema.prisma` → `prisma/dev.db` |
| `npm run db:seed` | Nạp dữ liệu mẫu idempotent |
| `npm run db:reset` | Xóa DB + tạo lại + seed |
| `npm run db:studio` | Mở Prisma Studio xem dữ liệu 12 bảng |

---

## 🌿 QUY TRÌNH GIT

```bash
git checkout main
git pull origin main
git checkout -b feat/tv3-listing-create

# code...

npm run check
git add .
git commit -m "feat(listing): API tạo tin đăng [TV3]"
git push origin feat/tv3-listing-create
```

- `main` → nhánh tích hợp & demo ổn định (tag phát hành `v1.0.0`).
- `feat/tvX-<mô-tả>` → nhánh làm việc cá nhân.
- Mở **Pull Request** vào `main`, cần ≥ 1 thành viên approve và chọn **Create a merge commit** (không Squash để giữ nguyên lịch sử đóng góp từng thành viên).
- **Không push trực tiếp lên `main`.**

---

## ⚠️ TRƯỚC KHI VIẾT CODE

1. Đọc **[`AGENTS.md`](./AGENTS.md)** — luật phân vùng file cho 8 người.
2. Đọc **[`docs/diagrams/erd.md`](./docs/diagrams/erd.md)** — hiểu schema 12 bảng và từ điển dữ liệu.
3. Đọc **[`General_GUIDE.md`](./General_GUIDE.md)** và **[`MEMBER-GUIDEBOOK.md`](./MEMBER-GUIDEBOOK.md)** — phân công vai trò.
4. Chỉ sửa file trong vùng của mình. Cần đổi schema → báo **TV2**.

---

## 🛠 XỬ LÝ SỰ CỐ NHANH

| Hiện tượng | Cách xử lý |
|---|---|
| `JWT_SECRET phải có ít nhất 32 byte` | Kiểm tra `.env`, đặt `JWT_SECRET` dài ≥ 32 ký tự |
| `PrismaClientInitializationError` | Chạy `npx prisma generate` rồi `npx prisma db push` |
| `Prisma: Cannot find table` | Chưa `db push` → chạy `npm run db:reset` |
| Cổng 3000 bị chiếm | `npm run dev -- -p 3001` |
| File `dev.db` hỏng / lệch dữ liệu | `npm run db:reset` |
| Lỡ xóa `node_modules` | `npm install` |

---

*System / DB Architect & Base Setup: TV2.*
