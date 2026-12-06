# Bằng chứng Kiểm thử (Test Evidence)

- **Dự án**: ElectroSwap C2C (IT3180 — Nhóm 5)
- **Người tổng hợp**: Thành viên 8 (QA / Test Lead)

---

## 1. Bằng chứng kiểm thử tự động (Vitest Test Suites)

Toàn bộ bộ kiểm thử tự động được lưu trữ trong thư mục `tests/` và ánh xạ trực tiếp tới từng Acceptance Criteria trong `specs/*/spec.md`:

| Bộ kiểm thử | Đường dẫn file | Số Test Cases | Minh chứng kiểm tra |
|---|---|---:|---|
| Xác thực & Hồ sơ | `tests/auth.test.ts` | 14 | Verify đăng ký, đăng nhập, khóa tài khoản `LOCKED`, CSRF, chặn leo thang `role: "ADMIN"` |
| Danh mục & Trạng thái | `tests/api-catalog.test.ts`, `tests/listing-state.test.ts` | 9 | Verify CRUD danh mục/thương hiệu Admin và bảng chuyển trạng thái `assertListingTransition` |
| Đăng tin & Quản lý tin | `tests/listing.test.ts` | 9 | Verify tạo tin mặc định `PENDING`, phân trang tin cá nhân, ẩn/hiện tin |
| Khám phá & Giỏ hàng | `tests/discovery.test.ts`, `tests/cart.test.ts` | 8 | Verify lọc đa tiêu chí, chỉ trả tin `ACTIVE`, thao tác giỏ hàng |
| Yêu cầu mua | `tests/purchase.test.ts` | 9 | Verify gửi yêu cầu mua, thương lượng giá, chặn mua trùng/tự mua |
| Giao dịch 2 chiều | `tests/transaction.test.ts` | 22 | Verify chấp nhận đơn chống tranh chấp, xác nhận 2 chiều `PURCHASE` & `EXCHANGE` |
| Đề nghị trao đổi | `tests/exchange.test.ts` | 14 | Verify đổi ngang/bù tiền, khóa đồng thời 2 tin trong transaction |
| Báo cáo & Quản trị Admin | `tests/report-admin.test.ts` | 11 | Verify gửi báo cáo, duyệt/từ chối tin `PENDING`, xử lý báo cáo + gỡ tin, khóa/mở user |
| Tích hợp 3 tác nhân (E2E) | `tests/three-actors.test.ts` | E2E | Verify luồng khép kín Seller (`an@nhom5.vn`) ↔ Admin (`admin@nhom5.vn`) ↔ Buyer (`mua@nhom5.vn`) |

---

## 2. Tài liệu & Ảnh chụp bằng chứng đính kèm trong Repository

- **Bằng chứng xác thực & phiên đăng nhập (`F01`)**: `src/features/auth/evidence/`
- **Ảnh chụp giao diện luồng trao đổi thiết bị (`F07`)**: `specs/007-exchange/screenshots/`
- **Bảng truy vết tự động 2 chiều (Spec ↔ Vitest)**: `specs/traceability-matrix.md` (sinh tự động từ script `scripts/trace-specs.mjs`)
- **Dữ liệu kiểm thử chuẩn hóa (Seed Data)**: `prisma/seed.ts` (3 tài khoản chuẩn `admin@nhom5.vn`, `an@nhom5.vn`, `mua@nhom5.vn` cùng bộ dữ liệu sản phẩm Apple đầy đủ trạng thái).