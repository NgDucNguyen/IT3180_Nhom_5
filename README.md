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
| **Hướng dẫn triển khai chi tiết** | [`docs/deployment-guide.md`](./docs/deployment-guide.md) | Cấu hình `.env`, Production Build, 46 APIs & Smoke Test |

---

## ⚡ CHẠY DỰ ÁN TRONG 4 BƯỚC (DEVELOPMENT)

```bash
# 1. Cài dependencies
npm install

# 2. Tạo file biến môi trường từ mẫu (bắt buộc JWT_SECRET >= 32 ký tự)
cp .env.example .env

# 3. Tạo database SQLite từ schema (10 bảng) và nạp dữ liệu mẫu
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

> Dữ liệu seed mặc định gồm: **5 người dùng**, **3 cửa hàng (Shop)**, **5 danh mục**, **6 thương hiệu**, **11 tin đăng** (`9 ACTIVE`, `1 PENDING`, `1 SOLD`), **1 yêu cầu mua** và **1 báo cáo mẫu**. Mật khẩu băm `bcryptjs` (cost 10).

---

## 🔗 DANH MỤC ĐẦY ĐỦ 46 API ENDPOINTS

Response chuẩn thống nhất trên toàn hệ thống (`src/lib/api-response.ts`):

```jsonc
{ "data": { /* ... */ } }                                   // Thành công (200 / 201)
{ "error": { "code": "VALIDATION_ERROR", "message": "…" } } // Thất bại (400/401/403/404/409/500)
```

*(36 file `route.ts` cung cấp **46 endpoints**; 3 route action của Exchange hỗ trợ đồng thời `PATCH` và alias `POST`.)*

| # | Phân hệ | Method | Endpoint | Quyền / Guard | Mô tả | Owner |
|---|---|---|---|---|---|---|
| 1 | Auth | `POST` | `/api/auth/register` | Public + Origin | Đăng ký tài khoản `USER` mới | TV1 |
| 2 | Auth | `POST` | `/api/auth/login` | Public + Origin | Đăng nhập, cấp JWT `httpOnly` cookie | TV1 |
| 3 | Auth | `POST` | `/api/auth/logout` | Public + Origin | Đăng xuất, xóa cookie phiên | TV1 |
| 4 | Auth | `GET` | `/api/auth/me` | `requireUser` | Lấy thông tin người dùng hiện tại + Shop | TV1 |
| 5 | Auth | `PATCH` | `/api/auth/me` | `requireUser` + Origin | Cập nhật hồ sơ (`fullName`, `phone`, `avatarUrl`) | TV1 |
| 6 | Catalog | `GET` | `/api/categories` | Public | Danh sách danh mục kèm `listingCount` | TV2 |
| 7 | Catalog | `POST` | `/api/categories` | `requireAdmin` + Origin | Tạo danh mục mới | TV2 |
| 8 | Catalog | `PATCH` | `/api/categories/[id]` | `requireAdmin` | Cập nhật danh mục | TV2 |
| 9 | Catalog | `GET` | `/api/brands` | Public | Danh sách thương hiệu kèm `listingCount` | TV2 |
| 10 | Catalog | `POST` | `/api/brands` | `requireAdmin` + Origin | Tạo thương hiệu mới | TV2 |
| 11 | Catalog | `PATCH` | `/api/brands/[id]` | `requireAdmin` | Cập nhật thương hiệu | TV2 |
| 12 | Listing | `GET` | `/api/listings` | `requireUser` | Lấy danh sách tin đăng của tôi (`?mine=true`) | TV3 |
| 13 | Listing | `POST` | `/api/listings` | `requireSeller` + Origin | Đăng tin thiết bị mới (`PENDING`) | TV3 |
| 14 | Listing | `PATCH` | `/api/listings/[id]` | `requireUser` (Chủ tin) | Sửa tin (tin `ACTIVE`/`HIDDEN`/`REJECTED` về `PENDING`) | TV3 |
| 15 | Listing | `PATCH` | `/api/listings/[id]/hide` | `requireUser` (Chủ tin) | Ẩn / bỏ ẩn tin đăng (`ACTIVE ↔ HIDDEN`) | TV3 |
| 16 | Shop | `POST` | `/api/shop/upgrade` | `requireUser` + Origin | Nâng cấp tài khoản `USER → SELLER` và tạo Shop | TV4 |
| 17 | Shop | `GET` | `/api/shop/me` | `requireUser` | Lấy hồ sơ Shop của người dùng hiện tại | TV4 |
| 18 | Shop | `PATCH` | `/api/shop/me` | `requireSeller` + Origin | Cập nhật thông tin cửa hàng & theme banner | TV4 |
| 19 | Shop | `GET` | `/api/shops` | Public | Danh sách cửa hàng công khai | TV4 |
| 20 | Shop | `GET` | `/api/shops/[slug]` | Public | Chi tiết gian hàng công khai & tin đang bán | TV4 |
| 21 | Cart | `GET` | `/api/cart` | `requireUser` | Lấy danh sách tin đã lưu trong giỏ hàng | TV4 |
| 22 | Cart | `POST` | `/api/cart` | `requireUser` + Origin | Thêm tin `ACTIVE` vào giỏ hàng | TV4 |
| 23 | Cart | `DELETE` | `/api/cart` | `requireUser` + Origin | Xóa toàn bộ giỏ hàng | TV4 |
| 24 | Cart | `DELETE` | `/api/cart/[listingId]` | `requireUser` | Xóa 1 tin đăng khỏi giỏ hàng | TV4 |
| 25 | Purchase | `GET` | `/api/purchase-requests` | `requireUser` | Danh sách yêu cầu mua (đã gửi / đã nhận) | TV5 |
| 26 | Purchase | `POST` | `/api/purchase-requests` | `requireUser` + Origin | Gửi yêu cầu mua cho tin `ACTIVE` | TV5 |
| 27 | Purchase | `PATCH` | `/api/purchase-requests/[id]/cancel` | `requireUser` (Buyer) | Hủy yêu cầu mua đang `PENDING` | TV5 |
| 28 | Purchase/Txn | `POST` | `/api/purchase-requests/[id]/accept` | `requireUser` (Seller) | Chấp nhận yêu cầu mua → tạo `Transaction` | TV6 |
| 29 | Purchase/Txn | `POST` | `/api/purchase-requests/[id]/reject` | `requireUser` (Seller) | Từ chối yêu cầu mua đang `PENDING` | TV6 |
| 30 | Exchange | `GET` | `/api/exchange-offers` | `requireUser` | Danh sách đề nghị trao đổi (`sent` / `received`) | TV7 |
| 31 | Exchange | `POST` | `/api/exchange-offers` | `requireUser` + Origin | Tạo đề nghị trao đổi 2 thiết bị + tiền bù | TV7 |
| 32 | Exchange | `PATCH` *(POST)* | `/api/exchange-offers/[id]/accept` | `requireUser` (Receiver) | Chấp nhận trao đổi → khóa 2 máy & tạo `Transaction` | TV7 |
| 33 | Exchange | `PATCH` *(POST)* | `/api/exchange-offers/[id]/reject` | `requireUser` (Receiver) | Từ chối đề nghị trao đổi | TV7 |
| 34 | Exchange | `PATCH` *(POST)* | `/api/exchange-offers/[id]/cancel` | `requireUser` (Proposer) | Hủy đề nghị trao đổi đang `PENDING` | TV7 |
| 35 | Transaction | `GET` | `/api/transactions` | `requireUser` | Lịch sử & đơn giao dịch của người dùng | TV6 |
| 36 | Transaction | `PATCH` | `/api/transactions/[id]/confirm` | `requireUser` (2 bên) | Xác nhận hoàn tất (đủ 2 bên → `COMPLETED`) | TV6 |
| 37 | Transaction | `PATCH` | `/api/transactions/[id]/cancel` | `requireUser` (2 bên) | Hủy giao dịch đang `IN_PROGRESS`, mở lại tin `ACTIVE` | TV6 |
| 38 | Report | `GET` | `/api/reports` | `requireAdmin` | Danh sách báo cáo vi phạm cho Admin | TV8 |
| 39 | Report | `POST` | `/api/reports` | `requireUser` + Origin | Gửi báo cáo vi phạm đối với tin đăng | TV8 |
| 40 | Report | `PATCH` | `/api/reports/[id]` | `requireAdmin` | Xử lý báo cáo (`RESOLVED` / `DISMISSED`, tùy chọn gỡ tin) | TV8 |
| 41 | Admin | `GET` | `/api/admin/listings` | `requireAdmin` | Danh sách tin đăng kiểm duyệt (`PENDING` / tất cả) | TV8 |
| 42 | Admin | `PATCH` | `/api/admin/listings/[id]/approve` | `requireAdmin` | Duyệt tin đăng (`PENDING → ACTIVE`) | TV8 |
| 43 | Admin | `PATCH` | `/api/admin/listings/[id]/reject` | `requireAdmin` | Từ chối / gỡ tin vi phạm (`→ REJECTED`) | TV8 |
| 44 | Admin | `GET` | `/api/admin/users` | `requireAdmin` | Danh sách người dùng trên sàn | TV8 |
| 45 | Admin | `PATCH` | `/api/admin/users/[id]/status` | `requireAdmin` | Khóa / mở khóa tài khoản (`ACTIVE ↔ LOCKED`) | TV8 |
| 46 | Admin | `PATCH` | `/api/admin/shops/[id]/verify` | `requireAdmin` | Gắn / gỡ huy hiệu Shop Uy Tín (`isVerified`) | TV8 |

---

## 🗂 CẤU TRÚC THƯ MỤC

```text
├─ prisma/
│  ├─ schema.prisma              # 10 model — CHỈ TV2 được sửa
│  ├─ seed.ts                    # Dữ liệu mẫu 5 user, 3 shop, 5 danh mục, 6 hãng, 11 tin
│  └─ dev.db                     # SQLite 3 (tự sinh, KHÔNG commit)
├─ src/
│  ├─ app/                       # 21 route pages + 46 API endpoints
│  │  ├─ layout.tsx, globals.css, page.tsx
│  │  ├─ (auth)/, profile/       # TV1
│  │  ├─ listings/               # TV4 (listings/create thuộc TV3)
│  │  ├─ shops/, cart/, seller/shop/, seller/upgrade/ # TV4
│  │  ├─ seller/listings/, my-listings/               # TV3
│  │  ├─ buyer/requests/, my-requests/                # TV5
│  │  ├─ transactions/, my-transactions/              # TV6
│  │  ├─ exchanges/, exchange/                        # TV7
│  │  ├─ admin/                                       # TV8
│  │  └─ api/**                  # 36 route.ts (46 endpoints)
│  ├─ components/
│  │  ├─ layout/                 # TV4: Navbar, Footer, Container, EladeLogo
│  │  └─ ui/                     # TV4: Button, Card, Input, ListingCard, StatusBadge…
│  ├─ features/
│  │  ├─ auth/                   # TV1
│  │  ├─ catalog/                # TV2
│  │  ├─ listing/                # TV3
│  │  ├─ discovery/, shop/, cart/# TV4
│  │  ├─ purchase/               # TV5
│  │  ├─ transaction/            # TV6
│  │  ├─ exchange/               # TV7
│  │  └─ report/, admin/         # TV8
│  └─ lib/
│     ├─ prisma.ts               # Prisma Client singleton (TV2)
│     ├─ constants.ts            # Trạng thái & vai trò hợp lệ (TV2)
│     ├─ listing-state.ts        # State Machine dùng chung (TV2)
│     ├─ api-response.ts         # Format response chuẩn (TV2)
│     └─ auth.ts                 # JWT HS256 & RBAC Guards (TV1)
├─ docs/
│  ├─ diagrams/                  # ERD, Architecture/Component/Package, Class, Deployment, Use Case, Activity, Sequence
│  ├─ design-patterns.md         # Báo cáo 5 Design Patterns áp dụng trong dự án (TV2)
│  ├─ deployment-guide.md        # Hướng dẫn cài đặt, build & vận hành local (TV2)
│  └─ srs/, ui/, testing/        # Đặc tả SRS, Wireframe & Báo cáo kiểm thử
├─ specs/                        # Spec-kit (001-auth .. 008-admin-report + traceability-matrix)
├─ tests/                        # 12 file kiểm thử Vitest (unit + integration + E2E)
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
| `npm run db:studio` | Mở Prisma Studio xem dữ liệu 10 bảng |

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
2. Đọc **[`docs/diagrams/erd.md`](./docs/diagrams/erd.md)** — hiểu schema 10 bảng và từ điển dữ liệu.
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
