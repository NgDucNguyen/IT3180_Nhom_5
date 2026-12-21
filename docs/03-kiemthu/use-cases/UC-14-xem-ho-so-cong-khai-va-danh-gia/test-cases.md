# Test Cases - UC-14: Xem hồ sơ công khai và đánh giá uy tín đối tác

- **Nguồn đặc tả:** [UC-14-xem-ho-so-cong-khai-va-danh-gia/dac-ta.md](../../../01-phantich/use-cases/UC-14-xem-ho-so-cong-khai-va-danh-gia/dac-ta.md)
- **Endpoint liên quan:** `GET /api/reviews`, `POST /api/reviews`, `/users/[id]`
- **Quy tắc thiết kế kiểm chứng:** Chỉ cho phép đánh giá giao dịch `COMPLETED`; mỗi bên đánh giá đối tác đúng 1 lần (`@@unique([transactionId, reviewerId])`); `rating` nguyên `1..5`; thống kê `averageRating` & `totalCount` dùng `aggregate` toàn bộ dữ liệu; gắn đúng `transactionType` (`PURCHASE`/`EXCHANGE`).
- **Bổ sung kiểm chứng UI 21/12/2026:** `TC-14.1.2-1`, `TC-14.1.3-1`, `TC-14.2.2-1`, `TC-14.2.4-1` đạt Light/Dark trên Chrome/CDP (kèm Vitest cho `GET /api/reviews` thiếu `userId`); xem [biên bản tổng hợp TV4](../UC-10-kham-pha-tim-kiem-loc-tin/evidence/ui-v2-20261221/verification.md) và ảnh trong `evidence/ui-v2-20261221/`.

---

## 1. `US-14.1` - Xem hồ sơ công khai và tổng hợp uy tín sao

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-14.1.1-1** | `AC-14.1.1` | Happy Path | `sellerId` nhận 1 đánh giá `5` sao từ giao dịch `PURCHASE` và 1 đánh giá `3` sao từ giao dịch `EXCHANGE`. | Gọi `GET /api/reviews?userId=[sellerId]` và kiểm tra `/users/[sellerId]`. | HTTP `200`, `totalCount = 2`, `averageRating = 4` (tính bằng `aggregate`), bản ghi trao đổi mang `transactionType = "EXCHANGE"`, UI hiển thị rõ nhãn `Trao đổi · Người đề nghị`. | `Vitest` + UI | Pass |
| **TC-14.1.2-1** | `AC-14.1.2` | Alternative | Tài khoản chưa tải ảnh bìa/avatar (`avatarUrl = null`, `coverUrl = null`) và chưa có đánh giá nào. | Mở trang `/users/[id]`. | Tự hiển thị ảnh bìa gradient đồng màu với vòng tròn chữ cái đầu Avatar; vùng đánh giá rỗng hiển thị `EmptyUfoIllustration`. | Chrome/CDP Light + Dark, 21/12/2026 ([ảnh Light](evidence/ui-v2-20261221/tc-14-1-2-empty-profile-light.png), [ảnh Dark](evidence/ui-v2-20261221/tc-14-1-2-empty-profile-dark.png)) | Pass |
| **TC-14.1.3-1** | `AC-14.1.3` | Exception | Gọi `GET /api/reviews` thiếu tham số `userId`, hoặc mở `/users/khong-ton-tai`. | Gửi request API và mở trang URL. | API trả HTTP `400 VALIDATION_ERROR`; trang `/users/[id]` hiển thị 404. | `Vitest` + Chrome/CDP Light + Dark, 21/12/2026 ([ảnh Light](evidence/ui-v2-20261221/tc-14-1-3-notfound-light.png), [ảnh Dark](evidence/ui-v2-20261221/tc-14-1-3-notfound-dark.png)) | Pass |

---

## 2. `US-14.2` - Gửi đánh giá 1-5 sao sau giao dịch hoàn tất

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-14.2.1-1** | `AC-14.2.1` | Happy Path | Giao dịch `completedTxId` ở trạng thái `COMPLETED`; `buyerId` chưa từng đánh giá giao dịch này. | Gửi `POST /api/reviews` với `{ transactionId: completedTxId, rating: 5, tags: ["Đúng mô tả", "Giao tiếp thân thiện"], comment }`. | HTTP `201 Created`, bản ghi `Review` được lưu kèm `tagsJson`, tạo thông báo `REVIEW_RECEIVED` cho `sellerId`, `GET /api/reviews` trả `averageRating = 5`, `totalCount = 1`. | `Vitest` + UI | Pass |
| **TC-14.2.2-1** | `AC-14.2.2` | Alternative | Đang mở `ReviewModal` trên `/transactions`. | Bấm nút **Đóng** hoặc phím `Esc`. | Modal đóng lại, không gọi `POST /api/reviews`, nút **Đánh giá đối tác** giữ nguyên. | Chrome/CDP Light + Dark, 21/12/2026 ([biên bản & ảnh](../UC-10-kham-pha-tim-kiem-loc-tin/evidence/ui-v2-20261221/verification.md)) | Pass |
| **TC-14.2.3-1** | `AC-14.2.3` | Exception | Giao dịch `inProgressTxId` đang ở trạng thái `IN_PROGRESS` (chưa hoàn tất). | `buyerId` gửi `POST /api/reviews` cho `inProgressTxId`. | HTTP `409`, `error.code = "CONFLICT"`, không tạo bản ghi `Review`. | `Vitest` | Pass |
| **TC-14.2.3-2** | `AC-14.2.3` | Exception | Người ngoài `outsiderId` không phải `buyerId`/`sellerId` của `completedTxId`. | Gửi `POST /api/reviews` với `{ transactionId: completedTxId, rating: 5 }`. | HTTP `403`, `error.code = "FORBIDDEN"`. | `Vitest` | Pass |
| **TC-14.2.3-3** | `AC-14.2.3` | Exception | Đầu vào vi phạm biên số sao: `rating = 6` (ngoài khoảng `1..5`). | `buyerId` gửi `POST /api/reviews` với `rating = 6`. | HTTP `400`, `error.code = "VALIDATION_ERROR"`. | `Vitest` | Pass |
| **TC-14.2.4-1** | `AC-14.2.4` | Timeout | Mất kết nối khi bấm **Gửi đánh giá** trong `ReviewModal`. | Bấm gửi khi offline. | Mở khóa nút gửi, giữ nguyên số sao, thẻ và bình luận đã nhập trong modal, hiển thị thông báo lỗi kết nối. | Chrome/CDP Light + Dark, 21/12/2026 ([ảnh Light](evidence/ui-v2-20261221/tc-14-2-4-offline-light.png), [ảnh Dark](evidence/ui-v2-20261221/tc-14-2-4-offline-dark.png)) | Pass |
| **TC-14.2.5-1** | `AC-14.2.5` | Conflict | `buyerId` đã đánh giá giao dịch `completedTxId` trước đó. | Gửi tiếp `POST /api/reviews` lần 2 cho cùng `completedTxId`. | HTTP `409`, `error.code = "CONFLICT"`, ràng buộc `@@unique([transactionId, reviewerId])` bảo vệ không tạo trùng. | `Vitest` | Pass |
