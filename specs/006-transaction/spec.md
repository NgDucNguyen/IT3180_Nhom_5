# Feature Specification: F06 — Xử lý đơn mua & Lịch sử giao dịch

- **Feature ID**: `F06`
- **Feature Folder**: `specs/006-transaction/`
- **Owner**: TV6 (Workflow Analyst — Transaction Owner)
- **Status**: Implemented (Sprint 1 — luồng `PURCHASE`; Sprint 2 — luồng `EXCHANGE` và UI giao dịch)
- **Created**: 2026-11-30
- **Legacy SRS**: `docs/srs/module-tv6-transaction.md`

---

## 1. Mục tiêu & Phạm vi

Cho phép người bán chấp nhận hoặc từ chối yêu cầu mua; khi chấp nhận hệ thống khóa tin đăng (`ACTIVE → IN_TRANSACTION`) chống double-booking, tự từ chối các yêu cầu `PENDING` khác và sinh đúng 1 `Transaction`. Hai bên cùng xác nhận để hoàn tất (`COMPLETED`, tin → `SOLD`) hoặc một bên hủy (`CANCELLED`, tin → `ACTIVE`).

### Actors liên quan

| Actor | Quyền & Tương tác |
|---|---|
| Người bán (Chủ listing) | Chấp nhận/từ chối `PurchaseRequest`, xác nhận giao hàng, hủy giao dịch, xem lịch sử |
| Người mua | Xác nhận nhận hàng, hủy giao dịch, xem lịch sử |

---

## 2. Cấu trúc Chức năng: UC → US → AC → TC

### UC-F06-01: Chấp nhận yêu cầu mua (Chống Double-Booking)

- **Actor**: Người bán (Chủ listing)
- **Tiền điều kiện**: Request đang `PENDING`; Listing đang `ACTIVE`; người gọi là chủ listing.
- **Luồng chính**: `POST /api/purchase-requests/[id]/accept` → trong `prisma.$transaction`: khóa có điều kiện listing `ACTIVE → IN_TRANSACTION`, chuyển request thành `ACCEPTED`, từ chối mọi request `PENDING` khác cùng listing, tạo 1 `Transaction` `IN_PROGRESS` → trả `201`.
- **Luồng ngoại lệ**: Sai chủ tin (`403`), không tồn tại (`404`), request không `PENDING` hoặc listing không `ACTIVE` / accept đồng thời (`409`).

#### US-F06-01-01: Chấp nhận yêu cầu mua và khóa tin đăng an toàn (Priority: P1)

> Là **Người bán**, tôi muốn chấp nhận một yêu cầu mua để khóa thiết bị cho giao dịch và tự động từ chối các yêu cầu cạnh tranh khác.

**Acceptance Criteria (AC):**

- **AC-F06-01-01-01**: **Given** chủ listing chấp nhận request `PENDING` trên tin `ACTIVE`, **When** gọi `POST /api/purchase-requests/[id]/accept`, **Then** trả `201`, request thành `ACCEPTED`, các request `PENDING` khác trên cùng tin thành `REJECTED`, listing sang `IN_TRANSACTION` và sinh đúng 1 `Transaction` `IN_PROGRESS`.
- **AC-F06-01-01-02**: **Given** hai yêu cầu trên cùng một listing được chấp nhận đồng thời, hoặc tin không còn `ACTIVE`, hoặc người gọi không phải chủ tin, **When** gọi accept, **Then** chỉ tối đa 1 lệnh thắng, lệnh còn lại trả `409 CONFLICT` (hoặc `403 FORBIDDEN` nếu sai chủ tin).

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F06-01-01-01-1` | `AC-F06-01-01-01` | Happy | Chấp nhận 1 request khi listing có 2 request `PENDING` | Trả `201`, request A `ACCEPTED`, request B `REJECTED`, listing `IN_TRANSACTION`, tạo 1 Transaction | `tests/transaction.test.ts` | Pass |
| `TC-F06-01-01-02-1` | `AC-F06-01-01-02` | Concurrency | Gọi accept đồng thời cho 2 request cùng 1 listing (double-booking) | Đúng 1 request `201`, request còn lại `409 CONFLICT` | `tests/transaction.test.ts` | Pass |
| `TC-F06-01-01-02-2` | `AC-F06-01-01-02` | Security | Người không phải chủ listing gọi accept | Trả `403 FORBIDDEN` | `tests/transaction.test.ts` | Pass |
| `TC-F06-01-01-02-3` | `AC-F06-01-01-02` | Negative | Chấp nhận request không còn `PENDING` | Trả `409 CONFLICT` | `tests/transaction.test.ts` | Pass |

---

### UC-F06-02: Từ chối yêu cầu mua

- **Actor**: Người bán (Chủ listing)
- **Luồng chính**: `POST /api/purchase-requests/[id]/reject` → chuyển request `PENDING → REJECTED`, giữ nguyên trạng thái listing → trả `200`.

#### US-F06-02-01: Từ chối yêu cầu mua không phù hợp (Priority: P2)

> Là **Người bán**, tôi muốn từ chối yêu cầu mua không phù hợp mà vẫn giữ tin đang bán bình thường.

**Acceptance Criteria (AC):**

- **AC-F06-02-01-01**: **Given** chủ listing gọi reject trên request `PENDING`, **When** gửi `POST /api/purchase-requests/[id]/reject`, **Then** request chuyển sang `REJECTED`, listing giữ nguyên `ACTIVE` và trả `200`.
- **AC-F06-02-01-02**: **Given** sai chủ listing hoặc request không còn `PENDING`, **When** gọi reject, **Then** trả `403 FORBIDDEN` hoặc `409 CONFLICT`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F06-02-01-01-1` | `AC-F06-02-01-01` | Happy | Chủ listing từ chối request `PENDING` | Trả `200`, request `REJECTED`, listing vẫn `ACTIVE` | `tests/transaction.test.ts` | Pass |
| `TC-F06-02-01-02-1` | `AC-F06-02-01-02` | Negative | Từ chối request không còn `PENDING` hoặc sai chủ tin | Trả `409 CONFLICT` hoặc `403 FORBIDDEN` | `tests/transaction.test.ts` | Pass |

---

### UC-F06-03: Xác nhận hoàn tất & Hủy giao dịch

- **Actor**: Người mua hoặc Người bán của giao dịch
- **Luồng chính**:
  - Xác nhận (`PATCH /api/transactions/[id]/confirm`): bật cờ của bên gọi; chỉ khi `buyerConfirmed && sellerConfirmed` mới chuyển `Transaction` → `COMPLETED` (set `completedAt`) và Listing → `SOLD`.
  - Hủy (`PATCH /api/transactions/[id]/cancel`): chuyển `Transaction` → `CANCELLED` và mở khóa Listing → `ACTIVE`.
  - Lịch sử (`GET /api/transactions`): trả các giao dịch mà user là buyer hoặc seller.

#### US-F06-03-01: Xác nhận hai chiều để hoàn tất giao dịch (Priority: P1)

> Là **Người mua / Người bán**, tôi muốn giao dịch chỉ hoàn tất khi cả hai bên đã xác nhận để đảm bảo công bằng.

**Acceptance Criteria (AC):**

- **AC-F06-03-01-01**: **Given** giao dịch `PURCHASE` đang `IN_PROGRESS`, **When** mới có 1 bên xác nhận (hoặc xác nhận lặp), **Then** trả `200` idempotent, giao dịch vẫn `IN_PROGRESS` và listing vẫn `IN_TRANSACTION`; khi bên thứ 2 xác nhận, giao dịch chuyển `COMPLETED` (có `completedAt`) và listing sang `SOLD`.
- **AC-F06-03-01-02**: **Given** người ngoài giao dịch gọi confirm, hoặc giao dịch đã `COMPLETED`/`CANCELLED`, **When** gọi `PATCH /api/transactions/[id]/confirm`, **Then** trả `403 FORBIDDEN` hoặc `409 CONFLICT`.

#### US-F06-03-02: Hủy giao dịch đang diễn ra và mở khóa tin đăng (Priority: P1)

> Là **Người mua / Người bán**, tôi muốn hủy giao dịch đang `IN_PROGRESS` khi không thống nhất được để thiết bị được mở bán lại.

**Acceptance Criteria (AC):**

- **AC-F06-03-02-01**: **Given** giao dịch `PURCHASE` đang `IN_PROGRESS`, **When** buyer hoặc seller gọi `PATCH /api/transactions/[id]/cancel`, **Then** trả `200`, giao dịch thành `CANCELLED` và listing quay lại `ACTIVE`.
- **AC-F06-03-02-02**: **Given** giao dịch đã `COMPLETED`/`CANCELLED` hoặc người gọi không thuộc giao dịch, **When** gọi cancel, **Then** trả `409 CONFLICT` hoặc `403 FORBIDDEN`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F06-03-01-01-1` | `AC-F06-03-01-01` | Happy | Buyer xác nhận (giữ `IN_PROGRESS`), lặp lại vẫn `200`, Seller xác nhận → `COMPLETED` | Giao dịch `COMPLETED`, `completedAt != null`, listing `SOLD` | `tests/transaction.test.ts` | Pass |
| `TC-F06-03-01-02-1` | `AC-F06-03-01-02` | Negative | Người thứ 3 confirm hoặc confirm lại sau khi đã `COMPLETED` | Trả `403 FORBIDDEN` hoặc `409 CONFLICT` | `tests/transaction.test.ts` | Pass |
| `TC-F06-03-01-02-2` | `AC-F06-03-01-02` | Negative | Từ chối xác nhận giao dịch đã `COMPLETED` | Trả `409 CONFLICT` | `tests/transaction.test.ts` | Pass |
| `TC-F06-03-01-01-2` | `AC-F06-03-01-01` | Rule | Chỉ bật cờ xác nhận của người mua khi mới có một bên xác nhận | Buyer đã xác nhận, seller chưa xác nhận, giao dịch chưa sẵn sàng hoàn tất | `tests/transaction.test.ts` | Pass |
| `TC-F06-03-01-01-3` | `AC-F06-03-01-01` | Rule | Người xác nhận thứ hai bật cờ còn thiếu | Cả hai cờ xác nhận được bật, giao dịch sẵn sàng hoàn tất | `tests/transaction.test.ts` | Pass |
| `TC-F06-03-01-01-4` | `AC-F06-03-01-01` | Rule | Xác nhận lặp giữ nguyên cờ đã có | Cờ xác nhận không bị thay đổi hoặc mất | `tests/transaction.test.ts` | Pass |
| `TC-F06-03-01-01-5` | `AC-F06-03-01-01` | Rule | Nhận biết người mua đã xác nhận | Trả `true` | `tests/transaction.test.ts` | Pass |
| `TC-F06-03-01-01-6` | `AC-F06-03-01-01` | Rule | Nhận biết người bán chưa xác nhận | Trả `false` | `tests/transaction.test.ts` | Pass |
| `TC-F06-03-01-01-7` | `AC-F06-03-01-01` | Rule | Xác định listing của giao dịch `PURCHASE` khi hoàn tất | Listing chuyển sang `SOLD` | `tests/transaction.test.ts` | Pass |
| `TC-F06-03-01-01-8` | `AC-F06-03-01-01` | Rule | Kiểm tra buyer là bên tham gia hợp lệ của giao dịch `PURCHASE` đang tiến hành | Trả kết quả hợp lệ | `tests/transaction.test.ts` | Pass |
| `TC-F06-03-02-01-1` | `AC-F06-03-02-01` | Happy | Buyer hoặc Seller hủy giao dịch đang `IN_PROGRESS` | Trả `200`, giao dịch `CANCELLED`, listing về `ACTIVE` | `tests/transaction.test.ts` | Pass |
| `TC-F06-03-02-02-1` | `AC-F06-03-02-02` | Negative | Hủy giao dịch đã `COMPLETED` hoặc người ngoài hủy | Trả `409 CONFLICT` hoặc `403 FORBIDDEN` | `tests/transaction.test.ts` | Pass |

#### US-F06-03-03: Xác nhận hoàn tất & Hủy giao dịch Trao đổi (EXCHANGE — Priority: P1 — Sprint 2)

> Là **Hai bên tham gia giao dịch trao đổi**, tôi muốn khi cả hai xác nhận hoàn tất thì cả hai thiết bị cùng chuyển sang `EXCHANGED`, và khi một bên hủy thì cả hai thiết bị cùng được mở khóa về `ACTIVE`.

**Acceptance Criteria (AC):**

- **AC-F06-03-03-01**: **Given** giao dịch `type = EXCHANGE` đang `IN_PROGRESS` với `listingId` (X) và `secondaryListingId` (Y) đều `IN_TRANSACTION`, **When** cả buyer và seller cùng gọi `PATCH /api/transactions/[id]/confirm`, **Then** trong cùng `prisma.$transaction`, giao dịch chuyển `COMPLETED` (set `completedAt`) và cả X lẫn Y đồng thời chuyển sang `EXCHANGED`.
- **AC-F06-03-03-02**: **Given** giao dịch `type = EXCHANGE` đang `IN_PROGRESS`, **When** một trong hai bên gọi `PATCH /api/transactions/[id]/cancel`, **Then** trong cùng `prisma.$transaction`, giao dịch chuyển `CANCELLED` và cả X lẫn Y đồng thời quay về `ACTIVE`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F06-03-03-01-1` | `AC-F06-03-03-01` | Happy | Hai bên xác nhận hoàn tất giao dịch `EXCHANGE` | Giao dịch `COMPLETED`, cả X và Y cùng chuyển `EXCHANGED` | `tests/transaction.test.ts` | Pass |
| `TC-F06-03-03-01-2` | `AC-F06-03-03-01` | Rule | Người tham gia được phép thao tác trên giao dịch `EXCHANGE` đang tiến hành | Trả kết quả hợp lệ | `tests/transaction.test.ts` | Pass |
| `TC-F06-03-03-01-3` | `AC-F06-03-03-01` | Rule | Xác định trạng thái listing của giao dịch `EXCHANGE` khi hoàn tất | Listing chuyển sang `EXCHANGED` | `tests/transaction.test.ts` | Pass |
| `TC-F06-03-03-02-1` | `AC-F06-03-03-02` | Happy | Một bên hủy giao dịch `EXCHANGE` đang `IN_PROGRESS` | Giao dịch `CANCELLED`, cả X và Y cùng quay về `ACTIVE` | `tests/transaction.test.ts` | Pass |

---

## 3. Ràng buộc dữ liệu, Trạng thái & Hợp đồng API

- **API Endpoints**: `POST /api/purchase-requests/[id]/accept`, `POST /api/purchase-requests/[id]/reject`, `GET /api/transactions`, `PATCH /api/transactions/[id]/confirm`, `PATCH /api/transactions/[id]/cancel`.
- **UI Routes**: `/transactions`, `/my-transactions`.

---

## 4. Bảng truy vết nhanh của chức năng

| Feature | UC | US | AC | TC | File hiện thực | File kiểm thử |
|---|---|---|---|---|---|---|
| `F06` | `UC-F06-01` | `US-F06-01-01` | `AC-F06-01-01-01` | `TC-F06-01-01-01-1` | `src/app/api/purchase-requests/[id]/accept/route.ts` | `tests/transaction.test.ts` |
| `F06` | `UC-F06-01` | `US-F06-01-01` | `AC-F06-01-01-02` | `TC-F06-01-01-02-1`, `TC-F06-01-01-02-2`, `TC-F06-01-01-02-3` | `src/app/api/purchase-requests/[id]/accept/route.ts` | `tests/transaction.test.ts` |
| `F06` | `UC-F06-02` | `US-F06-02-01` | `AC-F06-02-01-01` | `TC-F06-02-01-01-1` | `src/app/api/purchase-requests/[id]/reject/route.ts` | `tests/transaction.test.ts` |
| `F06` | `UC-F06-02` | `US-F06-02-01` | `AC-F06-02-01-02` | `TC-F06-02-01-02-1` | `src/app/api/purchase-requests/[id]/reject/route.ts` | `tests/transaction.test.ts` |
| `F06` | `UC-F06-03` | `US-F06-03-01` | `AC-F06-03-01-01` | `TC-F06-03-01-01-1`, `TC-F06-03-01-01-2`, `TC-F06-03-01-01-3`, `TC-F06-03-01-01-4`, `TC-F06-03-01-01-5`, `TC-F06-03-01-01-6`, `TC-F06-03-01-01-7`, `TC-F06-03-01-01-8` | `src/app/api/transactions/[id]/confirm/route.ts` | `tests/transaction.test.ts` |
| `F06` | `UC-F06-03` | `US-F06-03-01` | `AC-F06-03-01-02` | `TC-F06-03-01-02-1`, `TC-F06-03-01-02-2` | `src/app/api/transactions/[id]/confirm/route.ts` | `tests/transaction.test.ts` |
| `F06` | `UC-F06-03` | `US-F06-03-02` | `AC-F06-03-02-01` | `TC-F06-03-02-01-1` | `src/app/api/transactions/[id]/cancel/route.ts` | `tests/transaction.test.ts` |
| `F06` | `UC-F06-03` | `US-F06-03-02` | `AC-F06-03-02-02` | `TC-F06-03-02-02-1` | `src/app/api/transactions/[id]/cancel/route.ts` | `tests/transaction.test.ts` |
| `F06` | `UC-F06-03` | `US-F06-03-03` | `AC-F06-03-03-01` | `TC-F06-03-03-01-1`, `TC-F06-03-03-01-2`, `TC-F06-03-03-01-3` | `src/app/api/transactions/[id]/confirm/route.ts` | `tests/transaction.test.ts` |
| `F06` | `UC-F06-03` | `US-F06-03-03` | `AC-F06-03-03-02` | `TC-F06-03-03-02-1` | `src/app/api/transactions/[id]/cancel/route.ts` | `tests/transaction.test.ts` |

---

### UC-F06-04: Thông báo trạng thái giao dịch & Lọc lịch sử

- **Actor**: Người mua / Người bán tham gia giao dịch
- **Mục tiêu**: Nhận thông báo khi yêu cầu mua hoặc giao dịch thay đổi trạng thái; lọc lịch sử theo loại và trạng thái.
- **Luồng chính**:
  - Seller accept: báo buyer được chọn; các buyer có yêu cầu cạnh tranh bị auto-reject cũng được báo.
  - Seller reject: báo buyer có yêu cầu bị từ chối.
  - Một bên confirm: báo đối tác; khi confirm thứ hai hoàn tất giao dịch, báo cả hai bên.
  - Một bên cancel: báo đối tác.
  - `GET /api/transactions?type=PURCHASE|EXCHANGE&status=IN_PROGRESS|COMPLETED|CANCELLED` lọc theo các tham số hợp lệ; API và giao diện cho phép kết hợp hai bộ lọc.
- **Tính nhất quán**: các thông báo được tạo bằng helper `createNotification`/`createNotifications` với cùng Prisma transaction cho thao tác nghiệp vụ. Xác nhận lặp idempotent không phát sinh thông báo trùng.

#### US-F06-04-01: Theo dõi thay đổi giao dịch và lọc lịch sử (Priority: P1)

> Là người tham gia giao dịch, tôi muốn nhận thông báo khi đối tác thực hiện thao tác và lọc danh sách để tìm giao dịch cần theo dõi.

**Acceptance Criteria (AC):**

- **AC-F06-04-01-01**: Accept / reject một yêu cầu mua phát thông báo đúng buyer; accept đồng thời thông báo cho các buyer có yêu cầu `PENDING` khác bị auto-reject.
- **AC-F06-04-02-01**: Confirm một bên thông báo cho đối tác; confirm đủ hai bên phát `TRANSACTION_COMPLETED` cho buyer và seller.
- **AC-F06-04-03-01**: Cancel giao dịch phát `TRANSACTION_CANCELLED` cho đối tác; mọi thông báo dùng đúng đường dẫn nội bộ theo hợp đồng.
- **AC-F06-04-04-01**: `GET /api/transactions` nhận bộ lọc `type` và `status`, áp dụng đồng thời với phạm vi giao dịch của user; giá trị không hợp lệ trả `400 VALIDATION_ERROR`. `/transactions` và alias `/my-transactions` cho phép kết hợp hai bộ lọc này.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F06-04-01-01-1` | `AC-F06-04-01-01` | Happy | Accept request có request cạnh tranh đang `PENDING` | Buyer được chọn nhận `PURCHASE_REQUEST_ACCEPTED`; buyer cạnh tranh nhận `PURCHASE_REQUEST_REJECTED` | `tests/transaction.test.ts` | Pass |
| `TC-F06-04-01-02-1` | `AC-F06-04-01-01` | Happy | Seller reject request `PENDING` | Buyer nhận `PURCHASE_REQUEST_REJECTED` | `tests/transaction.test.ts` | Pass |
| `TC-F06-04-02-01-1` | `AC-F06-04-02-01` | Happy | Một bên confirm khi bên còn lại chưa confirm | Chỉ đối tác nhận `TRANSACTION_CONFIRMED_BY_PARTNER` | `tests/transaction.test.ts` | Pass |
| `TC-F06-04-02-02-1` | `AC-F06-04-02-01` | Happy | Confirm thứ hai làm giao dịch hoàn tất | Buyer và seller cùng nhận `TRANSACTION_COMPLETED` | `tests/transaction.test.ts` | Pass |
| `TC-F06-04-03-01-1` | `AC-F06-04-03-01` | Happy | Một bên cancel giao dịch | Đối tác nhận `TRANSACTION_CANCELLED` | `tests/transaction.test.ts` | Pass |
| `TC-F06-04-04-01-1` | `AC-F06-04-04-01` | Happy | Lọc giao dịch buyer theo `type` và `status` | Prisma query kết hợp phạm vi buyer, type, status | `tests/transaction.test.ts` | Pass |
| `TC-F06-04-04-02-1` | `AC-F06-04-04-01` | Happy | Lọc giao dịch seller theo `type` | Prisma query giữ phạm vi seller và lọc type | `tests/transaction.test.ts` | Pass |
| `TC-F06-04-04-03-1` | `AC-F06-04-04-01` | Negative | Gọi API với `type` không hợp lệ | Trả `400 VALIDATION_ERROR` | `tests/transaction.test.ts` | Pass |
| `TC-F06-04-04-04-1` | `AC-F06-04-04-01` | Negative | Gọi API với `status` không hợp lệ | Trả `400 VALIDATION_ERROR` | `tests/transaction.test.ts` | Pass |
