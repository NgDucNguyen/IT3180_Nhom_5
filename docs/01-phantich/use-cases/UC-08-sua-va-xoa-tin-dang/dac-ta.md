# Use Case: Sửa và xóa tin đăng

> TV3 - BA Lead & Listing Owner. Nguồn thực thi: main b812c98, feat/tv3-docs-and-business-fixes và cập nhật V2 (TV2 tiếp quản trên nhánh `feat/tv2-v2-listing-takeover`).

## 1. Thông tin chung

- **Mã Use Case:** UC-08.
- **Mức quan trọng:** Cao.
- **Tác nhân:** Chính: Chủ tin. Phụ: Người gửi yêu cầu mua và hai bên trao đổi nhận thông báo; không phải bên đồng khởi phát.
- **Sự kiện kích hoạt:** Mở /seller/listings, chọn Sửa tin cho một tin còn được sửa.
- **Endpoint:** `PATCH /api/listings/[id] và DELETE /api/listings/[id]`.

## 2. Mô tả ngắn gọn

Sửa nội dung/ảnh và xóa tin thuộc sở hữu theo điều kiện bảo toàn lịch sử. Sửa tin đã duyệt cần duyệt lại, đóng các đề nghị dựa trên thông tin cũ. Xóa vật lý bị chặn nếu đã phát sinh hồ sơ cần giữ, không dùng cách xóa dây chuyền dữ liệu của thành viên khác.

## 3. Tiền điều kiện

- Có phiên JWT httpOnly hợp lệ; tài khoản ACTIVE và là thành viên USER/SELLER tương thích cũ. ADMIN không được ghi tin.
- Request ghi cùng origin; sellerId lấy từ phiên, không nhận quyền sở hữu hoặc status từ payload.
- Tin phải tồn tại và thuộc người gọi khi thao tác; trạng thái/phiên bản được kiểm tra lại trong transaction.

## 4. Luồng sự kiện cơ sở (Sửa tin)

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Chủ tin | Mở /seller/listings, chọn Sửa tin cho một tin còn được sửa. |
| 2 | Elade | Hiển thị dữ liệu cũ, phiên bản updatedAt, cảnh báo duyệt lại và từ chối yêu cầu chờ khi đổi nội dung. |
| 3 | Chủ tin | Thay đổi nội dung, nhóm/chi tiết tình trạng hoặc gallery rồi chọn Lưu. |
| 4 | Elade | Thực hiện S-1: kiểm tra quyền, expectedUpdatedAt, trạng thái và dữ liệu sau chuẩn hóa. |
| 5 | Elade | Thực hiện S-2: CAS cập nhật, chuyển ACTIVE/HIDDEN/REJECTED cần duyệt về PENDING và từ chối PR/EO PENDING kèm thông báo cùng transaction. |
| 6 | Elade | Trả 200, dọn ảnh không còn tham chiếu sau commit, đóng modal và cập nhật danh sách/thông báo; báo riêng nếu còn ảnh chưa dọn. |

## 5. Các luồng con

- **S-1: Kiểm tra phiên bản và tính hợp lệ**
  1. Guard, ownership, id tồn tại; IN_TRANSACTION/SOLD/EXCHANGED không được sửa.
  2. expectedUpdatedAt nếu gửi phải là ISO UTC đúng phiên bản đã đọc; stale trả 409 trước khi ghi. Không gửi vẫn tương thích client cũ.
  3. Chuẩn hóa input/canonical catalog, giữ ảnh legacy khi gallery không đổi, giữ nhóm condition khi sửa conditionDetail.
- **S-2: Cập nhật và đóng yêu cầu cũ**
  1. Tính changed/needsReview. specsJson so sánh theo giá trị/kiểu sau parse, bỏ qua thứ tự khóa và khoảng trắng JSON; nếu tương đương giữ nguyên chuỗi gốc, status/updatedAt và yêu cầu chờ của ACTIVE/HIDDEN. Khác giá trị/kiểu hoặc thêm/xóa trường vẫn duyệt lại. REJECTED lưu lại vẫn về PENDING; thứ tự ảnh bìa không thay đổi theo quy tắc này.
  2. updateMany có id/sellerId/status/updatedAt cũ; count != 1 trả 409 và rollback.
  3. Khi gửi duyệt lại, chỉ PR/EO PENDING liên quan được chuyển REJECTED; EO xét cả targetListingId/offeredListingId. Thông báo buyer và hai bên offer nằm cùng tx. Không đổi trạng thái tin đối ứng.
  4. Sau commit dọn URL đã gỡ nếu là UUID upload và không còn listing nào tham chiếu. Không xóa /images, URL ngoài hoặc file dùng chung; ENOENT là đã dọn. I/O lỗi trả imageCleanupPending, DB đã lưu vẫn được báo đúng.
- **S-3: Xóa vật lý có kiểm soát (nhánh 1a)**
  1. Chủ tin chọn Xóa tin, đọc xác nhận và xác nhận; client gửi DELETE cùng expectedUpdatedAt.
  2. Chỉ cho PENDING/HIDDEN/REJECTED; chặn mọi Transaction chính/thứ hai và PR/EO/Report/Conversation/Message. Chặn thêm hồ sơ liên quan để bảo toàn dữ liệu và tránh FK/cascade xóa hội thoại.
  3. CAS deleteMany; bookmark cascade có sẵn. Trả 200 data.id, sau commit dọn ảnh không dùng chung. Nếu xóa hàng cuối trang > 1, UI chuyển về trang trước.
  4. Mất kết nối không có nghĩa DB chưa commit: UI báo lỗi, không tự retry, người bán kiểm tra danh sách trước khi thao tác lại.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1a | Bước 1 | Chọn Xóa tin thay cho Sửa | Thực hiện S-3; hộp xác nhận nêu rõ không phục hồi. | Kết thúc hoặc danh sách |
| 3a | Bước 3/S-3 | Hủy sửa hoặc hủy xác nhận xóa | Đóng modal, không gọi mutation. | Danh sách |
| 4a | S-1 | Phiên/role/ownership/id sai | 401/403/404; không ghi dữ liệu hoặc lộ dữ liệu riêng. | Kết thúc |
| 4b | S-1 | Input/JSON/gallery/version sai định dạng | 400, giữ form để sửa. | Bước 3 |
| 5a | S-2 | No-op ACTIVE/HIDDEN | 200, giữ status/updatedAt và các yêu cầu PENDING. | Bước 6 |
| 5b | S-2/S-3 | Stale/CAS không khớp, trạng thái khóa/cuối, lịch sử/hoạt động cản xóa | 409 CONFLICT, không đổi dữ liệu; yêu cầu tải lại/giữ ẩn. | Danh sách hoặc bước 3 |
| 5c | S-2 | Lỗi Notification | 500 và rollback Listing, PR/EO, Notification cùng tx. | Bước 3 |
| 6a | Dọn ảnh sau commit | File đã mất hoặc dọn ảnh bị lỗi I/O | ENOENT là đã dọn; lỗi khác 200 kèm imageCleanupPending và cảnh báo riêng. Không nói DB rollback. | Kết thúc |
| 6b | Nhận phản hồi | Mạng gián đoạn/timeout | Không tự retry; sửa giữ input, xóa giữ danh sách và báo lỗi để kiểm tra lại. | Đọc lại trước thao tác tiếp |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | id (path) | Tin cần sửa/xóa | Có | Tồn tại và thuộc phiên | cuid từ danh sách riêng |
| 2 | Các trường nội dung của UC-07 | PATCH một hoặc nhiều trường | Khi sửa | Ít nhất một trường hợp lệ; trạng thái/hệ thống không gán từ body | {"price":9000000} |
| 3 | imagesJson | Gallery mới hoặc null | Không | <= 5 URL nội bộ; giữ nguyên gallery legacy được bảo toàn | null để gỡ toàn bộ |
| 4 | expectedUpdatedAt | Phiên bản client đã đọc | Không; UI luôn gửi | ISO UTC đúng updatedAt hiện hành; sai định dạng 400, stale 409 | 2026-12-13T10:00:00.000Z |
| 5 | DELETE body | Chỉ phiên bản tùy chọn | Không | Không nhận sellerId/status để vượt guard | {"expectedUpdatedAt":"..."} |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | data (PATCH) | Tin đã cập nhật, status/updatedAt mới | Đóng modal, refresh card | 200/PENDING |
| 2 | data.id (DELETE) | ID đã xóa | Bỏ card, sửa phân trang khi cần | 200 |
| 3 | data.imageCleanupPending | Dọn ảnh có lỗi sau commit | Cảnh báo riêng, không nói rollback | true khi cần xử lý |
| 4 | error.code / message | 400/401/403/404/409/500 | Giữ dữ liệu khi sửa, thông báo rõ | CONFLICT khi version cũ |

## 9. Hậu điều kiện

- Sửa thay đổi tin đã duyệt đưa về PENDING; no-op ACTIVE/HIDDEN giữ updatedAt. PR/EO PENDING liên quan REJECTED và có thông báo cùng tx.
- Xóa chỉ trên trạng thái/điều kiện cho phép; không xóa Transaction hoặc hồ sơ module khác. Không có trạng thái DELETED trong DB.
- Dọn ảnh sau commit, giữ ảnh dùng chung. I/O có thể còn pending; UI báo đúng trạng thái đã lưu/xóa.
- Xung đột/guard/lỗi tx không ghi dở dang. Mạng mất phản hồi không chứng minh DB chưa commit.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| US-08.1 | Chủ tin | Là chủ tin, tôi muốn sửa nội dung và ảnh an toàn để thông tin mới được duyệt lại, không giữ các đề nghị dựa trên nội dung cũ. | Cao - chống đổi nội dung sau kiểm duyệt và bảo vệ người gửi yêu cầu. | TV2/TV8 cần thống nhất trường lý do từ chối công khai cho chủ tin; không đọc lộ ghi chú AdminAuditLog. Lỗi dọn ảnh sau commit được báo riêng. |
| US-08.2 | Chủ tin | Là chủ tin, tôi muốn xóa tin chưa có lịch sử cần bảo toàn để dọn tin và ảnh không sử dụng. | Trung bình - dọn dữ liệu mà giữ hồ sơ liên quan. | Chặn xóa nếu có Transaction, PR/EO, Report, Conversation hoặc Message để không xóa dữ liệu module khác. Xóa mềm cần TV2 duyệt schema; bookmark được cascade theo schema có sẵn. |

### 10.2. Acceptance Criteria

#### User Story ID: `US-08.1`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| AC-08.1.1 | Happy, Security/Rule | chủ tin thay đổi nội dung tin `ACTIVE`/`HIDDEN` hoặc lưu lại tin `REJECTED` | gửi `PATCH /api/listings/[id]` | cập nhật thành công (`200`) và chuyển về `PENDING` bằng helper TV2. Không được bỏ ẩn tin PENDING để lách duyệt; UI thông báo rõ "Chờ duyệt lại" khi sửa HIDDEN. |
| AC-08.1.2 | Negative, Security | tin đang `IN_TRANSACTION`/`SOLD`/`EXCHANGED` hoặc người gọi không phải chủ tin | gửi `PATCH /api/listings/[id]` | trả `409 CONFLICT` (trạng thái khóa/cuối) hoặc `403 FORBIDDEN` (sai chủ sở hữu). |
| AC-08.1.3 | Happy, Security, Edge | PATCH hợp lệ chỉ chứa một phần nội dung hoặc lưu không đổi nội dung | chủ tin lưu | Giữ các trường không gửi, owner/status hợp lệ và luật tắt trao đổi. specsJson tương đương theo giá trị/kiểu giữ JSON gốc, status/updatedAt và yêu cầu chờ; khác định dạng/thứ tự khóa không phải thay đổi nội dung. Khác giá trị/kiểu hoặc thêm/xóa trường phải duyệt lại; REJECTED gửi lại vẫn PENDING. |
| AC-08.1.4 | Negative, Conflict | PATCH rỗng/sai dữ liệu/tham chiếu catalog sai hoặc id không tồn tại | gửi cập nhật | trả 400 VALIDATION_ERROR hoặc 404 NOT_FOUND và không ghi nội dung hay trạng thái mới. |
| AC-08.1.5 | Happy/Boundary, Exception/Timeout | tin đã duyệt có yêu cầu mua/đổi PENDING | sửa nội dung thực sự | chuyển tin về PENDING, tự từ chối yêu cầu/offer liên quan ở cả hai vai trò và ghi thông báo cùng transaction; lỗi thông báo rollback tất cả, no-op giữ nguyên yêu cầu. |
| AC-08.1.6 | Happy/Boundary, Exception/Timeout | gallery thay đổi | sửa tin commit | dọn file upload không dùng chung theo quy tắc AC-F03-03-02-05; lỗi I/O trả imageCleanupPending cùng dữ liệu đã lưu. |
| AC-08.1.7 | Happy/Boundary | đang sửa mô tả tình trạng tự nhập | lưu | giữ nhóm condition người bán đã chọn và chuẩn hóa conditionDetail, không tự đổi về FAIR. |
| AC-08.1.8 | Exception/Timeout | mất kết nối khi lưu sửa | fetch thất bại | báo lỗi tiếng Việt, không tự retry; form giữ dữ liệu, mở khóa thao tác và không tự báo đã lưu. |

#### User Story ID: `US-08.2`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| AC-08.2.1 | Happy/Boundary | chủ tin ACTIVE và tin PENDING/HIDDEN/REJECTED không có hồ sơ liên quan cần giữ | DELETE /api/listings/[id] | trả 200, xóa tin và bookmark theo cascade có sẵn, không thay đổi tin khác. |
| AC-08.2.2 | Conflict | tin ACTIVE/IN_TRANSACTION/SOLD/EXCHANGED hoặc có Transaction ở vai trò listingId/secondaryListingId, kể cả giao dịch đã hủy/hoàn tất | xóa | trả 409 và giữ nguyên dữ liệu. |
| AC-08.2.3 | Conflict | tin đã có PurchaseRequest, ExchangeOffer, Report, Conversation hoặc Message liên quan | xóa | trả 409 để bảo toàn lịch sử các module khác; không xóa dây chuyền hồ sơ của người khác. Xóa mềm cần TV2 duyệt schema riêng. |
| AC-08.2.4 | Negative | guest, ADMIN, LOCKED, sai chủ, khác origin hoặc id không tồn tại | xóa | trả 401/403/404 đúng ngữ cảnh và không đổi dữ liệu. |
| AC-08.2.5 | Happy/Boundary | xóa tin hoặc gỡ ảnh | DB commit | chỉ dọn file UUID thuộc uploads/listings không còn được tin nào tham chiếu; không xóa ảnh dùng chung, /images hay URL ngoài. File đã mất được xem là đã dọn; lỗi I/O còn lại được báo imageCleanupPending, không giả vờ rollback DB đã commit. |
| AC-08.2.6 | Conflict | client gửi expectedUpdatedAt từ lần đọc trước | tin đã đổi | DELETE trả 409; phiên bản khớp được xóa nếu đủ điều kiện. Không có trường này vẫn tương thích client cũ. |
| AC-08.2.7 | Exception/Timeout | mất phản hồi DELETE | fetch thất bại | không tự retry/khẳng định đã xóa; hiện lỗi và cho người bán kiểm tra lại danh sách. |

Không áp dụng xung đột phiên bản cho POST tạo mới hoặc truy vấn SSR chỉ đọc. Khi có lỗi DB/tx không được ghi dở dang; không giả định mọi lỗi mạng đều chứng minh DB chưa commit. Chỉ đánh dấu Pass theo phạm vi kiểm thử đã chạy.

## 11. Các sơ đồ phân tích của Use Case

Lớp biên/điều khiển là facade cho component, Route Handler và hàm service có thật; entity khớp Prisma. Không tạo class TypeScript hoặc model DB mới từ ký pháp minh họa.

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

#### Hình 8.1 - Sơ đồ Hoạt động (Activity Diagram)

```mermaid
flowchart TD
    subgraph Actor["act UC-08 - Chủ tin"]
        Start(("Bắt đầu")) --> A1["1. Chọn tin trong quản lý"]
        Action{"Chọn sửa hay xóa?"}
        A3["3. Sửa nội dung, ảnh hoặc tình trạng"]
        Confirm{"Xác nhận xóa?"}
        A6["6. Xem kết quả; cảnh báo ảnh nếu có"]
    end
    subgraph System["Elade"]
        S2["2. Hiển thị dữ liệu và phiên bản"]
        S4{"4. Quyền, phiên bản, trạng thái và input hợp lệ?"}
        S5["5. CAS sửa trong tx; duyệt lại và đóng PR/EO chờ"]
        GuardDelete{"S-3. Trạng thái hợp lệ, không lịch sử hoặc hồ sơ liên quan?"}
        Delete["CAS xóa Listing trong tx"]
        Clean["Sau commit: dọn UUID không còn tham chiếu"]
        Error["400/401/403/404/409/500; không ghi dở dang"]
        End((("Kết thúc")))
    end
    A1 --> S2 --> Action
    Action -->|"[sửa]"| A3 --> S4
    S4 -->|"[có]"| S5 --> Clean --> A6 --> End
    S4 -->|"[không]"| Error --> End
    S5 -->|"[lỗi thông báo hoặc CAS]"| Error
    Action -->|"[xóa]"| Confirm
    Confirm -->|"[hủy]"| End
    Confirm -->|"[đồng ý]"| GuardDelete
    GuardDelete -->|"[không]"| Error
    GuardDelete -->|"[có]"| Delete --> Clean
    Delete -->|"[xung đột]"| Error
```

Các bước 1–6 bám luồng chính; nhánh quyết định có guard và tách làn người dùng/hệ thống.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

#### Hình 8.2 - Sơ đồ Lớp phân tích (Class Diagram)

```mermaid
classDiagram
    class SellerListings { <<boundary>>
        +removeListing() Promise
        +saved(listing) void
    }
    class ListingForm { <<boundary>>
        +handleSubmit(event) Promise
    }
    class ListingItemRoute { <<control>>
        +PATCH(request, context) Promise
        +DELETE(request, context) Promise
    }
    class ListingService { <<control>>
        +editListing(sellerId, id, input, expectedUpdatedAt) Promise
        +deleteListing(sellerId, id, expectedUpdatedAt) Promise
    }
    class PendingInterests { <<control>>
        +rejectPendingListingInterests(tx, listing, reason) Promise
    }
    class ImageCleanup { <<control>>
        +cleanupListingImages(urls) Promise
    }
    class Listing { <<entity>>
        +String id
        +String sellerId
        +String status
        +DateTime updatedAt
    }
    class PurchaseRequest { <<entity>>
        +String id
        +String buyerId
        +String status
    }
    class ExchangeOffer { <<entity>>
        +String targetListingId
        +String offeredListingId
        +String proposerId
        +String receiverId
        +String status
    }
    class Transaction { <<entity>>
        +String listingId
        +String secondaryListingId
        +String status
    }
    SellerListings ..> ListingItemRoute : DELETE
    ListingForm ..> ListingItemRoute : PATCH
    ListingItemRoute ..> ListingService : delegate
    ListingService ..> Listing : CAS
    ListingService ..> PendingInterests : same transaction
    ListingService ..> ImageCleanup : after commit
    Listing "1" --> "0..*" PurchaseRequest : listing
    Listing "1" --> "0..*" ExchangeOffer : target or offered
    Listing "1" --> "0..*" Transaction : primary or secondary
```

Quan hệ là association/dependency, không tự gán composition khi FK không quy định vòng đời sở hữu.

### 11.3. Sơ đồ Tuần tự (Sequence Diagram)

#### Hình 8.3 - Sơ đồ Tuần tự (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor Owner as Chủ tin
    participant UI as ListingForm / SellerListings
    participant API as ListingItemRoute
    participant S as ListingService
    participant Close as PendingInterests
    participant DB as Prisma singleton / SQLite
    participant Files as ImageCleanup / upload local
    Owner->>UI: Lưu sửa hoặc xác nhận xóa
    UI->>API: PATCH hoặc DELETE, expectedUpdatedAt
    activate API
    API->>API: Origin, requireSeller, JSON/version validation
    API->>S: editListing hoặc deleteListing
    activate S
    S->>DB: Transaction, getOwnedListing và version/state
    activate DB
    alt Guard, trạng thái hoặc phiên bản sai
        DB-->>S: Không ghi hoặc rollback
        S-->>API: 403/404/409 hoặc validation 400
    else Sửa nội dung thực sự
        S->>DB: CAS updateMany và gửi duyệt lại nếu cần
        S->>Close: rejectPendingListingInterests(tx, row, edited)
        activate Close
        Close->>DB: PR/EO PENDING -> REJECTED và createNotifications
        Close-->>S: Thành công hoặc lỗi để rollback cả tx
        deactivate Close
    else No-op ACTIVE/HIDDEN
        S->>S: Trả row cũ, không ghi hoặc đóng yêu cầu
    else Xóa hợp lệ
        S->>DB: Kiểm tra Transaction, PR/EO, Report, Conversation, Message
        S->>DB: CAS deleteMany nếu không có hồ sơ cần giữ
    end
    DB-->>S: Commit hoặc rollback
    deactivate DB
    opt DB đã commit và có URL đã gỡ/xóa
        S->>Files: cleanupListingImages(urls)
        activate Files
        Files->>DB: Kiểm tra tham chiếu còn dùng chung
        Files->>Files: unlink UUID an toàn, bỏ qua ENOENT
        Files-->>S: imageCleanupPending nếu I/O còn lỗi
        deactivate Files
    end
    S-->>API: DTO/id hoặc DomainError
    deactivate S
    API-->>UI: 200 hoặc 400/401/403/404/409/500
    deactivate API
    UI-->>Owner: Refresh khi thành công, lỗi giữ dữ liệu sửa
    Note over S,Files: Filesystem sau commit không cùng rollback DB, cờ cảnh báo thể hiện đúng kết quả
```

Các nhánh lỗi dừng luồng tương ứng; chỉ sau kiểm tra thành công mới đi tiếp. SSR đọc khác với mutation gọi HTTP.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

#### Hình 8.4 - Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

```mermaid
stateDiagram-v2
    ACTIVE --> PENDING : Sửa nội dung thực sự, đóng yêu cầu chờ
    HIDDEN --> PENDING : Sửa nội dung, đóng yêu cầu còn chờ
    REJECTED --> PENDING : Lưu gửi duyệt lại
    PENDING --> [*] : DELETE hợp lệ, không lịch sử
    HIDDEN --> [*] : DELETE hợp lệ, không lịch sử
    REJECTED --> [*] : DELETE hợp lệ, không lịch sử
    note right of PENDING
        Sửa PENDING vẫn PENDING
        No-op ACTIVE/HIDDEN giữ status và updatedAt
        Kết thúc do DELETE là mất bản ghi, không có status DELETED
    end note
```

State dùng hằng hiện hành; không tạo trạng thái DELETED. Các state machine PR/EO đầy đủ nằm trong phân tích chung.

- **Cập nhật V2 (`feat/tv2-v2-listing-takeover`):**
  - Vá lỗ hổng bait-and-switch: khi chủ tin sửa nội dung thực sự của tin đang `PENDING`, hệ thống cũng gọi `rejectPendingListingInterests(tx, row, "edited")` để từ chối các `PurchaseRequest` và `ExchangeOffer` `PENDING` còn tồn đọng.
  - Hỗ trợ body `0-byte` (`ReadableStream` rỗng) trên `DELETE /api/listings/[id]` trong `readMutationVersion` bằng cách đọc `request.text().trim()` trước khi `JSON.parse`.
  - Kiểm tra quyền sở hữu ảnh upload (`assertListingImagesOwnership`) khi sửa gallery tin đăng để chặn IDOR ghim ảnh của người bán khác.

Nguồn và truy vết: [service](../../../../src/features/listing/service.ts), [validation](../../../../src/features/listing/validation.ts), [upload](../../../../src/features/listing/upload.ts), [upload-registry](../../../../src/features/listing/upload-registry.ts), [đóng yêu cầu chờ](../../../../src/features/listing/pending-interests.ts), [dọn ảnh](../../../../src/features/listing/image-cleanup.ts), [state helper TV2](../../../../src/lib/listing-state.ts), [mã F03 và alias](../../../specs/003-listing/spec.md), [test cases](../../../03-kiemthu/use-cases/UC-08-sua-va-xoa-tin-dang/test-cases.md), [API TV3](../../../02-thietke/_api-tv3-listing.md).
