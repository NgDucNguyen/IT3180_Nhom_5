# Test Cases - UC-05: Quản lý danh mục thiết bị

- **Nguồn đặc tả:** [UC-05-quan-ly-danh-muc-thiet-bi/dac-ta.md](../../../01-phantich/use-cases/UC-05-quan-ly-danh-muc-thiet-bi/dac-ta.md)
- **Endpoint liên quan:** `GET /api/categories`, `POST /api/categories`, `PATCH /api/categories/[id]`, `DELETE /api/categories/[id]`, `POST /api/categories/[id]/merge`
- **Quy tắc thiết kế kiểm chứng:** Kiểm tra sắp xếp tiếng Việt, phân quyền `ADMIN` `ACTIVE`, kiểm tra biên `name` (`2..80`), `slug` (không toàn số/từ khóa dành riêng), cấm emoji thô trong `icon`/`name`, chặn xóa danh mục đang có tin đăng (`409 CONFLICT`), và gộp danh mục nguyên tử kèm `AdminAuditLog`.

---

## 1. `US-05.1` - Xem danh sách và chi tiết danh mục thiết bị

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-05.1.1-1** | `AC-05.1.1` | Happy Path | CSDL có sẵn 5 danh mục seed (`Điện thoại`, `Laptop`...) | Gửi `GET /api/categories` | HTTP `200`, đúng `{ data }`, độ dài `>= 5`, sắp xếp theo `localeCompare(..., "vi")`, mỗi phần tử có `listingCount >= 0` và không lộ `_count`. | `Vitest` | Pass |
| **TC-05.1.1-2** | `AC-05.1.1` | Happy Path | Danh mục `slug = "dien-thoai"` tồn tại trong DB | Gọi `getCategoryBySlug("dien-thoai")` | Trả đối tượng có `slug = "dien-thoai"`, `listingCount` và `activeListingCount` khớp đúng truy vấn đếm trực tiếp và `< 200 ms`. | `Vitest` | Pass |
| **TC-05.1.2-1** | `AC-05.1.2` | Alternative | `slug = "khong-ton-tai"` | Gọi `getCategoryBySlug("khong-ton-tai")` | Trả `null`, không ném ngoại lệ. | `Vitest` | Pass |
| **TC-05.1.3-1** | `AC-05.1.3` | Exception | Khách chưa đăng nhập (không cookie) | Gửi `POST /api/categories` với `{ name: "Danh mục lạ", slug: "danh-muc-la" }` | HTTP `401 UNAUTHENTICATED`, CSDL không đổi. | `Vitest` | Pass |
| **TC-05.1.3-2** | `AC-05.1.3` | Exception | Tài khoản thành viên `USER` thường | Gửi `POST /api/categories` kèm cookie `USER` | HTTP `403 FORBIDDEN`, CSDL không đổi. | `Vitest` | Pass |
| **TC-05.1.4-1** | `AC-05.1.4` | Timeout | Giả lập lỗi mạng khi mở `/listings` (DB rỗng) hoặc chặn `GET /api/categories` trên `/admin` | Tải trang khám phá khi truy vấn danh mục lỗi / mở tab danh mục khi `GET /api/categories` timeout | UI không trắng trang, hiển thị error boundary / `role="alert"` và nút thử lại. | UI · [Biên bản V2](./evidence/v2-browser-execution.md) | Pass |
| **TC-05.1.5-1** | `AC-05.1.5` | Conflict | Đọc đồng thời trong lúc đang cập nhật danh mục | Gọi `GET /api/categories` song song với ghi | Không lỗi khóa DB, số đếm phản ánh nhất quán. | `Vitest` | Pass |

---

## 2. `US-05.2` - Quản trị tạo, sửa, xóa và gộp danh mục thiết bị

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-05.2.1-1** | `AC-05.2.1` | Happy Path | Admin `ACTIVE`, dữ liệu tạo `{ name: "Máy ảnh", slug: "may-anh-test", icon: "camera" }` và cập nhật `name` mới | Gọi `POST /api/categories` rồi `PATCH /api/categories/[id]` | Tạo trả `201`, sửa trả `200`, `Cache-Control: no-store`, ghi đủ `CREATE_CATEGORY` và `UPDATE_CATEGORY` vào `admin_audit_logs`. | `Vitest` | Pass |
| **TC-05.2.1-2** | `AC-05.2.1` | Happy Path | Admin `ACTIVE`, danh mục rỗng (`listingCount = 0`) | Gọi `DELETE /api/categories/[id]` | HTTP `200 { data: { id, deleted: true } }`, bản ghi bị xóa khỏi `categories`, ghi `DELETE_CATEGORY` vào `admin_audit_logs`. | `Vitest` | Pass |
| **TC-05.2.1-3** | `AC-05.2.1` | Happy Path | Admin `ACTIVE`, danh mục nguồn có 1 tin đăng, danh mục đích tồn tại | Gọi `POST /api/categories/[sourceId]/merge` với `{ targetId }` | HTTP `200`, `target.listingCount` tăng thêm `1`, tin đăng chuyển `categoryId = targetId`, nguồn bị xóa, ghi `MERGE_CATEGORY`. | `Vitest` | Pass |
| **TC-05.2.1-4** | `AC-05.2.1` | Happy Path | Chuỗi tên tiếng Việt có dấu / không dấu trùng nghĩa (`"Màn Hình Gaming"`, `"Man hinh gaming"`) | Gọi `findOrCreateCatalogCategory(tx, ...)` | Chuẩn hóa cùng slug `man-hinh-gaming`, tái sử dụng đúng 1 bản ghi, `icon = null` (không gán emoji). | `Vitest` | Pass |
| **TC-05.2.2-1** | `AC-05.2.2` | Alternative | Đang mở sửa tại dòng hoặc modal gộp/xóa danh mục trên giao diện | Bấm nút Hủy | Đóng hộp thoại, không phát sinh request API ghi (`0` request `POST`/`PATCH`/`DELETE`). | UI · [Biên bản V2](./evidence/v2-browser-execution.md) | Pass |
| **TC-05.2.3-1** | `AC-05.2.3` | Exception | Admin `ACTIVE`, gửi `icon: "📦"` hoặc `name: "A"` hoặc `slug: "12345"` hoặc `slug: "admin"` | Gửi `POST /api/categories` | HTTP `400 VALIDATION_ERROR`, CSDL không thêm bản ghi rác. | `Vitest` | Pass |
| **TC-05.2.3-2** | `AC-05.2.3` | Exception | JSON hỏng `{bad-json`, body rỗng `{}` khi `PATCH`, hoặc ID không tồn tại | Gửi `POST` / `PATCH /api/categories/cat-khong-ton-tai` | HTTP `400 VALIDATION_ERROR` (JSON hỏng / rỗng) hoặc `404 NOT_FOUND` (sai ID). | `Vitest` | Pass |
| **TC-05.2.3-3** | `AC-05.2.3` | Exception | Tài khoản Admin ở trạng thái `LOCKED` hoặc header `Origin: https://evil.example.com` | Gửi `POST /api/categories` | HTTP `403 FORBIDDEN`, chặn tức thì phiên bị khóa và yêu cầu cross-site. | `Vitest` | Pass |
| **TC-05.2.3-4** | `AC-05.2.3` | Exception | Admin `ACTIVE`, gộp danh mục vào chính nó (`targetId === sourceId`) | Gửi `POST /api/categories/[id]/merge` | HTTP `400 VALIDATION_ERROR`, không thay đổi dữ liệu. | `Vitest` | Pass |
| **TC-05.2.4-1** | `AC-05.2.4` | Timeout | Giả lập mất kết nối khi Admin bấm lưu/gộp danh mục | Thực hiện submit form quản trị | UI mở khóa nút gửi, giữ nguyên dữ liệu đã nhập và báo lỗi mạng (`role="alert"` hiển thị ngay bên trong hộp thoại hợp nhất/xóa). | UI · [Biên bản V2](./evidence/v2-browser-execution.md) | Pass |
| **TC-05.2.5-1** | `AC-05.2.5` | Conflict | Admin gửi `POST /api/categories` với `slug = "dien-thoai"` đã tồn tại, hoặc gọi `DELETE` danh mục đang có tin đăng | Thực hiện tạo trùng slug / xóa danh mục đang có tin | HTTP `409 CONFLICT`, giao dịch rollback nguyên vẹn, không xóa nhầm danh mục có tin. | `Vitest` | Pass |

---

## 3. Bằng chứng kiểm thử giao diện V2

- Ngày `21/12/2026`, chạy Chrome headless CDP (Light/Dark, `1440x1080`, `pageErrors: 0`) trên nền `e1de006ae34c78aa4e766be7dc6f83f780a2db2e` kèm 3 bản sửa Catalog UI (`AdminDashboard.tsx`, `CatalogTab.tsx` làm thay `TV8`): xem [v2-browser-execution.md](./evidence/v2-browser-execution.md) và [v2-browser-results.json](./evidence/v2-browser-results.json).
- Đã sửa và kiểm chứng lại đủ 3 lỗi Catalog UI (`Danh mục & Thương hiệu`, `listingCount`, và `role="alert"` bên trong modal hợp nhất/xóa). Lưu ý còn lại thuộc `TV4`: `src/app/listings/error.tsx` (đã sửa trên PR `origin/test/tv4-v2-ui-evidence`).
