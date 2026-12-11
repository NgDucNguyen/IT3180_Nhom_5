# Sprint Backlogs — ElectroSwap C2C

Bản đối chiếu của TV1 dựa trên [WBS](../../agileplan.tsv), [Product Backlog](product-backlog.md), lịch sử merge và kết quả kiểm tra `main` tại `ceb72cb`. Các bảng Review và Retrospective ghi nhận kết quả và việc cần theo dõi từ bằng chứng trong repo.

## Sprint 1 · 03–16/11/2026

**Mục tiêu.** Chốt nền tảng dữ liệu và kiến trúc, đặc tả chức năng, xác thực cơ bản, tạo và khám phá tin.

| WBS | Đầu ra | Người phụ trách | Trạng thái và bằng chứng |
|---|---|---|---|
| 1.1–1.2 | Phạm vi MVP, phân vùng và quy tắc nhóm | TV1, TV2, TV3 | Hoàn thành. [SRS tổng quan](../srs/overview.md), [AGENTS](../../AGENTS.md). |
| 1.3–1.5 | State Machine, Prisma/SQLite, seed và catalog | TV2, TV5, TV6 | Hoàn thành. [Trạng thái](../../src/lib/listing-state.ts), [schema](../../prisma/schema.prisma), [test catalog](../../tests/api-catalog.test.ts). |
| 1.6–1.7 | UI dùng chung, trang chủ, tìm kiếm và chi tiết | TV4 | Hoàn thành. [UI](../../src/components/ui/), [test discovery](../../tests/discovery.test.ts). |
| 1.8 | Đăng ký, đăng nhập, đăng xuất và phiên | TV1 | Hoàn thành. [Merge Auth Sprint 1](https://github.com/NgDucNguyen/IT3180_Nhom_5/commit/4a4b96c), [test Auth](../../tests/auth.test.ts). |
| 1.9 | Tạo tin bán và kiểm tra dữ liệu đầu vào | TV3 | Hoàn thành. [Merge Listing Sprint 1](https://github.com/NgDucNguyen/IT3180_Nhom_5/commit/9abbe11), [test Listing](../../tests/listing.test.ts). |
| 1.10 | Đặc tả và khung nghiệp vụ nhóm mua, giao dịch, trao đổi và Admin | TV5–TV8 | Hoàn thành. [Mục lục SRS](../srs/README.md). |
| 1.11 | Kiểm tra tích hợp và demo Sprint 1 | TV8, cả nhóm | Có kết quả kiểm tra bản tích hợp hiện tại. Kết quả buổi demo Sprint 1 cần xác nhận riêng. |

### Sprint 1 Review và Retrospective

| Hạng mục | Kết quả / Hành động |
|---|---|
| Review | Auth, catalog, tạo tin và discovery có mã hoặc kiểm thử tương ứng. Chuyển cập nhật hồ sơ và các luồng giao dịch sang Sprint 2. |
| Retrospective | Chuẩn hóa mã truy vết AC/TC qua các spec và test. Lưu kết quả demo theo commit trong lần tổng kết tiếp theo. Đây là hành động đề xuất từ rà soát repo. |

## Sprint 2 · 17–30/11/2026

**Mục tiêu.** Hoàn thiện hồ sơ, quản lý tin, yêu cầu mua, xác nhận giao dịch, giỏ quan tâm và tích hợp các luồng báo cáo, trao đổi.

| WBS | Đầu ra | Người phụ trách | Trạng thái và bằng chứng |
|---|---|---|---|
| 2.1 | Cập nhật hồ sơ và đồng bộ Navbar | TV1, TV4 | Hoàn thành. [PR #14](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/14), [checklist F01](../../specs/001-auth/tasks.md). |
| 2.2 | Dữ liệu ảnh mẫu và catalog tích hợp | TV2 | Ảnh mẫu và catalog đã tích hợp. Hạng mục hiệu năng cần số đo để chốt theo tiêu chí riêng. [PR #8](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/8), [PR #9](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/9). |
| 2.3 | Quản lý và gửi duyệt lại tin sau chỉnh sửa | TV3 | Còn tích hợp `HIDDEN → PENDING` và gắn mã test F03 trên main. [Checklist F03](../../specs/003-listing/tasks.md). |
| 2.4 | Gửi, xem và hủy yêu cầu mua | TV5 | Hoàn thành. [PR #13](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/13). |
| 2.5 | Chấp nhận, từ chối, hoàn tất và hủy giao dịch | TV6 | Hoàn thành. [PR #11](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/11). |
| 2.6 | Trao đổi trên giao diện và gửi báo cáo vi phạm | TV7, TV8 | Hoàn thành. [PR #10](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/10), [PR #15](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/15), [PR #19](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/19). |
| 2.7 | Kiểm thử tự động yêu cầu mua và giao dịch | TV5, TV6, TV8 | Hoàn thành. [Test yêu cầu mua](../../tests/purchase.test.ts), [test giao dịch](../../tests/transaction.test.ts). |
| 2.8 | Sprint Review, Retrospective, demo và kế hoạch kế tiếp | TV1, cả nhóm | Có kết quả đối chiếu trong bảng dưới. Cần xác nhận kết quả buổi họp và demo thực tế. |
| 2.9–2.10 | Mở và quản lý Shop, lưu tin trong Cart | TV4 | Hoàn thành. [PR #17](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/17), [PR #12](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/12). |

### Sprint 2 Review và Retrospective

| Hạng mục | Kết quả / Hành động |
|---|---|
| Review | Checklist tích hợp tại mốc đối chiếu có 57/62 mục được đánh dấu. Toàn bộ 5 mục mở thuộc F03. Bộ kiểm thử trên main đạt 278/278 với SQLite đã nạp seed. |
| Retrospective | Tách trạng thái triển khai, tích hợp và bàn giao. Theo dõi PR F03, tạo lại ma trận truy vết sau khi merge và xác nhận các mục bằng chứng trước khi đánh dấu Done. Đây là hành động đề xuất từ rà soát repo. |

## Theo dõi Sprint 3

Luồng trao đổi đã tích hợp qua [PR #10](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/10), hồ sơ F07 qua [PR #18](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/18) và phần giao dịch/demo F06 qua [PR #21](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/21). TV1 theo dõi tích hợp F03 và hồ sơ bàn giao. Thống kê cá nhân trên `/profile` theo [Member Guidebook](../../MEMBER-GUIDEBOOK.md) vẫn là đầu việc mở tại mốc đối chiếu.
