# Test Cases - UC-26: Xem thống kê tổng quan và nhật ký kiểm duyệt

- **Nguồn đặc tả:** [UC-26-xem-thong-ke-va-nhat-ky-kiem-duyet/dac-ta.md](../../../01-phantich/use-cases/UC-26-xem-thong-ke-va-nhat-ky-kiem-duyet/dac-ta.md)
- **Endpoint liên quan:** GET /api/admin/stats, GET /api/admin/audit-logs
- **Quy tắc thiết kế kiểm chứng:** Kiểm tra phân quyền 2 vai trò, toàn vẹn transaction, nhật ký kiểm duyệt và thông báo liên quan.

---

## 1. `US-26.1` - Xem thống kê tổng quan và nhật ký kiểm duyệt

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| --- | :---: | :---: | --- | --- | --- | :---: | :---: |
| **TC-26.1.1-1** | `AC-26.1.1` | Happy Path | Tài khoản đúng vai trò từ dữ liệu seed, bản ghi đích hợp lệ | Gửi yêu cầu hợp lệ tới `/api/admin/audit-logs` | HTTP 200 hoặc 201, CSDL cập nhật đúng và phát sinh thông báo/nhật ký tương ứng | Vitest + UI | Pass |
| **TC-26.1.2-1** | `AC-26.1.2` | Alternative | Đang mở hộp thoại thao tác trên giao diện | Chọn Hủy thay vì xác nhận | Đóng hộp thoại, không phát sinh request ghi xuống CSDL | UI | Pass ([ảnh](./evidence/tc-26-1-2.png), 21/12/2026) |
| **TC-26.1.3-1** | `AC-26.1.3` | Exception | Guest chưa đăng nhập, sai vai trò hoặc dữ liệu sai biên | Gửi yêu cầu vi phạm tới endpoint | HTTP 400, 401 hoặc 403 kèm mã lỗi chuẩn, CSDL không thay đổi | Vitest | Pass |
| **TC-26.1.4-1** | `AC-26.1.4` | Timeout | Giả lập gián đoạn kết nối hoặc phiên hết hạn | Bấm nút gửi trên giao diện | Mở khóa nút bấm, giữ dữ liệu đã nhập hoặc điều hướng đăng nhập | UI | Pass ([ảnh](./evidence/tc-26-1-4.png), 21/12/2026) |
| **TC-26.1.5-1** | `AC-26.1.5` | Conflict | Hai yêu cầu đồng thời trên cùng bản ghi | Gửi song song bằng Promise.all | Đúng một luồng thành công, luồng sau nhận HTTP 409 CONFLICT, CSDL toàn vẹn | Vitest | Pass |
