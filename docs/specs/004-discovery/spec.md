# Feature Specification: F04 — Khám phá, Tìm kiếm, Lọc & UI Kit

- **Feature ID**: `F04`
- **Feature Folder**: `specs/004-discovery/`
- **Owner**: TV4 (UI/UX Lead — Discovery & Shared UI Owner)
- **Status**: Implemented (Sprint 1–3)
- **Created**: 2026-11-30
- **Updated**: 2026-12-12 (Sprint 3 — Compare, NotificationBell, Lightbox)
- **Legacy SRS**: `docs/srs/module-tv4-discovery.md`

---

## 1. Mục tiêu & Phạm vi

Cung cấp bộ UI Kit dùng chung (`src/components/ui/**`), Shared Layout (`Navbar` kèm `NotificationBell`, `Footer`), Trang chủ (`/`), Trang tìm kiếm & lọc đa tiêu chí (`/listings`), Trang chi tiết thiết bị (`/listings/[id]`) kèm Lightbox thư viện ảnh và 3 Action Slots cho TV5/TV7/TV8, và Trang so sánh cấu hình thiết bị (`/compare`).

### Actors liên quan

| Actor | Quyền & Tương tác |
|---|---|
| Guest / Registered User / Admin | Xem trang chủ, tìm kiếm/lọc tin `ACTIVE`, xem chi tiết thiết bị và bảng thông số `specsJson` |

---

## 2. Cấu trúc Chức năng: UC → US → AC → TC

### UC-F04-01: Khám phá Trang chủ

- **Actor**: Guest, Registered User, Admin
- **Luồng chính**: Truy cập `/` → `getHomeDiscoveryData()` lấy danh mục kèm số tin `ACTIVE`, 8 tin mới nhất, 4 tin nổi bật nhận trao đổi và thống kê sàn → hiển thị giao diện.
- **Luồng ngoại lệ**: Không có tin `ACTIVE` → hiển thị `EmptyState`.

#### US-F04-01-01: Xem tổng quan sàn, danh mục và tin nổi bật trên Trang chủ (Priority: P1)

> Là **Người dùng**, tôi muốn xem nhanh các danh mục, tin mới đăng và tin nhận trao đổi ngay tại trang chủ.

**Acceptance Criteria (AC):**

- **AC-F04-01-01-01**: **Given** CSDL có tin ở nhiều trạng thái khác nhau, **When** gọi `getHomeDiscoveryData()` / truy cập `/`, **Then** chỉ trả về và hiển thị các tin có `status = "ACTIVE"`, danh mục có số lượng đúng và danh sách tin nhận trao đổi đều có `allowExchange = true`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F04-01-01-01-1` | `AC-F04-01-01-01` | Happy | Gọi `getHomeDiscoveryData()` trên dữ liệu seed | Chỉ gồm tin `ACTIVE`, khu vực trao đổi đều `allowExchange === true` | `tests/discovery.test.ts` | Pass |

---

### UC-F04-02: Tìm kiếm và Lọc đa tiêu chí

- **Actor**: Guest, Registered User, Admin
- **Luồng chính**: Truy cập `/listings` kèm query (`q`, `category`, `brand`, `condition`, `minPrice`, `maxPrice`, `allowExchange`, `sort`, `page`) → `parseDiscoveryFilters()` chuẩn hóa → `searchPublicListings()` luôn ép `status = ACTIVE` → hiển thị kết quả + phân trang.
- **Luồng ngoại lệ**: `minPrice > maxPrice` tự hoán đổi; `condition`/`sort` sai tự loại bỏ về mặc định; rỗng hiển thị `EmptyState`.

#### US-F04-02-01: Tìm kiếm và lọc thiết bị theo nhiều tiêu chí (Priority: P1)

> Là **Người mua / Người trao đổi**, tôi muốn lọc thiết bị theo từ khóa, danh mục, hãng, tình trạng, khoảng giá và tùy chọn trao đổi để tìm đúng máy cần.

**Acceptance Criteria (AC):**

- **AC-F04-02-01-01**: **Given** bộ lọc `category`, `brand`, `condition`, `allowExchange=true`, `q`, `sort`, **When** gọi `searchPublicListings(filters)`, **Then** chỉ trả tin `ACTIVE` khớp toàn bộ tiêu chí và sắp xếp đúng.
- **AC-F04-02-01-02**: **Given** URL chứa `minPrice > maxPrice` hoặc giá trị `condition`/`sort` không hợp lệ, **When** gọi `parseDiscoveryFilters()`, **Then** tự hoán đổi `minPrice`/`maxPrice`, loại bỏ tham số sai và không gây lỗi 500.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F04-02-01-01-1` | `AC-F04-02-01-01` | Happy | Lọc `/listings?category=dien-thoai&allowExchange=true` | Chỉ trả tin `ACTIVE` thuộc danh mục điện thoại có `allowExchange = true` | `tests/discovery.test.ts` | Pass |
| `TC-F04-02-01-02-1` | `AC-F04-02-01-02` | Edge | Truyền `minPrice=30000000&maxPrice=10000000` và `sort=invalid` | Tự đảo thành `[10000000, 30000000]` và `sort = "newest"` | `tests/discovery.test.ts` | Pass |

---

### UC-F04-03: Xem chi tiết thiết bị & Bảng thông số kỹ thuật

- **Actor**: Guest, Registered User, Admin
- **Luồng chính**: Truy cập `/listings/[id]` → `getListingDetailById(id)` kiểm tra hiển thị công khai, parse an toàn `imagesJson`/`specsJson`, lấy thông tin người bán không lộ `passwordHash` và 4 tin liên quan.
- **Luồng ngoại lệ**: Tin `PENDING`/`HIDDEN`/`REJECTED` hoặc không tồn tại trả `null`; JSON lỗi fallback an toàn.

#### US-F04-03-01: Xem chi tiết thiết bị, thông số kỹ thuật và 3 Action Slots (Priority: P1)

> Là **Người dùng**, tôi muốn xem đầy đủ hình ảnh, bảng thông số kỹ thuật, người bán và các nút mua/trao đổi/báo cáo của tin hợp lệ.

**Acceptance Criteria (AC):**

- **AC-F04-03-01-01**: **Given** tin đang `ACTIVE`, **When** gọi `getListingDetailById(id)`, **Then** trả đầy đủ thông tin thiết bị, `specsJson`/`imagesJson` đã parse an toàn, thông tin `seller` không có `passwordHash` và tin liên quan.
- **AC-F04-03-01-02**: **Given** ID không tồn tại hoặc tin ở trạng thái `PENDING`/`HIDDEN`/`REJECTED`, **When** gọi `getListingDetailById(id)`, **Then** trả `{ listing: null, relatedListings: [] }`.
- **AC-F04-03-01-03**: **Given** chuỗi `specsJson`/`imagesJson` bị hỏng cú pháp, **When** gọi `parseSpecsJson`/`parseImagesJson`, **Then** không ném exception và trả fallback an toàn (`{}` / placeholder image).

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F04-03-01-01-1` | `AC-F04-03-01-01` | Happy | Lấy chi tiết tin `ACTIVE` (`listing-01`) | Trả đầy đủ chi tiết, `seller` không có `passwordHash` | `tests/discovery.test.ts` | Pass |
| `TC-F04-03-01-02-1` | `AC-F04-03-01-02` | Negative | Lấy chi tiết tin `PENDING` (`listing-10`) hoặc ID giả | Trả `listing === null` | `tests/discovery.test.ts` | Pass |
| `TC-F04-03-01-03-1` | `AC-F04-03-01-03` | Edge | Parse `specsJson` / `imagesJson` lỗi cú pháp JSON | Không crash, trả `{}` / ảnh mặc định | `tests/discovery.test.ts` | Pass |

---

### UC-F04-04: Lưu tin vào Giỏ / Danh sách quan tâm (CartItem)

- **Actor**: Registered User (ACTIVE)
- **Tiền điều kiện**: Đã đăng nhập; tin đăng tồn tại và đang `ACTIVE`.
- **Luồng chính**: User bấm lưu tin vào danh sách quan tâm trên `/listings/[id]` → thêm/xem/xóa `CartItem` của riêng mình → trả `201` / `200`.
- **Luồng ngoại lệ**: Guest chưa đăng nhập (`401`), tin không tồn tại (`404`), lưu trùng tin đã có trong giỏ (idempotent hoặc `409`).

#### US-F04-04-01: Lưu, xem và gỡ thiết bị trong danh sách quan tâm (Priority: P2 — Sprint 2)

> Là **Người mua / Người trao đổi**, tôi muốn lưu các tin đăng đang quan tâm vào giỏ (`CartItem`) để dễ so sánh và quay lại xem sau.

**Acceptance Criteria (AC):**

- **AC-F04-04-01-01**: **Given** user đã đăng nhập và tin đang `ACTIVE`, **When** thêm tin vào giỏ, xem giỏ và xóa tin khỏi giỏ, **Then** trả `201`/`200`, danh sách chỉ chứa `CartItem` của chính user đó và không tạo bản ghi trùng lặp.
- **AC-F04-04-01-02**: **Given** Guest chưa đăng nhập hoặc tin không tồn tại/không khả dụng, **When** thao tác giỏ hàng, **Then** trả `401 UNAUTHENTICATED` hoặc `404 NOT_FOUND`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F04-04-01-01-1` | `AC-F04-04-01-01` | Happy | User thêm tin `ACTIVE` vào giỏ, xem danh sách và xóa khỏi giỏ | Trả `201`/`200`, không trùng bản ghi | `tests/cart.test.ts` | Pass |
| `TC-F04-04-01-02-1` | `AC-F04-04-01-02` | Negative | Guest thêm vào giỏ hoặc truyền `listingId` không tồn tại | Trả `401 UNAUTHENTICATED` hoặc `404 NOT_FOUND` | `tests/cart.test.ts` | Pass |

---

### UC-F04-05: So sánh cấu hình thiết bị (specsJson)

- **Actor**: Guest, Registered User, Admin
- **Luồng chính**: Người dùng bấm nút `+ So sánh` trên `ListingCard` hoặc `/listings/[id]` để chọn tối đa 3 tin `ACTIVE` (lưu tại `localStorage`, hiển thị thanh nổi `CompareBar`) → mở `/compare?ids=id1,id2,id3` → Server Component truy vấn Prisma chỉ các tin `ACTIVE` (không lộ `passwordHash`), gộp toàn bộ khóa `specsJson` qua `buildComparisonMatrix()` và hiển thị bảng so sánh cạnh nhau kèm làm nổi bật hàng khác biệt.
- **Luồng ngoại lệ**: Chọn quá 3 tin → giữ nguyên 3 tin hiện tại và hiển thị cảnh báo giới hạn tối đa 3 thiết bị; URL chứa ID trùng, ID giả hoặc tin không `ACTIVE` (`PENDING`/`HIDDEN`/`REJECTED`/`SOLD`/`EXCHANGED`) → loại trùng, bỏ qua tin không `ACTIVE`; `specsJson` rỗng/hỏng cú pháp → fallback an toàn không crash.

#### US-F04-05-01: Chọn tối đa 3 thiết bị ACTIVE và so sánh cấu hình cạnh nhau tại /compare (Priority: P1 — Sprint 3)

> Là **Người mua / Người trao đổi**, tôi muốn chọn 2–3 thiết bị để so sánh giá, tình trạng, hỗ trợ trao đổi và toàn bộ thông số kỹ thuật (`specsJson`) cạnh nhau nhằm chọn đúng thiết bị phù hợp.

**Acceptance Criteria (AC):**

- **AC-F04-05-01-01**: **Given** người dùng truyền 2–3 ID tin đăng `ACTIVE`, **When** gọi `getListingsForComparison(ids)` và `buildComparisonMatrix(listings)`, **Then** trả đúng danh sách tin `ACTIVE` theo thứ tự yêu cầu (không lộ `passwordHash`), gộp đủ khóa `specsJson` có nhãn tiếng Việt và đánh dấu chính xác `hasDifference` cho từng hàng thông số.
- **AC-F04-05-01-02**: **Given** danh sách ID chứa nhiều hơn 3 phần tử, có ID trùng lặp, ID không tồn tại hoặc ID của tin không ở trạng thái `ACTIVE`, **When** gọi `normalizeCompareIds()` và `getListingsForComparison()`, **Then** loại bỏ trùng lặp, cắt tối đa 3 ID hợp lệ và chỉ trả về các tin có `status = "ACTIVE"`.
- **AC-F04-05-01-03**: **Given** thiết bị có `specsJson` là `null`, rỗng hoặc hỏng cú pháp JSON, **When** gọi `buildComparisonMatrix()`, **Then** không ném exception và trả giá trị `null` cho ô thông số bị thiếu để giao diện hiển thị `—`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F04-05-01-01-1` | `AC-F04-05-01-01` | Happy | So sánh 2–3 tin `ACTIVE` qua `getListingsForComparison` & `buildComparisonMatrix` | Trả đủ tin `ACTIVE` (không có `passwordHash`), gộp khóa `specsJson` và đánh dấu `hasDifference` đúng | `tests/discovery.test.ts` | Pass |
| `TC-F04-05-01-02-1` | `AC-F04-05-01-02` | Edge | Truyền > 3 ID, ID trùng, ID tin `PENDING` và ID không tồn tại | Khử trùng, giới hạn tối đa 3 và lọc bỏ hoàn toàn tin không `ACTIVE` | `tests/discovery.test.ts` | Pass |
| `TC-F04-05-01-03-1` | `AC-F04-05-01-03` | Edge | Gọi `buildComparisonMatrix` với `specsJson` bị `null` hoặc lỗi cú pháp JSON | Không crash, trả giá trị `null` cho ô thiếu thông số | `tests/discovery.test.ts` | Pass |

---

### UC-F04-06: Chuông thông báo trên Navbar & Lightbox thư viện ảnh

- **Actor**: Registered User / Seller / Admin (Chuông thông báo); Guest / User / Admin (Lightbox ảnh)
- **Luồng chính**:
  - Trên `Navbar.tsx`, khi người dùng đã đăng nhập, `NotificationBell` gọi `GET /api/notifications?page=1&limit=8`, hiển thị badge số chưa đọc, mở dropdown danh sách thông báo, click 1 thông báo gọi `PATCH /api/notifications/[id]/read` rồi điều hướng tới `item.link` nội bộ an toàn, nút "Đánh dấu tất cả đã đọc" gọi `PATCH /api/notifications/read-all`.
  - Trên `/listings/[id]`, `ListingImageGallery` hiển thị thumbnail từ `imagesJson`, đổi ảnh chính khi bấm thumbnail và mở Modal Lightbox phóng to khi bấm ảnh chính (hỗ trợ phím `Esc` đóng, mũi tên trái/phải chuyển ảnh).
- **Luồng ngoại lệ**: Link thông báo không phải đường dẫn nội bộ `/...` → fallback về `/`; `unreadCount > 99` hiển thị `99+`; thiết bị chỉ có 1 ảnh hoặc mảng rỗng → Lightbox vẫn mở an toàn với ảnh dự phòng.

#### US-F04-06-01: Theo dõi thông báo cá nhân trên Navbar và phóng to ảnh thiết bị bằng Lightbox (Priority: P1 — Sprint 3)

> Là **Người dùng**, tôi muốn nhận thông báo ngay trên thanh điều hướng và phóng to thư viện ảnh thiết bị trên trang chi tiết để thao tác nhanh và kiểm tra máy rõ hơn.

**Acceptance Criteria (AC):**

- **AC-F04-06-01-01**: **Given** dữ liệu thông báo trả về theo hợp đồng API `/api/notifications`, **When** chuẩn hóa đường dẫn điều hướng và số lượng chưa đọc (`resolveSafeNotificationLink`, `formatUnreadBadge`), **Then** chỉ chấp nhận đường dẫn nội bộ bắt đầu bằng `/` (chặn `//` và URL ngoài), trả `null` khi `unreadCount <= 0` và `99+` khi vượt 99.
- **AC-F04-06-01-02**: **Given** thư viện ảnh thiết bị có `N >= 1` ảnh, **When** người dùng chuyển ảnh tiến/lùi trong Gallery hoặc Lightbox qua `getNextGalleryIndex()`, **Then** tính chính xác chỉ số vòng tròn (wrap-around) trong `[0, N - 1]` và không vượt biên khi `N <= 1`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F04-06-01-01-1` | `AC-F04-06-01-01` | Happy | Kiểm tra `resolveSafeNotificationLink` và `formatUnreadBadge` cho link nội bộ, link ngoài và mốc 0 / 5 / 120 | Giữ link `/...`, chặn link ngoài về `/`, format `null` / `"5"` / `"99+"` | `tests/discovery.test.ts` | Pass |
| `TC-F04-06-01-02-1` | `AC-F04-06-01-02` | Happy | Kiểm tra `getNextGalleryIndex` cho chuyển ảnh tiến/lùi vòng tròn trên mảng nhiều ảnh và 1 ảnh | Wrap-around chính xác (`0 -> N-1`, `N-1 -> 0`) và giữ `0` khi `total <= 1` | `tests/discovery.test.ts` | Pass |

---

## 3. Ràng buộc dữ liệu, Trạng thái & Hợp đồng API

- **Routes**: `/`, `/listings`, `/listings/[id]`, `/compare`.
- **Action Slots**: `data-slot="tv5-purchase-action"`, `data-slot="tv7-exchange-action"`, `data-slot="tv8-report-action"`.
- **API Contracts sử dụng**: `GET /api/notifications?page=1&limit=8`, `PATCH /api/notifications/[id]/read`, `PATCH /api/notifications/read-all` (TV5 sở hữu API).

---

## 4. Bảng truy vết nhanh của chức năng

| Feature | UC | US | AC | TC | File hiện thực | File kiểm thử |
|---|---|---|---|---|---|---|
| `F04` | `UC-F04-01` | `US-F04-01-01` | `AC-F04-01-01-01` | `TC-F04-01-01-01-1` | `src/app/page.tsx`, `src/features/discovery/queries.ts` | `tests/discovery.test.ts` |
| `F04` | `UC-F04-02` | `US-F04-02-01` | `AC-F04-02-01-01` | `TC-F04-02-01-01-1` | `src/app/listings/page.tsx`, `src/features/discovery/queries.ts` | `tests/discovery.test.ts` |
| `F04` | `UC-F04-02` | `US-F04-02-01` | `AC-F04-02-01-02` | `TC-F04-02-01-02-1` | `src/features/discovery/utils.ts` | `tests/discovery.test.ts` |
| `F04` | `UC-F04-03` | `US-F04-03-01` | `AC-F04-03-01-01` | `TC-F04-03-01-01-1` | `src/app/listings/[id]/page.tsx`, `src/features/discovery/queries.ts` | `tests/discovery.test.ts` |
| `F04` | `UC-F04-03` | `US-F04-03-01` | `AC-F04-03-01-02` | `TC-F04-03-01-02-1` | `src/features/discovery/queries.ts` | `tests/discovery.test.ts` |
| `F04` | `UC-F04-03` | `US-F04-03-01` | `AC-F04-03-01-03` | `TC-F04-03-01-03-1` | `src/features/discovery/utils.ts` | `tests/discovery.test.ts` |
| `F04` | `UC-F04-04` | `US-F04-04-01` | `AC-F04-04-01-01` | `TC-F04-04-01-01-1` | `src/features/discovery/components/ListingActionSlots.tsx`, `src/app/api/cart/route.ts` | `tests/cart.test.ts` |
| `F04` | `UC-F04-04` | `US-F04-04-01` | `AC-F04-04-01-02` | `TC-F04-04-01-02-1` | `src/features/discovery/components/ListingActionSlots.tsx`, `src/app/api/cart/route.ts` | `tests/cart.test.ts` |
| `F04` | `UC-F04-05` | `US-F04-05-01` | `AC-F04-05-01-01` | `TC-F04-05-01-01-1` | `src/features/discovery/compare.ts`, `src/features/discovery/queries.ts`, `src/app/compare/page.tsx` | `tests/discovery.test.ts` |
| `F04` | `UC-F04-05` | `US-F04-05-01` | `AC-F04-05-01-02` | `TC-F04-05-01-02-1` | `src/features/discovery/compare.ts`, `src/features/discovery/queries.ts` | `tests/discovery.test.ts` |
| `F04` | `UC-F04-05` | `US-F04-05-01` | `AC-F04-05-01-03` | `TC-F04-05-01-03-1` | `src/features/discovery/compare.ts` | `tests/discovery.test.ts` |
| `F04` | `UC-F04-06` | `US-F04-06-01` | `AC-F04-06-01-01` | `TC-F04-06-01-01-1` | `src/components/layout/notification-utils.ts`, `src/components/layout/NotificationBell.tsx`, `src/components/layout/Navbar.tsx` | `tests/discovery.test.ts` |
| `F04` | `UC-F04-06` | `US-F04-06-01` | `AC-F04-06-01-02` | `TC-F04-06-01-02-1` | `src/features/discovery/utils.ts`, `src/features/discovery/components/ListingImageGallery.tsx` | `tests/discovery.test.ts` |
