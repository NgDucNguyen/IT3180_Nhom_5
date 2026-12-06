# SRS — Module Auth & Hồ sơ cá nhân (TV1)

Phiên bản 1.1 · Sprint 1–2 · TV1: PM / Scrum Master, Auth Owner.

## 1. Mục tiêu

Xác thực cho Elade (ElectroSwap C2C) chạy local bằng Next.js App Router, Prisma 6 và SQLite.
Sprint 1 triển khai đăng ký, đăng nhập, đăng xuất, đọc người dùng hiện tại và helper phân quyền.
Sprint 2 bổ sung sửa hồ sơ tại PATCH /api/auth/me và giao diện /profile.
Navbar đã đồng bộ qua AppSessionProvider; form phát notifyAuthChanged sau khi lưu.
Mỗi API vẫn kiểm tra phiên và quyền phía server. Không thay schema hay UI dùng chung.

Actor toàn hệ thống: Guest, Registered User (đồng thời mua/bán/trao đổi), Admin.
Phạm vi sản phẩm gồm tài khoản, danh mục, tin đăng, khám phá, yêu cầu mua, trao đổi,
giao dịch và quản trị/báo cáo. Không triển khai thanh toán, vận chuyển, ký quỹ, chat,
rating, đấu giá hoặc AI gợi ý; không deploy và CI/CD.

## 2. Actor liên quan

| Actor | Quyền |
|---|---|
| Guest | Đăng ký, đăng nhập |
| User đang ACTIVE | Xem/sửa hồ sơ, đăng xuất, mua hàng; cần nâng cấp Shop trước khi đăng bán |
| Seller đang ACTIVE | Chủ Shop; có quyền mua hàng và sửa hồ sơ cá nhân như User |
| Admin đang ACTIVE | Có thêm quyền qua requireAdmin ở phía server |
| User LOCKED | Không đăng nhập hoặc sử dụng phiên đã cấp |

## 3. Use Case

### UC-AUTH-01: Đăng ký

- Actor: Guest.
- Tiền điều kiện: DB được khởi tạo; JWT_SECRET có ít nhất 32 byte.
- Luồng chính: nhập email, mật khẩu, họ tên, phone tùy chọn → POST register →
  chuẩn hóa email (trim/lowercase), kiểm tra đầu vào → hash bcrypt cost 10 →
  tạo User USER/ACTIVE → cấp cookie → trả 201 và user an toàn → chuyển /listings.
- Ngoại lệ: email trùng 409 CONFLICT; JSON/đầu vào sai 400 VALIDATION_ERROR;
  origin khác 403 FORBIDDEN; DB/cấu hình lỗi 500 INTERNAL_ERROR.
- Hậu điều kiện: tài khoản và phiên được tạo; không nhận role/status từ client.

### UC-AUTH-02: Đăng nhập

- Actor: Guest.
- Tiền điều kiện: tài khoản tồn tại.
- Luồng chính: nhập email/password → POST login → bcrypt.compare → kiểm tra ACTIVE →
  cấp cookie và trả user → chuyển /listings.
- Ngoại lệ: email không tồn tại hoặc password sai cùng trả 401 UNAUTHENTICATED;
  password đúng nhưng tài khoản LOCKED trả 403 FORBIDDEN; đầu vào sai trả 400.
- Hậu điều kiện: cookie mới thay cookie cũ. Cho phép mật khẩu demo 123456 khi đăng nhập;
  quy tắc tối thiểu 8 ký tự áp dụng cho đăng ký mới.

### UC-AUTH-03: Đăng xuất

- Actor: User hoặc Guest.
- Tiền điều kiện: không bắt buộc có phiên.
- Luồng chính: POST logout → cookie rỗng, Max-Age=0, Expires ở quá khứ, cùng Path=/ → 200.
- Ngoại lệ: origin khác trả 403.
- Hậu điều kiện: trình duyệt bỏ cookie; gọi lại vẫn thành công.
- Giới hạn: JWT stateless; bản sao token cũ vẫn hợp lệ đến hết hạn. Chưa có kho thu hồi
  token hoặc đăng xuất toàn bộ thiết bị trong phạm vi Sprint 1.

### UC-AUTH-04: Xem & cập nhật hồ sơ

- Actor: User/Admin ACTIVE.
- Tiền điều kiện: có JWT hợp lệ.
- Luồng xem: GET me → xác minh JWT → đọc lại user từ DB → trả user an toàn;
  trang /profile hiển thị thông tin, vai trò USER/SELLER/ADMIN và nút đăng xuất.
- Luồng sửa Sprint 2: nhập fullName, phone, avatarUrl → PATCH /api/auth/me →
  kiểm tra origin/phiên/ACTIVE → chỉ cập nhật user.id lấy từ phiên → trả hồ sơ an toàn →
  phát notifyAuthChanged và refresh trang; tên mới được cập nhật trên Navbar.
- Ngoại lệ: thiếu cookie, JWT sai/hết hạn, user không tồn tại trả 401; LOCKED trả 403.
- Ngoại lệ khi sửa: body rỗng/JSON hỏng, trường ngoài danh sách cho phép, phone/URL sai → 400;
  origin khác → 403. Dữ liệu không hợp lệ không được ghi một phần.
- Hậu điều kiện khi sửa: chỉ fullName/phone/avatarUrl của chính user được đổi.
  Email, passwordHash, role, status, ID và Shop không được sửa qua endpoint này.
- PATCH /api/profile là đường dẫn trong kế hoạch cũ, không có API tại đường dẫn đó.
  Bản này dùng PATCH /api/auth/me trong vùng sở hữu TV1; không tạo route ngoài phân vùng.

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant UI as Form
    participant API as Auth Route
    participant DB as Prisma / SQLite
    U->>UI: Email + mật khẩu
    UI->>API: POST /api/auth/login
    API->>DB: Select user + passwordHash
    DB-->>API: Account
    API->>API: bcrypt.compare + kiểm tra ACTIVE
    API-->>UI: User an toàn + Set-Cookie httpOnly
    UI-->>U: Chuyển /listings
    UI->>API: GET /api/auth/me (cookie)
    API->>API: Xác minh HS256 + exp + issuer + audience
    API->>DB: Đọc lại status/role
    API-->>UI: User hoặc 401/403
```

## 4. Yêu cầu chức năng (FR)

| Mã | Nội dung |
|---|---|
| FR-1.01 | POST register nhận email, password, fullName, phone?; tạo USER/ACTIVE |
| FR-1.02 | POST login kiểm tra bcrypt và trạng thái tài khoản |
| FR-1.03 | POST logout xóa cookie, không yêu cầu phiên |
| FR-1.04 | GET me trả user hiện tại; guard requireUser/requireAdmin dùng lại cho module khác |
| FR-1.05 | /login, /register có validation, loading, lỗi API và liên kết chuyển form |
| FR-1.06 | /login có bốn tài khoản demo để điền nhanh |
| FR-1.07 | /profile hiển thị tài khoản, vai trò và nút đăng xuất |
| FR-1.08 | PATCH /api/auth/me sửa fullName/phone/avatarUrl của chính user |
| FR-1.09 | Form sửa hồ sơ có loading, lỗi, xác nhận thành công và đồng bộ Navbar |

API thành công: `{ data: user }`, riêng logout `{ data: { message } }`.
Lỗi: `{ error: { code, message } }`; code theo AGENTS.md.
User gồm id, email, fullName, phone, avatarUrl, role, status, createdAt, updatedAt và shop (nếu có).
GET/PATCH me trả cùng cấu trúc; shop là thông tin đọc, không được sửa qua profile API.
Không trả passwordHash hoặc JWT trong JSON.

## 5. Yêu cầu phi chức năng (NFR)

- TypeScript strict; không thêm dependency; chỉ import Prisma singleton và UI của TV4.
- JWT HS256 có sub, iss, aud, iat, exp; tuổi phiên 7 ngày; so chữ ký bằng timingSafeEqual.
- Cookie electroswap_session: httpOnly, SameSite=Lax, Path=/, Max-Age=604800;
  Secure=false khi dev local, true khi NODE_ENV=production.
- JWT_SECRET lấy từ .env, không hardcode hoặc commit. Giá trị mẫu trong .env.example
  cần được thay bằng secret ngẫu nhiên ít nhất 32 byte trước khi chạy Auth.
- Không lưu token trong localStorage/sessionStorage; response Auth có Cache-Control: no-store.
- POST Auth kiểm tra Origin khi có và chặn Sec-Fetch-Site=cross-site.
- Đọc status/role từ DB mỗi lần dùng phiên để khóa tài khoản/đổi quyền có hiệu lực ngay.
- Giới hạn Sprint 1: chưa có rate limit hoặc thu hồi JWT riêng lẻ; không tuyên bố đã hỗ trợ.

## 6. Ràng buộc dữ liệu & trạng thái

- Email được trim/lowercase, tối đa 254 ký tự, phải có dạng email; unique do DB bảo đảm.
- fullName sau trim dài 2–100 ký tự.
- Mật khẩu đăng ký ít nhất 8 ký tự, tối đa 72 byte UTF-8 để tránh bcrypt cắt ngầm;
  không trim mật khẩu. Login chấp nhận mật khẩu demo 6 ký tự.
- phone tùy chọn, bỏ trống thành null; nếu nhập cần 8–15 chữ số thực,
  tổng độ dài tối đa 20 ký tự, chỉ cho phép số và dấu + đầu chuỗi, (), khoảng trắng, -.
  Form và API dùng chung quy tắc; chuỗi chỉ có dấu phân cách bị từ chối.
- avatarUrl nhận đường dẫn nội bộ bắt đầu bằng `/` hoặc URL HTTP(S), tối đa 2048 ký tự.
  URL chứa thông tin đăng nhập, ký tự điều khiển, dấu gạch chéo ngược hoặc bắt đầu bằng `//`
  bị từ chối. Chuỗi rỗng hoặc null xóa ảnh.
- PATCH chấp nhận một phần trong fullName/phone/avatarUrl; trường bị bỏ qua được giữ nguyên.
  phone/avatarUrl rỗng hoặc null xóa giá trị. FullName bắt buộc hợp lệ nếu gửi.
- Không cho client tự gán role hoặc status. Không thay schema User.

## 7. Tiêu chí chấp nhận

- Đăng ký hợp lệ: 201, password lưu dạng bcrypt cost 10, user USER/ACTIVE và cookie an toàn.
- Trùng email: 409; mật khẩu yếu/quá 72 byte, email/họ tên/phone sai, JSON hỏng: 400.
- Đăng nhập đúng: 200; sai thông tin: 401; LOCKED: 403.
- me có cookie: đúng user và không lộ hash; thiếu/giả/hết hạn cookie: 401.
- User không được requireAdmin; thay quyền/khóa trong DB ảnh hưởng phiên đã cấp.
- Logout: cookie hết hạn; trình duyệt sau logout gọi me nhận 401.
- POST khác origin: 403. Không có token hoặc passwordHash trong JSON.
- Sửa hồ sơ: 200, lưu đúng user của phiên, giữ nguyên email/role/status; User/Seller/Admin đều sửa hồ sơ riêng.
- Trường cấm và URL nguy hiểm trả 400; thiếu/giả phiên trả 401; LOCKED/cross-origin trả 403.
- Lưu xong hiển thị thông báo, reload vẫn còn dữ liệu mới, Navbar đổi tên.
- npm run check và npm run build phải pass trước khi sẵn sàng merge.

## 8. Truy vết

| Yêu cầu | File | Kiểm chứng |
|---|---|---|
| FR-1.01 | src/app/api/auth/register/route.ts, validation.ts | tests/auth.test.ts: đăng ký, trùng, validation |
| FR-1.02 | src/app/api/auth/login/route.ts | tests/auth.test.ts: đúng/sai mật khẩu, LOCKED |
| FR-1.03 | src/app/api/auth/logout/route.ts | tests/auth.test.ts: logout |
| FR-1.04 | src/lib/auth.ts, src/app/api/auth/me/route.ts | tests/auth.test.ts: JWT, me, guard |
| FR-1.05–06 | src/features/auth/components/AuthForm.tsx, app/(auth) | Chạy thử /login, /register |
| FR-1.07 | src/app/profile/page.tsx | Chạy thử /profile và logout |
| FR-1.08 | src/app/api/auth/me/route.ts, profile-validation.ts | tests/auth.test.ts: Profile API |
| FR-1.09 | src/features/auth/components/ProfileForm.tsx | tests/auth-browser.mjs: lưu hồ sơ, Navbar và reload |

## 9. Điểm cần phối hợp

- PR #2 Auth Sprint 1 đã merge vào main ngày 15/11/2026. Nhóm dùng nhánh tính năng → main;
  develop đã bị xóa theo quyết định nhóm, không tạo lại.
- Bản hiện tại có ba vai trò USER/SELLER/ADMIN và hai model Shop/CartItem bổ sung.
  Schema hiện tại là nguồn tham chiếu; tài liệu gốc mô hình 8 bảng cần TV2/TV3 đồng bộ.
- overview.md thuộc TV3 chủ trì, AGENTS.md/schema thuộc TV2, Navbar thuộc TV4: không sửa
  các file này trong phần cập nhật TV1. README gốc và AGENTS vẫn nhắc develop cần owner sửa.
- Chức năng sửa hồ sơ dùng PATCH /api/auth/me, không thêm /api/profile ngoài vùng write TV1.
- Phân quyền đặt ở route/service server. Next.js 16 đã đổi middleware convention sang proxy;
  không thêm middleware cũ. Nếu nhóm yêu cầu lớp redirect toàn cục, TV2 cần chốt phân vùng
  src/proxy.ts trước khi triển khai; đây không thay thế requireUser/requireSeller/requireAdmin.
- Yêu cầu mua Sprint 2 (PR #13) và SRS/Test Plan của TV8 (PR #7) đã tích hợp vào main.
