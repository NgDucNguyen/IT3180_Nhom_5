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
- **AC-F03-01-01-04**: Given tên danh mục/thương hiệu tự nhập, When tạo/sửa tin, Then dùng validator/slug của TV2, chuẩn hóa Unicode/khoảng trắng, giới hạn 2–60 ký tự, chặn tên rác/URL/ký tự điều khiển và tái sử dụng tên tương đương không phân biệt hoa thường/dấu; danh mục mới không gán emoji.
- **AC-F03-01-01-05**: Given tình trạng chi tiết tự nhập, When lưu tin, Then condition vẫn thuộc bốn nhóm chuẩn, conditionDetail là chuỗi chuẩn hóa 2–60 ký tự trong specsJson; giữ nhóm đã chọn khi sửa và hiển thị chi tiết trong quản lý tin.
- **AC-F03-01-01-06**: Given kết quả tiền kiểm Lớp 1 từ helper TV2, When tạo tin, Then AUTO_APPROVED trả ACTIVE kèm thông báo cùng transaction; MANUAL_REVIEW trả PENDING kèm kết quả chấm điểm, còn sửa tin đã duyệt không tự duyệt lại.
- **AC-F03-01-01-07**: Given lỗi mạng khi tạo tin, When POST không nhận được phản hồi, Then adapter báo lỗi tiếng Việt, không tự gửi lại; form mở khóa và giữ dữ liệu để người bán kiểm tra danh sách trước khi thử lại.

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
| `TC-F03-01-01-04-1` | `AC-F03-01-01-04` | Happy/Boundary | tái dùng tên catalog tương đương và không tạo icon emoji | 201; tái dùng tên/slug tương đương, icon mới null | `tests/listing.test.ts` | Pass |
| `TC-F03-01-01-04-2` | `AC-F03-01-01-04` | Negative | tên catalog rác trả 400: %s | 400; không tạo catalog hoặc tin từ tên rác | `tests/listing.test.ts` | Pass |
| `TC-F03-01-01-05-1` | `AC-F03-01-01-05` | Negative | tình trạng chi tiết sai trả 400: %j | 400; conditionDetail sai kiểu/độ dài bị từ chối | `tests/listing.test.ts` | Pass |
| `TC-F03-01-01-05-2` | `AC-F03-01-01-05` | Happy/Boundary | chuẩn hóa chi tiết và giữ nhóm tình trạng chuẩn | 201; giữ LIKE_NEW, trim/gộp khoảng trắng conditionDetail | `tests/listing.test.ts` | Pass |
| `TC-F03-01-01-06-1` | `AC-F03-01-01-06` | Happy/Boundary | quyết định Lớp 1 $riskScore / $decision | 201; dùng quyết định helper tại 29/30, ACTIVE có Notification; sửa vẫn PENDING | `tests/listing.test.ts` | Pass |
| `TC-F03-01-01-07-1` | `AC-F03-01-01-07` | Exception/Timeout | lỗi mạng tạo tin được báo rõ, không tự gửi lại | Lỗi mạng tiếng Việt; đúng 1 lần fetch, giữ quyền thử lại | `tests/listing.test.ts` | Pass |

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
- **AC-F03-02-01-04**: Given lỗi hoặc timeout truy vấn, When GET tin riêng, Then trả 500 INTERNAL_ERROR theo khuôn chuẩn, không trả dữ liệu người khác hoặc stack trace cho client.
- **AC-F03-02-01-05**: Given trang quản lý có bộ lọc và trang hiện tại vượt trang cuối sau sửa/ẩn/bỏ ẩn hoặc dữ liệu thay đổi, When trang SSR tải lại, Then chuyển về trang cuối hợp lệ và giữ bộ lọc; trang đầu rỗng và trang còn hợp lệ không bị chuyển hướng. API GET giữ nguyên hợp đồng phân trang.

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
| `TC-F03-02-01-04-1` | `AC-F03-02-01-04` | Exception/Timeout | truy vấn lỗi trả 500 an toàn, không lộ dữ liệu | 500 INTERNAL_ERROR; không lộ stack/data riêng | `tests/listing.test.ts` | Pass |
| `TC-F03-02-01-05-1` | `AC-F03-02-01-05` | Regression | Sửa/ẩn/bỏ ẩn tin cuối trang hai trong bộ lọc 21 tin | SSR về trang một, giữ bộ lọc và hiển thị 20 tin còn lại | `tests/listing.test.ts` | Pass |
| `TC-F03-02-01-05-2` | `AC-F03-02-01-05` | Boundary | Trang đầu rỗng hoặc trang hai còn tin hợp lệ | Không redirect, giữ kết quả và EmptyState đúng ngữ cảnh | `tests/listing.test.ts` | Pass |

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
- **AC-F03-03-01-03**: **Given** PATCH hợp lệ chỉ chứa một phần nội dung hoặc lưu không đổi nội dung, **When** chủ tin lưu, **Then** giữ các trường không gửi, bỏ qua sellerId/status giả mạo, xóa exchangePreference nếu tắt nhận trao đổi; tin PENDING giữ PENDING, ACTIVE/HIDDEN không đổi nội dung giữ nguyên trạng thái/updatedAt/yêu cầu chờ. specsJson được so sánh theo giá trị và kiểu dữ liệu sau parse: khác thứ tự khóa hoặc khoảng trắng JSON không phải đổi nội dung; khác giá trị/kiểu hoặc thêm/xóa trường phải duyệt lại. REJECTED lưu gửi lại vẫn về PENDING; thứ tự imagesJson vẫn quyết định ảnh bìa.
- **AC-F03-03-01-04**: **Given** PATCH rỗng/sai dữ liệu/tham chiếu catalog sai hoặc id không tồn tại, **When** gửi cập nhật, **Then** trả 400 VALIDATION_ERROR hoặc 404 NOT_FOUND và không ghi nội dung hay trạng thái mới.
- **AC-F03-03-01-05**: Given tin đã duyệt có yêu cầu mua/đổi PENDING, When sửa nội dung thực sự, Then chuyển tin về PENDING, tự từ chối yêu cầu/offer liên quan ở cả hai vai trò và ghi thông báo cùng transaction; lỗi thông báo rollback tất cả, no-op giữ nguyên yêu cầu.
- **AC-F03-03-01-06**: Given gallery thay đổi, When sửa tin commit, Then dọn file upload không dùng chung theo quy tắc AC-F03-03-02-05; lỗi I/O trả imageCleanupPending cùng dữ liệu đã lưu.
- **AC-F03-03-01-07**: Given đang sửa mô tả tình trạng tự nhập, When lưu, Then giữ nhóm condition người bán đã chọn và chuẩn hóa conditionDetail, không tự đổi về FAIR.
- **AC-F03-03-01-08**: Given mất kết nối khi lưu sửa, When fetch thất bại, Then báo lỗi tiếng Việt, không tự retry; form giữ dữ liệu, mở khóa thao tác và không tự báo đã lưu.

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
| `TC-F03-03-01-03-4` | `AC-F03-03-01-03` | Regression | specsJson cùng nội dung nhưng đảo khóa, đổi khoảng trắng hoặc định dạng legacy | Giữ nguyên status/updatedAt/JSON gốc, PR/EO chờ và số thông báo | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-03-5` | `AC-F03-03-01-03` | Rule | specsJson thay đổi giá trị, kiểu dữ liệu hoặc xóa trường | ACTIVE/HIDDEN về PENDING, từ chối yêu cầu chờ và thông báo đúng luật | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-03-6` | `AC-F03-03-01-03` | Rule | Lưu specsJson tương đương trên tin REJECTED | Vẫn gửi lại PENDING, không dùng no-op để bỏ qua kiểm duyệt | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-04-1` | `AC-F03-03-01-04` | Negative | PATCH rỗng hoặc sai dữ liệu trên ACTIVE/HIDDEN | Trả 400, nội dung và trạng thái không đổi | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-04-2` | `AC-F03-03-01-04` | Negative | Sửa hoặc ẩn id không tồn tại | Trả 404 NOT_FOUND | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-04-3` | `AC-F03-03-01-04` | Conflict | form cũ nhận 409, phiên bản đúng được sửa | 409 stale, 400 phiên bản sai định dạng; phiên bản mới trả 200 | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-04-4` | `AC-F03-03-01-04` | Negative | ADMIN không sửa tin kể cả dữ liệu sở hữu cũ | 403; ADMIN không sửa kể cả tin legacy thuộc mình | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-05-1` | `AC-F03-03-01-05` | Happy/Boundary | sửa tin đóng yêu cầu và offer ở cả hai vai trò | 200/PENDING; một PR và hai hướng offer REJECTED, 5 Notification, tin khác giữ ACTIVE | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-05-2` | `AC-F03-03-01-05` | Exception/Timeout | lỗi thông báo rollback cả sửa tin và yêu cầu | 500; rollback listing, PR/EO và Notification | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-05-3` | `AC-F03-03-01-05` | Happy/Boundary | lưu không đổi không từ chối yêu cầu đang chờ | 200/ACTIVE; giữ PENDING và updatedAt, không thêm Notification | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-06-1` | `AC-F03-03-01-06` | Happy/Boundary | gỡ ảnh dọn file riêng, giữ ảnh đang dùng chung | 200/PENDING; dọn ảnh riêng, giữ ảnh dùng chung | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-06-2` | `AC-F03-03-01-06` | Exception/Timeout | lỗi đĩa trả cờ dọn ảnh chờ, DB đã lưu đúng | 200 và imageCleanupPending=true; DB đã lưu, file lỗi còn để xử lý | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-07-1` | `AC-F03-03-01-07` | Happy/Boundary | sửa chi tiết không làm mất nhóm tình trạng | 200; condition GOOD được giữ, conditionDetail được chuẩn hóa | `tests/listing.test.ts` | Pass |
| `TC-F03-03-01-08-1` | `AC-F03-03-01-08` | Exception/Timeout | sửa tin lỗi mạng được chuyển cho form xử lý | Lỗi mạng tiếng Việt; không báo lưu thành công hoặc tự retry | `tests/listing.test.ts` | Pass |

---

#### US-F03-03-02: Xóa tin chưa phát sinh lịch sử cần bảo toàn

> Là chủ tin, tôi muốn xóa tin PENDING/HIDDEN/REJECTED chưa có giao dịch hoặc hoạt động liên quan cần giữ lại, để dọn tin và ảnh không dùng.

- **AC-F03-03-02-01**: Given chủ tin ACTIVE và tin PENDING/HIDDEN/REJECTED không có hồ sơ liên quan cần giữ, When DELETE /api/listings/[id], Then trả 200, xóa tin và bookmark theo cascade có sẵn, không thay đổi tin khác.
- **AC-F03-03-02-02**: Given tin ACTIVE/IN_TRANSACTION/SOLD/EXCHANGED hoặc có Transaction ở vai trò listingId/secondaryListingId, kể cả giao dịch đã hủy/hoàn tất, When xóa, Then trả 409 và giữ nguyên dữ liệu.
- **AC-F03-03-02-03**: Given tin đã có PurchaseRequest, ExchangeOffer, Report, Conversation hoặc Message liên quan, When xóa, Then trả 409 để bảo toàn lịch sử các module khác; không xóa dây chuyền hồ sơ của người khác. Xóa mềm cần TV2 duyệt schema riêng.
- **AC-F03-03-02-04**: Given guest, ADMIN, LOCKED, sai chủ, khác origin hoặc id không tồn tại, When xóa, Then trả 401/403/404 đúng ngữ cảnh và không đổi dữ liệu.
- **AC-F03-03-02-05**: Given xóa tin hoặc gỡ ảnh, When DB commit, Then chỉ dọn file UUID thuộc uploads/listings không còn được tin nào tham chiếu; không xóa ảnh dùng chung, /images hay URL ngoài. File đã mất được xem là đã dọn; lỗi I/O còn lại được báo imageCleanupPending, không giả vờ rollback DB đã commit.
- **AC-F03-03-02-06**: Given client gửi expectedUpdatedAt từ lần đọc trước, When tin đã đổi, Then DELETE trả 409; phiên bản khớp được xóa nếu đủ điều kiện. Không có trường này vẫn tương thích client cũ.
- **AC-F03-03-02-07**: Given mất phản hồi DELETE, When fetch thất bại, Then không tự retry/khẳng định đã xóa; hiện lỗi và cho người bán kiểm tra lại danh sách.

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F03-03-02-01-1` | `AC-F03-03-02-01` | Happy/Boundary | xóa tin %s và bookmark, giữ tin khác | 200; Listing biến mất, bookmark được cascade; tin khác còn nguyên | `tests/listing.test.ts` | Pass |
| `TC-F03-03-02-02-1` | `AC-F03-03-02-02` | Conflict | không xóa trạng thái %s | 409; giữ nguyên trạng thái tin | `tests/listing.test.ts` | Pass |
| `TC-F03-03-02-02-2` | `AC-F03-03-02-02` | Conflict | giữ lịch sử $status, secondary=$secondary | 409; giữ giao dịch ở cả vai trò tin chính/tin thứ hai và mọi trạng thái | `tests/listing.test.ts` | Pass |
| `TC-F03-03-02-03-1` | `AC-F03-03-02-03` | Conflict | không xóa hồ sơ module khác: %s | 409; giữ PR/EO/Report/Conversation/Message và Listing | `tests/listing.test.ts` | Pass |
| `TC-F03-03-02-04-1` | `AC-F03-03-02-04` | Negative | xóa bảo vệ phiên, role, ownership, origin và id | 401/403/404 đúng ngữ cảnh; không xóa tin | `tests/listing.test.ts` | Pass |
| `TC-F03-03-02-05-1` | `AC-F03-03-02-05` | Happy/Boundary | xóa chỉ dọn ảnh upload không dùng chung | 200; chỉ unlink UUID upload không dùng chung, bỏ qua /images/URL ngoài/path sai | `tests/listing.test.ts` | Pass |
| `TC-F03-03-02-06-1` | `AC-F03-03-02-06` | Conflict | xóa chặn phiên bản cũ và chấp nhận phiên bản khớp | 409 với phiên bản cũ; 200 với phiên bản khớp | `tests/listing.test.ts` | Pass |
| `TC-F03-03-02-07-1` | `AC-F03-03-02-07` | Exception/Timeout | xóa lỗi mạng không khẳng định đã xóa hoặc tự retry | Lỗi tiếng Việt; không tự retry DELETE | `tests/listing.test.ts` | Pass |

### UC-F03-04: Ẩn / Bỏ ẩn tin đăng

- **Actor**: Chủ tin (ACTIVE)
- **Luồng chính**: Gửi `PATCH /api/listings/[id]/hide` → kiểm tra ownership & `assertListingTransition` (`ACTIVE ↔ HIDDEN`) → cập nhật có điều kiện → trả `200`.

#### US-F03-04-01: Tạm ẩn và mở bán lại tin đã duyệt (Priority: P2)

> Là **Chủ tin**, tôi muốn tạm ẩn tin đang bán và bỏ ẩn lại khi sẵn sàng mà không phải tạo tin mới.

**Acceptance Criteria (AC):**

- **AC-F03-04-01-01**: **Given** tin thuộc chủ sở hữu đang `ACTIVE` hoặc `HIDDEN`, **When** gửi `PATCH /api/listings/[id]/hide`, **Then** chuyển đổi `ACTIVE → HIDDEN` hoặc `HIDDEN → ACTIVE` và trả `200`.
- **AC-F03-04-01-02**: **Given** tin đang `PENDING`, `IN_TRANSACTION`, `SOLD`, `EXCHANGED`, `REJECTED` hoặc sai chủ tin, **When** gửi `PATCH /api/listings/[id]/hide`, **Then** trả `409 CONFLICT` hoặc `403 FORBIDDEN`.
- **AC-F03-04-01-03**: Given tin ACTIVE có yêu cầu mua/đổi chờ, When chủ tin ẩn, Then các PENDING liên quan chuyển REJECTED và thông báo cùng transaction; lỗi rollback, bỏ ẩn không hồi sinh yêu cầu.
- **AC-F03-04-01-04**: Given expectedUpdatedAt cũ, When ẩn/bỏ ẩn, Then trả 409 và không đảo nhầm trạng thái; phiên bản khớp được thao tác theo state machine.
- **AC-F03-04-01-05**: Given mất kết nối khi ẩn/bỏ ẩn, When fetch thất bại, Then hiện lỗi tiếng Việt, mở khóa thao tác và không tự gửi lại để tránh đảo trạng thái hai lần.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F03-04-01-01-1` | `AC-F03-04-01-01` | Happy | Ẩn tin `ACTIVE` thành `HIDDEN` và bỏ ẩn `HIDDEN` thành `ACTIVE` | Trả `200`, trạng thái đổi đúng | `tests/listing.test.ts` | Pass |
| `TC-F03-04-01-02-1` | `AC-F03-04-01-02` | Negative | Thử ẩn tin `SOLD`/`EXCHANGED`/`PENDING` hoặc sai chủ tin | Trả `409 CONFLICT` hoặc `403 FORBIDDEN` | `tests/listing.test.ts` | Pass |
| `TC-F03-04-01-02-2` | `AC-F03-04-01-02` | Security | User khác ẩn tin ACTIVE/HIDDEN | Trả 403, trạng thái cũ giữ nguyên | `tests/listing.test.ts` | Pass |
| `TC-F03-04-01-02-3` | `AC-F03-04-01-02` | Negative | ADMIN không ẩn tin kể cả dữ liệu sở hữu cũ | 403; ADMIN không ẩn tin legacy thuộc mình | `tests/listing.test.ts` | Pass |
| `TC-F03-04-01-03-1` | `AC-F03-04-01-03` | Happy/Boundary | ẩn tin đóng yêu cầu chờ, bỏ ẩn không hồi sinh | 200/HIDDEN; PR/EO REJECTED và 5 Notification; bỏ ẩn không hồi sinh hoặc phát lại | `tests/listing.test.ts` | Pass |
| `TC-F03-04-01-03-2` | `AC-F03-04-01-03` | Exception/Timeout | lỗi thông báo rollback cả ẩn tin và yêu cầu | 500; rollback cả ẩn tin, PR/EO và Notification | `tests/listing.test.ts` | Pass |
| `TC-F03-04-01-04-1` | `AC-F03-04-01-04` | Conflict | trạng thái hiển thị từ form cũ không bị đảo nhầm | 409 stale, trạng thái không đổi; phiên bản mới 200/HIDDEN | `tests/listing.test.ts` | Pass |
| `TC-F03-04-01-05-1` | `AC-F03-04-01-05` | Exception/Timeout | ẩn lỗi mạng không tự đảo trạng thái lần hai | Lỗi mạng tiếng Việt; không tự đảo trạng thái lần hai | `tests/listing.test.ts` | Pass |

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
- **AC-F03-05-01-06**: Given upload bị lỗi mạng, When fetch thất bại, Then adapter báo lỗi tiếng Việt, không tự retry; form giữ gallery cũ, mở khóa và cho thử tải lại.

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F03-05-01-01-1` | `AC-F03-05-01-01` | Happy | Upload JPEG, PNG, WebP bằng hai tên field | `201`, tên UUID đúng định dạng, file đúng dữ liệu và thứ tự | `tests/listing.test.ts` | Pass |
| `TC-F03-05-01-01-2` | `AC-F03-05-01-01` | Happy/Boundary | đúng 5 ảnh và một ảnh đúng 5MB vẫn hợp lệ | 201; đủ 5 URL, chấp nhận đúng 5 × 1024 × 1024 byte | `tests/listing.test.ts` | Pass |
| `TC-F03-05-01-02-1` | `AC-F03-05-01-02` | Negative | Lô có file giả MIME, sai chữ ký hoặc multipart hỏng/rỗng | `400`, không có ảnh mới | `tests/listing.test.ts` | Pass |
| `TC-F03-05-01-02-2` | `AC-F03-05-01-02` | Boundary | Ảnh vượt 5 MB hoặc lô vượt 5 ảnh | `400`, không có ảnh mới | `tests/listing.test.ts` | Pass |
| `TC-F03-05-01-03-1` | `AC-F03-05-01-03` | Security | Khách, ADMIN và thành viên khác origin upload | `401` hoặc `403` tương ứng | `tests/listing.test.ts` | Pass |
| `TC-F03-05-01-04-1` | `AC-F03-05-01-04` | Boundary | Gửi URL ngoài, đường dẫn không an toàn hoặc hơn 5 ảnh | `400` khi tạo/sửa | `tests/listing.test.ts` | Pass |
| `TC-F03-05-01-04-2` | `AC-F03-05-01-04` | Regression | Sửa nội dung tin cũ có URL ảnh ngoài, giữ nguyên gallery | Nội dung mới được lưu và ảnh cũ vẫn còn | `tests/listing.test.ts` | Pass |
| `TC-F03-05-01-05-1` | `AC-F03-05-01-05` | Happy | Tạo tin với ảnh upload, đổi ảnh bìa và gỡ ảnh khỏi tin | Lưu đúng thứ tự và đưa tin đã duyệt về `PENDING` | `tests/listing.test.ts` | Pass |
| `TC-F03-05-01-06-1` | `AC-F03-05-01-06` | Exception/Timeout | upload lỗi mạng không tự gửi lại lô ảnh | Lỗi mạng tiếng Việt; không tự upload lại, giữ gallery cũ | `tests/listing.test.ts` | Pass |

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

## 8. Hoàn thiện nghiệp vụ và hồ sơ ba giai đoạn — DOC-F03-11

Nguồn: [TEAM-AI-PROMPTS](../../TEAM-AI-PROMPTS.md),
[DOCS-TEMPLATE](../../DOCS-TEMPLATE.md) và quy chuẩn diagram đính kèm của người dùng.
Phần việc mới được giao đích danh cho TV3 gồm tám tài liệu sau, bên cạnh vùng
code listing và tests/listing.test.ts; không sửa tài liệu hay code owner khác.

- `docs/01-phantich/00-phan-tich-chung.md`: 26 UC, sáu state machine, BR-01–12.
- Ba `dac-ta.md` cho UC-07/08/09 theo đủ 11 mục, bốn loại biểu đồ mỗi UC.
- `docs/02-thietke/_api-tv3-listing.md`: phần đóng góp sáu endpoint để TV2 gộp.
- Ba `test-cases.md` theo Template 9, truy vết US/AC/TC-07..09 tới kiểm thử thật.

Giữ mã F03 cũ làm canonical theo constitution, bổ sung alias UC-07/08/09 và
US/AC/TC dạng mới trong tên test/tài liệu; không đánh lại ID của thành viên khác.
Sửa nội dung hoặc ẩn tin phải từ chối các PurchaseRequest/ExchangeOffer PENDING
liên quan ở cả vai trò tin mục tiêu và tin đem đổi, ghi Notification cùng transaction.
Lưu không đổi/bỏ ẩn không hồi sinh yêu cầu đã từ chối. PATCH/hide/DELETE nhận
expectedUpdatedAt tùy chọn để chặn thao tác từ form cũ bằng 409, ngoài CAS hiện có.

Quy tắc bổ sung: AC-F03-03-01-05 cho từ chối/rollback khi sửa, 06 cho dọn ảnh
sau sửa, 07 cho giữ nhóm tình trạng chi tiết; AC-F03-04-01-03 cho từ chối khi ẩn
và 04 cho phiên bản stale. Các TC mới được ghi kết quả sau khi chạy thực tế.

Template gọi System/Auto-Reconcile là tác nhân thứ tư, nhưng diagram-standards
cấm vẽ hệ thống nội bộ thành UML actor. Danh sách vẫn mô tả bốn vai trò ở mức
nghiệp vụ; diagram chỉ vẽ actor ngoài, đưa tự động hóa vào trong boundary và
giải thích rõ ưu tiên CNPM. Transaction có DISPUTED theo code hiện hành.

Đề xuất ngoài vùng: TV2/TV8 thống nhất trường lý do từ chối/gắn cờ công khai cho
chủ tin; TV2 phê duyệt xóa mềm nếu cần giữ toàn bộ hoạt động sau khi chủ tin xóa,
và quota danh mục theo người tạo vì Category/Brand chưa lưu owner/createdAt.
Không tự thêm bảng/cột, không lộ ghi chú kiểm duyệt nội bộ cho người bán.
