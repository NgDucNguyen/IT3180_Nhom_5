# Test Cases - UC-25: Quản lý tài khoản và hủy giao dịch treo

- **Nguồn đặc tả:** [UC-25-quan-ly-tai-khoan-va-giao-dich-treo/dac-ta.md](../../../01-phantich/use-cases/UC-25-quan-ly-tai-khoan-va-giao-dich-treo/dac-ta.md)
- **Endpoint liên quan:** GET /api/admin/users, PATCH /api/admin/users/[id]/status, PATCH /api/admin/transactions/[id]/cancel
- **Quy tắc thiết kế kiểm chứng:** Kiểm tra phân quyền 2 vai trò, toàn vẹn transaction, nhật ký kiểm duyệt và thông báo liên quan.

---

## 1. `US-25.1` - Quản lý tài khoản và hủy giao dịch treo

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| --- | :---: | :---: | --- | --- | --- | :---: | :---: |
| **TC-25.1.1-1** | `AC-25.1.1` | Happy Path | Tài khoản đúng vai trò từ dữ liệu seed, bản ghi đích hợp lệ | Gửi yêu cầu hợp lệ tới `/api/admin/users/[id]/status` | HTTP 200 hoặc 201, CSDL cập nhật đúng và phát sinh thông báo/nhật ký tương ứng | Vitest + UI | Pass |
| **TC-25.1.2-1** | `AC-25.1.2` | Alternative | Đang mở hộp thoại thao tác trên giao diện | Chọn Hủy thay vì xác nhận | Đóng hộp thoại, không phát sinh request ghi xuống CSDL | UI | Pass ([ảnh](./evidence/tc-25-1-2.png), 21/12/2026) |
| **TC-25.1.3-1** | `AC-25.1.3` | Exception | Guest chưa đăng nhập, sai vai trò hoặc dữ liệu sai biên | Gửi yêu cầu vi phạm tới endpoint | HTTP 400, 401 hoặc 403 kèm mã lỗi chuẩn, CSDL không thay đổi | Vitest | Pass |
| **TC-25.1.4-1** | `AC-25.1.4` | Timeout | Giả lập gián đoạn kết nối hoặc phiên hết hạn | Bấm nút gửi trên giao diện | Mở khóa nút bấm, giữ dữ liệu đã nhập hoặc điều hướng đăng nhập | UI | Pass ([ảnh](./evidence/tc-25-1-4.png), 21/12/2026) |
| **TC-25.1.5-1** | `AC-25.1.5` | Conflict | Hai yêu cầu đồng thời trên cùng bản ghi | Gửi song song bằng Promise.all | Đúng một luồng thành công, luồng sau nhận HTTP 409 CONFLICT, CSDL toàn vẹn | Vitest | Pass |

### Ca kiểm thử bổ sung — Phân xử giao dịch `DISPUTED`

| Mã TC | Kịch bản | Đầu vào | Kết quả mong đợi | Kết quả |
| --- | --- | --- | --- | --- |
| TC-UC25-DISP-01 | Hiển thị ưu tiên giao dịch tranh chấp | Có 1 `IN_PROGRESS` và 1 `DISPUTED` | Giao dịch `DISPUTED` nằm đầu danh sách kèm `disputedBy`, `disputedAt`, `disputeReason` | Pass (Vitest 86/86, 21/12/2026) |
| TC-UC25-DISP-02 | Chốt hoàn tất tranh chấp | `PATCH /api/admin/transactions/[id]/complete` kèm `reason` hợp lệ | Trạng thái `COMPLETED`, `resolutionType = ADMIN_COMPLETED`, ghi `AdminAuditLog(COMPLETE_TRANSACTION)` | Pass (Vitest 86/86, 21/12/2026) |
| TC-UC25-DISP-03 | Hủy tranh chấp | `PATCH /api/admin/transactions/[id]/cancel` kèm `reason` hợp lệ | Trạng thái `CANCELLED`, `resolutionType = ADMIN_CANCELLED`, mở lại tin đăng | Pass (Vitest 86/86, 21/12/2026) |

### Bổ sung ca kiểm thử đơn nguyên (F08-04)

| Mã TC | AC liên kết | Kịch bản kiểm thử | Kết quả mong đợi | Kết quả |
| --- | --- | --- | --- | --- |
| TC-F08-04-01-03-1 | AC-F08-04-01-01 | Admin khóa tài khoản có tin `ACTIVE` và đơn chờ `PENDING` | Tin `ACTIVE` chuyển sang `HIDDEN`; `PurchaseRequest` và `ExchangeOffer` đang `PENDING` liên quan chuyển sang `REJECTED` kèm thông báo | Pass (Vitest 86/86, 21/12/2026) |
| TC-F08-04-02-01-1 | AC-F08-04-02-01 | Hàng đợi ưu tiên `DISPUTED` và phân xử `ADMIN_COMPLETED` / `ADMIN_CANCELLED` | `DISPUTED` xếp trước `IN_PROGRESS`; chốt hoàn tất ghi `AdminAuditLog(COMPLETE_TRANSACTION)` và hủy mở lại tin đăng | Pass (Vitest 86/86, 21/12/2026) |
