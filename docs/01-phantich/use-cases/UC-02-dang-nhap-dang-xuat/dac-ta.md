# Use Case — Đăng nhập và đăng xuất

## 1. Thông tin chung

- **Mã Use Case** `UC-02`
- **Mức quan trọng** Cao
- **Tác nhân chính** Người sử dụng Elade
- **Tác nhân phụ** Không có
- **Sự kiện kích hoạt** Khách gửi biểu mẫu đăng nhập hoặc người dùng chọn Đăng xuất.
- **Mốc đối chiếu** V2 trên nhánh `feat/tv5-v2-auth-takeover` (20/12/2026). [Hợp đồng API TV1](../../../02-thietke/04-hop-dong-api.md) · [Ca kiểm thử](../../../03-kiemthu/use-cases/UC-02-dang-nhap-dang-xuat/test-cases.md)

## 2. Mô tả ngắn gọn

Đăng nhập xác minh tài khoản và cấp phiên. Đăng xuất kết thúc phiên trên trình duyệt đang dùng.

## 3. Tiền điều kiện

- Luồng đăng nhập thành công cần tài khoản đã tạo và đang `ACTIVE`.
- API đăng xuất chấp nhận cả khi cookie đã vắng mặt.

## 4. Luồng sự kiện cơ sở (Đăng nhập và đăng xuất)

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Khách | Mở `/login`, nhập email và mật khẩu rồi gửi. |
| 2 | Hệ thống | Thực hiện S-1 để xác minh yêu cầu và tài khoản. |
| 3 | Hệ thống | Trả `200`, cấp cookie và chuyển đến `/listings`. |
| 4 | Người dùng | Khi muốn kết thúc phiên, chọn Đăng xuất. |
| 5 | Hệ thống | Thực hiện S-2, trả `200` và chuyển đến `/login`. |

## 5. Các luồng con

- **S-1 — Xác thực.** Kiểm tra origin, chuẩn hóa email, đọc tài khoản, so khớp bcrypt và kiểm tra `ACTIVE`.
- **S-2 — Đăng xuất.** Kiểm tra origin, gửi chỉ thị hết hạn cookie và làm mới trạng thái trang.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Thực hiện bởi | Hành động | Vị trí quay lại |
|---|---|---|---|
| 2a | Hệ thống | Dữ liệu sai trả `400`. Origin khác trả `403`. | Bước 1. |
| 2b | Hệ thống | Email chưa đăng ký hoặc mật khẩu sai trả cùng `401` và thông báo chung. | Bước 1. |
| 2c | Hệ thống | Mật khẩu đúng nhưng tài khoản bị khóa trả `403`. | Bước 1. |
| 3a | Hệ thống | API yêu cầu phiên trả `401` khi token hết hạn, hoặc `403` nếu tài khoản bị khóa sau khi cấp phiên. Trang hồ sơ bị khóa cho phép đăng xuất. | Bước 4 nếu bị khóa. |
| 5a | Hệ thống | Đăng xuất từ origin khác trả `403`. Đăng xuất lại cùng nguồn vẫn trả `200`. | Kết thúc. |
| 3b / 5b | Hệ thống | Fetch lỗi thì hiện lỗi kết nối hoặc lỗi đăng xuất và mở lại nút thao tác. | Bước 1 hoặc 4. |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `email` | Định danh đăng nhập | Có khi login | Đúng mẫu sau trim/lowercase, tối đa 254 đơn vị UTF-16 | `an@example.test` |
| 2 | `password` | Mật khẩu hiện tại | Có khi login | Chuỗi khác rỗng, tối đa 72 byte UTF-8 | `MatKhau123` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `data` | Hồ sơ hoặc xác nhận đăng xuất | JSON | `{"message":"Đã đăng xuất."}` |
| 2 | `Set-Cookie` | Cấp hoặc xóa phiên | Header HTTP | `Max-Age=0` khi logout |
| 3 | `error` | Thông báo thất bại | JSON | `Email hoặc mật khẩu không đúng.` |

## 9. Hậu điều kiện

- Đăng nhập mở phiên tối đa 7 ngày. Đăng xuất xóa cookie trình duyệt hiện tại.
- API đọc lại trạng thái tài khoản ở lần xác thực tiếp theo. JWT stateless còn hạn có thể được chấp nhận nếu vẫn được gửi và tài khoản đang hoạt động.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| `US-02.1` | Người sử dụng Elade | Là người sử dụng Elade, tôi muốn bắt đầu và kết thúc phiên để kiểm soát quyền truy cập của mình. | Cao | Vai trò nghiệp vụ gồm thành viên (`USER`, tương thích `SELLER`) và quản trị viên (`ADMIN`). Luồng auth không yêu cầu nâng cấp Shop. Login chưa có giới hạn số lần sai. Cần chốt chính sách giới hạn và vòng đời cookie của tài khoản bị khóa. |

### 10.2. Acceptance Criteria

#### User Story ID `US-02.1`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| `AC-02.1.1.1` | Happy Path | Tài khoản ACTIVE, mật khẩu đúng | Đăng nhập | `200`, cấp cookie và UI chuyển tới `/listings` |
| `AC-02.1.1.2` | Happy Path | Trình duyệt có phiên | Chọn Đăng xuất | `200`, xóa cookie và UI chuyển tới `/login` |
| `AC-02.1.2.1` | Alternative | Cookie đã vắng mặt | Gọi logout lại | `200`, gửi chỉ thị hết hạn cookie |
| `AC-02.1.3.1` | Exception | Tài khoản tồn tại nhưng mật khẩu sai | Gửi login | `401`, thông báo Email hoặc mật khẩu không đúng, không cấp phiên |
| `AC-02.1.3.2` | Exception | Email chưa đăng ký | Gửi login với mật khẩu hợp lệ về định dạng | Cùng `401` và thông báo như trường hợp sai mật khẩu |
| `AC-02.1.3.3` | Exception | Tài khoản LOCKED, mật khẩu đúng | Gửi login | `403 FORBIDDEN`, không cấp phiên |
| `AC-02.1.3.4` | Exception | Tài khoản ACTIVE, request cross-site | Gọi logout | `403 FORBIDDEN`, không gửi chỉ thị hết hạn cookie |
| `AC-02.1.4.1` | Timeout | Request login bị ngắt trước khi tới máy chủ | Gửi biểu mẫu hợp lệ | Báo lỗi kết nối và cho gửi lại |
| `AC-02.1.4.2` | Timeout | JWT hết hạn | Gọi GET me bằng cookie đó | `401 UNAUTHENTICATED` |
| `AC-02.1.5.1` | Conflict | Phiên vừa cấp và quản trị viên đã khóa tài khoản | Gọi GET me | `403 FORBIDDEN` theo trạng thái mới, dù JWT còn hạn |

## 11. Các sơ đồ phân tích của Use Case

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

**Hình 02.1 — Khung `act UC-02 — Đăng nhập và đăng xuất`**

```mermaid
flowchart TD
    subgraph User["Khách vãng lai hoặc người dùng"]
        Start((●)) --> Action{"Chọn thao tác?"}
        Action -->|"[Đăng nhập]"| Login["Mở biểu mẫu và gửi thông tin"]
        Action -->|"[Đăng xuất]"| Logout["Chọn Đăng xuất"]
        Result["Nhận kết quả"] --> Finish(((●)))
        Review{"Sử dụng phiên hay đăng xuất?"}
    end
    subgraph System["Hệ thống Elade"]
        Validate{"Origin và dữ liệu hợp lệ?"}
        Check{"Thông tin đúng và tài khoản ACTIVE?"}
        Origin{"Origin hợp lệ?"}
        Clear["Xóa cookie và chuyển tới trang đăng nhập"]
        Merge{ }
        Invalid["Trả 400 hoặc 403"]
        Denied["Trả 401 hoặc 403"]
        Created["Cấp phiên và chuyển đến danh sách tin"]
        Read{"Token và tài khoản hợp lệ?"}
        Blocked["Trả 401 hoặc 403"]
        Network["Báo lỗi và mở lại nút thao tác"]
    end
    Login --> Validate
    Validate -->|"[Không hợp lệ]"| Invalid --> Merge
    Validate -->|"[Hợp lệ]"| Check
    Check -->|"[Sai thông tin hoặc bị khóa]"| Denied --> Merge
    Check -->|"[Hợp lệ]"| Created
    Created --> Review
    Review -->|"[Gọi API yêu cầu phiên]"| Read
    Read -->|"[Hợp lệ]"| Merge
    Read -->|"[Hết hạn hoặc LOCKED]"| Blocked --> Merge
    Review -->|"[Đăng xuất]"| Logout
    Review -->|"[Kết thúc]"| Merge
    Logout --> Origin
    Origin -->|"[Không hợp lệ]"| Denied
    Origin -->|"[Hợp lệ]"| Clear --> Merge
    Login -.->|"[Fetch lỗi]"| Network --> Merge
    Logout -.->|"[Fetch lỗi]"| Network
    Merge --> Result
```

Hai điểm khởi phát là đăng nhập và đăng xuất. Mỗi thao tác có phản hồi độc lập.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

**Hình 02.2 — Khung `class UC-02 — Đăng nhập và đăng xuất`**

```mermaid
classDiagram
    class User {
        +email: String
        -passwordHash: String
        +role: String
        +status: String
    }
    class AuthForm {
        +submit(event: FormEvent) void
    }
    class LogoutButton
    AuthForm ..> User : xác thực tài khoản
    LogoutButton ..> User : kết thúc phiên của tài khoản
```

Biểu mẫu đăng nhập dùng thông tin tài khoản. Nút đăng xuất gửi yêu cầu kết thúc phiên trình duyệt.

### 11.3. Sơ đồ Tuần tự hệ thống (System Sequence Diagram)

**Hình 02.3 — Khung `sd UC-02 — Đăng nhập và đăng xuất`**

```mermaid
sequenceDiagram
    actor Visitor as Người sử dụng Elade
    participant System as ":Elade"
    opt [Đăng nhập]
        Visitor->>+System: POST /api/auth/login
        alt [Dữ liệu sai hoặc origin khác]
            System-->>Visitor: 400 hoặc 403
        else [Sai thông tin đăng nhập]
            System-->>Visitor: 401 UNAUTHENTICATED
        else [Mật khẩu đúng và tài khoản LOCKED]
            System-->>Visitor: 403 FORBIDDEN
        else [Tài khoản ACTIVE và mật khẩu đúng]
            System-->>Visitor: 200, hồ sơ và cookie
        end
        deactivate System
    end
    opt [Truy vấn tài khoản bằng phiên đã cấp]
        Visitor->>+System: GET /api/auth/me
        alt [Phiên hết hạn hoặc tài khoản không tồn tại]
            System-->>Visitor: 401 UNAUTHENTICATED
        else [Tài khoản LOCKED]
            System-->>Visitor: 403 FORBIDDEN
        else [Phiên hợp lệ và tài khoản ACTIVE]
            System-->>Visitor: 200, hồ sơ
        end
        deactivate System
    end
    opt [Đăng xuất]
        Visitor->>+System: POST /api/auth/logout
        alt [Origin khác]
            System-->>Visitor: 403 FORBIDDEN
        else [Origin hợp lệ]
            System-->>Visitor: 200 và chỉ thị xóa cookie
        end
        deactivate System
    end
```

Truy vấn hồ sơ bằng cookie kiểm tra lại trạng thái tài khoản kể cả khi JWT còn hạn.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

**Hình 02.4 — Khung `stm UC-02 — Đăng nhập và đăng xuất`**

```mermaid
stateDiagram-v2
    state "Tài khoản đã đăng ký" as Account {
        [*] --> ACTIVE
        ACTIVE --> LOCKED : Admin khóa tài khoản
        LOCKED --> ACTIVE : Admin mở khóa tài khoản
    }
    state "Phiên phía trình duyệt" as Session {
        [*] --> NO_SESSION
        NO_SESSION --> AUTHENTICATED : Đăng nhập [mật khẩu đúng và tài khoản ACTIVE] / Cấp cookie
        AUTHENTICATED --> NO_SESSION : Đăng xuất [origin hợp lệ] / Xóa cookie
        AUTHENTICATED --> NO_SESSION : Phiên hết hạn
    }
```

Trạng thái tài khoản lấy từ DB, vòng đời phiên lấy theo cookie và hạn JWT.

Quản trị viên đổi trạng thái tài khoản ngoài UC-02. Với cookie đang còn hạn, Hệ thống từ chối truy vấn khi DB ghi nhận `LOCKED`. Nhánh từ chối giữ nguyên cookie ở trình duyệt cho đến khi hết hạn hoặc người dùng đăng xuất.

## 12. Đặc tả bổ sung V2 (20/12/2026, TV5 tiếp nhận TV1)

- Login tối đa 10 lần/5 phút theo sliding window. Sai tài khoản/mật khẩu trả cùng 401; vượt hạn mức trả 429 RATE_LIMITED. Login thành công trong hạn mức reset bộ đếm login.
- Bcrypt cost 10 luôn được so sánh kể cả email chưa tồn tại, dùng hash giả được tạo một lần khi nạp module; không kiểm thử bằng ngưỡng thời gian dễ dao động.
- JWT có claim tv là số nguyên không âm. getCurrentUser xác minh chữ ký/cấu trúc rồi đối chiếu tv với User.tokenVersion trong DB. Không khớp thì 401; tài khoản LOCKED với phiên còn đúng phiên bản thì 403.
- Login dùng tokenVersion hiện tại từ DB, không nhận phiên bản do client tự gửi; passwordHash/tokenVersion không xuất hiện trong DTO public.
- Đăng xuất thường chỉ xóa cookie hiện tại. POST /api/auth/logout-all yêu cầu phiên ACTIVE và cùng nguồn, tăng tokenVersion bằng phép increment nguyên tử, xóa cookie và trả 200 { data: { reloginRequired: true } }.

### Luồng đăng xuất mọi thiết bị

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Người dùng | Tại /profile chọn Đăng xuất mọi thiết bị, xác nhận hộp thoại. |
| 2 | Hệ thống | Kiểm tra nguồn request và phiên, chỉ lấy user.id từ cookie đã xác minh. |
| 3 | Hệ thống | updateMany User theo id và ACTIVE, tăng tokenVersion, không đổi mật khẩu hay tài khoản khác. |
| 4 | Hệ thống | Trả 200, hết hạn cookie và đưa về /login. JWT cũ trên các thiết bị khác bị từ chối ở lần gọi API tiếp theo. |

- 1a: Đóng hộp thoại thì không gửi POST. 2a: Thiếu phiên hoặc tv cũ trả 401; nguồn sai/LOCKED trả 403.
- 3a: Không còn user ACTIVE khi ghi trả 403, không báo thành công. 4a: Mất phản hồi phải kiểm tra lại phiên; không suy ra DB chưa commit chỉ từ lỗi mạng.
- Redirect sau login: ADMIN về /admin; thành viên dùng next nội bộ an toàn hoặc /listings. Không đổi tên cookie/issuer cũ nhằm giữ hợp đồng dùng chung.
- Hạn mức local dùng bucket hostname chung và email, không tin header IP tùy ý; không khẳng định phân biệt được IP socket hoặc chia sẻ hạn mức nhiều tiến trình.
