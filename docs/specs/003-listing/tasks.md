# Tasks Sprint 2: F03 — Đăng tin & Quản lý tin bán (TV3)

- **Feature**: `F03` · **Owner**: TV3 · **Branch**: `feat/tv3-sprint2-listing-rules`
- **Spec**: [spec.md](spec.md)
- **Vùng được phép sửa (AGENTS.md)**: `src/features/listing/**`, `src/app/api/listings/**`, `src/app/listings/create/**`, `src/app/seller/listings/**`, `src/app/my-listings/**`, `docs/srs/README.md`, `docs/srs/overview.md`, `docs/srs/module-tv3-listing.md`, `tests/listing.test.ts`, `docs/specs/003-listing/**`.

## Checklist Sprint 2

### Phase 1 — Siết quy tắc sửa tin đang `HIDDEN` (`AC-F03-03-01-01`)
- [X] **T001** `[US-F03-03-01]` Cập nhật logic `PATCH /api/listings/[id]` trong `src/features/listing/service.ts`: khi nội dung tin đang `HIDDEN` thay đổi, đưa trạng thái về `PENDING` (chờ Admin duyệt lại, chống lách duyệt bằng ẩn → sửa → bỏ ẩn).
- [X] **T002** `[US-F03-03-01]` Cập nhật thông báo trên UI `src/app/seller/listings/` khi sửa tin `HIDDEN` báo rõ tin đã chuyển về "Chờ duyệt lại".

### Phase 2 — Kiểm thử & Truy vết (`AC` → `TC`)
- [X] **T003** `[TC-F03-03-01-01-2]` `[AC-F03-03-01-01]` Bổ sung test Vitest sửa nội dung tin `HIDDEN` → chuyển sang `PENDING` trong `tests/listing.test.ts`.
- [X] **T004** `[F03]` Gắn mã `TC-F03-... [AC-F03-...]` vào tên các `it(...)` trong `tests/listing.test.ts` khớp 100% với `docs/specs/003-listing/spec.md`.
- [X] **T005** `[F03]` Đổi trạng thái `TC-F03-03-01-01-2` sang `Pass` trong `docs/specs/003-listing/spec.md`, chạy `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`.

## Kiểm chứng ngày 2026-12-08

- F03: 81/81 biến thể Vitest pass, gồm 29 kịch bản TC liên kết với 12 AC.
- Toàn bộ Vitest (`npm test`): 278/278 pass, 11 file test.
- Browser Sprint 2 (đã chạy ngày 2026-12-07): pass trên desktop 1280px và mobile 390px; cảnh báo HIDDEN,
  lưu không đổi, HIDDEN → PENDING, thông báo duyệt lại, chặn bỏ ẩn, alias và 4 ảnh
  giữ local để đính kèm PR; PNG đã được ignore theo yêu cầu người dùng.
- `npm run check`: Pass, không lỗi TypeScript; 278/278 test Vitest pass.
- `npm run build`: Pass toàn bộ các bước biên dịch, TypeScript và sinh trang.
- `node scripts/trace-specs.mjs`: pass, 8 feature / 77 AC / 116 TC, không AC thiếu TC.
  F03: 29/29 TC đã gắn Vitest, 12/12 AC có TC; các TC F03 đều Pass.
- Đã nhận bản sửa TV8 từ `main` trong commit `37506ee`: fixture dùng
  `Object.values(CONDITION)[0]` thay cho tên hằng số không tồn tại. TV3 không sửa
  `tests/report-admin.test.ts`.
- T001–T005 đã hoàn tất; trạng thái Pass của TC và các kiểm tra toàn repository
  đều dựa trên kết quả chạy thực tế sau khi cập nhật bản sửa TV8.
- Không có `.specify/extensions.yml`, nên không có hook triển khai cần chạy.

## Phase 3: Convergence — Hồ sơ báo cáo TV3

Nguồn: DOC-F03-01–06 trong spec, phần TV3 trang 11–13 của PDF và quy chuẩn
diagram do người dùng cung cấp. T001–T005 giữ nguyên kết quả Sprint 2.

- [X] **T006** `[DOC-F03-01]` Chuẩn hóa 4 UC trong `docs/srs/module-tv3-listing.md` sang metadata và bảng luồng chính/ngoại lệ 3 cột; đối chiếu mã F03 và quyền SELLER theo code (partial).
- [X] **T007** `[DOC-F03-02]` Hoàn thiện `docs/srs/overview.md` với actor hierarchy, 4 Use Case Diagram theo cụm PDF, glossary, include/extend có điều kiện và ranh giới hệ thống đúng (missing).
- [X] **T008** `[DOC-F03-03]` Tổng hợp 34 US F01–F08 và 4 US-SHP-01–04 có AC/nguồn API thật trong `docs/srs/overview.md` (missing).
- [X] **T009** `[DOC-F03-04]` Vẽ đủ Activity chia làn và Sequence cho UC-F03-01–04 trong SRS TV3, kiểm tra mô hình với route/hàm/state thật (partial).
- [X] **T010** `[DOC-F03-05]` Đặc tả UI-LST-01–12 trong README feature và kiểm chứng bằng script browser TV3; lưu kết quả/ảnh local, không commit PNG (partial).
- [X] **T011** `[DOC-F03-06]` Cập nhật mục lục `docs/srs/README.md`, nội dung báo cáo/đóng góp TV3, kiểm chứng Mermaid và chạy check/build/trace; ghi kết quả thật và bàn giao để người dùng tạo PR (partial).

### Kiểm chứng Phase 3 — 2026-12-11

- T006–T011 hoàn tất; bổ sung tài liệu trong vùng TV3 thay cho 3 đường dẫn ngoài vùng được PDF gợi ý.
- 38 User Stories = 34 US gốc F01–F08 + 4 US Shop có AC và nguồn API thật.
- 16 diagram = 4 UC tổng/cụm + 1 actor hierarchy + 1 UC F03 + 4 Activity + 4 Sequence + 1 State + 1 Class/Module.
- Mermaid 10.9.5: 16/16 render Pass; 13 cạnh trạng thái Listing khớp LISTING_TRANSITIONS.
- Browser UI-LST-01–12: 12/12 Pass trên bản build production local, Edge 158; desktop 1280px/mobile 390px; không pageerror/hydration error.
- `npm run check`: Pass, 289/289 test trong 12 file (F03: 81/81).
- `npm run build`: Pass. `node scripts/trace-specs.mjs`: Pass, 77 AC/116 TC, 116/116 TC gắn Vitest; không AC thiếu TC.
- SVG, 6 ảnh UI và JSON kết quả giữ local tại `src/features/listing/evidence/final-report/`, được ignore.
- Không sửa schema, dependency, code/test hoặc diagram thuộc owner khác. Người dùng tự tạo PR; không tạo PR hay release tag từ checklist.

## Sprint 3 — Upload ảnh và gallery (`feat/tv3-sprint3-image-upload`)

- [X] **T012** `[US-F03-05-01]` Đặc tả upload, giới hạn gallery, quyền bán và quy tắc duyệt lại.
- [X] **T013** `[AC-F03-05-01-01]`–`[AC-F03-05-01-03]` Thêm test có mã TC/AC, triển khai Route Handler multipart và lưu ảnh vào thư mục dùng chung Wave 0.
- [X] **T014** `[AC-F03-05-01-04]`–`[AC-F03-05-01-05]` Kiểm tra gallery khi tạo/sửa tin, giữ ảnh cũ khi gallery không đổi và tích hợp tải ảnh/xem trước/chọn bìa/gỡ ảnh trong form.
- [X] **T015** `[UC-F03-05]` Chạy typecheck, Vitest, build, truy vết và kiểm chứng luồng UI trên dev server.

### Kiểm chứng Sprint 3 — 2026-12-12

- `npm run check` đạt 309/309 test trong 12 tệp. F03 đạt 96/96 test.
- `npm run build -- --webpack` đạt. Turbopack báo lỗi quyền mở cổng nội bộ khi xử lý CSS trong môi trường kiểm thử.
- `node scripts/trace-specs.mjs` liên kết toàn bộ mã TC và không có AC thiếu TC. Bộ lọc `--uc UC-F03-05` truy xuất đủ 7 TC.
- Chrome desktop 1280 px và mobile 390 px trên dev server xác nhận upload, xem trước, lỗi định dạng, chọn bìa, gỡ ảnh và gửi duyệt lại. Trang chi tiết hiện đúng ảnh bìa và chuyển được sang ảnh tiếp theo.
- Với `npm start`, ảnh vừa upload chỉ được phục vụ sau khi khởi động lại server. Dùng `npm run dev` cho luồng upload local. Phục vụ ảnh mới ngay trên production cần phối hợp với TV2.

## Phase 4: Convergence

Phạm vi: DOC-F03-07–09 theo PDF PTTK/SRS Sprint 3; giữ nguyên các task và
kết quả lịch sử T001–T015. Đối chiếu 3 đầu ra tài liệu, 5 bước kế hoạch và
5 nguyên tắc constitution; 3 khoảng thiếu (missing: 1, partial: 2), không có
thay đổi chức năng ứng dụng được yêu cầu.

- [X] **T016** Hoàn thiện đặc tả UC-F03-05, hợp đồng upload/gallery, Activity/Sequence và Class/Module Diagram cục bộ theo DOC-F03-08 (missing, HIGH).
- [X] **T017** Đồng bộ bốn sơ đồ UC tổng/cụm, phạm vi upload local, danh mục 39 UC/46 US và số liệu truy vết trong `docs/srs/overview.md` theo DOC-F03-07 (partial, MEDIUM).
- [X] **T018** Cập nhật mục lục và chỉ dẫn báo cáo Sprint 3 trong `docs/srs/README.md`, kiểm chứng Mermaid/ID/liên kết và chạy check/build/trace, bàn giao nhánh `docs/tv3-pttk-sprint3` theo DOC-F03-09 (partial, MEDIUM).

### Kiểm chứng PTTK/SRS Sprint 3 — 2026-12-13

- Đã hoàn thành DOC-F03-07–09 và T016–T018: tổng quan/mục lục tám phân hệ,
  đủ 39 UC và 46 US canonical; giữ bốn US Shop bổ trợ riêng; SRS F03 có năm UC.
- `npm run check`: **Pass**, typecheck không lỗi, **367/367 test trong 13 file**;
  F03 **96/96** lượt test, gồm **36 mã TC canonical / 17 AC**.
- `npm run build`: **Pass**, Next.js 16.4.6 **Turbopack** mặc định; có route
  `/api/listings/upload`, các trang tạo/quản lý tin và `/compare` trong kết quả build.
- `node scripts/trace-specs.mjs`: **Pass**, 8 feature, **120 AC / 172 TC**,
  **172/172 TC gắn Vitest**, không có AC thiếu TC. Ma trận chỉ sinh bằng script,
  nội dung không đổi so với main.
- Mermaid 10.9.5: **18/18** parse và render Pass (5 biểu đồ overview,
  13 biểu đồ SRS F03). Đã xem bản render tổng quan, Activity và Sequence upload.
- Kiểm tra tài liệu: **187 kiểm tra Pass**, gồm **163 liên kết tương đối tồn tại**,
  đúng tập ID UC/US, ánh xạ đủ AC của từng US, bảy TC của UC-F03-05,
  caption/fence và tên hàm upload/validation khớp source.
- Môi trường ban đầu còn Prisma Client/DB 10 bảng: đã generate lại client
  Prisma 6.19.3 và db push schema hiện có lên 12 bảng; không reset/seed.
  Lỗi thiếu type Notification/AdminAuditLog ban đầu đã hết trước lần check Pass.
- Chỉ thay đổi sáu file tài liệu TV3: ba file SRS cùng spec/plan/tasks F03.
  Không thay đổi code, test, schema hoặc dependencies. SVG, preview và log QA
  mới được ignore tại `src/features/listing/evidence/final-report/sprint-3-docs/`.
- Nhánh bàn giao `docs/tv3-pttk-sprint3`; người dùng tự tạo PR vào main,
  cần ít nhất một approve và **Create a merge commit**. Giới hạn production
  upload ở T015 vẫn là điểm phối hợp TV2, không thuộc yêu cầu tài liệu lần này.

## Phase 5: Tích hợp main — DOC-F03-10

Các task và số liệu trước T019 là hồ sơ lịch sử trước main Elade v2.
Vùng spec hiện tại của TV3 là `docs/specs/003-listing/**` theo AGENTS mới.

- [X] **T019** Giữ cấu trúc mới của main, chuyển bổ sung TV3 vào `docs/specs/003-listing/`, giải conflict README và cập nhật liên kết trong sáu tài liệu TV3.
- [X] **T020** Đồng bộ quyền USER/SELLER và tiền kiểm tự động trong SRS/spec/biểu đồ F03; phân biệt bộ spec Sprint 3 với chức năng mới đã tích hợp trên main.
- [X] **T021** Chạy lại check/build, xác nhận tình trạng lệnh truy vết gốc và kiểm tra bổ trợ, render Mermaid, audit chênh lệch PR rồi push merge commit lên nhánh tài liệu hiện tại.

### Kiểm chứng sau tích hợp main d63dab6 — 2026-12-13

- Giữ toàn bộ code/cấu trúc của main; Git nhận diện ba file F03 được chuyển
  sang `docs/specs/003-listing/`. README SRS giữ nội dung Sprint 3 cùng các
  liên kết mới; không phục hồi thư mục spec gốc hay các file đã được main xóa.
- Nội dung hiện hành ghi đúng USER/SELLER được đăng bán/upload, ADMIN bị chặn
  ở các thao tác này; tạo tin có tiền kiểm ACTIVE/PENDING, sửa nội dung/ảnh tin
  đã duyệt vẫn về PENDING. Bộ spec F01–F08 còn 39 UC/46 US/120 AC/172 TC;
  Chat/Review mới trên main được phân biệt với số đếm spec, schema có 15 model.
- `npm run check`: **Pass**, **390/390 test trong 16 file**, F03 **96/96**.
  Lỗi typecheck ban đầu do cache route của các trang main đã gỡ; đã chuyển
  riêng thư mục types được sinh trong .next ra backup tạm và chạy next typegen,
  không sửa tsconfig hay khôi phục route cũ để né lỗi.
- `npm run build`: **Pass**, Next.js 16.4.6 Turbopack mặc định.
- `node scripts/trace-specs.mjs`: **không chạy được**, exit 1 MODULE_NOT_FOUND
  do main đã xóa script. Đây là giới hạn của lệnh chung, không đánh dấu Pass.
- Kiểm tra bổ trợ: dùng script tại commit 81a3687 ở thư mục TEMP, đổi nguồn
  đọc sang docs/specs và đầu ra sang TEMP; kết quả **120 AC/172 TC**,
  **172/172 TC gắn Vitest**, không AC thiếu TC. Không khôi phục script gốc
  hoặc thay đổi `docs/specs/traceability-matrix.md` ngoài phân vùng TV3.
- Mermaid **18/18** parse/render Pass; kiểm tra tài liệu **182 mục Pass**,
  gồm **158 liên kết tương đối tồn tại**. Hướng dẫn cũ đã bị main xóa được
  dẫn đến bản lịch sử cố định trên GitHub; không tạo lại các file này.
- Prisma Client được generate lại và DB local db push schema hiện hành;
  không reset/seed. Log/SVG/preview mới giữ local trong
  `src/features/listing/evidence/final-report/sprint-3-docs/merge-main/`.
- Chênh lệch PR so với main chỉ sáu tài liệu TV3: ba SRS và ba file F03 trong
  docs/specs. File next-env.d.ts do Next sinh được trả về đúng bản main.
  Nhánh PR vẫn là `docs/tv3-pttk-sprint3`; cập nhật bằng merge commit,
  không force push và không push trực tiếp main.
