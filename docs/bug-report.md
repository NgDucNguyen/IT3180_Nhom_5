# Báo cáo Lỗi & Rủi ro Kỹ thuật (Bug Report)

- **Dự án**: ElectroSwap C2C (IT3180 — Nhóm 5)
- **Người lập**: Thành viên 8 (QA / Test Lead)

---

## Danh sách lỗi / sai lệch đặc tả đã ghi nhận

| Bug ID | Phân hệ | Mức độ | Mô tả chi tiết vấn đề | Hướng khắc phục / Trạng thái |
|---|---|---|---|---|
| `BUG-F01-01` | `F01` Auth | High | Thiếu kiểm tra `Origin` trên các endpoint thay đổi trạng thái (`POST /api/auth/logout`, `PATCH /api/auth/me`), tiềm ẩn rủi ro CSRF. | **Fixed** — Đã bổ sung `assertSameOrigin(request)` và kiểm chứng qua `TC-F01-03-01-02-1`. |
| `BUG-F06-01` | `F06` Transaction | Critical | Khi 2 người mua cùng gửi request vào 1 tin và chủ tin bấm chấp nhận đồng thời, có thể tạo ra 2 giao dịch cho cùng 1 tin (double-booking). | **Fixed** — Đã khóa cập nhật có điều kiện trong `prisma.$transaction` và kiểm chứng qua `TC-F06-01-01-02-1`. |
| `BUG-F08-01` | `F08` Report | Medium | Trong `src/features/admin/service.ts` (`createListingReport`), hệ thống đã chặn tự báo cáo (`403`) nhưng chưa chặn trường hợp 1 user gửi lặp lại nhiều báo cáo `PENDING` trên cùng 1 tin (`409 CONFLICT` theo `AC-F08-01-01-02`). | **Open (Known Issue)** — Đề xuất bổ sung query `prisma.report.findFirst` kiểm tra trùng `PENDING` trước khi `create`. |
| `BUG-F08-02` | `F08` Admin | Medium | Trong `resolveReportByAdmin`, khi Admin xử lý lại báo cáo đã `RESOLVED`/`DISMISSED` hoặc chọn `rejectListing: true` cho tin đã `SOLD`, hệ thống chưa ném `409 CONFLICT` theo `AC-F08-03-01-02`. | **Open (Known Issue)** — Đề xuất kiểm tra `report.status !== "PENDING"` và gọi `assertListingTransition` trước khi cập nhật. |
| `BUG-F03-01` | `F03` Listing | Medium | Khi người bán chỉnh sửa nội dung tin đang ở trạng thái `HIDDEN`, tin chưa tự động chuyển về `PENDING` để Admin duyệt lại (quy tắc chống lách duyệt `AC-F03-03-01-01`). | **In Progress** — Đã đưa vào backlog Sprint 2 của TV3 (`TC-F03-03-01-01-2`). |