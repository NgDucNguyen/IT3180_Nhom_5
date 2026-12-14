# Hồ sơ Thiết kế Giao diện Người dùng (UI/UX): Prototype, Wireframe, Site Map & User Flow

- **Dự án:** ElectroSwap C2C (Elade — Electronics Trading & Exchange Marketplace)
- **Học phần:** Nhập môn Công nghệ phần mềm (IT3180) — Nhóm 5
- **Chủ trì (Mũ 1 — UI/UX Lead):** Thành viên 4 (TV4)
- **Phiên bản:** 3.0 — Cập nhật Sprint 3 (đồng bộ `main` `af6ce61`: `/compare`, `CompareBar`, `NotificationBell`, `Lightbox`)
- **Phạm vi:** Toàn bộ **19 màn hình chức năng (`M-01` → `M-19`)** tương ứng **22 route `page.tsx`** trong `src/app/`, hệ thống **Shared Layout** (`src/components/layout/`, gồm `NotificationBell`) và **14 UI Components tái sử dụng** (`src/components/ui/`) cùng `CompareBar` & `Lightbox`.

---

## 1. Tổng quan Kiến trúc Giao diện & Design System

Giao diện hệ thống được thiết kế theo phương pháp **Component-Driven UI** trên nền **Next.js 16 App Router** và **Tailwind CSS v4**, tuân thủ các nguyên tắc thiết kế giao diện người dùng tại **Chương 7 (Mục 7.7)** giáo trình *Nhập môn Công nghệ phần mềm (IT3180)*:

1. **Khung bố cục thống nhất (Shared Shell):**
   - `Navbar` (`src/components/layout/Navbar.tsx`): Thanh điều hướng cố định (`sticky top-0`), tự động thích ứng menu theo 4 vai trò (`Guest`, `USER` — Người mua, `SELLER` — Chủ Shop kiêm Người mua, `ADMIN` — Quản trị viên), hiển thị huy hiệu đếm số lượng thiết bị trong Giỏ hàng qua `AppSessionProvider` và gắn duy nhất **1 instance `NotificationBell`** (`src/components/layout/NotificationBell.tsx`) dùng chung cho cả Desktop & Mobile.
   - `CompareBar` (`src/features/discovery/components/CompareBar.tsx`): Thanh nổi cố định cuối màn hình (`fixed inset-x-0 bottom-0`), đồng bộ tối đa 3 thiết bị `ACTIVE` qua `localStorage` và sự kiện `COMPARE_CHANGED_EVENT` (`elade:compare-changed`), tự ẩn trên `/compare` hoặc khi danh sách trống.
   - `Container` (`src/components/layout/Container.tsx`) & `Footer` (`src/components/layout/Footer.tsx`): Chuẩn hóa chiều rộng tối đa `max-w-7xl`, lưới đáp ứng (Responsive Grid) từ Mobile (`1 cột`), Tablet (`2 cột`) đến Desktop (`3–4 cột` hoặc tỷ lệ `7/12 – 5/12`).
2. **Hệ màu ngữ nghĩa (Semantic Color Tokens — `src/app/globals.css`):**
   - **Thương hiệu & Mua thẳng (`--primary`):** Indigo 600 (`#4f46e5`)
   - **Luồng Trao đổi / Swap (`--exchange`):** Violet 600 (`#7c3aed`) — tách biệt thị giác rõ ràng giữa hành động *Mua* và *Đổi máy*
   - **Trạng thái hệ thống:** Emerald 600 (`ACTIVE` / `COMPLETED`), Amber 600 (`PENDING`), Rose 600 (`REJECTED` / `LOCKED` / `Báo cáo vi phạm`), Slate 50/900 (Nền & Văn bản tương phản cao).
3. **Bộ 14 UI Kit Components dùng chung (`src/components/ui/`):**
   - Nhập liệu & Điều khiển: `Button`, `Input`, `Textarea`, `Select`
   - Hiển thị dữ liệu: `Card`, `ListingCard`, `StatusBadge`, `PriceText`, `Pagination`
   - Phản hồi trạng thái & Hộp thoại: `Modal`, `ConfirmDialog`, `EmptyState`, `ErrorState`, `PageLoader` (+ `ModulePlaceholder`).

---

## 2. Sơ đồ Phân cấp Toàn bộ Màn hình (Site Map — 19 Màn hình / 22 Routes)

Sơ đồ dưới đây thể hiện cấu trúc phân cấp của toàn bộ 19 màn hình chức năng và 4 đường dẫn bí danh (alias routes) đang vận hành trong `src/app/`:

```mermaid
flowchart TD
    Root["Khung Giao Diện Chung (RootLayout + AppSessionProvider + Navbar & NotificationBell + Footer + CompareBar)"]

    Root --> PublicGroup["Cụm Công khai & Khám phá (Guest / Mọi Actor)"]
    Root --> AuthGroup["Cụm Tài khoản & Cá nhân (TV1 & TV4)"]
    Root --> SellerGroup["Cụm Kênh Người bán & Cửa hàng (TV3 & TV4)"]
    Root --> DealGroup["Cụm Thương lượng & Giao dịch C2C (TV5, TV6, TV7)"]
    Root --> AdminGroup["Cụm Quản trị & Kiểm duyệt (TV8 & TV2)"]

    PublicGroup --> M01["M-01: Trang chủ Khám phá\n(/)"]
    PublicGroup --> M05["M-05: Tìm kiếm & Lọc đa tiêu chí\n(/listings)"]
    PublicGroup --> M19["M-19: So sánh cấu hình thiết bị\n(/compare)"]
    PublicGroup --> M06["M-06: Chi tiết thiết bị, Lightbox & specsJson\n(/listings/[id])"]
    M06 --> M07["M-07: Cụm Hộp thoại 3 Action Slots\n(Modal Mua / Trao đổi / Báo cáo)"]
    PublicGroup --> M09["M-09: Danh bạ Cửa hàng\n(/shops)"]
    PublicGroup --> M10["M-10: Gian hàng công khai Shop\n(/shops/[slug])"]

    AuthGroup --> M02["M-02: Đăng nhập\n(/login)"]
    AuthGroup --> M03["M-03: Đăng ký tài khoản\n(/register)"]
    AuthGroup --> M04["M-04: Hồ sơ cá nhân & Đổi mật khẩu\n(/profile)"]
    AuthGroup --> M08["M-08: Giỏ hàng quan tâm\n(/cart)"]

    SellerGroup --> M11["M-11: Đăng ký Mở Shop (USER -> SELLER)\n(/seller/upgrade)"]
    SellerGroup --> M12["M-12: Thiết lập & Giao diện Shop\n(/seller/shop)"]
    SellerGroup --> M13["M-13: Đăng tin & Upload nhiều ảnh\n(/listings/create)"]
    SellerGroup --> M14["M-14: Quản lý & Sửa tin bán\n(/seller/listings | alias: /my-listings)"]

    DealGroup --> M15["M-15: Yêu cầu mua đã gửi\n(/buyer/requests | alias: /my-requests)"]
    DealGroup --> M16["M-16: Đề nghị Trao đổi 2 chiều\n(/exchanges | alias: /exchange)"]
    DealGroup --> M17["M-17: Đơn bán & Lịch sử giao dịch\n(/transactions | alias: /my-transactions)"]

    AdminGroup --> M18["M-18: Bảng điều khiển Quản trị viên\n(/admin — Thống kê, Duyệt tin, Báo cáo, User, Audit Log)"]
```

---

## 3. Sơ đồ Luồng Điều hướng Người dùng (User Flow)

Luồng tương tác xuyên suốt từ lúc Khách vãng lai khám phá thiết bị đến khi đăng nhập, lưu giỏ hàng, mở Shop hoặc hoàn tất giao dịch Mua / Trao đổi hai chiều:

```mermaid
flowchart LR
    Guest(["Khách / Người dùng"]) --> M01["M-01: Trang chủ (/)"]
    M01 -->|"Tìm từ khóa / Chọn danh mục"| M05["M-05: Bộ lọc (/listings)"]
    M01 -->|"Xem danh bạ Shop"| M09["M-09: Cửa hàng (/shops)"]
    M09 --> M10["M-10: Gian hàng (/shops/[slug])"]
    M05 -->|"Chọn thẻ sản phẩm"| M06["M-06: Chi tiết & Lightbox (/listings/[id])"]
    M05 -->|"Chọn + So sánh (tối đa 3)"| M19["M-19: So sánh cấu hình (/compare)"]
    M06 -->|"Chọn + So sánh / CompareBar"| M19
    M19 -->|"Xem chi tiết máy đã chọn"| M06
    M10 -->|"Chọn thẻ sản phẩm"| M06

    M06 -->|"Chưa đăng nhập"| M02["M-02: Đăng nhập (/login)"]
    M02 <-->|"Chưa có TK"| M03["M-03: Đăng ký (/register)"]

    M06 -->|"Lưu quan tâm"| M08["M-08: Giỏ hàng (/cart)"]
    M08 -->|"Quay lại chốt đơn"| M06

    M06 -->|"Mở M-07: Action Slot 1"| M15["M-15: Yêu cầu mua (/buyer/requests)"]
    M06 -->|"Mở M-07: Action Slot 2"| M16["M-16: Đề nghị trao đổi (/exchanges)"]
    M06 -->|"Mở M-07: Action Slot 3"| M18["M-18: Admin xử lý báo cáo (/admin)"]

    M15 -->|"Người bán chấp nhận"| M17["M-17: Giao dịch 2 chiều (/transactions)"]
    M16 -->|"Chủ máy chấp nhận"| M17
    Bell["NotificationBell (Navbar)"] -.->|"Click thông báo -> đọc & điều hướng"| M17
    Bell -.->|"Thông báo duyệt tin / trao đổi"| M16

    M04["M-04: Hồ sơ (/profile)"] -->|"Nâng cấp USER -> SELLER"| M11["M-11: Mở Shop (/seller/upgrade)"]
    M11 --> M12["M-12: Cài đặt Shop (/seller/shop)"]
    M12 --> M13["M-13: Đăng tin (/listings/create)"]
    M13 -->|"Chờ duyệt PENDING"| M18
    M18 -->|"Duyệt ACTIVE"| M05
```

---

## 4. Danh mục Chi tiết 19 Màn hình Giao diện (`M-01` → `M-19`)

Bảng dưới đây đối chiếu toàn bộ 19 màn hình chức năng với file mã nguồn thực tế, quyền truy cập, UI Kit sử dụng và API kết nối:

| Mã MH | Tên màn hình | Đường dẫn Route (kèm Alias) | File hiện thực (`src/app/...`) | Actor sử dụng | Thành phần UI Kit & Feature chính | Chủ sở hữu |
|---|---|---|---|---|---|---|
| **M-01** | Trang chủ Khám phá sàn | `/` | `src/app/page.tsx` | Tất cả (`Guest`, `USER`, `SELLER`, `ADMIN`) | `Container`, `ListingCard`, `Button`, `EmptyState`, Hero Search, Category Grid | **TV4** |
| **M-02** | Đăng nhập hệ thống | `/login` | `src/app/(auth)/login/page.tsx` | `Guest` | `Card`, `Input`, `Button`, `LoginForm`, đồng bộ `notifyAuthChanged()` | **TV1** |
| **M-03** | Đăng ký tài khoản | `/register` | `src/app/(auth)/register/page.tsx` | `Guest` | `Card`, `Input`, `Button`, `RegisterForm` | **TV1** |
| **M-04** | Hồ sơ cá nhân & Vai trò | `/profile` | `src/app/profile/page.tsx` | `USER`, `SELLER`, `ADMIN` | `Card`, `Input`, `Button`, `StatusBadge`, `ProfileView` | **TV1** |
| **M-05** | Khám phá, Tìm kiếm & Lọc đa tiêu chí | `/listings` | `src/app/listings/page.tsx` (+ `loading.tsx`, `error.tsx`) | Tất cả | `DiscoveryFilterBar`, `ListingCard`, `Pagination`, `EmptyState`, `ErrorState`, `PageLoader` | **TV4** |
| **M-06** | Chi tiết thiết bị, Lightbox & Thông số `specsJson` | `/listings/[id]` | `src/app/listings/[id]/page.tsx` (+ `loading.tsx`) | Tất cả | `ListingImageGallery` (kèm Modal Lightbox `Esc`/`←`/`→`), `CompareToggleButton`, `StatusBadge`, `PriceText`, `AddToCartButton`, `ListingActionSlots` | **TV4** |
| **M-07** | Cụm Hộp thoại Hành động (3 Action Slots) | Nội tuyến trên `/listings/[id]` | `src/features/discovery/components/ListingActionSlots.tsx` | `USER`, `SELLER` | `Modal`, `Input`, `Select`, `Textarea`, `Button` cho Mua (TV5), Trao đổi (TV7), Báo cáo (TV8) | **TV4** (khung) + **TV5/7/8** |
| **M-08** | Giỏ hàng / Danh sách quan tâm | `/cart` | `src/app/cart/page.tsx` | `USER`, `SELLER` | `CartView`, `Card`, `PriceText`, `StatusBadge`, `Button`, `EmptyState` | **TV4** |
| **M-09** | Danh bạ Cửa hàng công khai | `/shops` | `src/app/shops/page.tsx` | Tất cả | `Card`, `Input` tìm Shop, Huy hiệu `Shop Uy Tín`, Thống kê tin đang bán / nhận đổi | **TV4** |
| **M-10** | Gian hàng công khai (Shop Storefront) | `/shops/[slug]` | `src/app/shops/[slug]/page.tsx` | Tất cả | `ShopStorefront`, `SHOP_THEME_MAP` (5 chủ đề màu), `ListingCard`, Bộ lọc danh mục trong Shop | **TV4** |
| **M-11** | Đăng ký Mở Shop (Nâng cấp Người bán) | `/seller/upgrade` | `src/app/seller/upgrade/page.tsx` | `USER` (chưa có Shop) | `ShopSetupForm`, `Input`, `Textarea`, Bộ chọn 5 `bannerTheme`, Tải ảnh đại diện Shop | **TV4** |
| **M-12** | Thiết lập & Tùy biến Shop của tôi | `/seller/shop` | `src/app/seller/shop/page.tsx` | `SELLER` | `ShopSetupForm` (chế độ cập nhật `PATCH /api/shop/me`), Xem trước thẻ Banner Shop | **TV4** |
| **M-13** | Đăng tin bán / trao đổi thiết bị | `/listings/create` | `src/app/listings/create/page.tsx` | `SELLER` | `CreateListingForm`, `Input`, `Select`, `Textarea`, Khóa-giá trị động `specsJson`, Upload ảnh | **TV3** |
| **M-14** | Kênh Người bán — Quản lý & Sửa tin | `/seller/listings` *(alias: `/my-listings`)* | `src/app/seller/listings/page.tsx`, `src/app/my-listings/page.tsx` | `SELLER` | `SellerListingsView`, Bộ lọc 7 trạng thái, `Modal` sửa tin, `ConfirmDialog` ẩn/bỏ ẩn/xóa | **TV3** |
| **M-15** | Quản lý Yêu cầu mua đã gửi | `/buyer/requests` *(alias: `/my-requests`)* | `src/app/buyer/requests/page.tsx`, `src/app/my-requests/page.tsx` | `USER`, `SELLER` | `BuyerRequestsClient`, Tab lọc trạng thái, `StatusBadge`, `PriceText`, `ConfirmDialog` hủy đơn | **TV5** |
| **M-16** | Quản lý Đề nghị Trao đổi 2 chiều | `/exchanges` *(alias: `/exchange`)* | `src/app/exchanges/page.tsx`, `src/app/exchange/page.tsx` | `USER`, `SELLER` | `ExchangeDashboard`, 2 Tab *Đã nhận / Đã gửi*, So sánh cặp máy `X ⇄ Y` + `cashTopUp` | **TV7** |
| **M-17** | Đơn mua đến & Lịch sử Giao dịch | `/transactions` *(alias: `/my-transactions`)* | `src/app/transactions/page.tsx`, `src/app/my-transactions/page.tsx` | `USER`, `SELLER` | `TransactionsWorkspace`, Duyệt đơn mua đến, Xác nhận hoàn tất 2 chiều (`buyerConfirmed` & `sellerConfirmed`) | **TV6** |
| **M-18** | Bảng điều khiển Quản trị viên | `/admin` | `src/app/admin/page.tsx` | `ADMIN` | `AdminDashboard` (KPI & biểu đồ Tailwind, Duyệt tin `PENDING`, Xử lý `Report`, Khóa/Mở `User`, Xác minh `Shop`, Nhật ký `AdminAuditLog`) | **TV8** + **TV2** |
| **M-19** | So sánh cấu hình thiết bị (`specsJson`) | `/compare` *(kèm `?ids=id1,id2,id3`)* | `src/app/compare/page.tsx` | Tất cả | `ComparePageClient`, `CompareBar`, `CompareToggleButton`, `PriceText`, `StatusBadge`, `EmptyState`, `ListingCard` gợi ý | **TV4** |

> [!NOTE]
> Tổng số file `page.tsx` trong `src/app/` là **22 routes** = **18 route chính** (`M-01..M-06`, `M-08..M-19`) + **4 route bí danh tương thích ngược** (`/my-listings`, `/my-requests`, `/exchange`, `/my-transactions`), kết hợp cùng **Cụm 3 Hộp thoại Hành động (`M-07`)**, **Chuông thông báo `NotificationBell`**, **Thanh nổi `CompareBar`** và **Modal Lightbox** tạo thành trọn bộ **19 màn hình chức năng**.

---

## 5. Đặc tả Wireframe Bố cục theo Cụm Nghiệp vụ

### 5.1 Cụm Khám phá, Tìm kiếm & Chi tiết Thiết bị (`M-01`, `M-05`, `M-06`, `M-07`)

#### Wireframe `M-01` & `M-05`: Trang chủ (`/`) và Trang Khám phá & Bộ lọc (`/listings`)
```text
+---------------------------------------------------------------------------------------+
| [Logo ELADE]  Khám phá | Cửa hàng | Kênh Người bán | Yêu cầu mua | Giao dịch | Swap  |
|                                                  [🚀 Mở Shop] [🛒 Giỏ (2)] [👤 Hồ sơ] |
+---------------------------------------------------------------------------------------+
| HERO / THANH BỘ LỌC ĐA TIÊU CHÍ (DiscoveryFilterBar)                                  |
| Từ khóa: [ iPhone 15, MacBook, RTX... ]  Danh mục: [Tất cả v]  Thương hiệu: [Tất cả v]|
| Tình trạng: [Tất cả v]  Giá từ: [________]  Giá đến: [________]  Sắp xếp: [Mới nhất v]|
| [x] Chỉ hiển thị thiết bị nhận Trao đổi (Swap)        [Áp dụng bộ lọc] [Đặt lại]      |
+---------------------------------------------------------------------------------------+
| Đang hiển thị 9 thiết bị phù hợp   [Chip: Điện thoại x] [Chip: Nhận trao đổi x]       |
| +-------------------------+  +-------------------------+  +-------------------------+ |
| | [Như mới]   [🔄 Đổi máy]|  | [Mới 100%]              |  | [Tốt]       [🔄 Đổi máy]| |
| |      [Ảnh 4:3 SVG]      |  |      [Ảnh 4:3 SVG]      |  |      [Ảnh 4:3 SVG]      | |
| | Điện thoại • Apple      |  | Laptop • Dell           |  | Máy tính bảng • Apple   | |
| | iPhone 15 Pro Max 256GB |  | Dell XPS 13 Plus 9320   |  | iPad Air 5 M1 64GB      | |
| | 🏪 Táo Việt ✓ Uy tín    |  | 🏪 Bình Laptop          |  | 🏪 Táo Việt ✓ Uy tín    | |
| | 25.900.000 ₫  [🛒 +Giỏ] |  | 27.500.000 ₫  [🛒 +Giỏ] |  | 11.200.000 ₫  [🛒 +Giỏ] | |
| +-------------------------+  +-------------------------+  +-------------------------+ |
|                             [ « Trước ]  [ 1 ]  [ 2 ]  [ Sau » ]                      |
+---------------------------------------------------------------------------------------+
```

#### Wireframe `M-06` & `M-07`: Chi tiết thiết bị (`/listings/[id]`) & 3 Hộp thoại Action Slots
```text
+---------------------------------------------------------------------------------------+
| Breadcrumb: Trang chủ  /  Khám phá  /  Điện thoại  /  iPhone 15 Pro Max 256GB         |
+---------------------------------------------------+-----------------------------------+
| CỘT TRÁI (7/12): GALLERY ẢNH & BẢNG SPECSJSON     | CỘT PHẢI (5/12): GIÁ, SHOP & SLOTS|
| +-----------------------------------------------+ | [Như mới] [Đang bán] [🔄 Trade-in]|
| |                                               | | iPhone 15 Pro Max 256GB Titan     |
| |           ẢNH CHÍNH THIẾT BỊ (4:3)            | | Giá bán: 25.900.000 ₫             |
| |                                               | | Ưu tiên đổi: iPad Pro M2 / Mac M2 |
| |  [Thumb 1]  [Thumb 2]  [Thumb 3]              | |-----------------------------------|
| +-----------------------------------------------+ | 🏪 Cửa hàng: Táo Việt Store [✓]   |
| | THÔNG SỐ KỸ THUẬT (parseSpecsJson)            | |    Hà Nội • Xem gian hàng ->      |
| | • Màn hình      : 6.7 inch Super Retina XDR   | |-----------------------------------|
| | • Vi xử lý      : Apple A17 Pro               | | [🛒 Thêm vào giỏ hàng / Quan tâm] |
| | • RAM / Bộ nhớ  : 8GB / 256GB                 | | [SLOT 1 - TV5: Gửi yêu cầu mua  ] |
| | • Pin           : 98%                         | | [SLOT 2 - TV7: Đề nghị trao đổi ] |
| +-----------------------------------------------+ | [SLOT 3 - TV8: 🚩 Báo cáo tin   ] |
+---------------------------------------------------+-----------------------------------+
| HỘP THOẠI NỔI M-07 (Modal mở khi bấm Slot 1 / Slot 2 / Slot 3):                       |
|  • Modal Mua (TV5)     : Nhập giá đề xuất (VNĐ) + Lời nhắn -> POST /api/purchase-...  |
|  • Modal Trao đổi (TV7): Chọn 1 máy ACTIVE của mình + Tiền bù -> POST /api/exchange-..|
|  • Modal Báo cáo (TV8) : Chọn mã lý do (FRAUD/SPAM/...) + Mô tả -> POST /api/reports  |
+---------------------------------------------------------------------------------------+
```

---

### 5.2 Cụm Tài khoản & Giỏ hàng Quan tâm (`M-02`, `M-03`, `M-04`, `M-08`)

```text
+-----------------------------------------+   +-----------------------------------------+
| M-02 / M-03: ĐĂNG NHẬP & ĐĂNG KÝ        |   | M-08: GIỎ HÀNG QUAN TÂM (/cart)         |
| +-------------------------------------+ |   | Tổng thiết bị lưu: 3 | Còn mở bán: 2    |
| | Chào mừng quay lại Elade C2C        | |   | Tổng tạm tính (máy ACTIVE): 37.100.000₫ |
| | Email    : [ mua@nhom5.vn         ] | |   | +-------------------------------------+ |
| | Mật khẩu : [ ••••••••••           ] | |   | | [Ảnh] iPhone 15 Pro Max  25.900.000₫| |
| | (Chỉ ở M-03: Họ tên + Số ĐT)        | |   | |       [Đang bán] [Mở trang chốt đơn]| |
| | [       Đăng nhập ngay            ] | |   | |                         [Xóa khỏi giỏ]|
| | Chưa có tài khoản? Đăng ký ->       | |   | +-------------------------------------+ |
| +-------------------------------------+ |   | [Xóa toàn bộ giỏ] [Tiếp tục khám phá ->]|
+-----------------------------------------+   +-----------------------------------------+
```

---

### 5.3 Cụm Cửa hàng & Kênh Người bán (`M-09`, `M-10`, `M-11`, `M-12`, `M-13`, `M-14`)

#### Wireframe `M-09` & `M-10`: Danh bạ Shop (`/shops`) và Gian hàng công khai (`/shops/[slug]`)
```text
+---------------------------------------------------------------------------------------+
| BANNER GIAN HÀNG (5 Chủ đề màu SHOP_THEME_MAP: Indigo / Emerald / Amber / Rose / Slate)|
| [Avatar Shop]  TÁO VIỆT STORE  [✓ Shop Uy Tín]                     📍 Quận Cầu Giấy, HN|
|                "Chuyên iPhone, iPad, MacBook nguyên bản - Nhận thu cũ đổi mới"        |
| Thống kê: [ 5 Đang bán ]  [ 3 Nhận trao đổi ]  [ 2 Giao dịch hoàn tất ]  [ Tỷ lệ 100% ]|
+---------------------------------------------------------------------------------------+
| Lọc nhanh theo danh mục trong Shop: [Tất cả (5)] [Điện thoại (3)] [Máy tính bảng (2)] |
| +-------------------------+  +-------------------------+  +-------------------------+ |
| | ListingCard Thiết bị 1  |  | ListingCard Thiết bị 2  |  | ListingCard Thiết bị 3  | |
| +-------------------------+  +-------------------------+  +-------------------------+ |
| LỊCH SỬ THIẾT BỊ ĐÃ GIAO DỊCH THÀNH CÔNG (SOLD / EXCHANGED)                           |
+---------------------------------------------------------------------------------------+
```

#### Wireframe `M-11`, `M-12`, `M-13`, `M-14`: Mở Shop, Cài đặt Shop & Quản lý Tin đăng
```text
+-----------------------------------------+   +-----------------------------------------+
| M-11 / M-12: MỞ SHOP & CÀI ĐẶT SHOP     |   | M-13 / M-14: ĐĂNG TIN & QUẢN LÝ TIN BÁN |
| Tên Shop*   : [ Minh Hoàng Tech     ]   |   | [+ Đăng tin mới (/listings/create)]     |
| Slug URL    : [ minh-hoang-tech     ]   |   | Tab: Tất cả | Chờ duyệt | Đang bán | Ẩn |
| Tỉnh/Thành* : [ Hà Nội              ]   |   | +-------------------------------------+ |
| Khẩu hiệu   : [ Trao đổi đồ công nghệ]  |   | | MacBook Air M2 16GB     22.500.000₫ | |
| Màu chủ đề  : (o)Indigo ( )Emerald ...  |   | | Trạng thái: [ACTIVE - Đang bán]     | |
| Ảnh đại diện: [ Tải ảnh PNG/JPG/WebP ]  |   | | [Sửa tin -> về PENDING] [Ẩn] [Xóa]  | |
| [ Xác nhận Mở Shop / Lưu thay đổi ]     |   | +-------------------------------------+ |
+-----------------------------------------+   +-----------------------------------------+
```

---

### 5.4 Cụm Thương lượng, Giao dịch 2 chiều & Quản trị (`M-15`, `M-16`, `M-17`, `M-18`)

```text
+---------------------------------------------------------------------------------------+
| M-16: ĐỀ NGHỊ TRAO ĐỔI (/exchanges)          | M-17: ĐƠN BÁN & GIAO DỊCH (/transactions)|
| [Tab: Đề nghị nhận được] [Tab: Đã gửi đi]    | Khu vực 1: Yêu cầu mua gửi tới tin của tôi|
| +------------------------------------------+ |  • Đơn #PR-01: Mua iPhone 15PM giá 25.5tr|
| | Máy của họ (Y)  ⇄  Máy của bạn (X)       | |    [Chấp nhận -> Tạo Transaction] [Từ chối]|
| | iPad Pro M2     ⇄  iPhone 15 Pro Max     | | Khu vực 2: Giao dịch đang diễn ra / Lịch sử|
| | Tiền bù thêm: +3.500.000 ₫ [PENDING]     | |  • #TX-01 [IN_PROGRESS] (Mua / Trao đổi) |
| | [Chấp nhận đổi -> Khóa cả 2 máy] [Từ chối]| |    Người mua: [✓]  Người bán: [Chờ xác nhận]|
| +------------------------------------------+ |    [Xác nhận đã giao/nhận máy] [Hủy GD]  |
+---------------------------------------------------------------------------------------+
| M-18: BẢNG ĐIỀU KHIỂN QUẢN TRỊ VIÊN (/admin)                                          |
| [1. Duyệt tin PENDING] [2. Báo cáo vi phạm] [3. Người dùng] [4. Shop Uy Tín] [5. Danh mục]|
| +-----------------------------------------------------------------------------------+ |
| | • Duyệt tin: Xem chi tiết tin PENDING -> [Duyệt sang ACTIVE] / [Từ chối REJECTED] | |
| | • Báo cáo  : Xem lý do & mô tả -> [Xác nhận vi phạm + Gỡ tin] / [Bác bỏ DISMISSED]| |
| | • Người dùng & Shop: [Khóa / Mở khóa USER] • [Gắn / Gỡ huy hiệu ✓ Shop Uy Tín]    | |
| | • Danh mục & Thương hiệu (TV2): Thêm / Sửa / Xóa Category & Brand                 | |
| +-----------------------------------------------------------------------------------+ |
+---------------------------------------------------------------------------------------+
```

### 5.5 Cụm Thành phần Mới Sprint 3 (`M-19 /compare`, `CompareBar`, `NotificationBell`, `Modal Lightbox`)

#### Wireframe 1 — Trang So sánh cấu hình thiết bị (`M-19`: `/compare?ids=id1,id2,id3`)
```text
+-------------------------------------------------------------------------------------------+
| Breadcrumb: Trang chủ / Khám phá / So sánh cấu hình thiết bị      [ ← Quay lại Khám phá ] |
| ⚖️ So sánh cấu hình thiết bị — Đối chiếu tối đa 3 thiết bị đang mở bán                    |
+-------------------------------------------------------------------------------------------+
| [Đang so sánh 3/3 thiết bị]  Có 4/6 thông số khác nhau                                    |
|                                   [x] Chỉ hiện thông số khác biệt          [ Xoá tất cả ] |
+--------------------+-----------------------+-----------------------+----------------------+
| TIÊU CHÍ SO SÁNH   | [Ảnh 4:3]         [✕] | [Ảnh 4:3]         [✕] | [Ảnh 4:3]        [✕] |
|                    | Điện thoại • Apple    | Điện thoại • Samsung  | Điện thoại • Xiaomi  |
|                    | iPhone 15 Pro Max     | Galaxy S24 Ultra      | Xiaomi 14 Ultra      |
|                    | [Xem chi tiết →][Bỏ]  | [Xem chi tiết →][Bỏ]  | [Xem chi tiết →][Bỏ] |
+--------------------+-----------------------+-----------------------+----------------------+
| 💰 Giá niêm yết    | 25.900.000 ₫          | 23.500.000 ₫          | 18.900.000 ₫         |
|                    |                       |                       | [✓ Giá tốt nhất]     |
+--------------------+-----------------------+-----------------------+----------------------+
| ✨ Tình trạng      | [Như mới]             | [Như mới]             | [Tốt]                |
| 🔄 Hỗ trợ trao đổi | [✓ Nhận trao đổi]     | [✓ Nhận trao đổi]     | [Chỉ bán thẳng]      |
| 🏪 Shop / Người bán| An Tech Store ✓       | Bình Mobile ✓         | Chi Hub              |
+--------------------+-----------------------+-----------------------+----------------------+
| ⚙️ BẢNG SO SÁNH THÔNG SỐ KỸ THUẬT (specsJson)                                             |
+--------------------+-----------------------+-----------------------+----------------------+
| Màn hình [Khác biệt]| 6.7 inch OLED 120Hz  | 6.8 inch AMOLED 120Hz | 6.73 inch LTPO 120Hz |
| Chip     [Khác biệt]| Apple A17 Pro        | Snapdragon 8 Gen 3    | Snapdragon 8 Gen 3   |
| RAM                | 8 GB                  | 12 GB                 | 16 GB                |
| Pin      [Khác biệt]| 98%                   | 5000 mAh              | —  (fallback null)   |
+--------------------+-----------------------+-----------------------+----------------------+
```

#### Wireframe 2 — Thanh nổi `CompareBar` (Cố định cuối màn hình — `fixed inset-x-0 bottom-0`)
```text
+-------------------------------------------------------------------------------------------+
| [⚠️ Cảnh báo khi chọn máy thứ 4: Đã đạt tối đa 3 thiết bị so sánh — hãy bỏ bớt 1 máy] [✕] |
| +---------------------+ +---------------------+ +---------------------+  Đã chọn 2/3      |
| | [Ảnh] iPhone 15PM [✕]| | [Ảnh] S24 Ultra  [✕]| | + Chọn thêm thiết bị|  [ Xoá tất cả ]  |
| |       25.900.000 ₫  | |       23.500.000 ₫  | |        (3/3)        |  [⚖️ So sánh (2)→]|
| +---------------------+ +---------------------+ +---------------------+                   |
+-------------------------------------------------------------------------------------------+
* Tự động ẩn khi danh sách rỗng hoặc người dùng đang ở ngay trang /compare.
```

#### Wireframe 3 — Chuông thông báo `NotificationBell` trên `Navbar` (1 instance Desktop & Mobile)
```text
Navbar (Desktop & Mobile — mount duy nhất 1 <NotificationBell userId={user.id} />):
+---------------------------------------------------------------------------+
| [Logo ELADE] ...  [🚀 Mở Shop]  [🛒 Giỏ (2)]  [🔔 Thông báo (99+)] [👤 ▼] |
+------------------------------------------------------------+--------------+
                                                             v
                                    +---------------------------------------+
                                    | THÔNG BÁO [3 mới] [Đánh dấu tất cả ✓] |
                                    +---------------------------------------+
                                    | [🛒] Có yêu cầu mua mới           (●) |
                                    |      Nguyễn Văn Mua gửi yêu cầu...    |
                                    |      2 phút trước  -> /transactions   |
                                    +---------------------------------------+
                                    | [✅] Tin đăng đã được duyệt           |
                                    |      iPhone 15 Pro Max đã lên sàn     |
                                    |      1 giờ trước   -> /listings/...   |
                                    +---------------------------------------+
* Click item: đánh dấu đã đọc (PATCH /api/notifications/[id]/read) + điều hướng nội bộ an toàn.
* Badge tự format: <= 0 ẩn, 1..99 hiện số nguyên, > 99 hiện "99+".
```

#### Wireframe 4 — Modal Lightbox phóng to ảnh trên `/listings/[id]` (`ListingImageGallery`)
```text
+===========================================================================================+
| iPhone 15 Pro Max 256GB Titan Tự Nhiên                                               [✕]  |
| Ảnh 1 / 4 · Dùng phím ← / → để chuyển ảnh, Esc để đóng                                    |
+===========================================================================================+
|                                                                                           |
|       [ ‹ ]                     +---------------------------+                     [ › ]   |
|     (ArrowLeft)                 |                           |                 (ArrowRight)|
|                                 |     ẢNH PHÓNG TO (72vh)   |                             |
|                                 |      object-contain       |                             |
|                                 +---------------------------+                             |
|                                                                                           |
|                     [Thumb 1*]   [Thumb 2]   [Thumb 3]   [Thumb 4]                        |
+===========================================================================================+
* Hỗ trợ chuyển ảnh vòng tròn (getNextGalleryIndex), khóa cuộn nền, đóng bằng Esc / click nền.
```

---

## 6. Đánh giá Tính dùng được theo 7 Nguyên tắc ISO 9241-110 (Chương 7 Giáo trình)

Đối chiếu thiết kế giao diện **ElectroSwap C2C** với 7 nguyên tắc đối thoại chuẩn **ISO 9241-110** trong Chương 7 giáo trình *Nhập môn Công nghệ phần mềm*:

| STT | Nguyên tắc ISO 9241-110 | Cách hiện thực cụ thể trên giao diện ElectroSwap C2C |
|---|---|---|
| **1** | **Phù hợp với nhiệm vụ** (*Suitability for the task*) | Phân tách rõ nút **Mua** (màu Indigo), nút **Đề nghị trao đổi** (màu Violet) và bàn **So sánh cấu hình `/compare`** làm nổi bật giá tốt nhất + hàng thông số khác biệt; tự động khóa nút Trao đổi nếu `allowExchange = false`. |
| **2** | **Tự mô tả** (*Self-descriptiveness*) | Mọi trạng thái kỹ thuật (`PENDING`, `IN_TRANSACTION`, `EXCHANGED`...) đều được ánh xạ qua `<StatusBadge />` sang nhãn Tiếng Việt dễ hiểu kèm màu ngữ nghĩa nhất quán trên toàn bộ 19 màn hình; chuông `NotificationBell` hiển thị badge chưa đọc (`99+`) và thời gian tương đối rõ ràng. |
| **3** | **Khả năng điều khiển** (*Controllability*) | Bộ lọc `/listings` đồng bộ hai chiều với URL Query String (`?q=...&category=...&sort=...`); bảng `/compare` cho phép bật/tắt `"Chỉ hiện thông số khác biệt"`, gỡ từng máy; Lightbox hỗ trợ điều khiển trực tiếp bằng phím `Esc`, `←`, `→` và dải thumbnail. |
| **4** | **Phù hợp với kỳ vọng người dùng** (*Conformity with user expectations*) | Tuân thủ chuẩn sàn TMĐT quen thuộc: `Navbar` có ô giỏ hàng kèm badge số lượng cập nhật tức thì qua sự kiện Observer `CART_CHANGED_EVENT`, Breadcrumb phân cấp rõ ràng, định dạng tiền tệ VNĐ (`25.900.000 ₫`). |
| **5** | **Khả năng chịu lỗi** (*Error tolerance*) | Các hành động nhạy cảm (Ẩn/Xóa tin, Hủy đơn, Hủy giao dịch, Khóa user) đều có hộp thoại `<ConfirmDialog />` xác nhận; nhập `minPrice > maxPrice` tự động hoán đổi thông minh thay vì báo lỗi trống; lỗi JSON `specsJson` có fallback an toàn. |
| **6** | **Phù hợp để cá nhân hóa** (*Suitability for individualization*) | Chủ Shop được tự chọn 1 trong 5 bảng màu giao diện cửa hàng (`SHOP_THEME_MAP`: Indigo, Emerald, Amber, Rose, Slate), tải ảnh đại diện riêng và tùy chỉnh khẩu hiệu/đường dẫn `slug` tại `/seller/shop`. |
| **7** | **Phù hợp cho việc học** (*Suitability for learning*) | Biểu mẫu có `helperText` gợi ý định dạng ngay dưới ô nhập (`Input`, `Select`, `Textarea`); tài khoản Người mua thấy rõ nút gợi ý **`🚀 Mở Shop`** trên `Navbar` dẫn thẳng tới quy trình nâng cấp 1 bước tại `/seller/upgrade`. |
