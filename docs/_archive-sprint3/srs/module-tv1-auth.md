# SRS — Module Auth & Hồ sơ cá nhân (TV1)

Phiên bản 1.3 · Bàn giao Auth Sprint 1–3 · TV1: PM / Scrum Master, Auth Owner.

## 1. Mục tiêu

Xác thực cho Elade (Elade C2C) chạy local bằng Next.js App Router, Prisma 6 và SQLite.
Sprint 1 triển khai đăng ký, đăng nhập, đăng xuất, đọc người dùng hiện tại và helper phân quyền.
Sprint 2 bổ sung sửa hồ sơ tại PATCH /api/auth/me và giao diện /profile.
Navbar đã đồng bộ qua AppSessionProvider; form phát notifyAuthChanged sau khi lưu.
Sprint 3 bổ sung đổi mật khẩu tại `/profile` qua `PATCH /api/auth/password`.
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

### UC-AUTH-01 — Đăng ký

| Mục | Nội dung |
|---|---|
| Tác nhân chính | Khách vãng lai |
| Tác nhân phụ | Không có |
| Mô tả ngắn | Tạo tài khoản và bắt đầu phiên đăng nhập. |
| Tiền điều kiện | SQLite đã khởi tạo và `JWT_SECRET` có ít nhất 32 byte. |
| Hậu điều kiện thành công | Tạo tài khoản `USER/ACTIVE` và cấp cookie phiên. |
| Hậu điều kiện thất bại | Không tạo tài khoản hoặc cấp cookie khi bị từ chối trước bước ghi. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Khách | Nhập email, mật khẩu, họ tên và số điện thoại tùy chọn tại `/register`. |
| 2 | Hệ thống | Gửi `POST /api/auth/register`, kiểm tra origin và dữ liệu, chuẩn hóa email. |
| 3 | Hệ thống | Hash mật khẩu bằng bcrypt cost 10 và tạo tài khoản `USER/ACTIVE`. |
| 4 | Hệ thống | Trả `201` với hồ sơ an toàn, cấp cookie httpOnly và chuyển đến `/listings`. |

| STT | Thực hiện bởi | Hành động thay thế / ngoại lệ |
|---|---|---|
| 2a | Hệ thống | Origin khác trả `403 FORBIDDEN`. JSON lỗi, trường cấm hoặc dữ liệu sai trả `400 VALIDATION_ERROR`. |
| 3a | Hệ thống | Email đã tồn tại trả `409 CONFLICT`. |
| 3b | Hệ thống | Lỗi DB hoặc cấu hình trả `500 INTERNAL_ERROR`. |

### UC-AUTH-02 — Đăng nhập

| Mục | Nội dung |
|---|---|
| Tác nhân chính | Khách vãng lai |
| Tác nhân phụ | Không có |
| Mô tả ngắn | Xác minh thông tin và trạng thái tài khoản để mở phiên. |
| Tiền điều kiện | Người dùng có tài khoản để hoàn tất luồng thành công. |
| Hậu điều kiện thành công | Cookie phiên mới thay cookie cũ. |
| Hậu điều kiện thất bại | Không cấp cookie phiên mới. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Khách | Nhập hoặc điền nhanh email và mật khẩu tại `/login`, sau đó gửi biểu mẫu. |
| 2 | Hệ thống | Kiểm tra origin và dữ liệu của `POST /api/auth/login`. |
| 3 | Hệ thống | Tra tài khoản theo email và đối chiếu mật khẩu bằng `bcrypt.compare`. |
| 4 | Hệ thống | Kiểm tra tài khoản đang `ACTIVE`. |
| 5 | Hệ thống | Trả `200` với hồ sơ an toàn, cấp cookie httpOnly và chuyển đến `/listings`. |

| STT | Thực hiện bởi | Hành động thay thế / ngoại lệ |
|---|---|---|
| 2a | Hệ thống | Origin khác trả `403 FORBIDDEN`. Đầu vào sai trả `400 VALIDATION_ERROR`. |
| 3a | Hệ thống | Không có tài khoản hoặc mật khẩu sai trả `401 UNAUTHENTICATED`. |
| 4a | Hệ thống | Tài khoản `LOCKED` với mật khẩu đúng trả `403 FORBIDDEN`. |

Đăng nhập chấp nhận mật khẩu demo 6 ký tự. Giới hạn tối thiểu 8 ký tự áp dụng khi đăng ký mới.

### UC-AUTH-03 — Đăng xuất

| Mục | Nội dung |
|---|---|
| Tác nhân chính | Người dùng |
| Tác nhân phụ | Không có |
| Mô tả ngắn | Kết thúc phiên trên trình duyệt hiện tại. |
| Tiền điều kiện | Yêu cầu hợp lệ về origin. Endpoint chấp nhận cả phiên đã hết hạn hoặc vắng cookie. |
| Hậu điều kiện thành công | Cookie hết hạn và trình duyệt quay lại `/login`. |
| Hậu điều kiện thất bại | Origin khác bị từ chối và cookie không bị xóa bởi yêu cầu đó. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Người dùng | Chọn Đăng xuất. |
| 2 | Hệ thống | Gửi `POST /api/auth/logout` và kiểm tra origin. |
| 3 | Hệ thống | Trả `200` với cookie rỗng, `Max-Age=0`, `Expires` trong quá khứ và `Path=/`. |
| 4 | Hệ thống | Làm mới trạng thái phiên trên giao diện và chuyển đến `/login`. |

| STT | Thực hiện bởi | Hành động thay thế / ngoại lệ |
|---|---|---|
| 2a | Hệ thống | Origin khác trả `403 FORBIDDEN`. |
| 3a | Hệ thống | Khi không có cookie, API vẫn trả `200` và gửi chỉ thị xóa cookie. |

Phiên dùng JWT stateless. Một bản sao token còn hạn có thể tiếp tục hợp lệ nếu tài khoản vẫn hoạt động.

### UC-AUTH-04 — Xem và cập nhật hồ sơ

| Mục | Nội dung |
|---|---|
| Tác nhân chính | Tài khoản `USER`, `SELLER` hoặc `ADMIN` đang `ACTIVE` |
| Tác nhân phụ | Không có |
| Mô tả ngắn | Xem và chỉnh sửa thông tin cá nhân của chính tài khoản trong phiên. |
| Tiền điều kiện | Có cookie phiên và JWT hợp lệ. |
| Hậu điều kiện thành công | Hồ sơ đọc được hoặc cập nhật theo yêu cầu. Khi sửa, chỉ `fullName`, `phone` và `avatarUrl` có thể thay đổi. |
| Hậu điều kiện thất bại | Dữ liệu không hợp lệ hoặc người dùng không có quyền thì hồ sơ không bị ghi một phần. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Người dùng | Mở `/profile`. |
| 2 | Hệ thống | Xác minh JWT, đọc trạng thái và vai trò hiện tại từ DB rồi hiển thị hồ sơ. `GET /api/auth/me` trả cùng thông tin hồ sơ an toàn. |
| 3 | Người dùng | Nếu cần chỉnh sửa, nhập họ tên, điện thoại hoặc URL ảnh đại diện và bấm Lưu thay đổi. |
| 4 | Hệ thống | Nhận `PATCH /api/auth/me`, kiểm tra origin, phiên, dữ liệu được phép và trạng thái `ACTIVE` tại thời điểm ghi. |
| 5 | Hệ thống | Lưu hồ sơ của ID lấy từ phiên và trả `200`. Form thông báo thành công, làm mới trang và đồng bộ tên trên Navbar. |

| STT | Thực hiện bởi | Hành động thay thế / ngoại lệ |
|---|---|---|
| 2a | Hệ thống | Thiếu phiên, JWT sai/hết hạn hoặc user không tồn tại thì API trả `401`. Khách mở `/profile` được chuyển tới `/login`. |
| 2b | Hệ thống | API từ chối tài khoản `LOCKED` với `403`. Trang hồ sơ hiển thị thông báo tài khoản bị khóa. |
| 3a | Người dùng | Nếu chỉ xem hồ sơ, Use Case kết thúc sau bước 2. |
| 4a | Hệ thống | JSON hỏng, payload rỗng, trường cấm hoặc thuộc tính sai trả `400`. |
| 4b | Hệ thống | Origin khác hoặc tài khoản bị khóa trả `403`. |

### UC-F01-05 — Đổi mật khẩu tài khoản

| Mục | Nội dung |
|---|---|
| Tác nhân chính | Tài khoản `USER`, `SELLER` hoặc `ADMIN` đang `ACTIVE` |
| Tiền điều kiện | Người dùng có phiên hợp lệ và biết mật khẩu hiện tại. |
| Hậu điều kiện thành công | Mật khẩu mới có hiệu lực. Cookie phiên trên trình duyệt gửi yêu cầu hết hạn và người dùng đăng nhập lại bằng mật khẩu mới. |
| Hậu điều kiện thất bại | Yêu cầu bị từ chối không ghi mật khẩu hoặc xóa cookie. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Người dùng | Mở `/profile` và nhập mật khẩu hiện tại, mật khẩu mới và xác nhận mật khẩu mới. |
| 2 | Hệ thống | Gửi `PATCH /api/auth/password` với JSON gồm ba trường chuỗi `currentPassword`, `newPassword`, `confirmPassword`. Route gọi `assertSameOrigin` rồi `requireUser` trước khi đọc dữ liệu. |
| 3 | Hệ thống | Kiểm tra mật khẩu hiện tại không rỗng và tối đa 72 byte UTF-8. Mật khẩu mới có ít nhất 8 ký tự, tối đa 72 byte UTF-8, khác mật khẩu hiện tại và trùng với xác nhận. Mật khẩu được giữ nguyên khoảng trắng. |
| 4 | Hệ thống | Đọc hash của tài khoản trong phiên và kiểm tra mật khẩu hiện tại bằng `bcryptjs.compare`. Dùng bcrypt cost 10 để hash mật khẩu mới và chỉ ghi khi tài khoản còn `ACTIVE` và hash cũ vẫn khớp với giá trị vừa đọc. |
| 5 | Hệ thống | Trả `200` với `{ "data": { "reloginRequired": true } }`, `Cache-Control: no-store` và `Set-Cookie` làm hết hạn cookie phiên. Giao diện chuyển về `/login?passwordChanged=1` để báo thành công và yêu cầu đăng nhập lại. |

| Bước | Phản hồi ngoại lệ |
|---|---|
| 2 | `403 FORBIDDEN` nếu khác origin hoặc tài khoản bị khóa. `401 UNAUTHENTICATED` nếu thiếu phiên hợp lệ. |
| 3 | `400 VALIDATION_ERROR` nếu JSON hoặc mật khẩu không hợp lệ. |
| 4 | `401 UNAUTHENTICATED` nếu mật khẩu hiện tại không khớp. `403 FORBIDDEN` nếu không còn tìm thấy tài khoản đang hoạt động trước bước đối chiếu. `409 CONFLICT` nếu trạng thái hoặc hash thay đổi khiến điều kiện ghi không còn đúng. |

Phản hồi lỗi dùng `{ "error": { "code": "...", "message": "..." } }` và có `Cache-Control: no-store`. JWT đã cấp dùng cơ chế stateless và có thể còn hiệu lực đến khi hết hạn nếu tài khoản vẫn hoạt động.

### Hình F01.1 — Activity Diagram đăng nhập và kiểm tra khóa tài khoản

```mermaid
flowchart LR
    subgraph Guest["Khách vãng lai"]
        Start(("Bắt đầu")) --> Enter["Nhập hoặc điền nhanh email và mật khẩu rồi gửi"]
        Feedback["Xem phản hồi trên biểu mẫu hoặc danh sách tin"] --> Finish(("Kết thúc"))
    end
    subgraph System["Hệ thống"]
        Validate{"Origin và dữ liệu hợp lệ?"}
        Credentials{"Tài khoản và mật khẩu khớp?"}
        Account{"Tài khoản ACTIVE?"}
        OriginError["Trả 403 FORBIDDEN hoặc 400 VALIDATION_ERROR"]
        InvalidCredentials["Trả 401 UNAUTHENTICATED"]
        Locked["Trả 403 FORBIDDEN và thông báo tài khoản bị khóa"]
        Session["Cấp cookie httpOnly, trả 200 và chuyển đến /listings"]
        Result{"Hợp nhánh phản hồi"}
    end
    Enter --> Validate
    Validate -->|"[Không hợp lệ]"| OriginError --> Result
    Validate -->|"[Hợp lệ]"| Credentials
    Credentials -->|"[Không khớp]"| InvalidCredentials --> Result
    Credentials -->|"[Khớp]"| Account
    Account -->|"[LOCKED]"| Locked --> Result
    Account -->|"[ACTIVE]"| Session --> Result
    Result --> Feedback
```

Hai làn thể hiện người khởi phát và hệ thống xử lý. Trạng thái tài khoản được kiểm tra sau khi mật khẩu khớp, trước khi cấp cookie.

### Hình F01.2 — Sequence Diagram đăng nhập

```mermaid
sequenceDiagram
    actor Guest as Khách vãng lai
    participant Form as ":AuthForm"
    participant Login as ":POST /api/auth/login"
    participant DB as ":Prisma Client"

    Guest->>+Form: Gửi email và mật khẩu
    Form->>+Login: POST /api/auth/login
    Login->>Login: assertSameOrigin, readAuthInput
    alt [Yêu cầu hợp lệ]
        Login->>+DB: user.findUnique theo email
        DB-->>-Login: Tài khoản và passwordHash nếu có
        Login->>Login: Đối chiếu mật khẩu và trạng thái
        alt [Sai thông tin]
            Login-->>Form: 401 UNAUTHENTICATED
        else [Tài khoản LOCKED]
            Login-->>Form: 403 FORBIDDEN
        else [Tài khoản ACTIVE]
            Login->>Login: createSessionToken, setSessionCookie
            Login-->>Form: 200, hồ sơ an toàn và cookie httpOnly
        end
    else [Origin hoặc dữ liệu sai]
        Login-->>Form: 403 hoặc 400
    end
    deactivate Login
    Form-->>-Guest: Hiện lỗi hoặc chuyển tới /listings
```

Route chỉ cấp phiên sau khi kiểm tra mật khẩu và trạng thái hiện tại của tài khoản.

### Hình F01.3 — Sequence Diagram đăng ký

```mermaid
sequenceDiagram
    actor Guest as Khách vãng lai
    participant Form as ":AuthForm"
    participant Register as ":POST /api/auth/register"
    participant DB as ":Prisma Client"

    Guest->>+Form: Gửi biểu mẫu đăng ký
    Form->>+Register: POST /api/auth/register
    Register->>Register: assertSameOrigin, readAuthInput
    alt [Yêu cầu hợp lệ]
        Register->>+DB: user.findUnique theo email
        DB-->>-Register: Kết quả kiểm tra email
        alt [Email đã tồn tại]
            Register-->>Form: 409 CONFLICT
        else [Email chưa sử dụng]
            Register->>Register: assertAuthConfigured, hash mật khẩu
            Register->>+DB: user.create với USER và ACTIVE
            DB-->>-Register: Hồ sơ an toàn
            Register->>Register: createSessionToken, setSessionCookie
            Register-->>Form: 201 và cookie httpOnly
        end
    else [Origin hoặc dữ liệu sai]
        Register-->>Form: 403 hoặc 400
    end
    deactivate Register
    Form-->>-Guest: Hiện lỗi hoặc chuyển tới /listings
```

Đăng ký kiểm tra cấu hình ký trước khi ghi tài khoản và dùng ràng buộc email duy nhất của DB.

### Hình F01.4 — Sequence Diagram đăng xuất

```mermaid
sequenceDiagram
    actor User as Người dùng
    participant Button as ":LogoutButton"
    participant Logout as ":POST /api/auth/logout"

    User->>+Button: Chọn Đăng xuất
    Button->>+Logout: POST /api/auth/logout
    Logout->>Logout: assertSameOrigin
    alt [Origin hợp lệ]
        Logout->>Logout: clearSessionCookie
        Logout-->>Button: 200 và chỉ thị xóa cookie
        Button-->>User: Chuyển tới /login
    else [Origin khác]
        Logout-->>Button: 403 FORBIDDEN
        Button-->>User: Hiện lỗi đăng xuất
    end
    deactivate Logout
    deactivate Button
```

Endpoint xóa cookie trên trình duyệt và chấp nhận gọi lại khi cookie đã vắng mặt.

### Hình F01.5 — Sequence Diagram xem và sửa hồ sơ

```mermaid
sequenceDiagram
    actor User as Người dùng
    participant Page as ":ProfilePage"
    participant Form as ":ProfileForm"
    participant Auth as ":lib/auth"
    participant Me as ":PATCH /api/auth/me"
    participant DB as ":Prisma Client"

    User->>+Page: Mở /profile
    Page->>+Auth: getCurrentUser
    Auth->>+DB: Đọc tài khoản từ ID trong phiên hợp lệ
    DB-->>-Auth: Vai trò và trạng thái hiện tại
    Auth-->>-Page: Hồ sơ, thiếu phiên hoặc AuthError
    Page-->>-User: Hồ sơ, chuyển /login hoặc thông báo LOCKED
    opt [Có hồ sơ và muốn cập nhật]
        User->>+Form: Nhập thay đổi rồi bấm Lưu
        Form->>+Me: PATCH /api/auth/me
        Me->>Me: assertSameOrigin
        Me->>+Auth: requireUser
        Auth-->>-Me: Tài khoản đang hoạt động hoặc lỗi phiên
        Me->>Me: readProfileUpdate
        alt [Origin, phiên hoặc dữ liệu sai]
            Me-->>Form: 400, 401 hoặc 403
        else [Dữ liệu hợp lệ]
            Me->>+DB: user.update theo ID từ phiên và trạng thái ACTIVE
            DB-->>-Me: Hồ sơ đã lưu hoặc bản ghi không còn khớp
            alt [Đã lưu]
                Me-->>Form: 200 và hồ sơ an toàn
                Form->>Form: notifyAuthChanged và làm mới trang
            else [Tài khoản vừa mất trạng thái ACTIVE]
                Me-->>Form: 403 FORBIDDEN
            end
        end
        deactivate Me
        Form-->>-User: Hiện kết quả lưu
    end
```

Phiên cung cấp ID người dùng. Điều kiện ghi kiểm tra lại trạng thái tài khoản để xử lý trường hợp bị khóa giữa lúc đọc phiên và cập nhật.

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
| FR-1.10 | `PATCH /api/auth/password` đổi mật khẩu của chính tài khoản trong phiên và yêu cầu đăng nhập lại |

Đăng ký, đăng nhập và API hồ sơ trả `{ data: user }` khi thành công. Đăng xuất trả `{ data: { message } }`, đổi mật khẩu trả `{ data: { reloginRequired: true } }`.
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
- POST và PATCH của Auth kiểm tra Origin khi có và chặn Sec-Fetch-Site=cross-site.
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
- POST hoặc PATCH khác origin trả 403. Không có token hoặc passwordHash trong JSON.
- Sửa hồ sơ: 200, lưu đúng user của phiên, giữ nguyên email/role/status; User/Seller/Admin đều sửa hồ sơ riêng.
- Trường cấm và URL nguy hiểm trả 400; thiếu/giả phiên trả 401; LOCKED/cross-origin trả 403.
- Lưu xong hiển thị thông báo, reload vẫn còn dữ liệu mới, Navbar đổi tên.
- Đổi mật khẩu thành công trả 200 và xóa cookie phiên. Mật khẩu mới đăng nhập được và mật khẩu cũ trả 401.
- Dữ liệu đổi mật khẩu sai trả 400, thiếu phiên hoặc sai mật khẩu hiện tại trả 401, khác origin hoặc tài khoản khóa trả 403. Hai yêu cầu đổi từ cùng mật khẩu hiện tại chỉ có tối đa một lần ghi thành công.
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
| FR-1.09 | src/features/auth/components/ProfileForm.tsx | [Bộ ca kiểm thử UI F01](../testing/ui-auth-profile.md), lưu hồ sơ, Navbar và reload |
| FR-1.10 · UC-F01-05 | Route đổi mật khẩu (tham chiếu lịch sử V1, không còn liên kết hiện hành), [kiểm tra dữ liệu](../../../src/features/auth/password-validation.ts), [biểu mẫu](../../../src/features/auth/components/ChangePasswordForm.tsx) | Spec F01 (tham chiếu lịch sử V1, không còn liên kết hiện hành) và [kiểm thử Auth](../../../tests/auth.test.ts) bao phủ `AC-F01-05-01-01` đến `AC-F01-05-01-05`. |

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
