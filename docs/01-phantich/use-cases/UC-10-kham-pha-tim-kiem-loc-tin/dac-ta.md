# Use Case: Khám phá, tìm kiếm, lọc và xem chi tiết tin đăng

## 1. Thông tin chung
- **Mã Use Case:** UC-10
- **Mức quan trọng:** Cao
- **Tác nhân:** `(abstract) Người dùng` (gồm Khách vãng lai, Thành viên, Quản trị viên)
- **Sự kiện kích hoạt:** Người dùng truy cập trang chủ (`/`), trang Khám phá (`/listings`), nhập từ khóa tìm kiếm, chọn bộ lọc hoặc nhấn vào một thẻ tin đăng (`/listings/[id]`).

## 2. Mô tả ngắn gọn
Use Case mô tả toàn bộ quá trình người dùng duyệt tin nổi bật trên trang chủ Elade, tìm kiếm thiết bị điện tử theo từ khóa (hỗ trợ tiếng Việt có dấu và không dấu), lọc kết hợp nhiều tiêu chí (danh mục, thương hiệu, khu vực, tình trạng, khoảng giá, nhận trao đổi), sắp xếp, chuyển chế độ Lưới/Danh sách và xem trang chi tiết thiết bị kèm thư viện ảnh phóng to (Lightbox) và tin liên quan.

## 3. Tiền điều kiện
- Hệ thống đã có dữ liệu danh mục (`Category`), thương hiệu (`Brand`) và tin đăng (`Listing`) trong CSDL SQLite.
- Không yêu cầu đăng nhập đối với tin ở trạng thái `ACTIVE`; riêng tin `PENDING`, `HIDDEN` hoặc `REJECTED` chỉ hiển thị khi người xem đã đăng nhập là chính chủ tin (`sellerId`) hoặc `ADMIN`.

## 4. Luồng sự kiện cơ sở (Khám phá, tìm kiếm và xem chi tiết tin)
1. Người dùng truy cập trang chủ (`/`) hoặc trang Khám phá (`/listings`).
2. Hệ thống tải danh mục thiết bị, danh sách tin đang bán (`status = ACTIVE`) kèm điểm đánh giá trung bình của từng người bán (`getUsersReviewStatsMap`) và hiển thị theo chế độ Lưới hoặc Danh sách.
3. Người dùng nhập từ khóa vào thanh tìm kiếm (có chọn khu vực `city`) và/hoặc chọn tiêu chí lọc (danh mục, thương hiệu, tình trạng, khoảng giá `minPrice`/`maxPrice`, `allowExchange = true`, kiểu sắp xếp `newest`/`price_asc`/`price_desc`).
4. Hệ thống thực hiện luồng con **S-1: Chuẩn hóa tham số lọc và truy vấn danh sách tin ACTIVE**.
5. Hệ thống hiển thị danh sách kết quả khớp bộ lọc, tổng số kết quả, bộ điều khiển phân trang và các thẻ chip lọc đang áp dụng.
6. Người dùng nhấn vào một thẻ thiết bị để xem chi tiết tại `/listings/[id]`.
7. Hệ thống thực hiện luồng con **S-2: Kiểm tra quyền xem và tải trang chi tiết thiết bị**.
8. Hệ thống hiển thị thư viện ảnh (hỗ trợ Lightbox), giá niêm yết, thông số kỹ thuật (`specsJson`), thông tin người bán kèm số sao uy tín, các nút hành động tương tác (Lưu tin, Chat, Yêu cầu mua, Trao đổi, So sánh, Báo cáo) và danh sách tin liên quan.

## 5. Các luồng con
- **S-1: Chuẩn hóa tham số lọc và truy vấn danh sách tin ACTIVE**
  1. Hệ thống chuẩn hóa tham số query qua `normalizeDiscoverySearchParams()`: cắt khoảng trắng, kiểm tra `condition` hợp lệ, tự động hoán đổi nếu `minPrice > maxPrice`, chuẩn hóa `page >= 1`, `1 <= limit <= 48`, `sort` thuộc `newest | price_asc | price_desc`.
  2. Hệ thống lọc cứng `status = ACTIVE` kết hợp các điều kiện `category`, `brand`, `city`, `condition`, `minPrice`, `maxPrice`, `allowExchange`.
  3. Nếu có từ khóa `q`, hệ thống chuẩn hóa bỏ dấu tiếng Việt (`normalizeVietnameseSearchText` & `matchesVietnameseKeyword`) để so khớp đồng thời trên `title`, `description`, `exchangePreference`, `brand.name`, `category.name` và `seller.city`.
  4. Hệ thống gom `sellerId` gọi 1 truy vấn `groupBy` (`getUsersReviewStatsMap`) để gắn điểm sao trung bình (tránh truy vấn N+1) và trả về `{ items, total, page, limit, totalPages, appliedFilters }`.
- **S-2: Kiểm tra quyền xem và tải trang chi tiết thiết bị**
  1. Hệ thống truy vấn bản ghi `Listing` theo `id` (chỉ `select` trường công khai, tuyệt đối không trả `passwordHash`).
  2. Hệ thống kiểm tra trạng thái: nếu `status = ACTIVE` thì cho phép mọi đối tượng xem; nếu thuộc `PENDING`/`HIDDEN`/`REJECTED` chỉ cho phép khi `viewer.id === listing.sellerId` hoặc `viewer.role === "ADMIN"`.
  3. Hệ thống nạp danh sách tối đa 4 tin liên quan `ACTIVE` cùng danh mục và thống kê đánh giá sao của người bán.
- **S-3: Xem ảnh phóng to (Lightbox) trên trang chi tiết**
  1. Người dùng nhấn vào ảnh chính hoặc nút **Phóng to** trên `ListingImageGallery`.
  2. Hệ thống mở lớp phủ toàn màn hình, cho phép chuyển ảnh vòng tròn tiến/lùi (`getNextGalleryIndex`) bằng nút điều hướng hoặc phím mũi tên, nhấn `Esc` để đóng.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1 | Ở bước 3 | Người dùng nhập `minPrice > maxPrice` hoặc giá trị `page`/`limit`/`condition` sai định dạng | `normalizeDiscoverySearchParams()` tự hoán đổi `minPrice <-> maxPrice`, bỏ qua `condition` sai và đưa `page=1`, `limit=15` về mặc định an toàn | Tiếp tục bước 4 |
| 2 | Ở bước 5 | Không có tin đăng nào khớp điều kiện lọc | Hiển thị minh họa trạng thái rỗng (`EmptyUfoIllustration`), thông báo *"Không tìm thấy tin đăng phù hợp"* và nút **Xóa bộ lọc** | Quay lại bước 3 |
| 3 | Ở bước 6 | Người dùng chuyển chế độ hiển thị giữa **Lưới (`grid`)** và **Danh sách (`list`)** | Hệ thống cập nhật tham số `?view=list` hoặc `?view=grid` trên URL và đổi bố cục thẻ không làm mất bộ lọc | Tiếp tục bước 5 |
| 4 | Ở bước 7 (`S-2`) | `id` không tồn tại hoặc tin ở trạng thái `PENDING`/`HIDDEN`/`REJECTED` mà người xem là Khách / thành viên khác | Trả `404 NOT_FOUND` (UI hiển thị trang không tìm thấy với `EmptyUfoIllustration` và nút quay lại `/listings`) | Kết thúc UC |
| 5 | Ở bước 8 | Người dùng bấm **Phóng to** ảnh thiết bị | Hệ thống chạy luồng con **S-3 (Lightbox)** | Quay lại bước 8 |
| 6 | Ở bước 4 hoặc 7 | Lỗi máy chủ hoặc mất kết nối mạng | `listings/error.tsx` bắt lỗi, hiển thị thông báo tiếng Việt và nút **Thử lại** | Kết thúc UC |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `q` | Từ khóa tìm kiếm (hỗ trợ không dấu tiếng Việt) | Không | Chuỗi văn bản, tự cắt khoảng trắng | `dien thoai da nang` |
| 2 | `category` | Slug hoặc ID danh mục | Không | Chuỗi slug/ID tồn tại | `dien-thoai` |
| 3 | `brand` | Slug hoặc ID thương hiệu | Không | Chuỗi slug/ID tồn tại | `apple` |
| 4 | `city` | Khu vực người bán | Không | Tên tỉnh/thành hợp lệ trong `VIETNAM_CITIES` | `Hà Nội` |
| 5 | `condition` | Tình trạng thiết bị | Không | `NEW` / `LIKE_NEW` / `GOOD` / `FAIR` | `LIKE_NEW` |
| 6 | `minPrice`, `maxPrice` | Khoảng giá lọc (VNĐ) | Không | Số nguyên không âm (`>= 0`) | `5000000`, `25000000` |
| 7 | `allowExchange` | Chỉ lọc tin có nhận trao đổi | Không | `true` hoặc `1` | `true` |
| 8 | `sort` | Tiêu chí sắp xếp | Không | `newest` / `price_asc` / `price_desc` | `price_asc` |
| 9 | `view` | Chế độ hiển thị | Không | `grid` / `list` | `grid` |
| 10 | `page`, `limit` | Phân trang | Không | `page >= 1`, `1 <= limit <= 48` (mặc định `15`) | `1`, `15` |
| 11 | `id` | Mã tin đăng khi xem chi tiết | Có (khi xem chi tiết) | Chuỗi ID hợp lệ | `lst-iphone15pm` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `items[]` | Danh sách tin đăng trang hiện tại | Mảng `DiscoveryListingItem` (gồm `images[]`, `specs`, `seller.averageRating`, `seller.reviewCount`) | `[{ id, title, price, ... }]` |
| 2 | `total`, `page`, `limit`, `totalPages` | Thông tin phân trang | Số nguyên dương | `total: 102, page: 1, totalPages: 7` |
| 3 | `listing` | Thông tin chi tiết 1 thiết bị | `DiscoveryListingDetail` (gồm thông số, mô tả, hồ sơ người bán công khai, số đơn chờ) | `{ id: "lst-iphone15pm", ... }` |
| 4 | `relatedListings[]` | Tin liên quan cùng danh mục | Mảng tối đa 4 `DiscoveryListingItem` `ACTIVE` | `[...]` |

## 9. Hậu điều kiện
- Use Case chỉ đọc dữ liệu, không làm thay đổi trạng thái bản ghi trong CSDL.
- URL phản ánh chính xác bộ lọc đang áp dụng để người dùng có thể chia sẻ hoặc tải lại trang mà không mất kết quả tìm kiếm.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| **US-10.1** | `(abstract) Người dùng` | Là Người dùng, tôi muốn tìm kiếm bằng từ khóa (kể cả gõ không dấu tiếng Việt) và lọc kết hợp nhiều tiêu chí trên trang Khám phá để nhanh chóng tìm được thiết bị điện tử đúng nhu cầu. | **Cao** - Cổng tiếp cận chính giúp tăng tỷ lệ tìm thấy thiết bị phù hợp trong tối đa 3 cú nhấp chuột. | Tìm kiếm không dấu được chuẩn hóa ở tầng ứng dụng sau khi áp dụng các chỉ mục SQLite chuẩn. |
| **US-10.2** | `(abstract) Người dùng` | Là Người dùng, tôi muốn xem chi tiết thiết bị kèm thư viện ảnh phóng to, bảng thông số kỹ thuật và điểm uy tín người bán để đánh giá trước khi liên hệ mua hoặc trao đổi. | **Cao** - Tăng độ tin cậy giao dịch C2C trực tiếp. | Số điện thoại người bán được ẩn một phần cho tới khi người dùng bấm mở xem trực tiếp. |

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-10.1`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-10.1.1** | Happy Path | CSDL có các tin `ACTIVE` thuộc nhiều danh mục, khu vực và mức giá. | Người dùng lọc `category=dien-thoai`, `allowExchange=true`, `sort=price_asc` hoặc gõ từ khóa không dấu `"dien thoai"` trên `/listings`. | Chỉ trả về các tin có `status = ACTIVE` khớp đúng tiêu chí và sắp xếp giá tăng dần; từ khóa không dấu khớp chính xác tin `"Điện thoại"`. |
| **AC-10.1.2** | Alternative | Người dùng đang ở `/listings` với bộ lọc đang mở. | Người dùng chuyển sang chế độ **Danh sách (`view=list`)** hoặc bấm **Xóa bộ lọc** khi danh sách rỗng. | Bố cục chuyển sang danh sách giữ nguyên bộ lọc; bấm **Xóa bộ lọc** khôi phục toàn bộ tin `ACTIVE`. |
| **AC-10.1.3** | Exception | Người dùng nhập tham số biên sai trên URL như `minPrice=30000000&maxPrice=5000000&condition=INVALID&page=-2`. | Hệ thống xử lý truy vấn `/listings`. | Không báo lỗi 500; tự hoán đổi khoảng giá thành `5000000..30000000`, bỏ `condition` sai và đưa `page = 1`. |
| **AC-10.1.4** | Timeout | Mạng gián đoạn hoặc truy vấn máy chủ thất bại khi tải `/listings`. | Người dùng mở hoặc lọc lại trang `/listings`. | Ranh giới lỗi `listings/error.tsx` hiển thị thông báo rõ ràng kèm nút **Thử lại** mà không treo trắng trang. |
| **AC-10.1.5** | Conflict | Một tin đăng vừa chuyển từ `ACTIVE` sang `IN_TRANSACTION` hoặc `HIDDEN` ngay trước khi người dùng tải lại trang lọc. | Người dùng tải trang `/listings`. | Tin vừa khóa/ẩn không còn xuất hiện trong kết quả công khai (luôn chỉ đọc trạng thái `ACTIVE` mới nhất). |

#### User Story ID: `US-10.2`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-10.2.1** | Happy Path | Tin `lst-iphone15pm` đang ở trạng thái `ACTIVE` có nhiều ảnh và `specsJson` hợp lệ. | Người dùng truy cập `/listings/lst-iphone15pm` và bấm mở Lightbox. | Hiển thị đầy đủ ảnh, giá, thông số, điểm sao người bán (không rò rỉ `passwordHash`), tin liên quan và Lightbox chuyển ảnh vòng tròn mượt mà. |
| **AC-10.2.2** | Alternative | Tin `lst-tab-s9` đang ở trạng thái `PENDING`. | Chính chủ tin hoặc `ADMIN` truy cập `/listings/lst-tab-s9`. | Hệ thống vẫn cho phép xem chi tiết kèm huy hiệu trạng thái `Chờ duyệt`. |
| **AC-10.2.3** | Exception | Tin đang `PENDING`/`HIDDEN`/`REJECTED` hoặc mã `id` không tồn tại. | Khách vãng lai hoặc thành viên khác truy cập `/listings/[id]` (qua `getListingDetailById`). | Trả về `null` và hiển thị trang `404 NOT_FOUND` (minh họa `EmptyUfoIllustration`). |

## 11. Các sơ đồ phân tích của Use Case

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

#### Hình 10.1 - Sơ đồ Hoạt động UC-10: Khám phá, tìm kiếm và xem chi tiết tin đăng [TV4]

```mermaid
flowchart TD
    subgraph Actor["Người dùng"]
        Start(("Bắt đầu")) --> A1["Mở trang chủ hoặc trang Khám phá"]
        A1 --> A2["Nhập từ khóa và chọn bộ lọc"]
        A5["Xem danh sách kết quả và chọn 1 tin đăng"] --> A6["Xem trang chi tiết thiết bị"]
        A6 --> End(("Kết thúc"))
        A7["Xem màn hình rỗng hoặc 404"] --> End
    end

    subgraph System["Hệ thống Elade"]
        A2 --> S1["Chuẩn hóa tham số lọc bằng normalizeDiscoverySearchParams"]
        S1 --> S2["Truy vấn Listing ACTIVE và lọc tiếng Việt không dấu"]
        S2 --> S3{"Có tin đăng khớp bộ lọc?"}
        S3 -- "[Không có kết quả]" --> A7
        S3 -- "[Có kết quả]" --> S4["Nạp điểm sao người bán và trả kết quả phân trang"]
        S4 --> A5
        A5 --> S5["Truy vấn chi tiết Listing theo id"]
        S5 --> S6{"Tin tồn tại và đủ quyền xem?"}
        S6 -- "[Không tồn tại hoặc không đủ quyền]" --> A7
        S6 -- "[ACTIVE hoặc Chủ tin / Admin]" --> S7["Tải thông số, ảnh, hồ sơ người bán và tin liên quan"]
        S7 --> A6
    end
```

*Diễn giải:* Sơ đồ hoạt động ánh xạ trực tiếp 2 làn bơi giữa Người dùng và Hệ thống Elade từ bước lọc tìm kiếm không dấu đến bước kiểm tra quyền hiển thị chi tiết tin đăng.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

#### Hình 10.2 - Sơ đồ Lớp phân tích UC-10: Phân hệ Khám phá [TV4]

```mermaid
classDiagram
    class DiscoveryQueries {
        +getHomeFeaturedData() HomeFeaturedData
        +getDiscoveryCatalog() DiscoveryCatalogSummary
        +searchActiveListings(rawParams) DiscoverySearchResult
        +getListingDetailById(id, options) ListingDetailResult
    }
    class DiscoveryUtils {
        +normalizeDiscoverySearchParams(raw) DiscoveryFilterParams
        +normalizeVietnameseSearchText(text) String
        +matchesVietnameseKeyword(haystack, keyword) Boolean
        +parseSpecsJson(specsJson) Record
        +getNextGalleryIndex(current, total, delta) Int
    }
    class Listing {
        +String id
        +String title
        +String description
        +Int price
        +String condition
        +String specsJson
        +String imagesJson
        +Boolean allowExchange
        +String status
    }
    class Category {
        +String id
        +String name
        +String slug
    }
    class Brand {
        +String id
        +String name
        +String slug
    }
    class User {
        +String id
        +String fullName
        +String city
        +String avatarUrl
    }
    class Review {
        +String id
        +Int rating
    }

    DiscoveryQueries ..> DiscoveryUtils : chuẩn hóa lọc và khớp không dấu
    DiscoveryQueries ..> Listing : truy vấn ACTIVE
    Category "1" --> "0..*" Listing : phân loại
    Brand "0..1" --> "0..*" Listing : sản xuất
    User "1" --> "0..*" Listing : đăng bán
    User "1" --> "0..*" Review : nhận đánh giá
```

*Diễn giải:* Các lớp thực thể khớp trực tiếp với `prisma/schema.prisma`, kết hợp hai lớp dịch vụ truy vấn `DiscoveryQueries` và tiện ích thuần `DiscoveryUtils`.

### 11.3. Sơ đồ Tuần tự (Sequence Diagram)

#### Hình 10.3 - Sơ đồ Tuần tự UC-10: Tìm kiếm, lọc và xem chi tiết tin đăng [TV4]

```mermaid
sequenceDiagram
    autonumber
    actor User as "Người dùng"
    participant UI as "UI: /listings & /listings/[id]"
    participant SVC as "Service: discovery/queries"
    participant REV as "Service: review/service"
    participant DB as "Prisma / SQLite"

    User->>+UI: Nhập từ khóa không dấu và chọn bộ lọc
    UI->>+SVC: searchActiveListings(searchParams)
    SVC->>SVC: normalizeDiscoverySearchParams(rawParams)
    SVC->>+DB: listing.findMany(where: status = ACTIVE + chỉ mục)
    DB-->>-SVC: Danh sách ứng viên Listing
    SVC->>SVC: Lọc matchesVietnameseKeyword(q) và cắt trang
    SVC->>+REV: getUsersReviewStatsMap(sellerIds)
    REV->>+DB: review.groupBy(revieweeId, avg, count)
    DB-->>-REV: Thống kê sao theo người bán
    REV-->>-SVC: Map điểm sao trung bình
    SVC-->>-UI: DiscoverySearchResult(items, total, totalPages)
    UI-->>-User: Hiển thị danh sách thẻ thiết bị

    User->>+UI: Chọn một thiết bị để xem chi tiết
    UI->>+SVC: getListingDetailById(id, viewer)
    SVC->>+DB: listing.findUnique(id)
    DB-->>-SVC: Bản ghi Listing hoặc null
    alt [Không tồn tại hoặc không ACTIVE với người ngoài]
        SVC-->>UI: listing = null
        UI-->>User: Hiển thị trang 404 (EmptyUfoIllustration)
    else [ACTIVE hoặc chính chủ tin / ADMIN]
        SVC->>+DB: Truy vấn 4 tin liên quan cùng danh mục
        DB-->>-SVC: Danh sách relatedListings
        SVC-->>-UI: listing + relatedListings
        UI-->>-User: Hiển thị trang chi tiết và thư viện ảnh Lightbox
    end
```

*Diễn giải:* Sơ đồ tuần tự thể hiện hai pha chính gồm tìm kiếm có chuẩn hóa tiếng Việt không dấu (tránh N+1 bằng `getUsersReviewStatsMap`) và kiểm soát quyền truy cập chi tiết tin đăng.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

Use Case `UC-10` chỉ thực hiện truy vấn và hiển thị dữ liệu công khai (chỉ đọc), không làm thay đổi trạng thái của thực thể nào trong CSDL; bộ lọc công khai luôn chỉ đọc tin ở trạng thái `ACTIVE`.
