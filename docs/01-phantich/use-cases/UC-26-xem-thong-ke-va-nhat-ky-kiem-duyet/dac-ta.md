# Use Case: Xem thống kê tổng quan và nhật ký kiểm duyệt

## 1. Thông tin chung
- **Mã Use Case:** UC-26
- **Mức quan trọng:** Cao
- **Tác nhân:** Quản trị viên (ADMIN)
- **Sự kiện kích hoạt:** Quản trị viên truy cập trang tổng quan /admin hoặc chuyển sang tab Nhật ký kiểm duyệt.

## 2. Mô tả ngắn gọn
Cung cấp các chỉ số tổng hợp theo thời gian thực của sàn Elade (số người dùng, tin theo trạng thái, báo cáo chờ, giao dịch đang mở) và lịch sử truy vết bất biến từ bảng admin_audit_logs.

## 3. Tiền điều kiện
- Đã đăng nhập với vai trò ADMIN và trạng thái tài khoản ACTIVE.

## 4. Luồng sự kiện cơ sở (Luồng chính)

| STT | Thực hiện bởi | Hành động |
| --- | --- | --- |
| 1 | Quản trị viên (ADMIN) | Quản trị viên mở trang /admin hoặc tab Nhật ký kiểm duyệt. |
| 2 | Elade | Giao diện gọi GET /api/admin/stats và GET /api/admin/audit-logs. |
| 3 | Quản trị viên (ADMIN) | Thực hiện luồng con S-1: Xác thực requireAdmin() và chuẩn hóa tham số lọc, phân trang. |
| 4 | Elade | Thực hiện luồng con S-2: Truy vấn tổng hợp và danh sách bản ghi nhật ký sắp xếp mới nhất trước. |
| 5 | Elade | Trả HTTP 200 với dữ liệu thống kê và danh sách nhật ký. |
| 6 | Elade | Hiển thị thẻ chỉ số và bảng nhật ký kiểm duyệt trên giao diện. |

## 5. Các luồng con
- **S-1: Kiểm tra quyền và dữ liệu đầu vào**
  1. Từ chối Guest (401) và Thành viên thường (403).
  2. Chuẩn hóa giới hạn phân trang và bộ lọc hành động.
- **S-2: Thực thi nghiệp vụ và lưu vết CSDL**
  1. Tổng hợp số liệu bằng truy vấn Prisma không làm lộ passwordHash.
  2. Trả danh sách AdminAuditLog kèm thông tin Quản trị viên thực hiện.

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
| 1 | `action` | Lọc theo loại hành động kiểm duyệt | Không | Mã AUDIT_ACTION hợp lệ | `UPDATE_USER_STATUS` |
| 2 | `page` | Số trang nhật ký | Không | Số nguyên >= 1 | `1` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
| --- | --- | --- | --- | --- |
| 1 | `stats` | Bộ chỉ số tổng quan toàn sàn | Đối tượng JSON số nguyên | `{ pendingListings: 2 }` |
| 2 | `items` | Danh sách nhật ký kiểm duyệt | Mảng bản ghi AdminAuditLog | `[{ id: "log1" }]` |

## 9. Hậu điều kiện
- Chỉ đọc dữ liệu, không làm thay đổi trạng thái bản ghi nào trong CSDL.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
| --- | --- | --- | --- | --- |
| **US-26.1** | Quản trị viên (ADMIN) | Là Quản trị viên, tôi muốn theo dõi thống kê và nhật ký kiểm duyệt, để giám sát vận hành và truy vết trách nhiệm. | **Cao** - Bảo đảm an toàn vận hành và truy vết kiểm duyệt | Tuân thủ mô hình 2 vai trò Thành viên và Quản trị viên |

### 10.2. Acceptance Criteria

#### User Story ID: `US-26.1`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-26.1.1** | Happy Path | Đủ tiền điều kiện và quyền hợp lệ | Gửi yêu cầu hợp lệ tới `/api/admin/audit-logs` | Trả HTTP 200 hoặc 201, cập nhật CSDL và thông báo đúng |
| **AC-26.1.2** | Alternative | Quản trị viên hoặc thành viên đóng hộp thoại xác nhận | Chọn Hủy thao tác trên giao diện | Không gọi API ghi, giữ nguyên trạng thái cũ |
| **AC-26.1.3** | Exception | Thiếu quyền, sai vai trò hoặc dữ liệu không hợp lệ | Gửi yêu cầu vi phạm | Trả HTTP 400, 401 hoặc 403 kèm mã lỗi chuẩn |
| **AC-26.1.4** | Timeout | Kết nối bị gián đoạn khi đang xử lý | Bấm nút gửi thao tác | Mở lại nút bấm, giữ nguyên dữ liệu biểu mẫu |
| **AC-26.1.5** | Conflict | Hai yêu cầu đồng thời hoặc trạng thái bản ghi vừa đổi | Gửi yêu cầu cập nhật trùng | Đảm bảo toàn vẹn bằng DB transaction, trả HTTP 409 CONFLICT cho yêu cầu sau |

## 11. Các sơ đồ phân tích của Use Case

### Hình 11.1 — Biểu đồ Hoạt động (UC-26)

```mermaid
flowchart TD
    subgraph Actor["Quản trị viên (ADMIN)"]
        Start(("Bắt đầu")) --> A1["Khởi phát thao tác UC-26"]
        A2["Nhận kết quả hiển thị"] --> End(("Kết thúc"))
    end
    subgraph App["Ứng dụng Elade"]
        A1 --> S1{"Kiểm tra quyền và dữ liệu hợp lệ"}
        S1 -- "[Không hợp lệ]" --> E1["Trả lỗi 400 / 401 / 403"]
        S1 -- "[Hợp lệ]" --> S2["Gọi listAdminAuditLogs trong transaction"]
        S2 --> S3{"Không xung đột trạng thái"}
        S3 -- "[Xung đột]" --> E2["Rollback và trả 409 CONFLICT"]
        S3 -- "[Thành công]" --> S4["Cập nhật CSDL, Notification và AuditLog"]
        E1 --> A2
        E2 --> A2
        S4 --> A2
    end
```

Biểu đồ mô tả luồng xử lý chính và các nhánh kiểm tra quyền, dữ liệu và xung đột đồng thời của UC-26.

### Hình 11.2 — Biểu đồ Lớp phân tích (UC-26)

```mermaid
classDiagram
    class AdminReportRouteHandler {
        +handleRequest(request) NextResponse
    }
    class AdminReportService {
        +listAdminAuditLogs(actorId, input) ResultDTO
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

### Hình 11.3 — Biểu đồ Tuần tự (UC-26)

```mermaid
sequenceDiagram
    autonumber
    actor Actor as "Quản trị viên (ADMIN)"
    participant UI as "UI: Giao diện Elade"
    participant API as "API: /api/admin/audit-logs"
    participant SVC as "Service: listAdminAuditLogs"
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

### Hình 11.4 — Biểu đồ Máy trạng thái liên quan (UC-26)

Use Case chỉ thực hiện truy vấn dữ liệu, không làm thay đổi trạng thái thực thể.

Trạng thái và sự kiện chuyển đổi khớp trực tiếp với quy tắc trong mã nguồn phân hệ báo cáo và quản trị.
