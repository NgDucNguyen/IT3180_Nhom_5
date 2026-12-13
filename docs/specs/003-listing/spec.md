# Feature Specification: F03 — Đăng tin & Quản lý tin bán

- **Feature ID**: `F03`
- **Feature Folder**: `docs/specs/003-listing/`
- **Owner**: TV3 (BA Lead — Listing Owner)
- **Status**: Implemented (Sprint 3 UC-F03-05 và các chức năng Sprint 1–2)
- **Created**: 2026-11-30
- **Updated**: 2026-12-13
- **Legacy SRS**: `docs/srs/module-tv3-listing.md`

---

## 1. Mục tiêu & Phạm vi

Cho phép người dùng đăng bán thiết bị điện tử (kèm giá VND, tình trạng, thông số `specsJson`, ảnh `imagesJson`, tùy chọn nhận trao đổi), xem danh sách tin cá nhân theo mọi trạng thái, chỉnh sửa nội dung (kích hoạt duyệt lại nếu nội dung `ACTIVE`/`HIDDEN` thay đổi hoặc tin đang `REJECTED`) và ẩn/bỏ ẩn tin đã duyệt.

### Actors liên quan

| Actor | Quyền & Tương tác |
|---|---|
| Thành viên USER hoặc SELLER tương thích cũ (ACTIVE) | Tạo tin, upload ảnh; xem/sửa/ẩn/bỏ ẩn tin thuộc sở hữu; không cần nâng cấp Shop |
| Guest / User LOCKED | Bị chặn (`401` / `403`) khi gọi API quản lý tin |

---

## 2. Cấu trúc Chức năng: UC → US → AC → TC

### UC-F03-01: Tạo tin đăng mới

- **Actor**: Thành viên USER/SELLER, tài khoản ACTIVE; ADMIN không được tạo tin.
- **Tiền điều kiện**: Phiên thành viên hợp lệ; chọn Category/Brand tồn tại hoặc nhập tên mới hợp lệ để service xử lý trong transaction.
- **Luồng chính**: Mở `/listings/create` → nhập thông tin thiết bị → `POST /api/listings` → lấy `sellerId` từ phiên, kiểm tra catalog và chấm rủi ro bằng helper TV2 → tạo tin ACTIVE nếu tự duyệt, còn lại PENDING → trả `201` kèm `moderation`.
- **Luồng ngoại lệ**: Chưa đăng nhập (`401`), bị khóa/khác origin (`403`), dữ liệu sai hoặc Category/Brand không tồn tại (`400`).

#### US-F03-01-01: Đăng bán thiết bị kèm thông số và tùy chọn trao đổi (Priority: P1)

> Là **Người bán**, tôi muốn đăng tin bán thiết bị kèm giá, tình trạng, thông số và tùy chọn nhận trao đổi để chờ Admin duyệt hiển thị.

**Acceptance Criteria (AC):**

- **AC-F03-01-01-01**: **Given** thành viên ACTIVE đã đăng nhập, payload hợp lệ và tài khoản mới chưa đủ điều kiện tự duyệt như fixture F03, **When** gửi `POST /api/listings`, **Then** trả `201` với `status = "PENDING"`, `sellerId` lấy từ phiên và bỏ qua mọi `status`/`sellerId` giả mạo từ client. Trên main hiện hành, tài khoản đủ điều kiện tự duyệt được tạo ACTIVE theo `evaluateListingAutoModeration`, không lấy status từ payload.
- **AC-F03-01-01-02**: **Given** giá ≤ 0 / số lẻ / vượt Prisma Int, tiêu đề/mô tả/condition/JSON sai, hoặc `categoryId`/`brandId` không tồn tại, **When** gửi `POST /api/listings`, **Then** trả `400 VALIDATION_ERROR` và không ghi vào DB.
- **AC-F03-01-01-03**: **Given** request ghi đến từ origin khác, **When** gọi POST/PATCH của module F03, **Then** trả `403 FORBIDDEN` và không ghi dữ liệu. Đây là guard dùng chung cho các thao tác ghi tin.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F03-01-01-01-1` | `AC-F03-01-01-01` | Happy | Tạo tin hợp lệ, trim dữ liệu và kiểm tra response/DB | Trả `201/PENDING`, đúng chủ tin, không lộ mật khẩu | `tests/listing.test.ts` | Pass |
| `TC-F03-01-01-01-2` | `AC-F03-01-01-01` | Security | Client giả mạo sellerId và status ACTIVE | Bỏ qua trường giả mạo, tin vẫn thuộc phiên và PENDING | `tests/listing.test.ts` | Pass |
| `TC-F03-01-01-01-3` | `AC-F03-01-01-01` | Edge | Bỏ trống trường tùy chọn, tắt nhận trao đổi | Tạo thành công, trường tùy chọn và ghi chú trả null | `tests/listing.test.ts` | Pass |
| `TC-F03-01-01-02-1` | `AC-F03-01-01-02` | Negative | Giá âm, bằng 0, số lẻ, vượt Int hoặc sai kiểu | Trả `400 VALIDATION_ERROR`, không tạo bản ghi | `tests/listing.test.ts` | Pass |
| `TC-F03-01-01-02-2` | `AC-F03-01-01-02` | Negative | Title/description/condition/JSON sai hoặc catalog không tồn tại | Trả 400 và số bản ghi không đổi | `tests/listing.test.ts` | Pass |
| `TC-F03-01-01-02-3` | `AC-F03-01-01-02` | Negative | Body null, mảng hoặc chuỗi | Trả 400 VALIDATION_ERROR | `tests/listing.test.ts` | Pass |
| `TC-F03-01-01-02-4` | `AC-F03-01-01-02` | Negative | Body JSON hỏng | Trả 400 VALIDATION_ERROR | `tests/listing.test.ts` | Pass |
| `TC-F03-01-01-03-1` | `AC-F03-01-01-03` | Security | Request tạo, sửa hoặc ẩn tin đến từ origin khác | Trả 403 FORBIDDEN | `tests/listing.test.ts` | Pass |

---

### UC-F03-02: Xem danh sách tin đăng của tôi

- **Actor**: Registered User (ACTIVE)
- **Luồng chính**: Mở `/seller/listings` → trang SSR gọi service tin cá nhân; client API dùng `GET /api/listings?mine=true` → trả đủ 7 trạng thái, mới nhất trước, có lọc `status` và phân trang `page`/`limit`.
- **Luồng ngoại lệ**: Guest (`401`), truyền `sellerId` khác phiên (`403`), tham số sai (`400`).

#### US-F03-02-01: Theo dõi trạng thái tất cả tin đăng cá nhân (Priority: P1)

> Là **Người bán**, tôi muốn xem, lọc theo trạng thái và phân trang tất cả tin đăng của riêng mình để tiện quản lý.

**Acceptance Criteria (AC):**

- **AC-F03-02-01-01**: **Given** người dùng đã đăng nhập có nhiều tin ở các trạng thái khác nhau, **When** gọi `GET /api/listings?mine=true`, **Then** trả `200` gồm đủ trạng thái của riêng user đó, sắp xếp mới nhất trước và đúng cấu trúc `{ items, page, limit, total }`.
- **AC-F03-02-01-02**: **Given** Guest, phiên hỏng, tài khoản LOCKED hoặc user truyền `sellerId` của người khác, **When** gọi `GET /api/listings?mine=true`, **Then** trả `401` (thiếu/hỏng phiên) hoặc `403` (LOCKED/sai chủ sở hữu).
- **AC-F03-02-01-03**: **Given** các tham số query cần chuẩn hóa hoặc không hợp lệ, **When** lấy tin cá nhân, **Then** page/limit bắt đầu từ 1, limit tối đa 100; thiếu `mine=true`, status sai hoặc page vượt giới hạn số an toàn trả `400 VALIDATION_ERROR`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F03-02-01-01-1` | `AC-F03-02-01-01` | Happy | Lấy đủ bảy trạng thái của phiên, mới nhất trước | Đúng items/page/limit/total, không lộ mật khẩu | `tests/listing.test.ts` | Pass |
| `TC-F03-02-01-01-2` | `AC-F03-02-01-01` | Happy | Lọc status và chuyển trang | Không trùng tin giữa các trang, total và bộ lọc đúng | `tests/listing.test.ts` | Pass |
| `TC-F03-02-01-01-3` | `AC-F03-02-01-01` | Edge | User chưa có tin | Trả items rỗng, total bằng 0 | `tests/listing.test.ts` | Pass |
| `TC-F03-02-01-02-1` | `AC-F03-02-01-02` | Security | Guest/phiên hỏng đọc tin riêng; đồng thời kiểm tra guard tạo/sửa/ẩn | Trả 401 UNAUTHENTICATED | `tests/listing.test.ts` | Pass |
| `TC-F03-02-01-02-2` | `AC-F03-02-01-02` | Security | Truyền sellerId khác phiên | Trả 403 FORBIDDEN | `tests/listing.test.ts` | Pass |
| `TC-F03-02-01-02-3` | `AC-F03-02-01-02` | Security | Tài khoản có phiên bị khóa sau khi đăng nhập | GET và tạo tin đều trả 403 | `tests/listing.test.ts` | Pass |
| `TC-F03-02-01-03-1` | `AC-F03-02-01-03` | Edge | Page âm, limit quá lớn hoặc số dương nhỏ hơn 1 | Page/limit chuẩn hóa từ 1, limit không vượt 100 | `tests/listing.test.ts` | Pass |
| `TC-F03-02-01-03-2` | `AC-F03-02-01-03` | Negative | Mine/status/page không hợp lệ | Trả 400 VALIDATION_ERROR | `tests/listing.test.ts` | Pass |

---

### UC-F03-03: Chỉnh sửa tin đăng

- **Actor**: Chủ tin (ACTIVE)
- **Luồng chính**: Gửi `PATCH /api/listings/[id]` → kiểm tra ownership & `isListingEditable` → nếu tin `ACTIVE`/`HIDDEN` có đổi nội dung hoặc đang `REJECTED` thì gọi `assertListingTransition` và chuyển về `PENDING` → trả `200`. UI cảnh báo trước khi sửa HIDDEN và báo "Chờ duyệt lại" sau khi lưu.
- **Luồng ngoại lệ**: Sai chủ tin (`403`), không tồn tại (`404`), đang `IN_TRANSACTION`/`SOLD`/`EXCHANGED` hoặc xung đột đồng thời (`409`).

#### US-F03-03-01: Cập nhật nội dung tin đăng và gửi duyệt lại (Priority: P1)

> Là **Chủ tin**, tôi muốn sửa thông tin thiết bị hợp lệ và gửi duyệt lại khi cần thiết.

**Acceptance Criteria (AC):**

- **AC-F03-03-01-01**: **Given** chủ tin thay đổi nội dung tin `ACTIVE`/`HIDDEN` hoặc lưu lại tin `REJECTED`, **When** gửi `PATCH /api/listings/[id]`, **Then** cập nhật thành công (`200`) và chuyển về `PENDING` bằng helper TV2. Không được bỏ ẩn tin PENDING để lách duyệt; UI thông báo rõ "Chờ duyệt lại" khi sửa HIDDEN.
- **AC-F03-03-01-02**: **Given** tin đang `IN_TRANSACTION`/`SOLD`/`EXCHANGED` hoặc người gọi không phải chủ tin, **When** gửi `PATCH /api/listings/[id]`, **Then** trả `409 CONFLICT` (trạng thái khóa/cuối) hoặc `403 FORBIDDEN` (sai chủ sở hữu).
- **AC-F03-03-01-03**: **Given** PATCH hợp lệ chỉ chứa một phần nội dung hoặc lưu không đổi nội dung, **When** chủ tin lưu, **Then** giữ các trường không gửi, bỏ qua sellerId/status giả mạo, xóa exchangePreference nếu tắt nhận trao đổi; tin PENDING giữ PENDING, ACTIVE/HIDDEN không đổi nội dung giữ nguyên trạng thái.
- **AC-F03-03-01-04**: **Given** PATCH rỗng/sai dữ liệu/tham chiếu catalog sai hoặc id không tồn tại, **When** gửi cập nhật, **Then** trả 400 VALIDATION_ERROR hoặc 404 NOT_FOUND và không ghi nội dung hay trạng thái mới.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F03-03-01-01-1` | `AC-F03-03-01-01` | Happy | Chủ tin sửa tiêu đề/giá của tin `ACTIVE` và tin `REJECTED` | Trả `200`, `status` chuyển về `PENDING` | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-01-2` | `AC-F03-03-01-01` | Security/Rule | Chủ tin sửa nội dung tin đang `HIDDEN` (quy tắc chống lách duyệt Sprint 2) | Trả `200`, `status` chuyển về `PENDING` chờ duyệt lại | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-01-3` | `AC-F03-03-01-01` | Security/Rule | ACTIVE → ẩn → sửa HIDDEN → thử bỏ ẩn | Tin về PENDING, bỏ ẩn trả 409, nội dung mới chưa công khai | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-02-1` | `AC-F03-03-01-02` | Negative | Sửa tin `IN_TRANSACTION`/`SOLD`/`EXCHANGED` hoặc user khác sửa tin | Trả `409 CONFLICT` hoặc `403 FORBIDDEN` | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-02-2` | `AC-F03-03-01-02` | Security | User khác sửa tin ACTIVE/HIDDEN | Trả 403, nội dung và trạng thái cũ giữ nguyên | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-03-1` | `AC-F03-03-01-03` | Happy | Sửa giá và bỏ thương hiệu trên tin PENDING | Chỉ cập nhật trường gửi, giữ PENDING và tiêu đề cũ | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-03-2` | `AC-F03-03-01-03` | Security | Tắt trao đổi kèm sellerId/status giả mạo | Xóa ghi chú, giữ owner và trạng thái hợp lệ | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-03-3` | `AC-F03-03-01-03` | Edge | Lưu không đổi nội dung ACTIVE/HIDDEN | Giữ trạng thái/updatedAt; HIDDEN vẫn có thể bỏ ẩn | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-04-1` | `AC-F03-03-01-04` | Negative | PATCH rỗng hoặc sai dữ liệu trên ACTIVE/HIDDEN | Trả 400, nội dung và trạng thái không đổi | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-04-2` | `AC-F03-03-01-04` | Negative | Sửa hoặc ẩn id không tồn tại | Trả 404 NOT_FOUND | `tests/listing.test.ts` | Pass |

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
| `TC-F03-04-01-02-2` | `AC-F03-04-01-02` | Security | User khác ẩn tin ACTIVE/HIDDEN | Trả 403, trạng thái cũ giữ nguyên | `tests/listing.test.ts` | Pass |

---

### UC-F03-05: Upload ảnh trực tiếp và quản lý gallery tin đăng

- **Actor** — Thành viên `USER` hoặc `SELLER` tương thích cũ, tài khoản `ACTIVE`.
- **Luồng chính** — Tại form tạo/sửa tin, người bán chọn ảnh từ máy. API upload trả URL theo thứ tự nhận. Form hiển thị ảnh xem trước, cho phép gỡ ảnh và chọn ảnh bìa. Khi lưu tin, URL ảnh bìa nằm ở `imagesJson[0]`.
- **Luồng ngoại lệ** — Request sai định dạng, vượt giới hạn hoặc có đường dẫn không hợp lệ nhận `400`. Khách nhận `401`. Tài khoản thiếu quyền hoặc nguồn gửi không hợp lệ nhận `403`. Khi upload lỗi, các ảnh đã có trong form vẫn hiển thị để người bán tiếp tục thao tác.

#### US-F03-05-01: Đăng và sắp xếp ảnh thiết bị

> Là người bán, tôi muốn tải ảnh thiết bị từ máy và chọn ảnh bìa để người mua xem được tình trạng thiết bị.

- **AC-F03-05-01-01**: Given người bán gửi 1–5 ảnh qua field multipart `file` hoặc `files`, When MIME và chữ ký JPEG/PNG/WebP hợp lệ, mỗi ảnh ≤ 5 MB, Then API lưu ảnh với tên UUID, trả `201` và `data.urls` theo thứ tự tải lên.
- **AC-F03-05-01-02**: Given multipart thiếu ảnh, sai định dạng/chữ ký hoặc vượt giới hạn, When gọi API upload, Then trả `400 VALIDATION_ERROR` và không lưu ảnh của lô lỗi.
- **AC-F03-05-01-03**: Given khách, tài khoản thiếu quyền bán hoặc request khác origin, When gọi API upload, Then trả `401` hoặc `403` tương ứng.
- **AC-F03-05-01-04**: Given gallery mới hoặc gallery được chỉnh sửa, When tạo/sửa tin, Then chỉ lưu tối đa 5 đường dẫn thuộc `/uploads/listings/` hoặc `/images/`, giữ đúng thứ tự và chặn path traversal. Tin cũ vẫn lưu được thay đổi nội dung khác khi giữ nguyên ảnh.
- **AC-F03-05-01-05**: Given người bán gỡ ảnh hoặc chọn ảnh bìa, When lưu tin, Then máy chủ lưu danh sách đã cập nhật với ảnh bìa ở đầu. Thay đổi gallery của tin `ACTIVE` hoặc `HIDDEN` đưa tin về `PENDING`.

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F03-05-01-01-1` | `AC-F03-05-01-01` | Happy | Upload JPEG, PNG, WebP bằng hai tên field | `201`, tên UUID đúng định dạng, file đúng dữ liệu và thứ tự | `tests/listing.test.ts` | Pass |
| `TC-F03-05-01-02-1` | `AC-F03-05-01-02` | Negative | Lô có file giả MIME, sai chữ ký hoặc multipart hỏng/rỗng | `400`, không có ảnh mới | `tests/listing.test.ts` | Pass |
| `TC-F03-05-01-02-2` | `AC-F03-05-01-02` | Boundary | Ảnh vượt 5 MB hoặc lô vượt 5 ảnh | `400`, không có ảnh mới | `tests/listing.test.ts` | Pass |
| `TC-F03-05-01-03-1` | `AC-F03-05-01-03` | Security | Khách, ADMIN và thành viên khác origin upload | `401` hoặc `403` tương ứng | `tests/listing.test.ts` | Pass |
| `TC-F03-05-01-04-1` | `AC-F03-05-01-04` | Boundary | Gửi URL ngoài, đường dẫn không an toàn hoặc hơn 5 ảnh | `400` khi tạo/sửa | `tests/listing.test.ts` | Pass |
| `TC-F03-05-01-04-2` | `AC-F03-05-01-04` | Regression | Sửa nội dung tin cũ có URL ảnh ngoài, giữ nguyên gallery | Nội dung mới được lưu và ảnh cũ vẫn còn | `tests/listing.test.ts` | Pass |
| `TC-F03-05-01-05-1` | `AC-F03-05-01-05` | Happy | Tạo tin với ảnh upload, đổi ảnh bìa và gỡ ảnh khỏi tin | Lưu đúng thứ tự và đưa tin đã duyệt về `PENDING` | `tests/listing.test.ts` | Pass |

## 3. Ràng buộc dữ liệu, Trạng thái & Hợp đồng API

- **API Endpoints** — `POST /api/listings`, `GET /api/listings?mine=true`, `PATCH /api/listings/[id]`, `PATCH /api/listings/[id]/hide`, `POST /api/listings/upload`.
- **Upload** — `multipart/form-data` với `file` hoặc `files`. Phản hồi `201` có dạng `{ "data": { "urls": ["/uploads/listings/<uuid>.webp"] } }`. Gỡ ảnh trong form chỉ bỏ tham chiếu khỏi gallery.
- **UI Routes**: `/listings/create`, `/seller/listings`. Alias `/my-listings` thuộc hồ sơ cũ, đã bị main dọn bỏ.
- **Duyệt lại**: ACTIVE/HIDDEN chỉ về PENDING khi nội dung thực sự đổi sau chuẩn hóa; REJECTED có thể gửi duyệt lại. Lưu không đổi HIDDEN không làm mất quyền bỏ ẩn tin đã duyệt.
- **Tính nguyên tử**: Giữ transaction và điều kiện id/sellerId/status/updatedAt khi ghi. Bỏ ẩn không được tự kích hoạt tin PENDING.
- **Kiểm thử tham số hóa**: Một mã TC định danh một kịch bản; các dòng `it.each` chạy nhiều biến thể dữ liệu của cùng kịch bản. Mọi tên test đều mang TC và AC trong bảng tương ứng.

---

## 4. Bảng truy vết nhanh của chức năng

| Feature | UC | US | AC | TC | File hiện thực | File kiểm thử |
|---|---|---|---|---|---|---|
| `F03` | `UC-F03-01` | `US-F03-01-01` | `AC-F03-01-01-01` | `TC-F03-01-01-01-1` | `src/app/api/listings/route.ts`, `src/features/listing/service.ts` | `tests/listing.test.ts` |
| `F03` | `UC-F03-01` | `US-F03-01-01` | `AC-F03-01-01-02` | `TC-F03-01-01-02-1` | `src/features/listing/validation.ts` | `tests/listing.test.ts` |
| `F03` | `UC-F03-02` | `US-F03-02-01` | `AC-F03-02-01-01` | `TC-F03-02-01-01-1` | `src/app/api/listings/route.ts`, `src/features/listing/service.ts` | `tests/listing.test.ts` |
| `F03` | `UC-F03-02` | `US-F03-02-01` | `AC-F03-02-01-02` | `TC-F03-02-01-02-1` | `src/app/api/listings/route.ts` | `tests/listing.test.ts` |
| `F03` | `UC-F03-03` | `US-F03-03-01` | `AC-F03-03-01-01` | `TC-F03-03-01-01-1` | `src/app/api/listings/[id]/route.ts`, `src/features/listing/service.ts` | `tests/listing.test.ts` |
| `F03` | `UC-F03-03` | `US-F03-03-01` | `AC-F03-03-01-01` | `TC-F03-03-01-01-2`, `TC-F03-03-01-01-3` | `src/features/listing/service.ts`, `src/features/listing/components/ListingForm.tsx`, `src/features/listing/components/SellerListings.tsx` | `tests/listing.test.ts`, `src/features/listing/browser-sprint2-check.mjs` |
| `F03` | `UC-F03-03` | `US-F03-03-01` | `AC-F03-03-01-02` | `TC-F03-03-01-02-1` | `src/app/api/listings/[id]/route.ts` | `tests/listing.test.ts` |
| `F03` | `UC-F03-04` | `US-F03-04-01` | `AC-F03-04-01-01` | `TC-F03-04-01-01-1` | `src/app/api/listings/[id]/hide/route.ts` | `tests/listing.test.ts` |
| `F03` | `UC-F03-04` | `US-F03-04-01` | `AC-F03-04-01-02` | `TC-F03-04-01-02-1` | `src/app/api/listings/[id]/hide/route.ts` | `tests/listing.test.ts` |
| `F03` | `UC-F03-05` | `US-F03-05-01` | `AC-F03-05-01-01`–`03` | `TC-F03-05-01-01-1`, `TC-F03-05-01-02-1`, `TC-F03-05-01-02-2`, `TC-F03-05-01-03-1` | `src/app/api/listings/upload/route.ts`, `src/features/listing/upload.ts` | `tests/listing.test.ts` |
| `F03` | `UC-F03-05` | `US-F03-05-01` | `AC-F03-05-01-04`–`05` | `TC-F03-05-01-04-1`, `TC-F03-05-01-04-2`, `TC-F03-05-01-05-1` | `src/features/listing/validation.ts`, `src/features/listing/service.ts`, `src/features/listing/components/ListingForm.tsx` | `tests/listing.test.ts` |

Các TC hồi quy bổ sung nằm trong bảng của từng Use Case phía trên. Ma trận lịch
sử đã chuyển sang `docs/specs/traceability-matrix.md`. Main đã xóa script trace;
tình trạng lệnh gốc và kiểm tra bổ trợ sau tích hợp được ghi ở T021.

## 5. Hồ sơ hoàn thiện báo cáo — ngày 2026-12-11

Nguồn đối chiếu: phần TV3 trong `to_complete_project.pdf` (trang 11–13) và
`diagram-standards.md` do người dùng cung cấp. Đây là yêu cầu bổ sung tài liệu,
không mở rộng nghiệp vụ, schema hoặc phân vùng ghi trong AGENTS.md.

| Mã đầu ra | Nội dung và tiêu chí hoàn thành | Vị trí trong vùng TV3 |
|---|---|---|
| DOC-F03-01 | Bốn UC có metadata, luồng chính/ngoại lệ 3 cột, ánh xạ UC-LST cũ sang UC-F03; quyền tạo tin SELLER khớp code | `docs/srs/module-tv3-listing.md` |
| DOC-F03-02 | Bốn Use Case Diagram tổng quan/cụm nghiệp vụ có Shop, Cart, include/extend đúng nghĩa; phân biệt vai trò USER/SELLER/ADMIN, Guest và actor trừu tượng; có glossary | `docs/srs/overview.md` |
| DOC-F03-03 | Tổng hợp đúng 34 US F01–F08 hiện có, dẫn đến AC gốc; bổ sung 4 US-SHP-01–04 và tiêu chí chấp nhận dựa trên API Shop thật | `docs/srs/overview.md` |
| DOC-F03-04 | Có Activity chia làn và Sequence luồng chính/nhánh lỗi cho từng UC F03, caption đánh số, guard; tên hàm/route và trạng thái đối chiếu nguồn thật | `docs/srs/module-tv3-listing.md` |
| DOC-F03-05 | Đặc tả UI-LST-01–12 cho create/seller/my-listings, kiểm chứng trên browser bằng fixture riêng, có kết quả thật và bằng chứng local | `src/features/listing/README.md`, script/evidence trong `src/features/listing/` |
| DOC-F03-06 | Mục lục SRS đủ 8 module, tóm tắt đóng góp TV3 và nội dung dùng cho báo cáo/PR; kiểm tra Mermaid và chạy check/build/trace sau hoàn thiện | `docs/srs/README.md`, `src/features/listing/README.md`, `docs/specs/003-listing/tasks.md` |

Các tên file ngoài vùng TV3 được đề xuất trong PDF (`docs/srs/user-stories.md`,
`docs/diagrams/use-case-diagram.md`, `docs/testing/ui-listing.md`) được thay bằng
các vị trí tương ứng ở bảng trên. Không sửa tài liệu/module của owner khác,
không tự tạo PR hoặc gắn tag phát hành. PNG/SVG và kết quả QA sinh ra giữ local.

## 6. Đồng bộ tài liệu PTTK/SRS Sprint 3 — 2026-12-13

Nguồn yêu cầu: phần TV3 của `to_complete_docs_sprint3.pdf`, trang 2 và 4,
đối chiếu [phân công Sprint 3](https://github.com/NgDucNguyen/IT3180_Nhom_5/blob/81a3687/SPRINT-3-ASSIGNMENT.md), các spec và code
trên main. Không thay đổi chức năng upload đã hoàn thành ở UC-F03-05.

| Mã đầu ra | Tiêu chí hoàn thành | File trong vùng TV3 |
|---|---|---|
| DOC-F03-07 | Cập nhật bốn sơ đồ UC tổng/cụm, phạm vi upload local, 12 model, danh mục 39 UC và 46 US/120 AC/172 TC theo spec hiện hành; tách 4 US Shop bổ trợ khỏi số đếm canonical | `docs/srs/overview.md` |
| DOC-F03-08 | Đặc tả UC-F03-05 với metadata, luồng ba cột, hợp đồng multipart, quyền SELLER, MIME/magic bytes, giới hạn 5 ảnh/5 MB, UUID, ảnh bìa, gỡ ảnh, tương thích ảnh cũ và duyệt lại; bổ sung Activity/Sequence và thiết kế F03 khớp code | `docs/srs/module-tv3-listing.md` |
| DOC-F03-09 | Mục lục SRS phản ánh Sprint 3, dẫn đủ tám phân hệ và các UC mới; render toàn bộ Mermaid của TV3, kiểm tra ID/liên kết và chạy đủ check/build/trace; ghi kết quả thực tế trước bàn giao PR | `docs/srs/README.md`, `docs/specs/003-listing/tasks.md` |

Các số đếm trong PDF là mốc đối chiếu, cần xác nhận lại bằng script. Đặc biệt,
spec F08 hiện dùng UC-F08-05 cho Dashboard và Audit Log, UC-F08-06 cho E2E;
tài liệu tổng hợp giữ nguyên mã của owner, không đổi mã theo mô tả cũ trong PDF.
Các mục DOC-F03-01–06 và kết quả ngày 2026-12-11 là lịch sử trước Sprint 3.

## 7. Tương thích main sau tái cấu trúc — 2026-12-13

| Mã đầu ra | Tiêu chí hoàn thành |
|---|---|
| DOC-F03-10 | Gộp main vào nhánh PR, giữ cấu trúc `docs/specs/`, chuyển phần bổ sung TV3 vào `docs/specs/003-listing/`, cập nhật liên kết và nội dung vai trò/kiểm duyệt theo code mới; chênh lệch PR chỉ thuộc vùng TV3; kiểm thử lại và ghi đúng giới hạn khi script truy vết gốc đã bị main xóa |

Nguồn tích hợp: main tại `d63dab6`, gồm tái cấu trúc `5042e67`. Spec F01–F08
vẫn có 39 UC/46 US/120 AC/172 TC; đây là số đếm của bộ spec, không bao gồm
mọi chức năng Chat/Review mới trên main. Schema hiện có 15 model.
Tên `requireSeller` được giữ để tương thích nhưng cho phép USER/SELLER,
chặn ADMIN; tạo tin chạy tiền kiểm tự động, sửa nội dung/ảnh vẫn duyệt lại.
Giữ ID TC/AC hiện có; đối chiếu an toàn upload dùng fixture ADMIN của main.
Kết quả 367 test trước đây thuộc commit 81a3687, cần chạy lại sau tích hợp.
DOC-F03-01–09 giữ mốc tài liệu trước tích hợp; DOC-F03-10 cập nhật đường dẫn,
15 model, quyền thành viên và tiền kiểm theo main hiện tại.
`scripts/trace-specs.mjs` đã bị xóa trên main; không tự khôi phục file ngoài vùng.
