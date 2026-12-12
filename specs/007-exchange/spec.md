# Feature Specification: F07 — Đề nghị Trao đổi thiết bị

- **Feature ID**: `F07`
- **Feature Folder**: `specs/007-exchange/`
- **Owner**: TV7 (BA/Designer — Exchange Owner)
- **Status**: Implemented — API, giao diện và test Sprint 2 đã merge vào main qua PR #10. Hồ sơ rà soát Sprint 3 nằm trong PR #18.
- **Created**: 2026-11-30
- **Legacy SRS**: `docs/srs/module-tv7-exchange.md`

---

## 1. Mục tiêu & Phạm vi

Cho phép người đề nghị B chọn thiết bị Y của mình để đề nghị đổi lấy thiết bị X của người nhận A (có thể kèm tiền bù `cashTopUp` ≥ 0 VND). Khi A chấp nhận, hệ thống khóa đồng thời cả X và Y sang `IN_TRANSACTION` trong cùng 1 `prisma.$transaction` và tạo `Transaction` loại `EXCHANGE`.

### Actors liên quan

| Actor | Quyền & Tương tác |
|---|---|
| Người đề nghị B | Chọn thiết bị Y của mình để gửi đề nghị đổi lấy X; hủy đề nghị `PENDING` |
| Người nhận A | Chấp nhận hoặc từ chối đề nghị `PENDING` nhắm tới thiết bị X |

---

## 2. Cấu trúc Chức năng: UC → US → AC → TC

### UC-F07-01: Kiểm tra điều kiện & Gửi đề nghị trao đổi

- **Actor**: Người đề nghị B
- **Luồng chính**: B chọn thiết bị X của A, thiết bị Y của B, nhập `cashTopUp` → gọi `validateCreateExchangeOffer(input)` → hợp lệ thì tạo `ExchangeOffer` trạng thái `PENDING`.
- **Luồng ngoại lệ**: X trùng Y (`VALIDATION_ERROR`), X thuộc B hoặc Y không thuộc B (`FORBIDDEN`), X/Y không `ACTIVE` hoặc X không bật `allowExchange` hoặc trùng đề nghị `PENDING` (`CONFLICT`), `cashTopUp` âm/lẻ/vượt Int (`VALIDATION_ERROR`).

#### US-F07-01-01: Xác thực đầy đủ 7 quy tắc nghiệp vụ trước khi tạo đề nghị trao đổi (Priority: P1)

> Là **Người đề nghị B**, tôi muốn hệ thống kiểm tra chặt chẽ tính hợp lệ của hai thiết bị và tiền bù trước khi tạo đề nghị trao đổi.

**Acceptance Criteria (AC):**

- **AC-F07-01-01-01**: **Given** X ≠ Y, X không thuộc B, Y thuộc B, cả X và Y đều `ACTIVE`, X bật `allowExchange`, không trùng đề nghị `PENDING`, và `cashTopUp` là số nguyên trong `[0, 2147483647]`, **When** gọi `validateCreateExchangeOffer(input)`, **Then** trả `{ valid: true }`.
- **AC-F07-01-01-02**: **Given** vi phạm bất kỳ quy tắc nào (X === Y, tự đổi tin của mình, Y không thuộc B, một trong hai tin không `ACTIVE`, X không bật `allowExchange`, trùng `PENDING`, hoặc `cashTopUp` không hợp lệ), **When** gọi `validateCreateExchangeOffer(input)`, **Then** trả `{ valid: false, code, message }` đúng mã lỗi (`VALIDATION_ERROR` / `FORBIDDEN` / `CONFLICT`).

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F07-01-01-01-1` | `AC-F07-01-01-01` | Happy | Validate đề nghị hợp lệ (đổi ngang `cashTopUp = 0` và có tiền bù > 0) | Trả `valid === true` | `tests/exchange.test.ts` | Pass |
| `TC-F07-01-01-02-1` | `AC-F07-01-01-02` | Negative | X === Y hoặc `cashTopUp` âm/số thập phân/vượt Int | Trả `valid === false`, `code === "VALIDATION_ERROR"` | `tests/exchange.test.ts` | Pass |
| `TC-F07-01-01-02-2` | `AC-F07-01-01-02` | Security | X thuộc B hoặc Y không thuộc B | Trả `valid === false`, `code === "FORBIDDEN"` | `tests/exchange.test.ts` | Pass |
| `TC-F07-01-01-02-3` | `AC-F07-01-01-02` | Negative | X/Y không `ACTIVE`, X tắt `allowExchange`, hoặc đã có đề nghị `PENDING` trùng cặp | Trả `valid === false`, `code === "CONFLICT"` | `tests/exchange.test.ts` | Pass |

---

#### US-F07-01-02: Gửi và xem đề nghị qua API có xác thực (Priority: P1)

- **AC-F07-01-02-01**: **Given** người dùng đã đăng nhập và đề nghị hợp lệ, **When** POST tạo hoặc GET danh sách, **Then** tạo trả 201/PENDING (cashTopUp mặc định 0), suy ra proposer từ phiên và receiver từ X; GET phân trang sent/received theo user hiện tại, trả items/page/limit/total và hai thiết bị, không lộ passwordHash; gửi trùng trả 409, không khóa tin.
- **AC-F07-01-02-02**: **Given** thiếu phiên, JSON/đầu vào sai, không có thiết bị hoặc sai sở hữu, **When** gọi API, **Then** trả 401/400/404/403 phù hợp, box không hợp lệ trả 400 và không tạo đề nghị sai.

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F07-01-02-01-1` | `AC-F07-01-02-01` | Happy/Rule | Tạo đề nghị, giả mạo danh tính và gửi trùng | 201, danh tính đúng backend, trùng trả 409 | `tests/exchange.test.ts` | Pass |
| `TC-F07-01-02-01-2` | `AC-F07-01-02-01` | Security | Phân trang sent/received theo phiên | Chỉ trả đề nghị của user, không lộ passwordHash | `tests/exchange.test.ts` | Pass |
| `TC-F07-01-02-02-1` | `AC-F07-01-02-02` | Negative | Thiếu phiên, JSON sai, đầu vào sai, thiếu tin, sai quyền | Trả mã lỗi phù hợp | `tests/exchange.test.ts` | Pass |

### UC-F07-02: Chấp nhận, Từ chối & Hủy đề nghị trao đổi

- **Actor**: Người nhận A (chấp nhận/từ chối), Người đề nghị B (hủy)
- **Luồng chính**:
  - A chấp nhận: trong `prisma.$transaction`, chuyển offer `PENDING → ACCEPTED`, khóa đồng thời cả X và Y từ `ACTIVE → IN_TRANSACTION`, tạo 1 `Transaction` loại `EXCHANGE`.
  - A từ chối (`PENDING → REJECTED`) hoặc B hủy (`PENDING → CANCELLED`): không đổi trạng thái X, Y.

#### US-F07-02-01: Chấp nhận đề nghị trao đổi và khóa đồng thời hai thiết bị (Priority: P1)

> Là **Người nhận A**, tôi muốn chấp nhận đề nghị trao đổi để khóa đồng thời cả hai thiết bị vào một giao dịch `EXCHANGE`.

**Acceptance Criteria (AC):**

- **AC-F07-02-01-01**: **Given** A là chủ thiết bị X, offer `PENDING`, cả X và Y đều `ACTIVE`, **When** A chấp nhận đề nghị, **Then** trong cùng `prisma.$transaction`: offer chuyển `ACCEPTED`, cả X và Y chuyển `IN_TRANSACTION`, tự động chuyển `REJECTED` mọi `ExchangeOffer` và `PurchaseRequest` `PENDING` khác liên quan tới X hoặc Y, và sinh đúng 1 `Transaction` (`type = EXCHANGE`).
- **AC-F07-02-01-02**: **Given** một trong hai thiết bị không còn `ACTIVE` hoặc sai người nhận, **When** chấp nhận đề nghị, **Then** rollback toàn bộ (không khóa lẻ 1 thiết bị) và trả `409 CONFLICT` / `403 FORBIDDEN`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F07-02-01-01-1` | `AC-F07-02-01-01` | Happy | A chấp nhận đề nghị hợp lệ | Offer `ACCEPTED`, X và Y cùng `IN_TRANSACTION`, tạo 1 Transaction `EXCHANGE` | `tests/exchange.test.ts` | Pass |
| `TC-F07-02-01-01-2` | `AC-F07-02-01-01` | Happy/Rule | Khi chấp nhận offer (X, Y) có kèm offer/purchase request `PENDING` khác nhắm vào X hoặc Y | Mọi đề nghị/yêu cầu `PENDING` khác liên quan tới X hoặc Y tự động chuyển `REJECTED` | `tests/exchange.test.ts` | Pass |
| `TC-F07-02-01-02-1` | `AC-F07-02-01-02` | Negative | Chấp nhận khi Y đã bị khóa ở giao dịch khác | Rollback hoàn toàn, X vẫn `ACTIVE`, trả `409 CONFLICT` | `tests/exchange.test.ts` | Pass |
| `TC-F07-02-01-02-2` | `AC-F07-02-01-02` | Security | Sai người nhận, thiếu phiên hoặc đề nghị không tồn tại | Trả 403/401/404, giữ nguyên dữ liệu | `tests/exchange.test.ts` | Pass |

#### US-F07-02-02: Từ chối và hủy đề nghị theo đúng quyền (Priority: P1)

- **AC-F07-02-02-01**: **Given** offer PENDING, **When** A từ chối hoặc B hủy, **Then** offer chuyển REJECTED/CANCELLED, không thay đổi hai tin và không tạo Transaction; sai quyền trả 403, thiếu phiên trả 401, không tồn tại trả 404, xử lý lại trả 409.

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F07-02-02-01-1` | `AC-F07-02-02-01` | Happy/Security | Reject/cancel theo quyền, chặn xử lý lại | Trạng thái offer đúng, không sửa tin, đúng mã lỗi | `tests/exchange.test.ts` | Pass |

---

### UC-F07-04: Thông báo tự động trong vòng đời đề nghị trao đổi

- **Actor**: Người đề nghị B, người nhận A và người gửi các yêu cầu cạnh tranh.
- **Luồng chính**: Sau khi xác thực quyền và điều kiện nghiệp vụ, cập nhật đề nghị/giao dịch và tạo thông báo bằng helper dùng chung trong cùng `prisma.$transaction`.
- **Luồng ngoại lệ**: Sai quyền, dữ liệu sai, trạng thái đã kết thúc hoặc lỗi tạo thông báo làm thao tác thất bại. Các thay đổi trong transaction được rollback.

#### US-F07-04-01: Nhận thông báo theo hành động trao đổi (Priority: P1)

> Là người tham gia trao đổi, tôi muốn nhận thông báo đúng lúc đề nghị được gửi, chấp nhận, từ chối hoặc hủy để theo dõi hành động của đối phương.

- **AC-F07-04-01-01**: **Given** B gửi đề nghị hợp lệ cho A, **When** tạo đề nghị thành công, **Then** A nhận đúng một `EXCHANGE_OFFER_RECEIVED`, chưa đọc, link `/exchanges`; danh tính người nhận lấy từ chủ X.
- **AC-F07-04-01-02**: **Given** đề nghị hợp lệ đang PENDING, **When** A chấp nhận, **Then** B nhận đúng một `EXCHANGE_OFFER_ACCEPTED`, chưa đọc, link `/transactions`.
- **AC-F07-04-01-03**: **Given** đề nghị đang PENDING, **When** A từ chối, **Then** B nhận đúng một `EXCHANGE_OFFER_REJECTED`, link `/exchanges`.
- **AC-F07-04-01-04**: **Given** đề nghị đang PENDING, **When** B hủy, **Then** A nhận đúng một `EXCHANGE_OFFER_CANCELLED`, link `/exchanges`.

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F07-04-01-01-1` | `AC-F07-04-01-01` | Integration | Gửi đề nghị và giả mạo receiver trong payload | Một thông báo đúng chủ X, chưa đọc, đúng loại và link | `tests/exchange.test.ts` | Pass |
| `TC-F07-04-01-02-1` | `AC-F07-04-01-02` | Integration | Người nhận chấp nhận đề nghị | Một thông báo chấp nhận cho B tới giao dịch | `tests/exchange.test.ts` | Pass |
| `TC-F07-04-01-03-1` | `AC-F07-04-01-03` | Integration | Người nhận từ chối đề nghị | Một thông báo từ chối cho B | `tests/exchange.test.ts` | Pass |
| `TC-F07-04-01-04-1` | `AC-F07-04-01-04` | Integration | Người gửi hủy đề nghị | Một thông báo hủy cho A | `tests/exchange.test.ts` | Pass |

#### US-F07-04-02: Đồng bộ thông báo cạnh tranh với kết quả transaction (Priority: P1)

> Là người đã gửi đề nghị hoặc yêu cầu mua, tôi muốn được biết khi yêu cầu bị từ chối tự động và thông báo phải nhất quán với trạng thái đã lưu.

- **AC-F07-04-02-01**: **Given** các ExchangeOffer PENDING khác có X hoặc Y ở một trong hai phía, **When** A chấp nhận một đề nghị, **Then** mỗi đề nghị cạnh tranh chuyển REJECTED và gửi một `EXCHANGE_OFFER_REJECTED` tới proposer tương ứng với link `/exchanges`; đề nghị không liên quan và trạng thái cuối giữ nguyên, không phát thông báo mới cho chúng.
- **AC-F07-04-02-02**: **Given** các PurchaseRequest PENDING cho X hoặc Y, **When** chấp nhận trao đổi, **Then** mỗi yêu cầu bị từ chối tự động gửi một `PURCHASE_REQUEST_REJECTED` cho buyer tương ứng, link `/buyer/requests`.
- **AC-F07-04-02-03**: **Given** xảy ra lỗi tạo thông báo hoặc một tin không còn ACTIVE, **When** thực hiện nghiệp vụ, **Then** rollback trạng thái, giao dịch và mọi thông báo mới trong transaction; giữ nguyên các thông báo đã tồn tại trước thao tác.
- **AC-F07-04-02-04**: **Given** thiếu phiên, sai quyền, dữ liệu sai hoặc không tìm thấy đối tượng, **When** gọi API, **Then** trả lỗi theo hợp đồng hiện có và không thêm thông báo.
- **AC-F07-04-02-05**: **Given** đề nghị đã được xử lý hoặc đã có đề nghị PENDING cùng cặp, **When** gửi lại thao tác, **Then** trả 409 và giữ nguyên số thông báo.

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F07-04-02-01-1` | `AC-F07-04-02-01` | Integration | Auto-reject đề nghị ở cả bốn vị trí X/Y, có đề nghị không liên quan và trạng thái cuối | Đúng người, đúng số thông báo theo đề nghị thực sự bị từ chối | `tests/exchange.test.ts` | Pass |
| `TC-F07-04-02-02-1` | `AC-F07-04-02-02` | Integration | Auto-reject yêu cầu mua trên X và Y | Buyer đúng nhận thông báo, các yêu cầu khác giữ nguyên | `tests/exchange.test.ts` | Pass |
| `TC-F07-04-02-03-1` | `AC-F07-04-02-03` | Regression | Gây lỗi helper thông báo ở gửi, chấp nhận, từ chối và hủy | Trạng thái/giao dịch/thông báo cùng rollback | `tests/exchange.test.ts` | Pass |
| `TC-F07-04-02-03-2` | `AC-F07-04-02-03` | Regression | Chấp nhận khi Y đã khóa | Không thêm thông báo và không khóa lẻ X | `tests/exchange.test.ts` | Pass |
| `TC-F07-04-02-04-1` | `AC-F07-04-02-04` | Security | Thiếu phiên, sai quyền, dữ liệu sai, ID không tồn tại | Không phát thông báo từ thao tác lỗi | `tests/exchange.test.ts` | Pass |
| `TC-F07-04-02-05-1` | `AC-F07-04-02-05` | Regression | Gửi trùng và lặp accept/reject/cancel | 409, không nhân đôi thông báo | `tests/exchange.test.ts` | Pass |

Thông báo dùng `NOTIFICATION_TYPE` từ `src/lib/constants.ts`, `createNotification` và `createNotifications` từ `src/lib/notifications.ts`. Mọi lời gọi đều truyền `tx` hiện tại. API đọc/đánh dấu thông báo thuộc TV5, giao diện chuông thuộc TV4.

## 3. Ràng buộc dữ liệu, Trạng thái & Hợp đồng API

### UC-F07-03: Quản lý đề nghị trên giao diện

#### US-F07-03-01: Xem và thao tác đề nghị trao đổi (Priority: P1)

- **AC-F07-03-01-01**: **Given** người dùng đã đăng nhập, **When** mở /exchanges hoặc /exchange, **Then** có tab đề nghị đã gửi/đã nhận, hiển thị Y ↔ X, tiền bù và trạng thái; chỉ người nhận thấy chấp nhận/từ chối, chỉ người gửi thấy hủy khi PENDING; mọi thao tác phải xác nhận và khóa nút trong lúc gửi; danh sách rỗng có hướng dẫn.
- **AC-F07-03-01-02**: **Given** X ACTIVE có bật trao đổi và không thuộc người hiện tại, **When** mở modal của TV7, **Then** nạp thiết bị Y ACTIVE của người dùng, cho nhập tiền bù/lời nhắn, gửi POST và cập nhật danh sách; không có Y thì hướng dẫn đăng tin; lỗi dữ liệu/API hiện trong modal. Component nhận X qua props để TV4 có thể import vào Action Slot mà TV7 không sửa vùng TV4.

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F07-03-01-01-1` | `AC-F07-03-01-01` | UI | Render tab, cặp máy, tiền bù, quyền thao tác và danh sách rỗng | Nội dung và nút đúng vai trò/trạng thái | `tests/exchange.test.ts` | Pass |
| `TC-F07-03-01-02-1` | `AC-F07-03-01-02` | UI/API | Modal nhận X và API nạp thiết bị Y theo phiên | Có tên X, ô chọn Y và tiền bù; chỉ Y ACTIVE của user | `tests/exchange.test.ts` | Pass |


- **Validation Module**: `src/features/exchange/validation.ts` (`validateCreateExchangeOffer`).
- **API Endpoints**: `POST/GET /api/exchange-offers`, `POST /api/exchange-offers/[id]/accept|reject|cancel`; giữ PATCH cho giao diện hiện có.
- GET dùng `box=sent|received|all` (mặc định sent), `page=1&limit=20`; dữ liệu riêng tư dùng `Cache-Control: no-store`. `includeOwn=true` vẫn trả `ownListings` cho Action Slot hiện có.
- Helper thực tế: `assertExchangeOfferTransition` và `assertListingTransition`; không có helper tên `assertRequestTransition`.
- **UI Routes**: `/exchanges`, `/exchange`. Trang chi tiết tin `/listings/[id]` có modal trao đổi tại Slot 2.

---

## 4. Bảng truy vết nhanh của chức năng

| Feature | UC | US | AC | TC | File hiện thực | File kiểm thử |
|---|---|---|---|---|---|---|
| `F07` | `UC-F07-01` | `US-F07-01-01` | `AC-F07-01-01-01` | `TC-F07-01-01-01-1` | `src/features/exchange/validation.ts` | `tests/exchange.test.ts` |
| `F07` | `UC-F07-01` | `US-F07-01-01` | `AC-F07-01-01-02` | `TC-F07-01-01-02-1`, `TC-F07-01-01-02-2`, `TC-F07-01-01-02-3` | `src/features/exchange/validation.ts` | `tests/exchange.test.ts` |
| `F07` | `UC-F07-02` | `US-F07-02-01` | `AC-F07-02-01-01` | `TC-F07-02-01-01-1`, `TC-F07-02-01-01-2` | `src/features/exchange/service.ts` | `tests/exchange.test.ts` |
| `F07` | `UC-F07-02` | `US-F07-02-01` | `AC-F07-02-01-02` | `TC-F07-02-01-02-1`, `TC-F07-02-01-02-2` | `src/features/exchange/service.ts` | `tests/exchange.test.ts` |
| `F07` | `UC-F07-01` | `US-F07-01-02` | `AC-F07-01-02-01` | `TC-F07-01-02-01-1`, `TC-F07-01-02-01-2` | `src/app/api/exchange-offers/route.ts` | `tests/exchange.test.ts` |
| `F07` | `UC-F07-01` | `US-F07-01-02` | `AC-F07-01-02-02` | `TC-F07-01-02-02-1` | `src/app/api/exchange-offers/route.ts` | `tests/exchange.test.ts` |
| `F07` | `UC-F07-02` | `US-F07-02-02` | `AC-F07-02-02-01` | `TC-F07-02-02-01-1` | `src/features/exchange/service.ts` | `tests/exchange.test.ts` |
| `F07` | `UC-F07-03` | `US-F07-03-01` | `AC-F07-03-01-01` | `TC-F07-03-01-01-1` | `src/features/exchange/components/ExchangesWorkspace.tsx` | `tests/exchange.test.ts` |
| `F07` | `UC-F07-03` | `US-F07-03-01` | `AC-F07-03-01-02` | `TC-F07-03-01-02-1` | `src/features/exchange/components/ExchangeOfferModal.tsx` | `tests/exchange.test.ts` |

## 5. Bằng chứng kiểm tra Sprint 2

- `npm.cmd run check`: 9 file test, 205/205 test Pass; TV7 39/39 test Pass.
- `npm.cmd run build`: Pass, có đủ route trao đổi.
- `node scripts/trace-specs.mjs`: không có AC thiếu TC.
- Đã thử trên Edge headless bằng fixture riêng TV7: không có Y, mở modal,
  gửi đề nghị, tab gửi/nhận, hủy, từ chối, xác nhận chấp nhận qua /exchange;
  kiểm tra DB cả X/Y IN_TRANSACTION và đúng một Transaction. Fixture đã dọn.
- Đã kiểm tra ảnh desktop và mobile 390px; ảnh minh họa trong `screenshots/`.
- Unit test UI dùng render server; các thao tác bấm/submit được kiểm tra riêng
  trên trình duyệt, không mô tả test render là kiểm thử tương tác.
- Modal nhận targetListing qua props, sẵn sàng để TV4 import vào Action Slot;
  giữ nguyên slot đang hoạt động của TV4, không sửa file sở hữu TV4.

## 6. Xác minh hồ sơ trước Wave 0

- `npm.cmd run check` với bản sao SQLite cục bộ. TypeScript đạt, 12/12 file test và 277/277 lượt test đạt.
- `npm.cmd run test -- tests/exchange.test.ts`. 39/39 lượt test F07 đạt, bao gồm 29 lượt validation và 10 lượt kiểm thử API hoặc render dùng SQLite.
- `node scripts/trace-specs.mjs --feature F07`. Đủ 14/14 mã TC có liên kết tới Vitest. Các ca tham số hóa dùng chung mã TC nên số lượt chạy lớn hơn số mã TC.
- [Kiểm thử hộp trắng và hộp đen](../../docs/testing/whitebox-blackbox-exchange.md) và [10 ca kiểm thử UI](../../docs/testing/ui-exchange.md) là hồ sơ bổ sung. Các ca UI thủ công trong hồ sơ chưa được chạy lại trong đợt xác minh này.


## 7. Sprint 3 Wave 1 — Kết quả xác minh UC-F07-04

- **Nhánh**: `feat/tv7-sprint3-exchange-notify`, tách từ main Wave 0 `1ea2207`.
- **Môi trường**: SQLite local đã db push, generate và seed theo Wave 0; JWT_SECRET local dài tối thiểu 32 byte.
- `npm.cmd run check` đạt TypeScript và 309/309 lượt test trong 12 file.
- `npm.cmd run test -- tests/exchange.test.ts` đạt 54/54 lượt, trong đó 15 lượt mới bao phủ 10 mã TC thông báo của UC-F07-04.
- `npm.cmd run build` đạt production build mặc định bằng Turbopack.
- Đã kết xuất đủ 10 sơ đồ Mermaid, kiểm tra UTF-8 và liên kết nội bộ.
- Test rollback cố tình gây lỗi helper ở bốn hành động; các thông báo đã tạo trong transaction cũng rollback cùng trạng thái/giao dịch. Log lỗi 500 của các ca này là lỗi được test chủ động tạo ra.
- Phần API đọc thông báo/chuông và upload/Lightbox trên SD-09/SD-10 là hợp đồng liên phân hệ đang chờ TV3/TV4/TV5 tích hợp. Đợt này xác minh thông báo qua API trao đổi và SQLite, chưa nghiệm thu chuông trên trình duyệt.
