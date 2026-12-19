# Use Case — Đổi mật khẩu

## 1. Thông tin chung

- **Mã Use Case** `UC-04`
- **Mức quan trọng** Cao
- **Tác nhân chính** Thành viên hoặc quản trị viên
- **Tác nhân phụ** Không có
- **Sự kiện kích hoạt** Gửi biểu mẫu Đổi mật khẩu tại `/profile`.
- **Mốc đối chiếu** V2 trên nhánh `feat/tv5-v2-auth-takeover` (20/12/2026). [Hợp đồng API TV1](../../../02-thietke/04-hop-dong-api.md) · [Ca kiểm thử](../../../03-kiemthu/use-cases/UC-04-doi-mat-khau/test-cases.md)

## 2. Mô tả ngắn gọn

Chủ tài khoản đổi mật khẩu bằng cách xác nhận mật khẩu hiện tại. Sau khi lưu, trình duyệt hiện tại quay về trang đăng nhập.

## 3. Tiền điều kiện

- JWT còn hiệu lực và tài khoản đang `ACTIVE`.
- Người dùng biết mật khẩu hiện tại.

## 4. Luồng sự kiện cơ sở (Đổi mật khẩu)

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Người dùng | Nhập mật khẩu hiện tại, mật khẩu mới và xác nhận rồi gửi. |
| 2 | Hệ thống | Thực hiện S-1 để xác minh phiên, dữ liệu và mật khẩu. |
| 3 | Hệ thống | Thực hiện S-2 để cập nhật hash và tăng tokenVersion cùng một lần ghi. |
| 4 | Hệ thống | Trả `200` với `reloginRequired: true`, xóa cookie và chuyển tới `/login?passwordChanged=1`. |

## 5. Các luồng con

- **S-1 — Xác minh.** Kiểm tra origin, xác thực phiên, kiểm tra JSON, lấy hash theo ID và trạng thái `ACTIVE`, rồi so khớp bcrypt.
- **S-2 — Ghi có điều kiện.** Hash mật khẩu mới với cost 10. Chỉ cập nhật bản ghi đang `ACTIVE` với hash còn khớp giá trị vừa đọc.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Thực hiện bởi | Hành động | Vị trí quay lại |
|---|---|---|---|
| 2a | Hệ thống | JSON, biên mật khẩu, giá trị trùng hoặc xác nhận sai trả `400`. | Bước 1. |
| 2b | Hệ thống | Phiên vắng/hết hạn hoặc mật khẩu hiện tại sai trả `401`. | Bước 1. |
| 2c | Hệ thống | Origin khác, tài khoản bị khóa hoặc không còn ACTIVE khi lấy hash trả `403`. | Kết thúc. |
| 3a | Hệ thống | Không có dòng được cập nhật do trạng thái/hash vừa đổi trả `409`. | Tải lại hồ sơ. |
| 4a | Hệ thống | Khi fetch lỗi, biểu mẫu báo mất kết nối và cho gửi lại. | Bước 1. |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `currentPassword` | Mật khẩu hiện tại | Có | Chuỗi khác rỗng, tối đa 72 byte UTF-8 | `MatKhauCu123` |
| 2 | `newPassword` | Mật khẩu thay thế | Có | Ít nhất 8 điểm mã Unicode, tối đa 72 byte UTF-8 và khác mật khẩu hiện tại | `MatKhauMoi123` |
| 3 | `confirmPassword` | Xác nhận | Có | Khớp chính xác newPassword | `MatKhauMoi123` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `data.reloginRequired` | Yêu cầu đăng nhập lại | JSON | `true` |
| 2 | `Set-Cookie` | Xóa phiên hiện tại | Header HTTP | `Max-Age=0` |
| 3 | `error` | Lỗi yêu cầu | JSON | `CONFLICT` |

## 9. Hậu điều kiện

- DB lưu hash mới nếu cập nhật thành công. Đăng nhập mới dùng mật khẩu mới. Cookie trình duyệt đang thao tác hết hạn.
- JWT cũ ở thiết bị khác bị thu hồi do tokenVersion thay đổi. Yêu cầu lỗi trước bước cập nhật giữ nguyên hash.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| `US-04.1` | Thành viên hoặc quản trị viên | Là người dùng đã đăng nhập, tôi muốn đổi mật khẩu để cập nhật thông tin xác thực của tài khoản. | Cao | Đề xuất TV2 thêm `User.tokenVersion`. Tăng phiên bản cùng lần ghi hash, đưa phiên bản vào JWT và đối chiếu khi đọc user. Cần chốt cách xử lý JWT cũ khi chuyển đổi. `updatedAt` cũng đổi khi sửa hồ sơ nên dùng cột đó sẽ hủy phiên ngoài nghiệp vụ đổi mật khẩu. |

### 10.2. Acceptance Criteria

#### User Story ID `US-04.1`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| `AC-04.1.1.1` | Happy Path | Có phiên ACTIVE và mật khẩu hiện tại đúng | Gửi mật khẩu mới hợp lệ, xác nhận khớp | `200`, hash mới, xóa cookie và UI chuyển tới trang đăng nhập |
| `AC-04.1.2.1` | Alternative | Tài khoản dùng mật khẩu seed 6 ký tự | Đổi sang mật khẩu mới dài 8 ký tự ASCII | `200`, chấp nhận mật khẩu hiện tại ngắn |
| `AC-04.1.2.2` | Alternative | Có phiên ACTIVE | Đổi sang mật khẩu mới dài đúng 72 byte UTF-8 | `200` |
| `AC-04.1.3.1` | Exception | Mật khẩu mới có 7 điểm mã | Gửi đổi mật khẩu | `400`, giữ hash cũ |
| `AC-04.1.3.2` | Exception | Mật khẩu mới có 73 byte UTF-8 | Gửi đổi mật khẩu | `400`, giữ hash cũ |
| `AC-04.1.3.3` | Exception | Mật khẩu mới trùng mật khẩu hiện tại | Gửi đổi mật khẩu | `400`, giữ hash cũ |
| `AC-04.1.3.4` | Exception | Mật khẩu xác nhận không khớp | Gửi đổi mật khẩu | `400`, giữ hash cũ |
| `AC-04.1.3.5` | Exception | Có phiên nhưng mật khẩu hiện tại sai | Gửi yêu cầu hợp lệ về định dạng | `401 UNAUTHENTICATED`, giữ hash cũ |
| `AC-04.1.3.6` | Exception | Có phiên của tài khoản LOCKED | Gửi đổi mật khẩu | `403 FORBIDDEN`, giữ hash cũ |
| `AC-04.1.4.1` | Timeout | Request bị ngắt trước máy chủ | Gửi biểu mẫu đổi mật khẩu | Báo lỗi kết nối, cho thao tác lại, DB giữ hash cũ |
| `AC-04.1.5.1` | Conflict | Hai request đã xác minh cùng hash cũ | Cho hai request cập nhật đồng thời | Một `200`, một `409 CONFLICT`, hash lưu là của yêu cầu thành công |

## 11. Các sơ đồ phân tích của Use Case

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

**Hình 04.1 — Khung `act UC-04 — Đổi mật khẩu`**

```mermaid
flowchart TD
    subgraph User["Thành viên hoặc quản trị viên"]
        Start((●)) --> Input["Nhập ba trường mật khẩu và gửi"]
        Result["Nhận kết quả"] --> Finish(((●)))
    end
    subgraph System["Hệ thống Elade"]
        Validate{"Origin, phiên, dữ liệu và mật khẩu hợp lệ?"}
        Write["Hash mật khẩu mới và ghi theo hash cũ và ACTIVE"]
        Recheck{"Có bản ghi được cập nhật?"}
        Merge{ }
        Network["Báo lỗi kết nối và cho gửi lại"]
        Invalid["Trả 400, 401 hoặc 403"]
        Conflict["Trả 409 CONFLICT"]
        Clear["Trả 200, xóa cookie và chuyển tới đăng nhập"]
    end
    Input --> Validate
    Input -.->|"[Fetch lỗi]"| Network --> Merge
    Validate -->|"[Không hợp lệ]"| Invalid --> Merge
    Validate -->|"[Hợp lệ]"| Write --> Recheck
    Recheck -->|"[Không]"| Conflict --> Merge
    Recheck -->|"[Có]"| Clear --> Merge
    Merge --> Result
```

Điều kiện ghi ràng buộc cả trạng thái tài khoản và giá trị hash đã được đối chiếu.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

**Hình 04.2 — Khung `class UC-04 — Đổi mật khẩu`**

```mermaid
classDiagram
    class User {
        +id: String
        -passwordHash: String
        +status: String
    }
    class ChangePasswordForm {
        +submit(event: FormEvent) void
    }
    ChangePasswordForm ..> User : yêu cầu đổi mật khẩu
```

Biểu mẫu chuyển ba giá trị nhập tới hệ thống. User chỉ lưu hash của mật khẩu.

### 11.3. Sơ đồ Tuần tự hệ thống (System Sequence Diagram)

**Hình 04.3 — Khung `sd UC-04 — Đổi mật khẩu`**

```mermaid
sequenceDiagram
    actor User as Người dùng
    participant System as ":Elade"
    User->>+System: Gửi PATCH /api/auth/password
    alt [Origin khác hoặc tài khoản bị khóa]
        System-->>User: 403 FORBIDDEN
    else [Thiếu phiên hoặc mật khẩu hiện tại sai]
        System-->>User: 401 UNAUTHENTICATED
    else [JSON, mật khẩu mới hoặc xác nhận không hợp lệ]
        System-->>User: 400 VALIDATION_ERROR
    else [Hash hoặc trạng thái vừa đổi lúc ghi]
        System-->>User: 409 CONFLICT
    else [Đổi mật khẩu thành công]
        System-->>User: 200, reloginRequired và chỉ thị xóa cookie
    end
    deactivate System
```

Chỉ nhánh cập nhật thành công trả chỉ thị hết hạn cookie.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

**Hình 04.4 — Khung `stm UC-04 — Đổi mật khẩu`**

```mermaid
stateDiagram-v2
    [*] --> AUTHENTICATED
    AUTHENTICATED --> NO_SESSION : Đổi mật khẩu [cập nhật hash thành công] / Tăng tokenVersion, xóa cookie hiện tại
```

Trạng thái trong hình thuộc trình duyệt gửi yêu cầu đổi mật khẩu.

Sơ đồ mô tả phiên trên trình duyệt gửi yêu cầu. Việc đổi mật khẩu giữ nguyên trạng thái `ACTIVE` của tài khoản.

## 12. Đặc tả bổ sung V2 (20/12/2026, TV5 tiếp nhận TV1)

- S-2 cập nhật passwordHash và tăng tokenVersion trong cùng updateMany, chỉ khi id/ACTIVE/hash cũ còn khớp. Không tăng phiên bản nếu kiểm tra đầu vào hoặc mật khẩu hiện tại thất bại.
- Thành công xóa cookie hiện tại; mọi JWT cũ mang tv trước đó bị getCurrentUser trả 401 ở lần đọc tiếp theo. Đăng nhập lại bằng mật khẩu mới ký tv mới từ DB.
- Hai request đã xác minh cùng hash cũ: tối đa một cập nhật thành công, lần còn lại 409 khi điều kiện ghi không còn khớp; nếu phiên đã bị thu hồi trước bước requireUser thì có thể nhận 401.
- POST /api/auth/logout-all cũng thu hồi phiên nhưng không đổi hash; hợp đồng và luồng xem UC-02. Không có API liệt kê hoặc thu hồi riêng từng thiết bị.

~~~mermaid
sequenceDiagram
    autonumber
    actor User as Chủ tài khoản
    participant API as PasswordRoute
    participant DB as PrismaSQLite
    participant Guard as getCurrentUser
    User->>API: PATCH currentPassword, newPassword, confirmPassword
    API->>API: Same-Origin, phiên, validation, bcrypt
    API->>DB: updateMany ACTIVE và hash cũ, hash mới + increment tokenVersion
    DB-->>API: count
    alt [Một dòng đã ghi]
        API-->>User: 200, reloginRequired, xóa cookie
        User->>Guard: Gọi từ thiết bị còn JWT cũ
        Guard->>DB: Đọc tokenVersion hiện tại
        DB-->>Guard: Phiên bản mới
        Guard-->>User: 401 vì tv không khớp
    else [Điều kiện ghi không còn khớp]
        API-->>User: 409, không đổi thêm hash hoặc phiên bản
    end
~~~
