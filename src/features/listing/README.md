# Feature: Đăng tin & Quản lý tin bán — TV3 Sprint 2

**Mũ 1:** BA Lead. Đặc tả và truy vết:
[module-tv3-listing.md](../../../docs/srs/module-tv3-listing.md).

## Chức năng đã triển khai

- `/listings/create`: Form tạo tin, danh mục/hãng từ API TV2, giá VND, tình trạng,
  năm thông số kỹ thuật, đường dẫn ảnh, tùy chọn nhận trao đổi và ghi chú.
- `/seller/listings`: Tin cá nhân đủ bảy trạng thái, lọc, phân trang, modal sửa và
  xác nhận ẩn/bỏ ẩn. `/my-listings` sử dụng alias có sẵn của trang này.
- Trang là Server Components; xác thực và truy vấn ở server. Client Components
  chỉ xử lý form/modal và gọi API, không gọi Prisma.
- Ảnh dùng URL http/https hoặc đường dẫn nội bộ; không có upload mới.

## API và tích hợp

| Method | Route | Kết quả |
|---|---|---|
| POST | `/api/listings` | 201, tin mới PENDING thuộc user từ phiên |
| GET | `/api/listings?mine=true` | `{ items, page, limit, total }` |
| PATCH | `/api/listings/[id]` | Cập nhật từng phần nội dung của chủ tin |
| PATCH | `/api/listings/[id]/hide` | ACTIVE ↔ HIDDEN, không cần body |

GET hỗ trợ `status`, `page=1`, `limit=20` (tối đa 100). Nếu truyền `sellerId`, giá trị
phải trùng phiên. Không có demo-user bypass; mọi API cần cookie JWT của TV1.
Response theo helper TV2 và `Cache-Control: no-store`. Các thao tác ghi kiểm tra
same-origin bằng helper TV1. UI quản lý gọi cùng service phía server với GET API.

`validation.ts` chuẩn hóa và whitelist trường nội dung trước khi gọi `service.ts`.
Category/Brand được kiểm tra tồn tại; specs là chuỗi JSON object giá trị đơn;
images là chuỗi JSON mảng URL. Client không được gán sellerId, status hoặc id.

## Quy tắc trạng thái

- Tạo tin luôn PENDING. Chỉ chủ tin được sửa/ẩn; quyền Admin không bỏ qua ownership.
- `isListingEditable` chặn sửa IN_TRANSACTION/SOLD/EXCHANGED.
- Sửa nội dung ACTIVE/HIDDEN → PENDING; REJECTED → PENDING để duyệt lại.
- Giữ PENDING khi sửa; lưu không đổi nội dung ACTIVE/HIDDEN giữ nguyên trạng thái.
- `assertListingTransition` kiểm tra mọi lần gửi duyệt lại và ACTIVE ↔ HIDDEN.
- Form cảnh báo trước khi sửa HIDDEN; lưu có thay đổi hiện "Chờ duyệt lại".
  Không thể bỏ ẩn tin đã PENDING để xuất bản nội dung chưa được duyệt.
- Cập nhật trong Prisma transaction, điều kiện id/sellerId/status/updatedAt cũ để
  không ghi đè thay đổi đồng thời. Luôn dùng singleton và select tường minh.

Helper TV2 đã hỗ trợ ACTIVE/HIDDEN → PENDING trên nhánh Sprint 2, nên service dùng
trực tiếp helper chung; bỏ ngoại lệ của Sprint 1. Quy tắc HIDDEN được chốt theo
[AC-F03-03-01-01](../../../specs/003-listing/spec.md).
Không bổ sung DELETE, API chi tiết riêng hoặc API kiểm duyệt trong task này.

## Kiểm chứng và chạy lại

Với môi trường local đã cài dependencies, sinh Prisma Client và seed DB theo hướng
dẫn gốc, chạy:

```bash
npm run check
npm run build
node scripts/trace-specs.mjs
npm run dev -- --webpack --hostname 127.0.0.1 --port 3180
```

`tests/listing.test.ts` có 81 test tích hợp dùng SQLite thật: tạo/validate, auth và
ownership, tham chiếu catalog, lọc/phân trang, sửa/duyệt lại, ẩn/bỏ ẩn. Test chỉ tạo
và dọn fixture của chính mình, không sửa seed hay test của thành viên khác.

Kiểm tra giao diện tùy chọn, không thêm dependency vào dự án:

```bash
node --import tsx src/features/listing/browser-check.mjs
node --env-file=.env --import tsx src/features/listing/browser-sprint2-check.mjs
```

Cần driver Playwright có sẵn bên ngoài repo: đặt `PLAYWRIGHT_MODULE` tới module
hoặc file URL của driver và `CHROME_PATH` tới Chrome/Edge. `DATABASE_URL` phải cùng
DB với dev server; server cần `JWT_SECRET` từ cấu hình local. Có thể đổi địa chỉ
bằng `LISTING_BASE_URL` và thư mục ảnh bằng `LISTING_EVIDENCE_DIR`.
Script Sprint 2 đăng ký và mở Shop bằng API hiện có, kiểm tra cảnh báo HIDDEN,
lưu không đổi, gửi duyệt lại và chặn bỏ ẩn; chạy cả desktop và mobile 390px.
Script dọn tài khoản/tin của nó trong finally. Trạng thái ACTIVE được gán riêng
cho fixture để kiểm tra TV3 mà không phụ thuộc nghiệp vụ kiểm duyệt của TV8.

Kết quả Vitest F03: 81/81 pass. Tên của 29 kịch bản TC có AC tương ứng trong
[Spec](../../../specs/003-listing/spec.md); các `it.each` chạy biến thể dữ liệu.
Ảnh bằng chứng Sprint 2 được sinh tại `src/features/listing/evidence/sprint-2/`,
chỉ giữ local và đã được ignore. Đính kèm ảnh trực tiếp vào PR khi review UI
theo AGENTS.md; không commit PNG.

Kết quả kiểm chứng tự động ngày 2026-12-08:

| Lệnh/kiểm tra | Kết quả |
|---|---|
| `npm test -- tests/listing.test.ts` | 81/81 pass |
| `npm test` | 278/278 pass, 11 file test |
| `node scripts/trace-specs.mjs` | Pass; toàn nhóm không có AC thiếu TC; F03 có đủ 29/29 TC gắn Vitest và 12/12 AC có TC |
| Browser Sprint 2 (2026-12-07) | Pass desktop/mobile; 4 ảnh local; không lỗi JavaScript/hydration hoặc tràn ngang |
| `npm run check` | Pass TypeScript và 278/278 test Vitest |
| `npm run build` | Pass biên dịch, TypeScript và sinh trang |

QA dùng dev server webpack chạy ngoài sandbox sau khi gặp reload/manifest không ổn
định trong preview; không đổi `next.config.ts` hoặc package scripts. Đã nhận bản
sửa fixture TV8 trong commit `37506ee` từ `main`; TV3 không sửa test của TV8.
Các kiểm tra bắt buộc đã pass sau khi cập nhật bản sửa này.

Nhánh: `feat/tv3-sprint2-listing-rules`. T001–T005 đã hoàn tất; cần thành viên khác
review trước khi merge. Trạng thái task và kết quả kiểm chứng cập nhật tại
[tasks.md](../../../specs/003-listing/tasks.md).
