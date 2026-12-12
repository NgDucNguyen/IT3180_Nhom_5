# PHÂN CÔNG CÔNG VIỆC SPRINT 3 — NHÓM 5 (IT3180)

> **Mục tiêu Sprint 3:** Hoàn thiện trải nghiệm sản phẩm ở mức bàn giao cuối kỳ bằng 6 nhóm hạng mục trong phạm vi dự án: **(1) Hệ thống Thông báo trong ứng dụng**, **(2) Upload ảnh trực tiếp & Gallery nhiều ảnh**, **(3) So sánh cấu hình thiết bị (`specsJson`)**, **(4) Đổi mật khẩu & bảo mật tài khoản**, **(5) Admin Dashboard thống kê & Nhật ký kiểm duyệt**, và **(6) Hoàn tất các điểm kỹ thuật còn mở từ Sprint 1–2** — đảm bảo tuân thủ 100% quy tắc [AGENTS.md](AGENTS.md) và [Hiến pháp Spec Kit](.specify/memory/constitution.md).

---

## 1. Phạm vi tính năng Sprint 3 & Nguyên tắc bắt buộc toàn nhóm

### 1.1. 6 nhóm đầu việc Sprint 3

1. **Thông báo trong ứng dụng (`In-app Notifications`) — Ưu tiên số 1:** Thêm bảng `Notification`, biểu tượng chuông trên Navbar (badge số chưa đọc, danh sách dropdown, click đánh dấu đã đọc & điều hướng thẳng tới đối tượng liên quan, nút đánh dấu đã đọc tất cả) để xâu chuỗi toàn bộ 8 phân hệ.
2. **Upload ảnh trực tiếp & Gallery nhiều ảnh (`TV3` + `TV2` + `TV4`):** Upload ảnh trực tiếp từ máy lưu tại `public/uploads/listings/`, kiểm tra định dạng (`JPG/PNG/WebP`) và dung lượng, hỗ trợ nhiều ảnh trên 1 tin, chọn ảnh bìa và xem phóng to (Lightbox) trên trang chi tiết.
3. **So sánh cấu hình thiết bị dựa trên `specsJson` (`TV4`):** Cho phép chọn 2–3 tin đăng để mở bảng so sánh cạnh nhau tại `/compare` (giá, tình trạng, thông số kỹ thuật, trạng thái hỗ trợ trao đổi).
4. **Đổi mật khẩu & Hoàn thiện bảo mật tài khoản (`TV1`):** Bổ sung API `PATCH /api/auth/password` + giao diện đổi mật khẩu tại `/profile` (kiểm tra mật khẩu cũ bằng `bcryptjs`, hash mật khẩu mới cost 10, xóa phiên cũ bắt buộc đăng nhập lại).
5. **Admin Dashboard thống kê & Nhật ký kiểm duyệt (`TV8` + `TV2`):** Thêm thẻ/biểu đồ tổng quan trên `/admin` (tin theo trạng thái, giao dịch `COMPLETED`/`CANCELLED`, báo cáo theo trạng thái) bằng Tailwind CSS thuần và lưu bảng `AdminAuditLog` cho mọi thao tác quản trị (duyệt/từ chối tin, xử lý báo cáo, khóa/mở tài khoản, xác minh Shop).
6. **Hoàn tất các điểm kỹ thuật còn mở từ Sprint 1–2 (`TV1`, `TV2`, `TV8`):**
   - Đo và tối ưu hiệu năng truy vấn danh mục/tìm kiếm (chốt WBS `2.2` trong `agileplan.tsv`).
   - Cập nhật đồng bộ tài liệu Agile (`agileplan.tsv`, `docs/agile/product-backlog.md`, `docs/agile/sprint-backlogs.md`) từ mốc `ceb72cb` lên mốc `5b25e27` và ghi nhận Sprint 3.
   - Tự động hóa E2E UI test cho 4 kịch bản `E2E-01`..`E2E-04` (dùng driver trình duyệt ngoài `PLAYWRIGHT_MODULE || "playwright-core"` theo mẫu `src/features/listing/browser-sprint2-check.mjs`, **không** tự thêm dependency vào `package.json`).

### 1.2. Nguyên tắc bắt buộc toàn nhóm (Không được vi phạm)

| Quy tắc | Yêu cầu cụ thể |
|---|---|
| **Spec-First 5 tầng** | Cập nhật `specs/00x-<slug>/spec.md` (`F → UC → US → AC → TC`) và `tasks.md` trước khi viết code. Mọi test Vitest gắn đúng định dạng `TC-Fxx-yy-zz-nn-k [AC-Fxx-yy-zz-nn]: ...` và chạy `node scripts/trace-specs.mjs`. |
| **Phân vùng sở hữu** | Tuyệt đối chỉ sửa file thuộc phân vùng `TVx` của mình (xem [AGENTS.md](AGENTS.md) mục 3 & 11). Cần sửa file dùng chung hoặc file của TV khác → dừng lại báo chủ sở hữu. |
| **Cấm thêm dependency** | Không thêm package mới vào `package.json` / `package-lock.json` khi chưa được TV1 duyệt. Biểu đồ Admin dùng **Tailwind CSS thuần**; E2E browser dùng driver ngoài qua `PLAYWRIGHT_MODULE`. |
| **Cấm Out-of-Scope** | Không tự thêm thanh toán online, vận chuyển, ký quỹ, chat, đánh giá/rating, đấu giá, AI gợi ý, CI/CD. |
| **Kỹ thuật & Bảo mật** | Next.js 16 App Router, TypeScript `strict` (cấm `any`, `@ts-ignore`, `console.log`, `dangerouslySetInnerHTML`). Prisma singleton `import { prisma } from "@/lib/prisma"` (cấm `new PrismaClient()`, cấm `$queryRaw`/`$executeRaw`, luôn `select` tường minh, không lộ `passwordHash`). |
| **API & State Machine** | Mọi route handler trả `{ data }` hoặc `{ error: { code, message } }` qua `ok/fail/handleApiError` trong `src/lib/api-response.ts`. Không hardcode chuỗi trạng thái/loại — luôn import từ `src/lib/constants.ts`. Comment tiếng Việt cho logic nghiệp vụ. |

---

## 2. Thứ tự phối hợp & Merge (Wave 0 → Wave 1 → Wave 2)

```text
Wave 0: TV2 (Schema, Constants, Shared Helpers, AGENTS.md, .env.example, .gitignore) ──▶ merge vào main
           │
           ▼ (Tất cả TV còn lại pull main + npx prisma db push && npx prisma generate && npx prisma db seed)
Wave 1: TV1 │ TV3 │ TV4 │ TV5 │ TV6 │ TV7 │ TV8   (làm song song trên nhánh feat/tvX-sprint3-...)
           │
           ▼
Wave 2: Đồng bộ kiểm tra ghép nối (TV4 ↔ TV5, TV4 ↔ TV3) + TV8 chạy E2E & Regression toàn hệ thống
```

1. **Wave 0 (TV2 làm & merge vào `main` trước tiên):**
   - Bổ sung 2 model `Notification` và `AdminAuditLog` vào `prisma/schema.prisma`.
   - Bổ sung hằng số `NOTIFICATION_TYPE`, `AUDIT_ACTION`, `AUDIT_TARGET_TYPE`, và cấu hình upload ảnh vào `src/lib/constants.ts`.
   - Tạo 2 helper dùng chung: `src/lib/notifications.ts` (`createNotification`, `createNotifications`) và `src/lib/audit-log.ts` (`recordAdminAudit`), đều hỗ trợ tham số `tx` tùy chọn để chạy an toàn bên trong `prisma.$transaction`.
   - Cập nhật bảng phân vùng Sprint 3 trong `AGENTS.md` (bổ sung vùng sở hữu `src/features/notification/**`, `src/app/api/notifications/**` cho TV5; `/compare` cho TV4; `src/lib/notifications.ts`, `src/lib/audit-log.ts` cho TV2).
   - Cập nhật `.gitignore` (bỏ qua ảnh upload người dùng trong `public/uploads/listings/*`, giữ lại `public/uploads/listings/.gitkeep`), cập nhật `.env.example` có `JWT_SECRET` mẫu dài ≥ 32 byte, cập nhật `prisma/seed.ts`.
2. **Wave 1 (7 thành viên còn lại làm song song):**
   - Sau khi Wave 0 merge vào `main`, từng thành viên chạy:
     ```powershell
     git checkout main
     git pull origin main
     npx prisma db push
     npx prisma generate
     npx prisma db seed
     git checkout -b feat/tvX-sprint3-<mo-ta>
     ```
   - Vì TV4 và TV5 làm song song, hai bên bám chính xác **Hợp đồng API ở Mục 4** (`GET /api/notifications`, `PATCH /api/notifications/[id]/read`, `PATCH /api/notifications/read-all`) và **URL ảnh ở Mục 4.4** (`imagesJson` chứa mảng đường dẫn `/uploads/listings/<uuid>.<ext>` hoặc `/images/...`).
3. **Wave 2 (Kiểm tra tích hợp & nghiệm thu):**
   - TV5 & TV4 kiểm tra chuông thông báo hoạt động với dữ liệu thật sau khi merge.
   - TV3 & TV4 kiểm tra ảnh upload hiển thị tốt trên trang chi tiết và Lightbox.
   - TV8 chạy toàn bộ Vitest + E2E browser `E2E-01`..`E2E-04`, chốt `docs/test-execution-report.md` và `docs/regression-checklist.md`.

---

## 3. Bảng phân công tổng thể cho 8 thành viên

| TV | Feature & UC mới | Trọng tâm công việc Sprint 3 | Nhánh Git | Vùng file mới / chính được sửa | Phụ thuộc |
|---|---|---|---|---|---|
| **TV1** | `F01` · `UC-F01-05` | Đổi mật khẩu (`PATCH /api/auth/password`, UI tại `/profile`, xóa cookie phiên yêu cầu đăng nhập lại); đồng bộ `agileplan.tsv`, `product-backlog.md`, `sprint-backlogs.md` từ `ceb72cb` lên `5b25e27` + Sprint 3. | `feat/tv1-sprint3-password-agile` | `src/app/api/auth/password/route.ts`, `src/features/auth/**`, `src/app/profile/**`, `tests/auth.test.ts`, `docs/agile/**`, `specs/001-auth/**` | — |
| **TV2** | `F02` · `UC-F02-05` | **Wave 0:** Thêm `Notification` & `AdminAuditLog` vào schema; `constants.ts`; `src/lib/notifications.ts`, `src/lib/audit-log.ts`; cập nhật `AGENTS.md`, `.gitignore`, `.env.example`, `seed.ts`, `erd.md`; đo & tối ưu hiệu năng truy vấn danh mục/tìm kiếm (WBS 2.2). | `feat/tv2-sprint3-foundation` | `prisma/**`, `src/lib/constants.ts`, `src/lib/notifications.ts`, `src/lib/audit-log.ts`, `src/features/catalog/**`, `tests/api-catalog.test.ts`, `AGENTS.md`, `.gitignore`, `.env.example`, `docs/diagrams/erd.md`, `specs/002-catalog/**` | Merge trước Wave 1 |
| **TV3** | `F03` · `UC-F03-05` | Upload ảnh trực tiếp (`POST /api/listings/upload`: `requireSeller`, kiểm tra MIME + magic bytes JPG/PNG/WebP, ≤ 5MB, tối đa 5 ảnh/tin, UUID filename); nâng cấp form tạo/sửa tin chọn nhiều ảnh, chọn ảnh bìa, xóa ảnh. | `feat/tv3-sprint3-image-upload` | `src/app/api/listings/upload/route.ts`, `src/features/listing/**`, `src/app/listings/create/**`, `src/app/seller/listings/**`, `tests/listing.test.ts`, `specs/003-listing/**` | Wave 0 (hằng số upload, `.gitignore`) |
| **TV4** | `F04` · `UC-F04-05`, `UC-F04-06` | So sánh cấu hình thiết bị từ `specsJson` (chọn tối đa 3 tin, thanh nổi, trang `/compare`); gắn `NotificationBell` lên `Navbar.tsx`; bổ sung Lightbox phóng to Gallery nhiều ảnh trên `/listings/[id]`. | `feat/tv4-sprint3-compare-notify-ui` | `src/features/discovery/**`, `src/components/layout/Navbar.tsx`, `src/components/ui/**`, `src/app/compare/**`, `src/app/listings/**`, `tests/discovery.test.ts`, `specs/004-discovery/**` | Wave 0; API contract TV5; URL ảnh TV3 |
| **TV5** | `F05` · `UC-F05-04` | Sở hữu API Thông báo cá nhân (`GET /api/notifications`, `PATCH .../read`, `PATCH .../read-all` + `tests/notification.test.ts`); phát thông báo khi gửi/hủy yêu cầu mua trong `src/features/purchase/**`. | `feat/tv5-sprint3-notifications` | `src/features/notification/**`, `src/app/api/notifications/**`, `src/features/purchase/**`, `tests/notification.test.ts`, `tests/purchase.test.ts`, `specs/005-purchase/**` | Wave 0 (`Notification`, `createNotification`) |
| **TV6** | `F06` · `UC-F06-04` | Phát thông báo cho toàn bộ luồng xử lý đơn & giao dịch (`accept`/`reject`, `confirm` 1 bên/2 bên, `COMPLETED`/`CANCELLED`); thêm lọc theo `type` và `status` ở `/transactions` & API; cập nhật `docs/demo-script.md`. | `feat/tv6-sprint3-txn-notify` | `src/features/transaction/**`, `src/app/api/transactions/**`, `src/app/transactions/**`, `src/app/my-transactions/**`, `tests/transaction.test.ts`, `docs/demo-script.md`, `specs/006-transaction/**` | Wave 0 (`createNotification`) |
| **TV7** | `F07` · `UC-F07-04` | Phát thông báo cho luồng Đề nghị trao đổi (`POST`, `accept` + auto-reject `PENDING` khác, `reject`, `cancel`); bổ sung test thông báo trong `tests/exchange.test.ts`; thêm Sequence Diagram Thông báo & Upload ảnh trong `docs/diagrams/sequence-diagram.md`. | `feat/tv7-sprint3-exchange-notify` | `src/features/exchange/**`, `src/app/api/exchange-offers/**`, `tests/exchange.test.ts`, `docs/diagrams/sequence-diagram.md`, `specs/007-exchange/**` | Wave 0 (`createNotification`) |
| **TV8** | `F08` · `UC-F08-05`, `UC-F08-06` | API & UI Admin Dashboard thống kê (`GET /api/admin/stats`) + Nhật ký kiểm duyệt (`GET /api/admin/audit-logs`); ghi `recordAdminAudit` + gửi `createNotification` ở mọi thao tác Admin; tự động hóa E2E `E2E-01`..`E2E-04` (Vitest + script browser ngoài); chốt báo cáo QA. | `feat/tv8-sprint3-admin-audit-e2e` | `src/features/admin/**`, `src/app/api/admin/**`, `src/app/admin/**`, `tests/report-admin.test.ts`, `tests/three-actors.test.ts`, `tests/e2e-sprint3.mjs`, `docs/test-execution-report.md`, `docs/regression-checklist.md`, `specs/008-admin-report/**` | Wave 0 (`AdminAuditLog`, `recordAdminAudit`, `createNotification`) |

---

## 4. Đặc tả hợp đồng giao tiếp dùng chung (API & Schema Contracts)

> Các nhánh song song **bắt buộc dùng đúng tên trường, URL và cấu trúc JSON dưới đây** để ghép nối không bị lệch.

### 4.1. Schema Prisma bổ sung (TV2 thực hiện ở Wave 0)

- **`Notification` (`@@map("notifications")`)**:
  - `id String @id @default(cuid())`
  - `userId String` (relation tới `User`, `onDelete: Cascade`)
  - `type String` (giá trị từ `NOTIFICATION_TYPE` trong `src/lib/constants.ts`)
  - `title String`
  - `message String`
  - `link String` (đường dẫn nội bộ bắt đầu bằng `/`, ví dụ `/transactions`, `/buyer/requests`, `/exchanges`, `/seller/listings`)
  - `isRead Boolean @default(false)`
  - `createdAt DateTime @default(now())`
  - Index: `@@index([userId, isRead, createdAt])`
- **`AdminAuditLog` (`@@map("admin_audit_logs")`)**:
  - `id String @id @default(cuid())`
  - `adminId String` (relation tới `User`)
  - `action String` (`AUDIT_ACTION`: `APPROVE_LISTING`, `REJECT_LISTING`, `RESOLVE_REPORT`, `DISMISS_REPORT`, `LOCK_USER`, `UNLOCK_USER`, `VERIFY_SHOP`, `UNVERIFY_SHOP`)
  - `targetType String` (`AUDIT_TARGET_TYPE`: `LISTING`, `REPORT`, `USER`, `SHOP`)
  - `targetId String`
  - `reason String?`
  - `metadataJson String?`
  - `createdAt DateTime @default(now())`
  - Index: `@@index([adminId, createdAt])`, `@@index([targetType, targetId])`

### 4.2. Chữ ký hàm Helper dùng chung (TV2 tạo ở `src/lib/`)

```ts
// src/lib/notifications.ts
export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
}
export async function createNotification(
  input: CreateNotificationInput,
  tx?: Prisma.TransactionClient,
): Promise<void>;
export async function createNotifications(
  inputs: CreateNotificationInput[],
  tx?: Prisma.TransactionClient,
): Promise<void>;

// src/lib/audit-log.ts
export interface RecordAdminAuditInput {
  adminId: string;
  action: AuditAction;
  targetType: AuditTargetType;
  targetId: string;
  reason?: string | null;
  metadata?: Record<string, unknown>;
}
export async function recordAdminAudit(
  input: RecordAdminAuditInput,
  tx?: Prisma.TransactionClient,
): Promise<void>;
```

### 4.3. Hợp đồng API Thông báo (TV5 làm API, TV4 dùng cho `NotificationBell`)

- **`GET /api/notifications?page=1&limit=10&unreadOnly=false`** (yêu cầu đăng nhập `requireUser`, trả `401` nếu chưa đăng nhập):
  - Response `200`:
    ```json
    {
      "data": {
        "items": [
          {
            "id": "...",
            "type": "PURCHASE_REQUEST_RECEIVED",
            "title": "Có yêu cầu mua mới",
            "message": "...",
            "link": "/transactions",
            "isRead": false,
            "createdAt": "2026-12-12T08:00:00.000Z"
          }
        ],
        "unreadCount": 3,
        "page": 1,
        "limit": 10,
        "total": 12
      }
    }
    ```
- **`PATCH /api/notifications/[id]/read`** (`requireUser`, chỉ chủ sở hữu thông báo được đánh dấu; thông báo của người khác trả `403`, không tồn tại trả `404`):
  - Response `200`: `{ "data": { "id": "...", "isRead": true } }`
- **`PATCH /api/notifications/read-all`** (`requireUser`):
  - Response `200`: `{ "data": { "updatedCount": 3 } }`

### 4.4. Hợp đồng API Upload ảnh & Đổi mật khẩu & Admin Stats

- **`POST /api/listings/upload`** (TV3): `requireSeller`, nhận `multipart/form-data` với field `file` hoặc `files` (tối đa 5 ảnh/lần, ≤ 5MB/ảnh, kiểm tra cả MIME + magic bytes JPG/PNG/WebP), lưu vào `public/uploads/listings/<uuid>.<ext>`.
  - Response `201`: `{ "data": { "urls": ["/uploads/listings/<uuid>.webp"] } }`
- **`PATCH /api/auth/password`** (TV1): `requireUser`, body `{ currentPassword, newPassword, confirmPassword }`, trả `400` nếu mật khẩu mới < 8 ký tự hoặc > 72 byte hoặc trùng mật khẩu cũ hoặc không khớp xác nhận; trả `401` nếu mật khẩu hiện tại sai; hash `bcryptjs` cost 10, xóa cookie phiên (`clearSessionCookie`) và trả `200 { "data": { "reloginRequired": true } }`.
- **`GET /api/admin/stats`** (TV8): `requireAdmin`, trả `{ "data": { "listingsByStatus": {...}, "transactionsByStatus": {...}, "reportsByStatus": {...}, "usersByStatus": {...}, "shops": { "total": 3, "verified": 2 } } }`.
- **`GET /api/admin/audit-logs?page=1&limit=20&action=...&targetType=...`** (TV8): `requireAdmin`, trả `{ "data": { "items": [...], "page": 1, "limit": 20, "total": 15 } }`.

---

## 5. Chi tiết công việc & Prompt mẫu copy-paste cho từng thành viên

> **Cách dùng:** Pull `main` mới nhất sau khi TV2 merge Wave 0, tạo nhánh cá nhân, mở AI Coding Agent (Antigravity / Cursor / Copilot / Claude Code...) và dán nguyên văn khối Prompt tương ứng bên dưới.

### TV1 — `F01`: Đổi mật khẩu & Đồng bộ hồ sơ Agile

- **Nhánh Git:** `feat/tv1-sprint3-password-agile`
- **Đầu ra chính:**
  1. Spec `UC-F01-05` trong `specs/001-auth/spec.md` & `specs/001-auth/tasks.md`.
  2. API `PATCH /api/auth/password` (`src/app/api/auth/password/route.ts`) + validation (`src/features/auth/password-validation.ts`).
  3. UI form đổi mật khẩu (`src/features/auth/components/ChangePasswordForm.tsx`) gắn vào trang `/profile` (`src/app/profile/page.tsx`), tự chuyển hướng về `/login` sau khi đổi mật khẩu thành công.
  4. Unit/Integration test trong `tests/auth.test.ts` (đủ happy path, sai mật khẩu cũ `401`, mật khẩu yếu/không khớp `400`, guest `401`, không lộ `passwordHash`).
  5. Đồng bộ tài liệu Agile (`agileplan.tsv`, `docs/agile/product-backlog.md`, `docs/agile/sprint-backlogs.md`) từ mốc `ceb72cb` lên `5b25e27` (cập nhật Done cho F03, thống kê `/profile`) và bổ sung kế hoạch Sprint 3.
- **Vùng cấm sửa:** Không sửa `prisma/schema.prisma`, `src/lib/constants.ts`, `src/app/layout.tsx`, hay code của TV2–TV8.

```text
Đọc .specify/memory/constitution.md, AGENTS.md, SPRINT-3-ASSIGNMENT.md, specs/001-auth/spec.md và specs/001-auth/tasks.md.
Bạn là TV1 (Auth & Hồ sơ / PM), tuyệt đối chỉ sửa các file thuộc phân vùng TV1 (`src/features/auth/**`, `src/app/api/auth/**`, `src/app/profile/**`, `specs/001-auth/**`, `tests/auth.test.ts`, `docs/agile/**`, `agileplan.tsv`). Không thêm dependency vào `package.json`, không dùng `any`, không để lộ `passwordHash`.

Thực hiện tuần tự các việc sau cho Sprint 3:
1. Cập nhật `specs/001-auth/spec.md` và `specs/001-auth/tasks.md` theo chuẩn 5 tầng (`UC-F01-05` — Đổi mật khẩu tài khoản: `US`, `AC`, `TC`).
2. Tạo `src/features/auth/password-validation.ts` kiểm tra `currentPassword`, `newPassword` (>= 8 ký tự, <= 72 byte UTF-8, khác mật khẩu cũ), `confirmPassword` (phải khớp `newPassword`).
3. Tạo API `src/app/api/auth/password/route.ts` (`PATCH /api/auth/password`): gọi `assertSameOrigin`, `requireUser`, kiểm tra `currentPassword` bằng `bcryptjs.compare` (sai trả `401 UNAUTHENTICATED`), hash `newPassword` với cost 10, cập nhật `passwordHash` trong DB, gọi `clearSessionCookie(response)` và trả `ok({ reloginRequired: true })` với `Cache-Control: no-store`.
4. Tạo `src/features/auth/components/ChangePasswordForm.tsx` và gắn vào `/profile` (`src/app/profile/page.tsx`): hiển thị 3 ô mật khẩu, báo lỗi rõ ràng, khi thành công thông báo và chuyển về `/login`.
5. Bổ sung các test case gắn mã `TC-F01-05-... [AC-F01-05-...]` vào `tests/auth.test.ts` (happy path đổi thành công + cookie bị xóa + đăng nhập mật khẩu mới được/mật khẩu cũ fail; sai mật khẩu hiện tại 401; validation 400; guest 401).
6. Cập nhật `agileplan.tsv`, `docs/agile/product-backlog.md`, `docs/agile/sprint-backlogs.md`: đồng bộ trạng thái Done cho F03 và thống kê `/profile` từ mốc `ceb72cb` lên `5b25e27`, đồng thời bổ sung hạng mục Sprint 3 theo `SPRINT-3-ASSIGNMENT.md`.
7. Cập nhật trạng thái TC trong `specs/001-auth/spec.md` sang `Pass`, chạy `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`. Báo cáo lại các file đã sửa và kết quả lệnh kiểm tra.
```

---

### TV2 — `F02`: Schema Nền tảng, Helpers dùng chung & Hiệu năng (Wave 0 — Merge trước)

- **Nhánh Git:** `feat/tv2-sprint3-foundation`
- **Đầu ra chính:**
  1. Spec `UC-F02-05` trong `specs/002-catalog/spec.md` & `specs/002-catalog/tasks.md`.
  2. Thêm `Notification` và `AdminAuditLog` vào `prisma/schema.prisma`, cập nhật relation trên `User` (nhưng **giữ nguyên** 10 bảng cũ không làm vỡ test cũ).
  3. Cập nhật `src/lib/constants.ts`: thêm `NOTIFICATION_TYPE`, `AUDIT_ACTION`, `AUDIT_TARGET_TYPE`, và cấu hình `LISTING_UPLOAD_CONFIG` (`MAX_FILES: 5`, `MAX_FILE_SIZE_BYTES: 5 * 1024 * 1024`, `ALLOWED_IMAGE_MIMES`).
  4. Tạo `src/lib/notifications.ts` (`createNotification`, `createNotifications` nhận `tx` tùy chọn) và `src/lib/audit-log.ts` (`recordAdminAudit` nhận `tx` tùy chọn).
  5. Cập nhật `AGENTS.md` (ghi nhận vùng Sprint 3 cho `src/features/notification/**`, `src/app/api/notifications/**`, `src/app/compare/**`, `src/lib/notifications.ts`, `src/lib/audit-log.ts`), `.gitignore` (ignore `public/uploads/listings/*` nhưng giữ `!.gitkeep`), tạo `public/uploads/listings/.gitkeep`, cập nhật `.env.example` với `JWT_SECRET` mẫu ≥ 32 byte, cập nhật `prisma/seed.ts` (thêm vài `Notification` mẫu idempotent).
  6. Cập nhật `docs/diagrams/erd.md` lên 12 bảng.
  7. Đo & tối ưu hiệu năng truy vấn danh mục/tìm kiếm (hoàn tất WBS `2.2` trong `src/features/catalog/queries.ts` hoặc index phù hợp), ghi lại số đo benchmark trước/sau vào `docs/srs/module-tv2-catalog.md` và viết test cho helper/catalog trong `tests/api-catalog.test.ts` & `tests/listing-state.test.ts`.
- **Vùng cấm sửa:** Không sửa API/UI thuộc TV1, TV3–TV8.

```text
Đọc .specify/memory/constitution.md, AGENTS.md, SPRINT-3-ASSIGNMENT.md, specs/002-catalog/spec.md và specs/002-catalog/tasks.md.
Bạn là TV2 (System / DB Architect), tuyệt đối chỉ sửa các file thuộc phân vùng TV2 (`prisma/**`, `src/lib/constants.ts`, `src/lib/notifications.ts`, `src/lib/audit-log.ts`, `src/features/catalog/**`, `tests/api-catalog.test.ts`, `tests/listing-state.test.ts`, `AGENTS.md`, `.gitignore`, `.env.example`, `public/uploads/listings/.gitkeep`, `docs/diagrams/erd.md`, `docs/srs/module-tv2-catalog.md`, `specs/002-catalog/**`). Không thêm dependency vào `package.json`, không dùng `any` hay `$queryRaw`.

Thực hiện Wave 0 cho Sprint 3:
1. Cập nhật `specs/002-catalog/spec.md` và `specs/002-catalog/tasks.md` thêm `UC-F02-05` (Nền tảng Thông báo, Nhật ký kiểm duyệt & Tối ưu truy vấn danh mục).
2. Thêm model `Notification` và `AdminAuditLog` đúng theo hợp đồng Mục 4.1 của `SPRINT-3-ASSIGNMENT.md` vào `prisma/schema.prisma`, cập nhật relation trên `User` và chạy `npx prisma db push && npx prisma generate`.
3. Cập nhật `src/lib/constants.ts`: bổ sung `NOTIFICATION_TYPE`, `AUDIT_ACTION`, `AUDIT_TARGET_TYPE` (+ type & type guards) và `LISTING_UPLOAD_CONFIG` (`MAX_FILES: 5`, `MAX_FILE_SIZE_BYTES: 5 * 1024 * 1024`, `ALLOWED_IMAGE_MIMES`).
4. Tạo `src/lib/notifications.ts` (`createNotification`, `createNotifications`) và `src/lib/audit-log.ts` (`recordAdminAudit`) đúng chữ ký ở Mục 4.2 của `SPRINT-3-ASSIGNMENT.md`, dùng `(tx ?? prisma)` để chạy được trong transaction và chỉ `select` trường cần thiết.
5. Cập nhật `.env.example` (`JWT_SECRET` mẫu >= 32 ký tự), `.gitignore` (thêm `public/uploads/listings/*` và `!public/uploads/listings/.gitkeep`), tạo `public/uploads/listings/.gitkeep`, cập nhật `AGENTS.md` (bổ sung phân vùng Sprint 3 cho `notification`, `audit-log`, `/compare`), cập nhật `prisma/seed.ts` (thêm notification mẫu idempotent) và `docs/diagrams/erd.md` (12 bảng).
6. Đo thời gian thực thi truy vấn `src/features/catalog/queries.ts` (và các index trên `Listing`/`Category`/`Brand`), tối ưu nếu cần (ví dụ chọn cột gọn hơn / gộp query song song), ghi kết quả đo vào `docs/srs/module-tv2-catalog.md` để chốt mục WBS 2.2.
7. Viết test Vitest gắn mã `TC-F02-05-... [AC-F02-05-...]` kiểm tra `createNotification`, `recordAdminAudit` và truy vấn catalog trong `tests/api-catalog.test.ts`.
8. Cập nhật trạng thái TC sang `Pass`, chạy `npx prisma db seed`, `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`.
```

---

### TV3 — `F03`: Upload ảnh trực tiếp & Gallery nhiều ảnh

- **Nhánh Git:** `feat/tv3-sprint3-image-upload`
- **Đầu ra chính:**
  1. Spec `UC-F03-05` trong `specs/003-listing/spec.md` & `specs/003-listing/tasks.md`.
  2. API `POST /api/listings/upload` (`src/app/api/listings/upload/route.ts`) + helper kiểm tra ảnh (`src/features/listing/upload.ts`): yêu cầu `requireSeller`, nhận `multipart/form-data`, giới hạn tối đa 5 ảnh/lần và ≤ 5MB/ảnh, kiểm tra cả `Content-Type` và **magic bytes** của file (`JPEG`, `PNG`, `WebP`), đổi tên thành `randomUUID() + ext`, lưu tại `public/uploads/listings/`, trả về mảng URL `/uploads/listings/...`.
  3. Cập nhật validation `imagesJson` trong `src/features/listing/validation.ts` (chấp nhận tối đa 5 ảnh, chỉ chấp nhận đường dẫn `/uploads/listings/...` hoặc `/images/...`, chống path traversal `..`).
  4. Nâng cấp form tạo/sửa tin (`src/features/listing/components/**`): chọn upload nhiều ảnh từ máy, xem preview, xóa ảnh, nút **"Đặt làm ảnh bìa"** (đẩy ảnh đó lên vị trí `imagesJson[0]`).
  5. Test Vitest trong `tests/listing.test.ts`: upload thành công JPG/PNG/WebP, từ chối file giả mạo magic bytes (`400`), từ chối vượt dung lượng/số lượng (`400`), từ chối `USER` thường (`403`), guest (`401`), đặt ảnh bìa ở vị trí đầu `imagesJson`.
- **Vùng cấm sửa:** Không sửa trang chi tiết `/listings/[id]` (của TV4), không sửa `constants.ts` (của TV2).

```text
Đọc .specify/memory/constitution.md, AGENTS.md, SPRINT-3-ASSIGNMENT.md, specs/003-listing/spec.md và specs/003-listing/tasks.md.
Bạn là TV3 (Đăng tin & Quản lý tin bán), tuyệt đối chỉ sửa các file thuộc phân vùng TV3 (`src/features/listing/**`, `src/app/api/listings/**`, `src/app/listings/create/**`, `src/app/seller/listings/**`, `src/app/my-listings/**`, `specs/003-listing/**`, `tests/listing.test.ts`). Không sửa `src/app/listings/[id]/**` (của TV4), không thêm dependency vào `package.json`, không dùng `any`.

Thực hiện các việc sau cho Sprint 3 (sau khi đã pull Wave 0 từ `main`):
1. Cập nhật `specs/003-listing/spec.md` và `specs/003-listing/tasks.md` thêm `UC-F03-05` (Upload ảnh trực tiếp & Quản lý gallery ảnh tin đăng).
2. Tạo `src/features/listing/upload.ts` dùng cấu hình `LISTING_UPLOAD_CONFIG` từ `@/lib/constants`: kiểm tra số lượng file (1..5), dung lượng (<= 5MB), kiểm tra cả MIME type lẫn magic bytes thực của file (JPEG `FF D8 FF`, PNG `89 50 4E 47`, WebP `RIFF....WEBP`), sinh tên file an toàn bằng `randomUUID()`, lưu bằng `fs/promises` vào `public/uploads/listings/` (chống path traversal).
3. Tạo API `src/app/api/listings/upload/route.ts` (`POST /api/listings/upload`): gọi `requireSeller`, xử lý `request.formData()`, trả `ok({ urls }, 201)`.
4. Cập nhật `src/features/listing/validation.ts` và `src/features/listing/service.ts` để validate `imagesJson` tối đa 5 URL hợp lệ (`/uploads/listings/...` hoặc `/images/...`), giữ nguyên quy tắc sửa nội dung/ảnh tin `ACTIVE`/`HIDDEN` phải quay về `PENDING`.
5. Nâng cấp form tạo/sửa tin trong `src/features/listing/components/` để người bán chọn nhiều ảnh từ máy, gọi `POST /api/listings/upload`, xem preview, xóa ảnh và nhấn "Đặt làm ảnh bìa" (đưa URL lên phần tử đầu tiên của `imagesJson`).
6. Viết test Vitest gắn mã `TC-F03-05-... [AC-F03-05-...]` trong `tests/listing.test.ts` (happy path upload & tạo tin nhiều ảnh, file giả mạo định dạng 400, quá 5MB/quá 5 ảnh 400, role USER 403, guest 401; nhớ dọn file test đã tạo trong `afterAll`).
7. Cập nhật trạng thái TC trong `specs/003-listing/spec.md` sang `Pass`, chạy `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`.
```

---

### TV4 — `F04`: So sánh cấu hình, Chuông thông báo Navbar & Lightbox Gallery

- **Nhánh Git:** `feat/tv4-sprint3-compare-notify-ui`
- **Đầu ra chính:**
  1. Spec `UC-F04-05` (So sánh cấu hình `specsJson`) và `UC-F04-06` (Chuông thông báo Navbar & Lightbox ảnh) trong `specs/004-discovery/spec.md` & `specs/004-discovery/tasks.md`.
  2. **So sánh thiết bị (`src/features/discovery/**`, `src/app/compare/page.tsx`):**
     - Nút `+ So sánh` trên `ListingCard` và trang chi tiết `/listings/[id]` (lưu danh sách tối đa 3 ID `ACTIVE` vào `localStorage` kèm thanh nổi `CompareBar` ở cuối trang).
     - Trang `/compare?ids=id1,id2,id3` (Server Component / query Prisma chỉ lấy tin `ACTIVE`, parse `specsJson` an toàn, tổng hợp toàn bộ khóa thông số thành bảng so sánh cạnh nhau, làm nổi bật hàng khác biệt, hiện giá, tình trạng, hỗ trợ trao đổi, nút bỏ chọn).
  3. **Chuông thông báo trên `Navbar.tsx` (`src/components/layout/NotificationBell.tsx`):**
     - Gắn cho user đã đăng nhập, gọi `GET /api/notifications?page=1&limit=8` (đúng contract Mục 4.3), hiển thị badge số chưa đọc, dropdown danh sách, click 1 dòng gọi `PATCH /api/notifications/[id]/read` rồi chuyển tới `item.link`, nút **"Đánh dấu tất cả đã đọc"** gọi `PATCH /api/notifications/read-all`.
  4. **Gallery & Lightbox trên `/listings/[id]`:**
     - Cho phép chuyển ảnh qua thumbnail từ `imagesJson`, bấm vào ảnh chính để mở Modal Lightbox phóng to (phím `Esc` đóng, mũi tên trái/phải chuyển ảnh).
  5. Test Vitest trong `tests/discovery.test.ts` (hàm gộp/chuẩn hóa `specsJson` so sánh 2–3 tin, giới hạn tối đa 3 tin, bỏ qua tin không `ACTIVE`, parse lỗi JSON an toàn).
- **Vùng cấm sửa:** Không tạo API trong `/api/notifications/**` (của TV5) hay `/api/listings/upload` (của TV3).

```text
Đọc .specify/memory/constitution.md, AGENTS.md, SPRINT-3-ASSIGNMENT.md, specs/004-discovery/spec.md và specs/004-discovery/tasks.md.
Bạn là TV4 (UI/UX & Discovery), tuyệt đối chỉ sửa các file thuộc phân vùng TV4 (`src/features/discovery/**`, `src/components/layout/**`, `src/components/ui/**`, `src/app/page.tsx`, `src/app/listings/page.tsx`, `src/app/listings/[id]/**`, `src/app/compare/**`, `specs/004-discovery/**`, `tests/discovery.test.ts`). Không tự viết API `/api/notifications/**` (dùng đúng contract ở Mục 4.3 của `SPRINT-3-ASSIGNMENT.md`), không sửa `src/app/api/listings/**`, không thêm dependency vào `package.json`, không dùng `any`.

Thực hiện các việc sau cho Sprint 3 (sau khi đã pull Wave 0 từ `main`):
1. Cập nhật `specs/004-discovery/spec.md` và `specs/004-discovery/tasks.md` thêm `UC-F04-05` (So sánh cấu hình thiết bị `specsJson`) và `UC-F04-06` (Chuông thông báo trên Navbar & Lightbox thư viện ảnh).
2. Xây dựng luồng So sánh thiết bị:
   - Helper `src/features/discovery/compare.ts` (chuẩn hóa danh sách ID tối đa 3 tin, hàm `buildComparisonMatrix` gộp các key của `specsJson` và đánh dấu dòng có giá trị khác nhau; chịu lỗi nếu `specsJson` null/hỏng).
   - Nút chọn so sánh trên `ListingCard` và `/listings/[id]` + thanh nổi `CompareBar` (chọn tối đa 3 tin, nếu chọn tin thứ 4 báo thông báo rõ ràng, nút chuyển sang `/compare?ids=...`).
   - Tạo trang `src/app/compare/page.tsx`: đọc `searchParams.ids`, truy vấn Prisma chỉ các tin `ACTIVE` (kèm category, brand, shop/seller, không lộ `passwordHash`), hiển thị bảng so sánh cạnh nhau: ảnh bìa, giá, tình trạng, hỗ trợ trao đổi, Shop/người bán và toàn bộ thông số `specsJson`.
3. Tạo `src/components/layout/NotificationBell.tsx` và gắn vào `Navbar.tsx` khi user đã đăng nhập: gọi `GET /api/notifications?page=1&limit=8`, hiện badge chưa đọc, mở dropdown xem danh sách, click item gọi `PATCH /api/notifications/[id]/read` rồi `router.push(item.link)`, nút "Đánh dấu tất cả đã đọc" gọi `PATCH /api/notifications/read-all`.
4. Nâng cấp gallery ảnh trên `/listings/[id]`: hiển thị danh sách thumbnail từ `imagesJson`, đổi ảnh chính khi bấm thumbnail và mở Lightbox phóng to (hỗ trợ đóng bằng `Esc`, chuyển ảnh trước/sau).
5. Viết test Vitest gắn mã `TC-F04-05-...` và `TC-F04-06-...` trong `tests/discovery.test.ts` kiểm tra logic so sánh `specsJson` (2-3 tin, giới hạn 3, lọc tin không `ACTIVE`, JSON không hợp lệ).
6. Cập nhật trạng thái TC trong `specs/004-discovery/spec.md` sang `Pass`, chạy `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`.
```

---

### TV5 — `F05`: API Thông báo cá nhân & Thông báo Yêu cầu mua

- **Nhánh Git:** `feat/tv5-sprint3-notifications`
- **Đầu ra chính:**
  1. Spec `UC-F05-04` trong `specs/005-purchase/spec.md` & `specs/005-purchase/tasks.md`.
  2. Module API Thông báo cá nhân (bám đúng contract Mục 4.3):
     - `src/features/notification/service.ts` & `src/features/notification/errors.ts`.
     - `src/app/api/notifications/route.ts` (`GET /api/notifications`: phân trang `page`/`limit`, lọc `unreadOnly`, trả kèm `unreadCount`).
     - `src/app/api/notifications/[id]/read/route.ts` (`PATCH` đánh dấu đã đọc 1 thông báo, kiểm tra chính chủ `403`, không tồn tại `404`).
     - `src/app/api/notifications/read-all/route.ts` (`PATCH` đánh dấu tất cả thông báo của user hiện tại đã đọc).
  3. Tích hợp `createNotification` vào `src/features/purchase/service.ts`:
     - Khi buyer tạo `PurchaseRequest`: tạo thông báo `PURCHASE_REQUEST_RECEIVED` cho `sellerId` (`link: "/transactions"`).
     - Khi buyer hủy `PurchaseRequest`: tạo thông báo `PURCHASE_REQUEST_CANCELLED` cho `sellerId` (`link: "/transactions"`).
  4. Test Vitest: tạo `tests/notification.test.ts` (đủ test GET/unreadOnly/unreadCount, đánh dấu đọc 1 tin, đánh dấu đọc tin người khác bị `403`, không tồn tại `404`, read-all, guest `401`) và bổ sung kiểm chứng sinh thông báo vào `tests/purchase.test.ts`.
- **Vùng cấm sửa:** Không sửa `Navbar.tsx` (của TV4), `src/lib/notifications.ts` (của TV2), hay `src/features/transaction/**` (của TV6).

```text
Đọc .specify/memory/constitution.md, AGENTS.md, SPRINT-3-ASSIGNMENT.md, specs/005-purchase/spec.md và specs/005-purchase/tasks.md.
Bạn là TV5 (Yêu cầu mua & API Thông báo), tuyệt đối chỉ sửa các file thuộc phân vùng TV5 (`src/features/notification/**`, `src/app/api/notifications/**`, `src/features/purchase/**`, `src/app/api/purchase-requests/route.ts`, `src/app/api/purchase-requests/[id]/cancel/**`, `tests/notification.test.ts`, `tests/purchase.test.ts`, `specs/005-purchase/**`). Không sửa `Navbar.tsx` (của TV4) hay `src/lib/notifications.ts` (của TV2), không thêm dependency vào `package.json`, không dùng `any`.

Thực hiện các việc sau cho Sprint 3 (sau khi đã pull Wave 0 từ `main`):
1. Cập nhật `specs/005-purchase/spec.md` và `specs/005-purchase/tasks.md` thêm `UC-F05-04` (Quản lý thông báo cá nhân & Thông báo yêu cầu mua).
2. Xây dựng `src/features/notification/service.ts` và 3 route handlers theo đúng API contract Mục 4.3 của `SPRINT-3-ASSIGNMENT.md`:
   - `GET /api/notifications`: dùng `requireUser`, `getPagination`, hỗ trợ `?unreadOnly=true`, trả `{ items, unreadCount, page, limit, total }`.
   - `PATCH /api/notifications/[id]/read`: dùng `requireUser`, không tồn tại trả `404 NOT_FOUND`, không phải của user hiện tại trả `403 FORBIDDEN`, cập nhật `isRead = true`.
   - `PATCH /api/notifications/read-all`: dùng `requireUser`, cập nhật tất cả thông báo chưa đọc của user hiện tại và trả `{ updatedCount }`.
3. Tích hợp `createNotification` (import từ `@/lib/notifications`) vào `src/features/purchase/service.ts`:
   - Khi tạo `PurchaseRequest` thành công: gửi `NOTIFICATION_TYPE.PURCHASE_REQUEST_RECEIVED` cho chủ tin (`sellerId`), `link: "/transactions"`.
   - Khi buyer hủy `PurchaseRequest`: gửi `NOTIFICATION_TYPE.PURCHASE_REQUEST_CANCELLED` cho chủ tin (`sellerId`), `link: "/transactions"`.
4. Tạo `tests/notification.test.ts` (ít nhất 6 TC: GET danh sách + unreadCount, unreadOnly, đánh dấu đọc 1 thông báo, đánh dấu thông báo người khác 403, ID không tồn tại 404, read-all, guest 401) và cập nhật `tests/purchase.test.ts` kiểm chứng bản ghi `Notification` được tạo đúng khi gửi/hủy yêu cầu mua. Gắn đủ mã `TC-F05-04-... [AC-F05-04-...]`.
5. Cập nhật trạng thái TC trong `specs/005-purchase/spec.md` sang `Pass`, chạy `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`.
```

---

### TV6 — `F06`: Thông báo Giao dịch, Bộ lọc Lịch sử & Kịch bản Demo

- **Nhánh Git:** `feat/tv6-sprint3-txn-notify`
- **Đầu ra chính:**
  1. Spec `UC-F06-04` trong `specs/006-transaction/spec.md` & `specs/006-transaction/tasks.md`.
  2. Tích hợp `createNotification` / `createNotifications` (truyền `tx` trong `prisma.$transaction`) vào `src/features/transaction/service.ts`:
     - `acceptPurchaseRequest`: báo buyer `PURCHASE_REQUEST_ACCEPTED` (`link: "/transactions"`), đồng thời nếu có các yêu cầu `PENDING` khác bị từ chối tự động trên cùng tin thì báo `PURCHASE_REQUEST_REJECTED` cho các buyer đó (`link: "/buyer/requests"`).
     - `rejectPurchaseRequest`: báo buyer `PURCHASE_REQUEST_REJECTED` (`link: "/buyer/requests"`).
     - `confirmTransaction`: nếu mới 1 bên xác nhận → báo bên còn lại `TRANSACTION_CONFIRMED_BY_PARTNER`; nếu cả 2 bên đã xác nhận (`COMPLETED`) → báo cả `buyerId` và `sellerId` với `TRANSACTION_COMPLETED` (`link: "/transactions"`).
     - `cancelTransaction`: báo bên còn lại `TRANSACTION_CANCELLED` (`link: "/transactions"`).
  3. Bổ sung bộ lọc theo `type` (`PURCHASE` / `EXCHANGE`) và `status` (`IN_PROGRESS` / `COMPLETED` / `CANCELLED`) trên `GET /api/transactions` và UI `/transactions` (cùng `/my-transactions`).
  4. Bổ sung test thông báo & bộ lọc giao dịch vào `tests/transaction.test.ts`, và cập nhật `docs/demo-script.md` cho phần demo các tính năng mới Sprint 3.
- **Vùng cấm sửa:** Không sửa `src/features/purchase/**` (của TV5) hay `src/features/exchange/**` (của TV7).

```text
Đọc .specify/memory/constitution.md, AGENTS.md, SPRINT-3-ASSIGNMENT.md, specs/006-transaction/spec.md và specs/006-transaction/tasks.md.
Bạn là TV6 (Xử lý đơn & Giao dịch), tuyệt đối chỉ sửa các file thuộc phân vùng TV6 (`src/features/transaction/**`, `src/app/api/transactions/**`, `src/app/transactions/**`, `src/app/my-transactions/**`, `src/app/api/purchase-requests/[id]/accept/**`, `src/app/api/purchase-requests/[id]/reject/**`, `docs/demo-script.md`, `specs/006-transaction/**`, `tests/transaction.test.ts`). Không thêm dependency vào `package.json`, không dùng `any`.

Thực hiện các việc sau cho Sprint 3 (sau khi đã pull Wave 0 từ `main`):
1. Cập nhật `specs/006-transaction/spec.md` và `specs/006-transaction/tasks.md` thêm `UC-F06-04` (Thông báo trạng thái giao dịch & Lọc lịch sử giao dịch).
2. Tích hợp `createNotification` / `createNotifications` (từ `@/lib/notifications`, truyền `tx` bên trong `prisma.$transaction`) vào `src/features/transaction/service.ts`:
   - Khi seller chấp nhận yêu cầu mua: gửi `PURCHASE_REQUEST_ACCEPTED` cho buyer được chọn (`link: "/transactions"`), và gửi `PURCHASE_REQUEST_REJECTED` cho các buyer khác có yêu cầu `PENDING` bị tự động từ chối (`link: "/buyer/requests"`).
   - Khi seller từ chối yêu cầu mua: gửi `PURCHASE_REQUEST_REJECTED` cho buyer (`link: "/buyer/requests"`).
   - Khi 1 bên gọi confirm giao dịch: nếu mới 1 cờ xác nhận → gửi `TRANSACTION_CONFIRMED_BY_PARTNER` cho đối phương; nếu cả 2 bên đã xác nhận (`COMPLETED`) → gửi `TRANSACTION_COMPLETED` cho cả `buyerId` và `sellerId` (`link: "/transactions"`).
   - Khi 1 bên hủy giao dịch (`CANCELLED`): gửi `TRANSACTION_CANCELLED` cho bên còn lại (`link: "/transactions"`).
3. Bổ sung bộ lọc `?type=PURCHASE|EXCHANGE` và `?status=IN_PROGRESS|COMPLETED|CANCELLED` cho API `GET /api/transactions` và UI `/transactions` (kiểm tra hợp lệ bằng `isTransactionType`/`isTransactionStatus` từ `@/lib/constants`).
4. Bổ sung test case gắn mã `TC-F06-04-... [AC-F06-04-...]` vào `tests/transaction.test.ts` (kiểm tra thông báo khi accept/auto-reject/reject/confirm 1 bên/completed/cancelled và lọc giao dịch).
5. Cập nhật `docs/demo-script.md` bổ sung bước trình diễn thông báo, upload ảnh, so sánh cấu hình, đổi mật khẩu và nhật ký Admin cho Sprint 3.
6. Cập nhật trạng thái TC trong `specs/006-transaction/spec.md` sang `Pass`, chạy `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`.
```

---

### TV7 — `F07`: Thông báo Trao đổi thiết bị & Sequence Diagram bổ sung

- **Nhánh Git:** `feat/tv7-sprint3-exchange-notify`
- **Đầu ra chính:**
  1. Spec `UC-F07-04` trong `specs/007-exchange/spec.md` & `specs/007-exchange/tasks.md`.
  2. Tích hợp `createNotification` / `createNotifications` (truyền `tx` trong `prisma.$transaction`) vào `src/features/exchange/service.ts`:
     - `createExchangeOffer`: gửi `EXCHANGE_OFFER_RECEIVED` cho `receiverId` (`link: "/exchanges"`).
     - `acceptExchangeOffer`: gửi `EXCHANGE_OFFER_ACCEPTED` cho `proposerId` (`link: "/transactions"`), đồng thời gửi `EXCHANGE_OFFER_REJECTED` cho các proposer có `ExchangeOffer` `PENDING` khác trên 2 thiết bị bị từ chối tự động (`link: "/exchanges"`), và `PURCHASE_REQUEST_REJECTED` cho các buyer có `PurchaseRequest` `PENDING` bị từ chối tự động (`link: "/buyer/requests"`).
     - `rejectExchangeOffer`: gửi `EXCHANGE_OFFER_REJECTED` cho `proposerId` (`link: "/exchanges"`).
     - `cancelExchangeOffer`: gửi `EXCHANGE_OFFER_CANCELLED` cho `receiverId` (`link: "/exchanges"`).
  3. Bổ sung test kiểm tra tạo thông báo đúng cho mọi nhánh trao đổi vào `tests/exchange.test.ts`.
  4. Cập nhật `docs/diagrams/sequence-diagram.md`: bổ sung Sequence Diagram cho luồng **Thông báo trong ứng dụng** và **Upload ảnh tin đăng**.
- **Vùng cấm sửa:** Không sửa `src/features/transaction/**` (của TV6) hay `src/lib/notifications.ts` (của TV2).

```text
Đọc .specify/memory/constitution.md, AGENTS.md, SPRINT-3-ASSIGNMENT.md, specs/007-exchange/spec.md và specs/007-exchange/tasks.md.
Bạn là TV7 (Đề nghị Trao đổi), tuyệt đối chỉ sửa các file thuộc phân vùng TV7 (`src/features/exchange/**`, `src/app/api/exchange-offers/**`, `src/app/exchanges/**`, `src/app/exchange/**`, `docs/diagrams/sequence-diagram.md`, `specs/007-exchange/**`, `tests/exchange.test.ts`). Không thêm dependency vào `package.json`, không dùng `any`.

Thực hiện các việc sau cho Sprint 3 (sau khi đã pull Wave 0 từ `main`):
1. Cập nhật `specs/007-exchange/spec.md` và `specs/007-exchange/tasks.md` thêm `UC-F07-04` (Thông báo tự động trong vòng đời đề nghị trao đổi).
2. Tích hợp `createNotification` / `createNotifications` (import từ `@/lib/notifications`, truyền `tx` bên trong `prisma.$transaction`) vào `src/features/exchange/service.ts`:
   - Gửi đề nghị mới: báo `EXCHANGE_OFFER_RECEIVED` cho `receiverId` (`link: "/exchanges"`).
   - Chấp nhận đề nghị: báo `EXCHANGE_OFFER_ACCEPTED` cho `proposerId` (`link: "/transactions"`), báo `EXCHANGE_OFFER_REJECTED` cho các `proposerId` có `ExchangeOffer` `PENDING` khác trên 2 thiết bị bị tự động từ chối (`link: "/exchanges"`), và báo `PURCHASE_REQUEST_REJECTED` cho các `buyerId` có `PurchaseRequest` `PENDING` trên 2 thiết bị bị tự động từ chối (`link: "/buyer/requests"`).
   - Từ chối đề nghị: báo `EXCHANGE_OFFER_REJECTED` cho `proposerId` (`link: "/exchanges"`).
   - Hủy đề nghị: báo `EXCHANGE_OFFER_CANCELLED` cho `receiverId` (`link: "/exchanges"`).
3. Bổ sung các test case gắn mã `TC-F07-04-... [AC-F07-04-...]` vào `tests/exchange.test.ts` kiểm tra đủ thông báo phát sinh ở cả 4 hành động (gửi, chấp nhận kèm auto-reject, từ chối, hủy).
4. Bổ sung 2 sơ đồ Mermaid mới vào `docs/diagrams/sequence-diagram.md`: (a) Luồng phát và đọc Thông báo trong ứng dụng, (b) Luồng Upload ảnh trực tiếp và lưu gallery tin đăng.
5. Cập nhật trạng thái TC trong `specs/007-exchange/spec.md` sang `Pass`, chạy `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`.
```

---

### TV8 — `F08`: Admin Dashboard Thống kê, Nhật ký Kiểm duyệt & Tự động hóa E2E

- **Nhánh Git:** `feat/tv8-sprint3-admin-audit-e2e`
- **Đầu ra chính:**
  1. Spec `UC-F08-05` (Thống kê Admin & Nhật ký kiểm duyệt) và `UC-F08-06` (Tự động hóa E2E `E2E-01`..`E2E-04`) trong `specs/008-admin-report/spec.md` & `specs/008-admin-report/tasks.md`.
  2. **API mới (`requireAdmin`):**
     - `GET /api/admin/stats` (`src/app/api/admin/stats/route.ts`): thống kê số lượng `Listing` theo status, `Transaction` theo status (`COMPLETED`/`CANCELLED`/`IN_PROGRESS`), `Report` theo status, `User` theo status, `Shop` tổng & đã xác minh.
     - `GET /api/admin/audit-logs` (`src/app/api/admin/audit-logs/route.ts`): phân trang + lọc theo `action`, `targetType`, trả kèm thông tin `admin` (`id`, `email`, `fullName`, tuyệt đối không lộ `passwordHash`).
  3. **Ghi `recordAdminAudit` + phát `createNotification` ở mọi thao tác Admin:**
     - Duyệt / từ chối tin (`src/features/admin/service.ts`): ghi audit log + gửi `LISTING_APPROVED` / `LISTING_REJECTED` cho `sellerId` (`link: "/seller/listings"`).
     - Xử lý báo cáo (`RESOLVED`/`DISMISSED`, có hoặc không `rejectListing`): ghi audit log + nếu gỡ tin thì gửi `LISTING_REJECTED` cho chủ tin (`link: "/seller/listings"`).
     - Khóa / mở khóa tài khoản: ghi audit log + gửi `ACCOUNT_STATUS_CHANGED` cho user (`link: "/profile"`).
     - Xác minh / gỡ xác minh Shop (`src/app/api/admin/shops/[id]/verify/route.ts`): ghi audit log + gửi `SHOP_VERIFICATION_CHANGED` cho chủ Shop (`link: "/seller/shop"`).
  4. **UI `/admin` (`src/features/admin/components/**`):**
     - Hiển thị các thẻ KPI & biểu đồ thanh ngang bằng **Tailwind CSS thuần** (không cài thư viện chart ngoài).
     - Thêm tab **"Nhật ký kiểm duyệt"** hiển thị bảng `AdminAuditLog` có lọc theo hành động & phân trang.
  5. **Tự động hóa E2E `E2E-01`..`E2E-04`:**
     - Mở rộng `tests/three-actors.test.ts` (Vitest) kiểm chứng đủ 4 luồng `E2E-01`..`E2E-04` theo `docs/testing/test-scenarios.md` (bao gồm cả thông báo & audit log).
     - Tạo script E2E trình duyệt `tests/e2e-sprint3.mjs` (import động `process.env.PLAYWRIGHT_MODULE || "playwright-core"` giống `src/features/listing/browser-sprint2-check.mjs`, **không** thêm vào `package.json`).
  6. Bổ sung test trong `tests/report-admin.test.ts`, cập nhật `docs/srs/test-plan.md`, `docs/test-execution-report.md`, `docs/regression-checklist.md`.
- **Vùng cấm sửa:** Không sửa `package.json`, `prisma/schema.prisma`, `src/lib/audit-log.ts` (của TV2).

```text
Đọc .specify/memory/constitution.md, AGENTS.md, SPRINT-3-ASSIGNMENT.md, docs/testing/test-scenarios.md, specs/008-admin-report/spec.md và specs/008-admin-report/tasks.md.
Bạn là TV8 (Báo cáo, Admin & QA/Test Lead), tuyệt đối chỉ sửa các file thuộc phân vùng TV8 (`src/features/report/**`, `src/features/admin/**`, `src/app/api/reports/**`, `src/app/api/admin/**`, `src/app/admin/**`, `tests/report-admin.test.ts`, `tests/three-actors.test.ts`, `tests/e2e-sprint3.mjs`, `docs/srs/test-plan.md`, `docs/test-execution-report.md`, `docs/regression-checklist.md`, `specs/008-admin-report/**`). Không thêm dependency vào `package.json`, không dùng `any`, không dùng `$queryRaw`.

Thực hiện các việc sau cho Sprint 3 (sau khi đã pull Wave 0 từ `main`):
1. Cập nhật `specs/008-admin-report/spec.md` và `specs/008-admin-report/tasks.md` thêm `UC-F08-05` (Thống kê tổng quan & Nhật ký kiểm duyệt Admin) và `UC-F08-06` (Tự động hóa kiểm thử E2E `E2E-01`..`E2E-04`).
2. Tạo API `GET /api/admin/stats` (`src/app/api/admin/stats/route.ts`) và `GET /api/admin/audit-logs` (`src/app/api/admin/audit-logs/route.ts`), đều bảo vệ bằng `requireAdmin`, dùng helper `ok`/`handleApiError`/`getPagination`, trả đúng cấu trúc Mục 4.4 của `SPRINT-3-ASSIGNMENT.md`.
3. Tích hợp `recordAdminAudit` (`@/lib/audit-log`) và `createNotification` (`@/lib/notifications`) vào toàn bộ thao tác Admin trong `src/features/admin/service.ts` và `src/app/api/admin/shops/[id]/verify/route.ts` (duyệt/từ chối tin, xử lý báo cáo, khóa/mở user, xác minh Shop; truyền `tx` khi chạy trong `prisma.$transaction`).
4. Nâng cấp giao diện `/admin`:
   - Hiển thị các thẻ KPI tổng quan và biểu đồ tỷ lệ trạng thái (tin đăng, giao dịch, báo cáo) bằng Tailwind CSS thuần.
   - Bổ sung tab "Nhật ký kiểm duyệt" gọi `/api/admin/audit-logs`, hỗ trợ lọc theo hành động và phân trang.
5. Bổ sung test Vitest gắn mã `TC-F08-05-... [AC-F08-05-...]` vào `tests/report-admin.test.ts` (stats + audit logs + phân quyền 401/403 + kiểm tra bản ghi audit được tạo sau thao tác Admin).
6. Mở rộng `tests/three-actors.test.ts` phủ đủ 4 kịch bản `E2E-01`..`E2E-04` trong `docs/testing/test-scenarios.md` (gắn mã rõ ràng), và tạo `tests/e2e-sprint3.mjs` dùng `PLAYWRIGHT_MODULE || "playwright-core"` theo mẫu `src/features/listing/browser-sprint2-check.mjs` để chạy kiểm thử giao diện E2E trên trình duyệt khi cần demo.
7. Cập nhật `docs/srs/test-plan.md`, `docs/test-execution-report.md`, `docs/regression-checklist.md` và đổi trạng thái TC trong `specs/008-admin-report/spec.md` sang `Pass`. Chạy `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`.
```

---

## 6. Quy trình Git & Checklist Definition of Done (DoD) trước khi mở PR

### 6.1. Quy trình Git chuẩn

```powershell
git checkout main
git pull origin main
git checkout -b feat/tvX-sprint3-<mo-ta>
# ... triển khai Spec -> Code -> Test ...
npm run check
npm run build
node scripts/trace-specs.mjs
git add .
git commit -m "feat(<module>): <mo-ta-ngan> [TVx]"
git push origin feat/tvX-sprint3-<mo-ta>
```

- Mở Pull Request vào `main`, nhờ **≥ 1 thành viên khác** review và merge bằng **"Create a merge commit"** (**KHÔNG** Squash, **KHÔNG** push trực tiếp lên `main`).

### 6.2. Checklist Definition of Done (DoD)

- [ ] Chỉ sửa file nằm trong **phân vùng sở hữu** của mình (theo `AGENTS.md`).
- [ ] Không thêm dependency ngoài vào `package.json` khi chưa có sự đồng ý của TV1.
- [ ] Không có `any`, `@ts-ignore`, `console.log`, `new PrismaClient()`, `$queryRaw`, không lộ `passwordHash`, không hardcode chuỗi trạng thái.
- [ ] Đã cập nhật Spec (`F → UC → US → AC → TC`), gắn đủ mã `TC-... [AC-...]` trong Vitest và cập nhật trạng thái TC sang `Pass`.
- [ ] `npm run check` (typecheck + toàn bộ Vitest), `npm run build` và `node scripts/trace-specs.mjs` đều chạy xanh không lỗi.
- [ ] Đã chạy thử tay luồng mới trên `npm run dev` và đính kèm ảnh chụp minh chứng vào PR (nếu có UI mới).
