# Test Cases - UC-12: Lưu và quản lý tin yêu thích

- **Nguồn đặc tả:** [UC-12-luu-tin-yeu-thich/dac-ta.md](../../../01-phantich/use-cases/UC-12-luu-tin-yeu-thich/dac-ta.md)
- **Endpoint liên quan:** `GET /api/cart`, `POST /api/cart`, `DELETE /api/cart`, `DELETE /api/cart/[listingId]`
- **Quy tắc thiết kế kiểm chứng:** Chặn Guest (`401`), chặn `ADMIN` (`403`), chặn sai Origin (`403`), chặn tự lưu tin mình (`403`), chặn tin chưa `ACTIVE` (`409`), chặn lưu trùng (`409`), không lộ `passwordHash`.
- **Bổ sung kiểm chứng UI 21/12/2026:** `TC-12.1.2-1`, `TC-12.1.4-1` đạt Light/Dark trên Chrome/CDP (kèm Vitest cho `DELETE /api/cart?onlyUnavailable=true`); xem [biên bản tổng hợp TV4](../UC-10-kham-pha-tim-kiem-loc-tin/evidence/ui-v2-20261221/verification.md) và ảnh trong `evidence/ui-v2-20261221/`.

---

## 1. `US-12.1` - Lưu tin quan tâm và quản lý trang Tin đã lưu (`/saved`)

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-12.1.1-1** | `AC-12.1.1` | Happy Path | Thành viên `buyerId` đã đăng nhập; 2 tin `activeListingId` (`15tr`), `secondActiveListingId` (`11tr`) của `sellerId` đang `ACTIVE`. | 1. `POST /api/cart` cho 2 tin.<br>2. `GET /api/cart`.<br>3. `DELETE /api/cart/[activeListingId]`.<br>4. `DELETE /api/cart`. | Thêm trả `201`, `totalCount = 1` -> `2`; `GET` trả `200`, `availableCount = 2`, không chứa `passwordHash`; gỡ 1 tin trả `200`, `totalCount = 1`; xóa hết trả `deletedCount = 1`, `totalCount = 0`. | `Vitest` + UI | Pass |
| **TC-12.1.2-1** | `AC-12.1.2` | Alternative | Trong Tin đã lưu có 1 tin `ACTIVE` và 1 tin vừa chuyển sang `SOLD`/`HIDDEN`. | Gọi `DELETE /api/cart?onlyUnavailable=true`. | HTTP `200`, chỉ xóa các tin có `listing.status != ACTIVE`, giữ nguyên tin `ACTIVE`. | `Vitest` + Chrome/CDP Light + Dark, 21/12/2026 ([biên bản & ảnh](../UC-10-kham-pha-tim-kiem-loc-tin/evidence/ui-v2-20261221/verification.md)) | Pass |
| **TC-12.1.3-1** | `AC-12.1.3` | Exception | Khách chưa đăng nhập (không gửi cookie phiên). | Gọi `GET /api/cart` và `POST /api/cart`. | Cả 2 trả HTTP `401`, `error.code = "UNAUTHENTICATED"`, header `Cache-Control: no-store`. | `Vitest` | Pass |
| **TC-12.1.3-2** | `AC-12.1.3` | Exception | Thành viên gửi request kèm header `Origin: https://evil.example` (khác nguồn gốc). | Gọi `POST /api/cart`. | HTTP `403`, `error.code = "FORBIDDEN"`, không ghi DB. | `Vitest` | Pass |
| **TC-12.1.3-3** | `AC-12.1.3` | Exception | Tài khoản `ADMIN` (`adminId`) cố lưu tin `activeListingId`. | Gọi `POST /api/cart`. | HTTP `403`, `error.code = "FORBIDDEN"`, thông báo tài khoản Quản trị viên không sử dụng chức năng lưu tin. | `Vitest` | Pass |
| **TC-12.1.3-4** | `AC-12.1.3` | Exception | Thành viên tự lưu tin của mình (`ownListingId`), lưu tin `PENDING` (`pendingListingId`), hoặc lưu ID giả (`khong-ton-tai`). | Gửi 3 request `POST /api/cart` tương ứng. | Tin của mình trả `403 FORBIDDEN`; tin `PENDING` trả `409 CONFLICT`; ID không tồn tại trả `404 NOT_FOUND`. | `Vitest` | Pass |
| **TC-12.1.3-5** | `AC-12.1.3` | Exception | Gỡ tiếp một `listingId` không còn nằm trong Tin đã lưu. | Gọi `DELETE /api/cart/[activeListingId]` lần 2. | HTTP `404`, `error.code = "NOT_FOUND"`. | `Vitest` | Pass |
| **TC-12.1.4-1** | `AC-12.1.4` | Timeout | Mất kết nối khi bấm nút trái tim trên thẻ tin đăng. | Bấm nút lưu tin khi mạng offline. | Nút không bị kẹt trạng thái chờ, giữ trạng thái cũ và hiển thị thông báo lỗi kết nối. | Chrome/CDP Light + Dark, 21/12/2026 ([ảnh Light](evidence/ui-v2-20261221/tc-12-1-4-offline-light.png), [ảnh Dark](evidence/ui-v2-20261221/tc-12-1-4-offline-dark.png)) | Pass |
| **TC-12.1.5-1** | `AC-12.1.5` | Conflict | `activeListingId` đã có trong danh sách Tin đã lưu của `buyerId`. | Gửi lại `POST /api/cart` với cùng `activeListingId`. | HTTP `409`, `error.code = "CONFLICT"`, thông báo *"Thiết bị này đã có trong danh sách Tin đã lưu của bạn."*, DB không có bản ghi trùng. | `Vitest` | Pass |
