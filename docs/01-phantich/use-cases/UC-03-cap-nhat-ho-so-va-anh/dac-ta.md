# Use Case — Cập nhật hồ sơ và ảnh

## 1. Thông tin chung

- **Mã Use Case** `UC-03`
- **Mức quan trọng** Cao
- **Tác nhân chính** Thành viên hoặc quản trị viên
- **Tác nhân phụ** Không có
- **Sự kiện kích hoạt** Mở `/profile` và chọn chỉnh sửa hoặc thay ảnh.
- **Mốc đối chiếu** V2 trên nhánh `feat/tv5-v2-auth-takeover` (20/12/2026). [Hợp đồng API TV1](../../../02-thietke/04-hop-dong-api.md) · [Ca kiểm thử](../../../03-kiemthu/use-cases/UC-03-cap-nhat-ho-so-va-anh/test-cases.md)

## 2. Mô tả ngắn gọn

Người dùng xem và cập nhật hồ sơ của chính mình. Ảnh đại diện và ảnh bìa có thể được tải lên hoặc gỡ về hiển thị mặc định.

## 3. Tiền điều kiện

- Đã có JWT còn hiệu lực và tài khoản `ACTIVE`.
- Tiến trình Next.js có quyền ghi thư mục ảnh khi tải tệp.

## 4. Luồng sự kiện cơ sở (Cập nhật hồ sơ và ảnh)

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Người dùng | Mở `/profile`. |
| 2 | Hệ thống | Đọc phiên và hiển thị hồ sơ. |
| 3 | Người dùng | Gửi thay đổi thông tin hoặc gỡ ảnh. |
| 4 | Hệ thống | Thực hiện S-1 và trả `200`, cập nhật giao diện theo hồ sơ đã lưu. |
| 5 | Người dùng | Khi muốn tải ảnh, chọn loại ảnh và tệp rồi gửi. |
| 6 | Hệ thống | Thực hiện S-2, trả `201` và làm mới ảnh hiển thị. |

## 5. Các luồng con

- **S-1 — Cập nhật hồ sơ.** Kiểm tra origin và phiên, kiểm tra trường cho phép, cập nhật bản ghi theo ID từ phiên và điều kiện `ACTIVE`. Gỡ ảnh bằng cách gửi URL tương ứng với giá trị `null`.
- **S-2 — Tải ảnh.** Kiểm tra origin, phiên, multipart, loại ảnh, cỡ và chữ ký nhị phân. Ghi tệp mới với tên duy nhất rồi cập nhật đúng URL theo loại ảnh.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Thực hiện bởi | Hành động | Vị trí quay lại |
|---|---|---|---|
| 2a | Hệ thống | Thiếu phiên, JWT lỗi hoặc hết hạn trả `401` khi gọi API. Trang hồ sơ chuyển tới `/login` nếu vắng phiên, hoặc hiện thông báo và nút đăng xuất khi bị khóa. | Kết thúc. |
| 3a | Người dùng | Chỉ đọc hoặc chọn tải ảnh thay cho sửa thông tin. | Kết thúc hoặc bước 5. |
| 4a / 6a | Hệ thống | Đầu vào sai trả `400`. Origin khác hoặc tài khoản đã khóa lúc xác thực trả `403`. | Bước 3 hoặc 5. |
| 4b | Hệ thống | Tài khoản không còn khớp điều kiện lúc ghi hồ sơ, route ánh xạ P2025 thành `403`. | Kết thúc. |
| 6b | Hệ thống | Tài khoản không còn khớp lúc ghi URL ảnh, route upload trả `403` và dọn tệp mới chưa được lưu vào DB. | Kết thúc. |
| 4c / 6c | Hệ thống | Mất kết nối khiến fetch bị từ chối thì báo lỗi và cho thao tác lại. | Bước 3 hoặc 5. |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `fullName`, `city` | Họ tên, khu vực | Tùy thao tác | Sau trim, 2–100 và 2–60 đơn vị UTF-16 tương ứng | Nguyễn Văn An, Hà Nội |
| 2 | `phone` | Điện thoại | Không | 8–15 chữ số theo quy tắc UC-01, rỗng hoặc null để gỡ | `0912345678` |
| 3 | `avatarUrl`, `coverUrl` | URL ảnh hoặc gỡ ảnh | Tùy thao tác | Đường dẫn nội bộ hoặc HTTP(S) đến 2048 điểm mã Unicode, rỗng hoặc null để gỡ | `null` |
| 4 | `kind`, `file` | Loại ảnh và tệp multipart | Có khi upload | `avatar` hoặc `cover`, 1–5.242.880 byte, JPG/PNG/WebP và MIME khớp nếu có khai báo | `avatar`, `avatar.png` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `data` | Hồ sơ sau đọc hoặc sửa | JSON | `{"avatarUrl":null}` (trích) |
| 2 | `data.url`, `data.user` | URL vừa tải và hồ sơ đã lưu | JSON | `/uploads/profiles/avatar-{uuid}.png` |
| 3 | `error` | Lỗi yêu cầu | JSON | `VALIDATION_ERROR` |

## 9. Hậu điều kiện

- Chỉ hồ sơ ứng với ID trong phiên được sửa. Gỡ ảnh lưu `null`, giao diện dùng bìa gradient hoặc avatar chữ cái đầu tùy loại.
- Tệp cũ còn trên đĩa sau thay/gỡ ảnh. Tải ảnh ghi DB thất bại có thể để lại tệp mới chưa được tham chiếu.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| `US-03.1` | Thành viên hoặc quản trị viên | Là người dùng có phiên, tôi muốn cập nhật thông tin và ảnh để quản lý cách hồ sơ của mình hiển thị. | Cao | Cần chốt quy tắc dọn tệp được tạo bởi upload sau khi thay/gỡ và rollback khi ghi DB lỗi, có kiểm tra phạm vi đường dẫn và tham chiếu trước khi xóa. |

### 10.2. Acceptance Criteria

#### User Story ID `US-03.1`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| `AC-03.1.1.1` | Happy Path | Có phiên ACTIVE | PATCH me chỉ với fullName mới hợp lệ | `200`, lưu tên đã trim và giữ các trường còn lại |
| `AC-03.1.1.2` | Happy Path | Có phiên ACTIVE và tệp PNG hợp lệ | Tải tệp với kind cover | `201`, URL mới chỉ lưu vào coverUrl và ảnh được hiển thị |
| `AC-03.1.2.1` | Alternative | Đang có ảnh đại diện | Gỡ avatar trên hồ sơ | `200`, avatarUrl là null và UI hiện chữ cái đầu |
| `AC-03.1.2.2` | Alternative | Đang có ảnh bìa | Gỡ cover trên hồ sơ | `200`, coverUrl là null và UI hiện bìa gradient |
| `AC-03.1.2.3` | Alternative | PNG có chữ ký đúng và dài đúng 5.242.880 byte | Gửi multipart phù hợp | `201` theo kiểm tra kích thước và chữ ký hiện tại |
| `AC-03.1.3.1` | Exception | Không có cookie | Gọi GET me | `401 UNAUTHENTICATED` |
| `AC-03.1.3.2` | Exception | Có phiên, payload PATCH chứa role | Gọi PATCH me | `400`, role và hồ sơ không đổi |
| `AC-03.1.3.3` | Exception | Tệp dài 0 byte | Gửi upload | `400`, không lưu URL |
| `AC-03.1.3.4` | Exception | PNG dài 5.242.881 byte | Gửi upload | `400`, không lưu URL |
| `AC-03.1.3.5` | Exception | Tệp khai MIME PNG nhưng có chữ ký JPG | Gửi upload | `400`, không lưu URL |
| `AC-03.1.3.6` | Exception | Tệp khai PNG nhưng không có chữ ký hỗ trợ | Gửi upload | `400`, không lưu URL |
| `AC-03.1.4.1` | Timeout | Request sửa hồ sơ bị ngắt trước máy chủ | Bấm Lưu | Báo lỗi kết nối, mở lại nút Lưu |
| `AC-03.1.5.1` | Conflict | Tài khoản bị khóa giữa xác thực phiên và ghi PATCH | Gửi PATCH me với điều kiện cạnh tranh tái lập | `403 FORBIDDEN`, thuộc tính hồ sơ không đổi |
| `AC-03.1.5.2` | Conflict | Tài khoản bị khóa sau khi xác thực upload nhưng trước update | Gửi POST media với điều kiện cạnh tranh tái lập | `404 NOT_FOUND`, URL cũ giữ nguyên và tệp mới có thể còn trên đĩa |

## 11. Các sơ đồ phân tích của Use Case

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

**Hình 03.1 — Khung `act UC-03 — Cập nhật hồ sơ và ảnh`**

```mermaid
flowchart TD
    subgraph User["Thành viên hoặc quản trị viên"]
        Start((●)) --> Open["Mở hồ sơ"]
        Action{"Chọn thao tác?"}
        Result["Nhận kết quả"] --> Finish(((●)))
        Edit["Gửi thay đổi hồ sơ"]
        Upload["Chọn loại ảnh, chọn tệp và gửi"]
    end
    subgraph System["Hệ thống Elade"]
        Read{"Phiên hợp lệ và tài khoản ACTIVE?"}
        Validate{"Origin, phiên và đầu vào hợp lệ?"}
        Mode{"Loại yêu cầu?"}
        Save{"Cập nhật bản ghi theo ID và ACTIVE?"}
        Merge{ }
        Blocked["Chuyển tới đăng nhập hoặc hiện thông báo khóa"]
        Page["Hiển thị hồ sơ"]
        Network["Báo lỗi và mở lại thao tác"]
        Invalid["Trả 400, 401 hoặc 403"]
        Write["Ghi tệp ảnh với tên duy nhất"]
        Refresh["Trả 200 hoặc 201 và làm mới hồ sơ"]
        Conflict["Trả 403 và dọn file mới nếu upload thất bại"]
    end
    Open --> Read
    Read -->|"[Không hợp lệ]"| Blocked --> Merge
    Read -->|"[Hợp lệ]"| Page --> Action
    Action -->|"[Chỉ xem]"| Merge
    Action -->|"[Sửa hoặc gỡ ảnh]"| Edit --> Validate
    Action -->|"[Tải ảnh]"| Upload --> Validate
    Edit -.->|"[Fetch lỗi]"| Network --> Merge
    Upload -.->|"[Fetch lỗi]"| Network
    Validate -->|"[Không hợp lệ]"| Invalid --> Merge
    Validate -->|"[Hợp lệ]"| Mode
    Mode -->|"[Upload]"| Write --> Save
    Mode -->|"[PATCH]"| Save
    Save -->|"[Thành công]"| Refresh --> Merge
    Save -->|"[Bản ghi không còn khớp]"| Conflict --> Merge
    Merge --> Result
```

Cập nhật JSON và tải tệp hội tụ ở bước ghi URL hoặc thuộc tính theo ID của phiên.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

**Hình 03.2 — Khung `class UC-03 — Cập nhật hồ sơ và ảnh`**

```mermaid
classDiagram
    class User {
        +id: String
        +fullName: String
        +phone: String
        +city: String
        +avatarUrl: String
        +coverUrl: String
        +status: String
    }
    class ProfileForm {
        +submit(event: FormEvent) void
    }
    class ProfileHeaderMedia
    ProfileForm ..> User : chỉnh sửa hồ sơ
    ProfileHeaderMedia ..> User : cập nhật ảnh đại diện và ảnh bìa
```

ProfileForm chỉnh sửa thông tin. ProfileHeaderMedia xử lý thao tác tải hoặc gỡ ảnh.

### 11.3. Sơ đồ Tuần tự hệ thống (System Sequence Diagram)

**Hình 03.3 — Khung `sd UC-03 — Cập nhật hồ sơ và ảnh`**

```mermaid
sequenceDiagram
    actor User as Người dùng
    participant System as ":Elade"
    User->>+System: Mở /profile hoặc GET /api/auth/me
    alt [Phiên vắng hoặc hết hạn]
        System-->>User: Chuyển đến đăng nhập hoặc API trả 401
    else [Tài khoản LOCKED]
        System-->>User: Hiện thông báo khóa hoặc API trả 403
    else [Phiên hợp lệ và tài khoản ACTIVE]
        System-->>User: Hiện hồ sơ hoặc API trả 200
    end
    deactivate System
    opt [Có hồ sơ và muốn cập nhật]
        User->>+System: PATCH /api/auth/me hoặc POST /api/auth/me/media
        alt [Vắng phiên, origin khác hoặc tài khoản LOCKED]
            System-->>User: 401 hoặc 403
        else [Dữ liệu sai]
            System-->>User: 400 VALIDATION_ERROR
        else [Tài khoản vừa mất điều kiện ghi]
            System-->>User: 403 và dọn file mới nếu upload thất bại
        else [Đã lưu thay đổi]
            System-->>User: 200 hồ sơ hoặc 201 URL ảnh và hồ sơ
        end
        deactivate System
    end
```

Phản hồi phân biệt lỗi tại bước xác thực phiên với thay đổi trạng thái đúng lúc ghi.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

Use case đọc và cập nhật thuộc tính hồ sơ. Hai thao tác giữ nguyên trạng thái vòng đời của tài khoản.

## 12. Đặc tả bổ sung V2 (20/12/2026, TV5 tiếp nhận TV1)

- ProfileForm chỉ gửi các trường thay đổi; key theo user.updatedAt giúp form nhận lại avatar mới sau router.refresh. City tự nhập được bổ sung vào Select thay vì tự đổi thành Hà Nội.
- fullName/city từ chối Cc/Cf; phone có thể null. DTO không chứa passwordHash hoặc tokenVersion.
- Upload kiểm tra quyền trước khi đọc file. TransformStream chặn multipart envelope vượt 5 MiB + 64 KiB trước formData; mỗi tệp vẫn tối đa đúng 5 MiB.
- Chỉ nhận avatar/cover và MIME/chữ ký JPEG, PNG, WebP khớp nhau. Tên file do server sinh, không dùng tên do client gửi. Kiểm tra chữ ký không phải bộ giải mã/chuẩn hóa toàn bộ nội dung ảnh.
- Ghi file mới rồi cập nhật User ACTIVE. Lỗi ghi/DB dọn file mới; P2025 trả 403 FORBIDDEN. Sau commit, ảnh cũ do server quản lý được xóa khi không còn user nào tham chiếu avatarUrl/coverUrl đó; không xóa URL bên ngoài hoặc file tùy ý.
- Mục Bảo mật hiển thị trạng thái tài khoản, đổi mật khẩu, xác nhận đăng xuất mọi thiết bị và gợi ý bổ sung hồ sơ. /profile có metadata riêng, loading và error boundary với thông báo chung, nút thử lại.
- Kiểm tra lại giao diện Light/Dark và tình huống upload rồi lưu tên/SĐT cần được ghi nhận riêng; test API không thay thế bằng chứng trình duyệt.
