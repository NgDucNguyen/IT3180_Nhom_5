# Product Backlog — Elade C2C

Phần PBI/Sprint bên dưới lưu kết quả lịch sử V1, được đối chiếu theo `main` tại `e96f1f4`, sau khi hoàn tất Wave 0, Wave 1 và Wave 2 QA Sign-off của Sprint 3. Cột Sprint ghi mốc ưu tiên theo WBS.

- **Ước lượng:** Story Points (SP) dùng thang tương đối 1, 2, 3, 5, 8, 13 theo độ phức tạp, phụ thuộc và rủi ro. Số điểm dưới đây là phân bổ đối chiếu để nhóm rà soát với WBS, dành cho Planning Poker. Use Case Points (UCP) dùng để kiểm tra chéo độ lớn qua số actor và luồng Use Case. Các SP không phải số UCP hoặc biên bản một phiên Planning Poker đã diễn ra.
- **Ưu tiên:** P1 là luồng bắt buộc hoặc điều kiện toàn vẹn/phân quyền. P2 là tiện ích hoặc cải thiện trải nghiệm trên luồng đã hoạt động.
- **Done:** Hành vi đã có trên `main` và có đặc tả hoặc kiểm thử đối chiếu. Mục còn sai khác nghiệp vụ được ghi riêng.

| PBI | Đầu ra / Tiêu chí chấp nhận | Phạm vi | Chủ trì | Ưu tiên | SP | Sprint | Trạng thái |
|---|---|---|---|---|---:|---:|---|
| PBI-01 | Đăng ký, đăng nhập và đăng xuất với cookie phiên | F01 | TV1 | P1 | 8 | 1 | Done |
| PBI-02 | Sửa hồ sơ qua `PATCH /api/auth/me`, lưu dữ liệu hợp lệ và cập nhật Navbar | F01 | TV1 | P1 | 5 | 2 | Done |
| PBI-03 | Trả danh mục và thương hiệu cho form đăng tin và bộ lọc | F02 | TV2 | P1 | 3 | 1 | Done |
| PBI-04 | Admin tạo và sửa danh mục, thương hiệu | F02 | TV2 | P2 | 3 | 2 | Done |
| PBI-05 | Thành viên đăng bán tạo tin và đưa vào hàng chờ duyệt | F03 | TV3 | P1 | 8 | 1 | Done |
| PBI-06 | Thành viên đăng bán sửa, ẩn và bỏ ẩn tin. Nội dung tin `ACTIVE` hoặc `HIDDEN` thay đổi cần duyệt lại | F03 | TV3 | P1 | 6 | 2 | Done · PR #23 |
| PBI-07 | Hiển thị tin công khai, tìm kiếm, lọc và xem chi tiết thiết bị | F04 | TV4 | P1 | 5 | 1 | Done |
| PBI-08 | Mở Shop, sửa hồ sơ Shop và xem trang gian hàng công khai | Shop | TV4 | P2 | 8 | 2 | Done |
| PBI-09 | Người đăng nhập lưu và bỏ lưu tin trong tin đã lưu cá nhân | F04, Cart | TV4 | P2 | 3 | 2 | Done |
| PBI-10 | Người mua gửi yêu cầu giá niêm yết hoặc thương lượng | F05 | TV5 | P1 | 5 | 2 | Done |
| PBI-11 | Người mua xem, lọc, phân trang và hủy yêu cầu đang chờ | F05 | TV5 | P1 | 3 | 2 | Done |
| PBI-12 | Người bán xử lý yêu cầu mua và khóa tin khi chấp nhận | F06 | TV6 | P1 | 5 | 2 | Done |
| PBI-13 | Hai bên xác nhận hoặc hủy giao dịch mua, xem lịch sử giao dịch | F06 | TV6 | P1 | 3 | 2 | Done |
| PBI-14 | Gửi, xem, chấp nhận, từ chối hoặc hủy đề nghị đổi thiết bị kèm tiền bù | F07 | TV7 | P1 | 13 | 3 | Done |
| PBI-15 | Khóa hai tin khi chấp nhận, mở khóa khi hủy và đánh dấu trao đổi sau hai xác nhận | F06, F07 | TV6, TV7 | P1 | 10 | 3 | Done |
| PBI-16 | Người dùng gửi báo cáo hợp lệ và bị chặn khi gửi trùng báo cáo chờ xử lý | F08 | TV8 | P1 | 5 | 2 | Done |
| PBI-17 | Admin duyệt tin, xử lý báo cáo và gỡ tin khi cần | F08 | TV8 | P1 | 10 | 4 | Done |
| PBI-18 | Admin khóa hoặc mở khóa tài khoản và kiểm duyệt nội dung | F08, Shop | TV8, TV4 | P1 | 8 | 4 | Done |
| PBI-19 | Xem thống kê tin đang bán, lượt mua và trao đổi đã hoàn tất tại `/profile` | F01 | TV1 | P2 | — | 3 | Done · PR #25 |
| PBI-20 | Thêm schema, helper thông báo, nhật ký quản trị và cấu hình upload | F02 | TV2 | P1 | — | 3 | Done · PR #26 |
| PBI-21 | Đổi mật khẩu, xóa cookie và yêu cầu đăng nhập lại | F01 | TV1 | P1 | — | 3 | Done · PR #30 |
| PBI-22 | Tải nhiều ảnh trực tiếp, chọn ảnh bìa và phóng to ảnh | F03, F04 | TV3, TV4 | P1 | — | 3 | Done · PR #32 và #29 |
| PBI-23 | So sánh cấu hình từ 2–3 tin đăng | F04 | TV4 | P2 | — | 3 | Done · PR #29 |
| PBI-24 | Nhận, đọc và đánh dấu thông báo từ các luồng mua, giao dịch và trao đổi | F04–F07 | TV4–TV7 | P1 | — | 3 | Done · PR #29, #31, #28 và #27 |
| PBI-25 | Lọc lịch sử giao dịch theo loại và trạng thái | F06 | TV6 | P2 | — | 3 | Done · PR #28 |
| PBI-26 | Xem thống kê vận hành và nhật ký kiểm duyệt | F08 | TV8 | P1 | — | 3 | Done · PR #33 |
| PBI-27 | Tự động hóa và chạy hồi quy bốn luồng E2E Sprint 3 | QA | TV8 | P1 | — | 3 | Done · PR #33 và #35 |

**Kết quả đối chiếu:** 27/27 PBI Done trên `main` tại `e96f1f4`. Sprint 3 đã hoàn tất tích hợp và nghiệm thu. Vitest đạt 13/13 file và 367/367 test Pass (100%). Ma trận truy vết có 39 UC, 46 US, 120/120 AC có TC (100%) và 172/172 TC gắn Vitest (100%). Dấu — ở cột SP biểu thị nhóm chưa chốt ước lượng cho mục bổ sung.

## Nguồn kiểm chứng

| Phạm vi | Đặc tả hoặc kiểm thử |
|---|---|
| F01–F08 | Danh mục đặc tả (tham chiếu lịch sử V1, không còn liên kết hiện hành), [ma trận truy vết](../../_archive-sprint3/specs/traceability-matrix.md) |
| Shop | [Schema Shop](../../../prisma/schema.prisma), API Shop (tham chiếu lịch sử V1, không còn liên kết hiện hành), [PR #17](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/17) |
| Cart | [Kiểm thử Cart](../../../tests/cart.test.ts), [PR #12](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/12) |
| Quy tắc duyệt lại F03 | Checklist F03 (tham chiếu lịch sử V1, không còn liên kết hiện hành), [PR #23](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/23) |
| Sprint 3 | Phân công (tham chiếu lịch sử V1, không còn liên kết hiện hành), [thống kê hồ sơ PR #25](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/25), [Wave 0 PR #26](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/26), [sửa kiểm thử hồi quy PR #34](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/34), [Wave 2 QA Sign-off PR #35](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/35) |

## Theo dõi bổ sung V2 - Auth do TV5 tiếp nhận (20/12/2026)

Nhánh thực hiện: feat/tv5-v2-auth-takeover, xuất phát từ v2. TV5 thực hiện nhiệm vụ TV1-01..14; quyền sở hữu module vẫn theo AGENTS. Commit mới từ TV1-07 ghi [TV5], không viết lại lịch sử tác giả các commit trước. Main V1 giữ nguyên.

| Nhiệm vụ | Đầu ra V2 | Trạng thái trên nhánh |
|---|---|---|
| TV1-01..04 | tokenVersion, secret mẫu, bcrypt giả, sliding window, Unicode và Same-Origin | Code và test tự động đạt |
| TV1-05..07 | Streaming upload, dọn ảnh, ProfileForm chỉ gửi thay đổi, city tùy chỉnh, next an toàn | Code và hồi quy API đạt; giao diện cần kiểm tra lại |
| TV1-08..09 | Logout-all, SecurityPanel, metadata, loading/error | Code, test API và build đạt; UI cần kiểm tra lại |
| TV1-10..11 | Test upload, thu hồi phiên, hạn mức và phân quyền | Toàn bộ check 670/670 test trong 18 file đạt, riêng nhánh hiện tại |
| TV1-12..14 | Đặc tả UC-01..04, test cases, PM docs và nhãn archive V1 | Đã cập nhật; kiểm tra link nội bộ trước commit |

Không đổi các SP của PBI lịch sử hoặc tự nhận bản V2 đã nghiệm thu/merge. Các công việc mới dùng mã TV1-xx trong phân công; ước lượng chung cần nhóm thống nhất. Trước PR vào v2: kiểm tra Light/Dark, luồng upload rồi lưu hồ sơ, logout-all ở hai phiên và ít nhất một review.
