# Use Case: Quản lý danh mục thiết bị

## 1. Thông tin chung
- **Mã Use Case:** UC-05
- **Mức quan trọng:** Cao
- **Tác nhân chính:** Khách vãng lai (Guest), Thành viên (`USER` / tương thích ngược `SELLER`) *(xem danh sách/chi tiết)*; Quản trị viên (`ADMIN`) *(tạo, cập nhật, xóa danh mục rỗng, gộp danh mục)*
- **Tác nhân phụ:** Không có
- **Sự kiện kích hoạt:** Người dùng truy cập trang khám phá/lọc theo danh mục hoặc Quản trị viên mở bảng quản trị danh mục để tạo mới, chỉnh sửa, xóa danh mục rỗng hoặc gộp danh mục rác sang danh mục chuẩn.

## 2. Mô tả ngắn gọn
Use Case cho phép công khai danh sách và chi tiết danh mục thiết bị kèm thống kê số lượng tin đăng, đồng thời cho phép Quản trị viên quản trị chuẩn hóa danh mục toàn sàn (`POST`, `PATCH`, `DELETE`, `POST .../merge`). Mọi thao tác thay đổi của Quản trị viên được kiểm tra quyền, chống CSRF, kiểm tra hợp lệ khóa SVG icon (cấm emoji thô) và ghi nhật ký `AdminAuditLog` nguyên tử trong cùng transaction.

## 3. Tiền điều kiện
- Với luồng xem danh sách/chi tiết (`GET /api/categories`, `getCategoryBySlug`): không yêu cầu đăng nhập; CSDL có sẵn các bản ghi `Category` đã seed hoặc do Admin/Thành viên tạo.
- Với luồng quản trị (`POST /api/categories`, `PATCH /api/categories/[id]`, `DELETE /api/categories/[id]`, `POST /api/categories/[id]/merge`):
  - Người thực hiện đã đăng nhập bằng tài khoản có `role = "ADMIN"` và `status = "ACTIVE"`.
  - Yêu cầu HTTP thỏa kiểm tra cùng nguồn gốc (`assertSameOrigin`).

## 4. Luồng sự kiện cơ sở (Quản trị danh mục thiết bị)

| STT | Thực hiện bởi | Hành động |
| --- | --- | --- |
| 1 | Quản trị viên | Mở khu vực quản trị danh mục trong hệ thống Elade và chọn thao tác (Tạo mới, Cập nhật, Xóa danh mục rỗng hoặc Gộp danh mục). |
| 2 | Hệ thống Elade | Tải danh sách danh mục hiện hành kèm số lượng tin đăng (`listingCount`) sắp xếp theo bảng chữ cái tiếng Việt và hiển thị biểu mẫu tương ứng. |
| 3 | Quản trị viên | Nhập thông tin danh mục (`name`, `slug`, `description`, `icon`) hoặc chọn danh mục nguồn và `targetId` để gộp rồi bấm xác nhận. |
| 4 | Hệ thống Elade | Thực hiện luồng con **S-1: Kiểm tra phiên, quyền Quản trị viên, Same-Origin và dữ liệu đầu vào**. |
| 5 | Hệ thống Elade | Thực hiện luồng con **S-2: Thực thi nghiệp vụ danh mục và ghi nhật ký `AdminAuditLog` trong DB Transaction**. |
| 6 | Hệ thống Elade | Trả HTTP `200` (hoặc `201` khi tạo mới) với `{ data }` đã chuẩn hóa, gắn header `Cache-Control: no-store` và cập nhật danh sách hiển thị. |

## 5. Các luồng con
- **S-1: Kiểm tra phiên, quyền và dữ liệu đầu vào**
  1. Gọi `assertSameOrigin(request)` để chặn yêu cầu khác nguồn gốc (CSRF).
  2. Gọi `requireAdmin(request)` kiểm tra cookie JWT `httpOnly` và đối chiếu DB bảo đảm tài khoản `ADMIN` đang ở trạng thái `ACTIVE`.
  3. Phân tích JSON và chạy hàm kiểm tra hợp lệ (`validateCreateCategory`, `validateUpdateCategory`, `validateMergeCatalogInput`):
     - `name`: chuỗi dài `2..80` ký tự, không chứa emoji thô, có ít nhất 2 ký tự chữ/số.
     - `slug`: chuỗi chữ thường `a-z`, số `0-9`, dấu gạch nối `-` (`2..80` ký tự), không toàn số, không trùng từ khóa dành riêng (`new`, `create`, `edit`, `delete`, `admin`, `api`, `all`, `null`, `undefined`).
     - `icon`: rỗng hoặc khóa SVG icon hợp lệ (VD: `"laptop"`, `"smartphone"`) hoặc đường dẫn `/images/*.svg`, **tuyệt đối cấm emoji thô**.
- **S-2: Thực thi nghiệp vụ và ghi nhật ký trong `prisma.$transaction`**
  1. Khi **Tạo / Cập nhật**: ghi bản ghi `Category` và tạo `AdminAuditLog` (`CREATE_CATEGORY` hoặc `UPDATE_CATEGORY`).
  2. Khi **Xóa**: kiểm tra tồn tại (`404`) và xác nhận `_count.listings === 0` (nếu còn tin đăng trả `409 CONFLICT`), xóa bản ghi và ghi `DELETE_CATEGORY`.
  3. Khi **Gộp**: kiểm tra `sourceId !== targetId` (`400`), xác nhận cả hai tồn tại (`404`), chuyển toàn bộ `Listing.categoryId` từ `sourceId` sang `targetId` bằng `updateMany`, xóa `sourceId`, và ghi `MERGE_CATEGORY` kèm số lượng tin đã chuyển.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
| --- | --- | --- | --- | --- |
| 1a | Ở bước 1–2 | Người dùng công khai gọi `GET /api/categories` hoặc `getCategoryBySlug(slug)` | Hệ thống truy vấn `categories` kèm `_count.listings` (và `activeListingCount` ở chi tiết), trả `200 OK` | Kết thúc UC |
| 3a | Ở bước 3 | Quản trị viên bấm Hủy trên hộp thoại thao tác | Đóng hộp thoại, không gửi request ghi xuống máy chủ | Quay lại bước 2 |
| 4a | Ở bước 4 (`S-1`) | Chưa đăng nhập (`401`) hoặc là Thành viên `USER`/`ADMIN` bị `LOCKED` hoặc sai Origin (`403`) | Trả `401 UNAUTHENTICATED` hoặc `403 FORBIDDEN`, không ghi CSDL | Kết thúc UC |
| 4b | Ở bước 4 (`S-1`) | JSON hỏng, `name`/`slug` sai biên, `icon` chứa emoji thô, hoặc `sourceId === targetId` | Trả `400 VALIDATION_ERROR` kèm thông báo tiếng Việt, giữ nguyên dữ liệu đã nhập | Quay lại bước 3 |
| 5a | Ở bước 5 (`S-2`) | Không tìm thấy ID danh mục (`P2025` / `NOT_FOUND`) | Rollback transaction và trả `404 NOT_FOUND` | Kết thúc UC |
| 5b | Ở bước 5 (`S-2`) | Trùng `slug` (`P2002`), xóa danh mục đang có tin đăng, hoặc xung đột gộp đồng thời | Rollback transaction và trả `409 CONFLICT` | Quay lại bước 3 |
| 5c | Ở bước 5 | Mất kết nối mạng hoặc hết thời gian chờ (Timeout) | Mở khóa nút gửi, giữ nguyên biểu mẫu và hiển thị thông báo lỗi kết nối | Kết thúc UC |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| 1 | `name` | Tên hiển thị danh mục | Có (tạo) / Tùy chọn (sửa) | Chuỗi `2..80` ký tự, >= 2 chữ/số, không emoji | `"Máy ảnh kỹ thuật số"` |
| 2 | `slug` | Đường dẫn định danh duy nhất | Có (tạo) / Tùy chọn (sửa) | `^[a-z0-9]+(?:-[a-z0-9]+)*$`, `2..80` ký tự, không toàn số/từ khóa dành riêng | `"may-anh-ky-thuat-so"` |
| 3 | `description` | Mô tả ngắn danh mục | Không | Chuỗi tối đa `300` ký tự hoặc `null` | `"Máy ảnh mirrorless, DSLR và ống kính"` |
| 4 | `icon` | Khóa SVG icon hoặc đường dẫn SVG | Không | Khóa `^[a-z0-9-]+$` hoặc `/images/*.svg`, tối đa `50` ký tự, cấm emoji | `"camera"` |
| 5 | `targetId` | Mã danh mục chuẩn đích khi gộp | Có (khi gọi `/merge`) | Chuỗi CUID khác `sourceId` và tồn tại trong `categories` | `"clxcat_target_01"` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
| --- | --- | --- | --- | --- |
| 1 | `id` | Mã định danh danh mục | Chuỗi CUID | `"clxcat001"` |
| 2 | `name` | Tên danh mục | Chuỗi | `"Điện thoại"` |
| 3 | `slug` | Slug URL duy nhất | Chuỗi | `"dien-thoai"` |
| 4 | `description` | Mô tả danh mục | Chuỗi hoặc `null` | `"Điện thoại thông minh mới và đã qua sử dụng"` |
| 5 | `icon` | Khóa biểu tượng SVG | Chuỗi hoặc `null` | `"smartphone"` |
| 6 | `listingCount` | Tổng số tin đăng thuộc danh mục | Số nguyên `>= 0` | `24` |
| 7 | `activeListingCount` | Số tin `ACTIVE` (chỉ có ở `getCategoryBySlug`) | Số nguyên `>= 0` | `19` |

## 9. Hậu điều kiện
- Bản ghi trong bảng `categories` được tạo mới, cập nhật, xóa (nếu rỗng) hoặc hợp nhất sang `targetId` kèm chuyển toàn bộ `listings.categoryId` tương ứng.
- Một bản ghi mới được ghi nhận nguyên tử trong `admin_audit_logs` với `action` tương ứng (`CREATE_CATEGORY`, `UPDATE_CATEGORY`, `DELETE_CATEGORY`, `MERGE_CATEGORY`).
- Khi thất bại hoặc xung đột (`400`, `401`, `403`, `404`, `409`), dữ liệu trong `categories`, `listings` và `admin_audit_logs` được bảo toàn nguyên vẹn.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
| --- | --- | --- | --- | --- |
| **US-05.1** | Khách vãng lai / Thành viên | Là người dùng, tôi muốn xem danh sách và chi tiết danh mục kèm số lượng tin đăng, để nhanh chóng định hướng tìm kiếm thiết bị phù hợp. | **Cao** - Hỗ trợ điều hướng trang chủ và bộ lọc khám phá | Danh mục sắp xếp theo bảng chữ cái tiếng Việt `localeCompare(..., "vi")`. |
| **US-05.2** | Quản trị viên (`ADMIN`) | Là Quản trị viên, tôi muốn tạo, cập nhật, xóa danh mục rỗng và gộp danh mục rác do người dùng tự nhập sang danh mục chuẩn, để dữ liệu danh mục toàn sàn sạch sẽ và thống nhất. | **Cao** - Kiểm soát chất lượng phân loại và tránh trùng lặp | **Assumption:** Phân hệ Đăng tin (`TV3`) sẽ chuyển sang gọi helper chuẩn `findOrCreateCatalogCategory()` do `TV2` cung cấp để không sinh `icon` emoji `"📦"` và tránh trùng slug dấu/không dấu. |

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-05.1`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-05.1.1** | Happy Path | CSDL có các danh mục đã seed | Gửi `GET /api/categories` hoặc gọi `getCategoryBySlug("dien-thoai")` | Trả HTTP `200`, đúng khuôn `{ data }`, sắp xếp tiếng Việt, có `listingCount >= 0` (không lộ `_count`). |
| **AC-05.1.2** | Alternative | Slug danh mục không tồn tại hoặc rỗng | Gọi `getCategoryBySlug("khong-ton-tai")` | Trả `null` sạch sẽ không phát sinh ngoại lệ. |
| **AC-05.1.3** | Exception | Khách hoặc Thành viên `USER` gọi API ghi `POST /api/categories` | Gửi request không có cookie hoặc bằng cookie `USER` | Trả `401 UNAUTHENTICATED` (khách) hoặc `403 FORBIDDEN` (`USER`), CSDL không đổi. |
| **AC-05.1.4** | Timeout | Mạng gián đoạn khi trang khám phá đang tải danh mục | Tải trang `/listings` khi API lỗi/timeout | Hiển thị trạng thái lỗi nhẹ nhàng kèm nút thử lại, không làm sập trang. |
| **AC-05.1.5** | Conflict | Có nhiều request đọc song song khi Admin vừa gộp danh mục | Gọi `GET /api/categories` đồng thời lúc ghi | Không bị khóa chết SQLite; số lượng `listingCount` phản ánh nhất quán trước hoặc sau transaction commit. |

#### User Story ID: `US-05.2`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-05.2.1** | Happy Path | Admin `ACTIVE` đăng nhập hợp lệ | Thực hiện `POST /api/categories`, `PATCH /api/categories/[id]`, `DELETE` (danh mục rỗng) hoặc `POST .../merge` | Trả `201`/`200` với `Cache-Control: no-store`, CSDL cập nhật đúng và ghi đủ `AdminAuditLog`. |
| **AC-05.2.2** | Alternative | Admin đang mở form sửa/gộp danh mục | Bấm nút Hủy trước khi xác nhận | Không gọi API ghi, giữ nguyên dữ liệu cũ. |
| **AC-05.2.3** | Exception | Dữ liệu sai biên (`name` < 2 ký tự, `icon` chứa emoji `"📦"`, `slug` toàn số `"123"` hoặc `"admin"`, hoặc Admin bị `LOCKED`, hoặc cross-origin) | Gửi request tạo/sửa/xóa/gộp vi phạm | Trả `400 VALIDATION_ERROR`, `403 FORBIDDEN` hoặc `404 NOT_FOUND`, không ghi CSDL và không ghi AuditLog. |
| **AC-05.2.4** | Timeout | Kết nối gián đoạn khi Admin bấm Lưu hoặc Gộp | Thực hiện thao tác trên giao diện | Mở khóa nút bấm, giữ lại thông tin đang nhập trên form và báo lỗi kết nối. |
| **AC-05.2.5** | Conflict | Trùng `slug` đã có (`"dien-thoai"`), xóa danh mục đang chứa tin đăng, hoặc 2 Admin gộp cùng danh mục nguồn đồng thời | Gửi 2 thao tác xung đột đồng thời | Rollback transaction bị xung đột, trả `409 CONFLICT` (hoặc `404` cho thao tác gộp đến sau khi nguồn đã xóa), không mồ côi tin đăng. |

## 11. Các sơ đồ phân tích của Use Case

### Hình 11.1 — Sơ đồ Hoạt động (Activity Diagram — UC-05)

```mermaid
flowchart TD
    subgraph ADMIN["Quản trị viên (ADMIN)"]
        A0(("Bắt đầu")) --> A1["Chọn thao tác Tạo, Sửa, Xóa hoặc Gộp danh mục"]
        A1 --> A2["Nhập dữ liệu hoặc chọn danh mục đích targetId"]
        A3["Nhận kết quả hiển thị trên giao diện"] --> A_END(("Kết thúc"))
    end

    subgraph SYSTEM["Hệ thống Elade (Catalog API & Service)"]
        A2 --> S1{"Kiểm tra Same-Origin và quyền ADMIN ACTIVE"}
        S1 -- "[Không hợp lệ]" --> E1["Trả lỗi 401 UNAUTHENTICATED hoặc 403 FORBIDDEN"]
        S1 -- "[Hợp lệ]" --> S2{"Kiểm tra dữ liệu đầu vào và cấm emoji icon"}
        S2 -- "[Sai định dạng]" --> E2["Trả lỗi 400 VALIDATION_ERROR"]
        S2 -- "[Hợp lệ]" --> S3["Mở prisma.$transaction thực thi thao tác"]
        S3 --> S4{"Xung đột slug, còn tin khi xóa hoặc thiếu bản ghi?"}
        S4 -- "[Không tìm thấy]" --> E3["Rollback và trả 404 NOT_FOUND"]
        S4 -- "[Trùng slug hoặc còn tin]" --> E4["Rollback và trả 409 CONFLICT"]
        S4 -- "[Thành công]" --> S5["Ghi AdminAuditLog và Commit transaction"]
        M{" "}
        S5 --> M
        E1 --> M
        E2 --> M
        E3 --> M
        E4 --> M
        M --> A3
    end
```

Biểu đồ hoạt động mô tả đầy đủ các bước kiểm tra bảo mật, hợp lệ dữ liệu (bao gồm chặn emoji icon thô), giao dịch nguyên tử và ghi nhật ký kiểm duyệt của UC-05.

### Hình 11.2 — Sơ đồ Lớp phân tích (Class Diagram — UC-05)

```mermaid
classDiagram
    class CategoriesRouteHandler {
        +GET() NextResponse
        +POST(request) NextResponse
    }
    class CategoryItemRouteHandler {
        +PATCH(request, context) NextResponse
        +DELETE(request, context) NextResponse
    }
    class CategoryMergeRouteHandler {
        +POST(request, context) NextResponse
    }
    class CatalogValidation {
        +slugifyCatalogName(name) string
        +validateCreateCategory(payload) ValidationResult
        +validateUpdateCategory(payload) ValidationResult
        +validateMergeCatalogInput(payload) ValidationResult
    }
    class CatalogService {
        +createCatalogCategory(input, adminId) CatalogCategoryItem
        +updateCatalogCategory(id, input, adminId) CatalogCategoryItem
        +deleteCatalogCategory(id, adminId) DeleteResult
        +mergeCatalogCategory(sourceId, targetId, adminId) CatalogCategoryItem
        +findOrCreateCatalogCategory(tx, rawName) CategoryRef
    }
    class Category {
        +String id
        +String name
        +String slug
        +String description
        +String icon
    }
    class AdminAuditLog {
        +String id
        +String adminId
        +String action
        +String targetType
        +String targetId
    }

    CategoriesRouteHandler ..> CatalogValidation : kiểm tra đầu vào
    CategoryItemRouteHandler ..> CatalogValidation : kiểm tra đầu vào
    CategoryMergeRouteHandler ..> CatalogValidation : kiểm tra targetId
    CategoriesRouteHandler ..> CatalogService : ủy thác xử lý
    CategoryItemRouteHandler ..> CatalogService : ủy thác xử lý
    CategoryMergeRouteHandler ..> CatalogService : ủy thác xử lý
    CatalogService "1" --> "0..*" Category : đọc và ghi qua Prisma
    CatalogService "1" --> "0..*" AdminAuditLog : ghi vết kiểm duyệt
```

Biểu đồ lớp phân tích thể hiện ranh giới tách biệt giữa tầng Route Handler, tầng kiểm tra dữ liệu (`CatalogValidation`), tầng dịch vụ (`CatalogService`) và các thực thể bền vững (`Category`, `AdminAuditLog`).

### Hình 11.3 — Sơ đồ Tuần tự (Sequence Diagram — UC-05: Tạo, Xóa & Gộp danh mục)

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Quản trị viên
    participant UI as "UI: Trang Quản trị"
    participant API as "API: /api/categories/[id]/merge"
    participant VAL as "CatalogValidation"
    participant SVC as "CatalogService"
    participant DB as "Prisma / SQLite"

    Admin->>+UI: Chọn gộp danh mục nguồn sang danh mục đích
    UI->>+API: POST /api/categories/{id}/merge { targetId }
    API->>API: assertSameOrigin() và requireAdmin()
    API->>+VAL: validateMergeCatalogInput(body)
    VAL-->>-API: { valid: true, data: { targetId } }

    API->>+SVC: mergeCatalogCategory(sourceId, targetId, adminId)
    SVC->>+DB: BEGIN $transaction
    DB-->>SVC: Kiểm tra tồn tại source và target
    alt [sourceId hoặc targetId không tồn tại]
        DB-->>SVC: Rollback
        SVC-->>API: CatalogError(NOT_FOUND, 404)
        API-->>UI: 404 NOT_FOUND
        UI-->>Admin: Thông báo không tìm thấy danh mục
    else [Cả hai tồn tại và hợp lệ]
        SVC->>DB: listing.updateMany(sourceId -> targetId)
        SVC->>DB: category.delete(sourceId)
        SVC->>DB: recordAdminAudit(MERGE_CATEGORY)
        DB-->>SVC: Commit trả về target đã cập nhật
        SVC-->>API: CatalogCategoryItem
        API-->>UI: 200 OK { data: targetCategory }
        UI-->>Admin: Cập nhật danh sách và số lượng tin
    end
    deactivate DB
    deactivate SVC
    deactivate API
    deactivate UI
```

Biểu đồ tuần tự minh họa luồng gộp danh mục nguyên tử, đảm bảo mọi tin đăng được chuyển sang danh mục chuẩn và nhật ký `MERGE_CATEGORY` được ghi nhận trong cùng một transaction.

### Hình 11.4 — Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

Use Case `UC-05` thực hiện quản trị dữ liệu danh mục tham chiếu (`Category`) và ghi nhận nhật ký kiểm duyệt (`AdminAuditLog`), **không làm thay đổi trạng thái vòng đời (`status`) của các thực thể có máy trạng thái** (`Listing`, `PurchaseRequest`, `ExchangeOffer`, `Transaction`, `Report`, `User`).
