# Test Cases - UC-20: Hủy giao dịch và xử lý giao dịch treo

- **Nguồn đặc tả:** [UC-20-huy-giao-dich-va-xu-ly-treo/dac-ta.md](../../../01-phantich/use-cases/UC-20-huy-giao-dich-va-xu-ly-treo/dac-ta.md)
- **Endpoint liên quan:** `PATCH /api/transactions/[id]/cancel`, `POST /api/transactions/[id]/dispute`, `GET /api/transactions`, `PATCH /api/admin/transactions/[id]/cancel`, `PATCH /api/admin/transactions/[id]/complete`
- **Quy tắc thiết kế kiểm chứng:** Lý do hủy thành viên bắt buộc nếu đối tác đã xác nhận; dispute reason bắt buộc 1..500 ký tự; `DISPUTED` đóng băng hành động/deadline; reconciliation 7 ngày/72 giờ là lazy; Admin resolution ghi resolution, mở/chốt listing, audit và notification.

> **Cách đọc kết quả:** `Pass` gồm các test Vitest rules/service trong `tests/transaction.test.ts`, test route SQLite thật trong `tests/transaction-routes.test.ts` và lượt kiểm chứng Chrome E2E V2 (riêng `TC-20.2.6-2`). Route `PATCH /api/admin/transactions/[id]/complete` và nút `Chốt hoàn tất` trên `/admin` đã tồn tại trong mã hiện hành.

---

## 1. `US-20.1` - Hủy giao dịch hoặc báo tranh chấp

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: | :---: |
| **TC-20.1.1-1** | `AC-20.1.1` | Happy Path | PURCHASE `IN_PROGRESS`, chưa ai xác nhận, listing `IN_TRANSACTION` | Buyer hủy không gửi reason | `CANCELLED/USER_CANCELLED`; listing về `ACTIVE`; seller nhận notification. Route dự kiến trả `200`. | `Vitest` service | Pass |
| **TC-20.1.1-2** | `AC-20.1.1` | Happy Path | EXCHANGE `IN_PROGRESS`; hai listing `IN_TRANSACTION` | Participant hủy | Transaction `CANCELLED`; cả hai listing về `ACTIVE`; không mở một tin đơn lẻ. | `Vitest` service | Pass |
| **TC-20.1.2-1** | `AC-20.1.2` | Exception | Đối tác đã xác nhận; reason thiếu/rỗng | Gọi cancel không reason | `400 VALIDATION_ERROR`; Transaction/listing không đổi. | `Vitest` service | Pass |
| **TC-20.1.2-2** | `AC-20.1.2` | Happy Path | Đối tác đã xác nhận; reason hợp lệ | Gọi cancel với reason | `CANCELLED/USER_CANCELLED`; lưu `resolutionReason`; notification đối tác có lý do. | `Vitest` service | Pass |
| **TC-20.1.3-1** | `AC-20.1.3` | Happy Path | Participant báo dispute trên `IN_PROGRESS`; lý do hợp lệ | Gọi `disputeTransaction(actorId, id, reason)` | `DISPUTED`; lưu `disputedAt`, `disputedById`, `disputeReason`; notification gửi đối tác; listing vẫn khóa. | `Vitest` service | Pass |
| **TC-20.1.3-2** | `AC-20.1.3` | Exception | Dispute reason rỗng/khoảng trắng hoặc dài 501 ký tự | Gọi `checkDisputeReason` | `400 VALIDATION_ERROR`; không được chuyển sang `DISPUTED`. | `Vitest` rules | Pass |
| **TC-20.1.4-1** | `AC-20.1.4` | Conflict | Transaction `DISPUTED`; actor là buyer rồi seller | Gọi rule participant action | Cả hai participant nhận `409 CONFLICT`; xác nhận/hủy/nhắc bị chặn. | `Vitest` rules | Pass |
| **TC-20.1.5-1** | `AC-20.1.5` | Conflict | Confirm cuối và cancel đồng thời trên cùng `IN_PROGRESS` | Chạy hai request cạnh tranh | Một thao tác thắng; thao tác kia `409`; không cập nhật listing một phần. | `Vitest` concurrency | Chưa chạy |

## 2. `US-20.2` - Tự đối soát giao dịch treo và Admin phân xử

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: | :---: |
| **TC-20.2.1-1** | `AC-20.2.1` | Boundary | 0/2 xác nhận; `createdAt` cũ hơn 7 ngày (test hiện tại dùng 8 ngày); EXCHANGE có 2 listing | Chạy `reconcileExpiredTransactions(now)` | `CANCELLED/AUTO_CANCELLED`; cả hai listing `ACTIVE`; notification hai bên. | `Vitest` service | Pass |
| **TC-20.2.1-2** | `AC-20.2.1` | Boundary | 0/2 xác nhận; `now = createdAt + 7 ngày` chính xác | Chạy reconciliation | Kỳ vọng auto-cancel tại `>= 7 ngày`; exact boundary chưa có test trực tiếp. | `Vitest` boundary | Chưa chạy |
| **TC-20.2.2-1** | `AC-20.2.2` | Boundary | 0/2 xác nhận; Transaction còn trước 7 ngày | Chạy `evaluateTransactionDeadline(now)` | Kết quả `WAIT_BOTH`; chưa đổi trạng thái; có test ở mốc còn 5 ngày, chưa sát biên. | `Vitest` rules | Pass |
| **TC-20.2.2-2** | `AC-20.2.2` | Timeout / Assumption | Quá deadline nhưng không có GET `/api/transactions` hoặc lượt đọc Admin | Không gửi request đọc; quan sát hệ thống nền | Không có background job hiện tại; chưa thể đảm bảo tự đổi trạng thái cho tới lần reconcile phù hợp. Đây là xác nhận kiến trúc, không phải test tự động. | Kiểm tra cấu hình/runtime | Chưa chạy |
| **TC-20.2.3-1** | `AC-20.2.3` | Boundary | 1/2 xác nhận; `firstConfirmedAt` quá 72 giờ; PURCHASE listing `IN_TRANSACTION` | Chạy deadline evaluator và reconciliation | `AUTO_COMPLETE`; Transaction `COMPLETED/AUTO_COMPLETED`, hai cờ true, PURCHASE listing `SOLD` và notification hai bên. | `Vitest` rules/service | Pass |
| **TC-20.2.3-2** | `AC-20.2.3` | Boundary | 1/2 xác nhận; `now = firstConfirmedAt + 72 giờ` chính xác | Chạy reconciliation | Kỳ vọng auto-complete tại đúng ngưỡng; exact boundary chưa có test trực tiếp. | `Vitest` boundary | Chưa chạy |
| **TC-20.2.3-3** | `AC-20.2.3` | Boundary | 1/2 xác nhận; EXCHANGE có 2 listing `IN_TRANSACTION`; quá 72 giờ | Chạy reconciliation | Kỳ vọng cả hai listing `EXCHANGED`; test hiện tại auto-complete chỉ dùng PURCHASE, nên nhánh EXCHANGE này chưa được xác minh. | `Vitest` service | Chưa chạy |
| **TC-20.2.4-1** | `AC-20.2.4` | Conflict | Hai Transaction `DISPUTED`: một quá 7 ngày không ai xác nhận, một quá 72 giờ với một cờ xác nhận | Gọi `evaluateTransactionDeadline` | Cả hai trả `CLOSED`; không auto-cancel/complete và participant actions trả `409`. | `Vitest` rules | Pass |
| **TC-20.2.5-1** | `AC-20.2.5` | Admin | Transaction `DISPUTED`, listing `IN_TRANSACTION`, Admin có lý do | Gọi `cancelTransactionByAdmin` | `CANCELLED/ADMIN_CANCELLED`; listing về `ACTIVE`; audit `CANCEL_TRANSACTION`; cả hai user nhận notification. Admin route cancel hiện có. | `Vitest` service | Pass |
| **TC-20.2.6-1** | `AC-20.2.6` | Admin | Transaction `DISPUTED`, PURCHASE; Admin reason hợp lệ | Gọi `completeTransactionByAdmin` trực tiếp ở service | `COMPLETED/ADMIN_COMPLETED`; hai cờ true; listing `SOLD`; audit `COMPLETE_TRANSACTION`; notification hai bên. Chỉ xác minh service-level. | `Vitest` service | Pass |
| **TC-20.2.6-2** | `AC-20.2.6` | Integration | Transaction `DISPUTED`, `EXCHANGE` (2 listing `IN_TRANSACTION`); Admin thao tác từ `/admin` và API | Thực hiện Admin complete end-to-end | HTTP `200`, `COMPLETED/ADMIN_COMPLETED`, hai cờ true, cả hai listing `EXCHANGED`, audit `COMPLETE_TRANSACTION` và notification cho hai bên. (Ghi nhận thêm lỗi encoding/tương phản nhỏ thuộc vùng TV8 trong biên bản.) | Vitest API + Chrome/CDP Light & Dark; [biên bản và ảnh](evidence/admin-dispute-exchange-20261221/verification.md) | Pass |

## 3. Kiểm thử bổ sung Elade V2 (`tests/transaction-routes.test.ts` trên `prisma/test.db`)

| Mã TC | Mã AC | Loại | Kịch bản kiểm thử | Kết quả mong đợi | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :---: |
| **TC-20-V2-01** | `AC-20.1.1` | Validation | `PATCH .../cancel` gửi JSON hỏng (`{invalid-json`) hoặc sai kiểu `reason` | Trả `400 VALIDATION_ERROR`, giữ nguyên giao dịch `IN_PROGRESS`. | Pass |
| **TC-20-V2-02** | `AC-20.1.5` | Concurrency | Hai request hủy gọi song song (body rỗng 0-byte) | Đúng 1 trả `200`, 1 trả `409`; tin mở lại `ACTIVE`. | Pass |
| **TC-20-V2-03** | `AC-20.1.1` | Security | Hủy giao dịch có chủ tin đang `LOCKED` | Giao dịch `CANCELLED`, tin chuyển `HIDDEN` thay vì `ACTIVE`. | Pass |
| **TC-20-V2-04** | `AC-20.2.3` | Boundary | Hủy hoặc báo tranh chấp trên đơn 1/2 quá 72 giờ | Trả `409` và tự động hoàn tất (`AUTO_COMPLETED`, tin thành `SOLD`). | Pass |
| **TC-20-V2-05** | `AC-20.1.3` | Validation / Security | `POST .../dispute` thiếu phiên, CSRF sai, người ngoài, lý do rỗng / >500 ký tự | Trả đúng `401`, `403`, `400`. | Pass |
| **TC-20-V2-06** | `AC-20.1.4` | State | Báo tranh chấp đóng băng timer quá 7 ngày, chặn confirm/cancel/remind/dispute lặp | `reconcileExpiredTransactions` giữ nguyên `DISPUTED`; 4 thao tác đều trả `409`. | Pass |
| **TC-20-V2-07** | `AC-20.2.5` | Admin | `cancelTransactionByAdmin` trên đơn `DISPUTED` | Kết quả trả về phản ánh đúng `listing.status = ACTIVE` sau khi mở khóa. | Pass |
| **TC-20-V2-08** | `AC-20.2.6` | Admin / Integration | `PATCH /api/admin/transactions/[id]/complete` trên đơn `EXCHANGE` `DISPUTED` và guard `401`/`403`/`400`/`409` | Chặn đúng lỗi guard; khi hợp lệ trả `200` (`no-store`), `COMPLETED/ADMIN_COMPLETED`, cả hai listing `EXCHANGED`, ghi `AdminAuditLog` (`COMPLETE_TRANSACTION`) và gửi thông báo cho cả hai bên. | Pass |
