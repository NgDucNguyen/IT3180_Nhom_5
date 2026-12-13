# Use Case: Quản lý tài khoản và hủy giao dịch treo

## 1. Thông tin chung
- **Mã Use Case:** UC-25
- **Mức quan trọng:** Cao
- **Tác nhân:** Quản trị viên (ADMIN)
- **Sự kiện kích hoạt:** Quản trị viên mở mục Thành viên & Quản trị hoặc Giao dịch đang xử lý tại /admin.

## 2. Mô tả ngắn gọn
Cho phép Quản trị viên khóa hoặc mở khóa tài khoản thành viên (khi khóa tự động ẩn tin ACTIVE sang HIDDEN, đóng các PurchaseRequest và ExchangeOffer đang PENDING sang REJECTED kèm thông báo cho đối tác) và hủy cưỡng chế giao dịch treo.

## 3. Tiền điều kiện
- Đã đăng nhập với vai trò ADMIN và trạng thái ACTIVE.
- Tài khoản mục tiêu không phải chính Quản trị viên đang thao tác.

## 4. Luồng sự kiện cơ sở (Luồng chính)

| STT | Thực hiện bởi | Hành động |
| --- | --- | --- |
| 1 | Quản trị viên (ADMIN) | Quản trị viên mở danh sách thành viên hoặc danh sách giao dịch IN_PROGRESS. |
| 2 | Elade | Giao diện hiển thị trạng thái tài khoản, số giao dịch đang mở và nút thao tác. |
| 3 | Quản trị viên (ADMIN) | Quản trị viên chọn Khóa/Mở khóa tài khoản hoặc Hủy giao dịch treo. |
| 4 | Elade | Thực hiện luồng con S-1: Kiểm tra requireAdmin(), Same-Origin và ràng buộc không tự khóa chính mình. |
| 5 | Elade | Thực hiện luồng con S-2: Thực thi cập nhật liên hoàn trong prisma.$transaction kèm AdminAuditLog và Notification. |
| 6 | Elade | Trả HTTP 200 và làm mới bảng quản trị. |

## 5. Các luồng con
- **S-1: Kiểm tra quyền và dữ liệu đầu vào**
  1. Kiểm tra vai trò ADMIN và tính hợp lệ của trạng thái đích (ACTIVE hoặc LOCKED).
  2. Từ chối nếu giao dịch không còn ở trạng thái IN_PROGRESS (409 CONFLICT).
- **S-2: Thực thi nghiệp vụ và lưu vết CSDL**
  1. Khi chuyển sang LOCKED: ẩn toàn bộ tin ACTIVE sang HIDDEN, chuyển PurchaseRequest và ExchangeOffer đang PENDING liên quan sang REJECTED và gửi thông báo cho đối tác.
  2. Ghi AdminAuditLog và gửi Notification ACCOUNT_STATUS_CHANGED cho tài khoản mục tiêu.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
| --- | --- | --- | --- | --- |
| 1 | Ở bước 3 | Dữ liệu thiếu hoặc sai định dạng | Trả HTTP 400 VALIDATION_ERROR, giữ nguyên dữ liệu biểu mẫu | Quay lại bước 3 |
| 2 | Ở bước 4 (S-1) | Chưa đăng nhập, sai vai trò hoặc tài khoản LOCKED | Trả HTTP 401 UNAUTHENTICATED hoặc 403 FORBIDDEN | Kết thúc UC |
| 3 | Ở bước 5 (S-2) | Xung đột trạng thái hoặc thao tác trùng đồng thời | Rollback transaction, trả HTTP 409 CONFLICT | Quay lại bước 3 |
| 4 | Ở bước 5 | Quá thời gian chờ hoặc lỗi kết nối | Mở khóa nút bấm, giữ nguyên nội dung nhập và báo lỗi | Kết thúc UC |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| 1 | `id` | Mã tài khoản hoặc mã giao dịch | Có | Chuỗi CUID tồn tại | `clxuser01` |
| 2 | `status` | Trạng thái tài khoản đích | Có | ACTIVE | LOCKED | `LOCKED` |
| 3 | `reason` | Lý do hủy giao dịch treo | Không | Chuỗi mô tả | `Quá hạn không phản hồi` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
| --- | --- | --- | --- | --- |
| 1 | `id` | Mã tài khoản hoặc giao dịch | Chuỗi CUID | `clxuser01` |
| 2 | `status` | Trạng thái mới | LOCKED | ACTIVE | CANCELLED | `LOCKED` |

## 9. Hậu điều kiện
- Khi khóa tài khoản, tin ACTIVE chuyển HIDDEN và các yêu cầu/đề nghị PENDING liên quan chuyển REJECTED.
- Lưu đầy đủ AdminAuditLog và gửi thông báo tới các bên liên quan.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
| --- | --- | --- | --- | --- |
| **US-25.1** | Quản trị viên (ADMIN) | Là Quản trị viên, tôi muốn khóa tài khoản vi phạm liên hoàn và hủy giao dịch treo, để ngăn chặn giao dịch rủi ro ngay lập tức. | **Cao** - Bảo đảm an toàn vận hành và truy vết kiểm duyệt | Tuân thủ mô hình 2 vai trò Thành viên và Quản trị viên |

### 10.2. Acceptance Criteria

#### User Story ID: `US-25.1`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-25.1.1** | Happy Path | Đủ tiền điều kiện và quyền hợp lệ | Gửi yêu cầu hợp lệ tới `/api/admin/users/[id]/status` | Trả HTTP 200 hoặc 201, cập nhật CSDL và thông báo đúng |
| **AC-25.1.2** | Alternative | Quản trị viên hoặc thành viên đóng hộp thoại xác nhận | Chọn Hủy thao tác trên giao diện | Không gọi API ghi, giữ nguyên trạng thái cũ |
| **AC-25.1.3** | Exception | Thiếu quyền, sai vai trò hoặc dữ liệu không hợp lệ | Gửi yêu cầu vi phạm | Trả HTTP 400, 401 hoặc 403 kèm mã lỗi chuẩn |
| **AC-25.1.4** | Timeout | Kết nối bị gián đoạn khi đang xử lý | Bấm nút gửi thao tác | Mở lại nút bấm, giữ nguyên dữ liệu biểu mẫu |
| **AC-25.1.5** | Conflict | Hai yêu cầu đồng thời hoặc trạng thái bản ghi vừa đổi | Gửi yêu cầu cập nhật trùng | Đảm bảo toàn vẹn bằng DB transaction, trả HTTP 409 CONFLICT cho yêu cầu sau |

## 11. Các sơ đồ phân tích của Use Case

### Hình 11.1 — Biểu đồ Hoạt động (UC-25)

```mermaid
flowchart TD
    subgraph Actor["Quản trị viên (ADMIN)"]
        Start(("Bắt đầu")) --> A1["Khởi phát thao tác UC-25"]
        A2["Nhận kết quả hiển thị"] --> End(("Kết thúc"))
    end
    subgraph App["Ứng dụng Elade"]
        A1 --> S1{"Kiểm tra quyền và dữ liệu hợp lệ"}
        S1 -- "[Không hợp lệ]" --> E1["Trả lỗi 400 / 401 / 403"]
        S1 -- "[Hợp lệ]" --> S2["Gọi updateUserStatusByAdmin trong transaction"]
        S2 --> S3{"Không xung đột trạng thái"}
        S3 -- "[Xung đột]" --> E2["Rollback và trả 409 CONFLICT"]
        S3 -- "[Thành công]" --> S4["Cập nhật CSDL, Notification và AuditLog"]
        E1 --> A2
        E2 --> A2
        S4 --> A2
    end
```

Biểu đồ mô tả luồng xử lý chính và các nhánh kiểm tra quyền, dữ liệu và xung đột đồng thời của UC-25.

### Hình 11.2 — Biểu đồ Lớp phân tích (UC-25)

```mermaid
classDiagram
    class AdminReportRouteHandler {
        +handleRequest(request) NextResponse
    }
    class AdminReportService {
        +updateUserStatusByAdmin(actorId, input) ResultDTO
    }
    class Report {
        +String id
        +String status
        +String reason
    }
    class AdminAuditLog {
        +String id
        +String action
        +String targetId
    }
    AdminReportRouteHandler --> AdminReportService : "gọi dịch vụ"
    AdminReportService --> Report : "đọc và ghi"
    AdminReportService --> AdminAuditLog : "ghi nhật ký"
```

Biểu đồ thể hiện ranh giới trách nhiệm giữa tầng Route Handler, Service nghiệp vụ và các thực thể lưu trữ.

### Hình 11.3 — Biểu đồ Tuần tự (UC-25)

```mermaid
sequenceDiagram
    autonumber
    actor Actor as "Quản trị viên (ADMIN)"
    participant UI as "UI: Giao diện Elade"
    participant API as "API: /api/admin/users/[id]/status"
    participant SVC as "Service: updateUserStatusByAdmin"
    participant DB as "Prisma / SQLite"

    Actor->>+UI: Thực hiện thao tác
    UI->>+API: Gửi yêu cầu HTTP kèm Cookie JWT
    API->>+SVC: Xác thực phiên và gọi dịch vụ
    SVC->>+DB: Thực thi truy vấn trong transaction
    alt [Hợp lệ và không xung đột]
        DB-->>SVC: Commit thành công
        SVC-->>API: Trả DTO kết quả
        API-->>UI: 200 / 201 OK
        UI-->>Actor: Cập nhật giao diện và thông báo
    else [Vi phạm quy tắc hoặc xung đột]
        DB-->>-SVC: Rollback
        SVC-->>-API: Ném lỗi miền 400 / 403 / 409
        API-->>-UI: Trả JSON error
        UI-->>-Actor: Hiển thị thông báo lỗi
    end
```

Biểu đồ tuần tự minh họa luồng gọi đồng bộ từ giao diện đến SQLite và nhánh hoàn tác khi phát sinh lỗi.

### Hình 11.4 — Biểu đồ Máy trạng thái liên quan (UC-25)

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Đăng ký thành công
    ACTIVE --> LOCKED : Quản trị viên khóa tài khoản
    LOCKED --> ACTIVE : Quản trị viên mở khóa
```

Trạng thái và sự kiện chuyển đổi khớp trực tiếp với quy tắc trong mã nguồn phân hệ báo cáo và quản trị.

## Bổ sung luồng phân xử giao dịch tranh chấp (`DISPUTED`)

* Hàng đợi quản trị hiển thị cả giao dịch `DISPUTED` và `IN_PROGRESS`, ưu tiên xếp `DISPUTED` lên đầu kèm người gửi (`disputedBy`), thời điểm (`disputedAt`) và lý do (`disputeReason`).
* Quản trị viên nhập lý do phân xử bắt buộc (1–500 ký tự) và chọn một trong hai quyết định:
  * **Chốt hoàn tất** (`PATCH /api/admin/transactions/[id]/complete`) chuyển sang `COMPLETED` (`ADMIN_COMPLETED`) và ghi `AdminAuditLog(COMPLETE_TRANSACTION)`.
  * **Hủy giao dịch** (`PATCH /api/admin/transactions/[id]/cancel`) chuyển sang `CANCELLED` (`ADMIN_CANCELLED`), mở lại tin đăng và ghi `AdminAuditLog(CANCEL_TRANSACTION)`.
