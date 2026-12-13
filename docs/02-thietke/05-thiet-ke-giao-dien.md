# 05. Thiết kế Giao diện & Trải nghiệm Người dùng (UI/UX, Site Map, User Flow & Wireframe)

Tài liệu này đặc tả hệ thống thiết kế giao diện (**UI Design System**), kiến trúc thông tin (**Site Map**), luồng người dùng (**User Flow / Task Flow**), nguyên mẫu giao diện 3 mức (**Wireframe** theo nguyên lý khả dụng **ISO 9241-110** và **quy tắc 3 cú nhấp chuột**) và danh mục nghiệm thu UI/UX của nền tảng **Elade**, đồng bộ hoàn toàn với toàn bộ 16 trang App Router hiện hành trong `src/app/**/page.tsx`.

---

## 1. Hệ thống thiết kế giao diện & Nguyên tắc UX cốt lõi

### 1.1. Bố cục thích ứng theo vai trò & thiết bị (Responsive & Role-Adaptive Layout)
- **Header 2 trạng thái chuyển tiếp mượt mà (`Navbar.tsx`):**
  - *Trạng thái Hero Overlay (tại đỉnh trang chủ `/`):* Thanh điều hướng trong suốt đặt chồng trên dải Hero Warm Brown; bên trái hiển thị liên kết `Dành cho người bán`, ở giữa là 5 danh mục thiết bị chính, bên phải là cụm nút nền tối bán trong suốt (`Tin đã lưu | Thông báo | Liên hệ | Quản lý tin | Đăng tin | Avatar | Chuyển Sáng/Tối`). Ngay chân Hero có thanh tìm kiếm nổi `HomeHeroSearchBar` (`[Khu vực | Từ khóa | Tìm]`).
  - *Trạng thái Sticky Solid (khi cuộn qua Hero hoặc ở mọi trang trong):* Header chuyển sang nền đặc có độ tương phản cao, thanh tìm kiếm hợp nhất `[Khu vực | Từ khóa | Tìm]` xuất hiện mượt mà vào giữa Header bằng chuyển động thư thái (easing cubic-bezier).
- **Khung hiển thị theo vai trò (Mô hình 2 nhóm vai trò):**
  - **Khách vãng lai:** Xem trọn luồng khám phá, lọc, so sánh, chi tiết thiết bị và hồ sơ công khai; hiển thị nút **Đăng nhập / Đăng ký**.
  - **Thành viên (`USER`, tương thích `SELLER`):** Toàn quyền Đăng tin, Quản lý tin, Tin đã lưu (`/saved`), Pop-up Chat nổi góc dưới bên trái (`FloatingChatWidget`), Yêu cầu mua (`/buyer/requests`), Trao đổi (`/exchanges`), Giao dịch 2 chiều (`/transactions`) và Đánh giá đối tác.
  - **Quản trị viên (`ADMIN`):** Tập trung điều hướng vào bảng điều khiển `/admin` (Kiểm duyệt tin đăng, Báo cáo vi phạm, Giao dịch đang xử lý, Người dùng, Nhật ký kiểm duyệt); ẩn các nút mua bán/đăng tin/lưu tin và không hiện widget chat mua bán.
- **Đáp ứng đa màn hình (Responsive):** Hỗ trợ đầy đủ Desktop (`>= 1024px`, lưới 5 cột tin đăng, bố cục 2 cột trang chi tiết & chat), Tablet (`768px..1023px`, lưới 3 cột) và Mobile (`< 768px`, lưới 2 cột, ngăn kéo điều hướng trượt gọn và chân trang tối giản hòa nền body `© 2026 ELADE`).

### 1.2. Kiểu chữ, Chủ đề Sáng/Tối, Bộ biểu tượng SVG & Khả năng tiếp cận (ISO 9241-110)
- **Hệ màu 2 chế độ (Light & Dark Mode):**
  - *Light Mode (Warm Brown):* Nền body `#faf7f4`, bề mặt thẻ `#ffffff`, viền ấm `#e7dfd8`, màu thương hiệu chính `#7c4a2d`, màu nhấn đậm `#3e2723`, chữ chính `#222222`, chữ phụ `#6b5e55`.
  - *Dark Mode (Warm Espresso):* Bảng màu nâu espresso độ tương phản chuẩn WCAG AA, nút chuyển `ThemeToggle` đặt ngay bên phải avatar trên Header và ghi nhớ trong `localStorage`.
- **Bộ nhận diện & Hệ thống SVG Icon tự vẽ:**
  - Logo cánh chim vàng không nền (`EladeLogo.tsx`) và chữ thương hiệu `ELADE` dạng SVG (`public/images/elade-*.svg`).
  - 100% biểu tượng giao diện dùng bộ SVG tự vẽ tại `src/components/ui/Icons.tsx` (lưới `24x24`, nét `1.8px`, hỗ trợ `currentColor` và trạng thái `filled`), tuyệt đối không dùng emoji thô thay cho icon.
  - Mọi trạng thái rỗng (không tìm thấy tin, chưa có tin đăng, chưa có đánh giá, chưa có hội thoại, trang 404) dùng đồng nhất minh họa SVG `EmptyUfoIllustration.tsx` kèm thông điệp tiếng Việt rõ ràng ở bên dưới.
- **Avatar & Ảnh bìa mặc định thông minh (`avatar-gradient.ts` + `UserAvatar.tsx`):**
  - Tài khoản chưa tải ảnh đại diện / ảnh bìa tự động nhận màu gradient xác định theo ID/họ tên cho ảnh bìa và đồng tông với vòng tròn chữ cái đầu của Avatar; kèm cơ chế `onError` tự rơi về chữ cái đầu nếu URL ảnh bị lỗi.
- **Tuân thủ 7 nguyên lý ISO 9241-110 & Quy tắc 3 cú nhấp chuột:**
  - *Phù hợp tác vụ & 3-click rule:* Từ trang chủ `/` chỉ cần tối đa 3 thao tác để tìm thiết bị -> xem chi tiết -> chat / gửi yêu cầu mua / trao đổi.
  - *Tự mô tả & Nhất quán:* Nhãn 100% tiếng Việt tự nhiên (không dùng dấu ngoặc chú thích tiếng Anh ở Admin, không dùng dấu `—` trong chuỗi UI).
  - *Chịu lỗi & Kiểm soát được:* Không bao giờ xóa dữ liệu form khi lỗi mạng/`409`; mọi hành động nhạy cảm (chấp nhận/từ chối/hủy giao dịch) đều qua hộp xác nhận `ConfirmDialog`; hỗ trợ phím `Esc` đóng Modal/Lightbox và mũi tên chuyển ảnh.

### 1.3. Bảng mã màu & tín hiệu ngữ nghĩa (Semantic Tokens)

| Ngữ cảnh áp dụng | Trạng thái / Nhãn | Màu hiển thị & Tín hiệu thị giác | Ý nghĩa & Hành vi tương tác |
| :--- | :--- | :--- | :--- |
| **Tin đăng (`Listing`)** | `ACTIVE` (Đang bán) | Xanh lá (`emerald`) + chấm trạng thái | Hiển thị công khai; cho phép lưu tin, chat, mua, trao đổi |
| | `PENDING` (Chờ duyệt) | Vàng hổ phách (`amber`) | Chờ Admin kiểm duyệt (kèm điểm rủi ro ở `/admin`) |
| | `IN_TRANSACTION` (Đang giao dịch) | Xanh dương (`sky`) | Khóa nguyên tử trong 1 giao dịch đang xử lý |
| | `HIDDEN` (Đang ẩn) | Xám ấm (`stone`/`slate`) | Người bán tạm ẩn khỏi sàn, có thể bỏ ẩn |
| | `SOLD` / `EXCHANGED` | Tím / Xám trung tính | Trạng thái kết thúc, chỉ xem lịch sử |
| | `REJECTED` (Từ chối) | Đỏ hồng (`rose`) | Bị Admin từ chối/gỡ vi phạm, người bán sửa để duyệt lại |
| **Trao đổi (`Exchange`)** | Huy hiệu `Trao đổi` | Nền tím (`violet`) + `ExchangeSwapIcon` | Chỉ báo tin cho phép đổi thiết bị trên thẻ và trang chi tiết |
| **Giao dịch (`Transaction`)** | `IN_PROGRESS` (0/2 xác nhận) | Khung đếm ngược vàng hổ phách (`7 ngày`) | Nhắc hạn tự động hủy và mở lại tin đăng |
| | `IN_PROGRESS` (1/2 xác nhận) | Khung đếm ngược xanh dương (`72 giờ`) + nút `Nhắc đối tác` | Nhắc hạn tự động hoàn tất; khóa nút nhắc trong `12 giờ` |
| | `COMPLETED` (Hoàn tất) | Xanh lá + nút vàng `Đánh giá đối tác` | Mở `ReviewModal` chấm 1-5 sao |
| **Đánh giá (`Review`)** | Điểm uy tín sao | Vàng hổ phách (`amber-500`) + `StarIcon filled` | Hiển thị trên thẻ tin, trang chi tiết và hồ sơ `/users/[id]` |
| **Thông báo & Chat** | Badge chưa đọc | Chấm đỏ (`rose-600`, tối đa `99+`) | Hiển thị ở `NotificationBell` và nút `Liên hệ` |

### 1.4. Quy chuẩn 4 loại phản hồi & Các điểm tối ưu UX trọng tâm
1. **4 cấp độ phản hồi (Feedback Hierarchy):**
   - **Info (Nâu ấm / Xanh dương - Inline Banner):** Gợi ý bối cảnh đúng chỗ (đếm ngược giao dịch 72h, thông báo kiểm duyệt tự động 2 lớp, hướng dẫn so sánh khi mới chọn 1 máy).
   - **Success (Xanh lá - Status Alert / Inline Badge):** Phản hồi ngay sau khi lưu tin, gửi lời nhắc đối tác, gửi đánh giá, duyệt/xử lý báo cáo thành công.
   - **Warning (Vàng hổ phách - `ConfirmDialog` / Banner):** Xác nhận 2 bước trước khi khóa máy/hủy giao dịch, cảnh báo tin trong `/saved` hoặc `/compare` không còn mở bán.
   - **Error (Đỏ hồng - Alert Box & Inline Field Error):** Hiển thị nguyên văn `error.message` tiếng Việt thân thiện, **giữ nguyên toàn bộ nội dung người dùng vừa nhập**.
2. **5 tối ưu UX nổi bật của Elade v2:**
   - **Gộp thanh tìm kiếm vào khối bộ lọc `/listings`:** Tập trung 1 điểm lọc duy nhất (từ khóa + khu vực + hãng + tình trạng + nhận trao đổi + bộ lọc nâng cao + danh mục) tránh phân mảnh thị giác.
   - **Pop-up Chat nổi góc trái đính kèm sản phẩm (`FloatingChatWidget`):** Hỏi mua ngay khi đang xem thiết bị mà không mất ngữ cảnh trang; 1 cú bấm mở rộng sang `/chat`.
   - **Hồ sơ công khai 3 khối xếp chồng (`/users/[id]`):** Tách rõ (1) Ảnh bìa + Avatar + thông tin khu vực, (2) Tất cả tin đăng (`Tin đang hoạt động` / `Đã bán`), (3) Đánh giá (`Tất cả` / `Từ người mua` / `Từ người bán`).
   - **Khả năng tự nhập linh hoạt khi đăng tin:** Hỗ trợ chọn nhanh hoặc tự nhập Danh mục mới, Thương hiệu mới và Tình trạng chi tiết.
   - **Chân trang tinh gọn hòa nền body (`Footer.tsx`):** Không dùng khung nền nặng, giữ không gian thở thoáng cho toàn ứng dụng.

---

## 2. Kiến trúc thông tin & Bản đồ điều hướng (Site Map & Components)

### 2.1. Danh sách toàn bộ trang ứng dụng (`src/app/**/page.tsx`)

| STT | Route | Tệp nguồn | Vai trò truy cập | Use Case phục vụ | Nguồn dữ liệu / API chính |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `/` | `src/app/page.tsx` | Công khai | `UC-10` | SSR `getHomeFeaturedData()` |
| 2 | `/login` | `src/app/(auth)/login/page.tsx` | Công khai | `UC-02` | `POST /api/auth/login` |
| 3 | `/register` | `src/app/(auth)/register/page.tsx` | Công khai | `UC-01` | `POST /api/auth/register` |
| 4 | `/listings` | `src/app/listings/page.tsx` | Công khai | `UC-10` | SSR `searchActiveListings()`, `getDiscoveryCatalog()` |
| 5 | `/listings/[id]` | `src/app/listings/[id]/page.tsx` | Công khai / Chủ tin / Admin | `UC-10`, `UC-12`, `UC-13`, `UC-15`, `UC-21`, `UC-23` | SSR `getListingDetailById()`, API Cart/Chat/Purchase/Exchange/Report |
| 6 | `/listings/create` | `src/app/listings/create/page.tsx` | Thành viên | `UC-07` | `POST /api/listings/upload`, `POST /api/listings` |
| 7 | `/compare` | `src/app/compare/page.tsx` | Công khai | `UC-11` | SSR `getListingsForComparison()`, `localStorage` |
| 8 | `/saved` *(alias `/cart`)* | `src/app/saved/page.tsx` | Thành viên | `UC-12` | `GET/POST/DELETE /api/cart`, `DELETE /api/cart/[listingId]` |
| 9 | `/chat` | `src/app/chat/page.tsx` | Thành viên | `UC-13` | `GET/POST /api/conversations`, `/messages`, `/read` |
| 10 | `/users/[id]` | `src/app/users/[id]/page.tsx` | Công khai | `UC-14` | SSR `getUserReviewSummary()`, `GET /api/reviews` |
| 11 | `/profile` | `src/app/profile/page.tsx` | Thành viên, Admin | `UC-03`, `UC-04` | `GET/PATCH /api/auth/me`, `POST /api/auth/me/media`, `PATCH /api/auth/password` |
| 12 | `/seller/listings` | `src/app/seller/listings/page.tsx` | Thành viên | `UC-08`, `UC-09` | `GET /api/listings?mine=true`, `PATCH /api/listings/[id]`, `/hide` |
| 13 | `/buyer/requests` | `src/app/buyer/requests/page.tsx` | Thành viên | `UC-16` | `GET /api/purchase-requests`, `PATCH .../cancel` |
| 14 | `/transactions` | `src/app/transactions/page.tsx` | Thành viên | `UC-14`, `UC-18`, `UC-19`, `UC-20` | `GET /api/transactions`, `PATCH .../confirm`, `.../cancel`, `POST .../remind`, `POST /api/reviews` |
| 15 | `/exchanges` | `src/app/exchanges/page.tsx` | Thành viên | `UC-21`, `UC-22` | `GET/POST /api/exchange-offers`, `POST .../accept`, `.../reject`, `.../cancel` |
| 16 | `/admin` | `src/app/admin/page.tsx` | Quản trị viên | `UC-05`, `UC-06`, `UC-24`, `UC-25`, `UC-26` | `GET /api/admin/stats`, `/listings`, `/users`, `/audit-logs`, `PATCH .../approve`, `.../reject`, `.../status`, `.../cancel`, `/api/reports` |

*(Ghi chú tương thích ngược: các đường dẫn cũ của giai đoạn trước như `/cart`, `/shops/**`, `/seller/shop`, `/seller/upgrade` được chuyển hướng hoặc thay thế thống nhất về `/saved` và `/users/[id]` theo mô hình 2 vai trò mới.)*

### 2.2. Các Component dùng chung (`src/components/**` & `src/features/**`)

| Component | Đường dẫn | Vai trò & Tối ưu UX tích hợp | Phạm vi sử dụng |
| :--- | :--- | :--- | :--- |
| `Navbar` | `src/components/layout/Navbar.tsx` | Header 2 trạng thái (Overlay trên Hero / Solid sticky), thanh tìm kiếm chuyển động mượt, badge Tin đã lưu & Chat, `NotificationBell`, `ThemeToggle`, menu tài khoản | Toàn ứng dụng |
| `NotificationBell` | `src/components/layout/NotificationBell.tsx` | Hiển thị số thông báo chưa đọc (tối đa `99+`), mở dropdown danh sách thông báo, kiểm tra link nội bộ an toàn `resolveSafeNotificationLink`, đánh dấu đã đọc | Toàn ứng dụng (đã đăng nhập) |
| `ThemeToggle` | `src/components/layout/ThemeToggle.tsx` | Chuyển đổi Light Mode (Warm Brown) / Dark Mode (Warm Espresso), lưu trạng thái `localStorage` | `Navbar` |
| `EladeLogo` & `Icons` | `src/components/layout/EladeLogo.tsx`, `src/components/ui/Icons.tsx` | Logo SVG cánh chim vàng + chữ ELADE và hơn 35 biểu tượng SVG nét 1.8px đồng bộ | Toàn ứng dụng |
| `UserAvatar` | `src/components/ui/UserAvatar.tsx` | Hiển thị ảnh đại diện hoặc tự rơi về vòng tròn chữ cái đầu đồng tông gradient ảnh bìa (`onError` fallback) | `Navbar`, `ListingCard`, `Chat`, `Users`, `Review` |
| `EmptyUfoIllustration` & `EmptyState` | `src/components/ui/EmptyUfoIllustration.tsx`, `EmptyState.tsx` | Minh họa UFO SVG độc quyền của Elade kết hợp thông điệp và nút hành động CTA cho mọi màn hình rỗng & trang 404 | Toàn ứng dụng |
| `ListingCard` | `src/components/ui/ListingCard.tsx` | Thẻ sản phẩm hỗ trợ cả chế độ Lưới & Danh sách, nút lưu tim, nút `+ So sánh`, huy hiệu `Trao đổi`, điểm sao người bán | `/`, `/listings`, `/users/[id]` |
| `CompareBar` | `src/features/discovery/components/CompareBar.tsx` | Thanh nổi cạnh dưới hiển thị 1-3 thiết bị đang chọn so sánh, xóa lẻ hoặc mở ngay `/compare` | `/`, `/listings`, `/listings/[id]` |
| `FloatingChatWidget` | `src/features/chat/components/FloatingChatWidget.tsx` | Pop-up trò chuyện góc dưới bên trái kèm thẻ "Tư vấn sản phẩm", thu gọn/đóng hoặc mở rộng toàn màn hình `/chat` | Toàn ứng dụng (Thành viên) |
| `ConfirmDialog` | `src/components/ui/ConfirmDialog.tsx` | Hộp thoại xác nhận 2 bước có hỗ trợ phím `Esc` và trạng thái loading chống bấm đúp | Giao dịch, Trao đổi, Quản lý tin |

---

## 3. Sơ đồ Site Map & Luồng Người dùng (User Flow)

### 3.1. Sơ đồ Site Map toàn hệ thống

#### Hình 5.1 - Sơ đồ Site Map ứng dụng Elade (16 tuyến trang App Router) [TV4]

```mermaid
flowchart TD
    ROOT["Trang chủ Elade (/)"]

    ROOT --> AUTH["Xác thực"]
    AUTH --> LOGIN["Đăng nhập (/login)"]
    AUTH --> REG["Đăng ký (/register)"]

    ROOT --> DISC["Khám phá và So sánh"]
    DISC --> LIST["Khám phá và Lọc (/listings)"]
    LIST --> DETAIL["Chi tiết thiết bị (/listings/[id])"]
    DISC --> COMP["So sánh cấu hình (/compare)"]
    DETAIL --> PUB_USER["Hồ sơ công khai và Đánh giá (/users/[id])"]

    ROOT --> MEM["Không gian Thành viên"]
    MEM --> CREATE["Đăng tin mới (/listings/create)"]
    MEM --> MY_LIST["Quản lý tin đăng (/seller/listings)"]
    MEM --> SAVED["Tin đã lưu (/saved)"]
    MEM --> CHAT["Hộp thư trò chuyện 1-1 (/chat)"]
    MEM --> BUY_REQ["Yêu cầu mua đã gửi (/buyer/requests)"]
    MEM --> EXCH["Quản lý trao đổi (/exchanges)"]
    MEM --> TXN["Giao dịch 2 chiều (/transactions)"]
    MEM --> PROF["Cài đặt hồ sơ (/profile)"]

    ROOT --> ADM["Quản trị hệ thống (/admin)"]
```

*Diễn giải:* Sơ đồ cây trang ánh xạ khớp 100% với 16 tệp `src/app/**/page.tsx`, phân chia rành mạch giữa khu vực công khai, khu vực Thành viên và khu vực Quản trị viên.

### 3.2. Sơ đồ User Flow luồng mua bán, trò chuyện, trao đổi và đánh giá

#### Hình 5.2 - Sơ đồ User Flow trọng tâm từ Khám phá đến Giao dịch và Đánh giá [TV4]

```mermaid
flowchart LR
    HOME["Trang chủ (/)"] --> EXPLORE["Khám phá và Lọc (/listings)"]
    EXPLORE --> DETAIL["Chi tiết thiết bị (/listings/[id])"]
    EXPLORE --> COMP["So sánh 2-3 máy (/compare)"]
    COMP --> DETAIL

    DETAIL --> CHK{"Kiểm tra phiên đăng nhập"}
    CHK -- "[Chưa đăng nhập]" --> LOGIN["Đăng nhập (/login)"]
    LOGIN --> DETAIL

    CHK -- "[Đã đăng nhập: Thành viên]" --> ACT_SAVE["Lưu tin (/saved)"]
    CHK -- "[Đã đăng nhập: Thành viên]" --> ACT_CHAT["Pop-up Chat góc trái"]
    ACT_CHAT --> FULL_CHAT["Mở rộng Hộp thư (/chat)"]
    CHK -- "[Đã đăng nhập: Thành viên]" --> ACT_BUY["Gửi yêu cầu mua (/buyer/requests)"]
    CHK -- "[Đã đăng nhập: Thành viên]" --> ACT_EX["Gửi đề nghị trao đổi (/exchanges)"]

    ACT_BUY --> TXN["Giao dịch 2 chiều (/transactions)"]
    ACT_EX --> TXN
    TXN --> DONE{"Hoàn tất giao dịch?"}
    DONE -- "[Đã COMPLETED]" --> REV["Gửi đánh giá 1-5 sao (ReviewModal)"]
    REV --> USER_PAGE["Hồ sơ công khai (/users/[id])"]
    DONE -- "[Hủy / Tự hủy 7 ngày]" --> EXPLORE
```

*Diễn giải:* Sơ đồ luồng người dùng bảo đảm quy tắc tối đa 3 cú nhấp chuột từ Trang chủ tới điểm chuyển đổi (Lưu tin, Chat, Yêu cầu mua, Trao đổi) và khép vòng uy tín tại Hồ sơ công khai.

---

## 4. Nguyên mẫu giao diện (Wireframe 3 mức) & Đặc tả màn hình trọng tâm

### 4.1. Tiến trình Wireframe 3 mức (Phác thảo -> Đơn sắc -> Thiết kế hoàn chỉnh)

1. **Mức 1 - Phác thảo cấu trúc (Sketch / ASCII Wireframe cho 3 màn hình lõi):**

```text
[1. TRANG KHÁM PHÁ (/listings)]
+-------------------------------------------------------------------------+
| ELADE | [Toàn quốc v | Tìm sản phẩm...          | Q] | Tim | Chuông |...|
+-------------------------------------------------------------------------+
| Trang chủ / Mua bán thiết bị điện tử                                    |
| Khám phá                                                                |
| +---------------------------------------------------------------------+ |
| | [Bộ lọc] [Toàn quốc v] [Tất cả hãng v] [Tình trạng v] [Nhận đổi]   | |
| | [Tìm trong Khám phá...                                    ] [Tìm]   | |
| | (Tất cả) (Điện thoại) (Laptop) (Máy tính bảng) (Tai nghe) (Phụ kiện)| |
| +---------------------------------------------------------------------+ |
| Tìm thấy 102 tin đăng                 [Tin mới nhất v] [Lưới | Danh sách]|
| +----------+ +----------+ +----------+ +----------+ +----------+        |
| | [Ảnh] [♡]| | [Ảnh] [♡]| | [Ảnh] [♡]| | [Ảnh] [♡]| | [Ảnh] [♡]|        |
| | Tiêu đề  | | Tiêu đề  | | Tiêu đề  | | Tiêu đề  | | Tiêu đề  |        |
| | 25.900k  | | 18.900k  | | 12.900k  | | 32.000k  | |  6.200k  |        |
| | HN ★5.0  | | HN ★5.0  | | ĐN       | | ĐN       | | ĐN       |        |
| | [+So sánh] | [+So sánh] | [+So sánh] | [+So sánh] | [+So sánh]        |
| +----------+ +----------+ +----------+ +----------+ +----------+        |
+-------------------------------------------------------------------------+
| [Pop-up Chat góc trái]                         [CompareBar (2/3 máy)]   |
+-------------------------------------------------------------------------+

[2. HỒ SƠ CÔNG KHAI (/users/[id]) - 3 KHỐI XẾP CHỒNG]
+-------------------------------------------------------------------------+
| [====================== ẢNH BÌA / GRADIENT TỰ ĐỘNG ===================] |
|   ( AVATAR )  Nguyễn Văn An                  [Chỉnh sửa / Chia sẻ]      |
|               ★ 4.9 (12 đánh giá) · Hà Nội · Đã tham gia ...            |
+-------------------------------------------------------------------------+
| Tất cả tin đăng (14)                                                    |
| (Tin đang hoạt động 11) (Đã bán 3)                                      |
| [Lưới thẻ thiết bị 5 cột hoặc Minh họa UFO rỗng]                        |
+-------------------------------------------------------------------------+
| Đánh giá · ★ 4.9 / 5 (12 đánh giá)                                      |
| Lọc theo: (Tất cả 12) (Từ người mua 9) (Từ người bán 3)                 |
| [✓ Đúng mô tả 9] [✓ Đúng hẹn 7] [✓ Giao tiếp thân thiện 6]              |
| - Phạm Minh Mua (Người mua) · ★★★★★ · "Máy đẹp như mô tả..."            |
+-------------------------------------------------------------------------+

[3. POP-UP CHAT GÓC TRÁI (FloatingChatWidget)]
+------------------------------------+
| (A) Nguyễn Văn An       [↗] [_] [X]|
+------------------------------------+
| [Ảnh] Tư vấn: iPhone 15 Pro Max    |
|       25.900.000 đ             [x] |
+------------------------------------+
|       [Bong bóng kèm thẻ sản phẩm] |
| [Phản hồi người bán]               |
+------------------------------------+
| [Nhập tin nhắn...          ] [Gửi] |
+------------------------------------+
```

2. **Mức 2 - Đơn sắc (Low-fidelity):** Chuẩn hóa phân cấp thị giác theo lưới 12 cột, khoảng cách chuẩn (`gap-3` / `gap-5`, bo góc `rounded-2xl`), đặt vùng hành động chính (CTA) cùng 1 trục phải trên trang chi tiết và bảng lọc ngang 1 hộp gọn trên `/listings`.
3. **Mức 3 - Thiết kế hoàn chỉnh (High-fidelity Warm Brown + Dark Espresso):** Áp dụng trọn bộ mã màu ngữ nghĩa tại Mục 1.3, hoạt ảnh chuyển tiếp thư thái (`animate-elade-fade-up`), bộ icon SVG tự vẽ và hỗ trợ mượt cả chế độ Sáng và Tối.

### 4.2. Đặc tả chi tiết từng màn hình trọng tâm

| Màn hình | Bố cục & Thành phần hiển thị | Tương tác thông minh & Kiểm tra tại Client | Xử lý Trạng thái rỗng / Xung đột |
| :--- | :--- | :--- | :--- |
| **1. Trang chủ (`/`)** | Header overlay trong suốt trên dải Hero Warm Brown, thanh tìm kiếm nổi `HomeHeroSearchBar` vắt ngang chân Hero, tab nguồn tin nổi bật (`Dành cho bạn` / `Nhận trao đổi`), lưới thẻ 5 cột, Footer tối giản hòa nền. | Cuộn qua Hero tự động đưa thanh tìm kiếm lên giữa Header; chuyển tab mượt không tải lại trang. | Khi chưa có tin ở tab đang chọn -> hiển thị `EmptyUfoIllustration` và nút CTA khám phá. |
| **2. Khám phá (`/listings`)** | Breadcrumb, tiêu đề **Khám phá**, khối bộ lọc hợp nhất (tìm kiếm không dấu + khu vực + hãng + tình trạng + nhận trao đổi + Modal lọc giá nâng cao + chip danh mục), chuyển đổi Lưới/Danh sách, phân trang. | Giữ nguyên tham số trên URL khi đổi trang/chế độ xem; tự chuẩn hóa `minPrice > maxPrice`; gắn sẵn `CompareBar` khi chọn máy. | Không có kết quả -> hiện `EmptyUfoIllustration` + nút `[Xóa bộ lọc]`. |
| **3. Chi tiết tin (`/listings/[id]`)** | Bố cục 2 cột: trái gồm thư viện ảnh có Lightbox + bảng Thông tin chi tiết + Mô tả; phải gồm giá, thẻ người bán kèm điểm sao, nút Hiện số, Chat (mở Pop-up góc trái), Gửi yêu cầu mua, Đề nghị trao đổi, Lưu tin, Chia sẻ, Báo cáo. | Chuyển ảnh vòng tròn trong Lightbox, hỗ trợ `Esc`; ẩn các nút tự mua/tự chat nếu là chủ tin hoặc `ADMIN`. | Tin không tồn tại hoặc chưa duyệt với người ngoài -> hiển thị trang 404 với `EmptyUfoIllustration`. |
| **4. So sánh (`/compare`)** | Thanh trạng thái `X/3 thiết bị`, checkbox **Chỉ hiện thông số khác biệt**, bảng đối chiếu 2-3 cột (ảnh, giá + huy hiệu Giá tốt nhất, tình trạng, trao đổi, người bán, các dòng thông số nổi bật khác biệt). | Tự khôi phục danh sách từ `localStorage` khi mở `/compare`; tự dọn các ID hết hạn khỏi `localStorage`. | Bỏ qua tin không còn mở bán kèm banner cảnh báo vàng; 0 máy -> hiển thị trạng thái rỗng + gợi ý chọn máy. |
| **5. Tin đã lưu (`/saved`)** | Danh sách thẻ tin đã lưu có chỉ báo còn bán/hết bán, nút gỡ lẻ, nút **Dọn tin hết bán**, lối tắt Chat / Xem chi tiết. | Đồng bộ ngay số lượng badge trái tim trên Header sau mỗi thao tác lưu/gỡ. | Danh sách trống -> `EmptyUfoIllustration` + nút `[Khám phá thiết bị]`. |
| **6. Chat 1-1 (`FloatingChatWidget` & `/chat`)** | Pop-up nổi góc trái (gồm thẻ đính kèm sản phẩm đang tư vấn, nút mở rộng/thu gọn/đóng) và giao diện 2 cột toàn màn hình tại `/chat` (danh sách hội thoại theo cặp người dùng bên trái, lịch sử 150 tin mới nhất bên phải). | Polling định kỳ near-realtime; gửi tin tự cuộn xuống cuối và tự đánh dấu đã đọc tin đối tác + thông báo chat; nhấn `Enter` để gửi. | Chưa có hội thoại -> `EmptyUfoIllustration`; lỗi gửi giữ nguyên văn bản đã nhập; chặn chat nếu đối tác `LOCKED` hoặc tin chưa `ACTIVE`. |
| **7. Hồ sơ công khai (`/users/[id]`)** | 3 khối xếp chồng: (1) Ảnh bìa + Avatar + nút đổi/gỡ ảnh nếu là chủ hồ sơ; (2) Tất cả tin đăng (`Tin đang hoạt động` / `Đã bán`); (3) Đánh giá sao kèm thẻ tổng hợp và bộ lọc vai trò. | Tự sinh gradient đồng bộ khi chưa có ảnh; phân biệt rõ nhãn vai trò giao dịch Mua và Trao đổi (`EXCHANGE`). | Chưa có tin/đánh giá -> `EmptyUfoIllustration`; không tồn tại user -> trang 404. |
| **8. Giao dịch & Quản trị (`/transactions`, `/admin`)** | `/transactions`: 2 tab (Giao dịch mua/đổi & Yêu cầu mua nhận được), bộ đếm ngược tự hủy 7 ngày / tự hoàn tất 72h, nút `Nhắc đối tác` (cooldown 12h), `ReviewModal`. `/admin`: 5 tab tiếng Việt thuần gồm cả **Giao dịch đang xử lý**. | Khóa nút chống gửi đúp; hộp `ConfirmDialog` xác nhận; cập nhật ngay trạng thái UI và thống kê sau thao tác. | Báo lỗi rõ bằng tiếng Việt khi gặp `409 CONFLICT` (trạng thái vừa đổi đồng thời hoặc chưa hết cooldown 12h). |

---

## 5. Danh mục nghiệm thu Giao diện & Trải nghiệm (UI/UX Acceptance Checklist)

1. **Nhất quán Light Mode & Dark Mode:** Mọi màn hình trong 16 route đều hiển thị rõ nét, tương phản chữ đạt chuẩn ở cả hai chế độ Warm Brown (Sáng) và Warm Espresso (Tối), không bị vỡ màu nền/viền.
2. **Đạt chuẩn nhận diện & Biểu tượng SVG:** 100% icon sử dụng `@/components/ui/Icons.tsx`, mọi trạng thái rỗng dùng `EmptyUfoIllustration.tsx`, tuyệt đối không sót emoji thô, dấu `—` trong chuỗi UI hoặc dấu ngoặc tiếng Anh thừa tại `/admin`.
3. **Tìm kiếm, So sánh & Tin đã lưu trơn tru:** Tìm kiếm tiếng Việt không dấu trả đúng kết quả; `/compare` giới hạn tối đa 3 thiết bị và tự dọn ID hết hạn khỏi `localStorage`; `/saved` đồng bộ badge trái tim tức thì và chặn tài khoản `ADMIN`.
4. **Chat 1-1 gộp cặp người dùng & Pop-up góc trái:** Nhấn **Chat với người bán** mở đúng pop-up góc trái có thẻ sản phẩm đính kèm, giữ duy nhất 1 hội thoại cho 2 người, hiển thị đúng 150 tin mới nhất và tự đồng bộ trạng thái đã đọc cho chuông thông báo.
5. **Hồ sơ công khai & Đánh giá uy tín chính xác:** Tài khoản chưa có ảnh hiển thị ảnh bìa gradient đồng tông với Avatar chữ cái đầu; điểm sao trung bình và tổng số đánh giá khớp tuyệt đối với CSDL (`aggregate`) và phân biệt rõ giao dịch Mua vs Trao đổi.
6. **Chịu lỗi & Phản hồi an toàn (ISO 9241-110):** Mọi lỗi nhập liệu, lỗi mạng hoặc xung đột `409` đều giữ nguyên dữ liệu người dùng vừa nhập, mở khóa nút bấm và thông báo bằng tiếng Việt dễ hiểu.
