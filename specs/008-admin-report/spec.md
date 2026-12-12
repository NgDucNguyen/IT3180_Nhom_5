# Feature Specification: F08 — Báo cáo vi phạm & Quản trị Admin

- **Feature ID**: `F08`
- **Feature Folder**: `specs/008-admin-report/`
- **Owner**: TV8 (QA / Test Lead — Report & Admin Owner)
- **Status**: Implemented & Tested (15/15 TC Pass)
- **Created**: 2026-11-30
- **Legacy SRS**: `docs/srs/module-tv8-admin-report.md`

---

## 1. Mục tiêu & Phạm vi

Cho phép người dùng báo cáo tin đăng vi phạm (chống tự báo cáo & spam trùng `PENDING`) và cho phép Admin kiểm duyệt tin `PENDING`, xử lý báo cáo (`RESOLVED` có tùy chọn từ chối tin trong cùng transaction, hoặc `DISMISSED`), khóa/mở khóa tài khoản `USER` thường, xem thống kê tổng quan toàn sàn, tra cứu nhật ký kiểm duyệt (`AdminAuditLog`) và chạy bộ kiểm thử E2E (`E2E-01`..`E2E-04`). Toàn bộ API Admin bắt buộc bảo vệ bằng `requireAdmin` phía server.

### Actors liên quan

| Actor | Quyền & Tương tác |
|---|---|
| Registered User (ACTIVE) | Gửi báo cáo vi phạm lên tin của người khác |
| Admin (ACTIVE) | Duyệt/từ chối tin `PENDING`, xử lý báo cáo vi phạm, khóa/mở khóa tài khoản `USER`, xác minh Shop, xem thống kê & nhật ký kiểm duyệt |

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
| `TC-F08-01-01-01-1` | `AC-F08-01-01-01` | Happy | User gửi báo cáo hợp lệ cho tin `ACTIVE` của người khác | Trả `201`, tạo `Report` `PENDING` | `tests/report-admin.test.ts` | Pass |
| `TC-F08-01-01-02-1` | `AC-F08-01-01-02` | Security | Tự báo cáo tin của chính mình | Trả `403 FORBIDDEN` | `tests/report-admin.test.ts` | Pass |
| `TC-F08-01-01-02-2` | `AC-F08-01-01-02` | Negative | Gửi báo cáo lần 2 khi báo cáo đầu trên cùng tin vẫn đang `PENDING` | Trả `409 CONFLICT` | `tests/report-admin.test.ts` | Pass |
| `TC-F08-01-01-03-1` | `AC-F08-01-01-03` | Negative | Guest gửi báo cáo, hoặc `reason` rỗng, hoặc `listingId` không tồn tại | Trả `401` / `400` / `404` tương ứng | `tests/report-admin.test.ts` | Pass |

---

### UC-F08-02: Admin duyệt / từ chối tin đăng chờ duyệt

- **Actor**: Admin (ACTIVE)
- **Luồng chính**: Admin xem danh sách tin `PENDING` tại `/admin` → gọi API duyệt (`PENDING → ACTIVE`) hoặc từ chối (`PENDING → REJECTED`) qua `assertListingTransition`, ghi `AdminAuditLog` và gửi `Notification` cho chủ tin.
- **Luồng ngoại lệ**: User thường (`403 FORBIDDEN`), tin không ở trạng thái `PENDING` (`409 CONFLICT`), không tìm thấy (`404`).

#### US-F08-02-01: Kiểm duyệt tin đăng chờ duyệt (Priority: P1)

> Là **Admin**, tôi muốn duyệt hoặc từ chối tin đăng `PENDING` để chỉ các tin hợp lệ mới hiển thị công khai trên sàn.

**Acceptance Criteria (AC):**

- **AC-F08-02-01-01**: **Given** Admin đã đăng nhập và tin đang `PENDING`, **When** Admin duyệt hoặc từ chối tin, **Then** chuyển trạng thái sang `ACTIVE` hoặc `REJECTED` qua `assertListingTransition` và trả `200`.
- **AC-F08-02-01-02**: **Given** tài khoản `USER` thường gọi API kiểm duyệt hoặc tin không ở trạng thái `PENDING`, **When** gửi request, **Then** trả `403 FORBIDDEN` hoặc `409 CONFLICT`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F08-02-01-01-1` | `AC-F08-02-01-01` | Happy | Admin duyệt tin `PENDING → ACTIVE` và từ chối tin `PENDING → REJECTED` | Trả `200`, cập nhật đúng trạng thái | `tests/report-admin.test.ts` | Pass |
| `TC-F08-02-01-02-1` | `AC-F08-02-01-02` | Security | User thường gọi API duyệt tin hoặc duyệt tin đã `SOLD` | Trả `403 FORBIDDEN` hoặc `409 CONFLICT` | `tests/report-admin.test.ts` | Pass |

---

### UC-F08-03: Admin xử lý báo cáo vi phạm

- **Actor**: Admin (ACTIVE)
- **Luồng chính**: Admin xem danh sách báo cáo `PENDING` → cập nhật `RESOLVED` (có thể kèm `rejectListing: true` và `adminNote`) hoặc `DISMISSED` (giữ nguyên tin), ghi `AdminAuditLog` trong cùng transaction.
- **Luồng ngoại lệ**: User thường (`403`), báo cáo đã được xử lý (`409`), `rejectListing: true` nhưng tin đang `IN_TRANSACTION`/`SOLD`/`EXCHANGED` không thể chuyển `REJECTED` (`409`).

#### US-F08-03-01: Xử lý báo cáo vi phạm kèm tùy chọn gỡ tin (Priority: P2)

> Là **Admin**, tôi muốn đánh dấu báo cáo là `RESOLVED` (kèm tùy chọn từ chối tin vi phạm ngay trong cùng giao dịch) hoặc `DISMISSED` kèm ghi chú `adminNote`.

**Acceptance Criteria (AC):**

- **AC-F08-03-01-01**: **Given** báo cáo đang `PENDING`, **When** Admin chuyển `RESOLVED` với `rejectListing: true` (tin đang `ACTIVE`/`HIDDEN`/`PENDING`), **Then** trong cùng `prisma.$transaction`, báo cáo chuyển `RESOLVED` kèm `adminNote` và tin chuyển sang `REJECTED`; khi chọn `DISMISSED`, báo cáo thành `DISMISSED` và tin giữ nguyên trạng thái.
- **AC-F08-03-01-02**: **Given** user thường gọi API, báo cáo đã xử lý trước đó, hoặc `rejectListing: true` trên tin đang `IN_TRANSACTION`/`SOLD`/`EXCHANGED`, **When** gửi request, **Then** trả `403 FORBIDDEN` hoặc `409 CONFLICT` (rollback hoàn toàn).

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F08-03-01-01-1` | `AC-F08-03-01-01` | Happy | Admin xử lý `RESOLVED` kèm `rejectListing: true` và `adminNote` trên tin `ACTIVE` | Trả `200`, report `RESOLVED`, listing chuyển `REJECTED` | `tests/report-admin.test.ts` | Pass |
| `TC-F08-03-01-01-2` | `AC-F08-03-01-01` | Happy | Admin xử lý `DISMISSED` báo cáo không hợp lệ | Trả `200`, report `DISMISSED`, listing giữ nguyên `ACTIVE` | `tests/report-admin.test.ts` | Pass |
| `TC-F08-03-01-02-1` | `AC-F08-03-01-02` | Negative | Xử lý lại báo cáo đã `RESOLVED` hoặc `rejectListing: true` trên tin `SOLD` | Trả `409 CONFLICT`, không đổi dữ liệu | `tests/report-admin.test.ts` | Pass |

---

### UC-F08-04: Admin khóa / mở khóa tài khoản người dùng

- **Actor**: Admin (ACTIVE)
- **Luồng chính**: Admin đổi trạng thái tài khoản `USER` giữa `ACTIVE` và `LOCKED`, ghi `AdminAuditLog` và gửi `Notification`.
- **Luồng ngoại lệ**: User thường gọi API (`403`), Admin tự khóa chính mình (`400`/`403`), Admin khóa tài khoản có role `ADMIN` khác (`403`).

#### US-F08-04-01: Khóa và mở khóa tài khoản người dùng vi phạm (Priority: P2)

> Là **Admin**, tôi muốn khóa hoặc mở khóa tài khoản `USER` thường vi phạm để ngăn chặn hành vi xấu ngay lập tức.

**Acceptance Criteria (AC):**

- **AC-F08-04-01-01**: **Given** Admin hợp lệ và mục tiêu là tài khoản có `role = "USER"`, **When** Admin khóa (`ACTIVE → LOCKED`) hoặc mở khóa (`LOCKED → ACTIVE`), **Then** trả `200`, DB cập nhật đúng trạng thái và phiên đang mở của user bị khóa lập tức nhận `403` khi gọi `GET /api/auth/me`.
- **AC-F08-04-01-02**: **Given** Admin tự khóa chính mình, khóa tài khoản có `role = "ADMIN"`, hoặc `USER` thường gọi API, **When** gửi request, **Then** trả `403 FORBIDDEN` (hoặc `400 VALIDATION_ERROR`) và không thay đổi DB.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F08-04-01-01-1` | `AC-F08-04-01-01` | Happy | Admin khóa rồi mở khóa tài khoản `USER` thường | Trả `200`; khi `LOCKED`, phiên cũ gọi `/api/auth/me` nhận `403` | `tests/report-admin.test.ts` | Pass |
| `TC-F08-04-01-02-1` | `AC-F08-04-01-02` | Security | Admin tự khóa mình, khóa Admin khác, hoặc `USER` thường gọi API | Trả `403 FORBIDDEN` / `400`, trạng thái tài khoản không đổi | `tests/report-admin.test.ts` | Pass |

---

### UC-F08-05: Thống kê tổng quan & Nhật ký kiểm duyệt Admin

- **Actor**: Admin (ACTIVE)
- **Luồng chính**: Admin mở `/admin` xem các thẻ KPI và biểu đồ tỷ lệ trạng thái từ `GET /api/admin/stats`; mở tab **Nhật ký kiểm duyệt** gọi `GET /api/admin/audit-logs` để tra cứu lịch sử thao tác quản trị có lọc và phân trang.
- **Luồng ngoại lệ**: Guest (`401 UNAUTHENTICATED`), tài khoản `USER` / `SELLER` (`403 FORBIDDEN`).

#### US-F08-05-01: Xem thống kê toàn sàn & tra cứu nhật ký kiểm duyệt (Priority: P2)

> Là **Admin**, tôi muốn xem số liệu thống kê theo trạng thái và nhật ký các thao tác kiểm duyệt để giám sát vận hành sàn minh bạch.

**Acceptance Criteria (AC):**

- **AC-F08-05-01-01**: **Given** Admin đã đăng nhập, **When** gọi `GET /api/admin/stats`, **Then** trả `200` gồm `listingsByStatus`, `transactionsByStatus`, `reportsByStatus`, `usersByStatus` và `shops` (`total`, `verified`).
- **AC-F08-05-01-02**: **Given** Guest chưa đăng nhập hoặc tài khoản `USER` thường, **When** gọi `GET /api/admin/stats` hoặc `GET /api/admin/audit-logs`, **Then** trả `401 UNAUTHENTICATED` hoặc `403 FORBIDDEN` kèm `Cache-Control: no-store`.
- **AC-F08-05-02-01**: **Given** Admin thực hiện thao tác kiểm duyệt (duyệt/từ chối tin, xử lý báo cáo, khóa/mở user, xác minh Shop), **When** truy vấn `GET /api/admin/audit-logs`, **Then** trả bản ghi `AdminAuditLog` tương ứng kèm thông tin `admin` (`id`, `email`, `fullName`) và không lộ `passwordHash`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F08-05-01-01-1` | `AC-F08-05-01-01` | Happy | Admin lấy thống kê tổng quan từ `GET /api/admin/stats` đúng cấu trúc | Trả `200` đủ 5 nhóm số liệu | `tests/report-admin.test.ts` | Pass |
| `TC-F08-05-01-02-1` | `AC-F08-05-01-02` | Security | Guest (`401`) và `USER` thường (`403`) bị chặn tại `/api/admin/stats` và `/api/admin/audit-logs` | Trả `401` / `403` kèm `Cache-Control: no-store` | `tests/report-admin.test.ts` | Pass |
| `TC-F08-05-02-01-1` | `AC-F08-05-02-01` | Happy | Thao tác Admin tự động ghi `AdminAuditLog` và đọc được qua `GET /api/admin/audit-logs` | Trả đúng bản ghi, không chứa `passwordHash` | `tests/report-admin.test.ts` | Pass |

---

### UC-F08-06: Tự động hóa kiểm thử E2E (`E2E-01`..`E2E-04`)

- **Actor**: QA / Test Lead (TV8)
- **Luồng chính**: Chạy script `tests/e2e-sprint3.mjs` bằng driver trình duyệt ngoài (`PLAYWRIGHT_MODULE || "playwright-core"`) kiểm chứng phân quyền và luồng quản trị trên `/admin`.

#### US-F08-06-01: Tự động hóa kịch bản E2E Sprint 3 không thêm dependency (Priority: P2)

> Là **QA / Test Lead**, tôi muốn chạy kịch bản E2E tự động cho `E2E-01`..`E2E-04` mà không thêm package mới vào `package.json`.

**Acceptance Criteria (AC):**

- **AC-F08-06-01-01**: **Given** server đang chạy ở `BASE_URL`, **When** thực thi `node tests/e2e-sprint3.mjs`, **Then** kiểm tra thành công phân quyền `401`/`403`, JSON hợp lệ của `/api/admin/stats` và `/api/admin/audit-logs`, và mở tab **Nhật ký kiểm duyệt** trên `/admin`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F08-06-01-01-1` | `AC-F08-06-01-01` | E2E | Thực thi kịch bản E2E Sprint 3 kiểm tra phân quyền, thống kê và tab Nhật ký kiểm duyệt | In `[E2E-PASS]` và thoát mã `0` | `tests/e2e-sprint3.mjs` | Pass |

---

## 3. Ràng buộc dữ liệu, Trạng thái & Hợp đồng API

- **API Endpoints**: `POST /api/reports`, `GET/PATCH /api/admin/listings/**`, `GET/PATCH /api/admin/reports/**`, `GET/PATCH /api/admin/users/**`, `PATCH /api/admin/shops/[id]/verify`, `GET /api/admin/stats`, `GET /api/admin/audit-logs`.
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
| `F08` | `UC-F08-05` | `US-F08-05-01` | `AC-F08-05-01-01` | `TC-F08-05-01-01-1` | `src/app/api/admin/stats/route.ts` | `tests/report-admin.test.ts` |
| `F08` | `UC-F08-05` | `US-F08-05-01` | `AC-F08-05-01-02` | `TC-F08-05-01-02-1` | `src/app/api/admin/audit-logs/route.ts` | `tests/report-admin.test.ts` |
| `F08` | `UC-F08-05` | `US-F08-05-01` | `AC-F08-05-02-01` | `TC-F08-05-02-01-1` | `src/features/admin/service.ts` | `tests/report-admin.test.ts` |
| `F08` | `UC-F08-06` | `US-F08-06-01` | `AC-F08-06-01-01` | `TC-F08-06-01-01-1` | `src/features/admin/components/AdminDashboard.tsx` | `tests/e2e-sprint3.mjs` |