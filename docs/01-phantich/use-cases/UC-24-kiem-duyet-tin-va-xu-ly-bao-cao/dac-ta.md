# Use Case: Kiểm duyệt tin đăng và xử lý báo cáo vi phạm

## 1. Thông tin chung
- **Mã Use Case:** UC-24
- **Mức quan trọng:** Cao
- **Tác nhân:** Quản trị viên (ADMIN)
- **Sự kiện kích hoạt:** Quản trị viên mở bảng điều khiển /admin tại mục Kiểm duyệt tin hoặc Báo cáo vi phạm.

## 2. Mô tả ngắn gọn
Hỗ trợ Quản trị viên duyệt hoặc từ chối/gỡ tin đăng bị gắn cờ rủi ro Lớp 1 hoặc hậu kiểm Lớp 2, đồng thời kết luận các báo cáo vi phạm kèm ghi nhận nhật ký kiểm duyệt nguyên tử.

## 3. Tiền điều kiện
- Đã đăng nhập với vai trò ADMIN và trạng thái tài khoản ACTIVE.
- Tồn tại tin đăng PENDING/ACTIVE hoặc báo cáo PENDING cần xử lý.

## 4. Luồng sự kiện cơ sở (Luồng chính)

| STT | Thực hiện bởi | Hành động |
| --- | --- | --- |
| 1 | Quản trị viên (ADMIN) | Quản trị viên mở danh sách tin chờ duyệt hoặc báo cáo đang chờ tại /admin. |
| 2 | Elade | Giao diện tải dữ liệu kèm lý do gắn cờ rủi ro và thông tin người đăng. |
| 3 | Quản trị viên (ADMIN) | Quản trị viên chọn Duyệt, Từ chối/Gỡ tin hoặc kết luận báo cáo kèm lý do. |
| 4 | Elade | Thực hiện luồng con S-1: Xác thực requireAdmin(), Same-Origin và kiểm tra chuyển trạng thái hợp lệ. |
| 5 | Elade | Thực hiện luồng con S-2: Cập nhật Listing/Report, ghi AdminAuditLog và gửi Notification trong cùng DB transaction. |
| 6 | Elade | Trả HTTP 200 và cập nhật lại danh sách trên màn hình /admin. |

## 5. Các luồng con
- **S-1: Kiểm tra quyền và dữ liệu đầu vào**
  1. Xác nhận người gọi có role = ADMIN và status = ACTIVE.
  2. Kiểm tra chuyển trạng thái Listing qua ListingStateMachine.
- **S-2: Thực thi nghiệp vụ và lưu vết CSDL**
  1. Cập nhật trạng thái tin hoặc báo cáo trong prisma.$transaction.
  2. Ghi bản ghi AdminAuditLog và gửi thông báo kết quả tới chủ tin.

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
| 1 | `id` | Mã tin đăng hoặc mã báo cáo | Có | Chuỗi CUID tồn tại | `clxitem01` |
| 2 | `action` | Hành động xử lý | Có | approve | reject | resolve | dismiss | `reject` |
| 3 | `reason` | Lý do từ chối hoặc kết luận | Không | Chuỗi mô tả ngắn | `Thiếu ảnh thật của thiết bị` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
| --- | --- | --- | --- | --- |
| 1 | `id` | Mã bản ghi đã cập nhật | Chuỗi CUID | `clxitem01` |
| 2 | `status` | Trạng thái mới sau kiểm duyệt | ACTIVE | REJECTED | RESOLVED | DISMISSED | `REJECTED` |

## 9. Hậu điều kiện
- Trạng thái tin đăng hoặc báo cáo được cập nhật đúng quy tắc.
- Phát sinh 1 bản ghi AdminAuditLog và thông báo tới tài khoản liên quan.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
| --- | --- | --- | --- | --- |
| **US-24.1** | Quản trị viên (ADMIN) | Là Quản trị viên, tôi muốn duyệt hoặc gỡ tin vi phạm và kết luận báo cáo, để giữ nội dung sàn Elade minh bạch. | **Cao** - Bảo đảm an toàn vận hành và truy vết kiểm duyệt | Tuân thủ mô hình 2 vai trò Thành viên và Quản trị viên |

### 10.2. Acceptance Criteria

#### User Story ID: `US-24.1`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-24.1.1** | Happy Path | Đủ tiền điều kiện và quyền hợp lệ | Gửi yêu cầu hợp lệ tới `/api/admin/listings/[id]/reject` | Trả HTTP 200 hoặc 201, cập nhật CSDL và thông báo đúng |
| **AC-24.1.2** | Alternative | Quản trị viên hoặc thành viên đóng hộp thoại xác nhận | Chọn Hủy thao tác trên giao diện | Không gọi API ghi, giữ nguyên trạng thái cũ |
| **AC-24.1.3** | Exception | Thiếu quyền, sai vai trò hoặc dữ liệu không hợp lệ | Gửi yêu cầu vi phạm | Trả HTTP 400, 401 hoặc 403 kèm mã lỗi chuẩn |
| **AC-24.1.4** | Timeout | Kết nối bị gián đoạn khi đang xử lý | Bấm nút gửi thao tác | Mở lại nút bấm, giữ nguyên dữ liệu biểu mẫu |
| **AC-24.1.5** | Conflict | Hai yêu cầu đồng thời hoặc trạng thái bản ghi vừa đổi | Gửi yêu cầu cập nhật trùng | Đảm bảo toàn vẹn bằng DB transaction, trả HTTP 409 CONFLICT cho yêu cầu sau |

## 11. Các sơ đồ phân tích của Use Case

### Hình 11.1 — Biểu đồ Hoạt động (UC-24)

```mermaid
flowchart TD
    subgraph Actor["Quản trị viên (ADMIN)"]
        Start(("Bắt đầu")) --> A1["Khởi phát thao tác UC-24"]
        A2["Nhận kết quả hiển thị"] --> End(("Kết thúc"))
    end
    subgraph App["Ứng dụng Elade"]
        A1 --> S1{"Kiểm tra quyền và dữ liệu hợp lệ"}
        S1 -- "[Không hợp lệ]" --> E1["Trả lỗi 400 / 401 / 403"]
        S1 -- "[Hợp lệ]" --> S2["Gọi moderateListingByAdmin trong transaction"]
        S2 --> S3{"Không xung đột trạng thái"}
        S3 -- "[Xung đột]" --> E2["Rollback và trả 409 CONFLICT"]
        S3 -- "[Thành công]" --> S4["Cập nhật CSDL, Notification và AuditLog"]
        E1 --> A2
        E2 --> A2
        S4 --> A2
    end
```

Biểu đồ mô tả luồng xử lý chính và các nhánh kiểm tra quyền, dữ liệu và xung đột đồng thời của UC-24.

### Hình 11.2 — Biểu đồ Lớp phân tích (UC-24)

```mermaid
classDiagram
    class AdminReportRouteHandler {
        +handleRequest(request) NextResponse
    }
    class AdminReportService {
        +moderateListingByAdmin(actorId, input) ResultDTO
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

### Hình 11.3 — Biểu đồ Tuần tự (UC-24)

```mermaid
sequenceDiagram
    autonumber
    actor Actor as "Quản trị viên (ADMIN)"
    participant UI as "UI: Giao diện Elade"
    participant API as "API: /api/admin/listings/[id]/reject"
    participant SVC as "Service: moderateListingByAdmin"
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

### Hình 11.4 — Biểu đồ Máy trạng thái liên quan (UC-24)

```mermaid
stateDiagram-v2
    [*] --> PENDING : Chờ kiểm duyệt
    PENDING --> ACTIVE : Quản trị viên duyệt
    PENDING --> REJECTED : Quản trị viên từ chối
    ACTIVE --> REJECTED : Quản trị viên gỡ tin vi phạm
    HIDDEN --> REJECTED : Quản trị viên gỡ tin vi phạm
```

Trạng thái và sự kiện chuyển đổi khớp trực tiếp với quy tắc trong mã nguồn phân hệ báo cáo và quản trị.
