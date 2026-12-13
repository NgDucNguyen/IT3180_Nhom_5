# 04. Hợp đồng API (REST API Contract)

Tài liệu quy định hợp đồng giao tiếp HTTP/REST giữa Frontend và Backend cho toàn bộ 26 Use Case (`UC-01` .. `UC-26`) của hệ thống **Elade**.

> **Lưu ý tích hợp nhóm:** Khung chuẩn, bảng tổng hợp toàn hệ thống, đặc tả chi tiết phân hệ **Catalog (`UC-05`, `UC-06` - TV2)**, danh sách endpoint phân hệ **Báo cáo & Quản trị (`UC-23`..`UC-26` - TV8)** và danh mục mã lỗi nghiệp vụ đã được tổng hợp đầy đủ tại đây. Các phân hệ còn lại sẵn sàng gộp thêm ví dụ payload chi tiết từ các tệp đóng góp `_api-tv*.md` của từng thành viên.

---

## 1. Quy ước chung (API Conventions)

- **Base URL (cục bộ):** `http://localhost:3000` (tiền tố API: `/api`; tệp ảnh tĩnh: `/uploads/listings/{uuid}.{ext}` và `/uploads/profiles/{kind}-{uuid}.{ext}`).
- **Định dạng dữ liệu:**
  - Mặc định `Content-Type: application/json; charset=utf-8`.
  - Riêng `POST /api/listings/upload` và `POST /api/auth/me/media` sử dụng `multipart/form-data`.
- **Xác thực & Chống CSRF:**
  - JWT ký HMAC-SHA256 lưu trong cookie `httpOnly`, `SameSite=Lax`.
  - Mọi endpoint ghi (`POST`, `PATCH`, `DELETE`) kiểm tra cùng nguồn gốc (`assertSameOrigin`).
- **Khuôn JSON chuẩn thống nhất (`src/lib/api-response.ts`):**

```json
// Thành công
{ "data": { } }

// Thất bại
{ "error": { "code": "VALIDATION_ERROR", "message": "Mô tả lỗi tiếng Việt rõ ràng" } }
```

- **Phân trang chuẩn:** Tham số `?page=1&limit=20` (giới hạn tối đa `limit = 100` qua `getPagination()`).
- **Bảng mã trạng thái HTTP sử dụng:**

| Mã HTTP | Mã `error.code` | Khi nào trả về |
| :--- | :--- | :--- |
| `200 OK` | - | Truy vấn, cập nhật, hủy, xóa, gộp, xác nhận, đăng xuất thành công |
| `201 Created` | - | Đăng ký, tạo danh mục/thương hiệu, tạo tin đăng, tải ảnh, gửi yêu cầu/đề nghị/báo cáo/đánh giá/tin nhắn thành công |
| `400 Bad Request` | `VALIDATION_ERROR` | Dữ liệu đầu vào sai định dạng, JSON hỏng, thiếu trường bắt buộc, vi phạm biên giá trị hoặc chứa emoji/URL không an toàn |
| `401 Unauthorized` | `UNAUTHENTICATED` | Chưa đăng nhập, thiếu cookie hoặc JWT hết hạn/không hợp lệ |
| `403 Forbidden` | `FORBIDDEN` | Sai vai trò, không phải chủ sở hữu, tài khoản bị khóa `LOCKED`, hoặc vi phạm Same-Origin CSRF |
| `404 Not Found` | `NOT_FOUND` | Không tìm thấy tài nguyên |
| `409 Conflict` | `CONFLICT` | Trùng dữ liệu (email/slug/báo cáo/đánh giá), xóa danh mục/thương hiệu còn tin đăng, vi phạm chuyển trạng thái State Machine hoặc xung đột đồng thời |
| `500 Internal Server Error` | `INTERNAL_ERROR` | Lỗi máy chủ không mong đợi |

---

## 2. Bảng tổng hợp Endpoint toàn hệ thống (`src/app/api/**`)

| Nhóm / Module | Method & Path | Mã UC | Quyền truy cập | Mô tả ngắn |
| :--- | :--- | :---: | :--- | :--- |
| `auth` (TV1) | `POST /api/auth/register` | `UC-01` | Công khai | Đăng ký tài khoản thành viên mới |
| `auth` (TV1) | `POST /api/auth/login` | `UC-02` | Công khai | Đăng nhập, cấp JWT `httpOnly cookie` |
| `auth` (TV1) | `POST /api/auth/logout` | `UC-02` | Đã đăng nhập / Công khai | Xóa cookie phiên đăng nhập |
| `auth` (TV1) | `GET /api/auth/me` | `UC-03` | Thành viên / Admin (`ACTIVE`) | Lấy thông tin hồ sơ người dùng hiện tại |
| `auth` (TV1) | `PATCH /api/auth/me` | `UC-03` | Thành viên / Admin (`ACTIVE`) | Cập nhật thông tin hồ sơ cá nhân |
| `auth` (TV1) | `POST /api/auth/me/media` | `UC-03` | Thành viên / Admin (`ACTIVE`) | Tải ảnh đại diện hoặc ảnh bìa (`multipart/form-data`) |
| `auth` (TV1) | `PATCH /api/auth/password` | `UC-04` | Thành viên / Admin (`ACTIVE`) | Đổi mật khẩu và làm mới phiên |
| `catalog` (TV2) | `GET /api/categories` | `UC-05` | Công khai | Lấy danh sách danh mục sắp xếp tiếng Việt kèm `listingCount` |
| `catalog` (TV2) | `POST /api/categories` | `UC-05` | `ADMIN` (`ACTIVE`) | Tạo mới danh mục thiết bị |
| `catalog` (TV2) | `PATCH /api/categories/[id]` | `UC-05` | `ADMIN` (`ACTIVE`) | Cập nhật danh mục thiết bị |
| `catalog` (TV2) | `DELETE /api/categories/[id]` | `UC-05` | `ADMIN` (`ACTIVE`) | Xóa danh mục rỗng chưa có tin đăng |
| `catalog` (TV2) | `POST /api/categories/[id]/merge` | `UC-05` | `ADMIN` (`ACTIVE`) | Gộp danh mục nguồn sang danh mục chuẩn đích |
| `catalog` (TV2) | `GET /api/brands` | `UC-06` | Công khai | Lấy danh sách thương hiệu sắp xếp tiếng Việt kèm `listingCount` |
| `catalog` (TV2) | `POST /api/brands` | `UC-06` | `ADMIN` (`ACTIVE`) | Tạo mới thương hiệu |
| `catalog` (TV2) | `PATCH /api/brands/[id]` | `UC-06` | `ADMIN` (`ACTIVE`) | Cập nhật thương hiệu |
| `catalog` (TV2) | `DELETE /api/brands/[id]` | `UC-06` | `ADMIN` (`ACTIVE`) | Xóa thương hiệu rỗng chưa có tin đăng |
| `catalog` (TV2) | `POST /api/brands/[id]/merge` | `UC-06` | `ADMIN` (`ACTIVE`) | Gộp thương hiệu nguồn sang thương hiệu chuẩn đích |
| `listing` (TV3) | `POST /api/listings/upload` | `UC-07` | Thành viên (`ACTIVE`) | Tải ảnh thiết bị (`<= 5` ảnh, `<= 5MB/ảnh`, kiểm tra magic bytes) |
| `listing` (TV3) | `POST /api/listings` | `UC-07` | Thành viên (`ACTIVE`) | Đăng tin mới kèm kiểm duyệt tự động Lớp 1 |
| `listing` (TV3) | `PATCH /api/listings/[id]` | `UC-08` | Chủ tin (`ACTIVE`) | Chỉnh sửa tin đăng (đưa về `PENDING` duyệt lại) |
| `listing` (TV3) | `PATCH /api/listings/[id]/hide` | `UC-09` | Chủ tin (`ACTIVE`) | Ẩn hoặc bỏ ẩn tin đăng (`ACTIVE <-> HIDDEN`) |
| `discovery` (TV4) | `GET /api/listings` | `UC-09`, `UC-10` | Công khai / Chủ tin (`mine=true`) | Tìm kiếm, lọc nâng cao hoặc lấy danh sách tin của tôi *(chi tiết tin đọc qua Server Query `getListingDetailById`)* |
| `cart` (TV4) | `GET /api/cart` | `UC-12` | Thành viên (`ACTIVE`) | Lấy danh sách Tin đã lưu (`/saved`) |
| `cart` (TV4) | `POST /api/cart` | `UC-12` | Thành viên (`ACTIVE`) | Lưu một tin đăng `ACTIVE` |
| `cart` (TV4) | `DELETE /api/cart` | `UC-12` | Thành viên (`ACTIVE`) | Xóa toàn bộ danh sách Tin đã lưu |
| `cart` (TV4) | `DELETE /api/cart/[listingId]` | `UC-12` | Thành viên (`ACTIVE`) | Bỏ lưu một tin đăng khỏi danh sách |
| `chat` (TV4) | `GET /api/conversations` | `UC-13` | Thành viên (`ACTIVE`) | Liệt kê hộp thư 1-1 và tổng số tin chưa đọc |
| `chat` (TV4) | `POST /api/conversations` | `UC-13` | Thành viên (`ACTIVE`) | Mở hoặc lấy lại cuộc hội thoại 1-1 duy nhất với đối tác |
| `chat` (TV4) | `GET /api/conversations/[id]/messages` | `UC-13` | Thành viên tham gia | Tải lịch sử tin nhắn của cuộc hội thoại |
| `chat` (TV4) | `POST /api/conversations/[id]/messages` | `UC-13` | Thành viên tham gia | Gửi tin nhắn mới (tùy chọn đính kèm `listingId`) |
| `chat` (TV4) | `PATCH /api/conversations/[id]/read` | `UC-13` | Thành viên tham gia | Đánh dấu đã đọc tin nhắn trong hội thoại |
| `review` (TV4) | `GET /api/reviews` | `UC-14` | Công khai | Lấy danh sách đánh giá sao theo `userId` |
| `review` (TV4) | `POST /api/reviews` | `UC-14` | Thành viên giao dịch | Gửi đánh giá `1..5` sao cho đối tác sau khi giao dịch `COMPLETED` |
| `purchase` (TV5) | `POST /api/purchase-requests` | `UC-15` | Thành viên (`ACTIVE`) | Gửi yêu cầu mua kèm giá đề nghị |
| `purchase` (TV5) | `GET /api/purchase-requests` | `UC-16`, `UC-18` | Thành viên (`ACTIVE`) | Xem danh sách yêu cầu mua đã gửi hoặc nhận được |
| `purchase` (TV5) | `PATCH /api/purchase-requests/[id]/cancel` | `UC-16` | Người gửi (`ACTIVE`) | Hủy yêu cầu mua đang `PENDING` |
| `notification` (TV5) | `GET /api/notifications` | `UC-17` | Đã đăng nhập (`ACTIVE`) | Lấy danh sách thông báo phân trang kèm `unreadCount` |
| `notification` (TV5) | `PATCH /api/notifications/[id]/read` | `UC-17` | Chủ thông báo | Đánh dấu 1 thông báo đã đọc |
| `notification` (TV5) | `PATCH /api/notifications/read-all` | `UC-17` | Đã đăng nhập (`ACTIVE`) | Đánh dấu tất cả thông báo là đã đọc |
| `transaction` (TV6) | `POST /api/purchase-requests/[id]/accept` | `UC-18` | Chủ tin (`ACTIVE`) | Chấp nhận yêu cầu mua, khóa tin & tạo giao dịch |
| `transaction` (TV6) | `POST /api/purchase-requests/[id]/reject` | `UC-18` | Chủ tin (`ACTIVE`) | Từ chối yêu cầu mua đang `PENDING` |
| `transaction` (TV6) | `GET /api/transactions` | `UC-19`, `UC-20` | Thành viên (`ACTIVE`) | Liệt kê giao dịch và tự động đối soát quá hạn |
| `transaction` (TV6) | `PATCH /api/transactions/[id]/confirm` | `UC-19` | Bên mua hoặc Bên bán | Xác nhận hoàn tất giao dịch 2 chiều |
| `transaction` (TV6) | `PATCH /api/transactions/[id]/cancel` | `UC-20` | Bên mua hoặc Bên bán | Hủy giao dịch đang xử lý và mở khóa thiết bị |
| `transaction` (TV6) | `POST /api/transactions/[id]/remind` | `UC-19` | Bên đã xác nhận | Nhắc đối tác xác nhận (giãn cách 12 giờ) |
| `transaction` (TV6) | `POST /api/transactions/[id]/dispute` *(quy hoạch)* | `UC-20` | Bên mua hoặc Bên bán | Báo tranh chấp giao dịch `IN_PROGRESS` sang `DISPUTED` để đóng băng timer |
| `exchange` (TV7) | `GET /api/exchange-offers` | `UC-21`, `UC-22` | Thành viên (`ACTIVE`) | Liệt kê đề nghị trao đổi gửi đi và nhận về |
| `exchange` (TV7) | `POST /api/exchange-offers` | `UC-21` | Thành viên (`ACTIVE`) | Gửi đề nghị trao đổi kèm thiết bị đem đổi và tiền bù |
| `exchange` (TV7) | `PATCH /api/exchange-offers/[id]/cancel` | `UC-21` | Người đề nghị (`ACTIVE`) | Hủy đề nghị trao đổi đang `PENDING` |
| `exchange` (TV7) | `PATCH /api/exchange-offers/[id]/accept` | `UC-22` | Người nhận (`ACTIVE`) | Chấp nhận trao đổi, khóa đồng thời 2 máy & sinh giao dịch |
| `exchange` (TV7) | `PATCH /api/exchange-offers/[id]/reject` | `UC-22` | Người nhận (`ACTIVE`) | Từ chối đề nghị trao đổi đang `PENDING` |
| `report` & `admin` (TV8) | `POST /api/reports` | `UC-23` | Thành viên (`ACTIVE`) | Gửi báo cáo vi phạm (kích hoạt Lớp 2 khi đủ 3 báo cáo) |
| `report` & `admin` (TV8) | `GET /api/reports` | `UC-24` | `ADMIN` (`ACTIVE`) | Liệt kê danh sách báo cáo vi phạm |
| `report` & `admin` (TV8) | `PATCH /api/reports/[id]` | `UC-24` | `ADMIN` (`ACTIVE`) | Xử lý hoặc bỏ qua báo cáo vi phạm |
| `report` & `admin` (TV8) | `GET /api/admin/listings` | `UC-24` | `ADMIN` (`ACTIVE`) | Liệt kê tin đăng phục vụ kiểm duyệt |
| `report` & `admin` (TV8) | `PATCH /api/admin/listings/[id]/approve` | `UC-24` | `ADMIN` (`ACTIVE`) | Duyệt tin chờ kiểm duyệt sang `ACTIVE` |
| `report` & `admin` (TV8) | `PATCH /api/admin/listings/[id]/reject` | `UC-24` | `ADMIN` (`ACTIVE`) | Từ chối hoặc gỡ tin vi phạm sang `REJECTED` |
| `report` & `admin` (TV8) | `GET /api/admin/users` | `UC-25` | `ADMIN` (`ACTIVE`) | Liệt kê tài khoản thành viên |
| `report` & `admin` (TV8) | `PATCH /api/admin/users/[id]/status` | `UC-25` | `ADMIN` (`ACTIVE`) | Khóa hoặc mở khóa tài khoản (tự ẩn tin & đóng đơn chờ khi khóa) |
| `report` & `admin` (TV8) | `PATCH /api/admin/transactions/[id]/cancel` | `UC-25` | `ADMIN` (`ACTIVE`) | Hủy cưỡng chế giao dịch treo (`IN_PROGRESS`) hoặc phân xử hủy tranh chấp (`DISPUTED`) |
| `report` & `admin` (TV8) | `PATCH /api/admin/transactions/[id]/complete` *(quy hoạch)* | `UC-25` | `ADMIN` (`ACTIVE`) | Phân xử chốt hoàn tất giao dịch tranh chấp (`DISPUTED -> COMPLETED`) |
| `report` & `admin` (TV8) | `GET /api/admin/stats` | `UC-26` | `ADMIN` (`ACTIVE`) | Thống kê số lượng tổng quan toàn sàn |
| `report` & `admin` (TV8) | `GET /api/admin/audit-logs` | `UC-26` | `ADMIN` (`ACTIVE`) | Truy vấn nhật ký thao tác kiểm duyệt Admin |
| `shop` *(Legacy)* | `GET /api/shops`, `GET /api/shops/[slug]`, `GET/PATCH /api/shop/me`, `POST /api/shop/upgrade`, `PATCH /api/admin/shops/[id]/verify` | *Legacy* | Tương thích ngược | API giữ tương thích ngược trước khi bỏ luồng nâng cấp Shop |

---

## 3. Nhóm Auth & Hồ sơ (`UC-01` .. `UC-04` - TV1)

- Danh sách endpoint: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/me`, `POST /api/auth/me/media`, `PATCH /api/auth/password`.
- Quy ước bảo mật chung: trả cookie `httpOnly`, `SameSite=Lax`; không bao giờ trả `passwordHash`; mọi endpoint ghi kiểm tra `assertSameOrigin`; kiểm tra lại trạng thái `ACTIVE` trong CSDL trên mỗi request.
- *(Chờ gộp đặc tả JSON chi tiết từ `_api-tv1-auth.md`.)*

---

## 4. Nhóm Danh mục & Thương hiệu (`UC-05` .. `UC-06` - TV2)

### 4.1. `GET /api/categories` (`UC-05`)
- **Quyền:** Công khai (`force-dynamic`).
- **Response `200 OK`:**
```json
{
  "data": [
    {
      "id": "clxcat01",
      "name": "Điện thoại",
      "slug": "dien-thoai",
      "description": "Điện thoại thông minh mới và đã qua sử dụng",
      "icon": "smartphone",
      "listingCount": 28
    }
  ]
}
```

### 4.2. `POST /api/categories` (`UC-05`)
- **Quyền:** `ADMIN` (`ACTIVE`), `assertSameOrigin`. Header phản hồi có `Cache-Control: no-store`.
- **Request Body (`application/json`):**
```json
{
  "name": "Máy ảnh kỹ thuật số",
  "slug": "may-anh-ky-thuat-so",
  "description": "Máy ảnh mirrorless, DSLR và ống kính",
  "icon": "camera"
}
```
- **Response `201 Created`:**
```json
{
  "data": {
    "id": "clxcat99",
    "name": "Máy ảnh kỹ thuật số",
    "slug": "may-anh-ky-thuat-so",
    "description": "Máy ảnh mirrorless, DSLR và ống kính",
    "icon": "camera",
    "listingCount": 0
  }
}
```
- **Lỗi có thể trả:** `400 VALIDATION_ERROR` (tên/slug sai, icon chứa emoji thô), `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `409 CONFLICT` (trùng `slug`).

### 4.3. `PATCH /api/categories/[id]` (`UC-05`)
- **Quyền:** `ADMIN` (`ACTIVE`), `assertSameOrigin`.
- **Request Body (`application/json`):** ít nhất 1 trong các trường `name`, `slug`, `description`, `icon`.
```json
{
  "name": "Máy ảnh chuyên nghiệp",
  "icon": "camera"
}
```
- **Response `200 OK`:** trả về đối tượng danh mục đã cập nhật kèm `listingCount`.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`.

### 4.4. `DELETE /api/categories/[id]` (`UC-05`)
- **Quyền:** `ADMIN` (`ACTIVE`), `assertSameOrigin`.
- **Response `200 OK`:**
```json
{
  "data": {
    "id": "clxcat99",
    "deleted": true
  }
}
```
- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT` (danh mục đang có `listingCount > 0`).

### 4.5. `POST /api/categories/[id]/merge` (`UC-05`)
- **Quyền:** `ADMIN` (`ACTIVE`), `assertSameOrigin`.
- **Request Body (`application/json`):**
```json
{
  "targetId": "clxcat01"
}
```
- **Response `200 OK`:** trả về đối tượng danh mục đích đã cộng dồn `listingCount` sau khi chuyển toàn bộ tin đăng và xóa danh mục nguồn.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR` (thiếu `targetId` hoặc `sourceId === targetId`), `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND` (không thấy nguồn hoặc đích).

### 4.6. `GET /api/brands` (`UC-06`)
- **Quyền:** Công khai (`force-dynamic`).
- **Response `200 OK`:**
```json
{
  "data": [
    {
      "id": "clxbrand01",
      "name": "Apple",
      "slug": "apple",
      "logoUrl": null,
      "listingCount": 34
    }
  ]
}
```

### 4.7. `POST /api/brands` & `PATCH /api/brands/[id]` (`UC-06`)
- **Quyền:** `ADMIN` (`ACTIVE`), `assertSameOrigin`.
- **Request Body (`POST`):**
```json
{
  "name": "Canon",
  "slug": "canon",
  "logoUrl": "/images/placeholder-device.svg"
}
```
- **Response:** `201 Created` (`POST`) / `200 OK` (`PATCH`) với `{ data: { id, name, slug, logoUrl, listingCount } }` và `Cache-Control: no-store`.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR` (bao gồm `logoUrl` dạng `javascript:...` hoặc `name` chứa emoji), `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`.

### 4.8. `DELETE /api/brands/[id]` & `POST /api/brands/[id]/merge` (`UC-06`)
- **Quyền:** `ADMIN` (`ACTIVE`), `assertSameOrigin`.
- **`DELETE` Response `200 OK`:** `{ "data": { "id": "...", "deleted": true } }` (trả `409 CONFLICT` nếu đang có tin đăng gắn với thương hiệu).
- **`POST .../merge` Request Body:** `{ "targetId": "clxbrand01" }`.
- **`POST .../merge` Response `200 OK`:** trả về thương hiệu đích đã cộng dồn `listingCount` và ghi `MERGE_BRAND` vào `admin_audit_logs`.

---

## 5. Nhóm Đăng tin & Quản lý tin bán (`UC-07` .. `UC-09` - TV3)

- Endpoint chính: `POST /api/listings/upload` (tải tối đa `5` ảnh, mỗi ảnh `<= 5MB`, JPG/PNG/WebP kiểm tra magic bytes), `POST /api/listings`, `PATCH /api/listings/[id]`, `PATCH /api/listings/[id]/hide`, và `GET /api/listings?mine=true`.
- *(Chờ gộp đặc tả JSON chi tiết từ `_api-tv3-listing.md`.)*

---

## 6. Nhóm Khám phá, So sánh, Tin đã lưu, Chat & Đánh giá (`UC-10` .. `UC-14` - TV4)

- Endpoint chính: `GET /api/listings`, `GET/POST/DELETE /api/cart`, `DELETE /api/cart/[listingId]`, `GET/POST /api/conversations`, `GET/POST /api/conversations/[id]/messages`, `PATCH /api/conversations/[id]/read`, `GET/POST /api/reviews`.
- Chi tiết tin đăng (`/listings/[id]`) và so sánh (`/compare`) sử dụng trực tiếp Server Component Query (`getListingDetailById()`, `getListingsForComparison()`).
- *(Chờ gộp đặc tả JSON chi tiết từ `_api-tv4-discovery-chat-review.md`.)*

---

## 7. Nhóm Yêu cầu mua & Thông báo (`UC-15` .. `UC-17` - TV5)

- Endpoint chính: `POST /api/purchase-requests`, `GET /api/purchase-requests`, `PATCH /api/purchase-requests/[id]/cancel`, `GET /api/notifications`, `PATCH /api/notifications/[id]/read`, `PATCH /api/notifications/read-all`.
- *(Chờ gộp đặc tả JSON chi tiết từ `_api-tv5-purchase-notification.md`.)*

---

## 8. Nhóm Xử lý đơn mua & Giao dịch 2 chiều (`UC-18` .. `UC-20` - TV6)

- Endpoint chính: `POST /api/purchase-requests/[id]/accept`, `POST /api/purchase-requests/[id]/reject`, `GET /api/transactions`, `PATCH /api/transactions/[id]/confirm`, `PATCH /api/transactions/[id]/cancel`, `POST /api/transactions/[id]/remind`.
- **Nền tảng Tranh chấp & Kết thúc giao dịch đã chuẩn hóa ở tầng Schema/Core (`TV2`):** hỗ trợ trạng thái `DISPUTED` (kèm `disputedAt`, `disputedById`, `disputeReason`), `resolutionType` (`MUTUAL_CONFIRMED`, `AUTO_COMPLETED`, `USER_CANCELLED`, `AUTO_CANCELLED`, `ADMIN_CANCELLED`, `ADMIN_COMPLETED`), `resolutionReason`, và endpoint quy hoạch `POST /api/transactions/[id]/dispute` (TV6) / `PATCH /api/admin/transactions/[id]/complete` (TV8).
- *(Chờ gộp đặc tả JSON chi tiết từ `_api-tv6-transaction.md`.)*

---

## 9. Nhóm Đề nghị Trao đổi (`UC-21` .. `UC-22` - TV7)

- Endpoint chính: `GET /api/exchange-offers`, `POST /api/exchange-offers`, `PATCH /api/exchange-offers/[id]/accept`, `PATCH /api/exchange-offers/[id]/reject`, `PATCH /api/exchange-offers/[id]/cancel`.
- *(Chờ gộp đặc tả JSON chi tiết từ `_api-tv7-exchange.md`.)*

---

## 10. Nhóm Báo cáo vi phạm & Quản trị Admin (`UC-23` .. `UC-26` - TV8)

*(Tích hợp từ tài liệu đóng góp [`_api-tv8-report-admin.md`](./_api-tv8-report-admin.md) của TV8.)*

| Method & Path | Mã UC | Quyền truy cập | Mô tả ngắn |
| --- | :---: | --- | --- |
| `POST /api/reports` | `UC-23` | Thành viên (`ACTIVE`) | Gửi báo cáo tin đăng vi phạm, kích hoạt hậu kiểm Lớp 2 khi đạt 3 báo cáo độc lập |
| `GET /api/reports` | `UC-24` | `ADMIN` (`ACTIVE`) | Liệt kê danh sách báo cáo vi phạm theo trạng thái |
| `PATCH /api/reports/[id]` | `UC-24` | `ADMIN` (`ACTIVE`) | Xử lý kết luận báo cáo vi phạm và ghi nhật ký kiểm duyệt |
| `GET /api/admin/listings` | `UC-24` | `ADMIN` (`ACTIVE`) | Liệt kê tin đăng phục vụ kiểm duyệt theo trạng thái |
| `PATCH /api/admin/listings/[id]/approve` | `UC-24` | `ADMIN` (`ACTIVE`) | Duyệt tin đăng chờ kiểm duyệt sang `ACTIVE` |
| `PATCH /api/admin/listings/[id]/reject` | `UC-24` | `ADMIN` (`ACTIVE`) | Từ chối hoặc gỡ tin đăng vi phạm sang `REJECTED` |
| `GET /api/admin/users` | `UC-25` | `ADMIN` (`ACTIVE`) | Liệt kê tài khoản thành viên và trạng thái hoạt động |
| `PATCH /api/admin/users/[id]/status` | `UC-25` | `ADMIN` (`ACTIVE`) | Khóa hoặc mở khóa tài khoản; khi khóa tự ẩn tin `ACTIVE` sang `HIDDEN` và đóng đơn chờ `PENDING` |
| `PATCH /api/admin/transactions/[id]/cancel` | `UC-25` | `ADMIN` (`ACTIVE`) | Hủy cưỡng chế giao dịch treo đang `IN_PROGRESS` |
| `GET /api/admin/stats` | `UC-26` | `ADMIN` (`ACTIVE`) | Thống kê số lượng tổng quan toàn sàn Elade |
| `GET /api/admin/audit-logs` | `UC-26` | `ADMIN` (`ACTIVE`) | Truy vấn nhật ký thao tác kiểm duyệt của Quản trị viên |

### Ví dụ trọng tâm: `PATCH /api/admin/users/[id]/status` (`UC-25`)
- **Request Body (`application/json`):**
```json
{
  "status": "LOCKED"
}
```
- **Response `200 OK`:**
```json
{
  "data": {
    "id": "clxuser01",
    "status": "LOCKED"
  }
}
```
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`.

---

## 11. Danh mục mã lỗi nghiệp vụ

| Mã lỗi (`error.code`) | HTTP | Endpoint liên quan | Mô tả ngắn |
| :--- | :---: | :--- | :--- |
| `VALIDATION_ERROR` | `400` | Tất cả endpoint có input/params | Body JSON hỏng, sai kiểu dữ liệu, vi phạm độ dài/giá trị biên, icon emoji thô, URL `javascript:`, gộp trùng `sourceId === targetId` |
| `UNAUTHENTICATED` | `401` | Mọi endpoint yêu cầu đăng nhập | Thiếu cookie phiên, JWT sai chữ ký hoặc hết hạn |
| `FORBIDDEN` | `403` | Các endpoint phân quyền & ghi dữ liệu | Sai vai trò (`USER` gọi `/api/admin/**` hoặc `/api/categories` ghi; `ADMIN` gửi đơn mua/báo cáo), không phải chủ sở hữu, tài khoản `LOCKED`, hoặc cross-site Origin CSRF |
| `NOT_FOUND` | `404` | Các endpoint `[id]` / chi tiết | Mã bản ghi không tồn tại hoặc Prisma `P2025` |
| `CONFLICT` | `409` | Tạo/xóa/giao dịch/trạng thái | Trùng email hoặc `slug` (`P2002`), xóa danh mục/thương hiệu còn tin đăng, gửi trùng báo cáo/yêu cầu/đánh giá, nhắc đối tác chưa đủ 12h, hoặc xung đột khóa tin đồng thời |
| `INTERNAL_ERROR` | `500` | Mọi endpoint | Lỗi hệ thống không mong đợi |
