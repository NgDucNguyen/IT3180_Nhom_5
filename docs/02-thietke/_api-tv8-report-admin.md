# Hợp đồng API đóng góp — Phân hệ Báo cáo & Quản trị (TV8)

Tài liệu đóng góp cho `docs/02-thietke/04-hop-dong-api.md`, tuân thủ khuôn JSON chuẩn `{ "data": ... }` và `{ "error": { "code", "message" } }`.

## Bảng tổng hợp 11 Endpoint của TV8

| Method & Path | Mã UC | Quyền truy cập | Mô tả ngắn |
| --- | :---: | --- | --- |
| `POST /api/reports` | `UC-23` | Thành viên (ACTIVE) | Gửi báo cáo tin đăng vi phạm, kích hoạt hậu kiểm Lớp 2 khi đạt 3 báo cáo độc lập |
| `GET /api/reports` | `UC-24` | `ADMIN` | Liệt kê danh sách báo cáo vi phạm theo trạng thái |
| `PATCH /api/reports/[id]` | `UC-24` | `ADMIN` | Xử lý kết luận báo cáo vi phạm và ghi nhật ký kiểm duyệt |
| `GET /api/admin/listings` | `UC-24` | `ADMIN` | Liệt kê tin đăng phục vụ kiểm duyệt theo trạng thái |
| `PATCH /api/admin/listings/[id]/approve` | `UC-24` | `ADMIN` | Duyệt tin đăng chờ kiểm duyệt sang `ACTIVE` |
| `PATCH /api/admin/listings/[id]/reject` | `UC-24` | `ADMIN` | Từ chối hoặc gỡ tin đăng vi phạm sang `REJECTED` |
| `GET /api/admin/users` | `UC-25` | `ADMIN` | Liệt kê tài khoản thành viên và trạng thái hoạt động |
| `PATCH /api/admin/users/[id]/status` | `UC-25` | `ADMIN` | Khóa hoặc mở khóa tài khoản; khi khóa tự ẩn tin `ACTIVE` sang `HIDDEN` và đóng yêu cầu/đề nghị `PENDING` |
| `PATCH /api/admin/transactions/[id]/cancel` | `UC-25` | `ADMIN` | Hủy cưỡng chế giao dịch treo đang `IN_PROGRESS` |
| `GET /api/admin/stats` | `UC-26` | `ADMIN` | Thống kê số lượng tổng quan toàn sàn Elade |
| `GET /api/admin/audit-logs` | `UC-26` | `ADMIN` | Truy vấn nhật ký thao tác kiểm duyệt của Quản trị viên |

## Ví dụ Request / Response trọng tâm

### `PATCH /api/admin/users/[id]/status` (`UC-25`)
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

## `PATCH /api/admin/transactions/[id]/complete`

Quản trị viên phân xử chốt hoàn tất giao dịch ở trạng thái `DISPUTED`.

* **Request body:**
```json
{
  "reason": "Người mua đã nhận và kiểm tra thiết bị đầy đủ"
}
```
* **Response `200 OK`** (`Cache-Control: no-store`):
```json
{
  "data": {
    "id": "tx_example",
    "status": "COMPLETED",
    "resolutionType": "ADMIN_COMPLETED"
  }
}
```
* **Lỗi `400 Bad Request`:** Khi `reason` rỗng hoặc vượt quá 500 ký tự.
