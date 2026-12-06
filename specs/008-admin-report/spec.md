# Feature Specification: F08 — Báo cáo vi phạm & Quản trị Admin

- **Feature ID**: `F08`
- **Feature Folder**: `specs/008-admin-report/`
- **Owner**: TV8 (QA / Test Lead — Report & Admin Owner)
- **Status**: Specified (Ready for Sprint 2–4)
- **Created**: 2026-11-30
- **Legacy SRS**: `docs/srs/module-tv8-admin-report.md` (chưa tạo)

---

## 1. Mục tiêu & Phạm vi

Cho phép người dùng báo cáo tin đăng vi phạm (chống tự báo cáo & spam trùng `PENDING`) và cho phép Admin kiểm duyệt tin `PENDING`, xử lý báo cáo (`RESOLVED` có tùy chọn từ chối tin trong cùng transaction, hoặc `DISMISSED`), và khóa/mở khóa tài khoản `USER` thường. Toàn bộ API Admin bắt buộc bảo vệ bằng `requireAdmin` phía server.

### Actors liên quan

| Actor | Quyền & Tương tác |
|---|---|
| Registered User (ACTIVE) | Gửi báo cáo vi phạm lên tin của người khác |
| Admin (ACTIVE) | Duyệt/từ chối tin `PENDING`, xử lý báo cáo vi phạm, khóa/mở khóa tài khoản `USER` |

---

## 2. Cấu trúc Chức năng: UC → US → AC → TC

### UC-F08-01: Báo cáo tin đăng vi phạm

- **Actor**: Registered User (ACTIVE)
- **Tiền điều kiện**: Đã đăng nhập; tin tồn tại và không thuộc chính người báo cáo; chưa có `Report` `PENDING` của cùng user trên cùng tin.
- **Luồng chính**: User chọn Action Slot Báo cáo trên `/listings/[id]` → nhập `reason` và `description` (tùy chọn) → `POST /api/reports` → tạo `Report` trạng thái `PENDING` → trả `201`.
- **Luồng ngoại lệ**: Guest (`401`), tự báo cáo tin của mình (`403`), không tìm thấy tin (`404`), đã có `Report` `PENDING` trùng (`409`), thiếu/rỗng `reason` (`400`).

#### US-F08-01-01: Gửi báo cáo tin đăng nghi ngờ vi phạm (Priority: P2)

> Là **Registered User**, tôi muốn báo cáo tin đăng có dấu hiệu lừa đảo/vi phạm kèm lý do để Admin kiểm tra và xử lý.

**Acceptance Criteria (AC):**

- **AC-F08-01-01-01**: **Given** user `ACTIVE` gửi báo cáo hợp lệ (`reason` không rỗng) lên tin của người khác và chưa có `Report` `PENDING` trùng, **When** gọi `POST /api/reports`, **Then** tạo `Report` trạng thái `PENDING` với `reporterId` từ phiên và trả `201`.
- **AC-F08-01-01-02**: **Given** user tự báo cáo tin của chính mình hoặc đã có `Report` `PENDING` trên cùng tin, **When** gọi `POST /api/reports`, **Then** từ chối với `403 FORBIDDEN` (tự báo cáo) hoặc `409 CONFLICT` (trùng `PENDING`).
- **AC-F08-01-01-03**: **Given** Guest chưa đăng nhập, `reason` rỗng hoặc `listingId` không tồn tại, **When** gọi `POST /api/reports`, **Then** trả `401 UNAUTHENTICATED`, `400 VALIDATION_ERROR` hoặc `404 NOT_FOUND`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F08-01-01-01-1` | `AC-F08-01-01-01` | Happy | User gửi báo cáo hợp lệ cho tin `ACTIVE` của người khác | Trả `201`, tạo `Report` `PENDING` | `tests/report-admin.test.ts` | Planned |
| `TC-F08-01-01-02-1` | `AC-F08-01-01-02` | Security | Tự báo cáo tin của chính mình | Trả `403 FORBIDDEN` | `tests/report-admin.test.ts` | Planned |
| `TC-F08-01-01-02-2` | `AC-F08-01-01-02` | Negative | Gửi báo cáo lần 2 khi báo cáo đầu trên cùng tin vẫn đang `PENDING` | Trả `409 CONFLICT` | `tests/report-admin.test.ts` | Planned |
| `TC-F08-01-01-03-1` | `AC-F08-01-01-03` | Negative | Guest gửi báo cáo, hoặc `reason` rỗng, hoặc `listingId` không tồn tại | Trả `401` / `400` / `404` tương ứng | `tests/report-admin.test.ts` | Planned |

---

### UC-F08-02: Admin duyệt / từ chối tin đăng chờ duyệt

- **Actor**: Admin (ACTIVE)
- **Luồng chính**: Admin xem danh sách tin `PENDING` tại `/admin` → gọi API duyệt (`PENDING → ACTIVE`) hoặc từ chối (`PENDING → REJECTED`) qua `assertListingTransition`.
- **Luồng ngoại lệ**: User thường (`403 FORBIDDEN`), tin không ở trạng thái `PENDING` (`409 CONFLICT`), không tìm thấy (`404`).

#### US-F08-02-01: Kiểm duyệt tin đăng chờ duyệt (Priority: P1)

> Là **Admin**, tôi muốn duyệt hoặc từ chối tin đăng `PENDING` để chỉ các tin hợp lệ mới hiển thị công khai trên sàn.

**Acceptance Criteria (AC):**

- **AC-F08-02-01-01**: **Given** Admin đã đăng nhập và tin đang `PENDING`, **When** Admin duyệt hoặc từ chối tin, **Then** chuyển trạng thái sang `ACTIVE` hoặc `REJECTED` qua `assertListingTransition` và trả `200`.
- **AC-F08-02-01-02**: **Given** tài khoản `USER` thường gọi API kiểm duyệt hoặc tin không ở trạng thái `PENDING`, **When** gửi request, **Then** trả `403 FORBIDDEN` hoặc `409 CONFLICT`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F08-02-01-01-1` | `AC-F08-02-01-01` | Happy | Admin duyệt tin `PENDING → ACTIVE` và từ chối tin `PENDING → REJECTED` | Trả `200`, cập nhật đúng trạng thái | `tests/report-admin.test.ts` | Planned |
| `TC-F08-02-01-02-1` | `AC-F08-02-01-02` | Security | User thường gọi API duyệt tin hoặc duyệt tin đã `SOLD` | Trả `403 FORBIDDEN` hoặc `409 CONFLICT` | `tests/report-admin.test.ts` | Planned |

---

### UC-F08-03: Admin xử lý báo cáo vi phạm

- **Actor**: Admin (ACTIVE)
- **Luồng chính**: Admin xem danh sách báo cáo `PENDING` → cập nhật `RESOLVED` (có thể kèm `rejectListing: true` và `adminNote`) hoặc `DISMISSED` (giữ nguyên tin).
- **Luồng ngoại lệ**: User thường (`403`), báo cáo đã được xử lý (`409`), `rejectListing: true` nhưng tin đang `IN_TRANSACTION`/`SOLD`/`EXCHANGED` không thể chuyển `REJECTED` (`409`).

#### US-F08-03-01: Xử lý báo cáo vi phạm kèm tùy chọn gỡ tin (Priority: P2)

> Là **Admin**, tôi muốn đánh dấu báo cáo là `RESOLVED` (kèm tùy chọn từ chối tin vi phạm ngay trong cùng giao dịch) hoặc `DISMISSED` kèm ghi chú `adminNote`.

**Acceptance Criteria (AC):**

- **AC-F08-03-01-01**: **Given** báo cáo đang `PENDING`, **When** Admin chuyển `RESOLVED` với `rejectListing: true` (tin đang `ACTIVE`/`HIDDEN`/`PENDING`), **Then** trong cùng `prisma.$transaction`, báo cáo chuyển `RESOLVED` kèm `adminNote` và tin chuyển sang `REJECTED`; khi chọn `DISMISSED`, báo cáo thành `DISMISSED` và tin giữ nguyên trạng thái.
- **AC-F08-03-01-02**: **Given** user thường gọi API, báo cáo đã xử lý trước đó, hoặc `rejectListing: true` trên tin đang `IN_TRANSACTION`/`SOLD`/`EXCHANGED`, **When** gửi request, **Then** trả `403 FORBIDDEN` hoặc `409 CONFLICT` (rollback hoàn toàn).

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F08-03-01-01-1` | `AC-F08-03-01-01` | Happy | Admin xử lý `RESOLVED` kèm `rejectListing: true` và `adminNote` trên tin `ACTIVE` | Trả `200`, report `RESOLVED`, listing chuyển `REJECTED` | `tests/report-admin.test.ts` | Planned |
| `TC-F08-03-01-01-2` | `AC-F08-03-01-01` | Happy | Admin xử lý `DISMISSED` báo cáo không hợp lệ | Trả `200`, report `DISMISSED`, listing giữ nguyên `ACTIVE` | `tests/report-admin.test.ts` | Planned |
| `TC-F08-03-01-02-1` | `AC-F08-03-01-02` | Negative | Xử lý lại báo cáo đã `RESOLVED` hoặc `rejectListing: true` trên tin `SOLD` | Trả `409 CONFLICT`, không đổi dữ liệu | `tests/report-admin.test.ts` | Planned |

---

### UC-F08-04: Admin khóa / mở khóa tài khoản người dùng

- **Actor**: Admin (ACTIVE)
- **Luồng chính**: Admin đổi trạng thái tài khoản `USER` giữa `ACTIVE` và `LOCKED`.
- **Luồng ngoại lệ**: User thường gọi API (`403`), Admin tự khóa chính mình (`400`/`403`), Admin khóa tài khoản có role `ADMIN` khác (`403`).

#### US-F08-04-01: Khóa và mở khóa tài khoản người dùng vi phạm (Priority: P2)

> Là **Admin**, tôi muốn khóa hoặc mở khóa tài khoản `USER` thường vi phạm để ngăn chặn hành vi xấu ngay lập tức.

**Acceptance Criteria (AC):**

- **AC-F08-04-01-01**: **Given** Admin hợp lệ và mục tiêu là tài khoản có `role = "USER"`, **When** Admin khóa (`ACTIVE → LOCKED`) hoặc mở khóa (`LOCKED → ACTIVE`), **Then** trả `200`, DB cập nhật đúng trạng thái và phiên đang mở của user bị khóa lập tức nhận `403` khi gọi `GET /api/auth/me`.
- **AC-F08-04-01-02**: **Given** Admin tự khóa chính mình, khóa tài khoản có `role = "ADMIN"`, hoặc `USER` thường gọi API, **When** gửi request, **Then** trả `403 FORBIDDEN` (hoặc `400 VALIDATION_ERROR`) và không thay đổi DB.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F08-04-01-01-1` | `AC-F08-04-01-01` | Happy | Admin khóa rồi mở khóa tài khoản `USER` thường | Trả `200`; khi `LOCKED`, phiên cũ gọi `/api/auth/me` nhận `403` | `tests/report-admin.test.ts` | Planned |
| `TC-F08-04-01-02-1` | `AC-F08-04-01-02` | Security | Admin tự khóa mình, khóa Admin khác, hoặc `USER` thường gọi API | Trả `403 FORBIDDEN` / `400`, trạng thái tài khoản không đổi | `tests/report-admin.test.ts` | Planned |

---

## 3. Ràng buộc dữ liệu, Trạng thái & Hợp đồng API

- **API Endpoints**: `POST /api/reports`, `GET/PATCH /api/admin/listings/**`, `GET/PATCH /api/admin/reports/**`, `GET/PATCH /api/admin/users/**`.
- **UI Routes**: `/admin`, Action Slot `data-slot="tv8-report-action"` trên `/listings/[id]`.
- **Security**: Mọi endpoint `/api/admin/**` bắt buộc gọi `requireAdmin(request)` từ `src/lib/auth.ts`; tuyệt đối không lộ `passwordHash`.

---

## 4. Bảng truy vết nhanh của chức năng

| Feature | UC | US | AC | TC | File hiện thực | File kiểm thử |
|---|---|---|---|---|---|---|
| `F08` | `UC-F08-01` | `US-F08-01-01` | `AC-F08-01-01-01` | `TC-F08-01-01-01-1` | `src/app/api/reports/route.ts` | `tests/report-admin.test.ts` |
| `F08` | `UC-F08-01` | `US-F08-01-01` | `AC-F08-01-01-02` | `TC-F08-01-01-02-1`, `TC-F08-01-01-02-2` | `src/app/api/reports/route.ts` | `tests/report-admin.test.ts` |
| `F08` | `UC-F08-01` | `US-F08-01-01` | `AC-F08-01-01-03` | `TC-F08-01-01-03-1` | `src/app/api/reports/route.ts` | `tests/report-admin.test.ts` |
| `F08` | `UC-F08-02` | `US-F08-02-01` | `AC-F08-02-01-01` | `TC-F08-02-01-01-1` | `src/app/api/admin/` | `tests/report-admin.test.ts` |
| `F08` | `UC-F08-02` | `US-F08-02-01` | `AC-F08-02-01-02` | `TC-F08-02-01-02-1` | `src/app/api/admin/` | `tests/report-admin.test.ts` |
| `F08` | `UC-F08-03` | `US-F08-03-01` | `AC-F08-03-01-01` | `TC-F08-03-01-01-1`, `TC-F08-03-01-01-2` | `src/app/api/admin/` | `tests/report-admin.test.ts` |
| `F08` | `UC-F08-03` | `US-F08-03-01` | `AC-F08-03-01-02` | `TC-F08-03-01-02-1` | `src/app/api/admin/` | `tests/report-admin.test.ts` |
| `F08` | `UC-F08-04` | `US-F08-04-01` | `AC-F08-04-01-01` | `TC-F08-04-01-01-1` | `src/app/api/admin/` | `tests/report-admin.test.ts` |
| `F08` | `UC-F08-04` | `US-F08-04-01` | `AC-F08-04-01-02` | `TC-F08-04-01-02-1` | `src/app/api/admin/` | `tests/report-admin.test.ts` |
