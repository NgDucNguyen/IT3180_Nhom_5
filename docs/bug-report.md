# Báo cáo Lỗi & Nhật ký Bảo trì (Bug Report & Maintenance Log)

- **Dự án**: ElectroSwap C2C (IT3180 — Nhóm 5)
- **Người quản lý**: Thành viên 8 (`TV8` — QA / Test Lead)
- **Tổng hợp trạng thái**: **5/5 lỗi đã khắc phục triệt để (`Fixed`)** và kiểm thử hồi quy xanh 100%

---

## 1. Bảng tổng hợp các lỗi đã phát hiện và khắc phục

| Mã Bug | Phân hệ | Mức độ | Mô tả lỗi / Sai lệch đặc tả | Nguyên nhân gốc rễ & Giải pháp khắc phục | Người sửa | Trạng thái |
|---|---|---|---|---|---|---|
| `BUG-F01-01` | `F01` Auth | Cao | Tài khoản bị Admin khóa (`LOCKED`) vẫn dùng được token JWT cũ cho tới khi hết hạn | Bổ sung kiểm tra `user.status === USER_STATUS.LOCKED` ngay trong `getCurrentUser` (`src/lib/auth.ts`) | `TV1` | **Fixed** |
| `BUG-F06-01` | `F06` Transaction | Nghiêm trọng | Hai người bán/mua có thể tạo xung đột trạng thái nếu thao tác chấp nhận đồng thời (double-booking) | Bọc thao tác kiểm tra `ACTIVE` và chuyển sang `IN_TRANSACTION` trong `prisma.$transaction` nguyên tử (`src/features/transaction/service.ts`) | `TV6` | **Fixed** |
| `BUG-F03-01` | `F03` Listing | Trung bình | Người bán sửa tiêu đề/giá của tin đang ở trạng thái `HIDDEN` không quay về `PENDING`, tạo kẽ hở lách kiểm duyệt | Mở cạnh chuyển `HIDDEN → PENDING` trong `src/lib/listing-state.ts` và ép tin `HIDDEN` khi sửa nội dung phải quay về `PENDING` (`src/features/listing/service.ts`) | `TV3` | **Fixed** |
| `BUG-F08-01` | `F08` Report | Trung bình | Một người dùng có thể gửi nhiều báo cáo `PENDING` liên tiếp cho cùng một tin đăng, vi phạm `AC-F08-01-01-02` | Thêm truy vấn kiểm tra `prisma.report.findFirst({ where: { reporterId, listingId, status: "PENDING" } })` trong `createListingReport` (`src/features/admin/service.ts`), trả về `409 CONFLICT` | `TV8` | **Fixed** |
| `BUG-F08-02` | `F08` Admin | Cao | API `PATCH /api/reports/[id]` cho phép xử lý lại báo cáo đã `RESOLVED`/`DISMISSED` và chưa dùng `canTransitionListing` khi gỡ tin | Kiểm tra `report.status !== "PENDING"` trả `409 CONFLICT` và kiểm tra `canTransitionListing(listing.status, "REJECTED")` trước khi cập nhật trong `resolveReportByAdmin` (`src/features/admin/service.ts`) | `TV8` | **Fixed** |

---

## 2. Nhật ký kiểm thử hồi quy sau sửa lỗi (Regression Verification)

1. **`BUG-F08-01` & `BUG-F08-02`**: Được kiểm chứng tự động qua `TC-F08-01-01-02-2` và `TC-F08-03-01-02-1` trong `tests/report-admin.test.ts` — xác nhận trả đúng mã `409 CONFLICT` và không làm sai lệch trạng thái tin đã giao dịch (`SOLD`, `IN_TRANSACTION`, `EXCHANGED`).
2. **`BUG-F03-01`**: Được kiểm chứng tự động qua `TC-F03-03-01-01-2` trong `tests/listing.test.ts` — xác nhận sửa tin `HIDDEN` tự động đặt lại `status = "PENDING"`.
3. **Gia cố Sprint 3 (`UC-F08-05` & `UC-F08-06`)**: Kiểm chứng lọc `action` / `targetType` không hợp lệ tại `GET /api/admin/audit-logs` trả `400 VALIDATION_ERROR` (`TC-F08-05-01-02-1`), đối chiếu đầy đủ `AdminAuditLog` và `Notification` cho mọi thao tác quản trị (`TC-F08-05-02-01-1`, `TC-F08-06-01-01-1`..`TC-F08-06-01-01-4`), hiển thị nhãn `HIDDEN` và `IN_TRANSACTION` trong `src/features/admin/components/AdminDashboard.tsx`, và dọn bản ghi `adminAuditLog` / `notification` trong `afterAll` của `tests/three-actors.test.ts` trước khi xóa `User`.
4. **Kiểm tra toàn cục**: Chạy `npx vitest run`, `npm run check`, `npm run build` và `node scripts/trace-specs.mjs` để xác nhận không có lỗi biên dịch, lỗi runtime hay lệch ma trận truy vết.