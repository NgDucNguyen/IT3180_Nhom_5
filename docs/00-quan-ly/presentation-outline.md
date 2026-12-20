# Đề cương báo cáo cuối kỳ — Elade C2C

20 slide gồm 2 slide mở đầu, 16 slide của 8 thành viên và 2 slide tổng kết. Khi ghép bộ slide chung, dùng ảnh giao diện và số liệu kiểm thử đã xác minh tại commit chốt. Hai slide của mỗi thành viên trình bày mục tiêu/thiết kế trước rồi đến giao diện, kiểm thử hoặc bằng chứng.

| Slide | Phụ trách | Tiêu đề | Nội dung và minh chứng |
|---:|---|---|---|
| 1 | TV1 | Elade C2C | Tên đề tài, học phần IT3180, Nhóm 5, danh sách 8 thành viên. |
| 2 | TV1 | Vấn đề, tầm nhìn và phạm vi | Thông tin tin đăng thiếu nhất quán. Trình bày giới hạn chạy local và [Product Vision](product-vision.md). |
| 3 | TV1 | Scrum và các Sprint | Kế hoạch, phân công, mục tiêu và kết quả đối chiếu. Dùng [Product Backlog](agile/product-backlog.md) và [Sprint Backlogs](agile/sprint-backlogs.md). |
| 4 | TV1 | Auth và hồ sơ | Đăng ký, đăng nhập, khóa tài khoản và cập nhật hồ sơ. Demo đổi mật khẩu tại `/profile` và đăng nhập lại bằng mật khẩu mới. Dùng [SRS Auth](../_archive-sprint3/srs/module-tv1-auth.md) và ảnh màn hình đổi mật khẩu (tham chiếu lịch sử V1, không còn liên kết hiện hành). |
| 5 | TV2 | Kiến trúc chạy local | Next.js, Prisma, SQLite, ranh giới UI, API và dữ liệu. Dùng [kiến trúc](../02-thietke/01-kien-truc-he-thong.md). |
| 6 | TV2 | Dữ liệu và mẫu thiết kế | Đối chiếu số bảng theo schema hiện hành khi trình bày; số liệu Sprint 3 là lịch sử. Nêu quan hệ User, Shop, Listing, Transaction và hai bảng mới `Notification`, `AdminAuditLog`. Minh họa cách ghi thông báo và nhật ký trong cùng giao dịch nghiệp vụ. Dùng [ERD](../02-thietke/02-thiet-ke-csdl.md) và [mẫu thiết kế](../02-thietke/design-patterns.md). |
| 7 | TV3 | Mô hình nghiệp vụ | Tác nhân, Use Case và phạm vi đăng tin. Dùng [SRS tổng quan](../_archive-sprint3/srs/overview.md) và [SRS Listing](../_archive-sprint3/srs/module-tv3-listing.md). |
| 8 | TV3 | Vòng đời tin đăng | Tạo, duyệt, sửa, ẩn và đưa tin vào giao dịch. Demo tải tối đa 5 ảnh lên local, chọn ảnh bìa và duyệt lại khi sửa ảnh tin đang hoạt động hoặc đang ẩn. Dùng [kiểm thử Listing](../../tests/listing.test.ts). |
| 9 | TV4 | Thiết kế trải nghiệm | Site Map, User Flow và wireframe. Trình bày `CompareBar` và trang `/compare` cho 2–3 thiết bị, gồm cách đọc hàng thông số khác biệt. Dùng [bộ màn hình](../02-thietke/05-thiet-ke-giao-dien.md). |
| 10 | TV4 | Khám phá, Tin đã lưu và hồ sơ công khai | Demo bộ lọc, lưu tin và mở hồ sơ công khai. Mở Lightbox từ thư viện ảnh chi tiết tin rồi dùng `NotificationBell` để xem và đánh dấu thông báo đã đọc. Dùng [SRS khám phá](../_archive-sprint3/srs/module-tv4-discovery.md). |
| 11 | TV5 | Quy trình yêu cầu mua | Giá niêm yết, giá thương lượng và lỗi yêu cầu trùng. Dùng [SRS Purchase](../_archive-sprint3/srs/module-tv5-purchase.md). |
| 12 | TV5 | Yêu cầu mua đã gửi | Modal gửi, trạng thái, lọc và hủy. Dùng [kiểm thử Purchase](../../tests/purchase.test.ts). |
| 13 | TV6 | Xử lý đơn và bảo toàn trạng thái | Chấp nhận, từ chối, một tin chỉ thuộc một giao dịch đang diễn ra. Dùng [SRS Transaction](../_archive-sprint3/srs/module-tv6-transaction.md). |
| 14 | TV6 | Xác nhận giao dịch hai chiều | Demo một ca xác nhận và trạng thái đầu ra của hai bên. Dùng [kịch bản demo](demo-script.md). |
| 15 | TV7 | Đề nghị trao đổi | Chọn hai thiết bị, tiền bù, phân quyền và kiểm tra trạng thái. Dùng [SRS Exchange](../_archive-sprint3/srs/module-tv7-exchange.md). |
| 16 | TV7 | Chấp nhận và hoàn tất trao đổi | Giải thích khóa đồng thời hai tin và kết quả hủy/hoàn tất. Dùng [kiểm thử UI Exchange](../_archive-sprint3/testing/ui-exchange.md). |
| 17 | TV8 | Báo cáo và kiểm duyệt | Người dùng báo cáo, Admin xử lý vi phạm và khóa tài khoản. Demo Admin Stats và tra Audit Log để xác định người thực hiện và lý do kiểm duyệt. Dùng [SRS Admin](../_archive-sprint3/srs/module-tv8-admin-report.md). |
| 18 | TV8 | Chiến lược và kết quả kiểm thử | Ma trận RBAC, V-Model, kiểm thử tự động và hồi quy. Kết quả nghiệm thu Sprint 3 đạt 367/367 lượt test Vitest trên 13 bộ và 172/172 mã TC gắn Vitest. Dùng [Test Plan](../03-kiemthu/00-ke-hoach-kiem-thu.md) và [báo cáo thực thi](../_archive-sprint3/testing/test-execution-report.md). |
| 19 | Cả nhóm | Demo xuyên phân hệ | Luồng thành viên đăng và duyệt tin, mua, giao dịch hai chiều, trao đổi và báo cáo. Video 5–8 phút theo kế hoạch bàn giao. |
| 20 | TV1 | Kết quả và bàn giao | Tóm tắt chức năng đã chứng minh, đầu ra theo checklist, liên kết repo, slide PDF và video. |

## Chốt bộ nộp

1. Thu minh chứng có đường dẫn file và commit hoặc PR từ từng TV. Đối chiếu tổng đóng góp theo từng dòng trước khi ghi vào Excel.
2. Ghép mỗi TV hai slide vào bộ chung. Xuất `SE_05_Slide_BaoCao.pptx` kèm PDF. Phối hợp với TV6 nhận video `SE_05_Video_Demo.mp4`.
3. Chuyển dữ liệu đã rà soát vào mẫu chính thức `172880_SE_05_Checklist.xlsx` với 8 cột họ tên. Kiểm tra link GitHub, slide và video bằng quyền xem của người nhận trước khi TV1 nộp.

## Điều chỉnh nội dung báo cáo V2

Phần II - Quản lý dự án trình bày đủ bốn mục: (1) Product Backlog: chức năng, mức ưu tiên, SP đã được nhóm chốt; (2) Sprint Backlogs: kế hoạch và phân công Sprint 1, 2, 3/Wave 0-2; (3) mức hoàn thành theo User Story/PBI từng Sprint và V2, nêu rõ phạm vi còn chờ; (4) tổng hợp nhiệm vụ kỹ thuật gắn TV1-TV8 gồm CSDL, API, UI, tài liệu và kiểm thử. Không gộp kết quả V1 với phần V2 chưa merge.

Slide Auth V2 cần minh họa: JWT tv đối chiếu DB, đổi mật khẩu thu hồi phiên khác, logout-all trong SecurityPanel, rate-limit 429, upload đúng/sai định dạng và lưu hồ sơ không mất avatar. TV5 là người thực hiện thay TV1. Bằng chứng tự động trên nhánh: 670/670 test trong 18 file; build đạt. Cần bổ sung ảnh và kiểm thử Light/Dark trước khi công bố đã nghiệm thu UI. Số 367/367 ở bảng Sprint 3 phía trên là mốc lịch sử, không phải tổng test V2.
