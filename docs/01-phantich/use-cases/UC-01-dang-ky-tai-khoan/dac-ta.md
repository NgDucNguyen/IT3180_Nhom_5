# Use Case — Đăng ký tài khoản

## 1. Thông tin chung

- **Mã Use Case** `UC-01`
- **Mức quan trọng** Cao
- **Tác nhân chính** Khách vãng lai
- **Tác nhân phụ** Không có
- **Sự kiện kích hoạt** Gửi biểu mẫu tại `/register`.
- **Mốc đối chiếu** `origin/main` (`23d5efd`). [Hợp đồng API TV1](../../../02-thietke/_api-tv1-auth.md) · [Ca kiểm thử](../../../03-kiemthu/use-cases/UC-01-dang-ky-tai-khoan/test-cases.md)

## 2. Mô tả ngắn gọn

Khách tạo tài khoản thành viên bằng email và mật khẩu. Đăng ký thành công mở phiên và đưa thành viên tới danh sách tin.

## 3. Tiền điều kiện

- SQLite đã khởi tạo.
- Máy chủ có `JWT_SECRET` ít nhất 32 byte.

## 4. Luồng sự kiện cơ sở (Đăng ký tài khoản)

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Khách | Mở biểu mẫu đăng ký, nhập thông tin rồi gửi. |
| 2 | Hệ thống | Thực hiện S-1 để kiểm tra origin và dữ liệu. |
| 3 | Hệ thống | Thực hiện S-2 để kiểm tra email và tạo tài khoản. |
| 4 | Hệ thống | Trả `201`, cấp cookie và chuyển đến `/listings`. |

## 5. Các luồng con

- **S-1 — Kiểm tra yêu cầu.** Chặn cross-site, đọc JSON và chuẩn hóa email thành chữ thường sau khi cắt khoảng trắng.
- **S-2 — Tạo tài khoản.** Tra email, kiểm tra cấu hình JWT, hash bcrypt cost 10 và ghi `USER/ACTIVE` với email duy nhất.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Thực hiện bởi | Hành động | Vị trí quay lại |
|---|---|---|---|
| 2a | Hệ thống | Origin khác trả `403`. JSON hoặc dữ liệu sai trả `400`. | Bước 1. |
| 3a | Hệ thống | Email đã có hoặc vi phạm unique khi ghi trả `409`. | Bước 1. |
| 3b | Hệ thống | Cấu hình JWT lỗi trả `500` trước khi tạo tài khoản. | Kết thúc. |
| 4a | Hệ thống | Khi fetch lỗi, biểu mẫu báo lỗi kết nối và mở lại nút gửi. | Bước 1. |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `email` | Định danh đăng nhập | Có | Email hợp lệ sau chuẩn hóa, tối đa 254 đơn vị UTF-16 | `an@example.test` |
| 2 | `password` | Mật khẩu mới | Có | Ít nhất 8 đơn vị UTF-16, tối đa 72 byte UTF-8 | `MatKhau123` |
| 3 | `fullName` | Họ tên | Có | 2–100 đơn vị UTF-16 sau trim | Nguyễn Văn An |
| 4 | `phone` | Số điện thoại | Không | Chuỗi rỗng hoặc 8–15 chữ số, dạng nhập dài 8–20 ký tự và cho phép dấu + đầu chuỗi, khoảng trắng, ngoặc, gạch nối | `0912345678` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `data` | Hồ sơ an toàn | JSON | `role: USER, status: ACTIVE` |
| 2 | `Set-Cookie` | Phiên 7 ngày | Header HTTP | `electroswap_session` |
| 3 | `error` | Lỗi yêu cầu | JSON | `CONFLICT` |

## 9. Hậu điều kiện

- Có một bản ghi cho email chuẩn hóa, mật khẩu lưu dưới dạng bcrypt. Cookie phiên được cấp khi trả thành công.
- Lỗi kiểm tra dữ liệu hoặc xung đột email không tạo thêm bản ghi. Nếu kết nối đứt sau khi gửi, cần xác định kết quả trước khi thử lại.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| `US-01.1` | Khách vãng lai | Là khách, tôi muốn tạo tài khoản để sử dụng các chức năng thành viên. | Cao | Đăng ký cấp phiên trực tiếp. `city` dùng mặc định từ schema và thuộc tính ngoài danh sách đọc bị bỏ qua. |

### 10.2. Acceptance Criteria

#### User Story ID `US-01.1`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| `AC-01.1.1.1` | Happy Path | Email chưa tồn tại và cấu hình hợp lệ | Gửi email có khoảng trắng hai đầu và chữ hoa, mật khẩu hợp lệ | `201`, lưu email chuẩn hóa, hash bcrypt và cấp cookie httpOnly |
| `AC-01.1.2.1` | Alternative | Email mới | Bỏ trường `phone` | `201`, `phone=null` |
| `AC-01.1.2.2` | Alternative | Email mới | Gửi thêm `role=ADMIN` | `201`, tài khoản vẫn có role `USER` |
| `AC-01.1.3.1` | Exception | Email có 255 ký tự, đúng mẫu còn lại | Gửi đăng ký trực tiếp qua API | `400 VALIDATION_ERROR`, không tạo tài khoản |
| `AC-01.1.3.2` | Exception | Email có 254 ký tự, đúng mẫu và chưa dùng | Gửi đăng ký với mật khẩu 7 ký tự ASCII | `400 VALIDATION_ERROR`, không tạo tài khoản |
| `AC-01.1.3.3` | Exception | Mật khẩu có 73 byte UTF-8 | Gửi đăng ký | `400 VALIDATION_ERROR` |
| `AC-01.1.2.3` | Alternative | Email đúng mẫu dài 254 ký tự và mật khẩu 8 byte ASCII | Gửi đăng ký | `201` |
| `AC-01.1.2.4` | Alternative | Email mới và mật khẩu 72 byte ASCII | Gửi đăng ký | `201` |
| `AC-01.1.4.1` | Timeout | Biểu mẫu hợp lệ, request bị ngắt trước khi tới máy chủ | Gửi biểu mẫu | Hiện lỗi kết nối, giữ dữ liệu, nút gửi khả dụng |
| `AC-01.1.5.1` | Conflict | Chưa có email, hai yêu cầu chung email chuẩn hóa | Gửi đồng thời | Một `201`, một `409 CONFLICT`, DB có đúng một tài khoản |

## 11. Các sơ đồ phân tích của Use Case

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

**Hình 01.1 — Khung `act UC-01 — Đăng ký tài khoản`**

```mermaid
flowchart TD
    subgraph Guest["Khách vãng lai"]
        Start((●)) --> Input["Mở biểu mẫu và gửi thông tin"]
        Result["Nhận kết quả"] --> Finish(((●)))
    end
    subgraph System["Hệ thống Elade"]
        Check{"Origin và dữ liệu hợp lệ?"}
        Validate["Tra email và kiểm tra cấu hình JWT"]
        Save["Hash mật khẩu và tạo tài khoản"]
        Unique{"Tạo thành công?"}
        Session["Cấp cookie và chuyển đến danh sách tin"]
        Merge{ }
        Network["Báo lỗi kết nối, mở nút gửi"]
        Invalid["Trả lỗi 400 hoặc 403"]
        Config{"Email mới và cấu hình hợp lệ?"}
        Reject["Trả lỗi 409 hoặc 500"]
    end
    Input --> Check
    Input -.->|"[Fetch lỗi]"| Network --> Merge
    Check -->|"[Không hợp lệ]"| Invalid --> Merge
    Check -->|"[Hợp lệ]"| Validate --> Config
    Config -->|"[Không hợp lệ]"| Reject --> Merge
    Config -->|"[Hợp lệ]"| Save --> Unique
    Unique -->|"[Trùng unique]"| Reject
    Unique -->|"[Thành công]"| Session --> Merge
    Merge --> Result
```

Biểu mẫu nhận lại kết quả từ kiểm tra đầu vào, ghi tài khoản hoặc cấp phiên.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

**Hình 01.2 — Khung `class UC-01 — Đăng ký tài khoản`**

```mermaid
classDiagram
    class User {
        +id: String
        +email: String
        +fullName: String
        -passwordHash: String
        +status: String
    }
    class AuthForm {
        +submit(event: FormEvent) void
    }
    AuthForm ..> User : gửi thông tin đăng ký
```

Lớp biên thu thông tin đăng ký. Thực thể User lưu định danh, hash và trạng thái tài khoản.

### 11.3. Sơ đồ Tuần tự hệ thống (System Sequence Diagram)

**Hình 01.3 — Khung `sd UC-01 — Đăng ký tài khoản`**

```mermaid
sequenceDiagram
    actor Guest as Khách vãng lai
    participant System as ":Elade"
    Guest->>+System: Gửi POST /api/auth/register
    alt [Origin khác]
        System-->>Guest: 403 FORBIDDEN
    else [Dữ liệu sai]
        System-->>Guest: 400 VALIDATION_ERROR
    else [Email trùng hoặc vi phạm unique]
        System-->>Guest: 409 CONFLICT
    else [Lỗi cấu hình hoặc lưu trữ]
        System-->>Guest: 500 INTERNAL_ERROR
    else [Hợp lệ]
        System-->>Guest: 201, hồ sơ và cookie phiên
    end
    deactivate System
```

Hệ thống trả riêng lỗi trùng email để người dùng có thể chọn lại email.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

**Hình 01.4 — Khung `stm UC-01 — Đăng ký tài khoản`**

```mermaid
stateDiagram-v2
    state "Tài khoản" as Account {
        [*] --> NOT_REGISTERED
        NOT_REGISTERED --> ACTIVE : Đăng ký [email khả dụng] / Tạo tài khoản
    }
    state "Phiên trình duyệt" as Session {
        [*] --> NO_SESSION
        NO_SESSION --> AUTHENTICATED : Đăng ký thành công / Cấp cookie
    }
```

Một đăng ký thành công tạo tài khoản ACTIVE và mở phiên. Chuyển đổi sang LOCKED thuộc luồng quản trị, được tham chiếu ở UC-02.
