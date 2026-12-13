# SRS — Module Đăng tin & Quản lý tin bán (TV3)

**Chủ trì:** TV3 (BA Lead) · **Sprint:** 2 và hồ sơ báo cáo · **Phiên bản:** 1.2 · **Cập nhật:** 2026-12-11.

Định danh Sprint 2 và trạng thái TC lấy từ
[F03 Spec](../../specs/003-listing/spec.md); công việc chi tiết tại
[F03 Tasks](../../specs/003-listing/tasks.md).

## 1. Mục tiêu và phạm vi

Người dùng đăng bán thiết bị điện tử, mô tả thông số, hình ảnh và nhu cầu trao đổi;
xem, sửa, ẩn hoặc bỏ ẩn tin của chính mình. Thực hiện checklist TV3 chi tiết tại
[MEMBER-GUIDEBOOK.md](../../MEMBER-GUIDEBOOK.md), bao gồm sửa và ẩn/bỏ ẩn tin.
Không triển khai xóa tin, upload ảnh, kiểm duyệt của Admin, mua hàng hoặc trao đổi.

Nguồn: [AGENTS.md](../../AGENTS.md), [tổng quan](overview.md),
[schema](../../prisma/schema.prisma),
[state machine](../../src/lib/listing-state.ts).

## 2. Actor và User Stories

| Vai trò / điều kiện truy cập | Quyền trong module |
|---|---|
| Guest | Được chuyển đến đăng nhập khi mở trang riêng; API trả 401 |
| Người bán SELLER đang ACTIVE | Tạo tin; dùng các trang quản lý tin của mình |
| Registered User đang ACTIVE | API xem/sửa/ẩn yêu cầu đăng nhập và ownership; tạo tin vẫn cần SELLER |
| User LOCKED | API trả 403; không được sử dụng phiên đã cấp |
| Admin | Duyệt tin ở module TV8; trong module này chỉ sửa/ẩn tin do mình sở hữu |

| Mã | User Story | Use Case |
|---|---|---|
| US-LST-01 | Là người bán, tôi muốn đăng thiết bị kèm giá và tình trạng để chờ duyệt bán | UC-LST-01 |
| US-LST-02 | Là người bán, tôi muốn xem trạng thái tất cả tin của mình để theo dõi | UC-LST-02 |
| US-LST-03 | Là chủ tin, tôi muốn sửa thông tin hợp lệ và gửi duyệt lại khi cần | UC-LST-03 |
| US-LST-04 | Là chủ tin, tôi muốn tạm ẩn và đăng lại tin đã duyệt | UC-LST-04 |

## 3. Use Case

Mã chính là UC-F03-01–04 / US-F03-01-01–US-F03-04-01 trong spec.
UC-LST-01–04 / US-LST-01–04 là alias lịch sử tương ứng, không phải 4 UC mới.
Trên UI, `requireListingPageUser()` chuyển Guest tới `/login`, USER tới
`/seller/upgrade`, ADMIN tới `/admin`; guard API trả mã HTTP như bảng bên dưới.

### UC-F03-01: Tạo tin đăng mới — alias UC-LST-01

| Mục | Nội dung |
|---|---|
| Mã UC / US | UC-F03-01 / US-F03-01-01 |
| Tác nhân chính / phụ | Người bán SELLER / Không có tác nhân ngoài |
| Mô tả | Đăng thiết bị kèm giá, thông số, ảnh và tùy chọn trao đổi để chờ duyệt |
| Tiền điều kiện | Phiên hợp lệ, tài khoản ACTIVE và vai trò SELLER; danh mục/hãng tham chiếu tồn tại |
| Hậu điều kiện thành công | Một Listing PENDING thuộc sellerId lấy từ phiên; chưa công khai |
| Hậu điều kiện thất bại | Không tạo tin; form giữ dữ liệu để sửa hoặc thử lại |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Người bán | Mở `/listings/create` |
| 2 | Hệ thống | Kiểm tra quyền mở trang, tải Category/Brand và hiển thị form |
| 3 | Người bán | Nhập dữ liệu, tùy chọn trao đổi và gửi form |
| 4 | Hệ thống | Nhận POST, kiểm tra origin, requireSeller, body/validation và catalog |
| 5 | Hệ thống | Tạo Listing PENDING trong transaction, chỉ select trường cần trả |
| 6 | Người bán | Nhận 201, chuyển sang Tin đăng của tôi với thông báo chờ duyệt |

| STT | Thực hiện bởi | Hành động thay thế / ngoại lệ |
|---|---|---|
| 2a | Hệ thống | Không đủ quyền mở trang → redirect theo guard; không tạo tin |
| 2b | Hệ thống | Không tải được catalog → báo lỗi và cho Thử lại; chưa cho submit |
| 4a | Hệ thống | Phiên thiếu/hỏng → 401; LOCKED, sai vai trò hoặc khác origin → 403 |
| 4b | Hệ thống | Body/JSON/giá/condition/catalog sai → 400 VALIDATION_ERROR, quay lại bước 3 |

### UC-F03-02: Xem danh sách tin của tôi — alias UC-LST-02

| Mục | Nội dung |
|---|---|
| Mã UC / US | UC-F03-02 / US-F03-02-01 |
| Tác nhân chính / phụ | Người bán, chủ tin / Không có |
| Mô tả | Xem đủ bảy trạng thái, lọc và phân trang tin cá nhân |
| Tiền điều kiện | Được mở trang quản lý; API riêng yêu cầu requireUser |
| Hậu điều kiện thành công | Chỉ tin của phiên hiện tại; thứ tự createdAt và id giảm dần |
| Hậu điều kiện thất bại | Không lộ dữ liệu người khác; không ghi DB |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Người bán | Mở `/seller/listings` hoặc `/my-listings` |
| 2 | Hệ thống | Guard trang, chuẩn hóa bộ lọc/page và lấy user.id từ phiên |
| 3 | Hệ thống | getSellerListings truy vấn items và total bằng transaction đọc |
| 4 | Hệ thống | Hiển thị tên, giá, trạng thái và thao tác phù hợp; mặc định 20 tin/trang |
| 5 | Người bán | Tùy chọn đổi bộ lọc hoặc trang; quay lại bước 2 |
| 6 | Người bán | Xem kết quả và kết thúc thao tác |

| STT | Thực hiện bởi | Hành động thay thế / ngoại lệ |
|---|---|---|
| 2a | Hệ thống | Guard UI redirect; API Guest/phiên hỏng trả 401, LOCKED/sellerId khác phiên trả 403 |
| 2b | Hệ thống | API thiếu mine=true, status sai hoặc page quá lớn → 400; trang UI bỏ status không hợp lệ trước khi query |
| 4a | Hệ thống | Chưa có tin → Empty State và nút đăng tin; bộ lọc rỗng → hướng dẫn đổi trạng thái |

Trang Server Component gọi service trực tiếp, không tự gọi GET API. GET
`/api/listings?mine=true` là hợp đồng dành cho client API và kiểm thử tích hợp.

### UC-F03-03: Chỉnh sửa tin đăng — alias UC-LST-03

| Mục | Nội dung |
|---|---|
| Mã UC / US | UC-F03-03 / US-F03-03-01 |
| Tác nhân chính / phụ | Chủ tin / Không có |
| Mô tả | Sửa nội dung và gửi duyệt lại khi thay đổi tin đã duyệt hoặc gửi lại tin REJECTED |
| Tiền điều kiện | Tin tồn tại, thuộc người gọi; isListingEditable(status) = true |
| Hậu điều kiện thành công | ACTIVE/HIDDEN đổi nội dung hoặc REJECTED → PENDING; PENDING giữ PENDING |
| Hậu điều kiện thất bại | Không ghi nội dung hoặc trạng thái mới; id/sellerId giữ nguyên |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Chủ tin | Chọn Sửa tin trong danh sách cá nhân |
| 2 | Hệ thống | Mở modal với dữ liệu cũ và cảnh báo duyệt lại khi phù hợp |
| 3 | Chủ tin | Sửa nội dung và gửi PATCH `/api/listings/[id]` |
| 4 | Hệ thống | Kiểm tra origin/phiên/body, ownership, trạng thái và tham chiếu catalog |
| 5 | Hệ thống | Tính changed/needsReview; dùng helper trạng thái và cập nhật có điều kiện trong transaction |
| 6 | Chủ tin | Nhận 200; modal đóng, danh sách cập nhật và thông báo Chờ duyệt lại khi đã gửi duyệt |

| STT | Thực hiện bởi | Hành động thay thế / ngoại lệ |
|---|---|---|
| 3a | Chủ tin | Hủy chỉnh sửa → đóng modal, không gửi PATCH |
| 4a | Hệ thống | Phiên thiếu/hỏng → 401; khóa/sai chủ/khác origin → 403; id không tồn tại → 404 |
| 4b | Hệ thống | Patch rỗng/JSON hoặc nội dung/catalog sai → 400; giữ form để sửa |
| 4c | Hệ thống | IN_TRANSACTION/SOLD/EXCHANGED → 409 CONFLICT |
| 5a | Hệ thống | Lưu không đổi ACTIVE/HIDDEN → trả tin cũ, giữ status và updatedAt; REJECTED vẫn được gửi duyệt |
| 5b | Hệ thống | Điều kiện id/sellerId/status/updatedAt không còn khớp → 409 và rollback |

Không thể bỏ ẩn PENDING để lách duyệt: API hide trả 409. Trạng thái trên badge là
Chờ duyệt; thông báo sau lưu ghi rõ Chờ duyệt lại.

### UC-F03-04: Ẩn/Bỏ ẩn tin — alias UC-LST-04

| Mục | Nội dung |
|---|---|
| Mã UC / US | UC-F03-04 / US-F03-04-01 |
| Tác nhân chính / phụ | Chủ tin / Không có |
| Mô tả | Tạm dừng hoặc khôi phục hiển thị một tin đã được duyệt |
| Tiền điều kiện | Tin thuộc người gọi, trạng thái ACTIVE hoặc HIDDEN |
| Hậu điều kiện thành công | ACTIVE ↔ HIDDEN; HIDDEN không công khai và không nhận yêu cầu mới |
| Hậu điều kiện thất bại | Không đổi trạng thái hoặc nội dung |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | Chủ tin | Chọn Ẩn tin hoặc Bỏ ẩn |
| 2 | Hệ thống | Hiển thị hộp xác nhận đúng hành động |
| 3 | Chủ tin | Xác nhận, gửi PATCH `/api/listings/[id]/hide` |
| 4 | Hệ thống | Kiểm tra origin, phiên, ownership và assertListingTransition |
| 5 | Hệ thống | Ghi trạng thái có điều kiện trong transaction |
| 6 | Chủ tin | Nhận 200; badge và các nút thao tác cập nhật |

| STT | Thực hiện bởi | Hành động thay thế / ngoại lệ |
|---|---|---|
| 3a | Chủ tin | Hủy xác nhận → không gọi API, giữ trạng thái |
| 4a | Hệ thống | Phiên hỏng → 401; khóa/sai chủ/khác origin → 403; không có tin → 404 |
| 4b | Hệ thống | PENDING/REJECTED/IN_TRANSACTION/SOLD/EXCHANGED → 409 |
| 5a | Hệ thống | Trạng thái/updatedAt đổi đồng thời → 409 và rollback |

## 4. Yêu cầu chức năng và hợp đồng API

| Mã | Yêu cầu | API/UI |
|---|---|---|
| FR-LST-01 | Tạo tin thuộc phiên hiện tại, bắt buộc PENDING | POST `/api/listings` |
| FR-LST-02 | Xem đủ bảy trạng thái, lọc và phân trang tin của mình | GET `/api/listings?mine=true` |
| FR-LST-03 | Sửa từng phần các trường nội dung, bảo vệ ownership và trạng thái | PATCH `/api/listings/[id]` |
| FR-LST-04 | Ẩn/bỏ ẩn qua helper dùng chung | PATCH `/api/listings/[id]/hide` |
| FR-LST-05 | Form tạo/sửa dùng Category/Brand thật, thông số và tùy chọn trao đổi | `/listings/create`, modal sửa |
| FR-LST-06 | Danh sách riêng với StatusBadge, PriceText, phân trang, trạng thái rỗng | `/seller/listings`, `/my-listings` |

### Payload tạo tin

```json
{
  "title": "Laptop Dell Inspiron 15",
  "description": "Máy hoạt động tốt, màn hình không trầy xước.",
  "price": 8500000,
  "condition": "GOOD",
  "categoryId": "id-danh-muc-tu-api",
  "brandId": null,
  "specsJson": "{\"screen\":\"15.6 inch\",\"cpu\":\"Intel i5\",\"ram\":\"16GB\",\"storage\":\"512GB SSD\",\"battery\":\"Tốt\"}",
  "imagesJson": "[\"/images/placeholder-device.svg\"]",
  "allowExchange": true,
  "exchangePreference": "Muốn đổi máy tính bảng"
}
```

PATCH nhận một hoặc nhiều trường nội dung trên. Các trường hệ thống như sellerId,
status, id và thời gian không được lấy từ payload để ghi DB. Khi tắt allowExchange,
exchangePreference được xóa về null. Brand, specs, images và ghi chú có thể để null.

GET bắt buộc `mine=true`; `sellerId` tùy chọn chỉ được trùng với phiên. Hỗ trợ
`status`, `page=1`, `limit=20` (tối đa 100), trả
`{ "data": { "items": [], "page": 1, "limit": 20, "total": 0 } }`.
Không triển khai API tìm kiếm công khai thay cho module TV4.

API thành công trả `{ "data": ... }`; lỗi trả
`{ "error": { "code": "...", "message": "..." } }` qua helper của TV2.
Mọi response riêng tư đặt `Cache-Control: no-store`.

## 5. Yêu cầu phi chức năng

- NFR-LST-01: TypeScript strict; không dependency mới, SQL thô hoặc Prisma Client mới.
- NFR-LST-02: Phiên JWT httpOnly qua helper TV1; kiểm tra same-origin khi ghi;
  kiểm tra ownership phía server; Prisma select tường minh, không trả passwordHash.
- NFR-LST-03: Cập nhật trạng thái và nội dung trong transaction, kiểm tra trạng thái
  và updatedAt cũ để không ghi đè thay đổi đồng thời.
- NFR-LST-04: Dùng UI kit TV4; form có label, lỗi đọc được, trạng thái đang lưu;
  bố cục hoạt động trên desktop và mobile; xác nhận trước khi ẩn/bỏ ẩn.
- NFR-LST-05: Kiểm thử tích hợp với SQLite, dọn dữ liệu chỉ do test tạo;
  chạy `npm run check`, `npm run build` và kiểm tra giao diện trên dev server.

## 6. Ràng buộc dữ liệu và trạng thái

| Trường | Ràng buộc |
|---|---|
| title | Chuỗi được trim, 5–120 ký tự |
| description | Chuỗi được trim, ít nhất 10 ký tự |
| price | Số nguyên VND, 1–2.147.483.647 (giới hạn Prisma Int) |
| condition | Thuộc CONDITION_VALUES từ constants của TV2 |
| categoryId | Bắt buộc, Category tồn tại |
| brandId | Không bắt buộc; nếu có, Brand tồn tại |
| specsJson | Chuỗi JSON biểu diễn object thông số, giá trị chuỗi/số/boolean, hoặc null |
| imagesJson | Chuỗi JSON biểu diễn mảng đường dẫn ảnh nội bộ hoặc URL http/https, hoặc null |
| allowExchange | Boolean, mặc định false |
| exchangePreference | Chuỗi hoặc null, chỉ giữ khi nhận trao đổi |

Các biểu đồ có caption, guard và phân làn nằm ở mục 9; mỗi bước 1–6 trong
bảng UC được giữ nguyên số trên Activity tương ứng.

**Điểm phối hợp TV2 (Sprint 2):** Helper dùng chung đã có ACTIVE/HIDDEN → PENDING.
Service TV3 gọi `assertListingTransition` cho mọi trường hợp gửi duyệt lại,
bao gồm REJECTED → PENDING; không còn ngoại lệ cục bộ của Sprint 1.
Quy tắc sửa HIDDEN giữ HIDDEN trước đây được thay bằng duyệt lại khi có đổi nội dung,
theo AC-F03-03-01-01 của phân công Sprint 2. Lưu không đổi vẫn giữ HIDDEN.

## 7. Tiêu chí chấp nhận

- AC-LST-01: Tạo tin hợp lệ trả 201/PENDING; sellerId từ phiên, status giả bị bỏ qua.
- AC-LST-02: Giá <= 0, số lẻ, vượt Int; title/description/condition/JSON sai hoặc
  danh mục/hãng không tồn tại đều trả 400 và không ghi tin.
- AC-LST-03: Guest không đọc/ghi tin riêng; user khóa bị chặn; user khác không sửa/ẩn
  hoặc truy vấn tin riêng bằng sellerId.
- AC-LST-04: GET tin của mình có đủ trạng thái, đúng phân trang và thứ tự mới nhất.
- AC-LST-05: Sửa ACTIVE/HIDDEN có đổi nội dung hoặc REJECTED trả PENDING; chặn sửa
  IN_TRANSACTION/SOLD/EXCHANGED; không cho tự duyệt bằng payload.
- AC-LST-06: Ẩn ACTIVE → HIDDEN, bỏ ẩn HIDDEN → ACTIVE; trạng thái khác trả 409.
- AC-LST-07: Tạo/sửa/ẩn phản ánh trên UI, giữ dữ liệu khi lỗi, mobile không tràn ngang.

## 8. Truy vết và bàn giao

| Yêu cầu | Code | Kiểm chứng |
|---|---|---|
| UC-LST-01, AC-01/02 | `src/features/listing/validation.ts`, `service.ts`, `src/app/api/listings/route.ts` | `tests/listing.test.ts`: tạo tin, validation, tham chiếu catalog |
| UC-LST-02, AC-03/04 | `service.ts`, GET collection, `SellerListings.tsx` | Test phiên, ownership, lọc/phân trang, đủ trạng thái |
| UC-LST-03, AC-05 | `service.ts`, PATCH `[id]`, `ListingForm.tsx` | Test duyệt lại, partial update, trạng thái cuối, xung đột |
| UC-LST-04, AC-06 | `service.ts`, PATCH `[id]/hide`, `SellerListings.tsx` | Test ẩn/bỏ ẩn và chặn SOLD/EXCHANGED |
| AC-07 | Hai trang TV3, alias `/my-listings`, components TV3 | `src/features/listing/browser-check.mjs`, ảnh tại `src/features/listing/evidence/` |
| AC-F03-03-01-01 | `service.ts`, `ListingForm.tsx`, `SellerListings.tsx` | TC-F03-03-01-01-2/3; `src/features/listing/browser-sprint2-check.mjs`, ảnh local trong `evidence/sprint-2/` để đính kèm PR, không commit PNG |
| Toàn bộ AC-F03 | `specs/003-listing/spec.md` | Mọi test F03 có ID TC/AC, ma trận sinh bằng `node scripts/trace-specs.mjs` |

Chỉ commit các đường dẫn thuộc TV3 theo AGENTS.md, không commit DB/env/dependencies.
Nhánh Sprint 2: `feat/tv3-sprint2-listing-rules`. Giữ lịch sử Sprint 1 trên nhánh cũ.
Cần các kiểm tra bắt buộc xanh và thành viên khác review trước khi merge vào main/develop.
Lỗi thuộc module khác được báo chủ sở hữu, không tự sửa ngoài vùng TV3.

## 9. Bộ biểu đồ F03 dùng cho báo cáo

Ký pháp theo `diagram-standards.md`. Mermaid flowchart biểu diễn UC bằng elip,
actor nằm ngoài ranh giới hệ thống. Mã UC chính giữ đúng F03 trong spec.

### Hình 9.1 — Use Case phân hệ Đăng tin và Quản lý tin bán

```mermaid
flowchart LR
    Seller["Người bán, chủ tin"]
    subgraph System["uc ElectroSwap C2C — F03"]
        Create(["UC-F03-01: Đăng tin thiết bị"])
        Mine(["UC-F03-02: Xem tin của tôi"])
        Edit(["UC-F03-03: Sửa nội dung tin"])
        Hide(["UC-F03-04: Ẩn hoặc bỏ ẩn tin"])
        Validate(["Kiểm tra thông tin thiết bị"])
        Review(["Gửi duyệt lại tin"])
        Create -. "«include»" .-> Validate
        Edit -. "«include»" .-> Validate
        Review -. "«extend» [ACTIVE/HIDDEN đổi nội dung hoặc REJECTED]" .-> Edit
    end
    Seller --> Create
    Seller --> Mine
    Seller --> Edit
    Seller --> Hide
```

Kiểm tra nội dung luôn được thực hiện khi tạo/sửa; gửi duyệt lại là hành vi có điều
kiện của sửa tin. Actor không bao gồm SQLite hoặc chính hệ thống.

### Hình 9.2 — Activity tạo tin — UC-F03-01

```mermaid
flowchart TD
    subgraph Actor["Người bán"]
        Start(("Bắt đầu"))
        A1["1. Mở trang đăng tin"]
        A3["3. Nhập dữ liệu và gửi form"]
        A6["6. Nhận kết quả hoặc sửa dữ liệu"]
        End((("Kết thúc")))
    end
    subgraph System["Hệ thống ElectroSwap"]
        S2["2. Guard trang và tải catalog"]
        Open{"Quyền và catalog hợp lệ?"}
        S4["4. Origin, phiên SELLER, payload và catalog"]
        Valid{"Request hợp lệ?"}
        S5["5. Transaction tạo Listing PENDING"]
        Error["Redirect hoặc báo lỗi 400/401/403, không tạo tin"]
        Merge{"Hợp nhánh kết quả"}
    end
    Start --> A1 --> S2 --> Open
    Open -- "[Hợp lệ]" --> A3 --> S4 --> Valid
    Open -- "[Không đủ quyền hoặc lỗi catalog]" --> Error
    Valid -- "[Hợp lệ]" --> S5 --> Merge
    Valid -- "[Không hợp lệ]" --> Error --> Merge
    Merge --> A6 --> End
    style Start fill:#111,stroke:#111,color:#fff
```

Các bước 1–6 ánh xạ trực tiếp bảng UC; lỗi catalog cho phép tải lại, lỗi nội dung
giữ dữ liệu để sửa. Chỉ nhánh hợp lệ tạo tin.

### Hình 9.3 — Activity xem/lọc tin cá nhân — UC-F03-02

```mermaid
flowchart TD
    subgraph Actor["Người bán"]
        Start(("Bắt đầu"))
        A1["1. Mở trang tin của tôi"]
        A5["5. Tùy chọn bộ lọc hoặc trang"]
        Again{"Tiếp tục lọc?"}
        A6["6. Xem kết quả"]
        End((("Kết thúc")))
    end
    subgraph System["Hệ thống ElectroSwap"]
        S2["2. Guard và chuẩn hóa query"]
        Valid{"Được truy cập?"}
        S3["3. Transaction đọc items và total theo user.id"]
        S4["4. Hiển thị danh sách hoặc Empty State"]
        Error["Redirect, API trả 400/401/403 phù hợp"]
        Merge{"Hợp nhánh kết quả"}
    end
    Start --> A1 --> S2 --> Valid
    Valid -- "[Hợp lệ]" --> S3 --> S4 --> A5 --> Again
    Valid -- "[Không hợp lệ]" --> Error --> Merge
    Again -- "[Có]" --> S2
    Again -- "[Không]" --> Merge --> A6 --> End
    style Start fill:#111,stroke:#111,color:#fff
```

Xem tin không ghi DB. Trang SSR và GET API dùng cùng service, nhưng trang có
guard redirect và chuẩn hóa status riêng như mục 3 đã nêu.

### Hình 9.4 — Activity sửa tin và duyệt lại — UC-F03-03

```mermaid
flowchart TD
    subgraph Actor["Chủ tin"]
        Start(("Bắt đầu"))
        A1["1. Chọn Sửa tin"]
        A3["3. Sửa nội dung và gửi PATCH"]
        Save{"Lưu hay hủy?"}
        A6["6. Nhận kết quả và thông báo"]
        End((("Kết thúc")))
    end
    subgraph System["Hệ thống ElectroSwap"]
        S2["2. Mở modal, nạp dữ liệu và cảnh báo"]
        S4["4. Origin, phiên, payload, ownership, state và catalog"]
        Valid{"Request hợp lệ?"}
        Review{"5. REJECTED hoặc ACTIVE/HIDDEN có đổi nội dung?"}
        Pending["assertListingTransition, đặt PENDING"]
        Keep["Giữ trạng thái, không đổi thì trả dữ liệu cũ"]
        MergeState{"Hợp nhánh trạng thái"}
        Write["Ghi có điều kiện khi có thay đổi"]
        Conflict{"Điều kiện ghi còn khớp?"}
        Error["400/401/403/404/409, bảo toàn dữ liệu"]
        MergeResult{"Hợp nhánh kết quả"}
    end
    Start --> A1 --> S2 --> Save
    Save -- "[Lưu]" --> A3 --> S4 --> Valid
    Save -- "[Hủy]" --> End
    Valid -- "[Không hợp lệ]" --> Error
    Valid -- "[Hợp lệ]" --> Review
    Review -- "[Có]" --> Pending --> MergeState
    Review -- "[Không]" --> Keep --> MergeState
    MergeState --> Write --> Conflict
    Conflict -- "[Khớp hoặc không cần ghi]" --> MergeResult
    Conflict -- "[Xung đột]" --> Error --> MergeResult
    MergeResult --> A6 --> End
    style Start fill:#111,stroke:#111,color:#fff
```

Nhánh không đổi ACTIVE/HIDDEN không phát sinh lần ghi hay duyệt lại; nhánh
xung đột rollback. Sau khi thành PENDING, UC-F03-04 không thể tự bỏ ẩn.

### Hình 9.5 — Activity ẩn/bỏ ẩn tin — UC-F03-04

```mermaid
flowchart TD
    subgraph Actor["Chủ tin"]
        Start(("Bắt đầu"))
        A1["1. Chọn Ẩn tin hoặc Bỏ ẩn"]
        Confirm{"3. Xác nhận?"}
        A3["3. Gửi PATCH hide"]
        A6["6. Nhận trạng thái và thao tác mới"]
        End((("Kết thúc")))
    end
    subgraph System["Hệ thống ElectroSwap"]
        S2["2. Hiển thị hộp xác nhận"]
        S4["4. Origin, phiên, ownership và assertListingTransition"]
        Valid{"Được chuyển ACTIVE hoặc HIDDEN?"}
        S5["5. Transaction ghi với status và updatedAt cũ"]
        Match{"Điều kiện ghi khớp?"}
        Error["401/403/404/409, không đổi tin"]
        Merge{"Hợp nhánh kết quả"}
    end
    Start --> A1 --> S2 --> Confirm
    Confirm -- "[Hủy]" --> End
    Confirm -- "[Xác nhận]" --> A3 --> S4 --> Valid
    Valid -- "[Không]" --> Error
    Valid -- "[Có]" --> S5 --> Match
    Match -- "[Khớp]" --> Merge
    Match -- "[Xung đột]" --> Error --> Merge
    Merge --> A6 --> End
    style Start fill:#111,stroke:#111,color:#fff
```

Hủy hộp thoại không gọi API. Mọi trạng thái ngoài ACTIVE/HIDDEN bị chặn, kể cả
PENDING vừa được gửi duyệt lại.

### Hình 9.6 — Sequence tạo tin — UC-F03-01

```mermaid
sequenceDiagram
    actor Seller as Người bán
    participant UI as form:ListingForm
    participant API as collection:ListingRoutes
    participant Auth as auth:AuthModule
    participant V as validator:ListingValidation
    participant S as service:ListingService
    participant DB as prisma:PrismaSingleton
    Seller->>UI: Nhập thông tin và gửi tin
    UI->>+API: POST /api/listings
    API->>API: assertSameOrigin(request)
    API->>Auth: requireSeller(request)
    API->>V: readListingBody, validateListingInput
    alt [Origin, phiên, vai trò hoặc payload sai]
        API-->>UI: 400/401/403 và error
    else [Hợp lệ]
        API->>+S: createListing(user.id, input)
        S->>+DB: $transaction, kiểm tra Category/Brand
        alt [Catalog không tồn tại]
            DB-->>S: Không có tham chiếu
            S-->>API: ListingError 400
            API-->>UI: 400 VALIDATION_ERROR
        else [Catalog tồn tại]
            S->>DB: tx.listing.create(status=PENDING, select)
            DB-->>S: ListingRow
            S-->>API: serializeListing(row)
            API-->>UI: 201 và data
        end
        deactivate DB
        deactivate S
    end
    deactivate API
    UI-->>Seller: Kết quả, thành công chuyển sang tin cá nhân
```

Lifeline là component/module thật, không tạo Prisma Client mới. API create dùng
requireSeller, không phải chỉ requireUser.

### Hình 9.7 — Sequence danh sách cá nhân — UC-F03-02

```mermaid
sequenceDiagram
    actor Seller as Người bán
    participant Page as page:SellerListingsPage
    participant Guard as guard:ListingPageAuth
    participant S as service:ListingService
    participant V as validator:ListingValidation
    participant DB as prisma:PrismaSingleton
    Seller->>+Page: GET /seller/listings hoặc /my-listings
    Page->>Guard: requireListingPageUser()
    alt [Không đủ quyền trang]
        Guard-->>Page: redirect login, upgrade hoặc admin
        Page-->>Seller: Trang đích theo vai trò
    else [SELLER ACTIVE]
        Page->>Page: Chuẩn hóa page và status
        Page->>+S: getSellerListings(user.id, params)
        S->>V: getSellerListingFilters(params)
        alt [Page vượt giới hạn an toàn]
            V-->>S: ListingError VALIDATION_ERROR
            S-->>Page: Lỗi tham số
        else [Query hợp lệ]
            S->>+DB: $transaction(findMany, count), sellerId=user.id
            DB-->>-S: rows và total
            S-->>Page: items, page, limit, total
        end
        deactivate S
        Page-->>Seller: Danh sách, Empty State hoặc lỗi
    end
    deactivate Page
    opt [Người bán lọc hoặc chuyển trang]
        Seller->>Page: GET trang với query mới, lặp luồng trên
    end
```

Đây là luồng SSR thật. Đối với GET API, ListingRoutes.GET dùng requireUser,
kiểm tra mine/sellerId rồi gọi cùng getSellerListings; không có vòng HTTP nội bộ.

### Hình 9.8 — Sequence sửa tin và chống lách duyệt — UC-F03-03

```mermaid
sequenceDiagram
    actor Seller as Chủ tin
    participant UI as form:ListingForm
    participant API as item:ListingItemRoute
    participant S as service:ListingService
    participant State as state:ListingState
    participant DB as prisma:PrismaSingleton
    Seller->>UI: Mở modal, sửa nội dung, lưu
    UI->>+API: PATCH /api/listings/id
    API->>API: assertSameOrigin, requireUser, readListingBody, validateListingInput
    alt [Guard hoặc payload sai]
        API-->>UI: 400/401/403
    else [Request hợp lệ]
        API->>+S: editListing(user.id, id, input)
        S->>+DB: $transaction, getOwnedListing
        alt [Không có tin hoặc sai chủ]
            S-->>API: ListingError 404/403
            API-->>UI: error tương ứng
        else [Đọc được tin thuộc chủ]
            S->>State: isListingEditable(status)
            alt [IN_TRANSACTION, SOLD hoặc EXCHANGED]
                S-->>API: ListingError 409
                API-->>UI: 409 CONFLICT
            else [Được sửa]
                S->>S: assertCatalogReferences(tx, input)
                S->>DB: tx.category.findUnique, tx.brand.findUnique nếu có
                alt [Catalog không tồn tại]
                    S-->>API: ListingError 400
                    API-->>UI: 400 VALIDATION_ERROR
                else [Catalog hợp lệ]
                    S->>S: Tính changed và needsReview
                    opt [REJECTED hoặc ACTIVE/HIDDEN đổi nội dung]
                        S->>State: assertListingTransition(status, PENDING)
                        S->>S: nextStatus = PENDING
                    end
                    alt [Không đổi nội dung và trạng thái]
                        S-->>API: serializeListing(row), không ghi
                        API-->>UI: 200 và data
                    else [Cần ghi thay đổi]
                        S->>S: updateOwnedListing(tx, row, data)
                        S->>DB: tx.listing.updateMany với status/updatedAt cũ
                        alt [Điều kiện ghi không khớp]
                            S-->>API: ListingError 409, rollback
                            API-->>UI: 409 CONFLICT
                        else [Ghi thành công]
                            S-->>API: SellerListing
                            API-->>UI: 200 và data
                        end
                    end
                end
            end
        end
        deactivate DB
        deactivate S
    end
    deactivate API
    UI-->>Seller: Giữ form nếu lỗi, cập nhật và báo duyệt lại nếu thành công
```

Service thực hiện ownership và isListingEditable trước catalog và tính thay đổi.
Mũi tên getOwnedListing/kiểm tra catalog là các bước trong transaction service.

### Hình 9.9 — Sequence ẩn/bỏ ẩn — UC-F03-04

```mermaid
sequenceDiagram
    actor Seller as Chủ tin
    participant UI as list:SellerListings
    participant API as hide:ListingVisibilityRoute
    participant Auth as auth:AuthModule
    participant S as service:ListingService
    participant State as state:ListingState
    participant DB as prisma:PrismaSingleton
    Seller->>UI: Chọn Ẩn tin hoặc Bỏ ẩn
    UI-->>Seller: Hộp xác nhận
    alt [Hủy]
        Seller->>UI: Đóng hộp thoại, không gọi API
    else [Xác nhận]
        Seller->>UI: Xác nhận
        UI->>+API: PATCH /api/listings/id/hide
        API->>API: assertSameOrigin(request)
        API->>Auth: requireUser(request)
        alt [Origin hoặc phiên sai]
            API-->>UI: 401/403
        else [Guard hợp lệ]
            API->>+S: toggleListingVisibility(user.id, id)
            S->>+DB: $transaction, getOwnedListing
            alt [Không có tin hoặc sai chủ]
                S-->>API: ListingError 404/403
                API-->>UI: error tương ứng
            else [Đọc được tin thuộc chủ]
                S->>State: assertListingTransition(status, nextStatus)
                alt [Ngoài ACTIVE/HIDDEN]
                    S-->>API: ListingError 409
                    API-->>UI: 409 CONFLICT
                else [Cạnh hợp lệ]
                    S->>S: updateOwnedListing(tx, row, data)
                    S->>DB: tx.listing.updateMany với id, sellerId, status, updatedAt
                    alt [Xung đột]
                        S-->>API: ListingError 409, rollback
                        API-->>UI: 409 CONFLICT
                    else [Ghi thành công]
                        DB-->>S: ListingRow
                        S-->>API: SellerListing
                        API-->>UI: 200 và data
                    end
                end
            end
            deactivate DB
            deactivate S
        end
        deactivate API
        UI-->>Seller: Kết quả và danh sách đã cập nhật
    end
```

Guard origin/phiên nằm trước service; nhánh lỗi 401/403 không mở transaction.
Các nhánh còn lại bảo toàn listing nếu không có quyền hoặc gặp xung đột.

### Hình 9.10 — State Machine Listing đối chiếu helper TV2

```mermaid
stateDiagram-v2
    [*] --> PENDING : Tạo tin [SELLER ACTIVE] / gán sellerId từ phiên
    PENDING --> ACTIVE : Admin duyệt [PENDING]
    PENDING --> REJECTED : Admin từ chối [PENDING]
    ACTIVE --> PENDING : Chủ tin sửa [nội dung đổi] / chờ duyệt lại
    HIDDEN --> PENDING : Chủ tin sửa [nội dung đổi] / chờ duyệt lại
    REJECTED --> PENDING : Chủ tin lưu lại [được sửa] / gửi duyệt
    ACTIVE --> HIDDEN : Chủ tin ẩn [đúng chủ]
    HIDDEN --> ACTIVE : Chủ tin bỏ ẩn [đúng chủ]
    ACTIVE --> REJECTED : Admin gỡ tin [cho phép chuyển trạng thái]
    HIDDEN --> REJECTED : Admin gỡ tin [cho phép chuyển trạng thái]
    ACTIVE --> IN_TRANSACTION : Chấp nhận mua hoặc đổi [tin khả dụng]
    IN_TRANSACTION --> ACTIVE : Hủy giao dịch [đang tiến hành]
    IN_TRANSACTION --> SOLD : Hoàn tất mua [hai bên xác nhận]
    IN_TRANSACTION --> EXCHANGED : Hoàn tất đổi [hai bên xác nhận]
    SOLD --> [*]
    EXCHANGED --> [*]
```

13 cạnh trạng thái nghiệp vụ khớp LISTING_TRANSITIONS; các sự kiện Admin/giao dịch
là bối cảnh của TV8/TV6/TV7, không phải API được TV3 triển khai. Lưu không đổi
ACTIVE/HIDDEN và sửa PENDING không phải cạnh chuyển trạng thái mới.

### Hình 9.11 — Class/Module Diagram mức thiết kế cho các lifeline F03

```mermaid
classDiagram
    class ListingForm {
        <<component>>
        +handleSubmit(event) Promise
    }
    class SellerListings {
        <<component>>
        +saved(listing) void
        +toggleVisibility() Promise
    }
    class SellerListingsPage {
        <<serverComponent>>
        +SellerListingsPage(searchParams) Promise
    }
    class ListingRoutes {
        <<module>>
        +POST(request) Promise
        +GET(request) Promise
    }
    class ListingItemRoute {
        <<module>>
        +PATCH(request, context) Promise
    }
    class ListingVisibilityRoute {
        <<module>>
        +PATCH(request, context) Promise
    }
    class ListingService {
        <<module>>
        +createListing(sellerId, input) Promise
        +getSellerListings(sellerId, params) Promise
        +editListing(sellerId, id, input) Promise
        +toggleListingVisibility(sellerId, id) Promise
    }
    class ListingValidation {
        <<module>>
        +readListingBody(request) Promise
        +validateListingInput(body, partial) ListingInput
        +getSellerListingFilters(params) Filters
    }
    class ListingPageAuth {
        <<module>>
        +requireListingPageUser() Promise
    }
    class AuthModule {
        <<module>>
        +requireUser(request) Promise
        +requireSeller(request) Promise
    }
    class ListingState {
        <<module>>
        +isListingEditable(status) boolean
        +assertListingTransition(from, to) void
    }
    class PrismaSingleton {
        <<ORM>>
        +$transaction(operations) Promise
    }
    ListingForm ..> ListingRoutes : listingApi
    ListingForm ..> ListingItemRoute : listingApi
    SellerListings ..> ListingVisibilityRoute : listingApi
    SellerListingsPage ..> ListingPageAuth : guard
    SellerListingsPage ..> ListingService : query
    ListingPageAuth ..> AuthModule : requireUser
    ListingRoutes ..> AuthModule : guard
    ListingRoutes ..> ListingValidation : validate
    ListingRoutes ..> ListingService : call
    ListingItemRoute ..> ListingService : call
    ListingVisibilityRoute ..> ListingService : call
    ListingService ..> ListingState : transition
    ListingService ..> ListingValidation : filters
    ListingService ..> PrismaSingleton : transaction
```

Các tên stereotype module là facade trình bày các hàm hiện có, không khẳng định
repo có class TypeScript cùng tên. ListingRoutes là collection route;
ListingItemRoute/ListingVisibilityRoute là hai route `[id]`; ListingService,
ListingValidation, ListingPageAuth lần lượt là service.ts, validation.ts,
page-auth.ts. AuthModule/ListingState/PrismaSingleton tham chiếu lib của TV1/TV2.

## 10. Kiểm tra chéo mô hình và sử dụng trong báo cáo

| Kiểm tra | Bằng chứng |
|---|---|
| UC ↔ Activity | Mỗi UC có 6 bước chính, đánh số tương ứng ở Hình 9.2–9.5; có làn Actor/Hệ thống, guard và nhánh hủy/lỗi |
| UC ↔ Actor | UC F03 chỉ có người bán/chủ tin khởi phát; không có hệ thống hoặc DB làm actor |
| UC ↔ Sequence | UC-F03-01–04 lần lượt ánh xạ Hình 9.6–9.9 |
| Sequence ↔ Module/Method | Hình 9.11 và các file route/service/validation liệt kê đúng hàm; không tạo API chi tiết GET hay DELETE |
| State ↔ Code | Hình 9.10 đối chiếu LISTING_TRANSITIONS; isListingEditable chặn ba trạng thái khóa/cuối |
| State ↔ Luồng khác | Tạo/sửa/ẩn có Activity và Sequence; Admin/mua/đổi dẫn sang SRS owner tương ứng trong mục lục |
| Class ↔ ERD/Prisma | Không thay mô hình dữ liệu; Listing vẫn dùng specsJson/imagesJson, không bịa ListingImage; ERD tổng do TV2 quản lý |
| UI ↔ App Router | create, seller/listings, my-listings đều có page.tsx thật |
| Mermaid | Kiểm tra parse/render cục bộ trước khi đóng T011; nguồn Mermaid được commit trong file này |

Đặc tả và kết quả 12 ca UI-LST-01–12 nằm trong
[README feature TV3](../../src/features/listing/README.md). Bản xuất SVG/ảnh giữ
local ở `src/features/listing/evidence/final-report/`; đính kèm PR hoặc báo cáo,
không commit ảnh. Đóng góp sửa BUG-F03-01 dùng helper của TV2: TV3 sửa service,
không nhận phần mở cạnh trạng thái dùng chung là thay đổi của TV3.

## 11. Bổ sung Elade v2 — Kiểm duyệt tự động Lớp 1 khi đăng tin

Để giảm tải thời gian chờ duyệt cho người bán và khối lượng duyệt tay cho Admin, `createListing` (`src/features/listing/service.ts`) tích hợp bộ chấm điểm rủi ro tập trung tại `src/lib/auto-moderation.ts` (`evaluateListingAutoModeration`):

| Tiêu chí kiểm tra tự động | Điểm rủi ro | Ghi chú nghiệp vụ |
|---|---:|---|
| Từ khóa lừa đảo / nhạy cảm hoặc đường dẫn ngoài sàn (`http`, `zalo.me`, `t.me`, ...) | `+75` | Luôn đưa về `PENDING` cho Admin kiểm tra |
| Giá `< 50.000đ` hoặc lệch `< 15%` / `> 500%` giá trung bình danh mục | `+35` | Chặn đăng giá ảo / phá giá bất thường |
| Chưa có ảnh thật (chỉ dùng ảnh mặc định hoặc rỗng) | `+30` | Khuyến khích ảnh thật để tăng độ tin cậy |
| Mô tả `< 30` ký tự hoặc viết hoa toàn bộ / lặp ký tự spam | `+20` | Đảm bảo chất lượng nội dung tin |
| Tài khoản mới tạo (`< 1 giờ`) chưa có lịch sử giao dịch/tin duyệt/đánh giá | `+35` | Bắt buộc duyệt tay lần đầu để chống tài khoản ảo |
| Tài khoản từng có tin bị `REJECTED` (30 ngày) hoặc có báo cáo `PENDING` | `+40` | Tăng giám sát với tài khoản có dấu hiệu vi phạm |
| Trùng tiêu đề đang mở bán/chờ duyệt hoặc đăng `>= 5` tin trong 10 phút | `+40` | Chống spam đăng tin lặp |
| Thành viên uy tín (đã có tin duyệt/giao dịch hoàn tất/đánh giá `>= 4★`, không vi phạm) | `-10` | Điểm thưởng uy tín (sàn `0`) |

- **Ngưỡng quyết định**:
  - `riskScore <= 29`: Tự động duyệt ngay sang **`ACTIVE`** và gửi thông báo `LISTING_APPROVED` ("Tin đăng đã được duyệt tự động").
  - `riskScore >= 30`: Tạo tin ở trạng thái **`PENDING`** kèm danh sách lý do gắn cờ hiển thị trên bảng quản trị `/admin` để Quản trị viên quyết định cuối cùng.
- **Lưu ý chỉnh sửa tin**: Sửa nội dung tin `ACTIVE`/`HIDDEN` hoặc gửi lại tin `REJECTED` vẫn đi qua trạng thái `PENDING` theo bất biến state machine.
