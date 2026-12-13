# Đóng góp hợp đồng API TV3 - Listing (`UC-07` .. `UC-09`)

> Theo Template 6. TV2 gộp phần này vào 04-hop-dong-api.md; TV3 chỉ sửa file đóng góp của mình.

## 1. Quy ước chung (API Conventions)

- Base local http://localhost:3000, prefix /api; JSON trừ upload multipart. Phiên JWT trong cookie httpOnly, credentials same-origin; origin kiểm tra khi ghi.
- Tất cả response riêng tư/error dùng Cache-Control: no-store, khuôn `{ "data": ... }` hoặc `{ "error": { "code": ..., "message": ... } }`.
- POST/PATCH/hide/DELETE dùng requireSeller (USER/SELLER, chặn ADMIN); GET mine dùng requireUser và chỉ dữ liệu phiên. UI trang quản lý chuyển ADMIN sang /admin.
- 400 VALIDATION_ERROR; 401 UNAUTHENTICATED; 403 FORBIDDEN; 404 NOT_FOUND; 409 CONFLICT; 500 INTERNAL_ERROR. Không có thanh toán hoặc endpoint xóa file tùy ý.

## 2. Bảng tổng hợp Endpoint

| Method & Path | Mã UC | Quyền | Mô tả |
|---|---|---|---|
| POST /api/listings/upload | UC-07 | Phiên ACTIVE + ownership nếu có | Multipart field file/files lặp, 1–5 file, >0..5 MiB, MIME/chữ ký JPG/PNG/WebP. Không tự gắn Listing. |
| POST /api/listings | UC-07 | Phiên ACTIVE + ownership nếu có | Tạo tin thuộc phiên, chạy tiền kiểm Lớp 1. |
| GET /api/listings?mine=true&page=1&limit=20 | UC-09 | Phiên ACTIVE + ownership nếu có | Chỉ tin riêng, đủ bảy trạng thái; không phải API tìm kiếm công khai TV4. |
| PATCH /api/listings/[id] | UC-08 | Phiên ACTIVE + ownership nếu có | Sửa ít nhất một trường nội dung và kiểm tra ownership/version/state. |
| PATCH /api/listings/[id]/hide | UC-09 | Phiên ACTIVE + ownership nếu có | Toggle chỉ ACTIVE/HIDDEN theo state helper. |
| DELETE /api/listings/[id] | UC-08 | Phiên ACTIVE + ownership nếu có | Xóa vật lý tin đủ điều kiện bảo toàn lịch sử. |

## 3. Nhóm Listing - chi tiết hợp đồng

### 3.1. `POST /api/listings/upload` (`UC-07`)

Multipart field file/files lặp, 1–5 file, >0..5 MiB, MIME/chữ ký JPG/PNG/WebP. Không tự gắn Listing.

**Request:**

```text
multipart/form-data: files=<PNG>, files=<JPEG>
```

**Response `201` (rút gọn DTO, không phải toàn bộ object Prisma):**

```json
{
  "data": {
    "urls": [
      "/uploads/listings/<uuid>.png",
      "/uploads/listings/<uuid>.jpg"
    ]
  }
}
```

**Lỗi:** 400 multipart/số lượng/size/MIME/signature; 401/403 guard; 500 ghi đĩa.

**Quy tắc:** Kiểm tra cả lô trước ghi; UUID + đuôi định dạng thực, open wx. Ghi lỗi dọn file thuộc lô đã tạo; upload và lưu DB là hai request.

### 3.2. `POST /api/listings` (`UC-07`)

Tạo tin thuộc phiên, chạy tiền kiểm Lớp 1.

**Request:**

```json
{
  "title": "Laptop 16 GB",
  "description": "Thiết bị hoạt động tốt, đầy đủ phụ kiện.",
  "price": 8500000,
  "condition": "GOOD",
  "categoryId": "<category-id>",
  "brandId": null,
  "specsJson": "{\"ram\":\"16 GB\",\"conditionDetail\":\"Trầy nhẹ viền\"}",
  "imagesJson": null,
  "allowExchange": false,
  "exchangePreference": null
}
```

**Response `201` (rút gọn DTO, không phải toàn bộ object Prisma):**

```json
{
  "data": {
    "id": "<listing-id>",
    "sellerId": "<session-user>",
    "status": "PENDING",
    "updatedAt": "2026-12-13T10:00:00.000Z",
    "moderation": {
      "decision": "MANUAL_REVIEW",
      "riskScore": 35,
      "reasons": [
        "Cần duyệt tay"
      ]
    }
  }
}
```

**Lỗi:** 400 nội dung/catalog/gallery/detail; 401/403 guard; 500 lỗi DB/helper.

**Quy tắc:** categoryId có thể được thay bằng customCategoryName; brandId có thể dùng customBrandName (2–60). Tên chuẩn hóa/slug TV2, tái sử dụng tương đương, icon null. AUTO_APPROVED tạo ACTIVE và Notification cùng tx; không nhận status/sellerId từ client.

### 3.3. `GET /api/listings?mine=true&page=1&limit=20` (`UC-09`)

Chỉ tin riêng, đủ bảy trạng thái; không phải API tìm kiếm công khai TV4.

**Request:**

```text
Query: mine=true; page/limit; status tùy chọn; sellerId nếu gửi phải trùng phiên.
```

**Response `200` (rút gọn DTO, không phải toàn bộ object Prisma):**

```json
{
  "data": {
    "items": [],
    "page": 1,
    "limit": 20,
    "total": 0
  }
}
```

**Lỗi:** 400 mine/status sai hoặc tích page*limit quá lớn; 401 thiếu phiên; 403 sai sellerId/LOCKED; 500 query lỗi.

**Quy tắc:** Mặc định 20, limit tối đa 100, số phân trang thấp được chuẩn hóa. items/count cùng transaction, createdAt DESC/id DESC. Trang SSR gọi getSellerListings trực tiếp, không HTTP vòng vào endpoint này.

### 3.4. `PATCH /api/listings/[id]` (`UC-08`)

Sửa ít nhất một trường nội dung và kiểm tra ownership/version/state.

**Request:**

```json
{
  "price": 9000000,
  "expectedUpdatedAt": "2026-12-13T10:00:00.000Z"
}
```

**Response `200` (rút gọn DTO, không phải toàn bộ object Prisma):**

```json
{
  "data": {
    "id": "<listing-id>",
    "status": "PENDING",
    "price": 9000000,
    "updatedAt": "2026-12-13T10:01:00.000Z"
  }
}
```

**Lỗi:** 400 JSON/patch rỗng/field/gallery/detail/version; 401/403 guard; 404 id; 409 state/stale/CAS; 500 tx/thông báo.

**Quy tắc:** ACTIVE/HIDDEN thay đổi hoặc REJECTED gửi lại -> PENDING; no-op ACTIVE/HIDDEN giữ updatedAt. PR/EO PENDING liên quan REJECTED với Notification cùng tx, xét cả hai vai trò offer. Gallery legacy không đổi giữ được. Dọn ảnh đã gỡ sau commit, cờ imageCleanupPending=true khi lỗi I/O.

### 3.5. `PATCH /api/listings/[id]/hide` (`UC-09`)

Toggle chỉ ACTIVE/HIDDEN theo state helper.

**Request:**

```json
{
  "expectedUpdatedAt": "2026-12-13T10:00:00.000Z"
}
```

**Response `200` (rút gọn DTO, không phải toàn bộ object Prisma):**

```json
{
  "data": {
    "id": "<listing-id>",
    "status": "HIDDEN",
    "updatedAt": "2026-12-13T10:01:00.000Z"
  }
}
```

**Lỗi:** 400 JSON/version; 401/403 guard; 404 id; 409 state/stale/CAS; 500 tx/thông báo.

**Quy tắc:** Body/version tùy chọn để tương thích client cũ. UI luôn gửi version. ACTIVE -> HIDDEN đóng PR/EO chờ và Notification cùng tx; HIDDEN -> ACTIVE không hồi sinh hoặc phát lại. Không dùng để tự duyệt PENDING.

### 3.6. `DELETE /api/listings/[id]` (`UC-08`)

Xóa vật lý tin đủ điều kiện bảo toàn lịch sử.

**Request:**

```json
{
  "expectedUpdatedAt": "2026-12-13T10:00:00.000Z"
}
```

**Response `200` (rút gọn DTO, không phải toàn bộ object Prisma):**

```json
{
  "data": {
    "id": "<listing-id>"
  }
}
```

**Lỗi:** 400 JSON/version; 401/403 guard; 404 id; 409 state/stale/history/FK; 500 lỗi ngoài dự kiến.

**Quy tắc:** Chỉ PENDING/HIDDEN/REJECTED; không Transaction ở listingId/secondaryListingId, kể cả cuối; không PR/EO/Report/Conversation/Message. CAS deleteMany, bookmark cascade. Dọn ảnh UUID không dùng chung sau commit; I/O lỗi 200 thêm imageCleanupPending=true. Không xóa dữ liệu module khác để vượt FK.

## 4. Ràng buộc dữ liệu và tính nguyên tử

expectedUpdatedAt là metadata tùy chọn, không phải cột mới hoặc dữ liệu được ghi từ client. Nếu gửi phải là ISO UTC bằng updatedAt đã đọc; định dạng sai 400, version cũ 409. Client cũ không gửi chỉ có CAS trong tx, không được tuyên bố bảo vệ đầy đủ form lâu ngày. conditionDetail 2–60 nằm trong specsJson, nhóm condition được chọn riêng trong bốn giá trị chuẩn; tắt custom thì bỏ detail.

Lỗi Notification rollback mọi thay đổi Listing/PR/EO trong tx. Filesystem dọn sau commit không thể rollback cùng DB; response đã lưu/xóa kèm imageCleanupPending phản ánh đúng. Ảnh dùng chung, /images và URL ngoài được giữ. Không có endpoint xóa ảnh theo đường dẫn tùy ý.

## 5. Đề xuất phối hợp để TV2/TV8 xem xét

- TV2: thiết kế xóa mềm nếu muốn ẩn khỏi quản lý nhưng giữ đầy đủ hồ sơ; hiện DELETE chặn dữ liệu có liên quan để tránh FK/cascade mất hội thoại.
- TV2: thống nhất quota/catalog provenance, vì Category/Brand hiện chưa có owner/createdAt; TV3 dùng validator và xử lý tên trùng, không tự thêm bảng/cột.
- TV2/TV8: trường public rejectionReason/moderationReasons và quyền xem riêng cho chủ tin; không lấy nguyên adminNote/metadataJson nội bộ trả ra.
- TV2: ownership ảnh/outbox/thu gom upload chưa gắn tin; hiện cleanup sau commit có cờ khi I/O lỗi, không có job nền được giả định.

Nguồn: [collection route](../../src/app/api/listings/route.ts), [item route](../../src/app/api/listings/[id]/route.ts), [hide route](../../src/app/api/listings/[id]/hide/route.ts), [upload route](../../src/app/api/listings/upload/route.ts), [service](../../src/features/listing/service.ts), [Vitest](../../tests/listing.test.ts).
