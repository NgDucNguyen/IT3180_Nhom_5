# Tasks Sprint 2: F07 — Đề nghị Trao đổi thiết bị (TV7)

- **Feature**: `F07` · **Owner**: TV7 · **Nhánh hiện thực Sprint 2**: `feat/tv7-sprint2-exchange-api` · **Nhánh hồ sơ Sprint 3**: `feat/tv7-final-deliverables`
- **Spec**: [spec.md](spec.md)
- **Vùng được phép sửa (AGENTS.md)**: `src/features/exchange/**`, `src/app/api/exchange-offers/**`, `src/app/exchanges/**`, `src/app/exchange/**`, `docs/srs/module-tv7-exchange.md`, `tests/exchange.test.ts`, `specs/007-exchange/**`.

## Checklist Sprint 2 đã merge vào main qua PR #10

### Phase 1 — API Gửi & Danh sách Đề nghị Trao đổi (`UC-F07-01`)
- [X] **T001** `[US-F07-01-01]` Tạo `src/features/exchange/service.ts` tái sử dụng `validateCreateExchangeOffer` đã có ở Sprint 1: đọc X, Y và kiểm tra trùng `PENDING` từ Prisma, tạo `ExchangeOffer` trạng thái `PENDING`.
- [X] **T002** `[US-F07-01-02]` Tạo `src/app/api/exchange-offers/route.ts` (`POST` tạo đề nghị trả `201`; `GET` trả danh sách đề nghị đã gửi / đã nhận của user hiện tại có phân trang, `select` không lộ `passwordHash`).

### Phase 2 — API Chấp nhận, Từ chối & Hủy Đề nghị (`UC-F07-02`)
- [X] **T003** `[US-F07-02-01]` Tạo `src/app/api/exchange-offers/[id]/accept/route.ts` (`POST`): chạy trong `prisma.$transaction`:
  - Kiểm tra đúng người nhận A (`403`), offer đang `PENDING` (`409`).
  - Khóa có điều kiện đồng thời cả X và Y (`ACTIVE → IN_TRANSACTION`, kiểm tra `count === 2` hoặc từng bản ghi `count === 1`, rollback ngay nếu 1 trong 2 không còn `ACTIVE`).
  - Chuyển offer `PENDING → ACCEPTED`.
  - **Auto-reject** mọi `ExchangeOffer` và `PurchaseRequest` đang `PENDING` khác liên quan tới X hoặc Y (`AC-F07-02-01-01`).
  - Tạo đúng 1 `Transaction` với `type = EXCHANGE`, `listingId = X.id`, `secondaryListingId = Y.id`, `exchangeOfferId = offer.id`.
- [X] **T004** `[UC-F07-02]` Tạo `src/app/api/exchange-offers/[id]/reject/route.ts` (chỉ A) và `cancel/route.ts` (chỉ B): chuyển `PENDING → REJECTED / CANCELLED` qua `assertExchangeOfferTransition`, không đổi trạng thái X, Y.

### Phase 3 — Giao diện Đề nghị Trao đổi
- [X] **T005** `[UC-F07-03]` Xây dựng trang `src/app/exchanges/page.tsx` (và alias `/exchange`): 2 tab "Đề nghị đã gửi" & "Đề nghị đã nhận", hiển thị 2 thiết bị X ↔ Y, `cashTopUp`, nút Chấp nhận / Từ chối / Hủy có `ConfirmDialog`, kèm modal chọn thiết bị Y của mình để gắn vào Action Slot TV7.

### Phase 4 — Kiểm thử & Truy vết (`AC` → `TC`)
- [X] **T006** `[TC-F07-02-01-01-1]` `[TC-F07-02-01-01-2]` `[TC-F07-02-01-02-1]` Viết test tích hợp cho `accept` (khóa 2 tin, auto-reject đề nghị/yêu cầu `PENDING` khác, rollback khi Y đã bị khóa), `reject`, `cancel` trong `tests/exchange.test.ts`.
- [X] **T007** `[F07]` Gắn mã `TC-F07-... [AC-F07-...]` vào toàn bộ `it(...)` trong `tests/exchange.test.ts` khớp 100% với `specs/007-exchange/spec.md`.
- [X] **T008** `[F07]` Đổi trạng thái các TC trong `specs/007-exchange/spec.md` sang `Pass`, chạy `npm run check`, `npm run build` và `node scripts/trace-specs.mjs`.

## Checklist rà soát Sprint 3

- [x] Đồng bộ [SRS F07](../../docs/srs/module-tv7-exchange.md) theo mã nguồn.
- [x] Tài liệu [Sequence Diagram](../../docs/diagrams/sequence-diagram.md) có SD-07 cho thao tác chấp nhận trao đổi.
- [x] Hoàn tất [CFG, phân lớp tương đương và giá trị biên](../../docs/testing/whitebox-blackbox-exchange.md).
- [x] Viết [10 ca kiểm thử UI](../../docs/testing/ui-exchange.md) và liên kết hai ảnh sẵn có.
- [x] Đối chiếu `spec.md` và `plan.md`. Xác nhận 14/14 mã TC F07 liên kết với Vitest, 39/39 lượt test F07 và 277/277 lượt test toàn repo đạt trên bản sao SQLite cục bộ.

## Sprint 3 Wave 1 — UC-F07-04

- **Nhánh**: `feat/tv7-sprint3-exchange-notify`.
- [x] **T009** `[UC-F07-04]` Đặc tả hai User Stories, chín AC và mười mã TC cho thông báo vòng đời, auto-reject và rollback.
- [x] **T010** `[US-F07-04-01]` Tích hợp helper thông báo đúng loại, đúng người, đúng link trong transaction gửi/chấp nhận/từ chối/hủy.
- [x] **T011** `[US-F07-04-02]` Thông báo cho proposer/buyer của các đề nghị và yêu cầu mua PENDING cạnh tranh trên X/Y thực sự bị từ chối tự động.
- [x] **T012** `[UC-F07-04]` Bổ sung test API/SQLite cho thông báo, chống lặp, phân quyền và rollback khi helper lỗi.
- [x] **T013** `[UC-F07-04]` Thêm SD-09 phát/đọc thông báo và SD-10 upload/lưu gallery theo contract Sprint 3. Ghi rõ phần đang chờ TV3/TV4/TV5 tích hợp.
- [x] **T014** `[UC-F07-04]` Chạy check, build và trace; chỉ chuyển các TC mới sang Pass khi đã kiểm chứng.
