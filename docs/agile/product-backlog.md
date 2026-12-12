# Product Backlog — ElectroSwap C2C

18 PBI ban đầu được đối chiếu theo `main` tại `5b25e27`. Các PBI bổ sung phản ánh phần giao việc trong Sprint 3 và nền tảng Wave 0 đã merge qua PR #26 tại `1ea2207`. Cột Sprint ghi mốc ưu tiên theo WBS.

- **Ước lượng:** Story Points (SP) dùng thang tương đối 1, 2, 3, 5, 8, 13 theo độ phức tạp, phụ thuộc và rủi ro. Số điểm dưới đây là phân bổ đối chiếu để nhóm rà soát với WBS, dành cho Planning Poker. Use Case Points (UCP) dùng để kiểm tra chéo độ lớn qua số actor và luồng Use Case. Các SP không phải số UCP hoặc biên bản một phiên Planning Poker đã diễn ra.
- **Ưu tiên:** P1 là luồng bắt buộc hoặc điều kiện toàn vẹn/phân quyền. P2 là tiện ích hoặc cải thiện trải nghiệm trên luồng đã hoạt động.
- **Done:** Hành vi đã có trên `main` và có đặc tả hoặc kiểm thử đối chiếu. Mục còn sai khác nghiệp vụ được ghi riêng.

| PBI | Đầu ra / Tiêu chí chấp nhận | Phạm vi | Chủ trì | Ưu tiên | SP | Sprint | Trạng thái |
|---|---|---|---|---|---:|---:|---|
| PBI-01 | Đăng ký, đăng nhập và đăng xuất với cookie phiên | F01 | TV1 | P1 | 8 | 1 | Done |
| PBI-02 | Sửa hồ sơ qua `PATCH /api/auth/me`, lưu dữ liệu hợp lệ và cập nhật Navbar | F01 | TV1 | P1 | 5 | 2 | Done |
| PBI-03 | Trả danh mục và thương hiệu cho form đăng tin và bộ lọc | F02 | TV2 | P1 | 3 | 1 | Done |
| PBI-04 | Admin tạo và sửa danh mục, thương hiệu | F02 | TV2 | P2 | 3 | 2 | Done |
| PBI-05 | Chủ Shop tạo tin và đưa vào hàng chờ duyệt | F03 | TV3 | P1 | 8 | 1 | Done |
| PBI-06 | Chủ Shop sửa, ẩn và bỏ ẩn tin. Nội dung tin `ACTIVE` hoặc `HIDDEN` thay đổi cần duyệt lại | F03 | TV3 | P1 | 6 | 2 | Done · PR #23 |
| PBI-07 | Hiển thị tin công khai, tìm kiếm, lọc và xem chi tiết thiết bị | F04 | TV4 | P1 | 5 | 1 | Done |
| PBI-08 | Mở Shop, sửa hồ sơ Shop và xem trang gian hàng công khai | Shop | TV4 | P2 | 8 | 2 | Done |
| PBI-09 | Người đăng nhập lưu và bỏ lưu tin trong giỏ quan tâm cá nhân | F04, Cart | TV4 | P2 | 3 | 2 | Done |
| PBI-10 | Người mua gửi yêu cầu giá niêm yết hoặc thương lượng | F05 | TV5 | P1 | 5 | 2 | Done |
| PBI-11 | Người mua xem, lọc, phân trang và hủy yêu cầu đang chờ | F05 | TV5 | P1 | 3 | 2 | Done |
| PBI-12 | Người bán xử lý yêu cầu mua và khóa tin khi chấp nhận | F06 | TV6 | P1 | 5 | 2 | Done |
| PBI-13 | Hai bên xác nhận hoặc hủy giao dịch mua, xem lịch sử giao dịch | F06 | TV6 | P1 | 3 | 2 | Done |
| PBI-14 | Gửi, xem, chấp nhận, từ chối hoặc hủy đề nghị đổi thiết bị kèm tiền bù | F07 | TV7 | P1 | 13 | 3 | Done |
| PBI-15 | Khóa hai tin khi chấp nhận, mở khóa khi hủy và đánh dấu trao đổi sau hai xác nhận | F06, F07 | TV6, TV7 | P1 | 10 | 3 | Done |
| PBI-16 | Người dùng gửi báo cáo hợp lệ và bị chặn khi gửi trùng báo cáo chờ xử lý | F08 | TV8 | P1 | 5 | 2 | Done |
| PBI-17 | Admin duyệt tin, xử lý báo cáo và gỡ tin khi cần | F08 | TV8 | P1 | 10 | 4 | Done |
| PBI-18 | Admin khóa hoặc mở khóa tài khoản và xác minh Shop | F08, Shop | TV8, TV4 | P1 | 8 | 4 | Done |
| PBI-19 | Xem thống kê tin đang bán, lượt mua và trao đổi đã hoàn tất tại `/profile` | F01 | TV1 | P2 | — | 3 | Done · PR #25 |
| PBI-20 | Thêm schema, helper thông báo, nhật ký quản trị và cấu hình upload | F02 | TV2 | P1 | — | 3 | Done · PR #26 |
| PBI-21 | Đổi mật khẩu, xóa cookie và yêu cầu đăng nhập lại | F01 | TV1 | P1 | — | 3 | Đã triển khai trên nhánh TV1, chờ tích hợp |
| PBI-22 | Tải nhiều ảnh trực tiếp, chọn ảnh bìa và phóng to ảnh | F03, F04 | TV3, TV4 | P1 | — | 3 | Wave 1 · chờ tích hợp |
| PBI-23 | So sánh cấu hình từ 2–3 tin đăng | F04 | TV4 | P2 | — | 3 | Wave 1 · chờ tích hợp |
| PBI-24 | Nhận, đọc và đánh dấu thông báo từ các luồng mua, giao dịch và trao đổi | F04–F07 | TV4–TV7 | P1 | — | 3 | Wave 1 · chờ tích hợp |
| PBI-25 | Lọc lịch sử giao dịch theo loại và trạng thái | F06 | TV6 | P2 | — | 3 | Wave 1 · chờ tích hợp |
| PBI-26 | Xem thống kê vận hành và nhật ký kiểm duyệt | F08 | TV8 | P1 | — | 3 | Wave 1 · chờ tích hợp |
| PBI-27 | Tự động hóa và chạy hồi quy bốn luồng E2E Sprint 3 | QA | TV8 | P1 | — | 3 | Wave 1–2 · chờ nghiệm thu |

**Kết quả đối chiếu:** 18/18 PBI ban đầu đã có trên `main` tại `5b25e27`. Thống kê hồ sơ cũng có tại mốc này. Wave 0 bổ sung nền tảng Xử lý thông báo và Nhật ký kiểm duyệt. Dấu — ở cột SP biểu thị nhóm chưa chốt ước lượng cho mục bổ sung.

## Nguồn kiểm chứng

| Phạm vi | Đặc tả hoặc kiểm thử |
|---|---|
| F01–F08 | [Danh mục đặc tả](../../specs/README.md), [ma trận truy vết](../../specs/traceability-matrix.md) |
| Shop | [Schema Shop](../../prisma/schema.prisma), [API Shop](../../src/app/api/shop/), [PR #17](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/17) |
| Cart | [Kiểm thử Cart](../../tests/cart.test.ts), [PR #12](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/12) |
| Quy tắc duyệt lại F03 | [Checklist F03](../../specs/003-listing/tasks.md), [PR #23](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/23) |
| Sprint 3 | [Phân công](../../SPRINT-3-ASSIGNMENT.md), [thống kê hồ sơ PR #25](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/25), [Wave 0 PR #26](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/26) |
