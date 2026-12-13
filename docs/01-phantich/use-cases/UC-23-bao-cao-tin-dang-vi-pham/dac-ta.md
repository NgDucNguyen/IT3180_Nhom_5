# Use Case: Báo cáo tin đăng vi phạm

## 1. Thông tin chung
- **Mã Use Case:** UC-23
- **Mức quan trọng:** Cao
- **Tác nhân:** Thành viên (USER)
- **Sự kiện kích hoạt:** Thành viên bấm nút Báo cáo vi phạm trên trang chi tiết tin đăng ACTIVE.

## 2. Mô tả ngắn gọn
Cho phép thành viên gửi báo cáo tin đăng có dấu hiệu lừa đảo hoặc vi phạm quy định. Khi một tin ACTIVE nhận đủ từ 3 báo cáo PENDING độc lập trở lên, cơ chế hậu kiểm Lớp 2 tự chuyển tin về PENDING để Quản trị viên kiểm tra.

## 3. Tiền điều kiện
- Đã đăng nhập với tài khoản ACTIVE (không phải ADMIN).
- Tin đăng mục tiêu tồn tại, ở trạng thái ACTIVE và không thuộc sở hữu của người báo cáo.

## 4. Luồng sự kiện cơ sở (Luồng chính)

| STT | Thực hiện bởi | Hành động |
| --- | --- | --- |
| 1 | Thành viên (USER) | Thành viên mở trang chi tiết tin đăng ACTIVE và chọn Báo cáo vi phạm. |
| 2 | Elade | Giao diện hiển thị biểu mẫu chọn lý do và nhập mô tả chi tiết. |
| 3 | Thành viên (USER) | Thành viên điền thông tin và bấm Gửi báo cáo. |
| 4 | Elade | Thực hiện luồng con S-1: Kiểm tra phiên, quyền, Same-Origin và dữ liệu đầu vào. |
| 5 | Elade | Thực hiện luồng con S-2: Lưu Report trạng thái PENDING và kiểm tra ngưỡng hậu kiểm Lớp 2. |
| 6 | Elade | Trả HTTP 201 kèm dữ liệu báo cáo và hiển thị thông báo tiếp nhận. |

## 5. Các luồng con
- **S-1: Kiểm tra quyền và dữ liệu đầu vào**
  1. Kiểm tra Same-Origin và requireUser(), từ chối ADMIN hoặc tài khoản LOCKED.
  2. Kiểm tra lý do bắt buộc và độ dài mô tả hợp lệ.
- **S-2: Thực thi nghiệp vụ và lưu vết CSDL**
  1. Chặn báo cáo trùng từ cùng một thành viên trên cùng tin đăng (409 CONFLICT).
  2. Đếm số báo cáo PENDING độc lập; nếu đạt ngưỡng 3 thì chuyển tin ACTIVE về PENDING và gửi thông báo cho chủ tin.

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
| 1 | `listingId` | Mã tin đăng bị báo cáo | Có | Chuỗi CUID tồn tại | `clxlisting01` |
| 2 | `reason` | Lý do báo cáo | Có | Chuỗi không rỗng | `Nghi ngờ lừa đảo` |
| 3 | `detail` | Mô tả bổ sung | Không | Chuỗi tối đa 1000 ký tự | `Giá thấp bất thường, yêu cầu chuyển khoản ngoài` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
| --- | --- | --- | --- | --- |
| 1 | `id` | Mã báo cáo mới tạo | Chuỗi CUID | `clxreport01` |
| 2 | `status` | Trạng thái báo cáo | PENDING | `PENDING` |

## 9. Hậu điều kiện
- Tạo 1 bản ghi Report với status = PENDING.
- Nếu đạt từ 3 báo cáo PENDING độc lập, tin đăng chuyển ACTIVE -> PENDING kèm thông báo cho chủ tin.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
| --- | --- | --- | --- | --- |
| **US-23.1** | Thành viên (USER) | Là Thành viên, tôi muốn báo cáo tin đăng có dấu hiệu vi phạm, để bảo vệ cộng đồng khỏi tin giả hoặc lừa đảo. | **Cao** - Bảo đảm an toàn vận hành và truy vết kiểm duyệt | Tuân thủ mô hình 2 vai trò Thành viên và Quản trị viên |

### 10.2. Acceptance Criteria

#### User Story ID: `US-23.1`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-23.1.1** | Happy Path | Đủ tiền điều kiện và quyền hợp lệ | Gửi yêu cầu hợp lệ tới `/api/reports` | Trả HTTP 200 hoặc 201, cập nhật CSDL và thông báo đúng |
| **AC-23.1.2** | Alternative | Quản trị viên hoặc thành viên đóng hộp thoại xác nhận | Chọn Hủy thao tác trên giao diện | Không gọi API ghi, giữ nguyên trạng thái cũ |
| **AC-23.1.3** | Exception | Thiếu quyền, sai vai trò hoặc dữ liệu không hợp lệ | Gửi yêu cầu vi phạm | Trả HTTP 400, 401 hoặc 403 kèm mã lỗi chuẩn |
| **AC-23.1.4** | Timeout | Kết nối bị gián đoạn khi đang xử lý | Bấm nút gửi thao tác | Mở lại nút bấm, giữ nguyên dữ liệu biểu mẫu |
| **AC-23.1.5** | Conflict | Hai yêu cầu đồng thời hoặc trạng thái bản ghi vừa đổi | Gửi yêu cầu cập nhật trùng | Đảm bảo toàn vẹn bằng DB transaction, trả HTTP 409 CONFLICT cho yêu cầu sau |

## 11. Các sơ đồ phân tích của Use Case

### Hình 11.1 — Biểu đồ Hoạt động (UC-23)

```mermaid
flowchart TD
    subgraph Actor["Thành viên (USER)"]
        Start(("Bắt đầu")) --> A1["Khởi phát thao tác UC-23"]
        A2["Nhận kết quả hiển thị"] --> End(("Kết thúc"))
    end
    subgraph App["Ứng dụng Elade"]
        A1 --> S1{"Kiểm tra quyền và dữ liệu hợp lệ"}
        S1 -- "[Không hợp lệ]" --> E1["Trả lỗi 400 / 401 / 403"]
        S1 -- "[Hợp lệ]" --> S2["Gọi createListingReport trong transaction"]
        S2 --> S3{"Không xung đột trạng thái"}
        S3 -- "[Xung đột]" --> E2["Rollback và trả 409 CONFLICT"]
        S3 -- "[Thành công]" --> S4["Cập nhật CSDL, Notification và AuditLog"]
        E1 --> A2
        E2 --> A2
        S4 --> A2
    end
```

Biểu đồ mô tả luồng xử lý chính và các nhánh kiểm tra quyền, dữ liệu và xung đột đồng thời của UC-23.

### Hình 11.2 — Biểu đồ Lớp phân tích (UC-23)

```mermaid
classDiagram
    class AdminReportRouteHandler {
        +handleRequest(request) NextResponse
    }
    class AdminReportService {
        +createListingReport(actorId, input) ResultDTO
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

### Hình 11.3 — Biểu đồ Tuần tự (UC-23)

```mermaid
sequenceDiagram
    autonumber
    actor Actor as "Thành viên (USER)"
    participant UI as "UI: Giao diện Elade"
    participant API as "API: /api/reports"
    participant SVC as "Service: createListingReport"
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

### Hình 11.4 — Biểu đồ Máy trạng thái liên quan (UC-23)

```mermaid
stateDiagram-v2
    [*] --> PENDING : Thành viên gửi báo cáo
    PENDING --> RESOLVED : Quản trị viên xử lý
    PENDING --> DISMISSED : Quản trị viên bỏ qua
    RESOLVED --> [*]
    DISMISSED --> [*]
```

Trạng thái và sự kiện chuyển đổi khớp trực tiếp với quy tắc trong mã nguồn phân hệ báo cáo và quản trị.
