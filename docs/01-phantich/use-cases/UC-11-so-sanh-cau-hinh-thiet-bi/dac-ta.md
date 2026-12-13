# Use Case: So sánh cấu hình thiết bị

## 1. Thông tin chung
- **Mã Use Case:** UC-11
- **Mức quan trọng:** Trung bình
- **Tác nhân:** `(abstract) Người dùng` (gồm Khách vãng lai, Thành viên, Quản trị viên)
- **Sự kiện kích hoạt:** Người dùng bấm nút **+ So sánh** trên thẻ sản phẩm hoặc trang chi tiết thiết bị, sau đó mở thanh so sánh nổi (`CompareBar`) để đi tới `/compare`.

## 2. Mô tả ngắn gọn
Use Case cho phép người dùng chọn tối đa **3 thiết bị** (`MAX_COMPARE_ITEMS = 3`) đang mở bán (`ACTIVE`) để đặt cạnh nhau tại trang `/compare`, đối chiếu trực quan giá niêm yết (tự đánh dấu **Giá tốt nhất**), tình trạng, hỗ trợ trao đổi, người bán và ma trận thông số kỹ thuật (`specsJson`) kèm chế độ lọc **Chỉ hiện thông số khác biệt**.

## 3. Tiền điều kiện
- Trình duyệt hỗ trợ `localStorage` để lưu danh sách thiết bị đang chọn dưới khóa `elade_compare_listings_v1`.
- Các thiết bị được chọn đang ở trạng thái `ACTIVE` trong CSDL SQLite.

## 4. Luồng sự kiện cơ sở (Chọn và so sánh 2 đến 3 thiết bị)
1. Trên trang chủ (`/`), trang Khám phá (`/listings`) hoặc trang Chi tiết (`/listings/[id]`), người dùng nhấn nút **+ So sánh** (`CompareToggleButton`) ở 2 đến 3 thiết bị quan tâm.
2. Hệ thống lưu danh sách chọn vào `localStorage` (`compare-storage.ts`), phát sự kiện đồng bộ `elade:compare-changed` và hiển thị thanh `CompareBar` nổi ở cạnh dưới màn hình.
3. Người dùng bấm nút **So sánh ngay** trên `CompareBar` để điều hướng tới `/compare?ids=id1,id2,id3`.
4. Hệ thống thực hiện luồng con **S-1: Chuẩn hóa ID và truy vấn danh sách thiết bị ACTIVE hợp lệ**.
5. Hệ thống thực hiện luồng con **S-2: Xây dựng ma trận thông số kỹ thuật và đánh dấu khác biệt**.
6. Hệ thống đồng bộ lại `localStorage` chỉ giữ các thiết bị hợp lệ, hiển thị bảng đối chiếu trực quan kèm huy hiệu **Giá tốt nhất** và huy hiệu **Khác biệt** trên từng dòng thông số.

## 5. Các luồng con
- **S-1: Chuẩn hóa ID và truy vấn danh sách thiết bị ACTIVE hợp lệ**
  1. Server Component `/compare/page.tsx` gọi `normalizeCompareIds(ids, MAX_COMPARE_ITEMS)`: tách theo dấu phẩy, cắt khoảng trắng, khử ID trùng lặp, giữ nguyên thứ tự người dùng chọn và giới hạn tối đa **3 ID**.
  2. `getListingsForComparison()` truy vấn DB các tin thỏa `id IN normalizedIds AND status = ACTIVE` (không trả `passwordHash`).
  3. Hệ thống tính `skippedCount = requestedIds.length - validListings.length` để thông báo cho người dùng nếu có tin đã bán/ẩn/bị gỡ.
- **S-2: Xây dựng ma trận thông số kỹ thuật và đánh dấu khác biệt**
  1. `buildComparisonMatrix(listings)` giải mã an toàn `specsJson` của từng thiết bị (nếu `null` hoặc JSON hỏng thì bỏ qua an toàn, ô tương ứng nhận `null` hiển thị `-`).
  2. Gộp toàn bộ khóa thông số xuất hiện ở ít nhất 1 thiết bị (không phân biệt hoa/thường), sắp xếp theo thứ tự chuẩn của `SPEC_LABELS_VI` rồi theo bảng chữ cái tiếng Việt.
  3. Với mỗi dòng thông số, khi có từ 2 thiết bị trở lên và tồn tại ít nhất 2 giá trị khác nhau (so sánh không phân biệt hoa/thường), đánh dấu `hasDifference = true`.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1 | Ở bước 1 | Người dùng cố thêm thiết bị thứ 4 khi danh sách đã đủ `MAX_COMPARE_ITEMS = 3` | Nút thêm bị chặn hoặc thông báo chỉ so sánh tối đa 3 thiết bị cùng lúc | Quay lại bước 1 |
| 2 | Ở bước 3 | Người dùng truy cập trực tiếp `/compare` không kèm `?ids=` nhưng `localStorage` đang có dữ liệu | `ComparePageClient` tự khôi phục danh sách từ `localStorage` và chuyển hướng tới `/compare?ids=...` | Tiếp tục bước 4 |
| 3 | Ở bước 4 (`S-1`) | Một số ID trên URL đã hết hạn, không tồn tại hoặc không còn `ACTIVE` | Hệ thống bỏ qua tin hết hạn, hiển thị banner *"Đã bỏ qua X tin không còn mở bán"* và tự dọn sạch ID hết hạn khỏi `localStorage` | Tiếp tục bước 5 |
| 4 | Ở bước 6 | Người dùng bật hộp chọn **Chỉ hiện thông số khác biệt** | Bảng chỉ giữ lại các dòng có `hasDifference = true` | Tiếp tục bước 6 |
| 5 | Ở bước 6 | Người dùng bấm **Bỏ chọn** 1 máy hoặc **Xóa tất cả** | Cập nhật `localStorage`, đồng bộ lại URL `/compare?ids=...` hoặc về trạng thái rỗng `/compare` kèm gợi ý chọn máy | Kết thúc UC |
| 6 | Ở bước 5 (`S-2`) | Một thiết bị có `specsJson = null` hoặc chuỗi JSON lỗi cú pháp | `parseSpecsJson` bắt lỗi an toàn, hiển thị `-` ở các ô thiếu mà không làm lỗi bảng | Tiếp tục bước 6 |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `ids` | Danh sách ID tin đăng cần so sánh trên query string | Không | Chuỗi ID cách nhau bởi dấu phẩy, tối đa `3` ID hợp lệ sau khử trùng | `lst-iphone15pm,lst-s24ultra,lst-xiaomi14` |
| 2 | `onlyDifferences` | Bật/tắt chế độ chỉ xem thông số khác biệt (client state) | Không | `boolean` (mặc định `false`) | `true` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `listings[]` | Danh sách tối đa 3 thiết bị `ACTIVE` hợp lệ | Bảng cột cạnh nhau kèm ảnh, giá, tình trạng, trao đổi, người bán | `3 cột thiết bị` |
| 2 | `specRows[]` | Ma trận thông số kỹ thuật chuẩn hóa | Mảng `{ key, label, values[], hasDifference }` | `{ label: "Vi xử lý (Chip)", hasDifference: true }` |
| 3 | `skippedCount` | Số ID bị loại do không còn mở bán | Số nguyên `>= 0` | `1` |

## 9. Hậu điều kiện
- CSDL không bị thay đổi.
- `localStorage` (`elade_compare_listings_v1`) được đồng bộ hóa chỉ giữ các thiết bị còn ở trạng thái `ACTIVE`, loại bỏ mọi ID đã bán/bị gỡ.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| **US-11.1** | `(abstract) Người dùng` | Là Người dùng, tôi muốn chọn 2 đến 3 thiết bị điện tử và so sánh trực tiếp giá, tình trạng và từng dòng thông số kỹ thuật để ra quyết định mua hoặc trao đổi chính xác. | **Trung bình** - Tối ưu trải nghiệm đặc thù cho sàn thiết bị điện tử có nhiều thông số kỹ thuật. | Danh sách đang chọn lưu tại `localStorage` trình duyệt (chưa đồng bộ xuyên thiết bị); giới hạn chuẩn `MAX_COMPARE_ITEMS = 3`. |

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-11.1`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-11.1.1** | Happy Path | Có 3 tin `ACTIVE` (`lst-iphone15pm`, `lst-xiaomi14`, `lst-s24ultra`) có dữ liệu `specsJson`. | Người dùng chọn cả 3 máy và mở `/compare?ids=...`. | Hiển thị đủ 3 cột theo đúng thứ tự chọn, gắn nhãn **Giá tốt nhất** cho máy rẻ nhất, đánh dấu `hasDifference = true` đúng dòng khác nhau và không lộ `passwordHash`. |
| **AC-11.1.2** | Alternative | Người dùng đã có 2 máy trong `localStorage` và mở trực tiếp `/compare` (không có `?ids=`), hoặc bật checkbox **Chỉ hiện thông số khác biệt**. | Trang tải hoặc người dùng bật bộ lọc khác biệt. | Tự điều hướng sang `/compare?ids=...`; bật lọc chỉ hiển thị các dòng `hasDifference = true`. |
| **AC-11.1.3** | Exception | Người dùng truyền 4 ID (có ID trùng lặp) hoặc có thiết bị mang `specsJson` hỏng / `null`. | Hệ thống gọi `normalizeCompareIds` và `buildComparisonMatrix`. | Khử trùng và cắt tối đa 3 ID; `specsJson` lỗi không gây crash mà hiển thị `-` ở ô thiếu. |
| **AC-11.1.4** | Timeout | Mất kết nối khi tải trang `/compare?ids=...`. | Trình duyệt tải trang so sánh. | Dữ liệu ID trong `localStorage` vẫn được bảo toàn; người dùng tải lại trang khi có mạng sẽ khôi phục ngay. |
| **AC-11.1.5** | Conflict | Trong 3 ID đã lưu, 1 tin vừa chuyển sang `PENDING` hoặc `SOLD` trước khi người dùng bấm **So sánh ngay**. | Trang `/compare?ids=...` tải dữ liệu từ server. | Chỉ hiển thị 2 tin còn `ACTIVE`, hiện thông báo *"Đã bỏ qua 1 tin không còn mở bán"* và tự động xóa ID hết hạn khỏi `localStorage`. |

## 11. Các sơ đồ phân tích của Use Case

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

#### Hình 11.1 - Sơ đồ Hoạt động UC-11: So sánh cấu hình thiết bị [TV4]

```mermaid
flowchart TD
    subgraph Actor["Người dùng"]
        Start(("Bắt đầu")) --> A1["Chọn nút So sánh trên 2 đến 3 thiết bị"]
        A1 --> A2["Bấm So sánh ngay trên thanh CompareBar"]
        A5["Xem bảng so sánh và bật lọc khác biệt"] --> End(("Kết thúc"))
        A6["Xem cảnh báo tin hết hạn hoặc trạng thái rỗng"] --> End
    end

    subgraph System["Hệ thống Elade"]
        A2 --> S1["Chuẩn hóa và giới hạn tối đa 3 ID bằng normalizeCompareIds"]
        S1 --> S2["Truy vấn các tin ACTIVE từ CSDL"]
        S2 --> S3{"Có ít nhất 1 tin ACTIVE hợp lệ?"}
        S3 -- "[Không có tin hợp lệ]" --> S4["Dọn các ID hết hạn khỏi localStorage"]
        S4 --> A6
        S3 -- "[Có 1 đến 3 tin hợp lệ]" --> S5["Dựng ma trận thông số bằng buildComparisonMatrix"]
        S5 --> S6["Đồng bộ localStorage giữ lại các tin ACTIVE"]
        S6 --> A5
    end
```

*Diễn giải:* Sơ đồ thể hiện rõ bước chuẩn hóa tối đa 3 ID, lọc trạng thái `ACTIVE`, dựng ma trận thông số và tự động dọn ID hết hạn khỏi `localStorage`.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

#### Hình 11.2 - Sơ đồ Lớp phân tích UC-11: So sánh cấu hình [TV4]

```mermaid
classDiagram
    class CompareStorage {
        +readCompareItems() StoredCompareItem[]
        +writeCompareItems(items) void
        +removeCompareItem(id) void
        +clearCompareItems() void
    }
    class CompareEngine {
        +Int MAX_COMPARE_ITEMS
        +normalizeCompareIds(input, max) String[]
        +buildCompareHref(ids) String
        +buildComparisonMatrix(listings) ComparisonSpecRow[]
    }
    class DiscoveryQueries {
        +getListingsForComparison(rawIds) DiscoveryListingItem[]
    }
    class Listing {
        +String id
        +String title
        +Int price
        +String condition
        +String specsJson
        +Boolean allowExchange
        +String status
    }

    CompareStorage ..> CompareEngine : tạo URL so sánh
    DiscoveryQueries ..> CompareEngine : chuẩn hóa ID đầu vào
    DiscoveryQueries --> Listing : lọc tối đa 3 tin ACTIVE
```

*Diễn giải:* Tách biệt rõ lớp lưu trữ cục bộ trình duyệt (`CompareStorage`), bộ xử lý thuần dựng ma trận thông số (`CompareEngine`) và tầng truy vấn (`DiscoveryQueries`).

### 11.3. Sơ đồ Tuần tự (Sequence Diagram)

#### Hình 11.3 - Sơ đồ Tuần tự UC-11: Truy vấn và dựng bảng so sánh thiết bị [TV4]

```mermaid
sequenceDiagram
    autonumber
    actor User as "Người dùng"
    participant UI as "UI: CompareBar & ComparePageClient"
    participant PAGE as "Server Page: /compare"
    participant CMP as "Module: discovery/compare"
    participant DB as "Prisma / SQLite"

    User->>+UI: Bấm So sánh ngay trên CompareBar
    UI->>+PAGE: GET /compare?ids=id1,id2,id3
    PAGE->>+CMP: normalizeCompareIds(ids, 3)
    CMP-->>-PAGE: Danh sách tối đa 3 ID đã khử trùng
    PAGE->>+DB: listing.findMany(where: id IN ids, status = ACTIVE)
    DB-->>-PAGE: Danh sách tin ACTIVE hợp lệ
    alt [Có tin ACTIVE hợp lệ]
        PAGE->>+CMP: buildComparisonMatrix(listings)
        CMP-->>-PAGE: specRows[] (kèm cờ hasDifference)
        PAGE-->>-UI: Render ComparePageClient(listings, specRows, skippedCount)
        UI->>UI: writeCompareItems(listings) đồng bộ localStorage
        UI-->>-User: Hiển thị bảng so sánh cấu hình
    else [Tất cả ID đều không còn ACTIVE]
        PAGE-->>UI: Render ComparePageClient(listings = [], skippedCount > 0)
        UI->>UI: Dọn các ID hết hạn khỏi localStorage
        UI-->>User: Hiển thị thông báo bỏ qua tin hết hạn và gợi ý chọn lại
    end
```

*Diễn giải:* Sơ đồ tuần tự mô tả đầy đủ luồng Server Component kết hợp đồng bộ `localStorage` phía trình duyệt để loại bỏ ID không còn `ACTIVE`.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

Use Case `UC-11` chỉ đọc dữ liệu tin đăng `ACTIVE` và lưu danh sách tạm ở `localStorage`, không làm thay đổi trạng thái bản ghi trong CSDL.
