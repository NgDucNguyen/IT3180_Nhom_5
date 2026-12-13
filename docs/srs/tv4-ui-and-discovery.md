# SRS — Design System & Module Khám Phá, Tìm Kiếm, Lọc (TV4)

**Phiên bản:** 3.0 · **Cập nhật:** Sprint 3 (12/12/2026) · **Học phần:** Nhập môn Công nghệ phần mềm (IT3180) — Nhóm 5
**Người phụ trách:** Thành viên 4 (Mũ 1: UI/UX Lead · Mũ 2: Module Discovery, Compare, Shop & Cart)
**Đồng bộ:** [`specs/004-discovery/spec.md`](../../specs/004-discovery/spec.md) · [`docs/ui/wireframes-and-screens.md`](../ui/wireframes-and-screens.md)

---

## 1. MỤC TIÊU & PHẠM VI

### 1.1 Mục tiêu Mũ 1 — UI/UX Lead (Design System & Shared Layout)
- Thiết lập **Bộ quy chuẩn Giao diện (Design System)** thống nhất với tông màu **Indigo / Slate** chuyên nghiệp cho sàn thương mại điện tử thiết bị công nghệ **ElectroSwap C2C**.
- Xây dựng **Shared Layout (`Navbar`, `Footer`, `Container`)** tích hợp sẵn toàn bộ đường dẫn điều hướng của 8 thành viên và tạo các **Trang khung (Placeholder Pages)** cho TV1, TV3, TV5, TV6, TV7, TV8 để các thành viên làm việc độc lập không phát sinh xung đột Git (`Merge Conflict`).
- Cung cấp **Bộ UI Components dùng chung (`ListingCard`, `StatusBadge`, `PriceText`, `Button`, `Card`, `EmptyState`, `Pagination`)** ánh xạ trực tiếp với các hằng số trạng thái trong `src/lib/constants.ts`.

### 1.2 Mục tiêu Mũ 2 — Module Khám phá, Tìm kiếm & Lọc (Discovery)
- Hiển thị **Trang chủ (`/`)** và **Trang danh sách sản phẩm (`/listings`)** truy vấn trực tiếp từ Prisma SQLite Database.
- Cung cấp **Tìm kiếm theo từ khóa (`q`)** và **Bộ lọc đa tiêu chí** (Danh mục `category`, Thương hiệu `brand`, Tình trạng `condition`, Khoảng giá `minPrice` – `maxPrice`, Nhận trao đổi `allowExchange`, Sắp xếp `sort`, Phân trang `page`).
- Xây dựng **Trang chi tiết sản phẩm (`/listings/[id]`)** chuẩn hóa bảng thông số kỹ thuật (`specsJson`), **Modal Lightbox** phóng to thư viện ảnh (`imagesJson`), thông tin người bán và **3 Vùng nút bấm (Action Slots)** cho TV5, TV7, TV8.
- Xây dựng **Trang So sánh cấu hình thiết bị (`/compare`)** kèm thanh nổi **`CompareBar`** (tối đa 3 thiết bị `ACTIVE`, highlight giá tốt nhất và hàng khác biệt) và tích hợp **Chuông thông báo `NotificationBell`** trên `Navbar` (kết nối 3 API `/api/notifications/**` của TV5).

---

## 2. QUY CHUẨN GIAO DIỆN (DESIGN SYSTEM — ELECTROSWAP C2C)

### 2.1 Bảng màu chủ đạo (Color Tokens trong `src/app/globals.css`)

| Token CSS | Mã màu Hex | Vai trò hiển thị |
|---|---|---|
| `--background` | `#f8fafc` (Slate 50) | Nền tổng thể của ứng dụng, tạo độ tương phản dịu mắt cho các thẻ trắng |
| `--surface` | `#ffffff` (White) | Nền của `ListingCard`, bảng thông số, khung bộ lọc |
| `--foreground` | `#0f172a` (Slate 900) | Màu chữ chính, thanh `Navbar` và `Footer` |
| `--primary` | `#4f46e5` (Indigo 600) | Màu thương hiệu chính, nút hành động Mua, liên kết điều hướng, giá bán |
| `--exchange` | `#7c3aed` (Violet 600) | Màu nhận diện riêng cho luồng **Trao đổi thiết bị (Swap / Trade-in)** |
| `--success` | `#16a34a` (Emerald 600) | Trạng thái `ACTIVE`, `COMPLETED`, `ACCEPTED`, tình trạng `NEW` |
| `--warning` | `#d97706` (Amber 600) | Trạng thái chờ duyệt/xử lý (`PENDING`), tình trạng `FAIR` |
| `--danger` | `#dc2626` (Rose 600) | Trạng thái `REJECTED`, `LOCKED`, nút Báo cáo vi phạm |

### 2.2 Quy chuẩn `StatusBadge` thống nhất toàn sàn

Mọi trạng thái của 5 thực thể chính (`Listing`, `PurchaseRequest`, `ExchangeOffer`, `Transaction`, `Report`) đều được hiển thị qua `<StatusBadge status={...} entity={...} />`:

| Thực thể (`entity`) | Giá trị trạng thái | Nhãn hiển thị Tiếng Việt | Tông màu (`BadgeTone`) |
|---|---|---|---|
| `listing` | `PENDING` | Chờ duyệt | `warning` (Amber) |
| `listing` | `ACTIVE` | Đang bán | `success` (Emerald) |
| `listing` | `IN_TRANSACTION` | Đang giao dịch | `info` (Indigo) |
| `listing` | `SOLD` | Đã bán | `neutral` (Slate) |
| `listing` | `EXCHANGED` | Đã trao đổi | `exchange` (Violet) |
| `listing` | `REJECTED` | Bị từ chối | `danger` (Rose) |
| `listing` | `HIDDEN` | Đã ẩn | `neutral` (Slate) |
| `purchaseRequest` | `PENDING` / `ACCEPTED` / `REJECTED` / `CANCELLED` | Chờ người bán phản hồi / Đã chấp nhận mua / Từ chối yêu cầu / Đã huỷ yêu cầu | `warning` / `success` / `danger` / `neutral` |
| `exchangeOffer` | `PENDING` / `ACCEPTED` / `REJECTED` / `CANCELLED` | Chờ duyệt đổi máy / Đồng ý trao đổi / Từ chối trao đổi / Đã huỷ đề nghị | `warning` / `exchange` / `danger` / `neutral` |
| `transaction` | `IN_PROGRESS` / `COMPLETED` / `CANCELLED` | Đang giao dịch / Giao dịch hoàn tất / Giao dịch đã huỷ | `info` / `success` / `danger` |
| `report` | `PENDING` / `RESOLVED` / `DISMISSED` | Chờ xử lý báo cáo / Đã xử lý vi phạm / Bác bỏ báo cáo | `warning` / `success` / `neutral` |
| `condition` | `NEW` / `LIKE_NEW` / `GOOD` / `FAIR` | Mới 100% / Như mới / Tốt / Đã qua sử dụng | `success` / `info` / `neutral` / `warning` |

### 2.3 Quy chuẩn Thẻ sản phẩm (`ListingCard`)
- Tỷ lệ ảnh tiêu chuẩn `aspect-[4/3]`, tự động fallback về `/images/placeholder-device.svg` nếu `imagesJson` rỗng hoặc lỗi.
- Góc trên trái hiển thị `<StatusBadge entity="condition" />` (Mới 100% / Như mới / Tốt / Đã qua sử dụng).
- Góc trên phải hiển thị nhãn nổi bật **`🔄 Nhận trao đổi`** (nền Violet `#7c3aed`) khi `allowExchange === true`.
- Phần thân hiển thị danh mục (`category.name`), thương hiệu (`brand.name`), tiêu đề tối đa 2 dòng (`line-clamp-2`), gợi ý thiết bị muốn đổi (`exchangePreference`) và giá bán định dạng số nguyên VNĐ (`25.900.000 ₫`).

---

## 3. SƠ ĐỒ LUỒNG MÀN HÌNH (SCREEN FLOW)

```mermaid
flowchart TD
    subgraph SharedLayout["Khung Giao Diện Chung (Navbar + NotificationBell + CompareBar + Footer - TV4)"]
        Home["Trang chủ (/)\nDanh mục nổi bật + Tin nhận trao đổi + Tin mới"]
        Discovery["Trang Khám phá & Lọc (/listings)\nTìm từ khóa + Bộ lọc đa tiêu chí + Phân trang"]
        Compare["Trang So sánh cấu hình (/compare)\n2–3 thiết bị ACTIVE + Highlight khác biệt"]
        Detail["Trang Chi tiết sản phẩm (/listings/[id])\nLightbox ảnh + specsJson + Người bán + 3 Action Slots"]
    end

    subgraph MemberRoutes["Các Phân Hệ Tích Hợp (TV1, TV3, TV5, TV6, TV7, TV8)"]
        TV1["TV1: Đăng nhập & Hồ sơ\n(/login, /profile)"]
        TV3Create["TV3: Đăng tin bán\n(/listings/create)"]
        TV3Manage["TV3: Tin của tôi\n(/seller/listings)"]
        TV5["TV5: Yêu cầu mua\n(/buyer/requests)"]
        TV6["TV6: Đơn bán & Giao dịch\n(/transactions)"]
        TV7["TV7: Đề nghị Trao đổi\n(/exchanges)"]
        TV8["TV8: Admin & Báo cáo\n(/admin)"]
    end

    Home -->|"Tìm kiếm nhanh / Chọn Danh mục / Hãng"| Discovery
    Home -->|"Bấm vào ListingCard"| Detail
    Discovery -->|"Áp dụng Bộ lọc / Phân trang"| Discovery
    Discovery -->|"Bấm vào ListingCard"| Detail
    Discovery -->|"Chọn + So sánh (CompareBar)"| Compare
    Detail -->|"Chọn + So sánh (CompareBar)"| Compare
    Compare -->|"Xem chi tiết"| Detail

    Detail -->|"Action Slot 1: Gửi yêu cầu mua"| TV5
    Detail -->|"Action Slot 2: Đề nghị trao đổi thiết bị"| TV7
    Detail -->|"Action Slot 3: Báo cáo tin vi phạm"| TV8

    Home -.->|"Navbar"| TV1
    Home -.->|"Navbar"| TV3Create
    Home -.->|"Navbar"| TV3Manage
    Home -.->|"Navbar"| TV6
```

---

## 4. ACTOR LIÊN QUAN

| Actor | Vai trò trong Module Discovery |
|---|---|
| **Guest (Khách vãng lai)** | Xem Trang chủ, tìm kiếm theo từ khóa, lọc đa tiêu chí, xem chi tiết sản phẩm và bảng thông số kỹ thuật (`specsJson`). |
| **Registered User (Người mua / Người trao đổi)** | Thực hiện tất cả chức năng của Guest và tương tác với 3 vùng Action Slots trên trang chi tiết để gửi yêu cầu mua (TV5), đề nghị trao đổi (TV7) hoặc báo cáo tin vi phạm (TV8). |
| **Developer (7 thành viên còn lại)** | Tái sử dụng `Navbar`, `Footer`, `ListingCard`, `StatusBadge`, `Button`, `EmptyState` và gắn logic vào các trang khung / Action Slots. |

---

## 5. ĐẶC TẢ USE CASE CHI TIẾT

### UC-DISC-01: Tìm kiếm thiết bị theo từ khóa

- **Actor:** Guest, Registered User, Admin
- **Tiền điều kiện:** Cơ sở dữ liệu SQLite đã được khởi tạo và có dữ liệu danh mục, thương hiệu, tin đăng.
- **Luồng sự kiện chính (Basic Flow):**
  1. Người dùng nhập từ khóa (ví dụ: `"iPhone 15"`, `"MacBook"`, `"RTX 4060"`) vào thanh tìm kiếm trên `Navbar`, Trang chủ (`/`) hoặc cột bộ lọc tại `/listings` rồi nhấn **Tìm kiếm**.
  2. Hệ thống điều hướng đến `/listings?q=<từ-khóa>`.
  3. Server Component gọi hàm `searchActiveListings` truy vấn các bản ghi `Listing` thỏa mãn đồng thời:
     - `status === "ACTIVE"` (kiểm tra qua luật hiển thị công khai).
     - Từ khóa xuất hiện trong `title`, `description`, `exchangePreference`, `brand.name` hoặc `category.name`.
  4. Hệ thống hiển thị số lượng kết quả tìm được và danh sách `<ListingCard />` tương ứng.
- **Luồng thay thế / Ngoại lệ (Alternative / Exception Flows):**
  - **E1 — Từ khóa rỗng hoặc chỉ chứa khoảng trắng:** Hệ thống tự động loại bỏ khoảng trắng thừa (`trim`) và hiển thị toàn bộ danh sách thiết bị đang `ACTIVE`.
  - **E2 — Không có thiết bị nào khớp từ khóa:** Hệ thống hiển thị component `<EmptyState />` thông báo *"Không tìm thấy thiết bị phù hợp với bộ lọc"* kèm nút **"Xem toàn bộ thiết bị"** để đặt lại bộ lọc.
- **Hậu điều kiện:** Không làm thay đổi dữ liệu trong CSDL.

---

### UC-DISC-02: Lọc và sắp xếp sản phẩm đa tiêu chí

- **Actor:** Guest, Registered User, Admin
- **Tiền điều kiện:** Người dùng đang ở trang `/listings` hoặc chọn danh mục/thương hiệu từ Trang chủ (`/`).
- **Luồng sự kiện chính (Basic Flow):**
  1. Người dùng chọn một hoặc nhiều tiêu chí lọc trên `DiscoveryFilterBar`:
     - **Danh mục (`category`):** Điện thoại, Laptop, Máy tính bảng, Tai nghe & Đồng hồ, Linh kiện & Phụ kiện.
     - **Thương hiệu (`brand`):** Apple, Samsung, Dell, Asus, Sony, Xiaomi.
     - **Tình trạng (`condition`):** `NEW` (Mới 100%), `LIKE_NEW` (Như mới), `GOOD` (Tốt), `FAIR` (Đã qua sử dụng).
     - **Khoảng giá (`minPrice`, `maxPrice`):** Nhập số tiền VNĐ hoặc chọn mức giá gợi ý nhanh.
     - **Nhận trao đổi (`allowExchange`):** Đánh dấu *"Chỉ hiện máy nhận trao đổi"*.
     - **Thứ tự sắp xếp (`sort`):** Mới đăng gần nhất (`newest`), Giá thấp đến cao (`price_asc`), Giá cao đến thấp (`price_desc`).
  2. Người dùng nhấn nút **Áp dụng bộ lọc**.
  3. Hệ thống chuẩn hóa tham số qua `normalizeDiscoverySearchParams`, truy vấn Prisma và hiển thị danh sách thẻ sản phẩm kèm các nhãn tiêu chí đang áp dụng (Active Filter Chips) và thanh phân trang `<Pagination />`.
- **Luồng thay thế / Ngoại lệ (Alternative / Exception Flows):**
  - **E1 — Người dùng nhập `minPrice > maxPrice`:** Hàm `normalizeDiscoverySearchParams` tự động hoán đổi hai giá trị để truy vấn khoảng giá hợp lệ thay vì trả về mảng rỗng do lỗi nhập liệu.
  - **E2 — Tham số `condition` hoặc `page` trên URL không hợp lệ (ví dụ `?condition=INVALID&page=-5`):** Hệ thống tự động bỏ qua `condition` sai và đưa `page` về mặc định `1`.
  - **E3 — Người dùng bấm "Đặt lại" hoặc "Xoá tất cả bộ lọc":** Hệ thống xóa toàn bộ query string, quay về `/listings` mặc định.
- **Hậu điều kiện:** URL phản ánh chính xác trạng thái bộ lọc hiện tại (có thể chia sẻ đường dẫn).

---

### UC-DISC-03: Xem chi tiết sản phẩm, bảng thông số kỹ thuật (`specsJson`) & Action Slots

- **Actor:** Guest, Registered User, Admin
- **Tiền điều kiện:** Người dùng bấm vào một thẻ `<ListingCard />` hoặc truy cập trực tiếp `/listings/[id]`.
- **Luồng sự kiện chính (Basic Flow):**
  1. Hệ thống nhận `id` từ URL và gọi `getListingDetailById(id)`.
  2. Hệ thống giải mã chuỗi JSON `specsJson` và `imagesJson` thông qua `parseSpecsJson` và `parseImagesJson`.
  3. Hệ thống hiển thị trang chi tiết gồm:
     - Hình ảnh thiết bị, nhãn `<StatusBadge />` của tình trạng máy và trạng thái tin đăng.
     - Giá bán định dạng VNĐ, nhãn "Nhận trao đổi" và ghi chú `exchangePreference` (nếu `allowExchange = true`).
     - **Bảng thông số kỹ thuật chuẩn hóa** (chuyển đổi khóa tiếng Anh như `screen`, `chip`, `ram`, `storage`, `battery` sang nhãn tiếng Việt).
     - Thông tin người bán (`fullName`, `phone` — tuyệt đối không truy vấn `passwordHash`).
     - **3 Vùng nút bấm (Action Slots):**
       - **Slot 1 (TV5):** Nút *"Gửi yêu cầu mua"* (`data-slot="tv5-purchase-action"`).
       - **Slot 2 (TV7):** Nút *"Đề nghị trao đổi thiết bị"* (`data-slot="tv7-exchange-action"`).
       - **Slot 3 (TV8):** Nút *"Báo cáo tin vi phạm"* (`data-slot="tv8-report-action"`).
     - Danh sách tối đa 4 thiết bị tương tự cùng danh mục đang ở trạng thái `ACTIVE`.
- **Luồng thay thế / Ngoại lệ (Alternative / Exception Flows):**
  - **E1 — `id` không tồn tại hoặc tin đăng đang ở trạng thái `PENDING`, `HIDDEN`, `REJECTED`:** Hệ thống không tiết lộ nội dung tin mà hiển thị `<EmptyState />` thông báo *"Không tìm thấy tin đăng hoặc thiết bị đã bị ẩn"* kèm nút quay lại `/listings`.
  - **E2 — Tin đăng có `allowExchange = false`:** Nút *"Đề nghị trao đổi thiết bị"* tại Action Slot 2 tự động chuyển sang trạng thái vô hiệu hóa (`disabled`) kèm chú thích người bán chỉ nhận bán thẳng.
  - **E3 — Tin đăng đang `IN_TRANSACTION`, `SOLD` hoặc `EXCHANGED`:** Cả 2 nút *"Gửi yêu cầu mua"* và *"Đề nghị trao đổi thiết bị"* đều bị khóa (`disabled`) kèm cảnh báo thiết bị không còn khả dụng để giao dịch mới.
  - **E4 — `specsJson` bị null hoặc sai cú pháp JSON:** Hàm `parseSpecsJson` bắt ngoại lệ an toàn và hiển thị thông báo *"Người bán chưa bổ sung thông số kỹ thuật chi tiết"*.
- **Hậu điều kiện:** Người dùng nắm rõ thông tin thiết bị và sẵn sàng chuyển tiếp sang luồng Mua (TV5), Trao đổi (TV7) hoặc Báo cáo (TV8).

---

### UC-F04-05: So sánh cấu hình thiết bị (`specsJson`) (`/compare`) *(Sprint 3)*

- **Actor:** Guest, Registered User, Seller, Admin
- **Đối chiếu Spec:** `UC-F04-05` / `US-F04-05-01` (`specs/004-discovery/spec.md`)
- **Tiền điều kiện:** Hệ thống có các tin đăng `ACTIVE`; người dùng chọn thiết bị qua nút `+ So sánh` (`CompareToggleButton`) hoặc truy cập trực tiếp `/compare?ids=id1,id2,id3`.
- **Luồng sự kiện chính (Basic Flow):**
  1. Người dùng chọn tối đa **3 thiết bị `ACTIVE`** từ `ListingCard` hoặc trang `/listings/[id]`; danh sách lưu tại `localStorage` và đồng bộ qua sự kiện Observer `COMPARE_CHANGED_EVENT` (`elade:compare-changed`) tới thanh nổi `CompareBar`.
  2. Người dùng mở `/compare?ids=id1,id2,id3` (hoặc `/compare` tự khôi phục từ `localStorage`).
  3. Server Component gọi `normalizeCompareIds()` và `getListingsForComparison()` chỉ truy vấn các tin `ACTIVE` (không lộ `passwordHash`), giữ đúng thứ tự yêu cầu.
  4. `buildComparisonMatrix(listings)` gộp toàn bộ khóa `specsJson` kèm nhãn tiếng Việt (`formatSpecLabel`), đánh dấu `hasDifference` cho từng hàng thông số và tìm giá thấp nhất (`Giá tốt nhất`).
  5. `ComparePageClient` hiển thị bảng so sánh cạnh nhau 2–3 cột, hỗ trợ checkbox **"Chỉ hiện thông số khác biệt"**, bỏ chọn từng máy hoặc **"Xoá tất cả"**.
- **Luồng thay thế / Ngoại lệ:**
  - **E1 (Chọn quá 3 thiết bị):** Giữ nguyên 3 máy đã chọn và hiện cảnh báo giới hạn tối đa 3 thiết bị.
  - **E2 (URL chứa ID trùng, > 3 ID, ID giả hoặc tin không `ACTIVE`):** Loại trùng, cắt tối đa 3 ID, bỏ qua tin không `ACTIVE`, hiển thị cảnh báo số tin bị bỏ qua và dọn ID hết hạn khỏi `localStorage`.
  - **E3 (`specsJson` bị `null` hoặc lỗi cú pháp JSON):** Không crash, trả giá trị `null` để ô thông số hiển thị `—`.
- **Hậu điều kiện:** Không làm thay đổi CSDL; URL `/compare?ids=...` chia sẻ được trực tiếp.

---

### UC-F04-06: Chuông thông báo trên `Navbar` & Lightbox thư viện ảnh *(Sprint 3)*

- **Actor:** Registered User / Seller / Admin (`NotificationBell`); Guest / Registered User / Seller / Admin (`Lightbox`)
- **Đối chiếu Spec:** `UC-F04-06` / `US-F04-06-01` (`specs/004-discovery/spec.md`)
- **Tiền điều kiện:** Đã đăng nhập (cho `NotificationBell`, dùng API `/api/notifications/**` của TV5); đang xem chi tiết tin hợp lệ tại `/listings/[id]` (cho `Lightbox`).
- **Luồng sự kiện chính (Basic Flow):**
  1. **`NotificationBell` (1 instance duy nhất trên `Navbar` cho cả Desktop & Mobile):**
     - Gọi `GET /api/notifications?page=1&limit=8`, hiển thị badge chưa đọc qua `formatUnreadBadge()` (ẩn nếu `<= 0`, hiện `99+` khi `> 99`).
     - Mở dropdown xem danh sách kèm icon theo `NOTIFICATION_TYPE` và thời gian tương đối; hỗ trợ nút **"Đánh dấu tất cả đã đọc"** (`PATCH /api/notifications/read-all`).
     - Click từng thông báo: cập nhật tức thì trên UI, gọi `PATCH /api/notifications/[id]/read` và chuyển trang tới đường dẫn nội bộ hợp lệ qua `resolveSafeNotificationLink(item.link)`.
  2. **Modal Lightbox (`ListingImageGallery` trên `/listings/[id]`):**
     - Hiển thị ảnh chính + dải thumbnail từ `imagesJson`, bấm ảnh chính hoặc **"Phóng to"** mở Lightbox toàn màn hình.
     - Hỗ trợ phím `Esc` để đóng, mũi tên `←` / `→` chuyển ảnh vòng tròn qua `getNextGalleryIndex()`, click nền để đóng và chọn nhanh trên dải thumbnail.
- **Luồng thay thế / Ngoại lệ:**
  - **E1 (Link thông báo trỏ ra ngoài hoặc bắt đầu bằng `//`):** `resolveSafeNotificationLink()` chặn và trả về `/`.
  - **E2 (API thông báo trả 401/404 hoặc lỗi mạng):** Giữ trạng thái rỗng an toàn hoặc hiện nút *"Thử lại"*, không ảnh hưởng luồng duyệt trang.
  - **E3 (Thiết bị chỉ có 1 ảnh hoặc mảng `imagesJson` rỗng):** Fallback ảnh `/images/placeholder-device.svg`; `getNextGalleryIndex()` giữ nguyên chỉ số `0` an toàn.
- **Hậu điều kiện:** Trạng thái `isRead` được cập nhật đồng bộ qua API của TV5; Lightbox không thay đổi CSDL.

---

## 6. YÊU CẦU CHỨC NĂNG (FR) & PHI CHỨC NĂNG (NFR)

| Mã | Loại | Nội dung yêu cầu | Mức độ |
|---|---|---|---|
| **FR-4.01** | Layout | `Navbar` hiển thị Logo ElectroSwap C2C, ô tìm kiếm nhanh và đủ liên kết tới 8 phân hệ của nhóm | Bắt buộc |
| **FR-4.02** | UI Kit | `ListingCard` và `StatusBadge` hiển thị đồng nhất dữ liệu thiết bị và toàn bộ trạng thái hệ thống | Bắt buộc |
| **FR-4.03** | Discovery | Trang chủ (`/`) và Trang danh sách (`/listings`) chỉ hiển thị công khai các tin có `status = ACTIVE` | Bắt buộc |
| **FR-4.04** | Discovery | Hỗ trợ lọc kết hợp theo Từ khóa, Danh mục, Thương hiệu, Tình trạng, Khoảng giá, Nhận trao đổi | Bắt buộc |
| **FR-4.05** | Detail | Trang chi tiết (`/listings/[id]`) hiển thị bảng thông số kỹ thuật từ `specsJson`, Lightbox ảnh và 3 vùng Action Slots (TV5, TV7, TV8) | Bắt buộc |
| **FR-4.06** | Compare | Trang `/compare` & `CompareBar` cho phép chọn tối đa 3 tin `ACTIVE`, so sánh `specsJson`, highlight `Giá tốt nhất` & hàng khác biệt | Bắt buộc (Sprint 3) |
| **FR-4.07** | Notification UI | `NotificationBell` trên `Navbar` (1 instance responsive, badge `99+`, đọc 1 / đọc tất cả qua `/api/notifications/**` của TV5) | Bắt buộc (Sprint 3) |
| **NFR-4.01** | Bảo mật | Tuyệt đối không truy vấn hoặc trả về trường `passwordHash` của `User` trong mọi câu lệnh Prisma | Bắt buộc |
| **NFR-4.02** | Kiến trúc | Chỉ sử dụng Prisma singleton từ `@/lib/prisma` trong Server Component, không gọi trong Client Component | Bắt buộc |
| **NFR-4.03** | Chất lượng | TypeScript `strict: true`, không sử dụng `any`, giao diện hỗ trợ Responsive trên Mobile, Tablet và Desktop | Bắt buộc |

---

## 7. TIÊU CHÍ CHẤP NHẬN (ACCEPTANCE CRITERIA) & TRUY VẾT

| Mã AC | Kịch bản kiểm chứng | File hiện thực | File kiểm thử |
|---|---|---|---|
| **AC-4.01** | `StatusBadge` trả về đúng nhãn tiếng Việt và màu sắc cho tất cả trạng thái của `Listing`, `PurchaseRequest`, `ExchangeOffer`, `Transaction`, `Report` | `src/components/ui/StatusBadge.tsx` | `tests/discovery.test.ts` |
| **AC-4.02** | `searchActiveListings` chỉ trả về các tin `ACTIVE` (loại bỏ `PENDING`, `SOLD`, `HIDDEN`, `REJECTED`) | `src/features/discovery/queries.ts` | `tests/discovery.test.ts` |
| **AC-4.03** | Lọc theo `category`, `brand`, `condition`, `minPrice`/`maxPrice`, `allowExchange=true` và từ khóa `q` trả về đúng tập sản phẩm từ DB seed | `src/features/discovery/queries.ts`, `src/app/listings/page.tsx` | `tests/discovery.test.ts` |
| **AC-4.04** | Xem chi tiết tin `ACTIVE` (`lst-iphone15pm`) trả về đủ thông số `specs`, thông tin người bán (không có `passwordHash`); xem tin `PENDING` (`lst-tab-s9`) hoặc ID không tồn tại trả về `null` | `src/features/discovery/queries.ts`, `src/app/listings/[id]/page.tsx` | `tests/discovery.test.ts` |
| **AC-4.05** | Người dùng đã đăng nhập thêm/xóa thiết bị `ACTIVE` vào giỏ hàng (`/api/cart`), đồng bộ số lượng tức thì lên `Navbar` qua sự kiện Observer `elade:cart-changed` | `src/features/cart/service.ts`, `src/features/cart/events.ts`, `src/features/cart/components/AppSessionProvider.tsx` | `tests/cart.test.ts` |
| **AC-4.06** | Người mua nâng cấp tài khoản Mở Shop (`POST /api/shop/upgrade` chuyển `USER` → `SELLER`), cập nhật giao diện Shop (`GET/PATCH /api/shop/me`), xem Gian hàng công khai (`/shops/[slug]`) và Admin xác minh `Shop Uy Tín` | `src/features/shop/service.ts`, `src/app/api/shop/**`, `src/app/api/shops/**` | `tests/shop.test.ts` |
| **AC-F04-05-01-01 .. 03** | So sánh 2–3 tin `ACTIVE` (không lộ `passwordHash`), gộp khóa `specsJson` & đánh dấu `hasDifference`; loại trùng/giới hạn tối đa 3/lọc tin không `ACTIVE`; chịu lỗi `specsJson` null/hỏng | `src/app/compare/page.tsx`, `src/features/discovery/compare.ts`, `queries.ts`, `CompareBar.tsx`, `ComparePageClient.tsx` | `tests/discovery.test.ts` (`TC-F04-05-01-01-1`..`03-1`) |
| **AC-F04-06-01-01 .. 02** | `NotificationBell` lọc link nội bộ an toàn, format badge `0`/`5`/`99+`; `ListingImageGallery` Lightbox tính đúng chỉ số vòng tròn `getNextGalleryIndex` | `src/components/layout/NotificationBell.tsx`, `notification-utils.ts`, `ListingImageGallery.tsx`, `utils.ts` | `tests/discovery.test.ts` (`TC-F04-06-01-01-1`..`02-1`) |

> **Kết quả kiểm chứng Sprint 3:** `npm run check` đạt `367/367` tests Pass (13/13 file test), trong đó phân hệ TV4 gồm `tests/discovery.test.ts` (`17/17`), `tests/cart.test.ts` (`4/4`) và `tests/shop.test.ts` (`10/10`).

---

## 8. SƠ ĐỒ TUẦN TỰ (SEQUENCE DIAGRAMS — DISCOVERY, GIỎ HÀNG & CỬA HÀNG)

### 8.1 `SD-DISC-01` — Tìm kiếm & Lọc đa tiêu chí thiết bị công khai (`GET /listings`)

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng (Guest / User)
    participant Page as ListingsPage (Server Component)
    participant Utils as normalizeDiscoverySearchParams
    participant Query as searchActiveListings (queries.ts)
    participant DB as Prisma Singleton (SQLite)

    User->>Page: Truy cập /listings?q=...&category=...&allowExchange=true&sort=price_asc
    Page->>Utils: Chuẩn hóa query string (trim, ép kiểu, tự đảo nếu minPrice > maxPrice)
    Utils-->>Page: DiscoveryFilterParams hợp lệ
    Page->>Query: searchActiveListings(filters)
    Note over Query: Ép điều kiện bất biến status = ACTIVE\nvà chọn chiến lược orderBy (newest | price_asc | price_desc)
    par Truy vấn song song tổng số bản ghi và danh sách phân trang
        Query->>DB: prisma.listing.count({ where })
        DB-->>Query: total
    and
        Query->>DB: prisma.listing.findMany({ where, orderBy, skip, take, select: LISTING_CARD_SELECT })
        DB-->>Query: rows (không chứa passwordHash)
    end
    Query-->>Page: DiscoverySearchResult { items, total, page, totalPages }
    alt total > 0
        Page-->>User: Render DiscoveryFilterBar + Lưới ListingCard + Pagination
    else total === 0
        Page-->>User: Render EmptyState kèm nút "Đặt lại bộ lọc"
    end
```

### 8.2 `SD-CART-01` — Lưu thiết bị vào Giỏ hàng & Đồng bộ UI theo Mẫu thiết kế Observer (`POST /api/cart`)

```mermaid
sequenceDiagram
    autonumber
    actor Buyer as Người mua (Registered User)
    participant Btn as AddToCartButton / ListingActionSlots
    participant Ctx as AppSessionProvider (Client Context)
    participant API as POST /api/cart (route.ts)
    participant Svc as addToCart (cart/service.ts)
    participant DB as Prisma Singleton (SQLite)
    participant Bus as Window Event Bus (Observer)
    participant Nav as Navbar Badge & CartView

    Buyer->>Btn: Bấm "Thêm vào giỏ hàng"
    Btn->>Ctx: addToCart(listingId)
    Ctx->>API: fetch("POST /api/cart", { listingId })
    API->>API: assertSameOrigin(request) & requireUser(request)
    alt Chưa đăng nhập (401 UNAUTHENTICATED)
        API-->>Ctx: 401 { error: { code: "UNAUTHENTICATED" } }
        Ctx-->>Btn: { ok: false, unauthenticated: true }
        Btn-->>Buyer: Điều hướng tới /login (hoặc hiển thị nhắc đăng nhập)
    else Đã đăng nhập hợp lệ
        API->>Svc: addToCart(user.id, listingId)
        Svc->>DB: prisma.listing.findUnique({ where: { id: listingId } })
        alt Tin của chính mình (403) / Không ACTIVE (409) / Đã có trong giỏ (409)
            Svc-->>API: throw CartError (403 FORBIDDEN / 409 CONFLICT)
            API-->>Ctx: JSON error envelope
            Ctx-->>Btn: Hiển thị thông báo lỗi tại chỗ
        else Hợp lệ
            Svc->>DB: prisma.cartItem.create({ data: { userId, listingId } })
            DB-->>Svc: CartItem + Listing info
            Svc-->>API: { item, totalCount }
            API-->>Ctx: 201 { data: { item, totalCount } }
            Ctx->>Bus: notifyCartChanged() -> dispatchEvent("elade:cart-changed")
            Bus-->>Nav: Kích hoạt listener cập nhật cartCount tức thì trên Navbar
            Ctx-->>Btn: Đổi trạng thái nút sang "✓ Đã lưu trong giỏ"
        end
    end
```

### 8.3 `SD-SHOP-01` — Nâng cấp Tài khoản Người mua thành Chủ Shop (`POST /api/shop/upgrade`)

```mermaid
sequenceDiagram
    autonumber
    actor Buyer as Người mua (role = USER)
    participant Form as ShopSetupForm (/seller/upgrade)
    participant API as POST /api/shop/upgrade
    participant Val as readShopInput & slugifyShopName
    participant Svc as upgradeUserToShop (shop/service.ts)
    participant DB as Prisma $transaction (SQLite)
    participant Bus as notifyAuthChanged (Observer)

    Buyer->>Form: Nhập Tên Shop, Tỉnh/Thành, Khẩu hiệu, Chủ đề màu & Gửi form
    Form->>API: POST /api/shop/upgrade (JSON)
    API->>API: assertSameOrigin(request) & requireUser(request)
    API->>Val: Kiểm tra độ dài tên (3-60), định dạng SĐT, chủ đề màu & chuẩn hóa slug
    Val-->>API: ShopUpsertInput hợp lệ
    API->>Svc: upgradeUserToShop(user.id, input)
    Svc->>DB: Bắt đầu prisma.$transaction
    DB-->>Svc: Kiểm tra user.status === ACTIVE, role !== ADMIN, chưa có Shop
    Svc->>DB: tx.shop.create({ ownerId: user.id, slug, bannerTheme, ... })
    Svc->>DB: tx.user.update({ where: { id: user.id }, data: { role: "SELLER" } })
    DB-->>Svc: Commit nguyên tử { shop, user }
    Svc-->>API: { shop, user } (không lộ passwordHash)
    API-->>Form: 201 Created { data: { shop, user } }
    Form->>Bus: notifyAuthChanged() -> dispatchEvent("elade:auth-changed")
    Form-->>Buyer: Cập nhật Navbar sang vai trò "Chủ Shop" & chuyển tới gian hàng
```

### 8.4 `SD-DISC-02` — So sánh Cấu hình (`/compare`) & Chuông thông báo (`NotificationBell`) *(Sprint 3)*

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng
    participant Card as ListingCard / CompareToggleButton
    participant Bar as CompareBar (localStorage + Event Bus)
    participant Page as ComparePage (/compare SSR)
    participant DB as Prisma Singleton (SQLite)
    participant Bell as NotificationBell (Navbar)
    participant NotifAPI as /api/notifications/** (TV5)

    User->>Card: Bấm "+ So sánh" (tối đa 3 tin ACTIVE)
    Card->>Bar: toggleCompareItem() -> dispatchEvent("elade:compare-changed")
    Bar-->>User: Hiển thị CompareBar (hoặc cảnh báo nếu chọn máy thứ 4)
    User->>Page: Mở /compare?ids=id1,id2,id3
    Page->>DB: getListingsForComparison(ids) [where status = ACTIVE, không passwordHash]
    DB-->>Page: Danh sách tin ACTIVE hợp lệ
    Page-->>User: Render bảng so sánh specsJson (Giá tốt nhất + highlight Khác biệt)

    User->>Bell: Đăng nhập / Mở chuông thông báo trên Navbar
    Bell->>NotifAPI: GET /api/notifications?page=1&limit=8
    NotifAPI-->>Bell: { items, unreadCount, total }
    User->>Bell: Chọn 1 thông báo (hoặc "Đánh dấu tất cả đã đọc")
    Bell->>NotifAPI: PATCH /api/notifications/[id]/read (hoặc /read-all)
    NotifAPI-->>Bell: 200 OK
    Bell-->>User: Điều hướng tới resolveSafeNotificationLink(item.link)
```

---

## 9. BẰNG CHỨNG GIAO DIỆN CHẠY THẬT (UI SCREENSHOT EVIDENCE)

Bộ ảnh chụp giao diện thực tế của phân hệ Khám phá, Bộ lọc, Chi tiết 3 Action Slots và Gian hàng Shop được lưu trữ tại thư mục `docs/screenshots/discovery-shop/` để phục vụ kiểm thử giao diện và báo cáo nghiệm thu:

| STT | Màn hình kiểm chứng | Đường dẫn Route | File ảnh bằng chứng |
|---|---|---|---|
| 1 | Trang chủ Khám phá (`M-01`) — Hero, Danh mục, Tin nhận trao đổi & Tin mới | `/` | `docs/screenshots/discovery-shop/01-home-desktop.png` |
| 2 | Trang Bộ lọc đa tiêu chí (`M-05`) — Lọc Điện thoại có bật Nhận trao đổi | `/listings?category=dien-thoai&allowExchange=true` | `docs/screenshots/discovery-shop/02-listings-filter.png` |
| 3 | Trang Chi tiết thiết bị (`M-06` & `M-07`) — Bảng `specsJson`, Giỏ hàng & 3 Action Slots | `/listings/lst-iphone15pm` | `docs/screenshots/discovery-shop/03-listing-detail-slots.png` |
| 4 | Danh bạ Cửa hàng công khai (`M-09`) — Tìm kiếm Shop & Huy hiệu `Shop Uy Tín` | `/shops` | `docs/screenshots/discovery-shop/04-shops-directory.png` |
| 5 | Gian hàng công khai (`M-10`) — Banner chủ đề màu, Thống kê & Thiết bị của Shop | `/shops/an-tech-store` | `docs/screenshots/discovery-shop/05-shop-storefront.png` |
