# Feature Specification: F07 — Đề nghị Trao đổi thiết bị

- **Feature ID**: `F07`
- **Feature Folder**: `docs/specs/007-exchange/`
- **Owner**: TV7 (BA/Designer — Exchange Owner)
- **Status**: Implemented — nghiệp vụ trao đổi, thông báo và kiểm thử đã tích hợp; hồ sơ Sprint 3 dùng UC-21/UC-22. Kết quả kiểm chứng hiện hành nằm trong [verification.md](verification.md).
- **Created**: 2026-11-30
- **SRS phân hệ**: [module-tv7-exchange.md](../../srs/module-tv7-exchange.md)
- **Đặc tả chuẩn**: [UC-21](../../01-phantich/use-cases/UC-21-gui-va-huy-de-nghi-trao-doi/dac-ta.md), [UC-22](../../01-phantich/use-cases/UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/dac-ta.md). Các mã F07 bên dưới giữ liên kết với test kế thừa; các quy tắc mở rộng được đặc tả và truy vết trong bộ UC-21/UC-22.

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

## 5. Kết quả kiểm chứng hiện hành

- Ngày 14/12/2026, snapshot `b49baa1`: `npm run check` đạt TypeScript, 16/16 tệp và 546/546 lượt test; trong đó F07 đạt 91/91. `npm run build` thành công, có 3 cảnh báo tracing filesystem thuộc phân hệ Đăng tin.
- Bộ hồ sơ TV7 có 5 User Story, 25 AC và 96 dòng TC; 87 dòng ánh xạ tới Vitest, 9 dòng dùng kết quả UI đã nghiệm thu trước đợt chỉnh docs. Số lượt Vitest và số dòng TC là hai đơn vị riêng.
- Chi tiết môi trường, phạm vi UI, mã test và ma trận 25 AC nằm trong [biên bản kiểm chứng](verification.md).

## 6. Hồ sơ kiểm thử và truy vết

- [Test Cases UC-21](../../03-kiemthu/use-cases/UC-21-gui-va-huy-de-nghi-trao-doi/test-cases.md): gửi/xem/hủy, cặp hai chiều, giới hạn 5 và đối soát 7 ngày.
- [Test Cases UC-22](../../03-kiemthu/use-cases/UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/test-cases.md): chấp nhận/từ chối, giữ chỗ hai tin, cạnh tranh và rollback.
- [tests/exchange.test.ts](../../../tests/exchange.test.ts) chứa 24 mã TC-F07 kế thừa và các mã TC-21/TC-22 bổ sung; cột Cách test trong hai bảng dẫn đúng tên test hiện có.
- [Kiểm thử hộp trắng/hộp đen](../../testing/whitebox-blackbox-exchange.md) và [bộ ca UI ban đầu](../../testing/ui-exchange.md) là tài liệu bổ trợ. Kết quả hiện hành được thống kê từ hai bảng UC-21/UC-22 và biên bản kiểm chứng.
- Truy vết được đối chiếu trực tiếp `UC ↔ US ↔ AC ↔ TC ↔ mã test`; repository hiện không còn script `scripts/trace-specs.mjs`, nên không ghi nhận đã chạy lại lệnh đó.

## 7. Phạm vi tích hợp và tiêu chí đọc kết quả

- TV7 phát thông báo khi gửi, chấp nhận, từ chối, hủy, hết hạn và auto-reject. Mỗi thao tác ghi thông báo trong transaction tương ứng; đối soát hết hạn có transaction riêng trước nghiệp vụ.
- API đọc/đánh dấu thông báo thuộc TV5, chuông thuộc TV4; upload thuộc TV3, gallery/Lightbox thuộc TV4. Hợp đồng đã được tổng hợp trong [tài liệu API](../../02-thietke/04-hop-dong-api.md).
- Các ca rollback chủ động gây lỗi helper có thể trả HTTP 500 như mong đợi. Kết quả Pass đòi hỏi assertion rollback đạt; không đánh giá cả suite chỉ dựa vào dòng log lỗi.
- Kết quả Edge/CDP trước đợt chỉnh docs được giữ với nguồn gốc riêng; đợt kiểm chứng này chưa chạy lại tương tác trình duyệt. Static render không thay thế kiểm thử bấm/submit, responsive hay timeout.
