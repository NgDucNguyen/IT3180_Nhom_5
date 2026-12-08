# Implementation Plan: F03 — Quy tắc duyệt lại tin đăng Sprint 2

- **Owner**: TV3 · **Branch**: `feat/tv3-sprint2-listing-rules`.
- **Nguồn yêu cầu**: [spec.md](spec.md), [tasks.md](tasks.md),
  [phân công Sprint 2](../../SPRINT-2-ASSIGNMENT.md).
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
| `specs/003-listing/**`, `docs/srs/module-tv3-listing.md`, `src/features/listing/README.md` | Kế hoạch, trạng thái task, đặc tả và bàn giao |

`specs/traceability-matrix.md` chỉ được sinh lại bằng lệnh bắt buộc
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
