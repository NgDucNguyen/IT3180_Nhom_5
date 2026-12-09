# Đặc tả & Báo cáo Kiểm thử Giao diện (UI Test Cases) — Khám phá, Giỏ hàng & Cửa hàng (TV4)

- **Dự án:** ElectroSwap C2C (IT3180 — Nhóm 5)
- **Phân hệ kiểm thử:** Shared Layout (`Navbar`/`Footer`), Khám phá & Bộ lọc (`/` & `/listings`), Chi tiết & 3 Action Slots (`/listings/[id]`), Giỏ hàng (`/cart`), Cửa hàng (`/shops`, `/shops/[slug]`, `/seller/upgrade`, `/seller/shop`)
- **Người thực hiện:** Thành viên 4 (TV4 — UI/UX Lead & Discovery/Cart/Shop Owner)
- **Môi trường kiểm thử:** Next.js 16 (Local `http://localhost:3000`), SQLite `prisma/dev.db` (dữ liệu chuẩn `npx prisma db seed`), Google Chrome Desktop (`1440×960`) & Mobile Responsive (`390×844`).

---

## 1. Bảng Kết quả Thực thi 14 Ca Kiểm thử Giao diện (`UI-TV4-01` → `UI-TV4-14`)

| Mã TC UI | Màn hình (`M-xx`) | Mục tiêu & Thao tác kiểm thử | Dữ liệu đầu vào / Điều kiện | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|---|---|
| `UI-TV4-01` | `Navbar` & `Footer` | Kiểm tra hiển thị menu thích ứng theo vai trò `Guest` vs `USER` vs `SELLER` vs `ADMIN` | Truy cập `/` ở chế độ khách, sau đó đăng nhập `mua@nhom5.vn`, `an@nhom5.vn`, `admin@nhom5.vn` | `Guest` thấy nút Đăng nhập/Đăng ký; `USER` thấy nút **`🚀 Mở Shop`**; `SELLER` thấy tên Shop + Kênh Người bán; `ADMIN` thấy nút Quản trị `/admin` | Hiển thị đúng 100% theo vai trò, không nhấp nháy lỗi layout | **Pass** |
| `UI-TV4-02` | `M-01` (`/`) | Kiểm tra Trang chủ tải dữ liệu thật từ SQLite | Truy cập `/` với DB đã seed | Hiển thị Hero Search, 5 Danh mục kèm số lượng tin `ACTIVE`, khu vực thiết bị nhận Trao đổi (`allowExchange = true`) và lưới tin mới đăng | Hiển thị đầy đủ, chỉ gồm tin `ACTIVE`, ảnh và giá VNĐ rõ nét | **Pass** |
| `UI-TV4-03` | `M-05` (`/listings`) | Tìm kiếm theo từ khóa trên thanh tìm kiếm | Nhập `"iPhone"` vào ô từ khóa rồi bấm **Áp dụng bộ lọc** | URL chuyển thành `/listings?q=iPhone`, hiển thị chip bộ lọc `Từ khóa: iPhone` và danh sách máy khớp tiêu đề/mô tả/thương hiệu | Khớp đúng kết quả, không lộ tin `PENDING`/`HIDDEN` | **Pass** |
| `UI-TV4-04` | `M-05` (`/listings`) | Lọc kết hợp Danh mục + Chỉ nhận trao đổi (Swap) | Chọn `Danh mục = Điện thoại` và bật `[x] Chỉ nhận trao đổi` | URL đồng bộ `?category=dien-thoai&allowExchange=true`; mọi `ListingCard` hiển thị đều thuộc Điện thoại và có huy hiệu **`🔄 Nhận trao đổi`** màu Violet | Hiển thị đúng tập thẻ sản phẩm kèm huy hiệu Violet `#7c3aed` | **Pass** |
| `UI-TV4-05` | `M-05` (`/listings`) | Khả năng chịu lỗi khi nhập khoảng giá ngược (`minPrice > maxPrice`) | Nhập `Giá từ = 30000000`, `Giá đến = 10000000` rồi lọc | Hệ thống tự động hoán đổi thành khoảng `10.000.000 ₫ – 30.000.000 ₫`, sắp xếp hợp lệ và không báo lỗi 500 hay danh sách rỗng vô lý | Tự động đảo khoảng giá mượt mà, trả kết quả chính xác | **Pass** |
| `UI-TV4-06` | `M-05` (`/listings`) | Hiển thị trạng thái rỗng (`EmptyState`) khi không có kết quả khớp | Truy cập `/listings?q=khong-ton-tai-xyz999` | Hiển thị component `<EmptyState />` tiếng Việt kèm nút đặt lại bộ lọc về `/listings` | Hiển thị `EmptyState` rõ ràng, bấm nút quay về danh sách đầy đủ | **Pass** |
| `UI-TV4-07` | `M-06` (`/listings/[id]`) | Xem chi tiết thiết bị đang `ACTIVE` và bảng thông số `specsJson` | Truy cập `/listings/lst-iphone15pm` | Hiển thị `ListingImageGallery`, `<StatusBadge />`, giá VNĐ, thẻ Shop của người bán, bảng thông số kỹ thuật dịch nhãn tiếng Việt và 4 sản phẩm liên quan | Đầy đủ thông số, không lộ `passwordHash` trong HTML/JSON payload | **Pass** |
| `UI-TV4-08` | `M-06` (`/listings/[id]`) | Chặn xem công khai tin đang `PENDING` hoặc ID không tồn tại | Truy cập `/listings/lst-tab-s9` (tin `PENDING`) hoặc `/listings/id-ao` | Không hiển thị nội dung tin chưa duyệt; render `<EmptyState />` thông báo tin không tồn tại hoặc chưa mở bán | Chặn an toàn 100%, không rò rỉ dữ liệu tin chờ duyệt | **Pass** |
| `UI-TV4-09` | `M-07` (3 Action Slots) | Kiểm tra trạng thái bật/khóa của 3 nút Action Slots trên trang chi tiết | Xem tin có `allowExchange = true` vs tin có `allowExchange = false` | Khi `allowExchange = true`: mở được cả 3 Modal (Mua - TV5, Trao đổi - TV7, Báo cáo - TV8). Khi `allowExchange = false`: nút Slot 2 (*Đề nghị trao đổi*) bị `disabled` kèm chú thích rõ | 3 Modal đóng/mở bằng chuột & phím `Esc` mượt mà, khóa đúng quy tắc | **Pass** |
| `UI-TV4-10` | `M-08` (`/cart`) | Lưu thiết bị vào Giỏ hàng & đồng bộ tức thì huy hiệu trên `Navbar` (Observer) | Đăng nhập `mua@nhom5.vn` → bấm **Thêm vào giỏ hàng** tại `/listings/lst-iphone15pm` → mở `/cart` | Nút đổi sang `✓ Đã lưu trong giỏ`, sự kiện `elade:cart-changed` tăng số đếm giỏ trên `Navbar` ngay lập tức mà không cần F5; trang `/cart` tính đúng tổng tiền máy `ACTIVE` | Huy hiệu `Navbar` và trang `/cart` đồng bộ tức thì, xóa khỏi giỏ giảm ngay số đếm | **Pass** |
| `UI-TV4-11` | `M-09` (`/shops`) | Xem Danh bạ Cửa hàng công khai và tìm kiếm Shop theo tên/khu vực | Truy cập `/shops` và nhập từ khóa `"An Tech"` hoặc `"Hà Nội"` | Hiển thị thẻ các Shop đang hoạt động, ưu tiên `Shop Uy Tín` lên đầu kèm thống kê số tin đang bán & nhận trao đổi | Hiển thị đúng 3 Shop mẫu từ DB seed, tìm kiếm phản hồi chính xác | **Pass** |
| `UI-TV4-12` | `M-10` (`/shops/[slug]`) | Xem Gian hàng công khai (Storefront) theo chủ đề màu `SHOP_THEME_MAP` | Truy cập `/shops/an-tech-store` | Banner hiển thị đúng gradient chủ đề `indigo`, huy hiệu **`✓ Shop Uy Tín`**, thống kê giao dịch, bộ lọc danh mục nội bộ Shop và danh sách máy đang bán | Giao diện Storefront đồng bộ bảng màu, ẩn hoàn toàn tin `PENDING` | **Pass** |
| `UI-TV4-13` | `M-11` & `M-12` (`/seller/upgrade`, `/seller/shop`) | Luồng Người mua nâng cấp Mở Shop và tùy biến chủ đề màu | Đăng nhập `USER` chưa có Shop → mở `/seller/upgrade` → điền tên Shop, chọn màu `Emerald` → xác nhận | Nâng cấp thành `SELLER` (`201`), `Navbar` tự động đổi nhãn sang **`Chủ Shop`**, cho phép sửa lại khẩu hiệu/màu sắc tại `/seller/shop` | Đổi vai trò tức thì qua sự kiện `elade:auth-changed`, lưu giao diện thành công | **Pass** |
| `UI-TV4-14` | Responsive Mobile (`390px`) | Kiểm tra tính đáp ứng (Responsive) trên màn hình điện thoại | Thu hẹp viewport xuống `390×844` tại `/`, `/listings`, `/listings/lst-iphone15pm`, `/shops/an-tech-store` | `Navbar` gom gọn vào nút Hamburger Menu, lưới sản phẩm chuyển về 1 cột không tràn ngang (`overflow-x`), các nút bấm đủ kích thước chạm | Bố cục 1 cột gọn gàng, không vỡ chữ hay tràn khung ngang | **Pass** |

---

## 2. Danh mục Ảnh chụp Bằng chứng Giao diện (`docs/screenshots/discovery-shop/`)

- [01-home-desktop.png](file:///c:/Users/Admin/Desktop/npcnpm/docs/screenshots/discovery-shop/01-home-desktop.png) — Trang chủ Khám phá (`M-01`)
- [02-listings-filter.png](file:///c:/Users/Admin/Desktop/npcnpm/docs/screenshots/discovery-shop/02-listings-filter.png) — Trang Khám phá & Bộ lọc đa tiêu chí (`M-05`)
- [03-listing-detail-slots.png](file:///c:/Users/Admin/Desktop/npcnpm/docs/screenshots/discovery-shop/03-listing-detail-slots.png) — Trang Chi tiết thiết bị, `specsJson`, Giỏ hàng & 3 Action Slots (`M-06`, `M-07`)
- [04-shops-directory.png](file:///c:/Users/Admin/Desktop/npcnpm/docs/screenshots/discovery-shop/04-shops-directory.png) — Danh bạ Cửa hàng công khai (`M-09`)
- [05-shop-storefront.png](file:///c:/Users/Admin/Desktop/npcnpm/docs/screenshots/discovery-shop/05-shop-storefront.png) — Gian hàng công khai `An Tech Store` (`M-10`)
