# SRS — Mục lục hồ sơ yêu cầu và biểu đồ

**Chủ trì tổng hợp:** TV3 (BA Lead) · **Cập nhật:** 2026-12-11.
Mỗi owner chịu trách nhiệm SRS/code/test của module mình. Việc có file không thay
thế kiểm thử và review; kết quả Pass lấy từ spec và lần chạy lệnh thật.

## 1. Đường dẫn dùng để làm báo cáo

| Nội dung | Nguồn |
|---|---|
| Phạm vi, 3 role, actor và glossary | [overview.md](overview.md), mục 1–3 |
| 4 Use Case Diagram tổng quan/cụm nghiệp vụ | overview, Hình 2.1–2.4; kế thừa actor Hình 2.0 |
| 38 User Stories gồm Shop | overview, mục 4–5: 34 US F01–F08 và 4 US-SHP |
| 4 UC tin đăng chuẩn bảng 3 cột | [module-tv3-listing.md](module-tv3-listing.md), mục 3 |
| UC, 4 Activity, 4 Sequence, State và thiết kế F03 | SRS TV3, mục 9–10 |
| 12 ca UI, kết quả chạy, đóng góp và kịch bản demo TV3 | [README feature](../../src/features/listing/README.md) |
| AC/TC chính thức và trạng thái task TV3 | [spec](../../specs/003-listing/spec.md), [tasks](../../specs/003-listing/tasks.md) |
| Ma trận truy vết sinh tự động | [traceability-matrix](../../specs/traceability-matrix.md) |

## 2. Mục lục đầy đủ tám phân hệ

| Feature / Owner | Tài liệu SRS hiện có | Spec chính thức |
|---|---|---|
| F01 / TV1 | [Auth và hồ sơ](module-tv1-auth.md) | [001-auth](../../specs/001-auth/spec.md) |
| F02 / TV2 | [Danh mục và nền tảng](module-tv2-catalog.md) | [002-catalog](../../specs/002-catalog/spec.md) |
| F03 / TV3 | [Đăng tin và quản lý tin](module-tv3-listing.md) | [003-listing](../../specs/003-listing/spec.md) |
| F04 / TV4 | [Discovery](module-tv4-discovery.md), [UI/UX](tv4-ui-and-discovery.md) | [004-discovery](../../specs/004-discovery/spec.md) |
| F05 / TV5 | [Yêu cầu mua](module-tv5-purchase.md) | [005-purchase](../../specs/005-purchase/spec.md) |
| F06 / TV6 | [Giao dịch](module-tv6-transaction.md) | [006-transaction](../../specs/006-transaction/spec.md) |
| F07 / TV7 | [Trao đổi](module-tv7-exchange.md) | [007-exchange](../../specs/007-exchange/spec.md) |
| F08 / TV8 | [Admin và báo cáo](module-tv8-admin-report.md), [test plan](test-plan.md) | [008-admin-report](../../specs/008-admin-report/spec.md) |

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
- [Test execution](../test-execution-report.md), [bug report](../bug-report.md),
  [test scenarios](../testing/test-scenarios.md), [test data](../testing/test-data.md).
- [Wireframe/màn hình](../ui/wireframes-and-screens.md), [demo chung](../demo-script.md).

Các tài liệu liên module là nguồn của owner tương ứng, không phải TV3 tự xác nhận
mọi số đếm hoặc tuyên bố 100% trong đó. Ví dụ số TC F03 hiện là 29 kịch bản/81
biến thể, không dùng con số 9 của ảnh chụp checklist cũ.

Theo phân vùng AGENTS, TV3 đặt danh mục US và UC diagram ở overview.md, các ca UI
ở README feature; không tự tạo ba file ngoài vùng được gợi ý trong PDF.
Nguồn Mermaid được commit; SVG/ảnh và log QA mới giữ local trong
`src/features/listing/evidence/final-report/` để đính kèm báo cáo/PR, không commit PNG.
Người dùng tạo PR trên GitHub sau khi nhận bàn giao; cần thành viên khác review
trước merge, không tự tạo PR hoặc release tag từ checklist tham khảo.
