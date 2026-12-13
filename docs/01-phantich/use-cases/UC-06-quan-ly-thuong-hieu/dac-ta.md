# Use Case: Quản lý thương hiệu

## 1. Thông tin chung
- **Mã Use Case:** UC-06
- **Mức quan trọng:** Cao
- **Tác nhân chính:** Khách vãng lai (Guest), Thành viên (`USER` / tương thích ngược `SELLER`) *(xem danh sách/chi tiết)*; Quản trị viên (`ADMIN`) *(tạo, cập nhật, xóa thương hiệu rỗng, gộp thương hiệu)*
- **Tác nhân phụ:** Không có
- **Sự kiện kích hoạt:** Người dùng xem/lọc tin theo thương hiệu hoặc Quản trị viên mở khu vực quản trị để tạo mới, chỉnh sửa, xóa thương hiệu rỗng hoặc gộp thương hiệu trùng sang thương hiệu chuẩn.

## 2. Mô tả ngắn gọn
Use Case cung cấp danh sách và chi tiết các thương hiệu thiết bị điện tử công khai kèm bộ đếm tin đăng, đồng thời cho phép Quản trị viên chuẩn hóa danh mục thương hiệu toàn sàn (`POST`, `PATCH`, `DELETE`, `POST .../merge`). Hệ thống kiểm soát chặt URL logo (chặn giao thức nguy hiểm như `javascript:`), chống trùng slug, ngăn xóa thương hiệu đang có tin đăng và ghi nhật ký `AdminAuditLog` nguyên tử.

## 3. Tiền điều kiện
- Với luồng xem công khai (`GET /api/brands`, `getBrandBySlug`): không yêu cầu đăng nhập; bảng `brands` chứa dữ liệu thương hiệu hiện hành.
- Với luồng quản trị (`POST /api/brands`, `PATCH /api/brands/[id]`, `DELETE /api/brands/[id]`, `POST /api/brands/[id]/merge`):
  - Tài khoản thực hiện có `role = "ADMIN"` và `status = "ACTIVE"`.
  - Yêu cầu HTTP hợp lệ Same-Origin (`assertSameOrigin`).

## 4. Luồng sự kiện cơ sở (Quản trị thương hiệu)

| STT | Thực hiện bởi | Hành động |
| --- | --- | --- |
| 1 | Quản trị viên | Mở khu vực quản trị thương hiệu trong hệ thống Elade và chọn thao tác (Tạo mới, Cập nhật, Xóa thương hiệu rỗng hoặc Gộp thương hiệu). |
| 2 | Hệ thống Elade | Truy vấn danh sách thương hiệu kèm `listingCount` sắp xếp theo bảng chữ cái tiếng Việt và hiển thị biểu mẫu tương ứng. |
| 3 | Quản trị viên | Nhập thông tin thương hiệu (`name`, `slug`, `logoUrl`) hoặc chọn `targetId` để gộp rồi bấm xác nhận. |
| 4 | Hệ thống Elade | Thực hiện luồng con **S-1: Kiểm tra phiên, quyền Quản trị viên, Same-Origin và dữ liệu đầu vào**. |
| 5 | Hệ thống Elade | Thực hiện luồng con **S-2: Thực thi nghiệp vụ thương hiệu và ghi `AdminAuditLog` trong DB Transaction**. |
| 6 | Hệ thống Elade | Trả HTTP `200` (hoặc `201` khi tạo mới) với `{ data }` kèm header `Cache-Control: no-store` và làm mới danh sách hiển thị. |

## 5. Các luồng con
- **S-1: Kiểm tra phiên, quyền và dữ liệu đầu vào**
  1. Gọi `assertSameOrigin(request)` và `requireAdmin(request)` để xác thực phiên JWT `httpOnly` và kiểm tra trạng thái `ACTIVE` từ CSDL.
  2. Phân tích JSON và chạy hàm kiểm tra hợp lệ (`validateCreateBrand`, `validateUpdateBrand`, `validateMergeCatalogInput`):
     - `name`: dài `2..80` ký tự, không chứa emoji thô, ít nhất 2 ký tự chữ/số.
     - `slug`: khớp `^[a-z0-9]+(?:-[a-z0-9]+)*$`, `2..80` ký tự, không toàn chữ số, không thuộc danh sách slug dành riêng.
     - `logoUrl`: rỗng (`null`) hoặc đường dẫn nội bộ `/...` (không bắt đầu bằng `//`) hoặc URL `http://`/`https://`, tối đa `300` ký tự (chặn `javascript:`, `data:`).
- **S-2: Thực thi nghiệp vụ và ghi nhật ký trong `prisma.$transaction`**
  1. Khi **Tạo / Cập nhật**: lưu bản ghi `Brand` và ghi `AdminAuditLog` (`CREATE_BRAND` / `UPDATE_BRAND`).
  2. Khi **Xóa**: xác nhận tồn tại (`404`) và `_count.listings === 0` (nếu còn tin đăng trả `409 CONFLICT`), xóa bản ghi và ghi `DELETE_BRAND`.
  3. Khi **Gộp**: kiểm tra `sourceId !== targetId` (`400`), xác nhận cả hai tồn tại (`404`), cập nhật toàn bộ `Listing.brandId` từ `sourceId` sang `targetId`, xóa `sourceId`, và ghi `MERGE_BRAND` kèm `movedListingsCount`.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
| --- | --- | --- | --- | --- |
| 1a | Ở bước 1–2 | Người dùng công khai gọi `GET /api/brands` hoặc `getBrandBySlug(slug)` | Trả danh sách thương hiệu sắp xếp tiếng Việt hoặc chi tiết kèm `activeListingCount` (`200 OK`) | Kết thúc UC |
| 3a | Ở bước 3 | Quản trị viên bấm Hủy trên hộp thoại | Đóng hộp thoại, không phát sinh request ghi | Quay lại bước 2 |
| 4a | Ở bước 4 (`S-1`) | Chưa đăng nhập (`401`), là `USER`, tài khoản `ADMIN` bị `LOCKED`, hoặc cross-site Origin (`403`) | Trả `401 UNAUTHENTICATED` hoặc `403 FORBIDDEN` | Kết thúc UC |
| 4b | Ở bước 4 (`S-1`) | JSON hỏng, `logoUrl` chứa `javascript:...`, `name`/`slug` sai định dạng, hoặc `sourceId === targetId` | Trả `400 VALIDATION_ERROR` kèm thông báo cụ thể | Quay lại bước 3 |
| 5a | Ở bước 5 (`S-2`) | Không tìm thấy mã thương hiệu (`NOT_FOUND` / `P2025`) | Rollback transaction và trả `404 NOT_FOUND` | Kết thúc UC |
| 5b | Ở bước 5 (`S-2`) | Trùng `slug` (`P2002`), xóa thương hiệu đang có tin đăng, hoặc xung đột đồng thời | Rollback transaction và trả `409 CONFLICT` | Quay lại bước 3 |
| 5c | Ở bước 5 | Mất kết nối hoặc hết thời gian chờ (Timeout) | Mở khóa nút gửi, giữ nguyên dữ liệu đã nhập và báo lỗi kết nối | Kết thúc UC |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| 1 | `name` | Tên thương hiệu | Có (tạo) / Tùy chọn (sửa) | Chuỗi `2..80` ký tự, >= 2 chữ/số, không emoji | `"Canon"` |
| 2 | `slug` | Đường dẫn định danh duy nhất | Có (tạo) / Tùy chọn (sửa) | `^[a-z0-9]+(?:-[a-z0-9]+)*$`, `2..80` ký tự, không toàn số/từ khóa dành riêng | `"canon"` |
| 3 | `logoUrl` | Đường dẫn ảnh logo thương hiệu | Không | Đường dẫn nội bộ `/...` (khác `//`) hoặc `http(s)://...`, <= `300` ký tự | `"/images/placeholder-device.svg"` |
| 4 | `targetId` | Mã thương hiệu chuẩn đích khi gộp | Có (khi gọi `/merge`) | Chuỗi CUID khác `sourceId` và tồn tại trong `brands` | `"clxbrand_apple"` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
| --- | --- | --- | --- | --- |
| 1 | `id` | Mã định danh thương hiệu | Chuỗi CUID | `"clxbrand001"` |
| 2 | `name` | Tên thương hiệu | Chuỗi | `"Apple"` |
| 3 | `slug` | Slug URL duy nhất | Chuỗi | `"apple"` |
| 4 | `logoUrl` | Đường dẫn logo | Chuỗi hoặc `null` | `null` |
| 5 | `listingCount` | Tổng số tin đăng của thương hiệu | Số nguyên `>= 0` | `32` |
| 6 | `activeListingCount` | Số tin `ACTIVE` (chỉ có ở `getBrandBySlug`) | Số nguyên `>= 0` | `28` |

## 9. Hậu điều kiện
- Bản ghi trong `brands` được thêm mới, cập nhật, xóa (khi chưa có tin) hoặc hợp nhất sang thương hiệu chuẩn `targetId` (chuyển toàn bộ `listings.brandId` tương ứng).
- Một bản ghi mới được tạo trong `admin_audit_logs` (`CREATE_BRAND`, `UPDATE_BRAND`, `DELETE_BRAND`, `MERGE_BRAND`).
- Nếu gặp lỗi hoặc xung đột, giao dịch được rollback hoàn toàn, không làm sai lệch liên kết thương hiệu của các tin đăng hiện có.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
| --- | --- | --- | --- | --- |
| **US-06.1** | Khách vãng lai / Thành viên | Là người dùng, tôi muốn xem danh sách và chi tiết thương hiệu thiết bị kèm số tin đang bán, để lọc đúng hãng sản phẩm mong muốn. | **Cao** - Tăng tốc tìm kiếm chính xác theo hãng sản xuất | Các tin linh kiện/phụ kiện không có hãng cho phép `brandId = null`. |
| **US-06.2** | Quản trị viên (`ADMIN`) | Là Quản trị viên, tôi muốn thêm, sửa, xóa thương hiệu rỗng và gộp các thương hiệu do người dùng nhập trùng sang tên chuẩn, để bộ lọc thương hiệu luôn gọn và chính xác. | **Cao** - Duy trì chất lượng dữ liệu danh mục hãng | **Assumption:** Phân hệ Đăng tin (`TV3`) được khuyến nghị gọi `findOrCreateCatalogBrand()` để thống nhất chuẩn hóa slug tiếng Việt và chặn tên chứa emoji. |

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-06.1`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-06.1.1** | Happy Path | CSDL có các thương hiệu seed (`Apple`, `Samsung`, `Sony`...) | Gửi `GET /api/brands` hoặc gọi `getBrandBySlug("apple")` | Trả HTTP `200`, sắp xếp tiếng Việt, có `listingCount` và `activeListingCount` chính xác. |
| **AC-06.1.2** | Alternative | Slug thương hiệu không tồn tại | Gọi `getBrandBySlug("khong-ton-tai")` | Trả `null` sạch sẽ không ném lỗi. |
| **AC-06.1.3** | Exception | Khách hoặc Thành viên `USER` gọi `POST /api/brands` | Gửi request ghi không đủ quyền | Trả `401 UNAUTHENTICATED` hoặc `403 FORBIDDEN`. |
| **AC-06.1.4** | Timeout | Kết nối gián đoạn khi nạp danh sách thương hiệu | Tải bộ lọc thương hiệu trên `/listings` | Cho phép thử lại hoặc vẫn lọc được theo từ khóa, không treo giao diện. |
| **AC-06.1.5** | Conflict | Có thao tác đọc đồng thời khi Admin đang cập nhật/gộp thương hiệu | Gọi `GET /api/brands` song song | Truy vấn không đọc nhầm trạng thái dang dở do giao dịch đã cô lập trong `$transaction`. |

#### User Story ID: `US-06.2`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-06.2.1** | Happy Path | Admin `ACTIVE` đã đăng nhập | Thực hiện `POST /api/brands`, `PATCH /api/brands/[id]`, `DELETE` (rỗng) hoặc `POST .../merge` | Trả `201`/`200` với `Cache-Control: no-store`, cập nhật DB và ghi `AdminAuditLog` tương ứng. |
| **AC-06.2.2** | Alternative | Admin mở hộp thoại xóa/gộp thương hiệu | Chọn Hủy thay vì xác nhận | Không gọi API ghi, giữ nguyên dữ liệu cũ. |
| **AC-06.2.3** | Exception | `logoUrl` chứa `"javascript:alert(1)"`, `name` chứa emoji, `slug` sai/dành riêng, patch rỗng `{}`, ID không tồn tại hoặc tài khoản `LOCKED` | Gửi request không hợp lệ | Trả `400 VALIDATION_ERROR`, `403 FORBIDDEN` hoặc `404 NOT_FOUND`, không ghi DB. |
| **AC-06.2.4** | Timeout | Mất kết nối khi đang lưu/gộp thương hiệu | Bấm Xác nhận | Mở khóa nút bấm, giữ dữ liệu form và báo lỗi kết nối. |
| **AC-06.2.5** | Conflict | Trùng `slug` (`"apple"`), xóa thương hiệu đang gắn với tin đăng, hoặc gộp trùng đồng thời | Thực hiện thao tác xung đột | Rollback transaction và trả `409 CONFLICT` (hoặc `404` nếu nguồn đã bị gộp trước đó). |

## 11. Các sơ đồ phân tích của Use Case

### Hình 11.1 — Sơ đồ Hoạt động (Activity Diagram — UC-06)

```mermaid
flowchart TD
    subgraph ADMIN["Quản trị viên (ADMIN)"]
        A0(("Bắt đầu")) --> A1["Chọn thao tác Tạo, Sửa, Xóa hoặc Gộp thương hiệu"]
        A1 --> A2["Nhập name, slug, logoUrl hoặc targetId"]
        A3["Nhận kết quả và xem danh sách mới"] --> A_END(("Kết thúc"))
    end

    subgraph SYSTEM["Hệ thống Elade (Brand API & Service)"]
        A2 --> S1{"Kiểm tra Same-Origin và ADMIN ACTIVE"}
        S1 -- "[Từ chối]" --> E1["Trả lỗi 401 hoặc 403 FORBIDDEN"]
        S1 -- "[Hợp lệ]" --> S2{"Kiểm tra name, slug và logoUrl an toàn"}
        S2 -- "[Sai định dạng hoặc javascript URL]" --> E2["Trả lỗi 400 VALIDATION_ERROR"]
        S2 -- "[Hợp lệ]" --> S3["Mở prisma.$transaction xử lý nghiệp vụ"]
        S3 --> S4{"Kiểm tra tồn tại, trùng slug hoặc còn tin đăng"}
        S4 -- "[Thiếu bản ghi]" --> E3["Rollback và trả 404 NOT_FOUND"]
        S4 -- "[Trùng slug hoặc còn tin]" --> E4["Rollback và trả 409 CONFLICT"]
        S4 -- "[Thành công]" --> S5["Ghi AdminAuditLog và Commit"]
        M{" "}
        S5 --> M
        E1 --> M
        E2 --> M
        E3 --> M
        E4 --> M
        M --> A3
    end
```

Biểu đồ hoạt động mô tả luồng kiểm tra bảo mật URL logo, xác thực quyền Quản trị viên và các nhánh lỗi/xung đột của UC-06.

### Hình 11.2 — Sơ đồ Lớp phân tích (Class Diagram — UC-06)

```mermaid
classDiagram
    class BrandsRouteHandler {
        +GET() NextResponse
        +POST(request) NextResponse
    }
    class BrandItemRouteHandler {
        +PATCH(request, context) NextResponse
        +DELETE(request, context) NextResponse
    }
    class BrandMergeRouteHandler {
        +POST(request, context) NextResponse
    }
    class CatalogValidation {
        +validateCreateBrand(payload) ValidationResult
        +validateUpdateBrand(payload) ValidationResult
        +validateMergeCatalogInput(payload) ValidationResult
    }
    class CatalogService {
        +createCatalogBrand(input, adminId) CatalogBrandItem
        +updateCatalogBrand(id, input, adminId) CatalogBrandItem
        +deleteCatalogBrand(id, adminId) DeleteResult
        +mergeCatalogBrand(sourceId, targetId, adminId) CatalogBrandItem
        +findOrCreateCatalogBrand(tx, rawName) BrandRef
    }
    class Brand {
        +String id
        +String name
        +String slug
        +String logoUrl
    }
    class AdminAuditLog {
        +String id
        +String adminId
        +String action
        +String targetType
        +String targetId
    }

    BrandsRouteHandler ..> CatalogValidation : kiểm tra đầu vào
    BrandItemRouteHandler ..> CatalogValidation : kiểm tra đầu vào
    BrandMergeRouteHandler ..> CatalogValidation : kiểm tra targetId
    BrandsRouteHandler ..> CatalogService : ủy thác xử lý
    BrandItemRouteHandler ..> CatalogService : ủy thác xử lý
    BrandMergeRouteHandler ..> CatalogService : ủy thác xử lý
    CatalogService "1" --> "0..*" Brand : đọc và ghi qua Prisma
    CatalogService "1" --> "0..*" AdminAuditLog : ghi vết kiểm duyệt
```

Biểu đồ lớp phân tích cho phân hệ Thương hiệu, tái sử dụng chung tầng kiểm tra và ghi nhật ký `AdminAuditLog` của module `catalog`.

### Hình 11.3 — Sơ đồ Tuần tự (Sequence Diagram — UC-06: Tạo & Xóa thương hiệu)

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Quản trị viên
    participant UI as "UI: Trang Quản trị"
    participant API as "API: /api/brands/[id]"
    participant SVC as "CatalogService"
    participant DB as "Prisma / SQLite"

    Admin->>+UI: Bấm Xóa thương hiệu
    UI->>+API: DELETE /api/brands/{id}
    API->>API: assertSameOrigin() và requireAdmin()
    API->>+SVC: deleteCatalogBrand(id, adminId)
    SVC->>+DB: BEGIN $transaction và truy vấn Brand kèm _count.listings

    alt [Không tìm thấy Brand]
        DB-->>SVC: null
        SVC-->>API: CatalogError(NOT_FOUND, 404)
        API-->>UI: 404 NOT_FOUND
        UI-->>Admin: Thông báo thương hiệu không tồn tại
    else [Đang có tin đăng listingCount > 0]
        DB-->>SVC: existing._count.listings > 0
        SVC-->>API: CatalogError(CONFLICT, 409)
        API-->>UI: 409 CONFLICT
        UI-->>Admin: Gợi ý dùng chức năng Gộp thương hiệu
    else [Thương hiệu rỗng listingCount == 0]
        SVC->>DB: brand.delete(id)
        SVC->>DB: recordAdminAudit(DELETE_BRAND)
        DB-->>SVC: Commit thành công
        SVC-->>API: { id, deleted: true }
        API-->>UI: 200 OK { data }
        UI-->>Admin: Cập nhật danh sách thương hiệu
    end
    deactivate DB
    deactivate SVC
    deactivate API
    deactivate UI
```

Biểu đồ tuần tự thể hiện quy trình bảo vệ toàn vẹn dữ liệu khi xóa thương hiệu: chặn xóa khi còn tin đăng và yêu cầu chuyển sang thao tác gộp thương hiệu.

### Hình 11.4 — Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

Use Case `UC-06` chỉ quản trị thực thể tham chiếu `Brand` và ghi `AdminAuditLog`, **không làm thay đổi trạng thái vòng đời (`status`) của các thực thể có máy trạng thái** (`Listing`, `PurchaseRequest`, `ExchangeOffer`, `Transaction`, `Report`, `User`).
