# Đóng góp Hợp đồng API - Phân hệ TV4 (Khám phá, So sánh, Tin đã lưu, Chat 1-1 & Đánh giá)

> **Ghi chú tích hợp cho TV2:** Tài liệu này tuân thủ đúng khuôn **Template 6 (`docs/02-thietke/04-hop-dong-api.md`)** để TV2 gộp trực tiếp vào Mục 6 của `04-hop-dong-api.md`.
>
> **Lưu ý kiến trúc Server Components của phân hệ Khám phá & So sánh (`UC-10`, `UC-11`):**
> - Các màn hình công khai (`/`, `/listings`, `/listings/[id]`, `/compare`, `/users/[id]`) được render trực tiếp qua **Next.js Server Components** gọi tầng truy vấn `src/features/discovery/queries.ts` (`getHomeFeaturedData`, `getDiscoveryCatalog`, `searchActiveListings`, `getListingDetailById`, `getListingsForComparison`) — không mở thêm endpoint công khai dư thừa. Riêng `GET /api/listings?mine=true` và `PATCH /api/listings/[id]` thuộc sở hữu TV3 (Quản lý tin cá nhân).
> - Đường dẫn tương thích ngược nhóm Shop (`/api/shop/**`, `/api/shops/**`) được giữ chỉ để tương thích test cũ sau khi chuyển sang mô hình 2 vai trò và trang cá nhân `/users/[id]`.

---

## 1. Bảng tổng hợp Endpoint phân hệ TV4

| Nhóm / Module | Method & Path | Mã UC | Quyền truy cập | Mô tả ngắn |
| :--- | :--- | :---: | :--- | :--- |
| `cart` (Tin đã lưu) | `GET /api/cart` | `UC-12` | Thành viên (đã đăng nhập) | Lấy danh sách Tin đã lưu kèm số tin còn mở bán |
| `cart` (Tin đã lưu) | `POST /api/cart` | `UC-12` | Thành viên (chặn `ADMIN`) | Lưu 1 thiết bị `ACTIVE` vào Tin đã lưu |
| `cart` (Tin đã lưu) | `DELETE /api/cart` | `UC-12` | Thành viên (đã đăng nhập) | Xóa toàn bộ Tin đã lưu hoặc chỉ xóa tin hết bán (`onlyUnavailable=true`) |
| `cart` (Tin đã lưu) | `DELETE /api/cart/[listingId]` | `UC-12` | Thành viên (đã đăng nhập) | Gỡ 1 thiết bị khỏi Tin đã lưu theo `listingId` |
| `chat` (Trò chuyện 1-1) | `GET /api/conversations` | `UC-13` | Thành viên (đã đăng nhập) | Lấy danh sách hội thoại theo cặp người dùng (hoặc `?summary=1` chỉ đếm chưa đọc) |
| `chat` (Trò chuyện 1-1) | `POST /api/conversations` | `UC-13` | Thành viên (chặn `ADMIN`) | Tạo mới hoặc mở lại hội thoại duy nhất (`participantKey`) cho 1 tin đăng `ACTIVE` |
| `chat` (Trò chuyện 1-1) | `GET /api/conversations/[id]/messages` | `UC-13` | Thành viên trong hội thoại | Lấy chi tiết hội thoại và tối đa 150 tin nhắn mới nhất theo thứ tự tăng dần |
| `chat` (Trò chuyện 1-1) | `POST /api/conversations/[id]/messages` | `UC-13` | Thành viên trong hội thoại (chặn `ADMIN`) | Gửi tin nhắn mới (có thể đính kèm `listingId` đang tư vấn) |
| `chat` (Trò chuyện 1-1) | `PATCH /api/conversations/[id]/read` | `UC-13` | Thành viên trong hội thoại | Đánh dấu đã đọc tin nhắn đối tác và đồng bộ thông báo `NEW_CHAT_MESSAGE` |
| `review` (Đánh giá sao) | `GET /api/reviews` | `UC-14` | Công khai | Lấy điểm sao trung bình (`aggregate`), `totalCount`, `tagCounts` và tối đa 50 đánh giá mới nhất theo `userId` |
| `review` (Đánh giá sao) | `POST /api/reviews` | `UC-14` | Thành viên trong giao dịch `COMPLETED` | Gửi đánh giá 1-5 sao kèm thẻ nhận xét nhanh (tối đa 1 lần mỗi bên) |

---

## 2. Nhóm Tin đã lưu (`UC-12` - `src/app/api/cart/**`)

### 2.1. `GET /api/cart`
* **Quyền:** Đã đăng nhập (`requireUser`).
* **Response `200 OK`:**
```json
{
  "data": {
    "items": [
      {
        "id": "clx-cart-01",
        "listingId": "lst-iphone15pm",
        "createdAt": "2026-12-13T08:10:00.000Z",
        "available": true,
        "listing": {
          "id": "lst-iphone15pm",
          "title": "iPhone 15 Pro Max 256GB - Titan tự nhiên",
          "price": 25900000,
          "condition": "LIKE_NEW",
          "allowExchange": true,
          "status": "ACTIVE",
          "seller": { "id": "usr-an", "fullName": "Nguyễn Văn An" }
        }
      }
    ],
    "totalCount": 1,
    "availableCount": 1,
    "totalAmount": 25900000
  }
}
```
* **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN` (tài khoản bị khóa).

### 2.2. `POST /api/cart`
* **Quyền:** Thành viên (`USER` / `SELLER`; chặn `ADMIN` với `403 FORBIDDEN`); kiểm tra `assertSameOrigin`.
* **Request Body (`application/json`):**
```json
{
  "listingId": "lst-iphone15pm"
}
```
* **Response `201 Created`:**
```json
{
  "data": {
    "item": {
      "id": "clx-cart-01",
      "listingId": "lst-iphone15pm",
      "available": true
    },
    "totalCount": 1
  }
}
```
* **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN` (sai Origin / `ADMIN` / tự lưu tin mình), `404 NOT_FOUND`, `409 CONFLICT` (tin chưa `ACTIVE` hoặc đã lưu trùng).

### 2.3. `DELETE /api/cart/[listingId]` & `DELETE /api/cart`
* **Quyền:** Đã đăng nhập; kiểm tra `assertSameOrigin`.
* **Query Parameters cho `DELETE /api/cart`:** `onlyUnavailable=true` (tùy chọn; chỉ xóa các tin không còn `ACTIVE`).
* **Response `200 OK`:**
  - `DELETE /api/cart/[listingId]`: `{ "data": { "listingId": "lst-iphone15pm", "totalCount": 0 } }`
  - `DELETE /api/cart`: `{ "data": { "deletedCount": 1, "totalCount": 0 } }`
* **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN` (sai Origin), `404 NOT_FOUND` (tin không nằm trong Tin đã lưu).

---

## 3. Nhóm Trò chuyện 1-1 (`UC-13` - `src/app/api/conversations/**`)

### 3.1. `GET /api/conversations`
* **Quyền:** Đã đăng nhập (`requireUser`).
* **Query Parameters:** `summary=1` (tùy chọn; chỉ trả `{ "data": { "totalUnread": 2 } }` phục vụ polling nhẹ trên Header).
* **Response `200 OK` (đầy đủ):**
```json
{
  "data": {
    "items": [
      {
        "id": "clx-conv-01",
        "listingId": "lst-iphone15pm",
        "buyerId": "usr-mua",
        "sellerId": "usr-an",
        "lastMessageAt": "2026-12-13T09:00:00.000Z",
        "otherUser": { "id": "usr-an", "fullName": "Nguyễn Văn An", "city": "Hà Nội" },
        "listing": { "id": "lst-iphone15pm", "title": "iPhone 15 Pro Max 256GB", "price": 25900000, "status": "ACTIVE" },
        "lastMessage": { "id": "clx-msg-01", "senderId": "usr-mua", "content": "Máy còn không bạn?", "isRead": false },
        "unreadCount": 1
      }
    ],
    "totalUnread": 1
  }
}
```

### 3.2. `POST /api/conversations`
* **Quyền:** Thành viên (`USER` / `SELLER`; chặn `ADMIN`); kiểm tra `assertSameOrigin`.
* **Request Body (`application/json`):**
```json
{
  "listingId": "lst-iphone15pm",
  "initialMessage": "Máy này còn bảo hành không bạn?"
}
```
* **Response `201 Created`:** Trả về `{ "data": { "conversation": { ... }, "messages": [ ... ] } }` (tạo mới hoặc mở lại hội thoại duy nhất theo `participantKey`).
* **Lỗi có thể trả:** `400 VALIDATION_ERROR` (thiếu `listingId` hoặc tự chat tin mình), `401 UNAUTHENTICATED`, `403 FORBIDDEN` (`ADMIN`, sai Origin hoặc người bán bị `LOCKED`), `404 NOT_FOUND`, `409 CONFLICT` (tin chưa `ACTIVE`).

### 3.3. `GET /api/conversations/[id]/messages` & `POST /api/conversations/[id]/messages`
* **Quyền:** Thành viên thuộc hội thoại (`buyerId` hoặc `sellerId`); riêng `POST` kiểm tra thêm `assertSameOrigin`, chặn `ADMIN` và chặn gửi tới đối tác đang `LOCKED`.
* **Request Body (`POST`, `application/json`):**
```json
{
  "content": "Hẹn xem máy chiều nay lúc 17h nhé.",
  "listingId": "lst-ipad-air"
}
```
* **Response:**
  - `GET` (`200 OK`): `{ "data": { "conversation": { ... }, "messages": [ /* tối đa 150 tin nhắn mới nhất theo thứ tự tăng dần */ ] } }`
  - `POST` (`201 Created`): `{ "data": { "id": "clx-msg-02", "conversationId": "clx-conv-01", "senderId": "usr-mua", "content": "...", "isRead": false, "listing": { "id": "lst-ipad-air", "title": "...", "price": 13500000, "thumbnail": "..." } } }`
* **Lỗi có thể trả:** `400 VALIDATION_ERROR` (nội dung rỗng hoặc `> 1000` ký tự), `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`.

### 3.4. `PATCH /api/conversations/[id]/read`
* **Quyền:** Thành viên thuộc hội thoại; kiểm tra `assertSameOrigin`.
* **Hành vi:** Đánh dấu `isRead = true` cho toàn bộ tin nhắn từ đối tác trong hội thoại và đồng bộ `isRead = true` cho các thông báo `NEW_CHAT_MESSAGE` tương ứng.
* **Response `200 OK`:** `{ "data": { "updatedCount": 2 } }`.

---

## 4. Nhóm Đánh giá uy tín (`UC-14` - `src/app/api/reviews/route.ts`)

### 4.1. `GET /api/reviews`
* **Quyền:** Công khai.
* **Query Parameters:** `userId` *(bắt buộc)*.
* **Response `200 OK`:**
```json
{
  "data": {
    "averageRating": 4.9,
    "totalCount": 12,
    "tagCounts": [
      { "tag": "Đúng mô tả", "count": 9 },
      { "tag": "Đúng hẹn", "count": 7 }
    ],
    "items": [
      {
        "id": "clx-rev-01",
        "transactionId": "clx-tx-01",
        "transactionType": "PURCHASE",
        "rating": 5,
        "tags": ["Đúng mô tả", "Giao tiếp thân thiện"],
        "comment": "Giao dịch suôn sẻ, máy đẹp.",
        "createdAt": "2026-12-13T09:15:00.000Z",
        "reviewerRole": "BUYER",
        "reviewer": { "id": "usr-mua", "fullName": "Phạm Minh Mua", "avatarUrl": null },
        "listing": { "id": "lst-iphone15pm", "title": "iPhone 15 Pro Max 256GB" }
      }
    ]
  }
}
```
* **Lỗi có thể trả:** `400 VALIDATION_ERROR` (thiếu `userId`).

### 4.2. `POST /api/reviews`
* **Quyền:** Thành viên tham gia giao dịch đã `COMPLETED`; kiểm tra `assertSameOrigin`.
* **Request Body (`application/json`):**
```json
{
  "transactionId": "clx-tx-01",
  "rating": 5,
  "tags": ["Đúng mô tả", "Giao tiếp thân thiện"],
  "comment": "Giao dịch suôn sẻ, máy đẹp."
}
```
* **Response `201 Created`:** Trả về `{ "data": ReviewItem }`.
* **Lỗi có thể trả:** `400 VALIDATION_ERROR` (`rating` không phải số nguyên `1..5`, `comment > 500` ký tự, thẻ không hợp lệ), `401 UNAUTHENTICATED`, `403 FORBIDDEN` (người ngoài giao dịch / sai Origin), `404 NOT_FOUND`, `409 CONFLICT` (giao dịch chưa `COMPLETED` hoặc đã đánh giá rồi).

---

## 5. Bảng mã lỗi nghiệp vụ phân hệ TV4

| Mã lỗi (`error.code`) | HTTP | Endpoint liên quan | Mô tả ngắn |
| :--- | :---: | :--- | :--- |
| `VALIDATION_ERROR` | `400` | `/api/cart`, `/api/conversations/**`, `/api/reviews` | Thiếu trường bắt buộc, tự chat tin mình, tin nhắn rỗng/`> 1000` ký tự, `rating` ngoài `1..5`, thiếu `userId` |
| `UNAUTHENTICATED` | `401` | `/api/cart/**`, `/api/conversations/**`, `POST /api/reviews` | Chưa đăng nhập hoặc cookie phiên JWT hết hạn |
| `FORBIDDEN` | `403` | `/api/cart/**`, `/api/conversations/**`, `POST /api/reviews` | Sai Origin (CSRF), `ADMIN` dùng tính năng thành viên, tự lưu tin mình, người ngoài hội thoại/giao dịch, đối tác bị `LOCKED` |
| `NOT_FOUND` | `404` | `/api/cart/**`, `/api/conversations/**`, `POST /api/reviews` | Tin đăng, mục đã lưu, hội thoại hoặc giao dịch không tồn tại |
| `CONFLICT` | `409` | `POST /api/cart`, `POST /api/conversations`, `POST /api/reviews` | Tin không ở trạng thái `ACTIVE`, lưu tin trùng (`P2002`), giao dịch chưa `COMPLETED`, đánh giá trùng 2 lần |
