# Test Cases - UC-10: Khám phá, tìm kiếm, lọc và xem chi tiết tin đăng

- **Nguồn đặc tả:** [UC-10-kham-pha-tim-kiem-loc-tin/dac-ta.md](../../../01-phantich/use-cases/UC-10-kham-pha-tim-kiem-loc-tin/dac-ta.md)
- **Hàm / Tuyến trang liên quan:** `getHomeFeaturedData()`, `getDiscoveryCatalog()`, `searchActiveListings()`, `getListingDetailById()`, `/`, `/listings`, `/listings/[id]`
- **Quy tắc thiết kế kiểm chứng:** Chỉ hiển thị tin `ACTIVE` công khai; chuẩn hóa tìm kiếm tiếng Việt không dấu; tự hoán đổi `minPrice > maxPrice`; không lộ `passwordHash`; Lightbox xoay vòng tròn chỉ số ảnh.
- **Bổ sung kiểm chứng UI 21/12/2026:** `TC-10.1.2-1`, `TC-10.1.4-1`, `TC-10.2.2-1` đạt Light/Dark trên Chrome/CDP với CSDL SQLite cô lập; xem [biên bản, JSON và ảnh minh chứng](evidence/ui-v2-20261221/verification.md).

---

## 1. `US-10.1` - Khám phá, tìm kiếm không dấu và lọc đa tiêu chí

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-10.1.1-1** | `AC-10.1.1` | Happy Path | CSDL đã seed dữ liệu Elade (`>= 100` tin `ACTIVE` thuộc các danh mục). | Gọi `getHomeFeaturedData()` và mở `/`. | Chỉ trả các tin có `status = "ACTIVE"`; khu vực nhận trao đổi toàn bộ có `allowExchange = true`. | `Vitest` + UI | Pass |
| **TC-10.1.1-2** | `AC-10.1.1` | Happy Path | CSDL có tin `ACTIVE` thuộc danh mục `dien-thoai` và `laptop` có `allowExchange = true`. | Gọi `searchActiveListings({ category: "dien-thoai", allowExchange: "true" })` và kiểm tra tương tự với `laptop`. | Toàn bộ bản ghi trả về có `status = "ACTIVE"`, đúng `category.slug`, `allowExchange = true`. | `Vitest` | Pass |
| **TC-10.1.1-3** | `AC-10.1.1` | Happy Path | CSDL có nhiều tin `ACTIVE` trong khoảng `5.000.000..40.000.000 VND`. | Gọi `searchActiveListings({ minPrice: "5000000", maxPrice: "40000000", sort: "price_asc" })`. | Mọi tin nằm trong `[5000000, 40000000]` và sắp xếp giá tăng dần (`items[i].price >= items[i-1].price`). | `Vitest` | Pass |
| **TC-10.1.1-4** | `AC-10.1.1` | Happy Path | CSDL có tin chứa tiếng Việt có dấu (`"Điện thoại"`, `"Tai nghe ... Đà Nẵng"`). | Gọi `normalizeVietnameseSearchText`, `matchesVietnameseKeyword` và `searchActiveListings({ q: "dien thoai" })`. | Từ khóa không dấu `"dien thoai"` khớp chính xác các tin có dấu (`items.length > 0`, `total > 0`). | `Vitest` | Pass |
| **TC-10.1.2-1** | `AC-10.1.2` | Alternative | Người dùng đang mở `/listings?category=dien-thoai&allowExchange=true`. | Chuyển sang chế độ Danh sách (`view=list`), sau đó nhập từ khóa không khớp để xem màn hình rỗng rồi bấm **Xóa bộ lọc**. | Bố cục chuyển dạng danh sách giữ nguyên bộ lọc; màn hình rỗng hiển thị `EmptyUfoIllustration`; bấm **Xóa bộ lọc** tải lại toàn bộ tin `ACTIVE`. | Chrome/CDP Light + Dark, 21/12/2026 ([biên bản & ảnh](evidence/ui-v2-20261221/verification.md)) | Pass |
| **TC-10.1.3-1** | `AC-10.1.3` | Exception | Tham số query sai biên: `minPrice="30000000"`, `maxPrice="5000000"`, `condition="INVALID"`, `page="-2"`, `limit="999"`. | Gọi `normalizeDiscoverySearchParams(raw)`. | Tự hoán đổi `minPrice = 5000000`, `maxPrice = 30000000`, `condition = undefined`, `page = 1`, `limit = 48` (không lỗi 500). | `Vitest` | Pass |
| **TC-10.1.4-1** | `AC-10.1.4` | Timeout | Giả lập lỗi mạng hoặc lỗi server khi truy cập `/listings`. | Tải trang `/listings`. | Ranh giới `listings/error.tsx` bắt lỗi, hiển thị thông báo tiếng Việt kèm nút **Thử lại**, không trắng trang. | Chrome/CDP Light + Dark, 21/12/2026 ([biên bản & ảnh](evidence/ui-v2-20261221/verification.md)) | Pass |
| **TC-10.1.5-1** | `AC-10.1.5` | Conflict | Một tin đăng chuyển từ `ACTIVE` sang `PENDING` hoặc `IN_TRANSACTION`. | Gọi lại `searchActiveListings({})`. | Tin không còn ở `ACTIVE` bị loại hoàn toàn khỏi kết quả công khai. | `Vitest` | Pass |

---

## 2. `US-10.2` - Xem chi tiết thiết bị và thư viện ảnh Lightbox

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-10.2.1-1** | `AC-10.2.1` | Happy Path | Tin `lst-iphone15pm` ở trạng thái `ACTIVE`, có `specsJson` và nhiều ảnh. | Gọi `getListingDetailById("lst-iphone15pm")` và mở `/listings/lst-iphone15pm`. | Trả đầy đủ chi tiết, `specs` có khóa `screen`, `relatedListings.length > 0`, `seller` tuyệt đối không chứa `passwordHash`. | `Vitest` + UI | Pass |
| **TC-10.2.1-2** | `AC-10.2.1` | Happy Path | Bộ ảnh gồm 3 ảnh (chỉ số `0, 1, 2`) và biên 1 ảnh / 0 ảnh. | Gọi `getNextGalleryIndex(current, total, delta)` cho tiến (`+1`) và lùi (`-1`). | Vòng tròn chính xác (`0->1`, `2->0`, `0->2`, `1->0`); mảng 1 hoặc 0 ảnh luôn trả `0` an toàn. | `Vitest` | Pass |
| **TC-10.2.2-1** | `AC-10.2.2` | Alternative | Tin `lst-tab-s9` ở trạng thái `PENDING`. | Chủ tin hoặc `ADMIN` gọi `getListingDetailById("lst-tab-s9", { viewer })`. | Trả về chi tiết tin đăng hợp lệ kèm trạng thái `PENDING` để chủ tin xem hoặc Admin duyệt. | `Vitest` + Chrome/CDP Light + Dark, 21/12/2026 ([biên bản & ảnh](evidence/ui-v2-20261221/verification.md)) | Pass |
| **TC-10.2.3-1** | `AC-10.2.3` | Exception | Khách vãng lai truy cập tin `PENDING` (`lst-tab-s9`) hoặc ID không tồn tại (`id-khong-ton-tai-999`). | Gọi `getListingDetailById("lst-tab-s9")` và `getListingDetailById("id-khong-ton-tai-999")`. | Cả hai trả `listing = null`; trang `/listings/[id]` hiển thị giao diện 404 với `EmptyUfoIllustration`. | `Vitest` | Pass |
