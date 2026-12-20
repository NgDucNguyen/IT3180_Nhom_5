# 04. Hợp đồng API (REST API Contract)

Tài liệu quy định hợp đồng giao tiếp HTTP/REST giữa Frontend và Backend cho toàn bộ 26 Use Case (`UC-01` .. `UC-26`) thuộc 8 phân hệ của hệ thống **Elade**, đối chiếu trực tiếp với toàn bộ 59 Route Handlers trong `src/app/api/**` trên nhánh tích hợp V2 (`v2`, đóng băng `main` tại V1) và tổng hợp đầy đủ từ đóng góp của cả 8 thành viên (TV1 - TV8). Các tệp nháp `_api-tv*.md` đã được gộp xong và lưu trữ tại `docs/_archive-sprint3/api-drafts/` để bảo toàn liên kết truy vết.

---

## 1. Quy ước chung (API Conventions)

- **Base URL (cục bộ):** `http://localhost:3000` (tiền tố API: `/api`; tệp ảnh tĩnh: `/uploads/listings/{uuid}.{ext}` và `/uploads/profiles/{kind}-{uuid}.{ext}`).
- **Định dạng dữ liệu:**
  - Mặc định `Content-Type: application/json; charset=utf-8` (hoặc không yêu cầu body với các route thao tác theo `[id]` không có tham số phụ).
  - Riêng `POST /api/listings/upload` và `POST /api/auth/me/media` sử dụng `multipart/form-data`.
- **Xác thực & Chống CSRF:**
  - JWT ký HMAC-SHA256 (thời hạn tối đa 604.800 giây) lưu trong cookie `httpOnly`, `SameSite=Lax`, `Path=/` (tên cookie giữ tương thích tại `AUTH_COOKIE_NAME` trong `src/lib/auth.ts`).
  - Mọi endpoint ghi (`POST`, `PATCH`, `DELETE`) gọi `assertSameOrigin(request)` kiểm tra `Origin` / `Sec-Fetch-Site: cross-site`.
  - Mọi route cần đăng nhập đều xác minh JWT và truy vấn lại bản ghi `User` từ CSDL để bảo đảm `status === "ACTIVE"` tại thời điểm gọi.
  - Hai vai trò nghiệp vụ: Thành viên (`USER`, giữ tương thích ngược `SELLER`) và Quản trị viên (`ADMIN`); hệ thống không còn bước bắt buộc nâng cấp Shop.
- **Header Cache:** Các route riêng tư, phiên xác thực, quản trị và danh mục ghi trả `Cache-Control: no-store`.
- **Khuôn JSON chuẩn thống nhất (`src/lib/api-response.ts`):**

```json
// Thành công
{ "data": { } }

// Thất bại
{ "error": { "code": "VALIDATION_ERROR", "message": "Mô tả lỗi tiếng Việt rõ ràng" } }
```

- **Phân trang chuẩn:** Tham số `?page=1&limit=20` (giới hạn tối đa `limit = 100` qua `getPagination()`, riêng hộp thông báo mặc định `limit = 10` khi bỏ qua tham số).
- **Bảng mã trạng thái HTTP sử dụng:**

| Mã HTTP | Mã `error.code` | Khi nào trả về |
| :--- | :--- | :--- |
| `200 OK` | - | Truy vấn, cập nhật, hủy, xóa, gộp, xác nhận, phân xử, đăng xuất thành công |
| `201 Created` | - | Đăng ký, tạo danh mục/thương hiệu, tạo tin đăng, tải ảnh, mở hội thoại, gửi yêu cầu/đề nghị/báo cáo/đánh giá/tin nhắn thành công |
| `400 Bad Request` | `VALIDATION_ERROR` | Dữ liệu đầu vào sai định dạng, JSON hỏng, thiếu trường bắt buộc, vi phạm biên giá trị hoặc chứa emoji/URL không an toàn |
| `401 Unauthorized` | `UNAUTHENTICATED` | Chưa đăng nhập, thiếu cookie hoặc JWT hết hạn/không hợp lệ |
| `403 Forbidden` | `FORBIDDEN` | Sai vai trò, không phải chủ sở hữu, tài khoản bị khóa `LOCKED`, hoặc vi phạm Same-Origin CSRF |
| `404 Not Found` | `NOT_FOUND` | Không tìm thấy tài nguyên |
| `409 Conflict` | `CONFLICT` | Trùng dữ liệu (email/slug/tên hiển thị catalog/báo cáo/đánh giá/yêu cầu), xóa bản ghi còn ràng buộc, vi phạm chuyển trạng thái State Machine hoặc xung đột ghi đồng thời (`P2034`) |
| `429 Too Many Requests` | `RATE_LIMITED` | Vượt ngưỡng tần suất gọi API (áp dụng ở V2 cho đăng nhập/đăng ký, thao tác chống spam) |
| `500 Internal Server Error` | `INTERNAL_ERROR` | Lỗi máy chủ không mong đợi |
| `503 Service Unavailable` | `SERVICE_UNAVAILABLE` | Cơ sở dữ liệu tạm bận / hết thời gian chờ giao dịch (`P2028`) |

---

## 2. Bảng tổng hợp Endpoint toàn hệ thống (`src/app/api/**`)

| Nhóm / Module | Method & Path | Mã UC | Quyền truy cập | Mô tả ngắn |
| :--- | :--- | :---: | :--- | :--- |
| `auth` (TV1) | `POST /api/auth/register` | `UC-01` | Công khai | Đăng ký tài khoản thành viên mới và cấp cookie phiên |
| `auth` (TV1) | `POST /api/auth/login` | `UC-02` | Công khai | Đăng nhập, cấp JWT `httpOnly cookie` |
| `auth` (TV1) | `POST /api/auth/logout` | `UC-02` | Công khai | Xóa cookie phiên đăng nhập hiện tại |
| `auth` (TV1) | `GET /api/auth/me` | `UC-03` | Thành viên / Admin (`ACTIVE`) | Lấy thông tin hồ sơ người dùng hiện tại |
| `auth` (TV1) | `PATCH /api/auth/me` | `UC-03` | Thành viên / Admin (`ACTIVE`) | Cập nhật thông tin hồ sơ hoặc gỡ ảnh về mặc định |
| `auth` (TV1) | `POST /api/auth/me/media` | `UC-03` | Thành viên / Admin (`ACTIVE`) | Tải ảnh đại diện hoặc ảnh bìa (`multipart/form-data`) |
| `auth` (TV1) | `PATCH /api/auth/password` | `UC-04` | Thành viên / Admin (`ACTIVE`) | Đổi mật khẩu, tăng `tokenVersion` thu hồi mọi phiên và xóa cookie hiện tại |
| `auth` (TV1/TV5) | `POST /api/auth/logout-all` | `UC-04` | Thành viên / Admin (`ACTIVE`) | Tăng `tokenVersion` để đăng xuất trên toàn bộ thiết bị và xóa cookie hiện tại |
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
| `listing` (TV3) | `POST /api/listings/upload` | `UC-07` | Thành viên (`ACTIVE`, chặn `ADMIN`) | Tải ảnh thiết bị (`1..5` ảnh, `<= 5 MiB/ảnh`, kiểm tra magic bytes) |
| `listing` (TV3) | `POST /api/listings` | `UC-07` | Thành viên (`ACTIVE`, chặn `ADMIN`) | Đăng tin mới kèm kiểm duyệt tự động Lớp 1 |
| `listing` (TV3) | `GET /api/listings?mine=true` | `UC-09` | Chủ tin (`ACTIVE`) | Liệt kê tin cá nhân đủ 7 trạng thái phân trang |
| `listing` (TV3) | `PATCH /api/listings/[id]` | `UC-08` | Chủ tin (`ACTIVE`, chặn `ADMIN`) | Chỉnh sửa tin đăng (đưa về `PENDING`, từ chối đơn chờ, dọn ảnh thừa) |
| `listing` (TV3) | `PATCH /api/listings/[id]/hide` | `UC-09` | Chủ tin (`ACTIVE`, chặn `ADMIN`) | Ẩn hoặc bỏ ẩn tin đăng (`ACTIVE <-> HIDDEN`) |
| `listing` (TV3) | `DELETE /api/listings/[id]` | `UC-08` | Chủ tin (`ACTIVE`, chặn `ADMIN`) | Xóa vật lý tin `PENDING`/`HIDDEN`/`REJECTED` chưa có lịch sử liên quan |
| `listing` (TV2/TV3) | `POST /api/listings/[id]/relist` | `UC-09` | Chủ tin (`ACTIVE`, chặn `ADMIN`) | Đăng lại (nhân bản) tin `SOLD`/`EXCHANGED`/`REJECTED` qua tiền kiểm Lớp 1 |
| `listing` (TV2/TV3) | `POST /api/listings/[id]/bump` | `UC-09` | Chủ tin (`ACTIVE`, chặn `ADMIN`) | Đẩy tin `ACTIVE` lên đầu (cooldown `24h`, vượt ngưỡng trả `429`) |
| `discovery` (TV4) | `GET /api/listings` | `UC-10` | Công khai | Tìm kiếm, lọc nâng cao tin `ACTIVE` *(chi tiết tin dùng Server Query `getListingDetailById`)* |
| `discovery` (TV4) | `GET /api/listings/[id]/contact` | `UC-11` | Đã đăng nhập (`ACTIVE`) | Lấy số điện thoại liên hệ của người bán theo yêu cầu (tránh nhúng thô vào SSR) |
| `cart` (TV4) | `GET /api/cart` | `UC-12` | Thành viên (`ACTIVE`) | Lấy danh sách Tin đã lưu (`/saved`) |
| `cart` (TV4) | `POST /api/cart` | `UC-12` | Thành viên (`ACTIVE`, chặn `ADMIN`) | Lưu một tin đăng `ACTIVE` |
| `cart` (TV4) | `DELETE /api/cart` | `UC-12` | Thành viên (`ACTIVE`) | Xóa toàn bộ Tin đã lưu hoặc chỉ xóa tin hết bán (`onlyUnavailable=true`) |
| `cart` (TV4) | `DELETE /api/cart/[listingId]` | `UC-12` | Thành viên (`ACTIVE`) | Bỏ lưu một tin đăng khỏi danh sách |
| `chat` (TV4) | `GET /api/conversations` | `UC-13` | Thành viên (`ACTIVE`) | Liệt kê hộp thư 1-1 và tổng số tin chưa đọc (hoặc `?summary=1`) |
| `chat` (TV4) | `POST /api/conversations` | `UC-13` | Thành viên (`ACTIVE`, chặn `ADMIN`) | Mở hoặc lấy lại cuộc hội thoại 1-1 duy nhất với đối tác |
| `chat` (TV4) | `GET /api/conversations/[id]/messages` | `UC-13` | Thành viên tham gia | Tải chi tiết hội thoại và tối đa 150 tin nhắn mới nhất |
| `chat` (TV4) | `POST /api/conversations/[id]/messages` | `UC-13` | Thành viên tham gia (chặn `ADMIN`) | Gửi tin nhắn mới (tùy chọn đính kèm `listingId`) |
| `chat` (TV4) | `PATCH /api/conversations/[id]/read` | `UC-13` | Thành viên tham gia | Đánh dấu đã đọc tin nhắn và đồng bộ thông báo `NEW_CHAT_MESSAGE` |
| `review` (TV4) | `GET /api/reviews` | `UC-14` | Công khai | Lấy điểm sao trung bình (`aggregate`), phân bố thẻ và danh sách đánh giá theo `userId` |
| `review` (TV4) | `POST /api/reviews` | `UC-14` | Thành viên giao dịch | Gửi đánh giá `1..5` sao cho đối tác sau khi giao dịch `COMPLETED` |
| `purchase` (TV5) | `POST /api/purchase-requests` | `UC-15` | Thành viên (`ACTIVE`, chặn `ADMIN`) | Gửi yêu cầu mua kèm giá đề nghị (`0` = theo giá niêm yết) |
| `purchase` (TV5) | `GET /api/purchase-requests` | `UC-16`, `UC-18` | Thành viên (`ACTIVE`) | Xem hộp yêu cầu mua đã gửi (`box=sent`) hoặc nhận được (`box=received`) |
| `purchase` (TV5) | `PATCH /api/purchase-requests/[id]/cancel` | `UC-16` | Người gửi (`ACTIVE`) | Hủy yêu cầu mua đang `PENDING` |
| `notification` (TV5) | `GET /api/notifications` | `UC-17` | Đã đăng nhập (`ACTIVE`) | Lấy danh sách thông báo phân trang, lọc `unreadOnly`/`group` và đếm `unreadCount` |
| `notification` (TV5) | `PATCH /api/notifications/[id]/read` | `UC-17` | Chủ thông báo (`ACTIVE`) | Đánh dấu 1 thông báo đã đọc |
| `notification` (TV5) | `PATCH /api/notifications/read-all` | `UC-17` | Đã đăng nhập (`ACTIVE`) | Đánh dấu tất cả thông báo của mình là đã đọc |
| `transaction` (TV6) | `POST /api/purchase-requests/[id]/accept` | `UC-18` | Chủ tin (`ACTIVE`) | Chấp nhận yêu cầu mua, khóa tin, từ chối cạnh tranh & tạo giao dịch |
| `transaction` (TV6) | `POST /api/purchase-requests/[id]/reject` | `UC-18` | Chủ tin (`ACTIVE`) | Từ chối yêu cầu mua đang `PENDING` |
| `transaction` (TV6) | `GET /api/transactions` | `UC-19`, `UC-20` | Thành viên (`ACTIVE`) | Liệt kê giao dịch của bản thân và tự động đối soát quá hạn |
| `transaction` (TV6) | `PATCH /api/transactions/[id]/confirm` | `UC-19` | Bên mua hoặc Bên bán | Xác nhận hoàn tất giao dịch 2 chiều (`IN_PROGRESS`) |
| `transaction` (TV6) | `PATCH /api/transactions/[id]/cancel` | `UC-20` | Bên mua hoặc Bên bán | Hủy giao dịch `IN_PROGRESS` (bắt buộc lý do nếu đối tác đã xác nhận) |
| `transaction` (TV6) | `POST /api/transactions/[id]/remind` | `UC-19` | Bên mua hoặc Bên bán | Nhắc đối tác chưa xác nhận (giãn cách 12 giờ) |
| `transaction` (TV6) | `POST /api/transactions/[id]/dispute` | `UC-20` | Bên mua hoặc Bên bán | Báo tranh chấp giao dịch `IN_PROGRESS -> DISPUTED` và đóng băng bộ đếm |
| `exchange` (TV7) | `GET /api/exchange-offers` | `UC-21`, `UC-22` | Thành viên (`ACTIVE`, chặn `ADMIN`) | Liệt kê đề nghị trao đổi theo `box` kèm đối soát quá hạn 7 ngày |
| `exchange` (TV7) | `POST /api/exchange-offers` | `UC-21` | Thành viên (`ACTIVE`, chặn `ADMIN`) | Gửi đề nghị trao đổi kèm thiết bị đem đổi và tiền bù |
| `exchange` (TV7) | `PATCH /api/exchange-offers/[id]` | `UC-21` | Người đề nghị (`ACTIVE`) | Chỉnh sửa tiền bù / lời nhắn của đề nghị trao đổi đang `PENDING` |
| `exchange` (TV7) | `POST` / `PATCH /api/exchange-offers/[id]/cancel` | `UC-21` | Người đề nghị (`ACTIVE`) | Hủy đề nghị trao đổi đang `PENDING` (`PATCH` là alias tương thích) |
| `exchange` (TV7) | `POST` / `PATCH /api/exchange-offers/[id]/accept` | `UC-22` | Người nhận (`ACTIVE`) | Chấp nhận trao đổi, khóa đồng thời 2 máy & sinh giao dịch |
| `exchange` (TV7) | `POST` / `PATCH /api/exchange-offers/[id]/reject` | `UC-22` | Người nhận (`ACTIVE`) | Từ chối đề nghị trao đổi đang `PENDING` |
| `report` & `admin` (TV8) | `POST /api/reports` | `UC-23` | Thành viên (`ACTIVE`, chặn `ADMIN`) | Gửi báo cáo vi phạm (kích hoạt Lớp 2 khi đủ 3 báo cáo `PENDING`) |
| `report` & `admin` (TV8) | `GET /api/reports` | `UC-24` | `ADMIN` (`ACTIVE`) | Liệt kê danh sách báo cáo vi phạm |
| `report` & `admin` (TV8) | `PATCH /api/reports/[id]` | `UC-24` | `ADMIN` (`ACTIVE`) | Xử lý (`RESOLVED`) hoặc bỏ qua (`DISMISSED`) báo cáo vi phạm |
| `report` & `admin` (TV8) | `GET /api/admin/listings` | `UC-24` | `ADMIN` (`ACTIVE`) | Liệt kê tin đăng phục vụ kiểm duyệt |
| `report` & `admin` (TV8) | `PATCH /api/admin/listings/[id]/approve` | `UC-24` | `ADMIN` (`ACTIVE`) | Duyệt tin chờ kiểm duyệt sang `ACTIVE` |
| `report` & `admin` (TV8) | `PATCH /api/admin/listings/[id]/reject` | `UC-24` | `ADMIN` (`ACTIVE`) | Từ chối hoặc gỡ tin vi phạm sang `REJECTED` |
| `report` & `admin` (TV8) | `GET /api/admin/users` | `UC-25` | `ADMIN` (`ACTIVE`) | Liệt kê tài khoản thành viên |
| `report` & `admin` (TV8) | `PATCH /api/admin/users/[id]/status` | `UC-25` | `ADMIN` (`ACTIVE`) | Khóa hoặc mở khóa tài khoản (tự ẩn tin `ACTIVE` & đóng đơn chờ) |
| `report` & `admin` (TV8) | `PATCH /api/admin/transactions/[id]/cancel` | `UC-25` | `ADMIN` (`ACTIVE`) | Hủy cưỡng chế giao dịch `IN_PROGRESS` hoặc phân xử hủy `DISPUTED` |
| `report` & `admin` (TV8) | `PATCH /api/admin/transactions/[id]/complete` | `UC-25` | `ADMIN` (`ACTIVE`) | Phân xử chốt hoàn tất giao dịch tranh chấp (`DISPUTED -> COMPLETED`) |
| `report` & `admin` (TV8) | `GET /api/admin/stats` | `UC-26` | `ADMIN` (`ACTIVE`) | Thống kê số lượng tổng quan toàn sàn |
| `report` & `admin` (TV8) | `GET /api/admin/audit-logs` | `UC-26` | `ADMIN` (`ACTIVE`) | Truy vấn nhật ký thao tác kiểm duyệt Admin |
| `shop` *(Legacy)* | `GET /api/shops`, `GET /api/shops/[slug]`, `GET/PATCH /api/shop/me`, `POST /api/shop/upgrade`, `PATCH /api/admin/shops/[id]/verify` | *Legacy* | Tương thích ngược | Nhóm API giữ tương thích ngược trước khi bỏ luồng nâng cấp Shop |

---

## 3. Nhóm Auth & Hồ sơ (`UC-01` .. `UC-04` - TV1)

*(Tổng hợp từ [`_api-tv1-auth.md`](../_archive-sprint3/api-drafts/_api-tv1-auth.md) của TV1.)*

### 3.0. DTO hồ sơ dùng chung (`UserProfileDTO`)
Mọi endpoint hồ sơ dùng select cụ thể, không bao giờ trả `passwordHash`. Trường `shop` giữ nullable để tương thích ngược, không yêu cầu người dùng nâng cấp Shop:

```json
{
  "id": "cmexample01",
  "email": "an@example.test",
  "fullName": "Nguyễn Văn An",
  "phone": "0912345678",
  "city": "Hà Nội",
  "avatarUrl": null,
  "coverUrl": null,
  "role": "USER",
  "status": "ACTIVE",
  "createdAt": "2026-12-13T03:00:00.000Z",
  "updatedAt": "2026-12-13T03:00:00.000Z",
  "shop": null
}
```

### 3.1. `POST /api/auth/register` (`UC-01`)
- **Quyền:** Công khai, `assertSameOrigin`.
- **Request Body (`application/json`):**
```json
{
  "email": "an@example.test",
  "password": "MatKhauCu123",
  "fullName": "Nguyễn Văn An",
  "phone": "0912345678"
}
```
- **Quy tắc kiểm tra:** Email được trim và chuẩn hóa chữ thường (`<= 254` ký tự); mật khẩu tối thiểu 8 ký tự và tối đa 72 byte UTF-8; `fullName` sau trim từ `2..100` ký tự; `phone` tùy chọn; schema cấp `city` mặc định, server cố định `role = "USER"`, `status = "ACTIVE"`.
- **Response `201 Created`:** Trả `{ "data": UserProfileDTO }` kèm `Set-Cookie` phiên `httpOnly` và `Cache-Control: no-store`.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `403 FORBIDDEN` (cross-site), `409 CONFLICT` (email đã tồn tại), `429 RATE_LIMITED` (vượt giới hạn tần suất sliding-window), `500 INTERNAL_ERROR`.

### 3.2. `POST /api/auth/login` (`UC-02`)
- **Quyền:** Công khai, `assertSameOrigin`.
- **Request Body (`application/json`):**
```json
{
  "email": "an@example.test",
  "password": "MatKhauCu123"
}
```
- **Response `200 OK`:** Trả `{ "data": UserProfileDTO }` kèm `Set-Cookie` phiên `httpOnly` và `Cache-Control: no-store`.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED` (thông báo chung `"Email hoặc mật khẩu không đúng."`), `403 FORBIDDEN` (cross-site hoặc tài khoản `LOCKED` khi mật khẩu đúng), `429 RATE_LIMITED` (vượt giới hạn tần suất sliding-window), `500 INTERNAL_ERROR`.

### 3.3. `POST /api/auth/logout` (`UC-02`)
- **Quyền:** Công khai, `assertSameOrigin`. Không yêu cầu body; gọi lại được khi vắng cookie.
- **Response `200 OK`:** Đặt cookie rỗng (`Max-Age=0`), `Cache-Control: no-store` và `{ "data": { "message": "Đã đăng xuất." } }`.
- **Lỗi có thể trả:** `403 FORBIDDEN` (cross-site).

### 3.4. `GET /api/auth/me` (`UC-03`)
- **Quyền:** Có cookie phiên hợp lệ và `status === "ACTIVE"`.
- **Response `200 OK`:** Trả `{ "data": UserProfileDTO }` với `Cache-Control: no-store`.
- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN` (tài khoản `LOCKED`), `500 INTERNAL_ERROR`.

### 3.5. `PATCH /api/auth/me` (`UC-03`)
- **Quyền:** Phiên `ACTIVE`, `assertSameOrigin`.
- **Request Body (`application/json`):** Gửi ít nhất 1 trường trong `{ fullName, city, phone, avatarUrl, coverUrl }`.
```json
{
  "fullName": "Nguyễn Văn An",
  "city": "Đà Nẵng",
  "phone": null,
  "avatarUrl": null,
  "coverUrl": null
}
```
- **Quy tắc kiểm tra:** `fullName` (`2..100` ký tự), `city` (`2..60` ký tự); gửi `null` hoặc chuỗi rỗng cho `avatarUrl`/`coverUrl` để gỡ ảnh về mặc định (avatar chữ cái đầu / bìa gradient); URL ảnh chỉ nhận đường dẫn nội bộ `/` hoặc `http(s)` hợp lệ tối đa `2048` ký tự.
- **Response `200 OK`:** Trả `{ "data": UserProfileDTO }` sau khi lưu, `Cache-Control: no-store`.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `500 INTERNAL_ERROR`.

### 3.6. `POST /api/auth/me/media` (`UC-03`)
- **Quyền:** Phiên `ACTIVE`, `assertSameOrigin`.
- **Request Body (`multipart/form-data`):** `kind` (`avatar` hoặc `cover`) và `file` (`1 .. 5.242.880` byte, kiểm tra chữ ký đầu tệp JPEG/PNG/WebP khớp MIME).
- **Response `201 Created` (`Cache-Control: no-store`):**
```json
{
  "data": {
    "url": "/uploads/profiles/avatar-d8ad5373-6c48-4bd0-bd26-bbb8afcb4ace.png",
    "user": {
      "id": "cmexample01",
      "email": "an@example.test",
      "fullName": "Nguyễn Văn An",
      "phone": "0912345678",
      "city": "Hà Nội",
      "avatarUrl": "/uploads/profiles/avatar-d8ad5373-6c48-4bd0-bd26-bbb8afcb4ace.png",
      "coverUrl": null,
      "role": "USER",
      "status": "ACTIVE",
      "createdAt": "2026-12-13T03:00:00.000Z",
      "updatedAt": "2026-12-13T03:10:00.000Z",
      "shop": null
    }
  }
}
```
- **Lỗi có thể trả:** `400 VALIDATION_ERROR` (sai `kind`, kích thước hoặc magic bytes), `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND` (`P2025`), `500 INTERNAL_ERROR`.

### 3.7. `PATCH /api/auth/password` (`UC-04`)
- **Quyền:** Phiên `ACTIVE`, `assertSameOrigin`.
- **Request Body (`application/json`):**
```json
{
  "currentPassword": "MatKhauCu123",
  "newPassword": "MatKhauMoi123",
  "confirmPassword": "MatKhauMoi123"
}
```
- **Response `200 OK`:** Tăng `User.tokenVersion` (thu hồi mọi JWT cũ), xóa cookie phiên hiện tại, đặt `Cache-Control: no-store` và trả `{ "data": { "reloginRequired": true } }`.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED` (mật khẩu hiện tại sai hoặc thiếu phiên), `403 FORBIDDEN`, `409 CONFLICT` (trạng thái hoặc hash vừa thay đổi đồng thời), `500 INTERNAL_ERROR`.

### 3.8. `POST /api/auth/logout-all` (`UC-04`)
- **Quyền:** Phiên `ACTIVE`, `assertSameOrigin`. Không yêu cầu body.
- **Response `200 OK`:** Tăng `User.tokenVersion` lên `1` để vô hiệu hóa toàn bộ phiên JWT đang mở trên mọi thiết bị, xóa cookie phiên hiện tại, đặt `Cache-Control: no-store` và trả `{ "data": { "reloginRequired": true } }`.
- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN` (cross-site hoặc tài khoản `LOCKED`), `500 INTERNAL_ERROR`.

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

*(Tổng hợp từ [`_api-tv3-listing.md`](../_archive-sprint3/api-drafts/_api-tv3-listing.md) của TV3.)*

### 5.1. `POST /api/listings/upload` (`UC-07`)
- **Quyền:** `requireSeller` (`USER`/`SELLER` `ACTIVE`, chặn `ADMIN`), `assertSameOrigin`.
- **Request Body (`multipart/form-data`):** Trường lặp `files` / `file` (`1..5` ảnh/lần, `> 0` đến `5 MiB/ảnh`, kiểm tra MIME và magic bytes JPEG/PNG/WebP).
- **Response `201 Created` (`Cache-Control: no-store`):**
```json
{
  "data": {
    "urls": [
      "/uploads/listings/d8ad5373-6c48-4bd0-bd26-bbb8afcb4ace.png"
    ]
  }
}
```
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `500 INTERNAL_ERROR`.

### 5.2. `POST /api/listings` (`UC-07`)
- **Quyền:** `requireSeller` (`ACTIVE`), `assertSameOrigin`.
- **Request Body (`application/json`):** Có thể thay `categoryId` bằng `customCategoryName`, thay `brandId` bằng `customBrandName` (`2..60` ký tự chuẩn hóa theo validator TV2, không gán emoji icon).
```json
{
  "title": "Laptop 16 GB",
  "description": "Thiết bị hoạt động tốt, đầy đủ phụ kiện.",
  "price": 8500000,
  "condition": "GOOD",
  "categoryId": "clxcat02",
  "brandId": null,
  "specsJson": "{\"ram\":\"16 GB\",\"conditionDetail\":\"Trầy nhẹ viền\"}",
  "imagesJson": null,
  "allowExchange": false,
  "exchangePreference": null
}
```
- **Response `201 Created`:** Trả `{ "data": SellerListing }` kèm kết quả kiểm duyệt tự động Lớp 1 (`moderation: { decision: "AUTO_APPROVED" | "MANUAL_REVIEW", riskScore, reasons }`). Nếu `AUTO_APPROVED`, tạo luôn thông báo duyệt tự động trong cùng transaction.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `500 INTERNAL_ERROR`.

### 5.3. `GET /api/listings?mine=true` (`UC-09`)
- **Quyền:** `requireUser` (`ACTIVE`), chỉ trả tin thuộc `user.id` của phiên (nếu truyền `sellerId` phải trùng phiên).
- **Query Parameters:** `mine=true`, `page` (mặc định `1`), `limit` (mặc định `20`, tối đa `100`), `status` (tùy chọn trong 7 trạng thái).
- **Response `200 OK`:** Trả `{ "data": { "items": [...], "page": 1, "limit": 20, "total": 0 } }` với `Cache-Control: no-store`.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `500 INTERNAL_ERROR`.

### 5.4. `PATCH /api/listings/[id]` (`UC-08`)
- **Quyền:** `requireSeller` đúng chủ tin (`ACTIVE`), `assertSameOrigin`.
- **Request Body (`application/json`):** Ít nhất 1 trường nội dung cần sửa; khuyến nghị gửi `expectedUpdatedAt` (ISO UTC) để bảo vệ optimistic concurrency (`409` nếu tin vừa đổi).
```json
{
  "price": 9000000,
  "expectedUpdatedAt": "2026-12-13T10:00:00.000Z"
}
```
- **Xử lý:** Sửa tin `ACTIVE`/`HIDDEN` có thay đổi hoặc gửi lại tin `REJECTED` đều chuyển về `PENDING` và từ chối tự động mọi `PurchaseRequest`/`ExchangeOffer` đang `PENDING` kèm thông báo; ảnh upload cũ không còn tham chiếu được dọn sau commit (nếu lỗi I/O trả thêm `imageCleanupPending: true`).
- **Response `200 OK`:** `{ "data": SellerListing }`.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT` (đang `IN_TRANSACTION`/`SOLD`/`EXCHANGED` hoặc sai `expectedUpdatedAt`).

### 5.5. `PATCH /api/listings/[id]/hide` (`UC-09`)
- **Quyền:** `requireSeller` đúng chủ tin (`ACTIVE`), `assertSameOrigin`.
- **Request Body (`application/json`, tùy chọn):** `{ "expectedUpdatedAt": "2026-12-13T10:00:00.000Z" }`.
- **Xử lý:** Đổi qua lại chỉ `ACTIVE <-> HIDDEN`; khi chuyển `ACTIVE -> HIDDEN` tự động từ chối `PurchaseRequest`/`ExchangeOffer` đang `PENDING` và gửi thông báo trong cùng transaction.
- **Response `200 OK`:** `{ "data": SellerListing }`.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`.

### 5.6. `DELETE /api/listings/[id]` (`UC-08`)
- **Quyền:** `requireSeller` đúng chủ tin (`ACTIVE`), `assertSameOrigin`.
- **Request Body (`application/json`, tùy chọn):** `{ "expectedUpdatedAt": "2026-12-13T10:00:00.000Z" }` (hỗ trợ cả body rỗng `0-byte`).
- **Xử lý:** Chỉ cho xóa vật lý tin đang ở `PENDING`, `HIDDEN`, `REJECTED` chưa có `Transaction` (chính/phụ), `PurchaseRequest`, `ExchangeOffer`, `Report`, `Conversation` hay `Message`; dọn ảnh UUID upload không dùng chung sau commit.
- **Response `200 OK`:** `{ "data": { "id": "clxlist01" } }` (hoặc kèm `imageCleanupPending: true` nếu lỗi xóa tệp đĩa).
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`.

### 5.7. `POST /api/listings/[id]/relist` (`UC-09`)
- **Quyền:** `requireSeller` đúng chủ tin (`ACTIVE`), `assertSameOrigin`. Không yêu cầu body.
- **Xử lý:** Nhân bản tin đang ở trạng thái `SOLD`, `EXCHANGED` hoặc `REJECTED` thành tin mới và chạy lại tiền kiểm tự động Lớp 1 (`evaluateListingAutoModeration`).
- **Response `201 Created`:** `{ "data": SellerListing }` (kèm `moderation`).
- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT` (tin đang `ACTIVE`/`PENDING`/`HIDDEN`/`IN_TRANSACTION`).

### 5.8. `POST /api/listings/[id]/bump` (`UC-09`)
- **Quyền:** `requireSeller` đúng chủ tin (`ACTIVE`), `assertSameOrigin`. Không yêu cầu body.
- **Xử lý:** Đẩy tin `ACTIVE` bằng cách cập nhật `updatedAt`; giới hạn cooldown `24h` (`BUMP_COOLDOWN_MS`).
- **Response `200 OK`:** `{ "data": SellerListing }`.
- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT` (tin không `ACTIVE`), `429 RATE_LIMITED` (đã đẩy trong vòng `24h`).

---

## 6. Nhóm Khám phá, So sánh, Tin đã lưu, Chat & Đánh giá (`UC-10` .. `UC-14` - TV4)

*(Tổng hợp từ [`_api-tv4-discovery-chat-review.md`](../_archive-sprint3/api-drafts/_api-tv4-discovery-chat-review.md) của TV4. Các màn công khai `/`, `/listings`, `/listings/[id]`, `/compare`, `/users/[id]` nạp dữ liệu trực tiếp qua Server Components trong `src/features/discovery/queries.ts`.)*

### 6.1. `GET /api/listings` (nhánh công khai `UC-10`)
- **Quyền:** Công khai khi không truyền `mine=true`.
- **Query Parameters:** `q`, `categoryId`, `brandId`, `condition`, `minPrice`, `maxPrice`, `allowExchange`, `city`, `sort`, `page`, `limit`.
- **Response `200 OK`:** Trả danh sách tin `ACTIVE` phân trang theo định dạng `{ "data": { "items", "page", "limit", "total" } }`.

### 6.1b. `GET /api/listings/[id]/contact` (`UC-11`)
- **Quyền:** Đã đăng nhập (`requireUser`, `ACTIVE`).
- **Xử lý:** Trả số điện thoại đầy đủ của người bán theo yêu cầu (on-demand), tránh nhúng số điện thoại thô vào HTML SSR trang chi tiết. Cho phép chủ tin hoặc `ADMIN` xem mọi trạng thái; thành viên khác chỉ xem khi chủ tin `ACTIVE` và tin đang hiển thị công khai hoặc thuộc trạng thái giao dịch/đã bán/đã đổi.
- **Response `200 OK` (`Cache-Control: no-store`):** `{ "data": { "phone": "0912345678" } }` (hoặc `null`).
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`.

### 6.2. `GET /api/cart` (`UC-12`)
- **Quyền:** Đã đăng nhập (`requireUser`, `ACTIVE`).
- **Response `200 OK`:**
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
- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`.

### 6.3. `POST /api/cart` (`UC-12`)
- **Quyền:** Thành viên (`USER`/`SELLER`, chặn `ADMIN`), `assertSameOrigin`.
- **Request Body (`application/json`):** `{ "listingId": "lst-iphone15pm" }`.
- **Response `201 Created`:**
```json
{
  "data": {
    "item": { "id": "clx-cart-01", "listingId": "lst-iphone15pm", "available": true },
    "totalCount": 1
  }
}
```
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN` (`ADMIN` hoặc tự lưu tin mình), `404 NOT_FOUND`, `409 CONFLICT` (tin chưa `ACTIVE` hoặc đã lưu trùng).

### 6.4. `DELETE /api/cart/[listingId]` & `DELETE /api/cart` (`UC-12`)
- **Quyền:** Đã đăng nhập (`ACTIVE`), `assertSameOrigin`.
- **Query Parameters cho `DELETE /api/cart`:** `onlyUnavailable=true` (tùy chọn; chỉ gỡ các tin không còn `ACTIVE`).
- **Response `200 OK`:** `{ "data": { "listingId": "lst-iphone15pm", "totalCount": 0 } }` hoặc `{ "data": { "deletedCount": 1, "totalCount": 0 } }`.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`.

### 6.5. `GET /api/conversations` (`UC-13`)
- **Quyền:** Đã đăng nhập (`ACTIVE`).
- **Query Parameters:** `summary=1` (tùy chọn; chỉ trả `{ "data": { "totalUnread": 2 } }` cho polling nhẹ trên Navbar).
- **Response `200 OK` (đầy đủ):**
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

### 6.6. `POST /api/conversations` (`UC-13`)
- **Quyền:** Thành viên (`USER`/`SELLER`, chặn `ADMIN`), `assertSameOrigin`.
- **Request Body (`application/json`):** `{ "listingId": "lst-iphone15pm", "initialMessage": "Máy này còn bảo hành không bạn?" }`.
- **Response `201 Created`:** `{ "data": { "conversation": { ... }, "messages": [ ... ] } }` (tạo mới hoặc mở lại hội thoại duy nhất theo `participantKey`).
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN` (`ADMIN` hoặc chủ tin bị `LOCKED`), `404 NOT_FOUND`, `409 CONFLICT` (tin chưa `ACTIVE`).

### 6.7. `GET /api/conversations/[id]/messages`, `POST .../messages` & `PATCH .../read` (`UC-13`)
- **Quyền:** Thành viên thuộc hội thoại (`buyerId` hoặc `sellerId`); riêng `POST` chặn `ADMIN`, chặn đối tác `LOCKED` và kiểm tra `assertSameOrigin`.
- **`GET .../messages` Response `200 OK`:** Hỗ trợ phân trang con trỏ `?before=<messageId>&limit=50`; trả `{ "data": { "conversation": { ... }, "messages": [ ... ], "hasMore": false, "nextCursor": null } }` theo thứ tự thời gian tăng dần.
- **`POST .../messages` Request Body:** `{ "content": "Hẹn xem máy chiều nay lúc 17h nhé.", "listingId": "lst-ipad-air" }` (`content` từ `1..1000` ký tự; `listingId` tùy chọn để gắn thẻ sản phẩm).
- **`POST .../messages` Response `201 Created`:** Trả tin nhắn vừa tạo kèm tóm tắt `listing` nếu có.
- **`PATCH .../read` Response `200 OK`:** Đánh dấu `isRead = true` cho tin nhắn đối tác và đồng bộ thông báo `NEW_CHAT_MESSAGE`, trả `{ "data": { "updatedCount": 2 } }`.

### 6.8. `GET /api/reviews` & `POST /api/reviews` (`UC-14`)
- **`GET /api/reviews`:** Công khai, bắt buộc query `?userId=...`; hỗ trợ phân trang an toàn `?page=1&limit=50` qua `parseSafePagination`. Trả `200 OK` với `averageRating` (tính qua `prisma.review.aggregate`), `totalCount`, `tagCounts` và danh sách đánh giá theo trang kèm `reviewerRole` (`Cache-Control: no-store`).
- **`POST /api/reviews`:** Thành viên tham gia giao dịch đã `COMPLETED` (chặn `ADMIN`), `assertSameOrigin`.
- **Request Body (`POST`):**
```json
{
  "transactionId": "clx-tx-01",
  "rating": 5,
  "tags": ["Đúng mô tả", "Giao tiếp thân thiện"],
  "comment": "Giao dịch suôn sẻ, máy đẹp."
}
```
- **Response `201 Created`:** `{ "data": ReviewItem }`.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR` (`rating` ngoài `1..5`, `comment > 500` ký tự, thẻ không hợp lệ), `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT` (giao dịch chưa `COMPLETED` hoặc đã đánh giá rồi).

---

## 7. Nhóm Yêu cầu mua & Thông báo (`UC-15` .. `UC-17` - TV5)

*(Tổng hợp từ [`_api-tv5-purchase-notification.md`](../_archive-sprint3/api-drafts/_api-tv5-purchase-notification.md) của TV5.)*

### 7.1. `POST /api/purchase-requests` (`UC-15`)
- **Quyền:** Thành viên `ACTIVE` (`USER`/`SELLER`, chặn `ADMIN`), `assertSameOrigin`.
- **Request Body (`application/json`):** `offeredPrice === 0` hiểu là đồng ý theo giá niêm yết (`0 .. 2.147.483.647`). `message` tối đa `500` ký tự (tùy chọn).
```json
{
  "listingId": "listing-demo-id",
  "offeredPrice": 0,
  "message": "Có thể xem thiết bị tối nay không?"
}
```
- **Xử lý:** Sử dụng hàng đợi ghi cục bộ + transaction SQLite `Serializable`; tự động đối soát yêu cầu `PENDING` của cùng cặp đã quá 7 ngày sang `CANCELLED` trước khi kiểm tra trùng; chặn tự gửi cho tin của mình và phát `PURCHASE_REQUEST_RECEIVED` (gộp trong cửa sổ 60 giây).
- **Response `201 Created`:** Trả `{ "data": PurchaseRequestDTO }` với `Cache-Control: no-store`.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT` (tin không `ACTIVE` hoặc đã có yêu cầu `PENDING` còn hạn).

### 7.2. `GET /api/purchase-requests` (`UC-16`)
- **Quyền:** Tài khoản `ACTIVE`. Tự động chạy lazy reconcile cho các yêu cầu `PENDING` đủ 7 ngày trước khi trả danh sách.
- **Query Parameters:** `box` (`sent` mặc định hoặc `received`), `status` (`PENDING | ACCEPTED | REJECTED | CANCELLED`), `page` (mặc định `1`), `limit` (mặc định `20`, tối đa `100`).
- **Response `200 OK` (`Cache-Control: no-store`):** Cả `box=sent` và `box=received` đều trả định dạng phân trang chuẩn `{ "data": { "items": [PurchaseRequestDTO], "page": 1, "limit": 20, "total": 1 } }` (ẩn `buyer.phone` khi trạng thái là `PENDING`/`REJECTED`).
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `409 CONFLICT`, `500 INTERNAL_ERROR`.

### 7.3. `PATCH /api/purchase-requests/[id]/cancel` (`UC-16`)
- **Quyền:** Người gửi (`buyerId`) đang `ACTIVE`, `assertSameOrigin`. Không yêu cầu body.
- **Xử lý:** Chuyển `PENDING -> CANCELLED` bằng cập nhật có điều kiện (`updateMany`), phát `PURCHASE_REQUEST_CANCELLED` cho người bán trong cùng transaction. Gọi lại lần 2 trả `409 CONFLICT`.
- **Response `200 OK`:** `{ "data": PurchaseRequestDTO }` với `status: "CANCELLED"`.
- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`.

### 7.4. `GET /api/notifications` (`UC-17`)
- **Quyền:** Đã đăng nhập `ACTIVE` (bao gồm `ADMIN`).
- **Query Parameters:** `page` (mặc định `1`), `limit` (mặc định `10`), `unreadOnly` (`true`/`false`), `group` (`purchase` | `exchange` | `chat` | `moderation`).
- **Ánh xạ 18 `NOTIFICATION_TYPE` theo `group`:**
  - `purchase`: `PURCHASE_REQUEST_RECEIVED`, `PURCHASE_REQUEST_ACCEPTED`, `PURCHASE_REQUEST_REJECTED`, `PURCHASE_REQUEST_CANCELLED`, `TRANSACTION_CONFIRMED_BY_PARTNER`, `TRANSACTION_COMPLETED`, `TRANSACTION_CANCELLED`, `REVIEW_RECEIVED`.
  - `exchange`: `EXCHANGE_OFFER_RECEIVED`, `EXCHANGE_OFFER_ACCEPTED`, `EXCHANGE_OFFER_REJECTED`, `EXCHANGE_OFFER_CANCELLED`.
  - `chat`: `NEW_CHAT_MESSAGE`.
  - `moderation`: `LISTING_APPROVED`, `LISTING_REJECTED`, `REPORT_RESOLVED`, `ACCOUNT_STATUS_CHANGED`, `SHOP_VERIFICATION_CHANGED`.
- **Response `200 OK`:**
```json
{
  "data": {
    "items": [
      {
        "id": "notification-demo-id",
        "type": "PURCHASE_REQUEST_RECEIVED",
        "title": "Có yêu cầu mua mới",
        "message": "Người mua gửi yêu cầu mua iPad Air.",
        "link": "/transactions",
        "isRead": false,
        "createdAt": "2026-12-13T10:00:00.000Z"
      }
    ],
    "unreadCount": 3,
    "page": 1,
    "limit": 10,
    "total": 1
  }
}
```
- **Ghi chú an toàn điều hướng:** Chuẩn hóa `link` nội bộ hợp lệ và tự đổi link `/listings/[id]` đã bị xóa thành `/listings`.

### 7.5. `PATCH /api/notifications/[id]/read` & `PATCH /api/notifications/read-all` (`UC-17`)
- **Quyền:** Chủ thông báo (`ACTIVE`), `assertSameOrigin`. Không yêu cầu body.
- **`PATCH .../[id]/read` Response `200 OK` (idempotent):** `{ "data": { "id": "notification-demo-id", "isRead": true } }`.
- **`PATCH .../read-all` Response `200 OK`:** `{ "data": { "updatedCount": 3 } }`.
- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND` (khi `[id]` không tồn tại).

---

## 8. Nhóm Xử lý đơn mua & Giao dịch 2 chiều (`UC-18` .. `UC-20` - TV6)

*(Tổng hợp từ [`_api-tv6-transaction.md`](../_archive-sprint3/api-drafts/_api-tv6-transaction.md) của TV6 và nền tảng tranh chấp `DISPUTED`.)*

### 8.1. `POST /api/purchase-requests/[id]/accept` (`UC-18`)
- **Quyền:** Chủ tin (`sellerId`) đang `ACTIVE`, `assertSameOrigin`. Không yêu cầu body.
- **Xử lý:** Trong cùng `$transaction`: chỉ nhận request `PENDING` trên listing `ACTIVE`; khóa tin `ACTIVE -> IN_TRANSACTION`, chuyển request được chọn thành `ACCEPTED`, tạo `Transaction (type = PURCHASE, status = IN_PROGRESS)`, đồng thời từ chối toàn bộ `PurchaseRequest` cạnh tranh và mọi `ExchangeOffer PENDING` có tin này ở `targetListingId` hoặc `offeredListingId` kèm thông báo.
- **Response `201 Created`:** `{ "data": TransactionDTO }`.
- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`.

### 8.2. `POST /api/purchase-requests/[id]/reject` (`UC-18`)
- **Quyền:** Chủ tin (`sellerId`) đang `ACTIVE`, `assertSameOrigin`. Không yêu cầu body.
- **Response `200 OK`:** `{ "data": { "id": "clx-purchase-request", "status": "REJECTED" } }`.
- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`.

### 8.3. `GET /api/transactions` (`UC-19`, `UC-20`)
- **Quyền:** Thành viên đang `ACTIVE`; chỉ trả các giao dịch mà người dùng là `buyerId` hoặc `sellerId`.
- **Query Parameters:** `role` (`all` | `buyer` | `seller`), `type` (`PURCHASE` | `EXCHANGE`), `status` (`IN_PROGRESS` | `DISPUTED` | `COMPLETED` | `CANCELLED`). Giá trị `type`/`status` sai trả `400`.
- **Xử lý:** Chạy `reconcileExpiredTransactions()` trước khi liệt kê (tự hủy sau 7 ngày khi cả 2 bên chưa xác nhận -> `AUTO_CANCELLED`; tự hoàn tất sau 72 giờ kể từ `firstConfirmedAt` khi 1 bên đã xác nhận -> `AUTO_COMPLETED`; bỏ qua hoàn toàn các giao dịch đang `DISPUTED`).
- **Response `200 OK`:** Trả mảng `{ "data": [TransactionDTO] }` với `Cache-Control: no-store`.

### 8.4. `PATCH /api/transactions/[id]/confirm` (`UC-19`)
- **Quyền:** Bên mua hoặc Bên bán của `Transaction` đang `IN_PROGRESS`, `assertSameOrigin`. Không yêu cầu body.
- **Xử lý:** Bật cờ xác nhận của bên gọi (`buyerConfirmed`/`sellerConfirmed`); lần xác nhận đầu tiên đặt `firstConfirmedAt` và thông báo đối tác; khi đủ 2 cờ thì chuyển `Transaction -> COMPLETED` (`resolutionType = "MUTUAL_CONFIRMED"`, `completedAt = now`), chốt tin chính/phụ sang `SOLD` hoặc `EXCHANGED` và thông báo hai bên.
- **Response `200 OK`:** `{ "data": TransactionDTO }`.
- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT` (đã `DISPUTED` hoặc kết thúc).

### 8.5. `PATCH /api/transactions/[id]/cancel` (`UC-20`)
- **Quyền:** Bên mua hoặc Bên bán của `Transaction` đang `IN_PROGRESS`, `assertSameOrigin`.
- **Request Body (`application/json`):** `{ "reason": "Đối tác chưa bàn giao thiết bị" }`. `reason` tùy chọn nếu đối tác chưa xác nhận, **bắt buộc** (`1..500` ký tự sau trim) nếu đối tác đã bấm xác nhận trước.
- **Xử lý:** Chuyển `IN_PROGRESS -> CANCELLED`, ghi `resolutionType = "USER_CANCELLED"` và `resolutionReason`, mở lại tin chính/phụ về `ACTIVE`, phát thông báo cho đối tác.
- **Response `200 OK`:** `{ "data": TransactionDTO }`.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`.

### 8.6. `POST /api/transactions/[id]/remind` (`UC-19`)
- **Quyền:** Bên mua hoặc Bên bán của `Transaction` đang `IN_PROGRESS` đã xác nhận trước, `assertSameOrigin`. Không yêu cầu body.
- **Xử lý:** Kiểm tra đối tác chưa xác nhận và `lastRemindedAt` rỗng hoặc đã qua `>= 12 giờ`; cập nhật `lastRemindedAt` và gửi thông báo nhắc.
- **Response `200 OK`:** `{ "data": TransactionDTO }`.
- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT` (chưa hết cooldown 12h, đối tác đã xác nhận hoặc giao dịch không còn `IN_PROGRESS`).

### 8.7. `POST /api/transactions/[id]/dispute` (`UC-20`)
- **Quyền:** Bên mua hoặc Bên bán của `Transaction` đang `IN_PROGRESS`, `assertSameOrigin`.
- **Request Body (`application/json`):**
```json
{
  "reason": "Thiết bị nhận được không đúng mô tả"
}
```
- **Xử lý:** Bắt buộc `reason` (`1..500` ký tự sau trim); chuyển nguyên tử `IN_PROGRESS -> DISPUTED`, ghi `disputedAt`, `disputedById`, `disputeReason`, gửi thông báo cho đối tác và đóng băng toàn bộ thao tác thành viên + bộ đếm tự hủy 7 ngày / tự hoàn tất 72 giờ cho tới khi Admin phân xử qua `/api/admin/transactions/[id]/cancel` hoặc `/complete`.
- **Response `200 OK`:** `{ "data": TransactionDTO }` (`status: "DISPUTED"`).
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`.

---

## 9. Nhóm Đề nghị Trao đổi (`UC-21` .. `UC-22` - TV7)

*(Tổng hợp từ [`_api-tv7-exchange.md`](../_archive-sprint3/api-drafts/_api-tv7-exchange.md) của TV7.)*

### 9.1. `GET /api/exchange-offers` (`UC-21`, `UC-22`)
- **Quyền:** Thành viên `ACTIVE` (chặn `ADMIN`). Tự động đối soát các đề nghị `PENDING` quá hạn `7 x 24 giờ` sang `CANCELLED` trước khi truy vấn.
- **Query Parameters:** `box` (`sent` mặc định | `received` | `all`), `page`, `limit`, `includeOwn` (`"true"` để kèm danh sách máy `ACTIVE` của bản thân phục vụ form chọn máy đem đổi).
- **Response `200 OK` (`Cache-Control: no-store`):**
```json
{
  "data": {
    "items": [],
    "page": 1,
    "limit": 20,
    "total": 0,
    "offers": [],
    "ownListings": [
      { "id": "c-demo-y", "title": "Laptop đem đổi", "price": 10000000, "condition": "GOOD" }
    ]
  }
}
```
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `409 CONFLICT`, `500 INTERNAL_ERROR`.

### 9.2. `POST /api/exchange-offers` (`UC-21`)
- **Quyền:** Thành viên `ACTIVE` (chặn `ADMIN`), `assertSameOrigin`.
- **Request Body (`application/json`):** `cashTopUp` là số nguyên VND `0 .. 2.147.483.647` luôn hiểu theo chiều bên đề nghị bù thêm cho chủ máy mục tiêu; `message` tùy chọn `<= 500` ký tự.
```json
{
  "targetListingId": "c-demo-x",
  "offeredListingId": "c-demo-y",
  "cashTopUp": 100000,
  "message": "Đổi kèm phụ kiện gốc"
}
```
- **Quy tắc:** Máy mục tiêu (`targetListingId`) phải `ACTIVE` và `allowExchange = true`; máy đem đổi (`offeredListingId`) thuộc người gửi và `ACTIVE`; không cho trùng cặp X/Y còn `PENDING` theo cả 2 chiều; mỗi máy đem đổi có tối đa `5` đề nghị `PENDING` cùng lúc.
- **Response `201 Created`:** Trả `{ "data": ExchangeOfferDTO }` kèm thông báo `EXCHANGE_OFFER_RECEIVED` cho chủ máy mục tiêu trong cùng transaction.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`.

### 9.3. `POST` / `PATCH /api/exchange-offers/[id]/accept` (`UC-22`)
- **Quyền:** Người nhận đề nghị (`receiverId`) vẫn là chủ máy mục tiêu, cả 2 máy đang `ACTIVE`, `assertSameOrigin`. Không yêu cầu body (`POST` là hợp đồng chính, `PATCH` là alias tương thích).
- **Xử lý:** Trong cùng `$transaction`: khóa đồng thời cả `targetListingId` và `offeredListingId` sang `IN_TRANSACTION` (`count === 1` mỗi tin); chuyển đề nghị sang `ACCEPTED`; từ chối toàn bộ `ExchangeOffer` và `PurchaseRequest` `PENDING` cạnh tranh ở cả 2 tin; tạo `Transaction (type = EXCHANGE, status = IN_PROGRESS)` và gửi thông báo.
- **Response `200 OK`:**
```json
{
  "data": {
    "id": "c-demo-transaction",
    "status": "IN_PROGRESS",
    "type": "EXCHANGE",
    "listingId": "c-demo-x",
    "secondaryListingId": "c-demo-y",
    "exchangeOfferId": "c-demo-offer",
    "buyerId": "c-demo-b",
    "sellerId": "c-demo-a"
  }
}
```
- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT` (đề nghị hết hạn/đã xử lý hoặc một trong hai máy vừa bị khóa trước).

### 9.4. `POST` / `PATCH /api/exchange-offers/[id]/reject` & `/cancel` (`UC-21`, `UC-22`)
- **Quyền:** `/reject` chỉ dành cho `receiverId`; `/cancel` chỉ dành cho `proposerId`; đều kiểm tra `ACTIVE` và `assertSameOrigin`. Không yêu cầu body.
- **Response `200 OK`:** Trả `{ "data": ExchangeOfferDTO }` với `status: "REJECTED"` hoặc `"CANCELLED"` và gửi thông báo tương ứng trong cùng transaction.
- **Lỗi có thể trả:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`.

### 9.5. `PATCH /api/exchange-offers/[id]` (`UC-21`)
- **Quyền:** Người đề nghị (`proposerId`) đang `ACTIVE` (chặn `ADMIN`), `assertSameOrigin`.
- **Request Body (`application/json`):** Cập nhật `cashTopUp` và/hoặc `message` của đề nghị `PENDING` còn hạn (không gia hạn TTL `7 ngày`); kiểm tra lại điều kiện `ACTIVE` và `allowExchange` của cả 2 thiết bị.
- **Response `200 OK` (`Cache-Control: no-store`):** Trả `{ "data": ExchangeOfferDTO }` kèm thông báo `EXCHANGE_OFFER_RECEIVED` cho người nhận trong cùng transaction khi có thay đổi.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`.

---

## 10. Nhóm Báo cáo vi phạm & Quản trị Admin (`UC-23` .. `UC-26` - TV8)

*(Tổng hợp từ [`_api-tv8-report-admin.md`](../_archive-sprint3/api-drafts/_api-tv8-report-admin.md) của TV8 và các route quản trị thực tế trên `main`.)*

| Method & Path | Mã UC | Quyền truy cập | Mô tả ngắn |
| :--- | :---: | :--- | :--- |
| `POST /api/reports` | `UC-23` | Thành viên (`ACTIVE`, chặn `ADMIN`) | Gửi báo cáo tin đăng vi phạm, kích hoạt hậu kiểm Lớp 2 khi đạt 3 báo cáo `PENDING` độc lập |
| `GET /api/reports` | `UC-24` | `ADMIN` (`ACTIVE`) | Liệt kê danh sách báo cáo vi phạm theo trạng thái |
| `PATCH /api/reports/[id]` | `UC-24` | `ADMIN` (`ACTIVE`) | Xử lý kết luận báo cáo (`RESOLVED`/`DISMISSED`) và ghi nhật ký kiểm duyệt |
| `GET /api/admin/listings` | `UC-24` | `ADMIN` (`ACTIVE`) | Liệt kê tin đăng phục vụ kiểm duyệt theo trạng thái |
| `PATCH /api/admin/listings/[id]/approve` | `UC-24` | `ADMIN` (`ACTIVE`) | Duyệt tin đăng chờ kiểm duyệt sang `ACTIVE` |
| `PATCH /api/admin/listings/[id]/reject` | `UC-24` | `ADMIN` (`ACTIVE`) | Từ chối hoặc gỡ tin đăng vi phạm sang `REJECTED` |
| `GET /api/admin/users` | `UC-25` | `ADMIN` (`ACTIVE`) | Liệt kê tài khoản thành viên và trạng thái hoạt động |
| `PATCH /api/admin/users/[id]/status` | `UC-25` | `ADMIN` (`ACTIVE`) | Khóa/mở khóa tài khoản; khi khóa tự ẩn tin `ACTIVE -> HIDDEN` và đóng đơn chờ `PENDING` |
| `PATCH /api/admin/transactions/[id]/cancel` | `UC-25` | `ADMIN` (`ACTIVE`) | Hủy cưỡng chế giao dịch `IN_PROGRESS` hoặc phân xử hủy tranh chấp `DISPUTED` |
| `PATCH /api/admin/transactions/[id]/complete` | `UC-25` | `ADMIN` (`ACTIVE`) | Phân xử chốt hoàn tất giao dịch tranh chấp (`DISPUTED -> COMPLETED`) |
| `GET /api/admin/stats` | `UC-26` | `ADMIN` (`ACTIVE`) | Thống kê số lượng tổng quan toàn sàn Elade |
| `GET /api/admin/audit-logs` | `UC-26` | `ADMIN` (`ACTIVE`) | Truy vấn nhật ký thao tác kiểm duyệt của Quản trị viên |

### 10.1. Ví dụ trọng tâm: `PATCH /api/admin/users/[id]/status` (`UC-25`)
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

### 10.2. Ví dụ phân xử giao dịch tranh chấp: `PATCH /api/admin/transactions/[id]/complete` & `/cancel` (`UC-25`)
- **Quyền:** `ADMIN` (`ACTIVE`), `assertSameOrigin`. Header phản hồi có `Cache-Control: no-store`.
- **`PATCH .../complete` Request Body (`application/json`):**
```json
{
  "reason": "Người mua đã nhận và kiểm tra thiết bị đầy đủ"
}
```
- **`PATCH .../complete` Response `200 OK`:** Chuyển `DISPUTED -> COMPLETED`, gán `resolutionType = "ADMIN_COMPLETED"`, chốt tin chính/phụ sang `SOLD`/`EXCHANGED`, ghi `AdminAuditLog (COMPLETE_TRANSACTION)` và thông báo hai bên:
```json
{
  "data": {
    "id": "tx_example",
    "status": "COMPLETED",
    "resolutionType": "ADMIN_COMPLETED",
    "resolutionReason": "Người mua đã nhận và kiểm tra thiết bị đầy đủ"
  }
}
```
- **`PATCH .../cancel` Request Body (`application/json`, tùy chọn `reason`):** Chuyển `IN_PROGRESS` hoặc `DISPUTED` sang `CANCELLED` với `resolutionType = "ADMIN_CANCELLED"`, mở lại tin `IN_TRANSACTION -> ACTIVE`, ghi `AdminAuditLog (CANCEL_TRANSACTION)` và thông báo hai bên.
- **Lỗi có thể trả:** `400 VALIDATION_ERROR` (`reason` rỗng hoặc `> 500` ký tự khi gọi `/complete`), `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT` (giao dịch không ở trạng thái cho phép phân xử).

---

## 11. Danh mục mã lỗi nghiệp vụ toàn hệ thống

| Mã lỗi (`error.code`) | HTTP | Endpoint liên quan | Mô tả ngắn |
| :--- | :---: | :--- | :--- |
| `VALIDATION_ERROR` | `400` | Tất cả endpoint có input/params | Body JSON hỏng, sai kiểu dữ liệu, vi phạm độ dài/giá trị biên, file upload sai magic bytes, emoji thô, URL `javascript:`, `expectedUpdatedAt` sai định dạng, hoặc `sourceId === targetId` khi gộp |
| `UNAUTHENTICATED` | `401` | Mọi endpoint yêu cầu đăng nhập & login | Thiếu cookie phiên, JWT sai chữ ký/hết hạn, mật khẩu hiện tại sai hoặc đăng nhập sai thông tin |
| `FORBIDDEN` | `403` | Các endpoint phân quyền & ghi dữ liệu | Sai vai trò (`USER` gọi `/api/admin/**` hoặc ghi catalog; `ADMIN` đăng bán/lưu tin/mua/đổi/báo cáo/chat), không phải chủ sở hữu/đối tác, tài khoản `LOCKED`, hoặc vi phạm Same-Origin CSRF |
| `NOT_FOUND` | `404` | Các endpoint `[id]` / chi tiết | Mã bản ghi không tồn tại hoặc lỗi Prisma `P2025` |
| `CONFLICT` | `409` | Tạo/sửa/xóa/giao dịch/trạng thái | Trùng email/`slug`/`participantKey` (`P2002`), xóa bản ghi còn liên kết, gửi trùng báo cáo/yêu cầu/đánh giá/đề nghị 2 chiều, vượt 5 đề nghị mỗi máy, nhắc đối tác chưa đủ 12h, hoặc xung đột khóa tin/`expectedUpdatedAt` đồng thời (`P2034`) |
| `INTERNAL_ERROR` | `500` | Mọi endpoint | Lỗi hệ thống không mong đợi |
