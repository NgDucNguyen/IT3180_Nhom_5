# Feature: Đăng tin & Quản lý tin bán — TV3

**Mũ 1:** BA Lead. Đặc tả và truy vết:
[module-tv3-listing.md](../../../docs/srs/module-tv3-listing.md).

## Chức năng đã triển khai

- `/listings/create`: Form tạo tin, danh mục/hãng từ API TV2, giá VND, tình trạng,
  năm thông số kỹ thuật, gallery ảnh, tùy chọn nhận trao đổi và ghi chú.
- `/seller/listings`: Tin cá nhân đủ bảy trạng thái, lọc, phân trang, modal sửa và
  xác nhận ẩn/bỏ ẩn. `/my-listings` sử dụng alias có sẵn của trang này.
- Trang là Server Components; xác thực và truy vấn ở server. Client Components
  chỉ xử lý form/modal và gọi API, không gọi Prisma.
- Người bán tải JPG, PNG hoặc WebP trực tiếp trong form tạo/sửa tin. Gallery có tối
  đa 5 ảnh, mỗi ảnh tối đa 5 MB. Ảnh đầu tiên là ảnh bìa.

## API và tích hợp

| Method | Route | Kết quả |
|---|---|---|
| POST | `/api/listings` | 201, tin mới PENDING thuộc user từ phiên |
| POST | `/api/listings/upload` | 201 với `data.urls`, multipart `file` hoặc `files`, quyền SELLER |
| GET | `/api/listings?mine=true` | `{ items, page, limit, total }` |
| PATCH | `/api/listings/[id]` | Cập nhật từng phần nội dung của chủ tin |
| PATCH | `/api/listings/[id]/hide` | ACTIVE ↔ HIDDEN, không cần body |

GET hỗ trợ `status`, `page=1`, `limit=20` (tối đa 100). Nếu truyền `sellerId`, giá trị
phải trùng phiên. Không có demo-user bypass; mọi API cần cookie JWT của TV1.
Response theo helper TV2 và `Cache-Control: no-store`. Các thao tác ghi kiểm tra
same-origin bằng helper TV1. UI quản lý gọi cùng service phía server với GET API.

`validation.ts` chuẩn hóa và whitelist trường nội dung trước khi gọi `service.ts`.
Category/Brand được kiểm tra tồn tại; specs là chuỗi JSON object giá trị đơn;
gallery tạo mới hoặc chỉnh sửa chỉ nhận đường dẫn `/uploads/listings/` hoặc
`/images/`. Tin cũ vẫn sửa được thông tin khác khi giữ nguyên ảnh. Gỡ ảnh khỏi
gallery chỉ bỏ URL khỏi tin. Dữ liệu ảnh upload nằm trong `public/uploads/listings/`.
Client không được gán sellerId, status hoặc id.

Kiểm thử upload local với `npm run dev`. Với `npm start`, Next.js lập danh sách
file trong `public/` khi khởi động và trả 404 cho ảnh mới tải trong cùng phiên chạy.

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

## Hồ sơ báo cáo cuối kỳ TV3 — ngày 2026-12-11

Phân công PDF trang 11–13 được đối chiếu với code hiện tại. Hai việc sửa BUG-F03-01
và TC/trace đã hoàn tất từ Sprint 2. Hồ sơ bổ sung:

- [SRS tổng quan](../../../docs/srs/overview.md): 34 US F01–F08, 4 US Shop có AC,
  glossary, actor hierarchy và 4 Use Case Diagram tổng thể/cụm nghiệp vụ.
- [SRS TV3](../../../docs/srs/module-tv3-listing.md): 4 UC chuẩn bảng 3 cột,
  4 Activity chia làn, 4 Sequence có lỗi, State Listing và thiết kế module.
- [Mục lục SRS](../../../docs/srs/README.md): đủ 8 module và chỉ mục dùng cho báo cáo.

Ba tên file mới được gợi ý trong PDF ngoài vùng ghi TV3 được thay bằng các vị trí
trên: không tự sửa docs/diagrams hoặc docs/testing của owner khác.

### Đặc tả 12 ca UI-LST-01–12

Tiền điều kiện: server và script dùng cùng DB local, có catalog; driver Playwright
có sẵn ngoài repo và CHROME_PATH tới Edge/Chrome. Script tự đăng ký một USER rồi
mở Shop qua API để có SELLER. Guest dùng trang riêng; các fixture không dùng tài
khoản/Shop/tin seed và được dọn trong finally. Không coi pass API là pass UI.

| Mã UI | Thao tác kiểm chứng | Kết quả mong đợi | Truy vết |
|---|---|---|---|
| UI-LST-01 | Guest mở create, seller/listings, my-listings | Cả ba chuyển tới login | UC-F03-01–04, NFR-LST-02 |
| UI-LST-02 | SELLER mới mở tin của tôi, bấm Đăng tin đầu tiên | Empty State, mở đúng form tạo | UC-F03-02, AC-LST-07 |
| UI-LST-03 | Chọn catalog thật, điền giá 0 và gửi | Native validation chặn; không có POST; sửa giá hợp lệ dùng tiếp form | AC-F03-01-01-02 |
| UI-LST-04 | Giả lập API 503 rồi gửi lại sau khi bỏ giả lập | Báo lỗi, giữ title và dữ liệu để thử lại | NFR-LST-04, AC-LST-07 |
| UI-LST-05 | Tạo tin có RAM và bật trao đổi | Tin PENDING thuộc phiên, giữ specs/ghi chú, không lộ passwordHash | AC-F03-01-01-01 |
| UI-LST-06 | Sửa giá tin PENDING, tắt trao đổi | Giữ PENDING, giữ RAM, xóa exchangePreference | AC-F03-03-01-03 |
| UI-LST-07 | Hủy xác nhận ẩn; sau đó ẩn và bỏ ẩn | Hủy không ghi; ACTIVE ↔ HIDDEN, badge đúng | AC-F03-04-01-01 |
| UI-LST-08 | Lưu ACTIVE không đổi, rồi sửa giá | Không đổi giữ ACTIVE; đổi nội dung về PENDING, có thông báo duyệt lại | AC-F03-03-01-01/03 |
| UI-LST-09 | Lưu HIDDEN không đổi, rồi sửa giá và thử bỏ ẩn | Giữ status/updatedAt khi không đổi; có cảnh báo; sửa về PENDING, bỏ ẩn bị 409 | AC-F03-03-01-01/03, TC-F03-03-01-01-2/3 |
| UI-LST-10 | Tạo 22 tin PENDING, đổi trang và lọc ACTIVE rỗng | Trang 1 có 20, trang 2 có 2, không trùng; Empty State theo bộ lọc | AC-F03-02-01-01 |
| UI-LST-11 | Mở tin IN_TRANSACTION, SOLD, EXCHANGED | Không có nút sửa/ẩn, giải thích trạng thái chỉ đọc | AC-F03-03-01-02, AC-F03-04-01-02 |
| UI-LST-12 | Mobile 390px: alias, modal sửa và form tạo | Trang/modal dùng được, không tràn ngang, không có pageerror/hydration error | NFR-LST-04, AC-LST-07 |

Lần nghiệm thu ngày 2026-12-11 dùng bản build production local, tránh lỗi
JSON/Fast Refresh quan sát được ở dev server. Chạy lại bằng PowerShell:

```powershell
npm.cmd run build
npm.cmd run start -- --hostname localhost --port 3180
```

Ở terminal khác:

```powershell
$env:PLAYWRIGHT_MODULE = '<đường dẫn/file URL driver Playwright có sẵn>'
$env:CHROME_PATH = '<đường dẫn Edge hoặc Chrome>'
$env:LISTING_BASE_URL = 'http://localhost:3180'
node.exe --env-file=.env --import tsx src/features/listing/browser-check.mjs
```

Chờ server Ready trước khi chạy script; không thêm dependency vào package.json.
Kết quả có mã UI và trạng thái trong `evidence/final-report/ui-results.json`.
Ảnh và SVG chỉ giữ local; các tệp chẩn đoán lỗi nếu có cũng không commit.

### Nội dung đóng góp dùng trong báo cáo

| Dòng kỹ thuật | Phần việc TV3 và bằng chứng |
|---|---|
| API | 4 operation POST/GET/PATCH/PATCH-hide trong 3 route.ts của listing |
| UI | 3 route trang gồm alias; 2 component ListingForm/SellerListings; form, filter, pagination, sửa/ẩn/duyệt lại |
| DB | Dùng Prisma singleton, explicit select, transaction và điều kiện ghi status/updatedAt; không thay schema TV2 |
| Docs | 3 file SRS do TV3 sở hữu, F03 spec/plan/tasks và README feature; 38 US và 16 biểu đồ Mermaid |
| Test | 29 TC / 81 biến thể Vitest F03; 12 ca browser UI và hồi quy chống lách duyệt |

Bằng chứng Sprint 2: 69e395d (docs), 8e733c0 (service), 7028ae9 (UI/test).
TV2 cung cấp cạnh HIDDEN → PENDING; TV3 sử dụng helper và sửa logic service.
Không nhận code, test hoặc diagram của các thành viên khác là đóng góp TV3.

### Kịch bản trình bày TV3 khoảng một phút

“Em phụ trách BA và phân hệ đăng tin. Tài liệu truy vết từ Use Case tới tiêu chí
chấp nhận và test. Trên web, người bán vào Kênh Người bán để tạo và quản lý tin.
Điểm chính Sprint 2 là khi ẩn một tin đã duyệt rồi sửa nội dung, hệ thống đưa tin
về chờ duyệt lại, không cho tự bỏ ẩn để lách kiểm duyệt. Em demo một tin Đang bán,
ẩn tin, sửa giá rồi lưu: badge chuyển Chờ duyệt, có thông báo Chờ duyệt lại và mất
nút Bỏ ẩn. Lưu không đổi nội dung thì vẫn giữ trạng thái. Hồ sơ báo cáo có sơ đồ,
danh mục User Stories và kết quả kiểm chứng thực tế của các ca UI/API.”

### Nội dung đề xuất cho Pull Request

Tiêu đề: `docs(listing): hoàn thiện hồ sơ báo cáo và biểu đồ TV3 [TV3]`.

Chuẩn hóa đặc tả bốn UC-F03-01–04, bổ sung mô hình Actor/Use Case/Activity/Sequence
và danh mục 38 User Stories gồm Shop. Nâng script browser thành 12 ca UI có mã,
fixture riêng và bằng chứng local. Giữ nguyên nghiệp vụ Sprint 2 và schema/API
của các module khác. Ghi kết quả check/build/trace và browser thực tế trước khi
mở PR; đính kèm SVG/ảnh cần thiết, nhờ ít nhất một thành viên khác review.

Người dùng tự tạo PR; không tự tạo PR, merge hoặc gắn release tag từ tài liệu PDF.

### Kết quả nghiệm thu ngày 2026-12-11

| Kiểm chứng | Kết quả thực tế |
|---|---|
| `npm run check` | Pass TypeScript, 289/289 test trong 12 file; riêng F03 81/81 |
| `npm run build` | Pass biên dịch, TypeScript và sinh trang |
| `node scripts/trace-specs.mjs` | Pass: 8 feature, 77 AC, 116 TC; 0 AC thiếu TC; 116/116 TC gắn Vitest; riêng F03 29/29 |
| Mermaid 10.9.5 | 16/16 biểu đồ parse/render được; 16 SVG đã xuất local |
| Model balancing | 34 US canonical + 4 US Shop; 4 bảng UC đủ 6 bước; 13 cạnh Listing khớp helper |
| UI-LST-01–12 | 12/12 Pass trên production local `http://localhost:3180`, Edge 158; desktop 1280x960 và mobile 390x844 |
| Lỗi browser trong lần nghiệm thu | Không có pageerror hoặc hydration error |

Bằng chứng gốc: `evidence/final-report/ui-results.json`,
`evidence/final-report/diagrams/diagram-results.json`, 16 SVG và 6 ảnh UI.
Các bản chẩn đoán harness ban đầu được giữ riêng trong thư mục debug; kết quả
nghiệm thu là 12/12 Pass của lần chạy sau cùng, không dùng log thất bại làm kết quả cuối.

Phần TV3 trong PDF đã có nội dung tương ứng và được kiểm chứng. Không xác nhận
thay nhóm rằng slide/video/release, Vision/Backlog và các hạng mục owner khác đã
hoàn tất. Người dùng tạo PR; ảnh/SVG được đính kèm thủ công khi cần.
