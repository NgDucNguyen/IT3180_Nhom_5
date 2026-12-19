# Test Cases - UC-19: Xác nhận hoàn tất giao dịch 2 chiều

- **Nguồn đặc tả:** [UC-19-xac-nhan-hoan-tat-giao-dich-2-chieu/dac-ta.md](../../../01-phantich/use-cases/UC-19-xac-nhan-hoan-tat-giao-dich-2-chieu/dac-ta.md)
- **Endpoint liên quan:** `GET /api/transactions`, `PATCH /api/transactions/[id]/confirm`, `POST /api/transactions/[id]/remind`
- **Quy tắc thiết kế kiểm chứng:** Chỉ hai participant được xác nhận; xác nhận lần đầu ghi `firstConfirmedAt`; xác nhận lặp idempotent khi còn `IN_PROGRESS`; đủ hai cờ mới kết thúc; reminder cooldown là 12 giờ; một bên xác nhận quá 72 giờ chỉ auto-complete khi reconciliation được gọi.

> **Cách đọc kết quả:** `Pass` là bằng chứng Vitest rules/service trong `tests/transaction.test.ts`, không bao gồm kiểm thử UI hay route-level Same-Origin/auth. Exact boundary (đúng 12 giờ/72 giờ) chưa được test trực tiếp và được ghi riêng.

---

## 1. `US-19.1` - Xác nhận hai chiều và chốt listing

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: | :---: |
| **TC-19.1.1-1** | `AC-19.1.1` | Happy Path | PURCHASE `IN_PROGRESS`; hai cờ false; actor là buyer | Buyer xác nhận lần đầu | Chỉ `buyerConfirmed=true`; lưu `firstConfirmedAt`; giữ `IN_PROGRESS` và listing `IN_TRANSACTION`; seller nhận notification. | `Vitest` service | Pass |
| **TC-19.1.2-1** | `AC-19.1.2` | Happy Path | PURCHASE `IN_PROGRESS`; seller đã xác nhận; listing `IN_TRANSACTION` | Buyer xác nhận | Transaction `COMPLETED`, hai cờ true, listing `SOLD`, `completedAt` và `MUTUAL_CONFIRMED` được ghi; hai bên nhận notification. | `Vitest` service | Pass |
| **TC-19.1.3-1** | `AC-19.1.3` | Happy Path | EXCHANGE `IN_PROGRESS`; cả hai listing `IN_TRANSACTION`; một bên đã xác nhận | Bên còn lại xác nhận | Transaction `COMPLETED`; cả listing chính/phụ chuyển `EXCHANGED` trong transaction; không có listing chỉ được chốt một phần. | `Vitest` service | Pass |
| **TC-19.1.4-1** | `AC-19.1.4` | Alternative | Actor đã xác nhận; Transaction vẫn `IN_PROGRESS` do đối tác chưa xác nhận | Actor gửi confirm lặp | Trả trạng thái hiện tại; không đổi cờ và không tạo notification trùng. Route-level HTTP `200` chưa được xác minh. | `Vitest` service | Pass |
| **TC-19.1.5-1** | `AC-19.1.5` | Exception | Actor ngoài giao dịch hoặc status `COMPLETED`/`DISPUTED` | Gọi rule xác nhận | Người ngoài bị `403`; status không mở cho participant bị `409`; không đổi listing/transaction. | `Vitest` rules | Pass |
| **TC-19.1.5-2** | `AC-19.1.5` | Exception | Transaction không tồn tại hoặc EXCHANGE thiếu listing phụ / listing không còn `IN_TRANSACTION` | Gọi confirm ở mức service/API | Dự kiến `404` hoặc `409`, rollback mọi thay đổi; chưa có test riêng cho toàn bộ nhánh lỗi này. | `Vitest` service/API | Chưa chạy |

## 2. `US-19.2` - Nhắc đối tác và tự hoàn tất sau 72 giờ

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: | :---: |
| **TC-19.2.1-1** | `AC-19.2.1` | Happy Path | `IN_PROGRESS`; actor là participant; đối tác chưa xác nhận; chưa có reminder gần đây | Gọi `remindTransactionPartner(actorId, id)` | Cập nhật `lastRemindedAt`; tạo đúng notification cho đối tác. | `Vitest` service | Pass |
| **TC-19.2.2-1** | `AC-19.2.2` | Boundary | `lastRemindedAt` cách hiện tại dưới 12 giờ (test hiện tại dùng 30 phút) | Gửi remind lần nữa | Domain trả `409 CONFLICT`; không gửi notification mới. | `Vitest` service | Pass |
| **TC-19.2.3-1** | `AC-19.2.3` | Boundary | `lastRemindedAt` đúng 12 giờ trước | Gửi remind | Kỳ vọng chấp nhận remind, cập nhật timestamp và gửi một notification; ngưỡng đúng 12 giờ chưa có test trực tiếp. | `Vitest` boundary | Chưa chạy |
| **TC-19.2.4-1** | `AC-19.2.4` | Boundary | Một bên xác nhận; `now = firstConfirmedAt + 72 giờ - 1 ms` | Gọi `evaluateTransactionDeadline(now)` | Kỳ vọng `WAIT_PARTNER`, chưa đổi status/listing; biên ngay trước hạn chưa được test trực tiếp. | `Vitest` boundary | Chưa chạy |
| **TC-19.2.5-1** | `AC-19.2.5` | Boundary | Một bên xác nhận; thời gian vượt `firstConfirmedAt + 72 giờ` | Chạy rule và `reconcileExpiredTransactions(now)` | Rule trả `AUTO_COMPLETE`; service đặt hai cờ true, `COMPLETED/AUTO_COMPLETED`, chốt listing `SOLD` hoặc `EXCHANGED`, gửi notification hai bên. | `Vitest` rules/service | Pass |
| **TC-19.2.5-2** | `AC-19.2.5` | Boundary | Một bên xác nhận; `now = firstConfirmedAt + 72 giờ` chính xác | Chạy reconciliation | Kỳ vọng auto-complete tại ngưỡng `>= 72 giờ`; exact boundary chưa được test trực tiếp. | `Vitest` boundary | Chưa chạy |

## 3. Kiểm thử bổ sung Elade V2 (`tests/transaction-routes.test.ts` trên `prisma/test.db`)

| Mã TC | Mã AC | Loại | Kịch bản kiểm thử | Kết quả mong đợi | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :---: |
| **TC-19-V2-01** | `AC-19.2.1` | Security | Gọi `POST .../remind` thiếu phiên, sai `Origin` (CSRF) hoặc ID không tồn tại | Trả đúng `401`, `403`, `404`. | Pass |
| **TC-19-V2-02** | `AC-19.2.2` | Concurrency | Hai request `POST .../remind` gọi song song trên cùng giao dịch | Khóa nguyên tử `lastRemindedAt`: đúng 1 trả `200`, 1 trả `409`. | Pass |
| **TC-19-V2-03** | `AC-19.2.5` | Boundary | Gọi `remind` trên giao dịch 0/2 quá 7 ngày | Trả `409` và tự động hủy (`AUTO_CANCELLED`). | Pass |
| **TC-19-V2-04** | `AC-19.1.5` | API | `GET /api/transactions?page=1&limit=2` và tham số biên `?page=0.5`, `?page=1e20` | Trả `{ items, page, limit, total }` chuẩn; biên không gây `500` (`1e20` trả `400`). | Pass |
