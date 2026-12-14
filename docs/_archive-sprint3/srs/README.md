# SRS - Mục lục hồ sơ yêu cầu và biểu đồ

**Chủ trì tổng hợp:** TV3 (BA Lead) · **Cập nhật:** 2026-12-13 · **Mốc:** Sprint 3.
Mỗi owner chịu trách nhiệm SRS/code/test của module mình. Việc có file không thay
thế kiểm thử và review; kết quả Pass lấy từ spec và lần chạy lệnh thật.

**Hồ sơ hiện hành theo TEAM-AI-PROMPTS:** bắt đầu tại
[Phân tích chung](../01-phantich/00-phan-tich-chung.md): **26 UC, sáu máy trạng thái,
BR-01–12**. Phần TV3 gồm
[UC-07: Đăng tin](../01-phantich/use-cases/UC-07-dang-tin-thiet-bi/dac-ta.md),
[UC-08: Sửa/xóa tin](../01-phantich/use-cases/UC-08-sua-va-xoa-tin-dang/dac-ta.md),
[UC-09: Quản lý/ẩn hiện](../01-phantich/use-cases/UC-09-quan-ly-va-an-hien-tin/dac-ta.md),
[API đóng góp](../02-thietke/_api-tv3-listing.md) và bộ test được liên kết ở mỗi UC.
Kết quả mới nhất nằm tại [Phase 7](../specs/003-listing/tasks.md).

F03 hiện có **5 UC / 6 US / 38 AC / 72 TC canonical**, ánh xạ sang ba UC mới
UC-07..09; không cộng hai hệ mã thành số ca riêng. Bộ spec F01–F08 hiện có
**39 UC / 47 US / 141 AC / 208 TC**. Các bảng và kết quả Sprint 3 bên dưới là
mốc lịch sử trước DOC-F03-11; ma trận dùng chung chưa được chủ sở hữu sinh lại.

## 1. Đường dẫn dùng để làm báo cáo

| Nội dung | Nguồn |
|---|---|
| Phạm vi Elade v2, hai nhóm quyền và actor | [overview.md](overview.md), mục 1–3 |
| 4 Use Case Diagram tổng quan/cụm nghiệp vụ | overview, Hình 2.1–2.4; kế thừa actor Hình 2.0 |
| Danh mục 39 UC, 46 US, 120 AC, 172 TC canonical | overview, mục 4 và 6; [ma trận truy vết](../specs/traceability-matrix.md) |
| 4 US API Shop tương thích, không cộng vào 46 US canonical | overview, mục 5, AC-SHP và nguồn API thật |
| 5 UC tin đăng chuẩn bảng 3 cột, gồm Upload/Gallery | [module-tv3-listing.md](module-tv3-listing.md), mục 3 |
| UC, 5 Activity, 5 Sequence, State và thiết kế F03 | SRS TV3, mục 9–10; upload ở Hình 9.12–9.13 |
| 12 ca UI trước Sprint 3, đóng góp và kịch bản demo TV3 | [README feature](../specs/003-listing/tasks.md), mốc lịch sử 2026-12-11 |
| Upload/gallery đã triển khai, kết quả và giới hạn local | [tasks TV3](../specs/003-listing/tasks.md), T012–T015; SRS TV3 mục 4 |
| AC/TC chính thức và trạng thái task TV3 | [spec](../specs/003-listing/spec.md), [tasks](../specs/003-listing/tasks.md) |
| Ma trận truy vết sinh tự động | [traceability-matrix](../specs/traceability-matrix.md) |

## 2. Mục lục đầy đủ tám phân hệ

| Feature / Owner | Tài liệu SRS hiện có | Spec chính thức | UC / US | Bổ sung Sprint 3 |
|---|---|---|---|---|
| F01 / TV1 | [Auth và hồ sơ](module-tv1-auth.md) | [001-auth](../specs/001-auth/spec.md) | 5 / 6 | UC-F01-05: đổi mật khẩu tại profile |
| F02 / TV2 | [Danh mục và nền tảng](module-tv2-catalog.md) | [002-catalog](../specs/002-catalog/spec.md) | 5 / 6 | UC-F02-05: Notification, Audit Log, tối ưu Catalog; schema hiện tại 15 model |
| F03 / TV3 | [Đăng tin và quản lý tin](module-tv3-listing.md) | [003-listing](../specs/003-listing/spec.md) | 5 / 5 | UC-F03-05: upload local, gallery, chọn bìa/gỡ ảnh |
| F04 / TV4 | [Discovery](module-tv4-discovery.md), [UI/UX](../ui/wireframes-and-screens.md) | [004-discovery](../specs/004-discovery/spec.md) | 6 / 6 | UC-F04-05: compare; UC-F04-06: NotificationBell và Lightbox |
| F05 / TV5 | [Yêu cầu mua](module-tv5-purchase.md) | [005-purchase](../specs/005-purchase/spec.md) | 4 / 4 | UC-F05-04: API thông báo cá nhân và sự kiện yêu cầu mua |
| F06 / TV6 | [Giao dịch](module-tv6-transaction.md) | [006-transaction](../specs/006-transaction/spec.md) | 4 / 6 | UC-F06-04: thông báo giao dịch và lọc lịch sử |
| F07 / TV7 | [Trao đổi](module-tv7-exchange.md) | [007-exchange](../specs/007-exchange/spec.md) | 4 / 7 | UC-F07-04: thông báo vòng đời/auto-reject đề nghị |
| F08 / TV8 | [Admin và báo cáo](module-tv8-admin-report.md), [test plan](../testing/test-plan.md) | [008-admin-report](../specs/008-admin-report/spec.md) | 6 / 6 | UC-F08-05: Dashboard/Audit Log; UC-F08-06: E2E-01..04 |
| **Tổng** | **8 phân hệ** | **8 spec** | **39 / 46** | **120 AC, 172 TC canonical** |

Số đếm lấy theo bộ spec F01–F08 đã chuyển vào docs/specs; chưa bao gồm toàn bộ
Chat/Review mới trên main. Mã lấy theo spec hiện hành. F08-06 là kiểm thử E2E, không đổi thành Audit Log
theo cách gọi trong PDF; Audit Log nằm cùng Dashboard ở F08-05. Các UC nền tảng
và E2E có trong chỉ mục nhưng không tạo actor “hệ thống/DB” trên sơ đồ nghiệp vụ.
SRS owner khác là tài liệu tham chiếu, TV3 không tự sửa hoặc xác nhận hoàn tất thay owner.

## 3. Cấu trúc và quy chuẩn khi tích hợp

SRS module giữ các phần: mục tiêu/phạm vi; actor và User Stories; Use Case;
FR/API; NFR; dữ liệu/state; AC; traceability; biểu đồ và bàn giao.

Use Case dùng metadata mã/tên, actor chính/phụ, mô tả, tiền điều kiện, hậu điều kiện
thành công/thất bại. Luồng chính và ngoại lệ đều theo mẫu CNPM ba cột:

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Người dùng | Khởi phát mục tiêu nghiệp vụ |
| 2 | Hệ thống | Kiểm tra điều kiện và xử lý |
| 2a | Hệ thống | Nhánh thay thế/ngoại lệ; bảo toàn dữ liệu khi thất bại |

- Canonical hierarchy: F → UC-Fxx → US-Fxx → AC-Fxx → TC-Fxx.
- F03 giữ UC-LST/US-LST như alias để đọc lịch sử, không tạo ID trùng hoặc đổi tên TC cũ.
- Mọi AC có TC và nguồn test; tên Vitest mang `TC-Fxx-... [AC-Fxx-...]`.
- Mermaid nằm trong Markdown, có caption đánh số và diễn giải, nhãn đặc biệt đặt trong dấu kép, không HTML trong nhãn.
- Actor nằm ngoài boundary; hệ thống/SQLite không là actor. Dùng actor abstract cho OR, không nối nhiều role cùng một UC để giả OR.
- include hướng từ UC gốc tới hành vi luôn bao hàm; extend từ hành vi tùy chọn tới UC gốc và ghi guard/extension point.
- Activity có Actor/Hệ thống, một đầu bắt đầu, các nhánh quyết định có guard; đối chiếu số bước UC.
- Sequence chỉ gọi route/hàm có thật; phân biệt trang SSR gọi service với client gọi API; có activation và nhánh lỗi.
- State/đối tượng/DB khớp constants, helper và schema; không lấy bảng minh họa trong template làm quyền sửa schema.

Trước PR chứa diagram, kiểm tra chéo UC–Actor–Activity–Sequence–Method–State–Class/
ERD–UI Router và render Mermaid. Biểu đồ tổng của owner khác chỉ được tham chiếu.

## 4. Chỉ mục bổ trợ và giới hạn bàn giao

- [ERD](../diagrams/erd.md), [kiến trúc](../diagrams/architecture.md),
  [Activity tổng](../diagrams/activity-diagram.md), [Sequence tổng](../diagrams/sequence-diagram.md).
- [Test execution](../testing/test-execution-report.md), [bug report](../testing/bug-report.md),
  [test scenarios](../testing/test-scenarios.md), [test data](../testing/test-data.md).
- [Wireframe/màn hình](../ui/wireframes-and-screens.md), [demo chung](../demo-script.md).

Số liệu canonical hiện tại: F03 có 5 UC, 5 US, 17 AC và 36 TC; riêng UC-F03-05
có 5 AC/7 TC. Số lượt chạy Vitest có thể nhiều hơn số mã TC do test tham số hóa.
Kết quả chạy lại check/build/trace và render diagram được ghi tại
[tasks T016–T018](../specs/003-listing/tasks.md). Số liệu 29 TC/81 lượt test
F03 trong hồ sơ ngày 2026-12-11 là mốc trước Sprint 3.

Mốc trước tích hợp main (commit 81a3687, ngày 2026-12-13): check **367/367** (F03 **96/96**), build Turbopack
mặc định và trace đều **Pass**; **18/18 Mermaid** render thành công. Truy vết đủ
**120 AC / 172 TC**, không có AC thiếu TC, **172/172 TC** gắn Vitest.

Sau đồng bộ main d63dab6, quyền đăng tin/upload dùng USER hoặc SELLER tương thích;
không cần nâng cấp Shop. Tạo tin chạy tiền kiểm tự động, có thể ACTIVE hoặc PENDING;
sửa nội dung/ảnh ACTIVE/HIDDEN vẫn về PENDING. Kết quả chạy lại xem T019–T021.
Script scripts/trace-specs.mjs đã bị main xóa; ghi rõ kết quả lệnh gốc và kiểm tra
bổ trợ ở tasks, không dùng kết quả cũ làm bằng chứng cho bản mới.

Kết quả sau tích hợp main: check **390/390 test trong 16 file** (F03 **96/96**),
build Turbopack **Pass**, Mermaid **18/18** render Pass. Lệnh trace gốc báo thiếu
file; bản script lịch sử chạy tạm ngoài repo với nguồn docs/specs xác nhận
**120 AC / 172 TC**, đủ **172/172 TC** gắn Vitest, không AC thiếu TC. Ma trận
chung và file script bị xóa được giữ nguyên theo main; xem chi tiết tại T021.

Phần việc TV3 của `to_complete_docs_sprint3.pdf` trang 2, 4 được đặt trong ba file:
overview, README SRS và SRS module TV3. Spec/plan/tasks lưu yêu cầu và bằng chứng
bàn giao. Nguồn Mermaid được commit; SVG/ảnh và log mới giữ local trong
`src/features/listing/evidence/final-report/sprint-3-docs/`, không commit PNG.
Nhánh tài liệu: `docs/tv3-pttk-sprint3`. Người dùng tạo PR vào main, nhờ ít nhất
một thành viên khác approve và dùng **Create a merge commit**; không Squash,
không push trực tiếp lên main hoặc tạo release tag từ checklist tham khảo.
