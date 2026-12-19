# Use Case: Đăng tin thiết bị

> TV3 - BA Lead & Listing Owner. Nguồn thực thi: main a3de171, feat/tv3-docs-and-business-fixes và cập nhật V2 (TV2 tiếp quản trên nhánh `feat/tv2-v2-listing-takeover`).

## 1. Thông tin chung

- **Mã Use Case:** UC-07.
- **Mức quan trọng:** Cao.
- **Tác nhân:** Chính: Thành viên đăng tin. Phụ: Không có actor hệ thống ngoài.
- **Sự kiện kích hoạt:** Mở /listings/create.
- **Endpoint:** `POST /api/listings và POST /api/listings/upload`.

## 2. Mô tả ngắn gọn

Đăng thiết bị kèm giá, thông số, nhóm/chi tiết tình trạng và gallery. Tạo tin sử dụng tiền kiểm Lớp 1, nên kết quả có thể ACTIVE hoặc PENDING. Upload riêng chỉ lưu file, ảnh bìa là phần tử đầu gallery.

## 3. Tiền điều kiện

- Có phiên JWT httpOnly hợp lệ; tài khoản ACTIVE và là thành viên USER/SELLER tương thích cũ. ADMIN không được ghi tin.
- Request ghi cùng origin; sellerId lấy từ phiên, không nhận quyền sở hữu hoặc status từ payload.

## 4. Luồng sự kiện cơ sở (Đăng tin)

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Thành viên | Mở /listings/create. |
| 2 | Elade | Kiểm tra quyền trang, tải Category/Brand và hiển thị biểu mẫu. |
| 3 | Thành viên | Nhập thiết bị, giá, nhóm tình trạng, chi tiết tự nhập và tùy chọn trao đổi; có thể upload/chọn bìa trước khi gửi. |
| 4 | Elade | Thực hiện S-1: kiểm tra origin/phiên, dữ liệu, gallery và chuẩn hóa tên catalog. |
| 5 | Elade | Thực hiện S-2: trong transaction, phân giải catalog, chấm điểm Lớp 1, tạo Listing và thông báo tự duyệt nếu có. |
| 6 | Elade | Trả 201 với Listing/moderation; chuyển đến /seller/listings và báo tự duyệt ACTIVE hoặc chờ duyệt PENDING. |

## 5. Các luồng con

- **S-1: Kiểm tra nội dung và ảnh**
  1. requireSeller cho USER/SELLER, chặn guest/ADMIN/LOCKED; kiểm tra cùng origin.
  2. Chuẩn hóa title 5–120, description >= 10, giá nguyên 1–2.147.483.647, condition trong bốn nhóm; specsJson object, conditionDetail 2–60 ký tự nếu có.
  3. Dùng validator/slug catalog TV2, tên tự nhập 2–60 ký tự, chặn URL/format-control/tên rác; gallery mới tối đa 5 đường dẫn hợp lệ.
- **S-2: Ghi tin và tiền kiểm tự động**
  1. Transaction tái dùng catalog cùng tên/slug chuẩn hóa; chỉ upsert khi chưa có, icon mới null.
  2. Gọi evaluateListingAutoModeration(tx, input). AUTO_APPROVED (ngưỡng <= 29) tạo ACTIVE, MANUAL_REVIEW (>= 30) tạo PENDING; điểm và quyết định thuộc helper TV2.
  3. ACTIVE có createNotification(LISTING_APPROVED, tx); trả DTO select an toàn và moderation.
- **S-3: Upload/gallery tùy chọn**
  1. POST /api/listings/upload nhận field file/files, 1–5 file, mỗi file > 0 và <= 5 × 1024 × 1024 byte; MIME khớp magic bytes JPEG/PNG/WebP.
  2. Kiểm tra cả lô trước khi ghi; tên UUID do server sinh, ghi public/uploads/listings bằng open wx, giữ thứ tự URL. Upload lỗi ghi dọn file đã tạo trong lô.
  3. Form thêm preview, gỡ URL hoặc đưa ảnh bìa lên vị trí 0. Chỉ lưu Listing khi người bán gửi form; gỡ ảnh chưa gắn tin/hủy form không có API xóa file riêng.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 3a | Bước 3/S-3 | Không chọn ảnh, hủy chọn file hoặc bỏ gỡ ảnh | Không upload/lưu tự động; tạo tin không có ảnh vẫn hợp lệ. | Bước 3 |
| 4a | S-1 | Guest/ADMIN/LOCKED/khác origin | 401/403, không tạo tin/file. | Kết thúc |
| 4b | S-1/S-3 | Payload, catalog, detail, số ảnh/kích thước/chữ ký sai | 400 VALIDATION_ERROR; giữ form/gallery cũ, không lưu lô lỗi. | Bước 3 |
| 5a | S-2 | MANUAL_REVIEW | 201/PENDING kèm reasons; không giả định mọi tin đều tự duyệt. | Bước 6 |
| 5b | S-2/S-3 | Lỗi DB/ghi file | 500; rollback tx nghiệp vụ hoặc dọn file của lô upload lỗi theo phạm vi từng request. | Bước 3 |
| 6a | Nhận phản hồi | Fetch/JSON phản hồi lỗi hoặc phiên hết hạn | Mở khóa, giữ input, lỗi tiếng Việt; không tự gửi lại. 401 hiển thị yêu cầu đăng nhập. | Kiểm tra danh sách rồi thử lại |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | title / description | Tiêu đề và mô tả | Có | trim 5–120 / >= 10 ký tự | Laptop 16 GB |
| 2 | price / condition | Giá VND và nhóm tình trạng | Có | Int 1–2.147.483.647; NEW/LIKE_NEW/GOOD/FAIR | 8500000 / GOOD |
| 3 | categoryId hoặc customCategoryName | Chọn danh mục hoặc nhập tên mới | Có | ID tồn tại hoặc tên 2–60, canonical hợp lệ | Laptop |
| 4 | brandId / customBrandName | Thương hiệu | Không | ID/null hoặc tên 2–60 hợp lệ | Dell |
| 5 | specsJson | Thông số JSON object, có conditionDetail tùy chọn | Không | giá trị string/number/boolean; detail string 2–60 | {"ram":"16 GB","conditionDetail":"Trầy nhẹ viền"} |
| 6 | imagesJson | Gallery theo thứ tự | Không | null hoặc chuỗi JSON <= 5 đường dẫn an toàn | ["/uploads/listings/<uuid>.png"] |
| 7 | file / files | Multipart cho upload riêng | Khi upload | 1–5; mỗi file > 0 và <= 5 MiB; MIME + magic bytes | image/png |
| 8 | allowExchange / exchangePreference | Nhận đổi và mong muốn | Không | boolean; ghi chú null khi tắt | true / Máy tính bảng |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | data.id / sellerId | Tin mới thuộc phiên | JSON / chuyển trang | 201 |
| 2 | data.status / moderation | ACTIVE hoặc PENDING, điểm/quyết định/reasons | Badge và thông báo | AUTO_APPROVED / MANUAL_REVIEW |
| 3 | data.urls | Upload trả URL theo thứ tự | Preview, bìa tại index 0 | /uploads/listings/<uuid>.png |
| 4 | error.code / message | Lỗi theo khuôn chung | Thông báo tiếng Việt | 400/401/403/500 |

## 9. Hậu điều kiện

- Listing mới ACTIVE/PENDING theo helper; catalog tái dùng hoặc upsert cùng tx, sellerId từ phiên.
- Chỉ auto-approved ghi LISTING_APPROVED trong tx. Upload chỉ ghi file, chưa tạo Listing.
- UI theo kết quả thực tế. Không lưu lý do duyệt vào cột không tồn tại hoặc lộ ghi chú admin.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| US-07.1 | Thành viên đăng tin | Là thành viên, tôi muốn đăng thiết bị với giá, danh mục và tình trạng chính xác để bán hoặc nhận trao đổi sau kiểm duyệt. | Cao - tạo nguồn cung có kiểm duyệt. | Dùng validator catalog TV2; quota theo người tạo cần TV2 bổ sung dữ liệu owner/thời gian. Kết quả chấm điểm hiện trả khi tạo, chưa có cột lưu lý do cho chủ tin. |
| US-07.2 | Thành viên đăng tin | Là thành viên, tôi muốn tải ảnh, xem trước và chọn ảnh bìa để trình bày thiết bị rõ ràng. | Cao - người xem nhận biết được thiết bị. | Upload và lưu tin là hai request. Ảnh không gắn vào tin khi hủy form chưa có cơ chế thu gom nền; cần thiết kế ownership/outbox cùng TV2 nếu mở rộng. |

### 10.2. Acceptance Criteria

#### User Story ID: `US-07.1`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| AC-07.1.1 | Happy, Security, Edge | thành viên ACTIVE đã đăng nhập, payload hợp lệ và tài khoản mới chưa đủ điều kiện tự duyệt như fixture F03 | gửi `POST /api/listings` | trả `201` với `status = "PENDING"`, `sellerId` lấy từ phiên và bỏ qua mọi `status`/`sellerId` giả mạo từ client. Trên main hiện hành, tài khoản đủ điều kiện tự duyệt được tạo ACTIVE theo `evaluateListingAutoModeration`, không lấy status từ payload. |
| AC-07.1.2 | Negative | giá ≤ 0 / số lẻ / vượt Prisma Int, tiêu đề/mô tả/condition/JSON sai, hoặc `categoryId`/`brandId` không tồn tại | gửi `POST /api/listings` | trả `400 VALIDATION_ERROR` và không ghi vào DB. |
| AC-07.1.3 | Security | request ghi đến từ origin khác | gọi POST/PATCH của module F03 | trả `403 FORBIDDEN` và không ghi dữ liệu. Đây là guard dùng chung cho các thao tác ghi tin. |
| AC-07.1.4 | Happy/Boundary, Negative | tên danh mục/thương hiệu tự nhập | tạo/sửa tin | dùng validator/slug của TV2, chuẩn hóa Unicode/khoảng trắng, giới hạn 2–60 ký tự, chặn tên rác/URL/ký tự điều khiển và tái sử dụng tên tương đương không phân biệt hoa thường/dấu; danh mục mới không gán emoji. |
| AC-07.1.5 | Negative, Happy/Boundary | tình trạng chi tiết tự nhập | lưu tin | condition vẫn thuộc bốn nhóm chuẩn, conditionDetail là chuỗi chuẩn hóa 2–60 ký tự trong specsJson; giữ nhóm đã chọn khi sửa và hiển thị chi tiết trong quản lý tin. |
| AC-07.1.6 | Happy/Boundary | kết quả tiền kiểm Lớp 1 từ helper TV2 | tạo tin | AUTO_APPROVED trả ACTIVE kèm thông báo cùng transaction; MANUAL_REVIEW trả PENDING kèm kết quả chấm điểm, còn sửa tin đã duyệt không tự duyệt lại. |
| AC-07.1.7 | Exception/Timeout | lỗi mạng khi tạo tin | POST không nhận được phản hồi | adapter báo lỗi tiếng Việt, không tự gửi lại; form mở khóa và giữ dữ liệu để người bán kiểm tra danh sách trước khi thử lại. |

#### User Story ID: `US-07.2`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| AC-07.2.1 | Happy, Happy/Boundary | người bán gửi 1–5 ảnh qua field multipart `file` hoặc `files` | MIME và chữ ký JPEG/PNG/WebP hợp lệ, mỗi ảnh ≤ 5 MB | API lưu ảnh với tên UUID, trả `201` và `data.urls` theo thứ tự tải lên. |
| AC-07.2.2 | Negative, Boundary | multipart thiếu ảnh, sai định dạng/chữ ký hoặc vượt giới hạn | gọi API upload | trả `400 VALIDATION_ERROR` và không lưu ảnh của lô lỗi. |
| AC-07.2.3 | Security | khách, tài khoản thiếu quyền bán hoặc request khác origin | gọi API upload | trả `401` hoặc `403` tương ứng. |
| AC-07.2.4 | Boundary, Regression | gallery mới hoặc gallery được chỉnh sửa | tạo/sửa tin | chỉ lưu tối đa 5 đường dẫn thuộc `/uploads/listings/` hoặc `/images/`, giữ đúng thứ tự và chặn path traversal. Tin cũ vẫn lưu được thay đổi nội dung khác khi giữ nguyên ảnh. |
| AC-07.2.5 | Happy | người bán gỡ ảnh hoặc chọn ảnh bìa | lưu tin | máy chủ lưu danh sách đã cập nhật với ảnh bìa ở đầu. Thay đổi gallery của tin `ACTIVE` hoặc `HIDDEN` đưa tin về `PENDING`. |
| AC-07.2.6 | Exception/Timeout | upload bị lỗi mạng | fetch thất bại | adapter báo lỗi tiếng Việt, không tự retry; form giữ gallery cũ, mở khóa và cho thử tải lại. |

Không áp dụng xung đột phiên bản cho POST tạo mới hoặc truy vấn SSR chỉ đọc. Khi có lỗi DB/tx không được ghi dở dang; không giả định mọi lỗi mạng đều chứng minh DB chưa commit. Chỉ đánh dấu Pass theo phạm vi kiểm thử đã chạy.

## 11. Các sơ đồ phân tích của Use Case

Lớp biên/điều khiển là facade cho component, Route Handler và hàm service có thật; entity khớp Prisma. Không tạo class TypeScript hoặc model DB mới từ ký pháp minh họa.

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

#### Hình 7.1 - Sơ đồ Hoạt động (Activity Diagram)

```mermaid
flowchart TD
    subgraph Actor["act UC-07 - Thành viên"]
        Start(("Bắt đầu")) --> A1["1. Mở form đăng tin"]
        A3["3. Nhập nội dung, tùy chọn ảnh và gửi"]
        A6["6. Nhận kết quả và trạng thái tin"]
    end
    subgraph System["Elade"]
        S2["2. Guard trang, tải catalog"]
        S4{"4. Phiên, dữ liệu, catalog và gallery hợp lệ?"}
        S5["5. Transaction phân giải catalog và tiền kiểm"]
        Risk{"AUTO_APPROVED?"}
        Active["Tạo ACTIVE và Notification trong tx"]
        Pending["Tạo PENDING để duyệt tay"]
        Error["Báo lỗi, giữ input; rollback tx nếu lỗi"]
        End((("Kết thúc")))
    end
    A1 --> S2 --> A3 --> S4
    S4 -->|"[không]"| Error --> End
    S4 -->|"[có]"| S5 --> Risk
    Risk -->|"[có]"| Active --> A6 --> End
    Risk -->|"[không]"| Pending --> A6
    S5 -->|"[DB hoặc thông báo lỗi]"| Error
```

Các bước 1–6 bám luồng chính; nhánh quyết định có guard và tách làn người dùng/hệ thống.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

#### Hình 7.2 - Sơ đồ Lớp phân tích (Class Diagram)

```mermaid
classDiagram
    class ListingForm { <<boundary>>
        +handleUpload(event) Promise
        +handleSubmit(event) Promise
    }
    class ListingRoutes { <<control>>
        +POST(request) Promise
    }
    class ListingService { <<control>>
        +createListing(sellerId, input) Promise
    }
    class ListingUpload { <<control>>
        +readUploadFiles(request) Promise
        +saveListingImages(files) Promise
    }
    class AutoModeration { <<control>>
        +evaluateListingAutoModeration(tx, input) Promise
    }
    class Listing { <<entity>>
        +String id
        +String sellerId
        +Int price
        +String condition
        +String specsJson
        +String imagesJson
        +String status
    }
    class User { <<entity>>
        +String id
        +String role
        +String status
    }
    class Category { <<entity>>
        +String id
        +String name
        +String slug
    }
    class Brand { <<entity>>
        +String id
        +String name
        +String slug
    }
    class Notification { <<entity>>
        +String userId
        +String type
        +String link
    }
    ListingForm ..> ListingRoutes : JSON
    ListingForm ..> ListingUpload : multipart
    ListingRoutes ..> ListingService : delegate
    ListingService ..> AutoModeration : decision
    ListingService ..> Listing : transaction
    ListingService ..> Notification : auto-approved
    User "1" --> "0..*" Listing : seller
    Category "1" --> "0..*" Listing : category
    Brand "0..1" --> "0..*" Listing : brand
```

Quan hệ là association/dependency, không tự gán composition khi FK không quy định vòng đời sở hữu.

### 11.3. Sơ đồ Tuần tự (Sequence Diagram)

#### Hình 7.3 - Sơ đồ Tuần tự (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor Member as Thành viên
    participant UI as ListingForm
    participant Upload as POST upload / upload.ts
    participant API as ListingRoutes.POST
    participant S as ListingService
    participant Risk as AutoModeration TV2
    participant DB as Prisma singleton / SQLite
    opt Chọn tải ảnh trước khi lưu
        Member->>UI: Chọn file và ảnh bìa
        UI->>Upload: multipart file/files, cookie
        activate Upload
        Upload->>Upload: Origin, requireSeller, số file, size, magic bytes
        alt File hợp lệ
            Upload-->>UI: 201 data.urls, preview theo thứ tự
        else Lô lỗi
            Upload-->>UI: 400/401/403/500 và error
        end
        deactivate Upload
    end
    Member->>UI: Gửi form (bước 3)
    UI->>API: POST JSON
    activate API
    API->>API: Origin, requireSeller, validateListingInput
    alt Guard/input không hợp lệ
        API-->>UI: 400/401/403, giữ form
    else Hợp lệ
        API->>S: createListing(user.id, input)
        activate S
        S->>DB: Transaction, resolveAndAssertCatalogReferences
        activate DB
        S->>Risk: evaluateListingAutoModeration(tx, input)
        activate Risk
        Risk-->>S: decision, riskScore, reasons
        deactivate Risk
        alt AUTO_APPROVED
            S->>DB: Tạo ACTIVE và LISTING_APPROVED Notification
        else MANUAL_REVIEW
            S->>DB: Tạo PENDING
        end
        DB-->>S: Commit hoặc lỗi/rollback
        deactivate DB
        S-->>API: Listing DTO và moderation hoặc lỗi
        deactivate S
        API-->>UI: 201 hoặc 500, error an toàn
    end
    deactivate API
    UI-->>Member: Kết quả thật, mở khóa khi lỗi
```

Các nhánh lỗi dừng luồng tương ứng; chỉ sau kiểm tra thành công mới đi tiếp. SSR đọc khác với mutation gọi HTTP.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

#### Hình 7.4 - Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

```mermaid
stateDiagram-v2
    state Choice <<choice>>
    [*] --> Choice : Tạo tin hợp lệ
    Choice --> ACTIVE : AUTO_APPROVED
    Choice --> PENDING : MANUAL_REVIEW
    note right of ACTIVE
        Notification cùng transaction
    end note
    note right of PENDING
        Chờ Admin, không công khai
    end note
```

State dùng hằng hiện hành; không tạo trạng thái DELETED. Các state machine PR/EO đầy đủ nằm trong phân tích chung.

- **Cập nhật V2 (`feat/tv2-v2-listing-takeover`):**
  - Giới hạn payload chặt chẽ trong `validation.ts`: `description <= 5000` ký tự, `exchangePreference <= 500` ký tự, `specsJson <= 4096` byte và tối đa `25` khóa; chặn prototype keys (`__proto__`, `constructor`, `prototype`), khóa rỗng/điều khiển và ký tự Unicode ẩn (`[\p{Cc}\p{Cf}]`).
  - Nạp sẵn danh mục/thương hiệu qua RSC (`initialCategories`/`initialBrands`) trong `ListingForm` để bỏ request fetch lặp khi mở trang `/listings/create`; bổ sung ranh giới `metadata`, `loading.tsx`, `error.tsx`.
  - Chuyển phân giải catalog sang helper TV2 (`findOrCreateCatalogCategory`/`Brand`), giữ fallback so khớp tên hiển thị chuẩn hóa cho slug cũ và áp dụng quota tự tạo catalog mới tối đa `5 / 24h`.
  - Truyền đầy đủ `exchangePreference` và `specsJson` vào tiền kiểm tự động Lớp 1 (`evaluateListingAutoModeration`).
  - Chống IDOR ghim ảnh upload của người khác (`upload-registry.ts`), chấp nhận alias MIME `image/jpg`, giới hạn upload `40 file / 10 phút` và tự động dọn ảnh mồ côi quá `24h` (`cleanupOrphanListingImages`).

Nguồn và truy vết: [service](../../../../src/features/listing/service.ts), [validation](../../../../src/features/listing/validation.ts), [upload](../../../../src/features/listing/upload.ts), [upload-registry](../../../../src/features/listing/upload-registry.ts), [đóng yêu cầu chờ](../../../../src/features/listing/pending-interests.ts), [dọn ảnh](../../../../src/features/listing/image-cleanup.ts), [state helper TV2](../../../../src/lib/listing-state.ts), [mã F03 và alias](../../../specs/003-listing/spec.md), [test cases](../../../03-kiemthu/use-cases/UC-07-dang-tin-thiet-bi/test-cases.md), [API TV3](../../../02-thietke/_api-tv3-listing.md).
