# AGENTS.md - LUẬT DÀNH CHO AI AGENT CỦA CẢ 8 THÀNH VIÊN

> **Đọc file này TRƯỚC khi viết bất kỳ dòng code nào.**
> Mỗi thành viên dùng AI Agent riêng (Cursor, Copilot, Antigravity, Claude Code…).
> Nếu 8 agent cùng sửa một chỗ, dự án sẽ hỏng. File này là "luật giao thông".

---

## 0. BẠN ĐANG LÀM VIỆC TRONG DỰ ÁN NÀO

**Elade** - nền tảng C2C cho phép người dùng đăng tin **mua bán**, **trao đổi**, **trò chuyện trực tiếp** và **đánh giá uy tín** thiết bị điện tử mới/đã qua sử dụng.

- **Nhóm 5** - học phần Nhập môn Công nghệ phần mềm (IT3180)
- Chạy **hoàn toàn trên máy local**, không deploy, không CI/CD
- 8 thành viên, mỗi người sở hữu 1 phân hệ dọc (FE + API + Test + Docs)

**Trong phạm vi hiện tại:**
- Đăng ký / Đăng nhập / Hồ sơ cá nhân (kèm khu vực `city`) & Hồ sơ công khai (`/users/[id]`)
- Đăng tin & quản lý tin đăng (hỗ trợ tự nhập Danh mục mới, Thương hiệu mới, Tình trạng chi tiết)
- Khám phá, tìm kiếm, bộ lọc ngang + Modal lọc nâng cao, chế độ Lưới/Danh sách, So sánh cấu hình, **Tin đã lưu (`/saved`)** *(các route alias cũ `/cart`, `/my-listings`, `/my-requests`, `/my-transactions`, `/exchange` đã dọn ở V1/V2)*
- Yêu cầu mua, giao dịch xác nhận 2 chiều, Đề nghị trao đổi
- **Trò chuyện 1-1 theo tin đăng (`/chat`)** (near-realtime polling)
- **Đánh giá sao (1-5 sao) & thẻ nhận xét nhanh** sau giao dịch hoàn tất
- Báo cáo vi phạm, kiểm duyệt & quản trị hệ thống (`/admin`)
- Giao diện Warm Brown + **Dark/Light Mode**, bộ nhận diện SVG ELADE & hệ thống SVG icon tự vẽ

**Ngoài phạm vi (KHÔNG tự thêm):** thanh toán online, vận chuyển, ký quỹ, đấu giá, AI gợi ý.

---

## 0.1 PHÂN QUYỀN & TÀI KHOẢN DEMO (MÔ HÌNH 2 NHÓM VAI TRÒ)

Hệ thống đã **bỏ hoàn toàn bước bắt buộc "Nâng cấp lên Shop"**:

| Vai trò | Quyền hạn |
|---|---|
| **Thành viên (`USER`, giữ tương thích ngược `SELLER`)** | Toàn quyền mua hàng, đăng bán, tự nhập danh mục/thương hiệu/tình trạng, quản lý tin đăng, lưu tin (`/saved`), nhận & gửi yêu cầu mua, trao đổi thiết bị, trò chuyện trực tiếp (`/chat`) và đánh giá đối tác sau giao dịch hoàn tất. |
| **Quản trị viên (`ADMIN`)** | Kiểm duyệt tin đăng, xử lý báo cáo vi phạm, quản lý danh mục/thương hiệu, khóa/mở khóa tài khoản và xem nhật ký kiểm duyệt (`/admin`). Không thực hiện đăng bán, mua hàng hay lưu tin. |

**Tài khoản mẫu sau khi chạy `npx prisma db seed` (mật khẩu chung: `123456`):**
- `admin@nhom5.vn` - Quản trị viên (`ADMIN`)
- `mua@nhom5.vn` - Phạm Minh Mua (`USER`, Hà Nội)
- `an@nhom5.vn` - Nguyễn Văn An (`USER`, Hà Nội)
- `binh@nhom5.vn` - Trần Thị Bình (`USER`, TP. Hồ Chí Minh)
- `chi@nhom5.vn` - Lê Minh Chi (`USER`, Đà Nẵng)

---

## 1. TECH STACK (KHÔNG ĐƯỢC ĐỔI)

| Thành phần | Công nghệ | Ghi chú |
|---|---|---|
| Framework | **Next.js 16 (App Router)** | Server Components mặc định |
| Ngôn ngữ | **TypeScript** `strict: true` | **Cấm `any`** |
| UI | **Tailwind CSS v4** | Hỗ trợ Light (Warm Brown) & Dark (Warm Espresso) |
| ORM | **Prisma 6** | Client singleton tại `src/lib/prisma.ts` |
| Database | **SQLite** (`prisma/dev.db`) | 15 bảng, không cần cài DB server |
| Auth | JWT trong **httpOnly cookie** | **Cấm** lưu token vào localStorage |
| Hash | **bcryptjs** | Cost 10 |
| Lint | **ESLint 9** (`eslint.config.mjs`) | Kiểm tra chuẩn code, cấm `any`, `@ts-ignore`, `dangerouslySetInnerHTML`, `new PrismaClient()` ngoài singleton |
| Test | **Vitest** (`/tests`) | Chạy `npm test` trên `prisma/test.db` cô lập (18 file / 675 tests) |

**Cấm thêm dependency mới** khi chưa được TV1 (PM) duyệt. Không thêm Redux, axios, react-query, UI kit khác, state library…

---

## 2. LỆNH CHUẨN

```bash
npm install            # cài dependencies
npx prisma db push     # tạo/cập nhật DB theo schema (SQLite)
npx prisma db seed     # nạp dữ liệu mẫu
npx prisma generate    # sinh lại Prisma Client (sau khi schema đổi)
npm run dev            # chạy dev server: http://localhost:3000
npm run build          # build production (phải pass trước khi merge)
npm run lint           # kiểm tra ESLint (eslint.config.mjs)
npm run check          # typecheck + lint + test (BẮT BUỘC chạy trước khi commit)
npm run db:reset       # xóa DB + tạo lại + seed
```

**Trước khi kết thúc task, AI phải chạy:** `npm run check` và báo lại kết quả.

---

## 3. PHÂN VÙNG SỞ HỮU - AI TUYỆT ĐỐI KHÔNG SỬA NGOÀI VÙNG

> Đây là phần **quan trọng nhất** của file. Nếu task yêu cầu sửa file ngoài vùng
> của bạn -> **DỪNG LẠI**, báo người dùng mở issue/liên hệ chủ sở hữu.

| TV | Mũ 1 (CNPM) | Mũ 2 (Module code) | **Vùng được sửa (write)** |
|---|---|---|---|
| **TV1** | PM / Scrum Master | Auth & Hồ sơ | `src/features/auth/**`, `src/app/api/auth/**`, `src/app/(auth)/**`, `src/app/profile/**`, `src/lib/auth.ts`, `docs/00-quan-ly/product-vision.md`, `docs/00-quan-ly/agile/**`, `docs/00-quan-ly/presentation-outline.md`, `docs/01-phantich/use-cases/UC-01..04/**`, `docs/03-kiemthu/use-cases/UC-01..04/**`, `docs/_archive-sprint3/srs/module-tv1-auth.md`, `docs/_archive-sprint3/specs/001-auth/**`, `tests/auth.test.ts` |
| **TV2** | System / DB Architect | Base Setup & Danh mục | `prisma/**`, `src/lib/prisma.ts`, `src/lib/constants.ts`, `src/lib/api-response.ts`, `src/lib/listing-state.ts`, `src/lib/notifications.ts`, `src/lib/audit-log.ts`, `src/features/catalog/**`, `src/app/api/categories/**`, `src/app/api/brands/**`, `docs/00-quan-ly/deployment-guide.md`, `docs/01-phantich/use-cases/UC-05..06/**`, `docs/02-thietke/01..04-*.md`, `docs/02-thietke/design-patterns.md`, `docs/03-kiemthu/use-cases/UC-05..06/**`, `docs/_archive-sprint3/diagrams/**`, `docs/_archive-sprint3/srs/module-tv2-catalog.md`, `docs/_archive-sprint3/specs/002-catalog/**`, `tests/listing-state.test.ts`, `tests/api-catalog.test.ts`, `AGENTS.md`, `README.md`, `.env.example`, `.gitignore`, `public/uploads/listings/.gitkeep` |
| **TV3** | BA Lead | Đăng tin & Quản lý tin bán | `src/features/listing/**`, `src/app/api/listings/**`, `src/app/listings/create/**`, `src/app/seller/listings/**`, `src/app/my-listings/**`, `public/uploads/listings/**`, `docs/01-phantich/use-cases/UC-07..09/**`, `docs/03-kiemthu/use-cases/UC-07..09/**`, `docs/_archive-sprint3/srs/README.md`, `docs/_archive-sprint3/srs/overview.md`, `docs/_archive-sprint3/srs/module-tv3-listing.md`, `docs/_archive-sprint3/specs/003-listing/**`, `tests/listing.test.ts` |
| **TV4** | UI/UX Lead | Khám phá, Tin đã lưu, Hồ sơ công khai, Chat & Đánh giá | `src/features/discovery/**`, `src/features/cart/**`, `src/features/chat/**`, `src/features/review/**`, `src/features/shop/**`, `src/components/layout/**`, `src/components/ui/**`, `src/app/page.tsx`, `src/app/listings/page.tsx`, `src/app/listings/loading.tsx`, `src/app/listings/error.tsx`, `src/app/listings/[id]/**`, `src/app/compare/**`, `src/app/saved/**`, `src/app/cart/**`, `src/app/chat/**`, `src/app/users/**`, `src/app/shops/**`, `src/app/seller/shop/**`, `src/app/seller/upgrade/**`, `src/app/api/cart/**`, `src/app/api/conversations/**`, `src/app/api/reviews/**`, `src/app/api/shop/**`, `src/app/api/shops/**`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/icon.svg`, `public/images/elade-*.svg`, `docs/01-phantich/use-cases/UC-10..14/**`, `docs/02-thietke/05-thiet-ke-giao-dien.md`, `docs/03-kiemthu/use-cases/UC-10..14/**`, `docs/screenshots/**`, `docs/_archive-sprint3/srs/module-tv4-discovery.md`, `docs/_archive-sprint3/ui/**`, `docs/_archive-sprint3/specs/004-discovery/**`, `tests/discovery.test.ts`, `tests/cart.test.ts`, `tests/chat.test.ts`, `tests/review.test.ts`, `tests/shop.test.ts` |
| **TV5** | Workflow Analyst (Mua) | Yêu cầu mua & Thông báo | `src/features/purchase/**`, `src/features/notification/**`, `src/app/api/purchase-requests/route.ts`, `src/app/api/purchase-requests/[id]/cancel/**`, `src/app/api/notifications/**`, `src/app/buyer/requests/**`, `src/app/my-requests/**`, `docs/01-phantich/use-cases/UC-15..17/**`, `docs/03-kiemthu/use-cases/UC-15..17/**`, `docs/_archive-sprint3/srs/module-tv5-purchase.md`, `docs/_archive-sprint3/specs/005-purchase/**`, `tests/purchase.test.ts`, `tests/notification.test.ts` |
| **TV6** | Workflow Analyst (Giao dịch) | Xử lý đơn mua & Lịch sử giao dịch | `src/features/transaction/**`, `src/app/api/transactions/**`, `src/app/transactions/**`, `src/app/my-transactions/**`, `src/app/api/purchase-requests/[id]/accept/**`, `src/app/api/purchase-requests/[id]/reject/**`, `docs/00-quan-ly/demo-script.md`, `docs/01-phantich/use-cases/UC-18..20/**`, `docs/03-kiemthu/use-cases/UC-18..20/**`, `docs/_archive-sprint3/srs/module-tv6-transaction.md`, `docs/_archive-sprint3/diagrams/activity-diagram.md`, `docs/_archive-sprint3/specs/006-transaction/**`, `tests/transaction.test.ts` |
| **TV7** | BA/Designer (Trao đổi) | Đề nghị Trao đổi | `src/features/exchange/**`, `src/app/api/exchange-offers/**`, `src/app/exchanges/**`, `src/app/exchange/**`, `docs/01-phantich/use-cases/UC-21..22/**`, `docs/03-kiemthu/use-cases/UC-21..22/**`, `docs/_archive-sprint3/srs/module-tv7-exchange.md`, `docs/_archive-sprint3/diagrams/sequence-diagram.md`, `docs/_archive-sprint3/specs/007-exchange/**`, `tests/exchange.test.ts` |
| **TV8** | QA / Test Lead | Báo cáo vi phạm & Admin | `src/features/report/**`, `src/features/admin/**`, `src/app/api/reports/**`, `src/app/api/admin/**`, `src/app/admin/**`, `tests/README.md`, `tests/report-admin.test.ts`, `tests/three-actors.test.ts`, `tests/e2e-v2.mjs`, `docs/01-phantich/use-cases/UC-23..26/**`, `docs/03-kiemthu/00-ke-hoach-kiem-thu.md`, `docs/03-kiemthu/use-cases/UC-23..26/**`, `docs/_archive-sprint3/srs/module-tv8-admin-report.md`, `docs/_archive-sprint3/testing/**`, `docs/_archive-sprint3/specs/008-admin-report/**` |

**Được ĐỌC (read-only) tất cả các vùng còn lại.** Muốn dùng hàm của người khác -> import, không copy-paste và không sửa.

### File dùng chung - chỉ đúng người được sửa

| File | Chủ sở hữu | Người khác |
|---|---|---|
| `prisma/schema.prisma` | **TV2** | Xin TV2 đổi, tự thêm bảng là cấm |
| `src/lib/prisma.ts` | **TV2** | Chỉ import `{ prisma }` |
| `src/lib/constants.ts` | **TV2** | Import giá trị, không tự định nghĩa lại |
| `src/lib/listing-state.ts` | **TV2** | Import hàm `canTransition*` |
| `src/lib/auto-moderation.ts` | **TV2** | Import `evaluateListingAutoModeration`, `evaluateListingContentRisk`, `AUTO_MODERATION_THRESHOLDS` |
| `src/lib/api-response.ts` | **TV2** | Import `ok/fail/handleApiError` |
| `src/lib/notifications.ts` | **TV2** | Import `createNotification`, `createNotifications` |
| `src/lib/audit-log.ts` | **TV2** | Import `recordAdminAudit` |
| `src/app/layout.tsx`, `globals.css` | **TV4** | Không sửa |
| `src/app/page.tsx` | **TV4** | Không sửa |
| `src/components/ui/**` | **TV4** | Không sửa, chỉ import (kể cả `Icons.tsx`) |
| `docs/_archive-sprint3/srs/module-tvX-*.md` | **TV1-TV8** | Mỗi TV chỉ sửa file SRS của module mình; `README.md` và `overview.md` do TV3 chủ trì |
| `tests/<module>.test.ts` | Người tạo file | Không sửa test của người khác |

---

## 4. QUY TẮC GỌI PRISMA (BẮT BUỘC)

```ts
// ĐÚNG
import { prisma } from "@/lib/prisma";

const listings = await prisma.listing.findMany({
  where: { status: "ACTIVE" },
  take: 20,
});

// SAI - tạo client mới, sẽ làm hỏng kết nối SQLite
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
```

**Bốn điều cấm khi dùng Prisma:**

1. Cấm `new PrismaClient()` ngoài `src/lib/prisma.ts`.
2. Cấm `$queryRaw` / `$executeRaw` (SQL thô) - muốn dùng phải xin TV2.
3. Cấm trả thẳng object Prisma ra client nếu có `passwordHash` (phải `select`).
4. Cấm gọi Prisma trong Client Component (`"use client"`). Chỉ Server Component, Route Handler, Server Action.

**Luôn `select` đúng cột cần dùng**, không `findMany()` rồi trả cả object.

---

## 5. MÃ LỖI & FORMAT API (BẮT BUỘC THỐNG NHẤT)

Mọi route handler trả về **một trong hai** dạng:

```jsonc
// Thành công
{ "data": { /* ... */ } }

// Thất bại
{ "error": { "code": "VALIDATION_ERROR", "message": "Giá phải lớn hơn 0" } }
```

| HTTP | code | Dùng khi |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Dữ liệu đầu vào sai |
| 401 | `UNAUTHENTICATED` | Chưa đăng nhập / token sai |
| 403 | `FORBIDDEN` | Không có quyền (sai role hoặc không phải chủ sở hữu) |
| 404 | `NOT_FOUND` | Không tồn tại |
| 409 | `CONFLICT` | Trùng dữ liệu / trạng thái không cho phép |
| 500 | `INTERNAL_ERROR` | Lỗi không mong đợi |

Dùng helper có sẵn:

```ts
import { ok, fail, handleApiError, getPagination } from "@/lib/api-response";

export async function GET(req: Request) {
  try {
    const { page, limit, skip } = getPagination(new URL(req.url).searchParams);
    return ok({ items, page, limit });
  } catch (error) {
    return handleApiError(error);
  }
}
```

**Phân trang chuẩn:** `?page=1&limit=20` -> trả `{ data: { items, page, limit, total } }`.

---

## 6. QUY TẮC CHUYỂN TRẠNG THÁI (STATE MACHINE)

SQLite **không hỗ trợ enum** -> trạng thái là `String`, giá trị hợp lệ nằm trong `src/lib/constants.ts`. **Không hardcode chuỗi trạng thái.**

### 6.1 Listing

```
PENDING  --Admin duyệt-->                 ACTIVE
PENDING  --Admin từ chối-->               REJECTED
ACTIVE   --Người bán ẩn-->                HIDDEN
HIDDEN   --Người bán bỏ ẩn-->             ACTIVE
ACTIVE   --Người bán sửa nội dung-->      PENDING   (bắt buộc duyệt lại)
HIDDEN   --Người bán sửa nội dung-->      PENDING   (chống lách kiểm duyệt)
ACTIVE   --Admin gỡ tin vi phạm-->        REJECTED
HIDDEN   --Admin gỡ tin vi phạm-->        REJECTED
ACTIVE   --Có giao dịch được nhận-->      IN_TRANSACTION
IN_TRANSACTION --Hủy giao dịch-->         ACTIVE
IN_TRANSACTION --Mua hoàn tất-->          SOLD
IN_TRANSACTION --Trao đổi xong-->         EXCHANGED
REJECTED --Người bán sửa tin-->           PENDING   (bắt buộc duyệt lại)
```

| Từ | Sang (hợp lệ) |
|---|---|
| `PENDING` | `ACTIVE`, `REJECTED` |
| `ACTIVE` | `PENDING`, `IN_TRANSACTION`, `HIDDEN`, `REJECTED` |
| `IN_TRANSACTION` | `ACTIVE`, `SOLD`, `EXCHANGED` |
| `HIDDEN` | `PENDING`, `ACTIVE`, `REJECTED` |
| `REJECTED` | `PENDING` |
| `SOLD` | *(kết thúc)* |
| `EXCHANGED` | *(kết thúc)* |

**Bất biến:**
- `SOLD` / `EXCHANGED` là trạng thái cuối - không được chuyển ra.
- Một listing chỉ được nằm trong **tối đa 1 giao dịch** `IN_TRANSACTION`.
- Chỉ `ACTIVE` mới nhận được `PurchaseRequest` / `ExchangeOffer` mới.
- Sửa nội dung listing đã `ACTIVE` -> phải đưa về `PENDING`.
- **Kiểm duyệt tự động 2 lớp (`src/lib/auto-moderation.ts`)**:
  - **Lớp 1 (Tiền kiểm tự động khi đăng tin)**: hệ thống chấm điểm rủi ro (`0..100`) theo từ khóa/link cấm, mặt bằng giá danh mục, ảnh thật, độ dài mô tả, lịch sử uy tín tài khoản và chống spam trùng lặp. Tin sạch từ thành viên uy tín (`riskScore <= 29`) tự duyệt sang `ACTIVE` ngay kèm thông báo; tin rủi ro (`riskScore >= 30`) vào `PENDING` kèm danh sách lý do gắn cờ cho Admin.
  - **Lớp 2 (Hậu kiểm cộng đồng)**: tin `ACTIVE` nhận đủ `>= 3` báo cáo `PENDING` độc lập sẽ tự động chuyển `ACTIVE -> PENDING` để Admin kiểm tra và thông báo cho chủ tin.

### 6.2 Transaction

```
IN_PROGRESS --buyerConfirmed && sellerConfirmed (hoặc tự hoàn tất 72h)--> COMPLETED
IN_PROGRESS --một bên hủy / tự hủy 7 ngày / Admin hủy-------------------> CANCELLED
IN_PROGRESS --một bên báo tranh chấp (đóng băng timer)------------------> DISPUTED
DISPUTED    --Admin phân xử hoàn tất------------------------------------> COMPLETED
DISPUTED    --Admin phân xử hủy-----------------------------------------> CANCELLED
```

| Từ | Sang (hợp lệ) |
|---|---|
| `IN_PROGRESS` | `COMPLETED`, `CANCELLED`, `DISPUTED` |
| `DISPUTED` | `COMPLETED`, `CANCELLED` |
| `COMPLETED` | *(kết thúc; mở quyền gửi Review 1 lần mỗi bên)* |
| `CANCELLED` | *(kết thúc)* |

**Bất biến:**
- Không `COMPLETED` nếu thiếu 1 trong 2 cờ xác nhận.
- Khi `COMPLETED`: `Listing.status` -> `SOLD` (mua) hoặc `EXCHANGED` (trao đổi), `completedAt` được set.
- Khi `CANCELLED`: listing liên quan quay lại `ACTIVE` (nếu chưa SOLD/EXCHANGED).
- Mỗi `PurchaseRequest` / `ExchangeOffer` chỉ sinh ra **tối đa 1** Transaction.
- Mỗi thành viên trong giao dịch `COMPLETED` chỉ được gửi **tối đa 1** `Review` cho đối tác (`@@unique([transactionId, reviewerId])`).

### 6.3 PurchaseRequest / ExchangeOffer

| Từ | Sang (hợp lệ) |
|---|---|
| `PENDING` | `ACCEPTED`, `REJECTED`, `CANCELLED` |
| `ACCEPTED` / `REJECTED` / `CANCELLED` | *(kết thúc)* |

Bất biến: không ai gửi yêu cầu/đề nghị trên tin của chính mình; không gửi trùng khi đã có yêu cầu `PENDING` trên cùng listing.

---

## 7. QUY ƯỚC CODE & CẤU TRÚC THƯ MỤC

```
src/
├─ app/                    # Next.js App Router (routes + API)
│  ├─ api/<domain>/        # Route Handlers (listings, conversations, reviews, purchase-requests, transactions, exchange-offers, reports, admin, notifications, cart, categories, brands, auth)
│  ├─ (auth)/              # TV1: login, register
│  ├─ profile/             # TV1: cài đặt hồ sơ cá nhân
│  ├─ listings/            # TV4: khám phá, chi tiết (riêng listings/create thuộc TV3)
│  ├─ compare/             # TV4: so sánh cấu hình thiết bị
│  ├─ saved/  cart/        # TV4: tin đã lưu (trái tim)
│  ├─ chat/                # TV4: trò chuyện trực tiếp 1-1 theo tin đăng
│  ├─ users/[id]/          # TV4: trang cá nhân công khai & đánh giá sao
│  ├─ seller/listings/     # TV3: quản lý tin đăng (+ my-listings/)
│  ├─ buyer/requests/      # TV5: yêu cầu mua (+ my-requests/)
│  ├─ transactions/        # TV6: đơn bán, giao dịch 2 chiều & gửi đánh giá (+ my-transactions/)
│  ├─ exchanges/           # TV7: đề nghị trao đổi (+ exchange/)
│  └─ admin/               # TV8: quản trị & xử lý báo cáo
├─ components/
│  ├─ layout/              # TV4: Navbar, Footer, EladeLogo, NotificationBell, ThemeToggle
│  └─ ui/                  # TV4: Button, Card, Input, Modal, Icons (bộ SVG tự vẽ)...
├─ features/
│  ├─ auth/                # TV1
│  ├─ catalog/             # TV2
│  ├─ listing/             # TV3
│  ├─ discovery/ cart/ chat/ review/  # TV4
│  ├─ purchase/ notification/         # TV5
│  ├─ transaction/         # TV6
│  ├─ exchange/            # TV7
│  └─ report/ admin/       # TV8
└─ lib/                    # TV2: prisma, constants, api-response, listing-state, notifications, audit-log | TV1: auth

docs/
├─ README.md               # Mục lục điều hướng tài liệu Elade
├─ 00-quan-ly/             # Quản lý dự án & bàn giao
│  ├─ agile/               # TV1: product-backlog.md, sprint-backlogs.md
│  ├─ product-vision.md    # TV1
│  ├─ presentation-outline.md # TV1
│  ├─ demo-script.md       # TV6
│  └─ deployment-guide.md  # TV2
├─ 01-phantich/            # Giai đoạn 1: Phân tích & Mô hình hóa yêu cầu
│  └─ use-cases/           # TV1-TV8: đặc tả UC-01..UC-26 (dac-ta.md)
├─ 02-thietke/             # Giai đoạn 2: Thiết kế kiến trúc, CSDL, API & UI
│  ├─ 01-kien-truc-he-thong.md      # TV2
│  ├─ 02-thiet-ke-csdl.md           # TV2
│  ├─ 03-thiet-ke-lop-va-nghiep-vu.md # TV2
│  ├─ 04-hop-dong-api.md            # TV2 (tổng hợp API TV1-TV8)
│  ├─ 05-thiet-ke-giao-dien.md      # TV4
│  └─ design-patterns.md            # TV2
├─ 03-kiemthu/             # Giai đoạn 3: Kế hoạch & Kết quả kiểm thử
│  ├─ 00-ke-hoach-kiem-thu.md       # TV8
│  └─ use-cases/                    # TV1-TV8: test-cases.md & evidence/
├─ screenshots/            # Ảnh chụp màn hình giao diện Elade mới
├─ _internal/              # Quy chuẩn nội bộ (DOCS-TEMPLATE.md, TEAM-AI-PROMPTS.md)
└─ _archive-sprint3/       # Lưu trữ mốc v1 (srs/, specs/, testing/, diagrams/, ui/, api-drafts/)
```

**Đặt tên:**

| Loại | Quy ước | Ví dụ |
|---|---|---|
| Component | `PascalCase.tsx` | `ListingCard.tsx` |
| Hook | `use-kebab-case.ts` + `useXxx` | `use-listing-filters.ts` |
| Hàm/thư viện | `kebab-case.ts` | `listing-state.ts` |
| API route | danh từ số nhiều | `/api/listings`, `/api/conversations`, `/api/reviews` |
| Cột DB | `camelCase` trong schema, `snake_case` dưới bảng (`@@map`) | `sellerId` -> `seller_id` |

**Cấm:** `any`, `@ts-ignore`, `console.log` sót lại, `dangerouslySetInnerHTML`, emoji thô thay cho SVG icon trong UI (dùng `@/components/ui/Icons`), dấu `—` trong chuỗi hiển thị giao diện (dùng `-`).

---

## 8. QUY TẮC DÙNG AI AGENT

1. **Trước khi code:** kiểm tra task có thuộc vùng của bạn không (mục 3). Nếu không -> dừng, hỏi người dùng.
2. **Không tự mở rộng phạm vi:** không thêm bảng, không thêm route, không thêm dependency, không "tiện tay refactor" file khác.
3. **Sửa ít nhất có thể:** chỉ file thật sự cần cho task.
4. **Không đổi schema DB.** Cần cột mới -> báo TV2.
5. **Không tạo Prisma Client mới.** Import từ `@/lib/prisma`.
6. **Luôn kết thúc bằng:** `npm run check` và tóm tắt file đã sửa.
7. **Nếu test fail do phần của người khác** -> báo, không tự sửa code họ.
8. **Không xóa code người khác** dù thấy "không dùng".
9. **Comment tiếng Việt** cho logic nghiệp vụ; tên biến/hàm tiếng Anh.
10. **Không bịa API đã có.** Kiểm tra `src/app/api/**` trước khi gọi.

---

## 9. QUY TRÌNH GIT

```bash
git checkout main
git pull origin main
git checkout -b feat/tv3-listing-create

# ... code ...

git add .
git commit -m "feat(listing): API tạo tin đăng [TV3]"
git push origin feat/tv3-listing-create
# -> mở Pull Request vào main, nhờ 1 người khác review và dùng "Create a merge commit" (KHÔNG Squash)
```

**Nhánh:** `main` (tích hợp & demo), `feat/tvX-<mô-tả>` / `docs/tvX-<mô-tả>` (cá nhân).

**Commit:** `feat|fix|docs|test|chore(<module>): <mô tả> [TVx]`

**Không ai push trực tiếp lên `main`.** PR phải có >= 1 người approve và merge bằng **Create a merge commit** để giữ nguyên lịch sử commit từng thành viên.

---

## 10. DEFINITION OF DONE

- [ ] Đúng phạm vi task, không sửa file ngoài vùng
- [ ] `npm run check` xanh (typecheck + lint + test)
- [ ] `npm run build` pass (với task có UI/route mới)
- [ ] Có test cho happy path + ít nhất 1 case lỗi
- [ ] Không có `any`, không `console.log`, không dùng emoji thô thay SVG icon trên UI
- [ ] Đã chạy thử tay trên `npm run dev` (cả Light & Dark Mode với UI)
- [ ] PR có mô tả + ảnh chụp (nếu là UI)

---

## 11. DANH SÁCH FILE KHÔNG ĐƯỢC CHẠM (mọi TV)

```
package.json / package-lock.json   -> chỉ TV2 + TV1
prisma/schema.prisma               -> chỉ TV2
prisma/seed.ts                     -> chỉ TV2
tsconfig.json, next.config.ts      -> chỉ TV2
vitest.config.ts                   -> chỉ TV2
src/lib/prisma.ts, constants.ts,
  api-response.ts, listing-state.ts,
  notifications.ts, audit-log.ts   -> chỉ TV2
src/app/layout.tsx, globals.css    -> chỉ TV4
src/app/page.tsx                   -> chỉ TV4
.env, .env.local                   -> không ai commit
```

---

*Cập nhật lần cuối: Bản Elade v2 (bỏ nâng cấp Shop, bổ sung Chat 1-1, Đánh giá sao, Tin đã lưu, Dark/Light Mode, SVG Icon System và gộp `docs/specs/`).*

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
