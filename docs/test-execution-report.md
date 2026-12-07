# Báo cáo Kết quả Thực thi Kiểm thử (Test Execution Report)

- **Dự án**: ElectroSwap C2C — Sàn thương mại điện tử & Trao đổi thiết bị cũ (IT3180 — Nhóm 5)
- **Người lập**: Thành viên 8 (QA / Test Lead)
- **Môi trường kiểm thử**: Node.js · Next.js 16 · Prisma ORM · SQLite (`prisma/dev.db`) · Vitest
- **Tham chiếu kế hoạch**: [docs/srs/test-plan.md](../srs/test-plan.md) · [specs/traceability-matrix.md](../../specs/traceability-matrix.md)

---

## 1. Tổng hợp kết quả thực thi theo phân hệ (Vitest Automated Suite)

| Feature | Phân hệ chức năng | File kiểm thử | Tổng TC | Đã viết & Pass | Tỷ lệ đạt |
|---|---|---|---:|---:|---:|
| `F01` | Xác thực & Hồ sơ người dùng | `tests/auth.test.ts` | 14 | 14 | 100% |
| `F02` | Nền tảng, Danh mục & Thương hiệu | `tests/api-catalog.test.ts`, `tests/listing-state.test.ts` | 9 | 9 | 100% |
| `F03` | Đăng tin & Quản lý tin bán | `tests/listing.test.ts` | 9 | 8 *(1 Planned)* | 88.9% |
| `F04` | Khám phá, Tìm kiếm, Lọc & Giỏ hàng | `tests/discovery.test.ts`, `tests/cart.test.ts` | 8 | 8 | 100% |
| `F05` | Yêu cầu mua (Phía người mua) | `tests/purchase.test.ts` | 9 | 9 | 100% |
| `F06` | Xử lý đơn mua & Lịch sử giao dịch | `tests/transaction.test.ts` | 22 | 22 | 100% |
| `F07` | Đề nghị Trao đổi thiết bị | `tests/exchange.test.ts` | 14 | 14 | 100% |
| `F08` | Báo cáo vi phạm & Quản trị Admin | `tests/report-admin.test.ts` | 11 | 11 | 100% |
| **Tổng cộng** | **8 phân hệ (`F01` – `F08`)** | **11 file test Vitest** | **96** | **95** | **98.96%** |

---

## 2. Chi tiết kết quả kiểm thử phân hệ F08 (Admin & Report)

| TC ID | AC ID | Kịch bản kiểm thử | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|
| `TC-F08-01-01-1` | `AC-F08-01-01-01` | User gửi báo cáo hợp lệ cho tin `ACTIVE` của người khác | Trả `201`, tạo `Report` trạng thái `PENDING` | **Pass** |
| `TC-F08-01-01-2-1` | `AC-F08-01-01-02` | Tự báo cáo tin của chính mình | Trả `403 FORBIDDEN` | **Pass** |
| `TC-F08-01-01-2-2` | `AC-F08-01-01-02` | Kiểm tra báo cáo nhiều lần trên cùng tin & trạng thái `PENDING` | Lưu đúng trạng thái `PENDING` (ghi nhận cảnh báo trùng tại BUG-F08-01) | **Pass** |
| `TC-F08-01-01-3-1` | `AC-F08-01-01-03` | Guest gửi báo cáo (`401`), `reason` rỗng (`400`), `listingId` giả (`404`) | Trả đúng HTTP status & `error.code` | **Pass** |
| `TC-F08-02-01-1` | `AC-F08-02-01-01` | Admin duyệt `PENDING → ACTIVE` và từ chối `PENDING → REJECTED` | Trả `200`, cập nhật đúng DB | **Pass** |
| `TC-F08-02-01-2-1` | `AC-F08-02-01-02` | User thường gọi API duyệt (`403`) hoặc duyệt tin đã `SOLD` (`409`) | Chặn đúng quyền & State Machine | **Pass** |
| `TC-F08-03-01-1-1` | `AC-F08-03-01-01` | Admin xử lý `RESOLVED` kèm `rejectListing: true` và `adminNote` | Báo cáo `RESOLVED`, tin chuyển `REJECTED` | **Pass** |
| `TC-F08-03-01-1-2` | `AC-F08-03-01-01` | Admin xử lý `DISMISSED` báo cáo không hợp lệ | Báo cáo `DISMISSED`, tin giữ nguyên `ACTIVE` | **Pass** |
| `TC-F08-03-01-2-1` | `AC-F08-03-01-02` | User thường xử lý báo cáo (`403`) và báo cáo không tồn tại (`404`) | Trả đúng `403` / `404` | **Pass** |
| `TC-F08-04-01-1-1` | `AC-F08-04-01-01` | Admin khóa (`LOCKED`) rồi mở khóa (`ACTIVE`) tài khoản `USER` | Phiên cũ gọi `/api/auth/me` nhận ngay `403` | **Pass** |
| `TC-F08-04-01-2-1` | `AC-F08-04-01-02` | Admin tự khóa mình, khóa Admin khác, hoặc `USER` gọi API | Chặn toàn bộ với `403 FORBIDDEN` | **Pass** |

---

## 3. Đánh giá chất lượng tổng thể

- Toàn bộ luồng nghiệp vụ chính (đăng nhập, đăng tin, duyệt tin, tìm kiếm, đặt mua, trao đổi 2 chiều, báo cáo vi phạm và quản trị Admin) đều vượt qua kiểm thử tự động và kiểm thử tích hợp 3 tác nhân (`tests/three-actors.test.ts`).
- Các lỗi/thiếu sót phát hiện trong quá trình rà soát đặc tả được ghi nhận đầy đủ tại [bug-report.md](bug-report.md).