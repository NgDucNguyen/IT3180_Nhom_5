# Feature Specification: F05 — Yêu cầu mua (Phía người mua)

- **Feature ID**: `F05`
- **Feature Folder**: `specs/005-purchase/`
- **Owner**: TV5 (Workflow Analyst — Purchase Request Owner)
- **Status**: Sprint 2 đã hoàn thành; Sprint 3 API và phát thông báo mua hàng đã có 10/10 TC Pass, chờ kiểm tra ghép nối NotificationBell với TV4
- **Created**: 2026-11-30
- **Legacy SRS**: [SRS phân hệ mua hàng](../../docs/srs/module-tv5-purchase.md)

---

## 1. Mục tiêu & Phạm vi

Cho phép người mua gửi yêu cầu mua trên tin đăng đang `ACTIVE` (mua đúng giá niêm yết với `offeredPrice = 0` hoặc đề xuất mức giá thương lượng là số nguyên dương ≤ Prisma Int kèm lời nhắn), xem và lọc danh sách yêu cầu mua cá nhân có phân trang, và hủy yêu cầu khi còn ở trạng thái `PENDING`.

Sprint 3 bổ sung quản lý thông báo cá nhân và phát thông báo cho người bán
khi người mua gửi hoặc hủy yêu cầu mua. API thông báo phục vụ giao diện
NotificationBell do TV4 triển khai.

Người dùng đã đăng nhập được xem và đánh dấu thông báo của chính mình.
Thông báo được lưu trong model Notification do TV2 cung cấp.

### Actors liên quan

| Actor                                    | Quyền & Tương tác                                                                                    |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Registered User (ACTIVE — Người mua)     | Gửi yêu cầu mua trên tin của người khác, xem/lọc danh sách yêu cầu của mình và hủy yêu cầu `PENDING` |
| Guest / User LOCKED                      | Bị chặn (`401` / `403`) khi gọi mọi API yêu cầu mua                                                  |
| Registered User (ACTIVE — Chủ thông báo) | Xem danh sách thông báo cá nhân, lọc chưa đọc, đánh dấu đọc một hoặc tất cả thông báo của mình       |

---

## 2. Cấu trúc Chức năng: UC → US → AC → TC

### UC-F05-01: Gửi yêu cầu mua thiết bị

- **Actor**: Registered User (ACTIVE)
- **Tiền điều kiện**: Đã đăng nhập; tin đăng tồn tại, `status = ACTIVE`, không thuộc chính người mua; không có yêu cầu `PENDING` của cùng người mua trên tin này.
- **Luồng chính**:
  1. Người mua mở trang chi tiết `/listings/[id]` và chọn Action Slot "Gửi yêu cầu mua".
  2. Nhập `offeredPrice` (`0` = đồng ý giá niêm yết, hoặc số nguyên dương ≤ `2.147.483.647`) và `message` (tùy chọn).
  3. Gửi `POST /api/purchase-requests`.
  4. Server kiểm tra điều kiện tin `ACTIVE` và không trùng `PENDING` trong `prisma.$transaction`, tạo `PurchaseRequest` trạng thái `PENDING` → trả `201`.
- **Luồng ngoại lệ**: Chưa đăng nhập (`401`), tự mua tin của chính mình (`403`), tin không tồn tại (`404`), tin không còn `ACTIVE` hoặc đang có yêu cầu `PENDING` trùng (`409`), `offeredPrice` âm/số lẻ/vượt Int (`400`).
- **Hậu điều kiện**: Tạo đúng 1 `PurchaseRequest` trạng thái `PENDING`; không khóa hay đổi trạng thái tin đăng.

#### US-F05-01-01: Gửi yêu cầu mua theo giá niêm yết hoặc giá thương lượng (Priority: P1)

> Là **Người mua**, tôi muốn gửi yêu cầu mua thiết bị theo giá niêm yết (`0`) hoặc mức giá đề xuất kèm lời nhắn để người bán xem xét chấp nhận.

**Acceptance Criteria (AC):**

- **AC-F05-01-01-01**: **Given** người mua đã đăng nhập, tin đang `ACTIVE` thuộc người bán khác và chưa có yêu cầu `PENDING` trùng, **When** gửi `POST /api/purchase-requests` với `offeredPrice = 0` hoặc số nguyên dương hợp lệ (≤ `2.147.483.647`), **Then** tạo `PurchaseRequest` trạng thái `PENDING`, `buyerId` lấy từ phiên và trả `201`.
- **AC-F05-01-01-02**: **Given** người mua đã từng hủy (`CANCELLED`) hoặc bị từ chối (`REJECTED`) trước đó thì được gửi lại; ngược lại nếu đang có yêu cầu `PENDING` trên cùng tin hoặc tin không còn `ACTIVE`, **When** gửi `POST /api/purchase-requests`, **Then** cho phép gửi lại (`201`) khi không có `PENDING`, và từ chối (`409 CONFLICT`) khi trùng `PENDING` hoặc tin không `ACTIVE`.
- **AC-F05-01-01-03**: **Given** người mua tự gửi yêu cầu lên tin của chính mình, Guest chưa đăng nhập, tin không tồn tại, hoặc `offeredPrice` âm/số thập phân/vượt Prisma Int, **When** gửi `POST /api/purchase-requests`, **Then** trả đúng mã lỗi `403 FORBIDDEN` (tự mua), `401 UNAUTHENTICATED`, `404 NOT_FOUND` hoặc `400 VALIDATION_ERROR`.

**Test Cases (TC) từ AC:**

| TC ID               | AC ID             | Loại     | Kịch bản kiểm thử                                                                          | Kết quả mong đợi                                                    | File Test                | Trạng thái |
| ------------------- | ----------------- | -------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- | ------------------------ | ---------- |
| `TC-F05-01-01-01-1` | `AC-F05-01-01-01` | Happy    | Gửi yêu cầu mua với `offeredPrice = 0` (đồng ý giá niêm yết) và với giá thương lượng dương | Trả `201`, tạo `PurchaseRequest` `PENDING` đúng `buyerId` của phiên | `tests/purchase.test.ts` | Pass       |
| `TC-F05-01-01-02-1` | `AC-F05-01-01-02` | Happy    | Gửi yêu cầu mua mới sau khi yêu cầu trước đã `CANCELLED` hoặc `REJECTED`                   | Trả `201`, tạo yêu cầu `PENDING` mới                                | `tests/purchase.test.ts` | Pass       |
| `TC-F05-01-01-02-2` | `AC-F05-01-01-02` | Negative | Gửi yêu cầu mua trùng khi đang có `PENDING` hoặc tin đang `IN_TRANSACTION`/`HIDDEN`        | Trả `409 CONFLICT`                                                  | `tests/purchase.test.ts` | Pass       |
| `TC-F05-01-01-03-1` | `AC-F05-01-01-03` | Security | Người bán tự gửi yêu cầu mua tin của chính mình hoặc Guest gọi API                         | Trả `403 FORBIDDEN` (tự mua) / `401 UNAUTHENTICATED` (Guest)        | `tests/purchase.test.ts` | Pass       |
| `TC-F05-01-01-03-2` | `AC-F05-01-01-03` | Negative | Gửi `offeredPrice < 0`, số thập phân, vượt Int hoặc `listingId` không tồn tại              | Trả `400 VALIDATION_ERROR` hoặc `404 NOT_FOUND`                     | `tests/purchase.test.ts` | Pass       |

---

### UC-F05-02: Xem & Lọc danh sách yêu cầu mua của tôi

- **Actor**: Registered User (Người mua)
- **Tiền điều kiện**: Đã đăng nhập.
- **Luồng chính**: Mở `/buyer/requests` (alias `/my-requests`) → gọi `GET /api/purchase-requests?status=...&page=1&limit=20` → trả danh sách yêu cầu của riêng user hiện tại, mới nhất trước, kèm thông tin tin đăng đính kèm.
- **Luồng ngoại lệ**: Guest (`401`), `status` lọc không hợp lệ (`400`).

#### US-F05-02-01: Theo dõi, lọc theo trạng thái và phân trang các yêu cầu mua đã gửi (Priority: P1)

> Là **Người mua**, tôi muốn xem danh sách yêu cầu mua của mình, lọc theo trạng thái (`PENDING`/`ACCEPTED`/`REJECTED`/`CANCELLED`) và xem thông tin tin đăng đính kèm để theo dõi tiến độ.

**Acceptance Criteria (AC):**

- **AC-F05-02-01-01**: **Given** người mua đã đăng nhập có nhiều yêu cầu mua ở các trạng thái khác nhau, **When** gọi `GET /api/purchase-requests` (có hoặc không có `status`, `page`, `limit`), **Then** trả `200 { data: { items, page, limit, total } }` chỉ gồm yêu cầu của chính người mua đó, mới nhất trước, kèm thông tin tin đăng và không lộ `passwordHash`.
- **AC-F05-02-01-02**: **Given** Guest chưa đăng nhập hoặc truyền `status` không thuộc danh sách hợp lệ, **When** gọi `GET /api/purchase-requests`, **Then** trả `401 UNAUTHENTICATED` hoặc `400 VALIDATION_ERROR`.

**Test Cases (TC) từ AC:**

| TC ID               | AC ID             | Loại     | Kịch bản kiểm thử                                                                         | Kết quả mong đợi                                                                 | File Test                | Trạng thái |
| ------------------- | ----------------- | -------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------ | ---------- |
| `TC-F05-02-01-01-1` | `AC-F05-02-01-01` | Happy    | Lấy danh sách yêu cầu mua của tôi có lọc `status=PENDING` và phân trang `page=1&limit=20` | Trả `200`, đúng yêu cầu của phiên, có thông tin listing, không lộ `passwordHash` | `tests/purchase.test.ts` | Pass       |
| `TC-F05-02-01-02-1` | `AC-F05-02-01-02` | Negative | Guest gọi API hoặc truyền `status=INVALID`                                                | Trả `401 UNAUTHENTICATED` hoặc `400 VALIDATION_ERROR`                            | `tests/purchase.test.ts` | Pass       |

---

### UC-F05-03: Hủy yêu cầu mua đang chờ xử lý

- **Actor**: Registered User (Chủ yêu cầu mua)
- **Tiền điều kiện**: Yêu cầu mua tồn tại, thuộc user hiện tại và đang ở trạng thái `PENDING`.
- **Luồng chính**: Bấm "Hủy yêu cầu" → gọi `PATCH /api/purchase-requests/[id]/cancel` → kiểm tra ownership và `assertPurchaseRequestTransition(PENDING, CANCELLED)` → cập nhật `CANCELLED` → trả `200`.
- **Luồng ngoại lệ**: Sai chủ yêu cầu (`403`), không tồn tại (`404`), yêu cầu đã `ACCEPTED`/`REJECTED`/`CANCELLED` (`409`).

#### US-F05-03-01: Hủy yêu cầu mua khi người bán chưa xử lý (Priority: P1)

> Là **Người mua**, tôi muốn hủy yêu cầu mua đang ở trạng thái `PENDING` khi thay đổi ý định trước khi người bán chấp nhận.

**Acceptance Criteria (AC):**

- **AC-F05-03-01-01**: **Given** chủ yêu cầu hủy `PurchaseRequest` đang `PENDING`, **When** gọi `PATCH /api/purchase-requests/[id]/cancel`, **Then** chuyển trạng thái sang `CANCELLED` qua `assertPurchaseRequestTransition` và trả `200`.
- **AC-F05-03-01-02**: **Given** yêu cầu đã `ACCEPTED`/`REJECTED`/`CANCELLED`, thuộc người khác hoặc không tồn tại, **When** gọi hủy, **Then** trả `409 CONFLICT`, `403 FORBIDDEN` hoặc `404 NOT_FOUND`.

**Test Cases (TC) từ AC:**

| TC ID               | AC ID             | Loại     | Kịch bản kiểm thử                                         | Kết quả mong đợi                        | File Test                | Trạng thái |
| ------------------- | ----------------- | -------- | --------------------------------------------------------- | --------------------------------------- | ------------------------ | ---------- |
| `TC-F05-03-01-01-1` | `AC-F05-03-01-01` | Happy    | Chủ yêu cầu hủy `PurchaseRequest` đang `PENDING`          | Trả `200`, `status === "CANCELLED"`     | `tests/purchase.test.ts` | Pass       |
| `TC-F05-03-01-02-1` | `AC-F05-03-01-02` | Negative | Hủy yêu cầu đã `ACCEPTED` hoặc hủy yêu cầu của người khác | Trả `409 CONFLICT` hoặc `403 FORBIDDEN` | `tests/purchase.test.ts` | Pass       |

---

### UC-F05-04: Quản lý thông báo cá nhân và thông báo yêu cầu mua

- **Actor**: Người dùng đã đăng nhập có tài khoản ACTIVE.
- **Tiền điều kiện**: Nền tảng Wave 0 đã được đồng bộ, model Notification và helper createNotification đã sẵn sàng.
- **Luồng chính**:
  1. Người dùng mở danh sách thông báo thông qua giao diện NotificationBell của TV4.
  2. Giao diện gọi GET /api/notifications với page, limit và unreadOnly.
  3. Server lấy user.id từ phiên, truy vấn thông báo của người đó và đếm tổng thông báo chưa đọc.
  4. Người dùng chọn một thông báo hoặc chọn đánh dấu tất cả đã đọc.
  5. Giao diện gọi API PATCH tương ứng, server kiểm tra quyền và cập nhật isRead.
  6. Khi người mua gửi hoặc hủy yêu cầu mua thành công, hệ thống tạo thông báo cho chủ tin trong cùng transaction nghiệp vụ.
- **Luồng ngoại lệ**: Chưa đăng nhập trả 401, tài khoản bị khóa trả 403, đánh dấu thông báo của người khác trả 403, thông báo không tồn tại trả 404.
- **Hậu điều kiện**: Chỉ thông báo thuộc người đang đăng nhập được cập nhật. Gửi hoặc hủy yêu cầu mua thành công tạo đúng thông báo cho chủ tin. Nếu transaction thất bại, các thay đổi trong transaction được hoàn tác.

#### US-F05-04-01: Theo dõi thông báo cá nhân và thay đổi yêu cầu mua (Priority: P1)

> Là người dùng đã đăng nhập, tôi muốn xem và quản lý trạng thái đã đọc của thông báo cá nhân. Khi là người bán, tôi muốn được thông báo về yêu cầu mua mới hoặc bị hủy để xử lý kịp thời.

**Acceptance Criteria (AC):**

- **AC-F05-04-01-01**: **Given** người dùng đã đăng nhập có nhiều thông báo, **When** gọi GET /api/notifications, **Then** trả 200 với items, unreadCount, page, limit và total. Items chỉ thuộc user hiện tại, sắp xếp mới nhất trước và chọn tường minh các trường id, type, title, message, link, isRead, createdAt. Phân trang mặc định page=1 và limit=10.
- **AC-F05-04-01-02**: **Given** người dùng có cả thông báo đã đọc và chưa đọc, **When** gọi GET với unreadOnly=true, **Then** items và total chỉ tính thông báo chưa đọc. unreadCount luôn là tổng thông báo chưa đọc của người dùng, độc lập với trang hiện tại.
- **AC-F05-04-01-03**: **Given** người dùng gọi PATCH /api/notifications/[id]/read, **When** thông báo thuộc người đó, **Then** cập nhật isRead=true và trả 200 với id, isRead. Gọi lại với thông báo đã đọc vẫn thành công. Nếu thuộc người khác trả 403, không tồn tại trả 404.
- **AC-F05-04-01-04**: **Given** người dùng có thông báo chưa đọc, **When** gọi PATCH /api/notifications/read-all, **Then** chỉ cập nhật thông báo chưa đọc của người đó và trả 200 với updatedCount. Nếu không còn thông báo chưa đọc, updatedCount bằng 0.
- **AC-F05-04-01-05**: **Given** khách chưa đăng nhập hoặc tài khoản bị khóa, **When** gọi bất kỳ API thông báo nào, **Then** trả 401 UNAUTHENTICATED hoặc 403 FORBIDDEN tương ứng và không thay đổi dữ liệu.
- **AC-F05-04-01-06**: **Given** người mua gửi yêu cầu mua hợp lệ, **When** tạo PurchaseRequest thành công, **Then** tạo đúng một thông báo PURCHASE_REQUEST_RECEIVED cho sellerId của tin, link=/transactions, isRead=false. Thao tác gửi bị từ chối không tạo thông báo.
- **AC-F05-04-01-07**: **Given** chủ yêu cầu hủy PurchaseRequest đang PENDING, **When** cập nhật CANCELLED thành công, **Then** tạo đúng một thông báo PURCHASE_REQUEST_CANCELLED cho sellerId của tin, link=/transactions, isRead=false. Hủy lại hoặc hủy không hợp lệ không tạo thêm thông báo.
- **AC-F05-04-01-08**: **Given** thao tác tạo hoặc hủy yêu cầu mua đang chạy trong transaction, **When** tạo thông báo thất bại, **Then** transaction được hoàn tác, dữ liệu yêu cầu mua giữ trạng thái trước thao tác.

**Test Cases (TC) từ AC:**

| TC ID             | AC ID           | Loại        | Kịch bản kiểm thử                                                    | Kết quả mong đợi                                                           | File Test                  | Trạng thái |
| ----------------- | --------------- | ----------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------- | ---------- |
| `TC-F05-04-01-01-1` | `AC-F05-04-01-01` | Happy       | Lấy danh sách có phân trang, có cả thông báo của người khác trong DB | Trả đúng dữ liệu cá nhân, thứ tự, page, limit, total và unreadCount        | `tests/notification.test.ts` | Pass    |
| `TC-F05-04-01-02-1` | `AC-F05-04-01-02` | Happy       | Lọc unreadOnly=true, chuyển trang và đối chiếu số chưa đọc           | Items và total chỉ tính chưa đọc, unreadCount không bị giới hạn theo trang | `tests/notification.test.ts` | Pass    |
| `TC-F05-04-01-03-1` | `AC-F05-04-01-03` | Happy       | Đánh dấu thông báo của mình đã đọc, sau đó gọi lại                   | Cả hai lần trả 200, isRead=true                                            | `tests/notification.test.ts` | Pass    |
| `TC-F05-04-01-03-2` | `AC-F05-04-01-03` | Security    | Đánh dấu thông báo của người khác và ID không tồn tại                | Trả 403 và 404 tương ứng, dữ liệu giữ nguyên                               | `tests/notification.test.ts` | Pass    |
| `TC-F05-04-01-04-1` | `AC-F05-04-01-04` | Happy       | Đánh dấu tất cả đã đọc, sau đó gọi lại                               | Chỉ cập nhật thông báo của phiên, updatedCount đúng, lần sau bằng 0        | `tests/notification.test.ts` | Pass    |
| `TC-F05-04-01-05-1` | `AC-F05-04-01-05` | Security    | Guest và tài khoản LOCKED gọi cả ba API                              | Trả 401 hoặc 403 tương ứng, không cập nhật thông báo                       | `tests/notification.test.ts` | Pass    |
| `TC-F05-04-01-06-1` | `AC-F05-04-01-06` | Integration | Gửi yêu cầu mua hợp lệ và thử gửi trùng                              | Tạo đúng thông báo cho seller khi thành công, gửi trùng không tạo thêm     | `tests/purchase.test.ts` | Pass    |
| `TC-F05-04-01-07-1` | `AC-F05-04-01-07` | Integration | Hủy yêu cầu PENDING rồi thử hủy lại                                  | Tạo đúng thông báo hủy cho seller, lần hủy bị từ chối không tạo thêm       | `tests/purchase.test.ts` | Pass    |
| `TC-F05-04-01-08-1` | `AC-F05-04-01-08` | Negative    | Tạo thông báo thất bại trong transaction tạo yêu cầu                 | PurchaseRequest mới không được lưu                                         | `tests/purchase.test.ts` | Pass    |
| `TC-F05-04-01-08-2` | `AC-F05-04-01-08` | Negative    | Tạo thông báo thất bại trong transaction hủy yêu cầu                 | Yêu cầu giữ trạng thái PENDING                                             | `tests/purchase.test.ts` | Pass    |

---

## 3. Ràng buộc dữ liệu, Trạng thái & Hợp đồng API

- **API Endpoints**: `POST /api/purchase-requests`, `GET /api/purchase-requests`, `PATCH /api/purchase-requests/[id]/cancel`.
- **UI Routes**: `/buyer/requests`, `/my-requests`, Action Slot `data-slot="tv5-purchase-action"` trên `/listings/[id]`.
- **UI bàn giao TV5**: trang quản lý hỗ trợ lọc/phân trang trên URL, xác nhận hủy,
  trạng thái rỗng/lỗi và gửi lại; `PurchaseRequestButton` + `PurchaseRequestForm`
  sẵn sàng để TV4 gắn vào Action Slot. Không sửa `ListingActionSlots.tsx` thuộc TV4.
- **Kiểm chứng UI**: smoke test HTTP kiểm tra render trang/alias/bộ lọc/phân trang/hủy.
  Chưa tự động kiểm tra click modal hoặc responsive bằng trình duyệt vì browser host không khả dụng.
- **State Machine**: `PENDING → CANCELLED` (dùng `assertPurchaseRequestTransition` từ `src/lib/listing-state.ts`).

---

### Hợp đồng thông báo Sprint 3

| API                                | Đầu vào                            | Kết quả thành công                                      |
| ---------------------------------- | ---------------------------------- | ------------------------------------------------------- |
| GET /api/notifications             | page=1, limit=10, unreadOnly=false | 200 với data gồm items, unreadCount, page, limit, total |
| PATCH /api/notifications/[id]/read | id thông báo trên URL              | 200 với data gồm id và isRead=true                      |
| PATCH /api/notifications/read-all  | Không yêu cầu body                 | 200 với data gồm updatedCount                           |

- Cả ba API sử dụng requireUser và danh tính từ phiên đăng nhập.
- PATCH kiểm tra same-origin trước khi cập nhật dữ liệu.
- Các route dùng định dạng phản hồi chung của src/lib/api-response.ts.
- Helper getPagination được dùng cho phân trang, API thông báo đặt mặc định limit=10 theo hợp đồng Sprint 3.
- Thông báo mua hàng dùng NOTIFICATION_TYPE từ src/lib/constants.ts.
- createNotification được import từ src/lib/notifications.ts và nhận tx của transaction nghiệp vụ.
- NotificationBell và Navbar do TV4 phụ trách.
- unreadOnly chỉ nhận true hoặc false. Giá trị khác trả 400 VALIDATION_ERROR.
- Phân trang dùng getPagination, chuẩn hóa page và limit luôn dương, từ chối page hoặc skip vượt giới hạn số nguyên an toàn bằng 400 VALIDATION_ERROR.

## 4. Bảng truy vết nhanh của chức năng

| Feature | UC          | US             | AC                | TC                                       | File hiện thực                                       | File kiểm thử            |
| ------- | ----------- | -------------- | ----------------- | ---------------------------------------- | ---------------------------------------------------- | ------------------------ |
| `F05`   | `UC-F05-01` | `US-F05-01-01` | `AC-F05-01-01-01` | `TC-F05-01-01-01-1`                      | `src/app/api/purchase-requests/route.ts`             | `tests/purchase.test.ts` |
| `F05`   | `UC-F05-01` | `US-F05-01-01` | `AC-F05-01-01-02` | `TC-F05-01-01-02-1`, `TC-F05-01-01-02-2` | `src/app/api/purchase-requests/route.ts`             | `tests/purchase.test.ts` |
| `F05`   | `UC-F05-01` | `US-F05-01-01` | `AC-F05-01-01-03` | `TC-F05-01-01-03-1`, `TC-F05-01-01-03-2` | `src/app/api/purchase-requests/route.ts`             | `tests/purchase.test.ts` |
| `F05`   | `UC-F05-02` | `US-F05-02-01` | `AC-F05-02-01-01` | `TC-F05-02-01-01-1`                      | `src/app/api/purchase-requests/route.ts`             | `tests/purchase.test.ts` |
| `F05`   | `UC-F05-02` | `US-F05-02-01` | `AC-F05-02-01-02` | `TC-F05-02-01-02-1`                      | `src/app/api/purchase-requests/route.ts`             | `tests/purchase.test.ts` |
| `F05`   | `UC-F05-03` | `US-F05-03-01` | `AC-F05-03-01-01` | `TC-F05-03-01-01-1`                      | `src/app/api/purchase-requests/[id]/cancel/route.ts` | `tests/purchase.test.ts` |
| `F05`   | `UC-F05-03` | `US-F05-03-01` | `AC-F05-03-01-02` | `TC-F05-03-01-02-1`                      | `src/app/api/purchase-requests/[id]/cancel/route.ts` | `tests/purchase.test.ts` |
| F05 | UC-F05-04 | US-F05-04-01 | AC-F05-04-01-01 | TC-F05-04-01-01-1 | src/app/api/notifications/route.ts | tests/notification.test.ts |
| F05 | UC-F05-04 | US-F05-04-01 | AC-F05-04-01-02 | TC-F05-04-01-02-1 | src/app/api/notifications/route.ts | tests/notification.test.ts |
| F05 | UC-F05-04 | US-F05-04-01 | AC-F05-04-01-03 | TC-F05-04-01-03-1, TC-F05-04-01-03-2 | src/app/api/notifications/[id]/read/route.ts | tests/notification.test.ts |
| F05 | UC-F05-04 | US-F05-04-01 | AC-F05-04-01-04 | TC-F05-04-01-04-1 | src/app/api/notifications/read-all/route.ts | tests/notification.test.ts |
| F05 | UC-F05-04 | US-F05-04-01 | AC-F05-04-01-05 | TC-F05-04-01-05-1 | `src/app/api/notifications/**` | tests/notification.test.ts |
| F05 | UC-F05-04 | US-F05-04-01 | AC-F05-04-01-06 | TC-F05-04-01-06-1 | src/features/purchase/service.ts | tests/purchase.test.ts |
| F05 | UC-F05-04 | US-F05-04-01 | AC-F05-04-01-07 | TC-F05-04-01-07-1 | src/features/purchase/service.ts | tests/purchase.test.ts |
| F05 | UC-F05-04 | US-F05-04-01 | AC-F05-04-01-08 | TC-F05-04-01-08-1, TC-F05-04-01-08-2 | src/features/purchase/service.ts | tests/purchase.test.ts |
