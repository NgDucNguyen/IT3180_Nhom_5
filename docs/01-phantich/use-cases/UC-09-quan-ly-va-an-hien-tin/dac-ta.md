# Use Case: Quản lý và ẩn/hiện tin

> TV3 - BA Lead & Listing Owner. Nguồn thực thi: main b812c98, feat/tv3-docs-and-business-fixes và cập nhật V2 (TV2 tiếp quản trên nhánh `feat/tv2-v2-listing-takeover`).

## 1. Thông tin chung

- **Mã Use Case:** UC-09.
- **Mức quan trọng:** Cao.
- **Tác nhân:** Chính: Thành viên/chủ tin. Phụ: Người gửi yêu cầu mua và hai bên trao đổi nhận thông báo; không phải bên đồng khởi phát.
- **Sự kiện kích hoạt:** Mở /seller/listings.
- **Endpoint:** `GET /api/listings?mine=true và PATCH /api/listings/[id]/hide`.

## 2. Mô tả ngắn gọn

Quản lý toàn bộ tin cá nhân bằng danh sách, bộ lọc và phân trang. Chủ tin ẩn/bỏ ẩn tin đã duyệt qua xác nhận có version. Ẩn đóng yêu cầu chờ kèm thông báo, bỏ ẩn chỉ khôi phục khả dụng.

## 3. Tiền điều kiện

- Có phiên JWT httpOnly hợp lệ; tài khoản ACTIVE và là thành viên USER/SELLER tương thích cũ. ADMIN không được ghi tin.
- Request ghi cùng origin; sellerId lấy từ phiên, không nhận quyền sở hữu hoặc status từ payload.
- Tin phải tồn tại và thuộc người gọi khi thao tác; trạng thái/phiên bản được kiểm tra lại trong transaction.

## 4. Luồng sự kiện cơ sở (Xem và ẩn tin)

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Thành viên | Mở /seller/listings. |
| 2 | Elade | Guard trang, lấy user.id và truy vấn đồng thời danh sách/count trong transaction đọc. |
| 3 | Thành viên | Chọn trạng thái/trang hoặc chọn Ẩn tin trên một tin ACTIVE. |
| 4 | Elade | Hiển thị xác nhận ẩn, nêu rõ yêu cầu mua/trao đổi chờ sẽ bị từ chối. |
| 5 | Thành viên | Xác nhận thao tác ẩn tin. |
| 6 | Elade | Thực hiện S-2: kiểm tra phiên bản/quyền, CAS ACTIVE sang HIDDEN, đóng PR/EO PENDING và ghi Notification cùng transaction; trả 200 và refresh danh sách. Bỏ ẩn thực hiện nhánh 5a, không hồi sinh yêu cầu cũ. |

## 5. Các luồng con

- **S-1: Đọc/lọc tin cá nhân**
  1. Trang SSR dùng requireListingPageUser, USER/SELLER được truy cập, guest chuyển login và ADMIN chuyển admin.
  2. getSellerListings chỉ where sellerId từ phiên, đọc items/count trong transaction. GET API riêng yêu cầu mine=true; sellerId nếu có phải bằng phiên.
  3. Hỗ trợ đủ bảy trạng thái, page/limit và thứ tự createdAt DESC, id DESC. limit tối đa 100; UI 20 tin/trang, rỗng có hướng dẫn phù hợp.
  4. Khi trang SSR vượt trang cuối sau sửa/ẩn/bỏ ẩn hoặc thay đổi dữ liệu, redirect về trang cuối hợp lệ, giữ status filter. Trang đầu rỗng và trang còn hợp lệ không redirect. GET API vẫn trả đúng page được yêu cầu, không đổi hợp đồng cho client khác.
- **S-2: Ẩn/bỏ ẩn**
  1. API ghi dùng requireSeller, kiểm tra origin/ownership/expectedUpdatedAt; assertListingTransition của TV2 kiểm tra cạnh ACTIVE <-> HIDDEN.
  2. CAS updateMany trước khi đóng các PR/EO PENDING. Ẩn ghi REJECTED/Notification cùng transaction; lỗi bất kỳ rollback tất cả.
  3. Bỏ ẩn chỉ đổi HIDDEN sang ACTIVE, không khôi phục yêu cầu/offer đã kết thúc. PENDING không thể dùng API này để tự duyệt.
- **S-3: Hiển thị và thao tác tiếp**
  1. Card có StatusBadge, nhóm condition, conditionDetail, danh mục/hãng, giá và ngày đăng.
  2. Sửa/xóa chuyển sang UC-08; tin khóa/cuối không có các nút không hợp lệ. Xác nhận ẩn/xóa có thể hủy mà không gọi API.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 2a | S-1 | Guest/ADMIN mở trang quản lý | Redirect /login hoặc /admin; GET API thiếu phiên 401. | Trang đích |
| 2b | S-1 | mine/status/page quá lớn/sellerId sai | 400 hoặc 403; trang SSR bỏ status không hợp lệ trước query. | Bộ lọc |
| 2c | S-1 | Chưa có tin hoặc bộ lọc rỗng | EmptyState theo ngữ cảnh, không coi là lỗi. | Đăng tin/đổi bộ lọc |
| 2d | S-1 | Trang hiện tại vượt trang cuối, kể cả sau mutation | SSR redirect về trang cuối hợp lệ và giữ bộ lọc; không báo rỗng khi trang khác vẫn có tin. | Trang hợp lệ |
| 4a | Xác nhận | Hủy hộp thoại | Không gọi PATCH; giữ trạng thái/yêu cầu. | Danh sách |
| 5a | S-2 | Chọn Bỏ ẩn trên HIDDEN | 200/ACTIVE, không phát lại/hồi sinh PR/EO. | Bước 6 |
| 5b | S-2 | PENDING/REJECTED/IN_TRANSACTION/SOLD/EXCHANGED hoặc version stale | 409; không đảo trạng thái, không đóng sai yêu cầu. | Tải lại danh sách |
| 5c | S-2 | Lỗi Notification | 500, rollback status/PR/EO/thông báo. | Danh sách |
| 6a | Query/phản hồi | Lỗi DB, mạng hoặc timeout | API 500 an toàn; adapter mutation báo lỗi tiếng Việt, mở khóa và không tự retry thao tác toggle. | Tải lại/thử lại có chủ đích |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | mine | Nhánh GET tin riêng | Có với API | true | ?mine=true |
| 2 | status | Lọc bảy trạng thái | Không | LISTING_STATUS hợp lệ; UI bỏ giá trị lạ | HIDDEN |
| 3 | page / limit | Phân trang | Không | page >= 1, limit 1–100; mặc định 20; tích page*limit an toàn | page=2&limit=20 |
| 4 | sellerId | Kiểm tra tương thích client cũ | Không | Nếu gửi phải trùng user.id từ phiên | ID của phiên |
| 5 | id / expectedUpdatedAt | PATCH hide: tin và phiên bản | id có; version tùy chọn | Own ACTIVE/HIDDEN, ISO UTC nếu có | {"expectedUpdatedAt":"..."} |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | data.items / page / limit / total | Danh sách tin riêng và phân trang | Card/EmptyState/Pagination | Đủ bảy trạng thái |
| 2 | data.status / updatedAt | Kết quả hide/unhide | Badge, nút thao tác và thông báo | HIDDEN hoặc ACTIVE |
| 3 | Notification | Từ chối yêu cầu chờ khi ẩn | Người liên quan đọc ở trang của họ | /buyer/requests hoặc /exchanges |
| 4 | error.code / message | Lỗi quyền/query/version/trạng thái | Không hiển thị dữ liệu người khác | 400/401/403/404/409/500 |

## 9. Hậu điều kiện

- Đọc không đổi dữ liệu. Chỉ tin thuộc phiên được trả; items/count theo cùng snapshot transaction.
- Ẩn đổi ACTIVE -> HIDDEN, đóng PR/EO PENDING và ghi Notification; bỏ ẩn HIDDEN -> ACTIVE, không khôi phục request cuối.
- Hủy xác nhận/no-op/stale không làm thay đổi dữ liệu ngoài luật. Danh sách hiển thị nhóm và chi tiết tình trạng.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| US-09.1 | Thành viên đăng tin | Là thành viên, tôi muốn xem, lọc và phân trang toàn bộ tin của mình để theo dõi tình trạng. | Cao - chỉ thấy đúng dữ liệu sở hữu. | Trang SSR gọi service trực tiếp, không tự gọi API GET. UC truy vấn không có xung đột ghi 409; lỗi query trả khuôn API 500 khi gọi endpoint. |
| US-09.2 | Chủ tin | Là chủ tin, tôi muốn ẩn hoặc bỏ ẩn tin đã duyệt để tạm dừng hay tiếp tục nhận yêu cầu. | Cao - kiểm soát khả dụng và thông báo các bên. | Ẩn tự từ chối yêu cầu chờ. Bỏ ẩn chỉ khôi phục hiển thị, người quan tâm phải gửi yêu cầu mới; không khôi phục bản ghi REJECTED. |

### 10.2. Acceptance Criteria

#### User Story ID: `US-09.1`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| AC-09.1.1 | Happy, Edge | người dùng đã đăng nhập có nhiều tin ở các trạng thái khác nhau | gọi `GET /api/listings?mine=true` | trả `200` gồm đủ trạng thái của riêng user đó, sắp xếp mới nhất trước và đúng cấu trúc `{ items, page, limit, total }`. |
| AC-09.1.2 | Security | Guest, phiên hỏng, tài khoản LOCKED hoặc user truyền `sellerId` của người khác | gọi `GET /api/listings?mine=true` | trả `401` (thiếu/hỏng phiên) hoặc `403` (LOCKED/sai chủ sở hữu). |
| AC-09.1.3 | Edge, Negative | các tham số query cần chuẩn hóa hoặc không hợp lệ | lấy tin cá nhân | page/limit bắt đầu từ 1, limit tối đa 100; thiếu `mine=true`, status sai hoặc page vượt giới hạn số an toàn trả `400 VALIDATION_ERROR`. |
| AC-09.1.4 | Exception/Timeout | lỗi hoặc timeout truy vấn | GET tin riêng | trả 500 INTERNAL_ERROR theo khuôn chuẩn, không trả dữ liệu người khác hoặc stack trace cho client. |
| AC-09.1.5 | Regression, Boundary | Trang quản lý có bộ lọc và page vượt trang cuối sau sửa/ẩn/bỏ ẩn hoặc dữ liệu thay đổi | SSR tải lại | Chuyển về trang cuối hợp lệ và giữ status; trang đầu rỗng/trang còn hợp lệ không redirect. GET API giữ nguyên hợp đồng page/limit/total. |

#### User Story ID: `US-09.2`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| AC-09.2.1 | Happy | tin thuộc chủ sở hữu đang `ACTIVE` hoặc `HIDDEN` | gửi `PATCH /api/listings/[id]/hide` | chuyển đổi `ACTIVE → HIDDEN` hoặc `HIDDEN → ACTIVE` và trả `200`. |
| AC-09.2.2 | Negative, Security | tin đang `PENDING`, `IN_TRANSACTION`, `SOLD`, `EXCHANGED`, `REJECTED` hoặc sai chủ tin | gửi `PATCH /api/listings/[id]/hide` | trả `409 CONFLICT` hoặc `403 FORBIDDEN`. |
| AC-09.2.3 | Happy/Boundary, Exception/Timeout | tin ACTIVE có yêu cầu mua/đổi chờ | chủ tin ẩn | các PENDING liên quan chuyển REJECTED và thông báo cùng transaction; lỗi rollback, bỏ ẩn không hồi sinh yêu cầu. |
| AC-09.2.4 | Conflict | expectedUpdatedAt cũ | ẩn/bỏ ẩn | trả 409 và không đảo nhầm trạng thái; phiên bản khớp được thao tác theo state machine. |
| AC-09.2.5 | Exception/Timeout | mất kết nối khi ẩn/bỏ ẩn | fetch thất bại | hiện lỗi tiếng Việt, mở khóa thao tác và không tự gửi lại để tránh đảo trạng thái hai lần. |

Không áp dụng xung đột phiên bản cho POST tạo mới hoặc truy vấn SSR chỉ đọc. Khi có lỗi DB/tx không được ghi dở dang; không giả định mọi lỗi mạng đều chứng minh DB chưa commit. Chỉ đánh dấu Pass theo phạm vi kiểm thử đã chạy.

## 11. Các sơ đồ phân tích của Use Case

Lớp biên/điều khiển là facade cho component, Route Handler và hàm service có thật; entity khớp Prisma. Không tạo class TypeScript hoặc model DB mới từ ký pháp minh họa.

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

#### Hình 9.1 - Sơ đồ Hoạt động (Activity Diagram)

```mermaid
flowchart TD
    subgraph Actor["act UC-09 - Thành viên"]
        Start(("Bắt đầu")) --> A1["1. Mở quản lý tin"]
        A3["3. Lọc, chuyển trang hoặc chọn ẩn/bỏ ẩn"]
        A5{"5. Xác nhận thao tác?"}
        A6["6. Xem danh sách và trạng thái mới"]
    end
    subgraph System["Elade"]
        S2["2. Guard SSR và query tin của phiên"]
        S4["4. Hiển thị xác nhận và hệ quả với yêu cầu chờ"]
        Valid{"Own ACTIVE/HIDDEN và phiên bản còn đúng?"}
        CAS["CAS đổi trạng thái trong tx"]
        Hidden{"Đang ẩn ACTIVE thành HIDDEN?"}
        Reject["PR/EO PENDING -> REJECTED và Notification cùng tx"]
        Error["Từ chối hoặc rollback, hiện lỗi"]
        End((("Kết thúc")))
    end
    A1 --> S2 --> A3
    A3 -->|"[lọc/trang]"| S2
    A3 -->|"[ẩn/bỏ ẩn]"| S4 --> A5
    A5 -->|"[hủy]"| End
    A5 -->|"[đồng ý]"| Valid
    Valid -->|"[không]"| Error --> End
    Valid -->|"[có]"| CAS --> Hidden
    Hidden -->|"[có]"| Reject --> A6 --> End
    Hidden -->|"[không: bỏ ẩn]"| A6
    Reject -->|"[thông báo lỗi]"| Error
```

Các bước 1–6 bám luồng chính; nhánh quyết định có guard và tách làn người dùng/hệ thống.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

#### Hình 9.2 - Sơ đồ Lớp phân tích (Class Diagram)

```mermaid
classDiagram
    class SellerListingsPage { <<boundary>>
        +SellerListingsPage(searchParams) Promise
    }
    class SellerListings { <<boundary>>
        +toggleVisibility() Promise
    }
    class ListingService { <<control>>
        +getSellerListings(sellerId, params) Promise
        +toggleListingVisibility(sellerId, id, expectedUpdatedAt) Promise
    }
    class ListingVisibilityRoute { <<control>>
        +PATCH(request, context) Promise
    }
    class PendingInterests { <<control>>
        +rejectPendingListingInterests(tx, listing, reason) Promise
    }
    class Listing { <<entity>>
        +String id
        +String sellerId
        +String status
        +DateTime updatedAt
    }
    class Notification { <<entity>>
        +String userId
        +String type
        +String message
        +String link
    }
    SellerListingsPage ..> ListingService : SSR query
    SellerListings ..> ListingVisibilityRoute : PATCH
    ListingVisibilityRoute ..> ListingService : delegate
    ListingService ..> Listing : query or CAS
    ListingService ..> PendingInterests : hide transaction
    PendingInterests ..> Notification : atomic createNotifications
```

Quan hệ là association/dependency, không tự gán composition khi FK không quy định vòng đời sở hữu.

### 11.3. Sơ đồ Tuần tự (Sequence Diagram)

#### Hình 9.3 - Sơ đồ Tuần tự (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor Owner as Thành viên / Chủ tin
    participant Page as SellerListingsPage SSR
    participant UI as SellerListings
    participant API as ListingVisibilityRoute
    participant S as ListingService
    participant Close as PendingInterests
    participant DB as Prisma singleton / SQLite
    Owner->>Page: GET /seller/listings?status&page
    activate Page
    Page->>Page: requireListingPageUser, chuẩn hóa query
    Page->>S: getSellerListings(user.id, params)
    activate S
    S->>DB: Transaction findMany và count, sellerId từ phiên
    DB-->>S: Items và total
    S-->>Page: DTO phân trang
    deactivate S
    Page-->>Owner: Card, EmptyState và Pagination
    deactivate Page
    Owner->>UI: Chọn ẩn/bỏ ẩn và xác nhận
    UI->>API: PATCH hide, expectedUpdatedAt
    activate API
    API->>S: toggleListingVisibility(user.id, id, version)
    activate S
    S->>DB: Transaction, ownership/version và assertListingTransition
    activate DB
    alt Guard/stale/trạng thái sai
        DB-->>S: Không ghi, DomainError
    else ACTIVE -> HIDDEN
        S->>DB: CAS updateMany
        S->>Close: rejectPendingListingInterests(tx, row, hidden)
        activate Close
        Close->>DB: Đóng PR/EO chờ và ghi Notification
        Close-->>S: Thành công hoặc lỗi/rollback
        deactivate Close
    else HIDDEN -> ACTIVE
        S->>DB: CAS updateMany, không hồi sinh PR/EO
    end
    DB-->>S: Commit hoặc rollback
    deactivate DB
    S-->>API: Listing DTO hoặc lỗi
    deactivate S
    API-->>UI: 200 hoặc 400/401/403/404/409/500
    deactivate API
    UI-->>Owner: Refresh trạng thái hoặc báo lỗi, không tự retry toggle
```

Các nhánh lỗi dừng luồng tương ứng; chỉ sau kiểm tra thành công mới đi tiếp. SSR đọc khác với mutation gọi HTTP.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

#### Hình 9.4 - Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

```mermaid
stateDiagram-v2
    ACTIVE --> HIDDEN : Chủ tin xác nhận ẩn, PR/EO chờ bị từ chối
    HIDDEN --> ACTIVE : Chủ tin bỏ ẩn, không hồi sinh PR/EO
    note right of ACTIVE
        Chỉ cạnh được helper TV2 cho phép
        Stale hoặc hủy xác nhận không đổi trạng thái
    end note
    note right of HIDDEN
        Sửa nội dung HIDDEN phải sang PENDING ở UC-08
        Không thể bỏ ẩn PENDING bằng UC-09
    end note
```

State dùng hằng hiện hành; không tạo trạng thái DELETED. Các state machine PR/EO đầy đủ nằm trong phân tích chung.

- **Cập nhật V2 (`feat/tv2-v2-listing-takeover`):**
  - Bổ sung `POST /api/listings/[id]/relist` và nút "Đăng lại" (kèm `ConfirmDialog`) cho tin ở trạng thái `SOLD`, `EXCHANGED`, hoặc `REJECTED`; từ chối `409 CONFLICT` với các trạng thái khác.
  - Bổ sung `POST /api/listings/[id]/bump` và nút "Đẩy tin" cho tin `ACTIVE` với cooldown `24h` (`BUMP_COOLDOWN_MS`); trả `429 RATE_LIMITED` nếu đẩy lại trong vòng `24h` và `409 CONFLICT` nếu tin không `ACTIVE`.
  - Siết guard `INT32_MAX` cho tham số `page` trong `getSellerListingFilters` để chặn tràn số nguyên khi lọc `GET /api/listings?mine=true`.
  - Hỗ trợ body `0-byte` (`ReadableStream` rỗng) trên `PATCH /api/listings/[id]/hide`.
  - Bổ sung `metadata`, `loading.tsx`, `error.tsx` cho route `/seller/listings`.

Nguồn và truy vết: [service](../../../../src/features/listing/service.ts), [validation](../../../../src/features/listing/validation.ts), [upload](../../../../src/features/listing/upload.ts), [relist route](../../../../src/app/api/listings/[id]/relist/route.ts), [bump route](../../../../src/app/api/listings/[id]/bump/route.ts), [đóng yêu cầu chờ](../../../../src/features/listing/pending-interests.ts), [dọn ảnh](../../../../src/features/listing/image-cleanup.ts), [state helper TV2](../../../../src/lib/listing-state.ts), [mã F03 và alias](../../../specs/003-listing/spec.md), [test cases](../../../03-kiemthu/use-cases/UC-09-quan-ly-va-an-hien-tin/test-cases.md), [API TV3](../../../02-thietke/_api-tv3-listing.md).
