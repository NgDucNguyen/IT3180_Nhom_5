# Feature Specification: F03 — Đăng tin & Quản lý tin bán

- **Feature ID**: `F03`
- **Feature Folder**: `specs/003-listing/`
- **Owner**: TV3 (BA Lead — Listing Owner)
- **Status**: Implemented (Sprint 1)
- **Created**: 2026-11-30
- **Legacy SRS**: `docs/srs/module-tv3-listing.md`

---

## 1. Mục tiêu & Phạm vi

Cho phép người dùng đăng bán thiết bị điện tử (kèm giá VND, tình trạng, thông số `specsJson`, ảnh `imagesJson`, tùy chọn nhận trao đổi), xem danh sách tin cá nhân theo mọi trạng thái, chỉnh sửa nội dung (kích hoạt duyệt lại nếu đang `ACTIVE`/`REJECTED`) và ẩn/bỏ ẩn tin đã duyệt.

### Actors liên quan

| Actor | Quyền & Tương tác |
|---|---|
| Registered User (ACTIVE) | Tạo tin mới, xem danh sách tin của mình, sửa/ẩn/bỏ ẩn tin thuộc sở hữu |
| Guest / User LOCKED | Bị chặn (`401` / `403`) khi gọi API quản lý tin |

---

## 2. Cấu trúc Chức năng: UC → US → AC → TC

### UC-F03-01: Tạo tin đăng mới

- **Actor**: Registered User (ACTIVE)
- **Tiền điều kiện**: Đã đăng nhập; Category tồn tại; Brand (nếu có) tồn tại.
- **Luồng chính**: Mở `/listings/create` → nhập thông tin thiết bị → `POST /api/listings` → server gán `sellerId` từ phiên, `status = PENDING` → trả `201`.
- **Luồng ngoại lệ**: Chưa đăng nhập (`401`), bị khóa/khác origin (`403`), dữ liệu sai hoặc Category/Brand không tồn tại (`400`).

#### US-F03-01-01: Đăng bán thiết bị kèm thông số và tùy chọn trao đổi (Priority: P1)

> Là **Người bán**, tôi muốn đăng tin bán thiết bị kèm giá, tình trạng, thông số và tùy chọn nhận trao đổi để chờ Admin duyệt hiển thị.

**Acceptance Criteria (AC):**

- **AC-F03-01-01-01**: **Given** người dùng đã đăng nhập và payload hợp lệ, **When** gửi `POST /api/listings`, **Then** trả `201` với `status = "PENDING"`, `sellerId` lấy từ phiên và bỏ qua mọi `status`/`sellerId` giả mạo từ client.
- **AC-F03-01-01-02**: **Given** giá ≤ 0 / số lẻ / vượt Prisma Int, tiêu đề/mô tả/condition/JSON sai, hoặc `categoryId`/`brandId` không tồn tại, **When** gửi `POST /api/listings`, **Then** trả `400 VALIDATION_ERROR` và không ghi vào DB.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F03-01-01-01-1` | `AC-F03-01-01-01` | Happy | Tạo tin hợp lệ (có kèm `status: "ACTIVE"` giả mạo) | Trả `201`, tin được lưu với `status === "PENDING"` và đúng `sellerId` của phiên | `tests/listing.test.ts` | Pass |
| `TC-F03-01-01-02-1` | `AC-F03-01-01-02` | Negative | Tạo tin với giá âm/lẻ, title quá ngắn, hoặc `categoryId` không tồn tại | Trả `400 VALIDATION_ERROR`, không tạo bản ghi | `tests/listing.test.ts` | Pass |

---

### UC-F03-02: Xem danh sách tin đăng của tôi

- **Actor**: Registered User (ACTIVE)
- **Luồng chính**: Mở `/seller/listings` (hoặc `/my-listings`) → gọi `GET /api/listings?mine=true` → trả đủ 7 trạng thái, mới nhất trước, có lọc `status` và phân trang `page`/`limit`.
- **Luồng ngoại lệ**: Guest (`401`), truyền `sellerId` khác phiên (`403`), tham số sai (`400`).

#### US-F03-02-01: Theo dõi trạng thái tất cả tin đăng cá nhân (Priority: P1)

> Là **Người bán**, tôi muốn xem, lọc theo trạng thái và phân trang tất cả tin đăng của riêng mình để tiện quản lý.

**Acceptance Criteria (AC):**

- **AC-F03-02-01-01**: **Given** người dùng đã đăng nhập có nhiều tin ở các trạng thái khác nhau, **When** gọi `GET /api/listings?mine=true`, **Then** trả `200` gồm đủ trạng thái của riêng user đó, sắp xếp mới nhất trước và đúng cấu trúc `{ items, page, limit, total }`.
- **AC-F03-02-01-02**: **Given** Guest chưa đăng nhập hoặc user truyền `sellerId` của người khác, **When** gọi `GET /api/listings?mine=true`, **Then** trả `401` (Guest) hoặc `403` (sai chủ sở hữu).

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F03-02-01-01-1` | `AC-F03-02-01-01` | Happy | Lấy tin cá nhân kèm lọc `status` và phân trang | Trả `200`, đúng tin của phiên, đủ trạng thái, đúng thứ tự mới nhất | `tests/listing.test.ts` | Pass |
| `TC-F03-02-01-02-1` | `AC-F03-02-01-02` | Security | Guest gọi `GET /api/listings?mine=true` hoặc user truyền `sellerId` người khác | Trả `401` hoặc `403` | `tests/listing.test.ts` | Pass |

---

### UC-F03-03: Chỉnh sửa tin đăng

- **Actor**: Chủ tin (ACTIVE)
- **Luồng chính**: Gửi `PATCH /api/listings/[id]` → kiểm tra ownership & `isListingEditable` → nếu tin `ACTIVE` có đổi nội dung hoặc đang `REJECTED` thì chuyển về `PENDING` → trả `200`.
- **Luồng ngoại lệ**: Sai chủ tin (`403`), không tồn tại (`404`), đang `IN_TRANSACTION`/`SOLD`/`EXCHANGED` hoặc xung đột đồng thời (`409`).

#### US-F03-03-01: Cập nhật nội dung tin đăng và gửi duyệt lại (Priority: P1)

> Là **Chủ tin**, tôi muốn sửa thông tin thiết bị hợp lệ và gửi duyệt lại khi cần thiết.

**Acceptance Criteria (AC):**

- **AC-F03-03-01-01**: **Given** chủ tin sửa nội dung tin đang `ACTIVE`, `HIDDEN` hoặc `REJECTED`, **When** gửi `PATCH /api/listings/[id]`, **Then** cập nhật thành công (`200`) và tự động chuyển trạng thái về `PENDING` (chờ Admin duyệt lại, tránh lách duyệt qua ẩn → sửa → bỏ ẩn).
- **AC-F03-03-01-02**: **Given** tin đang `IN_TRANSACTION`/`SOLD`/`EXCHANGED` hoặc người gọi không phải chủ tin, **When** gửi `PATCH /api/listings/[id]`, **Then** trả `409 CONFLICT` (trạng thái khóa/cuối) hoặc `403 FORBIDDEN` (sai chủ sở hữu).

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F03-03-01-01-1` | `AC-F03-03-01-01` | Happy | Chủ tin sửa tiêu đề/giá của tin `ACTIVE` và tin `REJECTED` | Trả `200`, `status` chuyển về `PENDING` | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-01-2` | `AC-F03-03-01-01` | Security/Rule | Chủ tin sửa nội dung tin đang `HIDDEN` (quy tắc chống lách duyệt Sprint 2) | Trả `200`, `status` chuyển về `PENDING` chờ duyệt lại | `tests/listing.test.ts` | Planned |
| `TC-F03-03-01-02-1` | `AC-F03-03-01-02` | Negative | Sửa tin `IN_TRANSACTION`/`SOLD`/`EXCHANGED` hoặc user khác sửa tin | Trả `409 CONFLICT` hoặc `403 FORBIDDEN` | `tests/listing.test.ts` | Pass |

---

### UC-F03-04: Ẩn / Bỏ ẩn tin đăng

- **Actor**: Chủ tin (ACTIVE)
- **Luồng chính**: Gửi `PATCH /api/listings/[id]/hide` → kiểm tra ownership & `assertListingTransition` (`ACTIVE ↔ HIDDEN`) → cập nhật có điều kiện → trả `200`.

#### US-F03-04-01: Tạm ẩn và mở bán lại tin đã duyệt (Priority: P2)

> Là **Chủ tin**, tôi muốn tạm ẩn tin đang bán và bỏ ẩn lại khi sẵn sàng mà không phải tạo tin mới.

**Acceptance Criteria (AC):**

- **AC-F03-04-01-01**: **Given** tin thuộc chủ sở hữu đang `ACTIVE` hoặc `HIDDEN`, **When** gửi `PATCH /api/listings/[id]/hide`, **Then** chuyển đổi `ACTIVE → HIDDEN` hoặc `HIDDEN → ACTIVE` và trả `200`.
- **AC-F03-04-01-02**: **Given** tin đang `PENDING`, `IN_TRANSACTION`, `SOLD`, `EXCHANGED`, `REJECTED` hoặc sai chủ tin, **When** gửi `PATCH /api/listings/[id]/hide`, **Then** trả `409 CONFLICT` hoặc `403 FORBIDDEN`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F03-04-01-01-1` | `AC-F03-04-01-01` | Happy | Ẩn tin `ACTIVE` thành `HIDDEN` và bỏ ẩn `HIDDEN` thành `ACTIVE` | Trả `200`, trạng thái đổi đúng | `tests/listing.test.ts` | Pass |
| `TC-F03-04-01-02-1` | `AC-F03-04-01-02` | Negative | Thử ẩn tin `SOLD`/`EXCHANGED`/`PENDING` hoặc sai chủ tin | Trả `409 CONFLICT` hoặc `403 FORBIDDEN` | `tests/listing.test.ts` | Pass |

---

## 3. Ràng buộc dữ liệu, Trạng thái & Hợp đồng API

- **API Endpoints**: `POST /api/listings`, `GET /api/listings?mine=true`, `PATCH /api/listings/[id]`, `PATCH /api/listings/[id]/hide`.
- **UI Routes**: `/listings/create`, `/seller/listings`, `/my-listings`.

---

## 4. Bảng truy vết nhanh của chức năng

| Feature | UC | US | AC | TC | File hiện thực | File kiểm thử |
|---|---|---|---|---|---|---|
| `F03` | `UC-F03-01` | `US-F03-01-01` | `AC-F03-01-01-01` | `TC-F03-01-01-01-1` | `src/app/api/listings/route.ts`, `src/features/listing/service.ts` | `tests/listing.test.ts` |
| `F03` | `UC-F03-01` | `US-F03-01-01` | `AC-F03-01-01-02` | `TC-F03-01-01-02-1` | `src/features/listing/validation.ts` | `tests/listing.test.ts` |
| `F03` | `UC-F03-02` | `US-F03-02-01` | `AC-F03-02-01-01` | `TC-F03-02-01-01-1` | `src/app/api/listings/route.ts`, `src/features/listing/service.ts` | `tests/listing.test.ts` |
| `F03` | `UC-F03-02` | `US-F03-02-01` | `AC-F03-02-01-02` | `TC-F03-02-01-02-1` | `src/app/api/listings/route.ts` | `tests/listing.test.ts` |
| `F03` | `UC-F03-03` | `US-F03-03-01` | `AC-F03-03-01-01` | `TC-F03-03-01-01-1` | `src/app/api/listings/[id]/route.ts`, `src/features/listing/service.ts` | `tests/listing.test.ts` |
| `F03` | `UC-F03-03` | `US-F03-03-01` | `AC-F03-03-01-02` | `TC-F03-03-01-02-1` | `src/app/api/listings/[id]/route.ts` | `tests/listing.test.ts` |
| `F03` | `UC-F03-04` | `US-F03-04-01` | `AC-F03-04-01-01` | `TC-F03-04-01-01-1` | `src/app/api/listings/[id]/hide/route.ts` | `tests/listing.test.ts` |
| `F03` | `UC-F03-04` | `US-F03-04-01` | `AC-F03-04-01-02` | `TC-F03-04-01-02-1` | `src/app/api/listings/[id]/hide/route.ts` | `tests/listing.test.ts` |
