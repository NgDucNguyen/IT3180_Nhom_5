# Test Cases - UC-13: Trò chuyện trực tiếp 1-1 theo cặp người dùng

- **Nguồn đặc tả:** [UC-13-tro-chuyen-truc-tiep/dac-ta.md](../../../01-phantich/use-cases/UC-13-tro-chuyen-truc-tiep/dac-ta.md)
- **Endpoint liên quan:** `GET /api/conversations`, `POST /api/conversations`, `GET /api/conversations/[id]/messages`, `POST /api/conversations/[id]/messages`, `PATCH /api/conversations/[id]/read`
- **Quy tắc thiết kế kiểm chứng:** Duy nhất 1 hội thoại cho mỗi cặp người dùng (`participantKey`); đính kèm sản phẩm trên từng tin nhắn (`Message.listingId`); chặn `ADMIN`, chặn tự chat tin mình, chặn tin chưa `ACTIVE`, chặn chủ tin `LOCKED`, chặn người ngoài; luôn trả 150 tin mới nhất theo thứ tự tăng dần; đồng bộ đã đọc thông báo `NEW_CHAT_MESSAGE`.
- **Bổ sung kiểm chứng UI 21/12/2026:** `TC-13.1.4-1` đạt Light/Dark trên Chrome/CDP; xem [biên bản tổng hợp TV4](../UC-10-kham-pha-tim-kiem-loc-tin/evidence/ui-v2-20261221/verification.md) và ảnh trong `evidence/ui-v2-20261221/`.

---

## 1. `US-13.1` - Hội thoại 1-1 gộp cặp người dùng, đính kèm sản phẩm và đồng bộ đã đọc

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-13.1.1-1** | `AC-13.1.1` | Happy Path | `buyerId` và `sellerId` cùng `ACTIVE`; `sellerId` có 2 tin `ACTIVE` (`listingId`, `secondListingId`). | 1. `POST /api/conversations` cho `listingId` kèm `initialMessage`.<br>2. `POST /api/conversations` cho `secondListingId`.<br>3. `POST /api/conversations/[id]/messages` kèm `listingId = secondListingId`.<br>4. `GET /api/conversations` từ phía `sellerId`. | Cả 2 lần mở chat trả về **cùng 1 `conversationId`**; hộp thư `sellerId` chỉ có **1 dòng hội thoại** với `totalUnread = 2`; tin 1 gắn `listingId`, tin 2 gắn `secondListingId`. | `Vitest` + UI | Pass |
| **TC-13.1.2-1** | `AC-13.1.2` | Alternative | `sellerId` gửi tin phản hồi trong hội thoại; `buyerId` có tin nhắn và thông báo `NEW_CHAT_MESSAGE` chưa đọc. | 1. `POST /api/conversations/[id]/messages` từ `sellerId`.<br>2. `PATCH /api/conversations/[id]/read` từ `buyerId`.<br>3. `GET /api/conversations?summary=1` từ `buyerId`. | `updatedCount = 1`, `totalUnread = 0`; truy vấn bảng `notifications` xác nhận thông báo `NEW_CHAT_MESSAGE` của hội thoại đó có `isRead = true` (`count = 0`). | `Vitest` + UI | Pass |
| **TC-13.1.3-1** | `AC-13.1.3` | Exception | Khách vãng lai chưa đăng nhập. | Gọi `GET /api/conversations`. | HTTP `401`, `error.code = "UNAUTHENTICATED"`. | `Vitest` | Pass |
| **TC-13.1.3-2** | `AC-13.1.3` | Exception | Chủ tin `sellerId` cố mở chat với chính tin `listingId` của mình. | Gọi `POST /api/conversations` với `{ listingId, initialMessage }`. | HTTP `400`, `error.code = "VALIDATION_ERROR"`. | `Vitest` | Pass |
| **TC-13.1.3-3** | `AC-13.1.3` | Exception | Người ngoài `outsiderId` không phải `buyerId`/`sellerId` của hội thoại. | Gọi `GET` và `POST` tới `/api/conversations/[id]/messages`. | Cả hai trả HTTP `403`, `error.code = "FORBIDDEN"`. | `Vitest` | Pass |
| **TC-13.1.3-4** | `AC-13.1.3` | Exception | Tài khoản `ADMIN` (`adminId`), tin đang `PENDING` (`pendingListingId`), và tin của người bán bị `LOCKED` (`lockedSellerListingId`). | Gửi 3 request `POST /api/conversations` tương ứng. | `ADMIN` trả `403 FORBIDDEN`; tin `PENDING` trả `409 CONFLICT`; người bán `LOCKED` trả `403 FORBIDDEN`. | `Vitest` | Pass |
| **TC-13.1.4-1** | `AC-13.1.4` | Timeout | Mất kết nối mạng khi gửi tin trên `FloatingChatWidget`. | Nhập tin nhắn và bấm gửi khi mạng offline. | Không xóa nội dung người dùng vừa gõ, hiện thông báo lỗi gửi để bấm gửi lại. | Chrome/CDP Light + Dark, 21/12/2026 ([ảnh Light](evidence/ui-v2-20261221/tc-13-1-4-offline-light.png), [ảnh Dark](evidence/ui-v2-20261221/tc-13-1-4-offline-dark.png)) | Pass |
| **TC-13.1.5-1** | `AC-13.1.5` | Conflict | Hội thoại giữa `buyerId` và `sellerId` có thêm **155 tin nhắn** liên tiếp (`Tin dài số 1` .. `Tin dài số 155`). | Gọi `GET /api/conversations/[id]/messages`. | HTTP `200`, trả đúng **150 tin nhắn mới nhất** theo thứ tự tăng dần: phần tử đầu là `"Tin dài số 6"` và phần tử cuối là `"Tin dài số 155"`. | `Vitest` | Pass |
