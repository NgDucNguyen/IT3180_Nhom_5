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

## Phase 6: TEAM-AI-PROMPTS — DOC-F03-11

- [X] **T022** Chốt spec/alias F03 ↔ UC-07..09 và luật bảo toàn dữ liệu cho từ chối yêu cầu chờ, xóa tin, catalog, tình trạng chi tiết, phiên bản stale.
- [X] **T023** Viết Vitest gắn mã TC/AC cũ và alias mới, xác nhận các hồi quy nghiệp vụ còn thiếu trước khi sửa code.
- [X] **T024** Từ chối PR/EO PENDING và phát thông báo nguyên tử khi sửa/ẩn tin, kiểm tra expectedUpdatedAt, giữ no-op/bỏ ẩn đúng quy tắc.
- [X] **T025** Bổ sung DELETE hợp lệ, bảo vệ lịch sử/FK, dọn ảnh an toàn khi xóa/gỡ ảnh và UI xác nhận xóa.
- [X] **T026** Dùng validator catalog TV2, bỏ emoji icon, tái dùng tên tương đương; chuẩn hóa/giữ nhóm tình trạng chi tiết trong form và quản lý tin.
- [X] **T027** Viết phân tích chung theo Template 1: 26 UC, sáu State Machine, BR-01–12, liên kết đủ các UC đã có của nhóm.
- [X] **T028** Viết ba đặc tả UC-07/08/09 đủ 11 mục và Activity/Class/Sequence/State theo Template 2/quy chuẩn diagram.
- [X] **T029** Viết đóng góp API TV3 và ba file test-cases Template 9, truy vết đầy đủ AC tới TC và nguồn kiểm thử.
- [X] **T030** Chạy check/build/trace, render Mermaid, kiểm chứng UI Light/Dark desktop/mobile, ghi kết quả thật, audit scope rồi commit/push nhánh TV3.

### Kết quả DOC-F03-11 — 2026-12-13

- Nhánh mới theo TEAM-AI-PROMPTS: `feat/tv3-docs-and-business-fixes`,
  tách từ main `dcd9cfd`, đã đồng bộ tới main `a3de171` trước bàn giao.
  Thay đổi TV8 mới được giữ nguyên; không có conflict khi đồng bộ.
- Đã hoàn thiện bốn nhóm nghiệp vụ được giao: đóng PR/EO chờ và thông báo
  nguyên tử khi sửa/ẩn, DELETE có kiểm soát và dọn ảnh, catalog/tình trạng
  chuẩn hóa, giải thích tiền kiểm khi tạo so với duyệt lại khi sửa.
  `expectedUpdatedAt` bổ sung bảo vệ form cũ, không thêm cột DB.
- Test hồi quy ban đầu xác nhận hai lỗi còn giữ PENDING sau sửa/ẩn.
  Sau sửa, `npm run check`: **Pass, 528/528 test trong 16 file**,
  riêng `tests/listing.test.ts`: **153/153**. Đây là lượt chạy test tham số hóa;
  F03 có **67 mã TC / 37 AC / 6 US / 5 UC canonical**, không phải 153 mã TC.
  Toàn bộ 67 dòng TC trong spec hiện hành được cập nhật **Pass** sau khi chạy.
- `npm run build`: **Pass**, Next.js 16.4.6, Turbopack mặc định; có các route
  listing item/upload/hide và trang tạo/quản lý tin. File `next-env.d.ts`
  tự sinh được trả về bản main trước khi commit.
- `node scripts/trace-specs.mjs`: **Blocked, exit 1 MODULE_NOT_FOUND**;
  main đã xóa script này. Không coi lệnh gốc là Pass và không tạo lại file
  ngoài vùng. Kiểm tra bổ trợ dùng script lịch sử `81a3687` trong TEMP,
  nguồn `docs/specs`, đầu ra TEMP: **8 feature / 140 AC / 203 TC**,
  **203/203 TC gắn Vitest, 0 AC thiếu TC**. TV2 cần khôi phục/cập nhật lệnh
  truy vết và sinh lại ma trận chung; TV3 không sửa ma trận của cả nhóm.
- Đã tạo tám tài liệu theo Template 1/2/6/9:
  [phân tích chung](../../01-phantich/00-phan-tich-chung.md),
  [UC-07](../../01-phantich/use-cases/UC-07-dang-tin-thiet-bi/dac-ta.md),
  [UC-08](../../01-phantich/use-cases/UC-08-sua-va-xoa-tin-dang/dac-ta.md),
  [UC-09](../../01-phantich/use-cases/UC-09-quan-ly-va-an-hien-tin/dac-ta.md),
  [API TV3](../../02-thietke/_api-tv3-listing.md) và ba test-cases được liên kết
  từ từng đặc tả. Phân tích chung có đủ 26 UC, sáu state machine và BR-01–12.
  Mỗi đặc tả TV3 đủ 11 mục và bốn sơ đồ; test-case đủ tám cột,
  **37 AC / 67 TC alias** có mặt trực tiếp trong tên Vitest cùng mã F03 cũ.
- Mermaid **20/20** parse/render Pass bằng 10.9.5; đã xem ảnh render tổng quan,
  Activity UC-08, Class UC-07 và Sequence UC-09. Không sửa biểu đồ của owner khác.
- Kiểm tra tài liệu **395 mục Pass**, gồm **320 liên kết tương đối tồn tại**,
  đủ 26 link đặc tả, số mục/biểu đồ/cột bảng, ánh xạ AC–TC–source và trạng thái.
  Các mốc SRS cũ giữ làm lịch sử, thêm đường dẫn sang bộ tài liệu hiện hành.
- Browser Edge/Playwright trên **CSDL snapshot riêng**: **15/15 ca Pass**,
  không có lỗi JavaScript trang. Đã chạy tạo danh mục/hãng mới, giữ nhóm tình
  trạng, upload/preview/bìa/gỡ ảnh, retry upload, sửa duyệt lại/dọn file,
  ẩn tự từ chối yêu cầu mua, bỏ ẩn không hồi sinh, lọc/phân trang,
  xác nhận/hủy xóa và xóa hàng cuối trang hai quay về trang một.
  Đã chủ động làm lỗi mạng cho cả upload/tạo/sửa/ẩn/xóa, kiểm tra mở khóa,
  giữ dữ liệu và không tự retry mutation.
- Ma trận UI: luồng tạo/sửa/ẩn và mạng chạy Light desktop 1280px;
  form sửa/danh sách được xem ở **Light/Dark × 1280px/390px**;
  phân trang/xóa và xác nhận xóa chạy Dark 390px. Có **10 ảnh** của lần chạy
  thành công giữ local, không tuyên bố mọi ca chức năng đã chạy ở cả bốn tổ hợp.
- **Vấn đề ngoài vùng TV3:** Navbar TV4 tại 390px làm document rộng khoảng
  476px trong cả Light/Dark. Form TV3 rộng 316px, không tràn nội dung và
  vẫn nằm trong viewport; số đo lưu trong `browser-results.json`.
  Để TV4 xử lý Navbar; không sửa `src/components/layout/**` hoặc globals.css.
- **Đề xuất phối hợp:** TV2/TV8 thống nhất lý do kiểm duyệt công khai cho chủ
  tin, xóa mềm giữ lịch sử; TV2 thống nhất quota/provenance của catalog và
  ownership/outbox/GC ảnh chưa gắn tin. Hiện DELETE chặn cả PR/EO/Report/
  Conversation/Message để bảo toàn dữ liệu, cleanup sau commit có cờ I/O lỗi,
  chưa có job thu gom upload bị bỏ dở. Không lấy audit note nội bộ làm lý do công khai.
- Phạm vi diff: **27 file TV3** (gồm tám tài liệu mới được prompt giao đích danh).
  Không thay đổi schema, shared helpers, dependency/config, code/test owner khác;
  không commit PNG, DB, `.env`, log hoặc công cụ cài trong TEMP.
  Log/JSON/SVG/PNG của lần chạy giữ tại
  `src/features/listing/evidence/final-report/rebuild-docs/` (được ignore local).

### Chạy lại kiểm tra Browser (tùy chọn, không thêm dependency của repo)

Script: [browser-rebuild-check.mjs](../../../src/features/listing/browser-rebuild-check.mjs).
Dùng Playwright/Chromium hoặc Edge đã có ngoài repo. Tạo bản sao `prisma/dev.db`
thành file có tên `tv3-ui-*.db` trong TEMP; đặt `DATABASE_URL` trỏ tới bản sao
ở **cả terminal máy chủ và terminal chạy test**, giữ JWT_SECRET local hiện có.
Không reset/seed CSDL người dùng. Khởi động máy chủ bằng
`npm.cmd run dev -- --port 3180` (lần kiểm chứng dùng `next dev --webpack --port 3180`).

```powershell
$tv3UiDb = Join-Path $env:TEMP 'tv3-ui-review.db'
$env:DATABASE_URL = 'file:' + $tv3UiDb.Replace('\', '/')
$env:TV3_E2E_URL = 'http://localhost:3180'
$env:TV3_PLAYWRIGHT_MODULE = '<Playwright ngoài repo>/index.mjs'
$env:TV3_BROWSER_PATH = '<đường dẫn msedge.exe hoặc chrome.exe>'
node --import tsx src/features/listing/browser-rebuild-check.mjs
```

Script từ chối chạy nếu DATABASE_URL không chứa `tv3-ui-`, chỉ tạo/xóa fixture
của lần chạy; auth dùng cookie httpOnly. Chỉ lưu tùy chọn theme trong localStorage.
Sau kiểm thử, tắt máy chủ snapshot và mở terminal mới trước khi chạy dự án thường.

### Bàn giao PR

Base `main`, compare `feat/tv3-docs-and-business-fixes`.
Tiêu đề đề xuất: `feat(listing): hoàn thiện nghiệp vụ và hồ sơ UC-07..09 [TV3]`.
Mô tả PR dẫn tới kết quả DOC-F03-11 và tám tài liệu trên, ghi rõ lệnh truy vết
gốc bị thiếu, giới hạn Navbar TV4 và các đề xuất TV2/TV8. Người dùng tự mở PR,
nhờ ít nhất một thành viên approve và dùng **Create a merge commit**.

## Phase 7: Hai lỗi phát hiện khi rà soát — DOC-F03-12

- [X] **T031** Bổ sung AC/TC cho specsJson tương đương và SSR quay về trang hợp lệ, xác nhận hồi quy bằng test trước khi sửa.
- [X] **T032** Sửa so sánh thông số theo giá trị JSON; giữ nguyên no-op ACTIVE/HIDDEN và kiểm tra sửa thật/REJECTED vẫn duyệt lại.
- [X] **T033** Sửa trang quản lý tin SSR để giữ bộ lọc và quay về trang hợp lệ sau sửa/ẩn/bỏ ẩn hàng cuối.
- [X] **T034** Bổ sung Browser regression, cập nhật spec/test-cases và kết quả, chạy check/build/trace, audit scope rồi commit/push.

### Kiểm chứng DOC-F03-12 — 2026-12-13

- Đã đồng bộ main `b812c98` vào cùng nhánh `feat/tv3-docs-and-business-fixes`.
  Main đã có PR TV3 trước đó và tài liệu API tổng hợp của TV2; không chỉnh
  sửa các file thiết kế dùng chung hoặc thay đổi hợp đồng API/schema.
- **No-op JSON:** so sánh giá trị JSON bằng `isDeepStrictEqual`, giữ nguyên
  chuỗi specsJson/updatedAt/status/PR/EO nếu chỉ khác định dạng hoặc thứ tự
  khóa. Sửa giá trị/kiểu hoặc xóa trường vẫn gửi duyệt lại và đóng yêu cầu chờ;
  REJECTED lưu lại vẫn PENDING. Thứ tự ảnh bìa được giữ theo luật gallery cũ.
- **Phân trang:** trang SSR `/seller/listings` redirect page vượt trang cuối
  về trang cuối hợp lệ, giữ status filter. Bao phủ cả sửa, ẩn, bỏ ẩn và tải
  lại khi dữ liệu thay đổi. GET API và Pagination TV4 giữ nguyên.
- Đã viết test trước code: **7 lượt fail đúng lỗi** trong 18 lượt hồi quy;
  sau sửa **18/18 Pass**. Lượt check toàn bộ đầu tiên phát hiện spy Prisma
  trong test lỗi query cũ không khôi phục hàm proxy cho các test chạy sau;
  đã khôi phục hàm gốc trong `finally`, chỉ sửa `tests/listing.test.ts`.
- `npm run check`: **Pass, 546/546 test trong 16 file**, riêng F03 **171/171**.
  Bổ sung **5 mã TC / 1 AC**, F03 hiện **38 AC / 72 TC canonical**, có đầy đủ
  alias AC/TC-07..09 trong tên Vitest; năm TC mới đã được cập nhật **Pass**
  trong spec và test-cases sau khi chạy.
- `npm run build`: **Pass**, Next.js 16.4.6, Turbopack mặc định.
- Browser trên dev, snapshot riêng: **17/17 ca Pass**, không pageerror.
  Hai ca mới kiểm tra JSON đảo thứ tự nhiều khóa qua API, dữ liệu legacy mở
  form rồi lưu không sửa, giữ yêu cầu mua PENDING; sửa/ẩn/bỏ ẩn hàng cuối
  trang hai trở về trang một với 20 tin và đúng bộ lọc. Ba thao tác phân trang
  được chạy ở Light 1280px và Dark 390px; ma trận form Light/Dark của lần
  trước vẫn chạy lại. Script chờ ảnh decode và dùng selector trường đang
  hiển thị để tránh DOM được Next giữ ẩn. Có **16 ảnh** trong lần chạy này,
  giữ local, không commit PNG.
- Kiểm tra riêng trên production: **4 tình huống Pass** — ẩn/sửa hàng cuối
  trang hai, PATCH JSON đảo khóa và mở/lưu thông số legacy không thay đổi.
  Tin không bị đưa lại PENDING hoặc từ chối yêu cầu mua khi nội dung không đổi.
- **Giới hạn production đã biết ở T015 vẫn giữ nguyên:** upload trả 201 và file
  tồn tại nhưng GET URL ảnh mới trên `npm start` có thể trả 404 cho tới khi
  khởi động lại server. Vì vậy không báo toàn bộ luồng upload Browser trên
  production Pass; dùng `npm run dev` cho vận hành local theo repo. Hai bản
  sửa lần này không thay đổi cơ chế lưu/phục vụ ảnh.
- `node scripts/trace-specs.mjs`: vẫn **Blocked, MODULE_NOT_FOUND**, vì main
  chưa khôi phục script. Kiểm tra bổ trợ trong TEMP: **141 AC / 208 TC**,
  **208/208 TC gắn Vitest, 0 AC thiếu TC**; không ghi lại ma trận chung.
- Kiểm tra tài liệu Pass: **38 AC / 72 TC alias**, **72 liên kết tới đúng dòng
  source**, **265 liên kết tương đối tồn tại** trong các tài liệu thay đổi.
  Đối chiếu 12 Mermaid của ba UC không đổi nội dung, giữ kết quả render đã
  kiểm chứng ở Phase 6; không phát sinh diagram hoặc trạng thái nghiệp vụ mới.
- Diff của lần sửa này chỉ **14 file TV3**: service, trang SSR, hai bộ kiểm thử
  Vitest/Browser và tài liệu/truy vết liên quan. Không sửa code/test owner khác,
  schema, dependency/config; file `next-env.d.ts` tự sinh được trả về bản main.
  Log/JSON/bằng chứng giữ local tại
  `src/features/listing/evidence/final-report/rebuild-docs/two-fixes/`.
