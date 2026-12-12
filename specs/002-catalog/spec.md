# Feature Specification: F02 — Nền tảng, Danh mục & Thương hiệu

- **Feature ID**: `F02`
- **Feature Folder**: `specs/002-catalog/`
- **Owner**: TV2 (System / DB Architect — Base Setup & Catalog Owner)
- **Status**: Implemented (Sprint 1–2) + Sprint 3 Foundation
- **Created**: 2026-11-30
- **Legacy SRS**: `docs/srs/module-tv2-catalog.md`

---

## 1. Mục tiêu & Phạm vi

Cung cấp nền tảng kỹ thuật dùng chung cho 8 thành viên (schema Prisma 12 bảng, dữ liệu seed idempotent, format API chuẩn, state machine cho Listing/Transaction, helper `notifications.ts` & `audit-log.ts`) và các API danh mục/thương hiệu (`GET/POST /api/categories`, `PATCH /api/categories/[id]`, `GET/POST /api/brands`, `PATCH /api/brands/[id]`).

### Actors liên quan

| Actor | Quyền & Tương tác |
|---|---|
| Guest / Registered User | Xem danh mục và thương hiệu phục vụ tìm kiếm/đăng tin |
| Developer (8 TV) | Sử dụng `prisma`, `constants`, `api-response`, `listing-state` |

---

## 2. Cấu trúc Chức năng: UC → US → AC → TC

### UC-F02-01: Lấy danh sách danh mục thiết bị

- **Actor**: Guest, Registered User, Admin
- **Tiền điều kiện**: DB đã chạy `prisma db push` và `prisma db seed`.
- **Luồng chính**: Client gọi `GET /api/categories` → truy vấn bảng `categories` sắp xếp theo tiếng Việt (`vi`) kèm `listingCount` → trả `200 { data: [...] }`.
- **Luồng ngoại lệ**: Gọi `POST /api/categories` → trả `405 FORBIDDEN`; lỗi DB → `500 INTERNAL_ERROR`.

#### US-F02-01-01: Tra cứu danh sách danh mục kèm số lượng tin đăng (Priority: P1)

> Là **Người dùng**, tôi muốn xem đầy đủ các danh mục thiết bị và số lượng tin đăng của từng danh mục để chọn lọc nhanh.

**Acceptance Criteria (AC):**

- **AC-F02-01-01-01**: **Given** DB đã seed tối thiểu 5 danh mục, **When** gọi `GET /api/categories`, **Then** trả `200` đúng format `{ data }`, sắp xếp theo thứ tự tiếng Việt và mỗi mục có `listingCount` kiểu số (không lộ `_count`).
- **AC-F02-01-01-02**: **Given** thao tác tạo danh mục yêu cầu quyền Admin (`requireAdmin`), **When** Guest hoặc User thường gọi `POST /api/categories`, **Then** trả `401 UNAUTHENTICATED` (Guest) hoặc `403 FORBIDDEN` (User thường).

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F02-01-01-01-1` | `AC-F02-01-01-01` | Happy | Gọi `GET /api/categories` kiểm tra status, format `{ data }`, sort `vi`, `listingCount` | Trả `200`, ≥ 5 danh mục, đúng sort `vi`, có `listingCount` số nguyên ≥ 0 | `tests/api-catalog.test.ts` | Pass |
| `TC-F02-01-01-02-1` | `AC-F02-01-01-02` | Security | Guest hoặc User thường gọi `POST /api/categories` | Trả `401 UNAUTHENTICATED` / `403 FORBIDDEN` | `tests/api-catalog.test.ts` | Pass |

---

### UC-F02-02: Lấy danh sách thương hiệu

- **Actor**: Guest, Registered User, Admin
- **Luồng chính**: Client gọi `GET /api/brands` → trả `200 { data: [...] }` sắp xếp theo tiếng Việt kèm `listingCount`.
- **Luồng ngoại lệ**: Guest/User thường gọi `POST /api/brands` → `401 UNAUTHENTICATED` / `403 FORBIDDEN`.

#### US-F02-02-01: Tra cứu danh sách thương hiệu và truy vấn theo slug (Priority: P1)

> Là **Người dùng / Module nội bộ**, tôi muốn xem danh sách thương hiệu và tra cứu chi tiết danh mục/thương hiệu theo `slug`.

**Acceptance Criteria (AC):**

- **AC-F02-02-01-01**: **Given** DB đã seed tối thiểu 6 thương hiệu, **When** gọi `GET /api/brands`, **Then** trả `200 { data }` sắp xếp theo `vi` và chứa Apple, Samsung, Sony.
- **AC-F02-02-01-02**: **Given** thao tác tạo thương hiệu yêu cầu quyền Admin (`requireAdmin`), **When** Guest hoặc User thường gọi `POST /api/brands`, **Then** trả `401 UNAUTHENTICATED` (Guest) hoặc `403 FORBIDDEN` (User thường).
- **AC-F02-02-01-03**: **Given** slug hợp lệ hoặc không tồn tại, **When** gọi `getCategoryBySlug` / `getBrandBySlug`, **Then** trả đúng bản ghi hoặc `null`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F02-02-01-01-1` | `AC-F02-02-01-01` | Happy | Gọi `GET /api/brands` | Trả `200`, ≥ 6 thương hiệu, đúng sort `vi` | `tests/api-catalog.test.ts` | Pass |
| `TC-F02-02-01-02-1` | `AC-F02-02-01-02` | Security | Guest hoặc User thường gọi `POST /api/brands` | Trả `401 UNAUTHENTICATED` / `403 FORBIDDEN` | `tests/api-catalog.test.ts` | Pass |
| `TC-F02-02-01-03-1` | `AC-F02-02-01-03` | Happy/Edge | Gọi `getCategoryBySlug` / `getBrandBySlug` với slug thật và slug không tồn tại | Trả đúng object hoặc `null` | `tests/api-catalog.test.ts` | Pass |

---

### UC-F02-03: Kiểm soát chuyển trạng thái dùng chung (State Machine)

- **Actor**: Backend các module TV3, TV5, TV6, TV7, TV8
- **Luồng chính**: Service gọi `canTransitionListing`, `assertListingTransition`, `canTransitionTransaction`, `canTransitionRequest` trước khi cập nhật trạng thái trong DB.

#### US-F02-03-01: Ràng buộc chuyển trạng thái hợp lệ cho Listing, Transaction và Request (Priority: P1)

> Là **Hệ thống**, tôi muốn mọi chuyển trạng thái đều đi qua state machine tập trung để ngăn sai lệch trạng thái nghiệp vụ.

**Acceptance Criteria (AC):**

- **AC-F02-03-01-01**: **Given** trạng thái hiện tại của Listing, **When** kiểm tra các cạnh hợp lệ (`PENDING→ACTIVE`, `ACTIVE→IN_TRANSACTION`, `IN_TRANSACTION→SOLD/EXCHANGED/ACTIVE`, `ACTIVE↔HIDDEN`, `REJECTED→PENDING`), **Then** hàm trả `true`; các trạng thái cuối (`SOLD`, `EXCHANGED`) không được chuyển ra.
- **AC-F02-03-01-02**: **Given** trạng thái hiện tại của Transaction hoặc PurchaseRequest/ExchangeOffer, **When** kiểm tra chuyển trạng thái, **Then** chỉ `IN_PROGRESS→COMPLETED/CANCELLED` và `PENDING→ACCEPTED/REJECTED/CANCELLED` hợp lệ; chuyển sai ném lỗi qua `assert*Transition`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F02-03-01-01-1` | `AC-F02-03-01-01` | Happy/Negative | Kiểm tra bảng chuyển trạng thái Listing và trạng thái cuối `SOLD`/`EXCHANGED` | Hợp lệ trả `true`, chuyển từ trạng thái cuối trả `false`/ném lỗi | `tests/listing-state.test.ts` | Pass |
| `TC-F02-03-01-02-1` | `AC-F02-03-01-02` | Happy/Negative | Kiểm tra chuyển trạng thái Transaction và Request/Offer | Chỉ các cạnh hợp lệ được phép, trạng thái cuối bị chặn | `tests/listing-state.test.ts` | Pass |

---

### UC-F02-04: Quản trị danh mục & thương hiệu (Admin — Sprint 2)

- **Actor**: Admin (ACTIVE)
- **Tiền điều kiện**: Đã đăng nhập tài khoản `ADMIN` (`requireAdmin`).
- **Luồng chính**: Admin thêm hoặc cập nhật tên/slug/mô tả/icon cho Category hoặc Brand → kiểm tra trùng `slug`/`name` → lưu DB → trả `201` / `200`.
- **Luồng ngoại lệ**: User thường (`403 FORBIDDEN`), thiếu tên/slug sai định dạng (`400 VALIDATION_ERROR`), trùng `slug` (`409 CONFLICT`).

#### US-F02-04-01: Admin thêm mới và cập nhật danh mục, thương hiệu (Priority: P2 — Sprint 2)

> Là **Admin**, tôi muốn thêm mới và chỉnh sửa danh mục hoặc thương hiệu để mở rộng loại thiết bị hỗ trợ trên sàn.

**Acceptance Criteria (AC):**

- **AC-F02-04-01-01**: **Given** Admin hợp lệ gửi thông tin danh mục/thương hiệu hợp lệ và `slug` chưa tồn tại, **When** tạo mới hoặc cập nhật, **Then** lưu thành công vào DB và trả `201`/`200` đúng format `{ data }`.
- **AC-F02-04-01-02**: **Given** tài khoản `USER` thường gọi API quản trị danh mục/hãng, hoặc `slug` bị trùng, hoặc thiếu `name`, **When** gửi request, **Then** trả `403 FORBIDDEN`, `409 CONFLICT` hoặc `400 VALIDATION_ERROR`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F02-04-01-01-1` | `AC-F02-04-01-01` | Happy | Admin tạo mới và sửa danh mục / thương hiệu hợp lệ | Trả `201`/`200`, dữ liệu mới xuất hiện ở `GET /api/categories` hoặc `GET /api/brands` | `tests/api-catalog.test.ts` | Pass |
| `TC-F02-04-01-02-1` | `AC-F02-04-01-02` | Security/Negative | User thường gọi API tạo/sửa hoặc Admin gửi `slug` trùng | Trả `403 FORBIDDEN` hoặc `409 CONFLICT` | `tests/api-catalog.test.ts` | Pass |

### UC-F02-05: Nền tảng Thông báo, Nhật ký kiểm duyệt & Tối ưu truy vấn Catalog (Sprint 3)

- **Actor**: Developer (8 TV), Admin, Hệ thống
- **Tiền điều kiện**: Schema Prisma đã có bảng `notifications`, `admin_audit_logs` và composite index trên `listings`.
- **Luồng chính**: Các phân hệ gọi `createNotification`/`createNotifications` (`src/lib/notifications.ts`), `recordAdminAudit` (`src/lib/audit-log.ts`), dùng hằng số chuẩn tại `src/lib/constants.ts`, và truy vấn `getCategoryBySlug`/`getBrandBySlug` đếm trực tiếp qua `prisma.listing.count`.
- **Luồng ngoại lệ**: Link thông báo ngoài ứng dụng hoặc rỗng được chuẩn hóa về `"/"`; mảng `createNotifications([])` bỏ qua an toàn không ghi DB.

#### US-F02-05-01: Cung cấp schema, hằng số và helper dùng chung cho Notification & AdminAuditLog (Priority: P1 — Sprint 3)

> Là **Developer các phân hệ**, tôi muốn có sẵn bảng CSDL, hằng số và helper chạy được trong `prisma.$transaction` để ghi nhận thông báo và nhật ký kiểm duyệt nhất quán.

**Acceptance Criteria (AC):**

- **AC-F02-05-01-01**: **Given** DB đã cập nhật bảng notifications và admin_audit_logs, **When** các module gọi createNotification / createNotifications và recordAdminAudit (có hoặc không truyền Prisma transaction tx), **Then** bản ghi được lưu chính xác trong DB, link không hợp lệ được chuẩn hóa về "/" và metadata được tuần tự hóa JSON an toàn.
- **AC-F02-05-01-02**: **Given** cấu hình hằng số NOTIFICATION_TYPE, AUDIT_ACTION, AUDIT_TARGET_TYPE và LISTING_UPLOAD_CONFIG trong src/lib/constants.ts, **When** kiểm tra type guard hoặc giá trị biên (mảng inputs rỗng, link mở chuyển hướng "//evil.com"), **Then** type guard phân biệt đúng giá trị hợp lệ/không hợp lệ và createNotifications([]) không ghi bản ghi nào.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F02-05-01-01-1` | `AC-F02-05-01-01` | Happy | Gọi `createNotification`, `createNotifications` trong `prisma.$transaction` và `recordAdminAudit` kèm `metadata` & `reason` | Lưu đúng vào `notifications` và `admin_audit_logs`, link ngoài bị chuẩn hóa về `"/"` | `tests/api-catalog.test.ts` | Pass |
| `TC-F02-05-01-02-1` | `AC-F02-05-01-02` | Edge/Negative | Kiểm tra type guard (`isNotificationType`, `isAuditAction`, `isAuditTargetType`), `LISTING_UPLOAD_CONFIG`, `sanitizeNotificationLink("//evil.com")` và `createNotifications([])` | Type guard trả đúng `true`/`false`, link `//evil.com` về `"/"`, mảng rỗng không ghi DB | `tests/api-catalog.test.ts` | Pass |

#### US-F02-05-02: Tối ưu truy vấn danh mục/thương hiệu theo slug và đo hiệu năng WBS 2.2 (Priority: P2 — Sprint 3)

> Là **Hệ thống**, tôi muốn `getCategoryBySlug` và `getBrandBySlug` đếm tin `ACTIVE` trực tiếp ở tầng CSDL để giảm dữ liệu truyền tải và đạt mục tiêu hiệu năng WBS 2.2.

**Acceptance Criteria (AC):**

- **AC-F02-05-02-01**: **Given** DB có composite index (categoryId, status) và (brandId, status) trên bảng listings, **When** gọi getCategoryBySlug / getBrandBySlug và getCatalogCategories / getCatalogBrands, **Then** activeListingCount được đếm trực tiếp bằng prisma.listing.count (không kéo danh sách row listings về bộ nhớ), kết quả chính xác và thời gian phản hồi dưới 200ms.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F02-05-02-01-1` | `AC-F02-05-02-01` | Happy/Perf | Gọi `getCategoryBySlug("dien-thoai")`, `getBrandBySlug("apple")`, đối chiếu với `prisma.listing.count` và đo thời gian phản hồi | `listingCount` và `activeListingCount` khớp chính xác, thời gian thực thi `< 200ms` | `tests/api-catalog.test.ts` | Pass |

---

## 3. Ràng buộc dữ liệu, Trạng thái & Hợp đồng API

- **API Endpoints**: `GET/POST /api/categories`, `PATCH /api/categories/[id]`, `GET/POST /api/brands`, `PATCH /api/brands/[id]`.
- **Shared Modules**: `src/lib/prisma.ts`, `src/lib/constants.ts`, `src/lib/api-response.ts`, `src/lib/listing-state.ts`, `src/lib/notifications.ts`, `src/lib/audit-log.ts`, `prisma/schema.prisma`, `prisma/seed.ts`.

---

## 4. Bảng truy vết nhanh của chức năng

| Feature | UC | US | AC | TC | File hiện thực | File kiểm thử |
|---|---|---|---|---|---|---|
| `F02` | `UC-F02-01` | `US-F02-01-01` | `AC-F02-01-01-01` | `TC-F02-01-01-01-1` | `src/app/api/categories/route.ts`, `src/features/catalog/queries.ts` | `tests/api-catalog.test.ts` |
| `F02` | `UC-F02-01` | `US-F02-01-01` | `AC-F02-01-01-02` | `TC-F02-01-01-02-1` | `src/app/api/categories/route.ts` | `tests/api-catalog.test.ts` |
| `F02` | `UC-F02-02` | `US-F02-02-01` | `AC-F02-02-01-01` | `TC-F02-02-01-01-1` | `src/app/api/brands/route.ts`, `src/features/catalog/queries.ts` | `tests/api-catalog.test.ts` |
| `F02` | `UC-F02-02` | `US-F02-02-01` | `AC-F02-02-01-02` | `TC-F02-02-01-02-1` | `src/app/api/brands/route.ts` | `tests/api-catalog.test.ts` |
| `F02` | `UC-F02-02` | `US-F02-02-01` | `AC-F02-02-01-03` | `TC-F02-02-01-03-1` | `src/features/catalog/queries.ts` | `tests/api-catalog.test.ts` |
| `F02` | `UC-F02-03` | `US-F02-03-01` | `AC-F02-03-01-01` | `TC-F02-03-01-01-1` | `src/lib/listing-state.ts`, `src/lib/constants.ts` | `tests/listing-state.test.ts` |
| `F02` | `UC-F02-03` | `US-F02-03-01` | `AC-F02-03-01-02` | `TC-F02-03-01-02-1` | `src/lib/listing-state.ts`, `src/lib/constants.ts` | `tests/listing-state.test.ts` |
| `F02` | `UC-F02-04` | `US-F02-04-01` | `AC-F02-04-01-01` | `TC-F02-04-01-01-1` | `src/app/api/categories/**`, `src/app/api/brands/**`, `src/features/catalog/service.ts` | `tests/api-catalog.test.ts` |
| `F02` | `UC-F02-04` | `US-F02-04-01` | `AC-F02-04-01-02` | `TC-F02-04-01-02-1` | `src/app/api/categories/**`, `src/app/api/brands/**`, `src/features/catalog/validation.ts` | `tests/api-catalog.test.ts` |
| `F02` | `UC-F02-05` | `US-F02-05-01` | `AC-F02-05-01-01` | `TC-F02-05-01-01-1` | `prisma/schema.prisma`, `src/lib/notifications.ts`, `src/lib/audit-log.ts` | `tests/api-catalog.test.ts` |
| `F02` | `UC-F02-05` | `US-F02-05-01` | `AC-F02-05-01-02` | `TC-F02-05-01-02-1` | `src/lib/constants.ts`, `src/lib/notifications.ts` | `tests/api-catalog.test.ts` |
| `F02` | `UC-F02-05` | `US-F02-05-02` | `AC-F02-05-02-01` | `TC-F02-05-02-01-1` | `src/features/catalog/queries.ts`, `prisma/schema.prisma` | `tests/api-catalog.test.ts` |
