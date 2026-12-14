# SRS — Module Base Setup & Danh mục (TV2)

**Phiên bản:** 3.0 · **Ngày:** Sprint 3 (Wave 0) · **Người viết:** TV2 (System / DB Architect)

---

## 1. MỤC TIÊU

Cung cấp nền tảng kỹ thuật dùng chung cho 8 thành viên (khung dự án, schema CSDL,
dữ liệu mẫu, quy ước API, state machine) và cung cấp dữ liệu **Danh mục** /
**Thương hiệu** cho toàn bộ hệ thống.

Module này **không có giao diện người dùng riêng** ở thời điểm hiện tại — dữ liệu
được hiển thị trong module Khám phá (TV4) và form Đăng tin (TV3).

---

## 2. ACTOR LIÊN QUAN

| Actor | Tương tác |
|---|---|
| Guest | Xem danh mục/thương hiệu qua bộ lọc tìm kiếm |
| Registered User | Chọn danh mục/thương hiệu khi tạo tin |
| Admin | (Sprint sau) thêm/sửa danh mục, thương hiệu |
| Developer (8 TV) | Dùng schema, constants, state machine, format API |

---

## 3. USE CASE

### UC-CAT-01 — Lấy danh sách danh mục

- **Actor:** Guest, User, Admin
- **Tiền điều kiện:** DB đã được `db push` + `db seed`
- **Luồng chính:**
  1. Client gọi `GET /api/categories`
  2. Hệ thống truy vấn bảng `categories`, đếm số tin đăng mỗi danh mục
  3. Trả về `{ data: [{ id, name, slug, description, icon, listingCount }] }`
- **Luồng ngoại lệ:**
  - E1: Lỗi kết nối CSDL → `500 { error: { code: "INTERNAL_ERROR" } }`
  - E2: Danh sách rỗng → `200 { data: [] }` (không coi là lỗi)
- **Hậu điều kiện:** Không thay đổi dữ liệu

### UC-CAT-02 — Lấy danh sách thương hiệu

- **Actor:** Guest, User, Admin
- **Luồng chính:** `GET /api/brands` → `{ data: [{ id, name, slug, logoUrl, listingCount }] }`
- **Luồng ngoại lệ:** như UC-CAT-01

### UC-CAT-03 — Quy tắc chuyển trạng thái dùng chung

- **Actor:** Backend của TV3, TV5, TV6, TV7, TV8
- **Luồng chính:**
  1. Service lấy trạng thái hiện tại của entity
  2. Gọi `canTransitionX(from, to)` trong `src/lib/listing-state.ts`
  3. Nếu hợp lệ → cập nhật DB; nếu không → ném lỗi
- **Luồng ngoại lệ:** Chuyển trạng thái sai → `400 VALIDATION_ERROR`

---

## 4. YÊU CẦU CHỨC NĂNG

| Mã | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-2.01 | Hệ thống có đủ 12 bảng: User, Category, Brand, Listing, PurchaseRequest, ExchangeOffer, Transaction, Report, CartItem, Shop, Notification, AdminAuditLog | Bắt buộc |
| FR-2.02 | `GET /api/categories` trả danh mục + số tin đăng | Bắt buộc |
| FR-2.03 | `GET /api/brands` trả thương hiệu + số tin đăng | Bắt buộc |
| FR-2.04 | Dữ liệu mẫu: 1 Admin, 1 Buyer, 3 Seller/Shop, 5 danh mục, 6 thương hiệu, 11 tin đăng | Bắt buộc |
| FR-2.05 | Seed idempotent (chạy nhiều lần không nhân đôi dữ liệu) | Bắt buộc |
| FR-2.06 | Cung cấp hàm kiểm tra chuyển trạng thái cho Listing/Transaction | Bắt buộc |
| FR-2.07 | Cung cấp format response chuẩn `{ data }` / `{ error }` | Bắt buộc |
| FR-2.08 | Chuẩn bị hạ tầng thư mục & hằng số upload ảnh local (`/public/uploads/listings`, giới hạn 5 ảnh × 5MB) | Sprint 3 (Wave 0) |
| FR-2.09 | Cung cấp helper dùng chung `createNotification`/`createNotifications` (`src/lib/notifications.ts`) và `recordAdminAudit` (`src/lib/audit-log.ts`) hỗ trợ `prisma.$transaction` | Sprint 3 (Wave 0) |

---

## 5. YÊU CẦU PHI CHỨC NĂNG

| Mã | Yêu cầu |
|---|---|
| NFR-2.01 | Toàn bộ chạy trên máy local, không cần cài DB server (SQLite) |
| NFR-2.02 | `npm install → prisma db push → db seed → npm run dev` là đủ để chạy |
| NFR-2.03 | Thời gian phản hồi `/api/categories` < 200ms với 100 danh mục |
| NFR-2.04 | TypeScript strict, không `any` |
| NFR-2.05 | Không lộ `passwordHash` ra bất kỳ API nào |

---

## 6. RÀNG BUỘC DỮ LIỆU & TRẠNG THÁI

- SQLite **không hỗ trợ enum** → trạng thái là `String`, giá trị hợp lệ tập trung
  tại `src/lib/constants.ts`.
- Tiền là `Int` (VND).
- `specsJson` / `imagesJson` là chuỗi JSON.
- Bảng trạng thái chi tiết: xem `docs/diagrams/erd.md` mục 4.

---

## 7. TIÊU CHÍ CHẤP NHẬN

- [x] `npx prisma db push` tạo đủ 12 bảng, không lỗi
- [x] `npx prisma db seed` chạy 2 lần liên tiếp vẫn ra đúng 5 user / 3 shop / 5 danh mục /
      6 thương hiệu / 11 tin đăng / 2 notification / 2 audit log mẫu
- [x] `GET /api/categories` trả 200 kèm `listingCount` đúng
- [x] `GET /api/brands` trả 200 kèm `listingCount` đúng
- [x] `npm run check` xanh (typecheck + Vitest)
- [x] `POST/PATCH /api/categories` và `/api/brands` bảo vệ bằng `requireAdmin` + `assertSameOrigin` (Admin `201`/`200`, Guest `401`, User thường / cross-site `403`, trùng slug `409`)
- [x] `docs/diagrams/erd.md` và `src/lib/listing-state.ts` đồng bộ 100% (bao gồm cạnh `ACTIVE/HIDDEN → PENDING`)
- [x] Schema 12 bảng (`Notification`, `AdminAuditLog`) + composite index `(categoryId, status)`, `(brandId, status)` đã push & seed idempotent
- [x] Tối ưu `getCategoryBySlug`/`getBrandBySlug` dùng `prisma.listing.count` và đo hiệu năng đạt `< 200ms` (WBS 2.2)

### Kết quả đo hiệu năng truy vấn Catalog (WBS 2.2 — NFR-2.03)

- **Tối ưu áp dụng:** Bổ sung composite index `@@index([categoryId, status])` và `@@index([brandId, status])` trên bảng `listings`, đồng thời sửa `getCategoryBySlug` và `getBrandBySlug` (`src/features/catalog/queries.ts`) dùng `prisma.listing.count` thay cho việc kéo toàn bộ bản ghi `listings` `ACTIVE` về bộ nhớ Node.js để đếm `.length`.
- **Số đo thực tế (20 vòng lặp sau 1 lượt warm-up trên SQLite `prisma/dev.db` đã seed):**

| Hàm truy vấn | Trung bình (avg) | Lớn nhất (max) | Ngưỡng `NFR-2.03` |
|---|---|---|---|
| `getCatalogCategories()` | `0.67 ms` | `1.65 ms` | `< 200 ms` (Đạt) |
| `getCatalogBrands()` | `0.70 ms` | `3.37 ms` | `< 200 ms` (Đạt) |
| `getCategoryBySlug("dien-thoai")` | `1.32 ms` | `2.82 ms` | `< 200 ms` (Đạt) |
| `getBrandBySlug("apple")` | `1.30 ms` | `2.75 ms` | `< 200 ms` (Đạt) |

---

## 8. TRUY VẾT

> Chi tiết truy vết 5 tầng `F02 → UC → US → AC → TC` xem tại [specs/002-catalog/spec.md](../../specs/002-catalog/spec.md) và [specs/traceability-matrix.md](../../specs/traceability-matrix.md).

| Yêu cầu | File hiện thực | Test |
|---|---|---|
| FR-2.01 | `prisma/schema.prisma` | `docs/diagrams/erd.md`, `docs/diagrams/architecture.md` |
| FR-2.02 | `src/features/catalog/queries.ts`, `src/features/catalog/service.ts`, `src/app/api/categories/**` | `tests/api-catalog.test.ts` |
| FR-2.03 | `src/features/catalog/queries.ts`, `src/features/catalog/service.ts`, `src/app/api/brands/**` | `tests/api-catalog.test.ts` |
| FR-2.04 | `prisma/seed.ts` | `tests/api-catalog.test.ts` |
| FR-2.06 | `src/lib/listing-state.ts`, `src/lib/constants.ts` | `tests/listing-state.test.ts` |
| FR-2.07 | `src/lib/api-response.ts` | `tests/api-catalog.test.ts` |
| FR-2.08 | `src/lib/constants.ts`, `public/uploads/listings/.gitkeep`, `.gitignore` | `tests/api-catalog.test.ts` |
| FR-2.09 | `src/lib/notifications.ts`, `src/lib/audit-log.ts`, `prisma/schema.prisma` | `tests/api-catalog.test.ts` |
