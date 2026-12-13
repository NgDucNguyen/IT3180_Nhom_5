# Test Cases - UC-06: Quản lý thương hiệu

- **Nguồn đặc tả:** [UC-06-quan-ly-thuong-hieu/dac-ta.md](../../../01-phantich/use-cases/UC-06-quan-ly-thuong-hieu/dac-ta.md)
- **Endpoint liên quan:** `GET /api/brands`, `POST /api/brands`, `PATCH /api/brands/[id]`, `DELETE /api/brands/[id]`, `POST /api/brands/[id]/merge`
- **Quy tắc thiết kế kiểm chứng:** Kiểm tra sắp xếp tiếng Việt, phân quyền `ADMIN` `ACTIVE`, kiểm tra biên `name` (`2..80`, cấm emoji), `slug` (không toàn số/từ khóa dành riêng), chặn `logoUrl` nguy hiểm (`javascript:`), chặn xóa thương hiệu còn tin đăng (`409 CONFLICT`), và gộp thương hiệu nguyên tử kèm `AdminAuditLog`.

---

## 1. `US-06.1` - Xem danh sách và chi tiết thương hiệu

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-06.1.1-1** | `AC-06.1.1` | Happy Path | CSDL có các thương hiệu seed (`Apple`, `Samsung`, `Sony`...) | Gửi `GET /api/brands` | HTTP `200`, đủ `>= 6` thương hiệu, sắp xếp theo `localeCompare(..., "vi")`, có `listingCount >= 0`. | `Vitest` | Pass |
| **TC-06.1.1-2** | `AC-06.1.1` | Happy Path | Thương hiệu `slug = "apple"` tồn tại trong DB | Gọi `getBrandBySlug("apple")` | Trả đối tượng `name = "Apple"`, `listingCount` và `activeListingCount` khớp truy vấn DB và `< 200 ms`. | `Vitest` | Pass |
| **TC-06.1.2-1** | `AC-06.1.2` | Alternative | `slug = "khong-ton-tai"` | Gọi `getBrandBySlug("khong-ton-tai")` | Trả `null` sạch sẽ, không phát sinh lỗi. | `Vitest` | Pass |
| **TC-06.1.3-1** | `AC-06.1.3` | Exception | Khách chưa đăng nhập hoặc tài khoản `USER` thường | Gửi `POST /api/brands` hoặc `PATCH /api/brands/non-existent` | Khách nhận `401 UNAUTHENTICATED`; `USER` nhận `403 FORBIDDEN`. | `Vitest` | Pass |
| **TC-06.1.4-1** | `AC-06.1.4` | Timeout | Giả lập lỗi kết nối khi tải danh sách thương hiệu trên `/listings` | Mở trang khám phá | Bộ lọc thương hiệu báo lỗi nhẹ hoặc giữ khả năng lọc khác, không treo trang. | UI | Chưa chạy |
| **TC-06.1.5-1** | `AC-06.1.5` | Conflict | Đọc danh sách trong lúc Admin đang gộp thương hiệu | Gọi `GET /api/brands` song song | Phản hồi nhất quán trước hoặc sau commit, không lỗi khóa DB. | `Vitest` | Pass |

---

## 2. `US-06.2` - Quản trị tạo, sửa, xóa và gộp thương hiệu

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-06.2.1-1** | `AC-06.2.1` | Happy Path | Admin `ACTIVE`, dữ liệu tạo `{ name: "Canon", slug: "canon-test", logoUrl: "/images/placeholder-device.svg" }` | Gọi `POST /api/brands` rồi `PATCH /api/brands/[id]` | Tạo trả `201` (`Cache-Control: no-store`), sửa trả `200`, ghi `CREATE_BRAND` và `UPDATE_BRAND` vào `admin_audit_logs`. | `Vitest` | Pass |
| **TC-06.2.1-2** | `AC-06.2.1` | Happy Path | Admin `ACTIVE`, thương hiệu rỗng (`listingCount = 0`) | Gọi `DELETE /api/brands/[id]` | HTTP `200 { data: { id, deleted: true } }`, xóa khỏi `brands`, ghi `DELETE_BRAND`. | `Vitest` | Pass |
| **TC-06.2.1-3** | `AC-06.2.1` | Happy Path | Admin `ACTIVE`, thương hiệu nguồn có 1 tin đăng, thương hiệu đích tồn tại | Gọi `POST /api/brands/[sourceId]/merge` với `{ targetId }` | HTTP `200`, `target.listingCount = 1`, tin đăng chuyển `brandId = targetId`, nguồn bị xóa, ghi `MERGE_BRAND`. | `Vitest` | Pass |
| **TC-06.2.1-4** | `AC-06.2.1` | Happy Path | Chuỗi thương hiệu tự nhập `"Logitech Custom"` | Gọi `findOrCreateCatalogBrand(tx, ...)` | Tạo hoặc tái sử dụng đúng theo slug `logitech-custom`, `logoUrl = null`. | `Vitest` | Pass |
| **TC-06.2.2-1** | `AC-06.2.2` | Alternative | Đang mở hộp thoại xóa/gộp thương hiệu | Bấm Hủy | Không gọi API ghi, dữ liệu DB giữ nguyên. | UI | Chưa chạy |
| **TC-06.2.3-1** | `AC-06.2.3` | Exception | `logoUrl: "javascript:alert(1)"` hoặc `name: "Apple 🔥"` hoặc `slug: "admin"` | Gửi `POST /api/brands` | HTTP `400 VALIDATION_ERROR`, chặn XSS URL và dữ liệu rác. | `Vitest` | Pass |
| **TC-06.2.3-2** | `AC-06.2.3` | Exception | ID thương hiệu không tồn tại (`brand-khong-ton-tai`) hoặc `LOCKED` Admin | Gửi `PATCH /api/brands/brand-khong-ton-tai` | HTTP `404 NOT_FOUND` (khi không tồn tại) hoặc `403 FORBIDDEN` (khi `LOCKED`). | `Vitest` | Pass |
| **TC-06.2.4-1** | `AC-06.2.4` | Timeout | Mất kết nối khi Admin bấm lưu/gộp thương hiệu | Thực hiện submit form | Mở khóa nút bấm, giữ nguyên dữ liệu đã nhập và thông báo lỗi mạng. | UI | Chưa chạy |
| **TC-06.2.5-1** | `AC-06.2.5` | Conflict | Tạo thương hiệu trùng `slug = "apple"` hoặc `DELETE` thương hiệu đang có tin đăng | Gửi request xung đột | HTTP `409 CONFLICT`, giao dịch rollback hoàn toàn, bảo toàn dữ liệu `listings`. | `Vitest` | Pass |
