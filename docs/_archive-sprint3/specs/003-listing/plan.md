# Implementation Plan: F03 — Quy tắc duyệt lại tin đăng Sprint 2

- **Owner**: TV3 · **Branch**: `feat/tv3-sprint2-listing-rules`.
- **Nguồn yêu cầu**: [spec.md](spec.md), [tasks.md](tasks.md),
  [phân công Sprint 2](https://github.com/NgDucNguyen/IT3180_Nhom_5/blob/81a3687/SPRINT-2-ASSIGNMENT.md).
- **Stack**: Next.js 16 App Router, TypeScript strict, Tailwind v4,
  Prisma 6 + SQLite, JWT httpOnly của TV1 và Vitest.

## Phạm vi và quyết định

1. Nội dung tin ACTIVE hoặc HIDDEN thay đổi phải về PENDING. REJECTED tiếp tục
   gửi duyệt lại về PENDING. Tin PENDING giữ trạng thái; lưu không đổi nội dung
   ACTIVE/HIDDEN không phát sinh duyệt lại.
2. Sử dụng `isListingEditable` và `assertListingTransition` của TV2. Các cạnh
   ACTIVE/HIDDEN → PENDING đã có trong helper; bỏ ngoại lệ cục bộ của Sprint 1.
3. Giữ transaction và điều kiện id/sellerId/status/updatedAt hiện tại để không
   ghi đè thay đổi đồng thời. Không đổi schema, API contract hoặc auth.
4. UI cảnh báo trước khi sửa tin HIDDEN và thông báo rõ "Chờ duyệt lại" sau
   khi lưu. Tin PENDING không được bỏ ẩn để trở lại ACTIVE.
5. Gắn ID TC/AC vào mọi test F03 hiện có, bổ sung test hồi quy chống lách duyệt,
   đồng bộ Spec và SRS. Các biến thể `it.each` là dữ liệu của cùng một TC.

## File thực hiện

| File | Công việc |
|---|---|
| `src/features/listing/service.ts` | Quy tắc đổi nội dung và helper chuyển trạng thái |
| `src/features/listing/components/ListingForm.tsx` | Cảnh báo sửa tin HIDDEN |
| `src/features/listing/components/SellerListings.tsx` | Thông báo kết quả duyệt lại |
| `tests/listing.test.ts` | Test API tích hợp và mã TC/AC |
| `src/features/listing/browser-sprint2-check.mjs` | Kiểm tra cảnh báo, trạng thái, thao tác và responsive; ảnh giữ local để đính kèm PR |
| `docs/specs/003-listing/**`, `docs/srs/module-tv3-listing.md`, `src/features/listing/README.md` | Kế hoạch, trạng thái task, đặc tả và bàn giao |

`docs/specs/traceability-matrix.md` chỉ được sinh lại bằng lệnh bắt buộc
`node scripts/trace-specs.mjs` của phân công Sprint 2; không sửa tay.
Các file nguồn ngoài TV3 giữ nguyên.

## Trình tự và kiểm chứng

1. Đặc tả các trường hợp HIDDEN thay đổi/không đổi, trạng thái khóa và lỗi dữ liệu.
2. Viết test hồi quy trước; xác nhận code cũ trả HIDDEN thay vì PENDING.
3. Cập nhật service và UI theo T001–T002, chạy lại test F03.
4. Gắn mã TC/AC theo T003–T004; cập nhật Pass sau khi kiểm thử thực sự đạt.
5. Chạy `npm run check`, `npm run build`, `node scripts/trace-specs.mjs`;
   xác nhận toàn bộ AC/TC F03 liên kết hai chiều.
6. Kiểm tra dev server trên desktop/mobile bằng tài khoản/fixture riêng;
   dọn đúng dữ liệu do kiểm thử tạo, giữ ảnh bằng chứng local trong vùng TV3.
   Không commit PNG; đính kèm ảnh vào PR theo yêu cầu UI trong AGENTS.md.
7. Đánh dấu T001–T005 hoàn tất, kiểm tra phân vùng và tạo các commit có ý nghĩa;
   push đúng nhánh cá nhân, mở PR để thành viên khác review, không tự merge.

## Rủi ro và giới hạn

- Helper TV2 là phụ thuộc dùng chung; không tự sửa helper hoặc schema khi có lỗi.
- Lỗi check/build từ module khác được báo lại cùng bằng chứng, không sửa ngoài vùng.
- Test dùng Prisma singleton, select tường minh và fixture riêng; không reset DB local.
- Các quy tắc mua/trao đổi, kiểm duyệt Admin và upload ảnh không thuộc thay đổi này.

## Hồ sơ báo cáo bổ sung — 2026-12-11

Thực hiện DOC-F03-01–06 trong spec trước khi người dùng tạo PR:

1. Chuẩn hóa SRS TV3, giữ mã UC-LST/US-LST như alias lịch sử, dùng UC-F03/US-F03
   làm định danh truy vết chính. Vẽ UC, bốn Activity, bốn Sequence và biểu đồ
   trạng thái/thiết kế cục bộ để đối chiếu với code; không sửa mô hình của TV2.
2. Trong `overview.md`, tổng hợp 34 US thật từ 8 spec và 4 US Shop đọc từ API;
   thêm glossary, actor hierarchy và bốn sơ đồ UC theo các cụm của PDF.
3. Trong `README.md` SRS, lập mục lục 8 module, đường dẫn đặc tả và chỉ dẫn dùng
   nội dung cho báo cáo; phân biệt hoàn thành TV3 với các đầu ra chung của nhóm.
4. Đặc tả 12 ca UI trong README feature; kiểm chứng bằng script browser riêng
   ở feature TV3. Chỉ tạo/xóa fixture của script, không reset/seed lại DB.
5. Render Mermaid bằng công cụ tạm ngoài dependencies repo. Xuất SVG và ảnh UI
   trong `src/features/listing/evidence/final-report/`, được ignore; không commit
   ảnh. Kiểm tra UC–Activity–Sequence–hàm/API và ghi kết quả thực tế.
6. Chạy `npm run check`, `npm run build`, `node scripts/trace-specs.mjs`, cập nhật
   task và bàn giao nội dung để người dùng tự tạo PR trên GitHub.

Template ảnh/schema trong tài liệu đính kèm là hướng dẫn trình bày, không phải
quyền thêm `ListingImage`, thay `imagesJson`, đổi dependency hoặc sửa file ngoài TV3.

## Đồng bộ PTTK/SRS Sprint 3 — 2026-12-13

Thực hiện DOC-F03-07–09 trên nhánh `docs/tv3-pttk-sprint3` tách từ main.
Phạm vi lần này là tài liệu; upload/gallery đã được triển khai và có TC trong
UC-F03-05. Các mục và số liệu Sprint 2 ở trên là hồ sơ lịch sử.

1. Đọc tám spec và ma trận truy vết để lập chỉ mục 39 UC, 46 US, 120 AC, 172 TC;
   cập nhật phạm vi, bốn sơ đồ tổng/cụm và danh mục phân hệ trong overview.
   Giữ bốn US Shop bổ trợ riêng, không cộng vào số US canonical.
2. Đặc tả UC-F03-05 trong SRS TV3 theo upload.ts, validation.ts, service.ts,
   ListingForm.tsx và API upload hiện có. Vẽ Activity và Sequence, bổ sung
   lifeline upload/validation trong Class/Module Diagram cục bộ. Upload ghi
   file và lưu Listing là hai bước riêng; không bịa transaction DB cho file.
3. Cập nhật README SRS cùng chỉ mục các UC Sprint 3. Ưu tiên mã UC của spec
   hiện hành khi nội dung PDF khác bản tích hợp, nhất là UC-F08-05/06.
4. Kiểm chứng Mermaid bằng công cụ tạm ngoài repo dependencies; SVG và log
   giữ local dưới `src/features/listing/evidence/final-report/sprint-3-docs/`.
   Đối chiếu đủ UC/US/AC/TC, tên hàm và liên kết tài liệu.
5. Chạy `npm run check`, `npm run build`, `node scripts/trace-specs.mjs`;
   ghi kết quả vào tasks, kiểm tra phân vùng, commit/push nhánh tài liệu để
   người dùng tự mở PR vào main, có ít nhất một review và Create a merge commit.

Không sửa tài liệu của owner khác, không reset/seed DB, không đổi dependency
hoặc chức năng để khớp ảnh chụp trong PDF. Giới hạn phục vụ ảnh mới bằng
`npm start` đã ghi ở T015 vẫn là điểm phối hợp với TV2, không thuộc lần cập nhật này.

## Tích hợp main và giải conflict — DOC-F03-10

1. Gộp main `d63dab6` vào nhánh `docs/tv3-pttk-sprint3`, giữ code và cấu trúc
   mới của main; chuyển phần bổ sung vào `docs/specs/003-listing/`.
2. Gộp README SRS theo nội dung Sprint 3 của TV3 và đường dẫn mới của main;
   sửa liên kết trong ba tài liệu SRS và spec/plan/tasks F03. Tài liệu/script
   đã bị xóa được ghi là lịch sử hoặc dẫn sang nguồn còn tồn tại.
3. Đối chiếu role USER/SELLER, bỏ điều kiện nâng cấp Shop; ghi đúng tiền kiểm
   tự động khi tạo tin và giữ quy tắc duyệt lại khi sửa nội dung/ảnh. Giữ các
   ID hiện có, không thay đổi chức năng, schema hoặc test để giải conflict.
4. Chạy lại check/build và render Mermaid. Thực thi lệnh trace gốc để ghi nhận
   việc script bị main xóa; kiểm tra bổ trợ bằng bản script lịch sử chạy ở thư
   mục tạm với nguồn `docs/specs/`, không ghi đè ma trận hoặc khôi phục file gốc.
5. Trước push, kiểm tra `git diff origin/main`: chỉ sáu tài liệu trong vùng
   TV3; không còn đường dẫn spec cũ hoặc conflict marker. Nhánh PR hiện tại
   được cập nhật bằng merge commit, không force push hay push lên main.

## Hoàn thiện theo TEAM-AI-PROMPTS — DOC-F03-11

- Nhánh: `feat/tv3-docs-and-business-fixes`, nền main `dcd9cfd`.
- Thực hiện test trước cho từ chối yêu cầu chờ/rollback, phiên bản stale,
  xóa tin có ràng buộc lịch sử, dọn ảnh an toàn, tên catalog/tình trạng chi tiết.
- ListingService dùng helper trạng thái/Notification của TV2, cập nhật listing
  bằng CAS trước khi đóng các yêu cầu chờ trong cùng transaction. Offer liên
  quan cả targetListingId lẫn offeredListingId; không chạm request đã kết thúc.
- DELETE chỉ dành cho chủ tin ở PENDING/HIDDEN/REJECTED, không Transaction và
  không hồ sơ PR/EO/Report/Conversation/Message. Đây là lựa chọn bảo toàn dữ liệu
  với FK hiện có; không xóa hồ sơ module khác để vượt FK. Bookmark được cascade.
- Dọn ảnh sau commit: UUID trong thư mục upload cố định, kiểm tra tham chiếu
  dùng chung, chấp nhận ENOENT; lỗi đĩa trả cờ imageCleanupPending cho kết quả
  đã lưu/xóa. Không tuyên bố DB/filesystem cùng rollback hay thêm job giả.
- Tái sử dụng validateCatalogName/validateCatalogSlug/slugifyCatalogName của TV2;
  giữ giới hạn 60 ký tự trong form, chuẩn hóa Unicode, tái dùng tên/slug tương đương.
- Form có xác nhận xóa, gửi expectedUpdatedAt, chọn nhóm tình trạng chuẩn bên
  cạnh mô tả tự nhập; trạng thái bận/lỗi không làm mất dữ liệu.
- Tạo đúng tám tài liệu TV3 được prompt giao; giữ file tổng API/QA/UI của owner
  khác. Mermaid tuân thủ CNPM khi template minh họa mâu thuẫn ký pháp actor.
- Kiểm chứng Vitest/typecheck, build, Mermaid/link/trace, UI Light/Dark desktop/
  mobile. Ảnh/log giữ local, không commit PNG. Commit/push tự động sau kiểm tra;
  trước push fetch lại main và audit toàn bộ đường dẫn thay đổi thuộc TV3.

## DOC-F03-12: Hồi quy no-op JSON và trang rỗng sau mutation

- Base đã đồng bộ main `b812c98`; nhánh giữ `feat/tv3-docs-and-business-fixes`.
- So sánh specsJson theo cấu trúc JSON, giữ phân biệt kiểu/giá trị và giữ nguyên
  JSON gốc nếu tương đương. Chỉ bỏ qua khác định dạng/thứ tự khóa, không bỏ qua
  sửa nội dung thật hoặc quy tắc gửi lại REJECTED. Không đổi thứ tự gallery.
- Trang SSR quản lý tin đưa page vượt giới hạn về trang cuối hợp lệ, giữ status
  filter. Không đổi GET API, Pagination dùng chung hoặc file của TV khác.
- Viết test hồi quy trước code, kiểm tra PR/EO/Notification/updatedAt bằng DB thật;
  test trang SSR dùng guard/redirect seam, query thật và cookie của fixture riêng.
- Kiểm chứng Browser trên snapshot riêng cho no-op legacy và ba thao tác
  sửa/ẩn/bỏ ẩn hàng cuối trang hai. Chạy check/build/trace, ghi đúng giới hạn script
  gốc còn thiếu, cập nhật TC/AC alias/tài liệu rồi commit và push.
