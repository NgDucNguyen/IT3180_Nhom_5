# Biên bản kiểm chứng E2E UI & API: TC-20.2.6-2 - TV6 V2

Ngày kiểm tra: **21/12/2026**. Phân hệ: **TV6 - Giao dịch (`UC-20`)**, phối hợp đối chiếu vùng quản trị của **TV8**.

## 1. Môi trường và phạm vi

- Nền mã nguồn: `e1de006ae34c78aa4e766be7dc6f83f780a2db2e` (`origin/v2`), nhánh kiểm thử `test/tv6-v2-admin-dispute-evidence`.
- Không sửa mã nghiệp vụ hoặc tệp thuộc vùng TV8 (`src/features/admin/**`, `src/app/api/admin/**`).
- Next.js `16.4.6` production local (`next start`), Chrome headless `159.0.8154.108`, Node `v26.13.1`, Windows, viewport `1440 x 1050`.
- CSDL kiểm thử là **bản sao cô lập** của `prisma/test.db` trong thư mục tạm; `prisma/dev.db` và dữ liệu demo không bị tác động.
- Tệp dữ liệu máy đọc (gồm kết quả DB, network status và mã SHA-256 của 8 ảnh): [result.json](./result.json).
- Script tái hiện: [run-tc-20-2-6-2.mjs](./run-tc-20-2-6-2.mjs).

## 2. Kết quả kiểm chứng

| Hạng mục | Light Mode | Dark Mode | API Route (`tests/transaction-routes.test.ts`) |
| --- | :---: | :---: | :---: |
| Chặn thao tác không hợp lệ (`401`, `403` CSRF/USER, `400` lý do rỗng, `409` không phải `DISPUTED`) | Guard lý do rỗng: Pass | Guard lý do rỗng: Pass | Pass |
| Admin gọi `PATCH /api/admin/transactions/[id]/complete` từ UI `/admin` (HTTP `200`, `no-store`) | Pass | Pass | Pass |
| Transaction chuyển `COMPLETED`, `buyerConfirmed = true`, `sellerConfirmed = true`, `resolutionType = ADMIN_COMPLETED`, có `completedAt` và `resolutionReason` | Pass | Pass | Pass |
| Cả hai listing `EXCHANGE` (chính & đổi kèm) đều chuyển sang `EXCHANGED` | Pass | Pass | Pass |
| Ghi `AdminAuditLog` (`COMPLETE_TRANSACTION`, `targetType = TRANSACTION`, `metadata.type = EXCHANGE`, đủ 2 listingId) và hiển thị ở tab `Nhật ký kiểm duyệt` | Pass | Pass | Pass |
| Gửi đúng 1 thông báo `TRANSACTION_COMPLETED` cho `buyer` và 1 cho `seller` | Pass | Pass | Pass |

Tổng kết lượt chạy Chrome E2E: **2/2 chế độ (Light/Dark) Pass**.

## 3. Ghi nhận lỗi hiển thị/UX vùng TV8 (chưa tự sửa do ngoài phạm vi TV6)

Các lỗi dưới đây phát sinh trong `src/features/admin/components/AdminDashboard.tsx` (thuộc vùng sở hữu **TV8**), **không chặn luồng nghiệp vụ `TC-20.2.6-2`**, được báo lại để TV8 xử lý riêng:

1. **Lỗi encoding ký tự `?`**: Modal xác nhận hiển thị `Ch?t ho?n t?t tranh ch?p` / `X?c nh?n ph?n x? ch?t ho?n t?t giao d?ch ?ang tranh ch?p n?y?` / `Ch?t ho?n t?t`; nhãn tab hiển thị `Danh m?c & Th??ng hi?u`.
2. **Độ tương phản Dark Mode**: Khung lý do tranh chấp dùng lớp chữ tối trên nền tối nên khó đọc ở chế độ Dark (xem ảnh `tc-20-2-6-2-disputed-dark.png`).
3. **Thứ tự kiểm tra lý do rỗng**: Bấm `Chốt hoàn tất` khi chưa nhập lý do vẫn mở `ConfirmDialog`, chỉ báo lỗi inline sau khi bấm xác nhận trong dialog.
4. **Bộ lọc Nhật ký kiểm duyệt**: Chưa có nút lọc nhanh cho hành động `COMPLETE_TRANSACTION` (mới có `Hủy giao dịch treo`).

## 4. Ảnh minh chứng

### Light Mode

![Giao dịch EXCHANGE đang tranh chấp - Light](tc-20-2-6-2-disputed-light.png)

![Modal xác nhận chốt hoàn tất tranh chấp - Light](tc-20-2-6-2-confirm-light.png)

![Sau khi phân xử chốt hoàn tất - Light](tc-20-2-6-2-completed-light.png)

![Nhật ký kiểm duyệt ghi COMPLETE_TRANSACTION - Light](tc-20-2-6-2-audit-light.png)

### Dark Mode

![Giao dịch EXCHANGE đang tranh chấp - Dark](tc-20-2-6-2-disputed-dark.png)

![Modal xác nhận chốt hoàn tất tranh chấp - Dark](tc-20-2-6-2-confirm-dark.png)

![Sau khi phân xử chốt hoàn tất - Dark](tc-20-2-6-2-completed-dark.png)

![Nhật ký kiểm duyệt ghi COMPLETE_TRANSACTION - Dark](tc-20-2-6-2-audit-dark.png)
