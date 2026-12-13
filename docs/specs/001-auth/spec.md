# Feature Specification: F01 — Xác thực & Hồ sơ người dùng

- **Feature ID**: `F01`
- **Feature Folder**: `specs/001-auth/`
- **Owner**: TV1 (PM / Scrum Master — Auth Owner)
- **Status**: Implemented (Sprint 2)
- **Created**: 2026-11-30
- **Legacy SRS**: `docs/srs/module-tv1-auth.md`

---

## 1. Mục tiêu & Phạm vi

Cung cấp cơ chế xác thực bằng JWT lưu trong `httpOnly` cookie cho ElectroSwap C2C: đăng ký, đăng nhập, đăng xuất, xem hồ sơ phiên hiện tại và bộ guard phân quyền (`requireUser`, `requireAdmin`) dùng chung phía server.

### Actors liên quan

| Actor | Quyền & Tương tác |
|---|---|
| Guest | Đăng ký tài khoản mới, đăng nhập |
| Registered User (ACTIVE) | Xem hồ sơ phiên hiện tại, đăng xuất, cập nhật hồ sơ (Sprint 2) |
| Admin (ACTIVE) | Kế thừa quyền User + truy cập route yêu cầu `requireAdmin` |
| User (LOCKED) | Bị chặn đăng nhập và bị từ chối mọi phiên đã cấp (`403 FORBIDDEN`) |

---

## 2. Cấu trúc Chức năng: UC → US → AC → TC

### UC-F01-01: Đăng ký tài khoản mới

- **Actor**: Guest
- **Tiền điều kiện**: CSDL đã khởi tạo; `JWT_SECRET` tối thiểu 32 byte.
- **Luồng chính**: Nhập email, mật khẩu, họ tên, số điện thoại (tùy chọn) → `POST /api/auth/register` → chuẩn hóa email, validate → hash `bcryptjs` cost 10 → tạo user `USER/ACTIVE` → cấp cookie `httpOnly` → trả `201`.
- **Luồng ngoại lệ**: Email trùng (`409 CONFLICT`), đầu vào sai (`400 VALIDATION_ERROR`), khác origin (`403 FORBIDDEN`).
- **Hậu điều kiện**: User mới được tạo với role `USER` và status `ACTIVE`; không lộ `passwordHash`.

#### US-F01-01-01: Đăng ký tài khoản bằng email và mật khẩu (Priority: P1)

> Là **Guest**, tôi muốn đăng ký tài khoản bằng email và mật khẩu để có thể đăng tin và tham gia giao dịch trên sàn.

**Acceptance Criteria (AC):**

- **AC-F01-01-01-01**: **Given** email chưa tồn tại và dữ liệu hợp lệ (mật khẩu ≥ 8 ký tự, ≤ 72 byte UTF-8, họ tên 2–100 ký tự), **When** gửi `POST /api/auth/register`, **Then** hệ thống tạo user `USER/ACTIVE` với mật khẩu đã hash bcrypt, trả `201`, set cookie `httpOnly` và không trả `passwordHash`/token trong JSON.
- **AC-F01-01-01-02**: **Given** email đã tồn tại trong CSDL (không phân biệt hoa/thường), **When** gửi `POST /api/auth/register`, **Then** hệ thống trả `409 CONFLICT` và không tạo bản ghi mới.
- **AC-F01-01-01-03**: **Given** dữ liệu đầu vào không hợp lệ (email sai định dạng, mật khẩu yếu/quá 72 byte, họ tên/SĐT sai hoặc JSON hỏng) hoặc có trường `role`/`status` giả mạo, **When** gửi `POST /api/auth/register`, **Then** trả `400 VALIDATION_ERROR` với dữ liệu lỗi và luôn bỏ qua `role`/`status` từ client.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F01-01-01-01-1` | `AC-F01-01-01-01` | Happy | Đăng ký với email, password ≥ 8 ký tự, fullName, phone hợp lệ | Trả `201`, tạo user `USER/ACTIVE`, set cookie `httpOnly`, không có `passwordHash` | `tests/auth.test.ts` | Pass |
| `TC-F01-01-01-02-1` | `AC-F01-01-01-02` | Negative | Đăng ký lại với email đã tồn tại (khác chữ hoa/thường) | Trả `409 CONFLICT` | `tests/auth.test.ts` | Pass |
| `TC-F01-01-01-03-1` | `AC-F01-01-01-03` | Negative | Đăng ký với mật khẩu < 8 ký tự, > 72 byte hoặc email/phone sai | Trả `400 VALIDATION_ERROR` | `tests/auth.test.ts` | Pass |
| `TC-F01-01-01-03-2` | `AC-F01-01-01-03` | Security | Gửi kèm `role: "ADMIN"` trong payload đăng ký | Tài khoản tạo ra vẫn có `role: "USER"` | `tests/auth.test.ts` | Pass |

---

### UC-F01-02: Đăng nhập hệ thống

- **Actor**: Guest
- **Tiền điều kiện**: Tài khoản đã tồn tại trong CSDL.
- **Luồng chính**: Nhập email & mật khẩu → `POST /api/auth/login` → đối chiếu bcrypt → kiểm tra `ACTIVE` → cấp cookie `httpOnly` → trả `200` + thông tin user an toàn.
- **Luồng ngoại lệ**: Sai email/mật khẩu (`401 UNAUTHENTICATED`), tài khoản `LOCKED` (`403 FORBIDDEN`), đầu vào sai (`400 VALIDATION_ERROR`).

#### US-F01-02-01: Đăng nhập bằng email và mật khẩu (Priority: P1)

> Là **Guest**, tôi muốn đăng nhập vào tài khoản đã tạo để truy cập các chức năng cá nhân.

**Acceptance Criteria (AC):**

- **AC-F01-02-01-01**: **Given** tài khoản `ACTIVE` và đúng email/mật khẩu, **When** gửi `POST /api/auth/login`, **Then** trả `200`, set cookie `electroswap_session` (`httpOnly`, `SameSite=Lax`) và trả user không có `passwordHash`.
- **AC-F01-02-01-02**: **Given** email không tồn tại hoặc mật khẩu sai, **When** gửi `POST /api/auth/login`, **Then** trả `401 UNAUTHENTICATED`.
- **AC-F01-02-01-03**: **Given** tài khoản có trạng thái `LOCKED`, **When** gửi `POST /api/auth/login` với mật khẩu đúng, **Then** trả `403 FORBIDDEN` và không cấp cookie.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F01-02-01-01-1` | `AC-F01-02-01-01` | Happy | Đăng nhập bằng tài khoản `ACTIVE` hợp lệ | Trả `200`, có `Set-Cookie` httpOnly, không lộ `passwordHash` | `tests/auth.test.ts` | Pass |
| `TC-F01-02-01-02-1` | `AC-F01-02-01-02` | Negative | Đăng nhập với mật khẩu sai hoặc email không tồn tại | Trả `401 UNAUTHENTICATED` | `tests/auth.test.ts` | Pass |
| `TC-F01-02-01-03-1` | `AC-F01-02-01-03` | Negative | Đăng nhập vào tài khoản đang `LOCKED` | Trả `403 FORBIDDEN`, không set cookie | `tests/auth.test.ts` | Pass |

---

### UC-F01-03: Đăng xuất

- **Actor**: Registered User / Guest
- **Luồng chính**: Gọi `POST /api/auth/logout` → xóa cookie `electroswap_session` (`Max-Age=0`) → trả `200`.

#### US-F01-03-01: Đăng xuất khỏi phiên hiện tại (Priority: P1)

> Là **Registered User**, tôi muốn đăng xuất để kết thúc phiên làm việc trên trình duyệt.

**Acceptance Criteria (AC):**

- **AC-F01-03-01-01**: **Given** bất kỳ phiên nào (có hoặc không có cookie), **When** gửi `POST /api/auth/logout` cùng origin, **Then** trả `200` và set cookie rỗng với `Max-Age=0`.
- **AC-F01-03-01-02**: **Given** request từ origin khác (cross-site), **When** gửi `POST /api/auth/logout`, **Then** trả `403 FORBIDDEN`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F01-03-01-01-1` | `AC-F01-03-01-01` | Happy | Gọi `POST /api/auth/logout` | Trả `200`, cookie bị xóa (`Max-Age=0`) | `tests/auth.test.ts` | Pass |
| `TC-F01-03-01-02-1` | `AC-F01-03-01-02` | Security | Gửi `POST /api/auth/logout` với header `Origin` khác host | Trả `403 FORBIDDEN` | `tests/auth.test.ts` | Pass |

---

### UC-F01-04: Xem hồ sơ phiên hiện tại & Kiểm tra phân quyền

- **Actor**: Registered User / Admin
- **Luồng chính**: Gọi `GET /api/auth/me` hoặc helper `requireUser` / `requireAdmin` → xác minh JWT → đọc lại `role`/`status` từ DB → trả thông tin user an toàn.

#### US-F01-04-01: Đọc thông tin tài khoản hiện tại và bảo vệ quyền truy cập (Priority: P1)

> Là **Registered User / Admin**, tôi muốn hệ thống nhận diện đúng tài khoản đang đăng nhập và chặn truy cập trái phép phía server.

**Acceptance Criteria (AC):**

- **AC-F01-04-01-01**: **Given** cookie JWT hợp lệ và tài khoản `ACTIVE`, **When** gọi `GET /api/auth/me`, **Then** trả `200` kèm thông tin user mới nhất từ DB (không có `passwordHash`).
- **AC-F01-04-01-02**: **Given** thiếu cookie hoặc JWT giả mạo/hết hạn, **When** gọi `GET /api/auth/me` hoặc `requireUser`, **Then** trả `401 UNAUTHENTICATED`.
- **AC-F01-04-01-03**: **Given** user thường gọi `requireAdmin` hoặc tài khoản bị đổi sang `LOCKED` trong DB sau khi đã đăng nhập, **When** xác thực phiên, **Then** trả `403 FORBIDDEN`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F01-04-01-01-1` | `AC-F01-04-01-01` | Happy | Gọi `GET /api/auth/me` với cookie hợp lệ | Trả `200` và đúng thông tin user | `tests/auth.test.ts` | Pass |
| `TC-F01-04-01-02-1` | `AC-F01-04-01-02` | Negative | Gọi `GET /api/auth/me` không cookie / JWT hỏng | Trả `401 UNAUTHENTICATED` | `tests/auth.test.ts` | Pass |
| `TC-F01-04-01-03-1` | `AC-F01-04-01-03` | Security | User thường gọi `requireAdmin` hoặc user bị `LOCKED` dùng cookie cũ | Trả `403 FORBIDDEN` | `tests/auth.test.ts` | Pass |

#### US-F01-04-02: Cập nhật thông tin hồ sơ cá nhân (Priority: P2 — Sprint 2)

> Là **Registered User**, tôi muốn cập nhật họ tên (`fullName`), số điện thoại (`phone`) và ảnh đại diện (`avatarUrl`) tại `/profile` để giữ thông tin liên hệ chính xác.

**Acceptance Criteria (AC):**

- **AC-F01-04-02-01**: **Given** user `ACTIVE` gửi ít nhất một trường hồ sơ hợp lệ (`fullName` 2–100 ký tự, `phone` có 8–15 chữ số hoặc null, `avatarUrl` là đường dẫn nội bộ bắt đầu bằng `/`, URL HTTP(S) hoặc null), **When** gọi `PATCH /api/auth/me` cùng origin, **Then** trả `200` với user an toàn và chỉ cập nhật các trường được gửi của chính tài khoản trong phiên. Chuỗi rỗng hoặc null xóa số điện thoại hoặc ảnh đại diện.
- **AC-F01-04-02-02**: **Given** thiếu phiên hợp lệ, tài khoản `LOCKED`, yêu cầu khác origin, dữ liệu lỗi hoặc có trường ngoài danh sách cho phép, **When** gọi `PATCH /api/auth/me`, **Then** trả tương ứng `401`, `403`, `403` hoặc `400` và giữ nguyên hồ sơ.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F01-04-02-01-1` | `AC-F01-04-02-01` | Happy | User `ACTIVE` cập nhật `fullName`, `phone`, `avatarUrl` hợp lệ | Trả `200`, DB lưu thông tin mới, `role`/`status` không đổi | `tests/auth.test.ts` | Pass |
| `TC-F01-04-02-02-1` | `AC-F01-04-02-02` | Negative/Security | Guest, tài khoản khóa, khác origin, dữ liệu sai hoặc gửi `role: "ADMIN"` | Trả `401`, `403` hoặc `400` theo trường hợp, giữ nguyên hồ sơ | `tests/auth.test.ts` | Pass |

---

### UC-F01-05: Đổi mật khẩu tài khoản (Sprint 3)

- **Actor**: Người dùng có phiên hợp lệ và tài khoản `ACTIVE`.
- **Luồng chính**: Mở `/profile` → nhập mật khẩu hiện tại, mật khẩu mới và xác nhận → gửi `PATCH /api/auth/password` → kiểm tra mật khẩu hiện tại, lưu mật khẩu mới dạng bcrypt cost 10 và xóa cookie phiên → chuyển về `/login` với thông báo thành công.
- **Luồng ngoại lệ**: Dữ liệu lỗi trả `400`; thiếu phiên hoặc sai mật khẩu hiện tại trả `401`; nguồn khác origin hoặc tài khoản khóa trả `403`; thay đổi đồng thời khiến điều kiện ghi không còn đúng trả `409`.

#### US-F01-05-01: Đổi mật khẩu từ hồ sơ (Priority: P1)

> Là người dùng đã đăng nhập, tôi muốn đổi mật khẩu của mình sau khi xác nhận mật khẩu hiện tại để bảo vệ tài khoản.

- **AC-F01-05-01-01**: **Given** phiên đang hoạt động, yêu cầu cùng origin và ba trường hợp lệ, **When** đổi mật khẩu, **Then** lưu bcrypt cost 10 và trả `200 { "data": { "reloginRequired": true } }`, `Cache-Control: no-store`, xóa cookie trong trình duyệt gửi yêu cầu, không trả thông tin mật khẩu. Mật khẩu mới đăng nhập được, mật khẩu cũ không còn đăng nhập được.
- **AC-F01-05-01-02**: **Given** thiếu phiên hợp lệ hoặc mật khẩu hiện tại không đúng, **When** gửi yêu cầu đổi mật khẩu, **Then** trả `401 UNAUTHENTICATED` và giữ nguyên mật khẩu.
- **AC-F01-05-01-03**: **Given** JSON hoặc trường đầu vào không hợp lệ, mật khẩu mới dưới 8 ký tự, trên 72 byte UTF-8, trùng mật khẩu hiện tại hoặc xác nhận không khớp, **When** gửi yêu cầu, **Then** trả `400 VALIDATION_ERROR` và giữ nguyên mật khẩu.
- **AC-F01-05-01-04**: **Given** yêu cầu khác origin hoặc tài khoản `LOCKED`, **When** gửi yêu cầu, **Then** trả `403 FORBIDDEN` và giữ nguyên mật khẩu.
- **AC-F01-05-01-05**: **Given** hai yêu cầu hợp lệ cùng kiểm tra một mật khẩu hiện tại, **When** ghi đồng thời, **Then** chỉ yêu cầu ghi đầu tiên thành công. Yêu cầu còn lại trả `409 CONFLICT` nếu đã xác minh giá trị cũ trước khi cập nhật, hoặc `401` nếu mật khẩu đã đổi trước lúc xác minh.

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F01-05-01-01-1` | `AC-F01-05-01-01` | Happy | Đổi mật khẩu với phiên và dữ liệu hợp lệ | Trả 200, xóa cookie, lưu bcrypt cost 10 và chỉ đăng nhập được với mật khẩu mới | `tests/auth.test.ts` | Pass |
| `TC-F01-05-01-02-1` | `AC-F01-05-01-02` | Security | Thiếu phiên hoặc sai mật khẩu hiện tại | Trả 401, giữ nguyên mật khẩu | `tests/auth.test.ts` | Pass |
| `TC-F01-05-01-03-1` | `AC-F01-05-01-03` | Validation | Gửi dữ liệu sai định dạng, mật khẩu mới yếu, quá dài, trùng hoặc xác nhận sai | Trả 400, giữ nguyên mật khẩu | `tests/auth.test.ts` | Pass |
| `TC-F01-05-01-04-1` | `AC-F01-05-01-04` | Security | Gửi từ origin khác hoặc tài khoản đã khóa | Trả 403, giữ nguyên mật khẩu | `tests/auth.test.ts` | Pass |
| `TC-F01-05-01-05-1` | `AC-F01-05-01-05` | Concurrency | Gửi hai lần đổi từ cùng mật khẩu hiện tại | Chỉ một yêu cầu thành công, mật khẩu của lần thành công được lưu | `tests/auth.test.ts` | Pass |

---

## 3. Ràng buộc dữ liệu, Trạng thái & Hợp đồng API

- **API Endpoints**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/me`, `PATCH /api/auth/password`.
- **UI Routes**: `/login`, `/register`, `/profile`.
- **Security**: JWT HS256, `timingSafeEqual`, `httpOnly` cookie `electroswap_session`, `Cache-Control: no-store`, kiểm tra same-origin cho mọi `POST` và `PATCH` của module. Trang `/profile` kiểm tra phiên phía server.

---

## 4. Bảng truy vết nhanh của chức năng

| Feature | UC | US | AC | TC | File hiện thực | File kiểm thử |
|---|---|---|---|---|---|---|
| `F01` | `UC-F01-01` | `US-F01-01-01` | `AC-F01-01-01-01` | `TC-F01-01-01-01-1` | `src/app/api/auth/register/route.ts` | `tests/auth.test.ts` |
| `F01` | `UC-F01-01` | `US-F01-01-01` | `AC-F01-01-01-02` | `TC-F01-01-01-02-1` | `src/app/api/auth/register/route.ts` | `tests/auth.test.ts` |
| `F01` | `UC-F01-01` | `US-F01-01-01` | `AC-F01-01-01-03` | `TC-F01-01-01-03-1`, `TC-F01-01-01-03-2` | `src/app/api/auth/register/route.ts` | `tests/auth.test.ts` |
| `F01` | `UC-F01-02` | `US-F01-02-01` | `AC-F01-02-01-01` | `TC-F01-02-01-01-1` | `src/app/api/auth/login/route.ts` | `tests/auth.test.ts` |
| `F01` | `UC-F01-02` | `US-F01-02-01` | `AC-F01-02-01-02` | `TC-F01-02-01-02-1` | `src/app/api/auth/login/route.ts` | `tests/auth.test.ts` |
| `F01` | `UC-F01-02` | `US-F01-02-01` | `AC-F01-02-01-03` | `TC-F01-02-01-03-1` | `src/app/api/auth/login/route.ts` | `tests/auth.test.ts` |
| `F01` | `UC-F01-03` | `US-F01-03-01` | `AC-F01-03-01-01` | `TC-F01-03-01-01-1` | `src/app/api/auth/logout/route.ts` | `tests/auth.test.ts` |
| `F01` | `UC-F01-03` | `US-F01-03-01` | `AC-F01-03-01-02` | `TC-F01-03-01-02-1` | `src/app/api/auth/logout/route.ts` | `tests/auth.test.ts` |
| `F01` | `UC-F01-04` | `US-F01-04-01` | `AC-F01-04-01-01` | `TC-F01-04-01-01-1` | `src/app/api/auth/me/route.ts`, `src/lib/auth.ts` | `tests/auth.test.ts` |
| `F01` | `UC-F01-04` | `US-F01-04-01` | `AC-F01-04-01-02` | `TC-F01-04-01-02-1` | `src/app/api/auth/me/route.ts`, `src/lib/auth.ts` | `tests/auth.test.ts` |
| `F01` | `UC-F01-04` | `US-F01-04-01` | `AC-F01-04-01-03` | `TC-F01-04-01-03-1` | `src/lib/auth.ts` | `tests/auth.test.ts` |
| `F01` | `UC-F01-04` | `US-F01-04-02` | `AC-F01-04-02-01` | `TC-F01-04-02-01-1` | `src/app/api/auth/me/route.ts`, `src/app/profile/page.tsx` | `tests/auth.test.ts` |
| `F01` | `UC-F01-04` | `US-F01-04-02` | `AC-F01-04-02-02` | `TC-F01-04-02-02-1` | `src/app/api/auth/me/route.ts`, `src/features/auth/profile-validation.ts` | `tests/auth.test.ts` |
| `F01` | `UC-F01-05` | `US-F01-05-01` | `AC-F01-05-01-01` | `TC-F01-05-01-01-1` | `src/app/api/auth/password/route.ts` | `tests/auth.test.ts` |
| `F01` | `UC-F01-05` | `US-F01-05-01` | `AC-F01-05-01-02` | `TC-F01-05-01-02-1` | `src/app/api/auth/password/route.ts` | `tests/auth.test.ts` |
| `F01` | `UC-F01-05` | `US-F01-05-01` | `AC-F01-05-01-03` | `TC-F01-05-01-03-1` | `src/app/api/auth/password/route.ts` | `tests/auth.test.ts` |
| `F01` | `UC-F01-05` | `US-F01-05-01` | `AC-F01-05-01-04` | `TC-F01-05-01-04-1` | `src/app/api/auth/password/route.ts` | `tests/auth.test.ts` |
| `F01` | `UC-F01-05` | `US-F01-05-01` | `AC-F01-05-01-05` | `TC-F01-05-01-05-1` | `src/app/api/auth/password/route.ts` | `tests/auth.test.ts` |
