# Implementation Plan: F05 — Yêu cầu mua phía người mua

**Branch**: `feat/tv5-sprint2-purchase` | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

## Summary

Thực hiện `tasks.md` theo từng phase. Đợt đầu hoàn thành T001–T006 (validation,
service, API), kèm 9 TC tích hợp để kiểm chứng trước khi cập nhật trạng thái spec.
Đợt tiếp theo hoàn thành T007–T008 (UI) và kiểm chứng T010 trên DB seed riêng.

## Technical Context

- Next.js 16 App Router, TypeScript strict, Prisma 6, SQLite local, Vitest.
- Tái sử dụng `requireUser`, `assertSameOrigin`, `ok`, `getPagination` và Prisma singleton.
- Dùng helper thực tế `assertPurchaseRequestTransition` của TV2;
  `assertRequestTransition` trong bản spec ban đầu là tên mô tả, không phải API có sẵn.
- Không thêm dependency, không sửa schema hoặc module của thành viên khác.
- Giới hạn tiền: số nguyên `0..2147483647`; message tùy chọn, tối đa 500 ký tự.

## Constitution Check

- Giữ nguyên cây F05 → 3 UC → 3 US → 7 AC → 9 TC và gắn ID vào tên test.
- Chỉ sửa code TV5, `tests/purchase.test.ts`, `specs/005-purchase/**`.
- Bảng truy vết toàn nhóm được sinh bằng script theo chỉ dẫn Sprint 2.
- Không tin buyerId/status từ client; mọi API yêu cầu phiên ACTIVE.
- Chỉ select dữ liệu cần thiết, không trả passwordHash.
- Chạy check, build và trace-specs; báo riêng các lỗi baseline ngoài phạm vi TV5.

## Project Structure

```text
specs/005-purchase/{spec,plan,tasks}.md
src/features/purchase/{validation,service,errors}.ts
src/app/api/purchase-requests/route.ts
src/app/api/purchase-requests/[id]/cancel/route.ts
tests/purchase.test.ts
src/app/buyer/requests/page.tsx
src/app/my-requests/page.tsx
src/features/purchase/components/{BuyerRequestsView,PurchaseRequestButton,PurchaseRequestForm}.tsx
src/features/purchase/http-check.ts
```

## Service và API

1. Validation không ép chuỗi/boolean/null thành giá; đọc JSON lỗi trả 400.
2. POST xác thực, chống cross-origin, kiểm tra tin/chủ tin/PENDING trùng trong
   `$transaction`, trả 201. Giá 0 được ghi nhận bằng giá niêm yết tại lúc gửi,
   giữ hành vi hiện có trên main; không đổi Listing và không tạo Transaction.
3. GET mặc định chỉ lấy yêu cầu của phiên; lọc status hợp lệ, page/limit qua helper,
   trả `{ data: { items, page, limit, total } }`, sắp xếp createdAt desc rồi id desc.
4. Giữ `listPurchaseRequests(userId, box)` và `GET ?box=received` trả mảng cho TV6
   vì trang Transaction đang sử dụng contract đó; mọi truy vấn vẫn giới hạn theo user.
5. PATCH cancel kiểm tra tồn tại, chủ yêu cầu, helper trạng thái, rồi update có điều
   kiện `status=PENDING` để không ghi đè phản hồi của người bán.

## Verification

- Viết 9 TC route integration bằng fixture riêng; dọn đúng dữ liệu fixture khi kết thúc.
- Kiểm tra giá 0/thương lượng, gửi lại, duplicate, trạng thái, quyền, validation,
  phân trang/lọc/không lộ dữ liệu, hủy và lỗi hủy.
- Bổ sung kiểm tra guest/LOCKED, cross-origin, JSON sai và biên giá/message trong các TC.
- Chỉ đổi TC sang Pass sau khi file test F05 chạy thành công; T010 chỉ hoàn tất khi
  các lệnh kiểm tra yêu cầu đều đạt.

## Kết quả Phase 1 & 2 — 2026-11-30

- T001–T006 hoàn thành; PATCH cancel đã có trên main, được giữ nguyên và kiểm thử.
- T009 hoàn thành: 9/9 TC tích hợp đạt, fixture tự dọn sau khi chạy.
- `npm run typecheck`: đạt; `npm run build`: đạt.
- `npm run check`: 203/204 test đạt. Test TV4 `getDiscoveryCatalog` tại
  `tests/discovery.test.ts:130` yêu cầu đúng 5 danh mục nhưng DB local hiện có 7.
  Cùng lỗi đã xuất hiện ở baseline (194/195 test đạt) trước thay đổi F05.
  Không sửa test TV4 hoặc xóa dữ liệu local để làm xanh kiểm tra.
- `node scripts/trace-specs.mjs`: đạt, 8 feature / 68 AC / 78 TC, không thiếu AC → TC.
  Script kiểm tra cấu trúc truy vết, không thay thế việc chạy Vitest.
- T007–T008 chưa thực hiện; T010 giữ chưa hoàn tất vì quality gate toàn dự án chưa xanh.
- Chưa commit, push hoặc mở PR trong đợt thực hiện này.

## Kết quả hoàn thiện UI — 2026-11-30

- T007 hoàn thành: Server Component nạp danh sách đã lọc/phân trang, alias giữ query;
  dùng Select/Pagination/StatusBadge/PriceText/ConfirmDialog chung. Hủy xong nạp lại tổng số
  và items; chuyển về trang hợp lệ khi hủy mục cuối của trang.
- T008 hoàn thành: form/modal riêng chọn giá niêm yết hoặc thương lượng, lời nhắn 500 ký tự,
  trạng thái đang gửi/thành công/lỗi. Component được dùng cho nút gửi lại; TV4 có thể
  import để gắn vào Action Slot (hướng dẫn trong README module), không sửa file TV4.
- Kiểm tra lại `npm run check` với DATABASE_URL trỏ DB kiểm thử riêng được tạo và seed
  từ schema hiện tại: **204/204 test đạt**, bao gồm **9/9 TC F05**. Không đổi `.env`,
  không reset/xóa dữ liệu dev.db và không sửa test của người khác.
- `npm run build`: đạt; `node scripts/trace-specs.mjs`: không thiếu AC → TC.
- Smoke test HTTP bản build: guest redirect, lọc, phân trang, alias, trạng thái sai/rỗng,
  nút gửi lại, hủy và chuyển trang sau khi hủy mục cuối đều đạt. Fixture tự dọn.
- Browser host không khả dụng: chưa kiểm thử tương tác click modal/responsive bằng browser,
  không coi smoke test HTTP là kiểm thử browser.
- Nếu chạy check bằng dev.db hiện tại, lỗi TV4 7 danh mục thay vì 5 vẫn có thể xuất hiện.
  README có lệnh tái hiện quality gate trên DB seed riêng, không che giấu lỗi baseline.
- Người dùng đã xác nhận kiểm tra luồng gửi/hủy/gửi lại trên web và yêu cầu bàn giao GitHub.
- Nhánh bàn giao: `feat/tv5-sprint2-purchase`; PR vào `main`, chờ thành viên khác review.

## Kiểm tra trước PR sau đồng bộ main — 2026-11-30

- Đồng bộ các thay đổi mới của TV2/TV4/TV7/TV8 từ main; xung đột duy nhất là
  `specs/traceability-matrix.md`, được sinh lại bằng script hiện tại.
- `npm run check`: **214/214 test đạt** trên DB seed kiểm thử riêng (9 TC F05 đạt).
- `npm run build`: đạt; smoke test HTTP bản build mới đạt.
- Truy vết toàn nhóm: 8 feature / 73 AC / 85 TC, không thiếu AC → TC.
  Riêng F05: 9/9 TC Pass và liên kết đúng tên test Vitest.
