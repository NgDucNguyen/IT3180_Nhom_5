# Tasks F07 - Đề nghị Trao đổi thiết bị (TV7), Sprint 2 và Sprint 3

- **Feature**: `F07` · **Owner**: TV7 · **Nhánh hiện thực Sprint 2**: `feat/tv7-sprint2-exchange-api` · **Nhánh hồ sơ hiện tại**: `docs/tv7-exchange-docs-review`
- **Spec**: [spec.md](spec.md)
- **Vùng được phép sửa (AGENTS.md)**: `src/features/exchange/**`, `src/app/api/exchange-offers/**`, `src/app/exchanges/**`, `src/app/exchange/**`, `docs/srs/module-tv7-exchange.md`, `tests/exchange.test.ts`, `docs/specs/007-exchange/**`.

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
- [X] **T007** `[F07]` Gắn mã TC/AC cho test kế thừa trong `tests/exchange.test.ts`; các test bổ sung dùng TC-21/TC-22 và được ánh xạ trong hai bảng test chuẩn.
- [X] **T008** `[F07]` Chỉ ghi Pass cho phạm vi có bằng chứng, chạy check/build và đối chiếu truy vết AC/TC với công cụ có trong repository. Kết quả hiện hành nằm trong [verification.md](verification.md).

## Checklist rà soát Sprint 3

- [x] Đồng bộ [SRS F07](../../srs/module-tv7-exchange.md) theo mã nguồn.
- [x] Tài liệu [Sequence Diagram](../../diagrams/sequence-diagram.md) có SD-07 cho thao tác chấp nhận trao đổi.
- [x] Hoàn tất [CFG, phân lớp tương đương và giá trị biên](../../testing/whitebox-blackbox-exchange.md).
- [x] Viết [10 ca kiểm thử UI](../../testing/ui-exchange.md) và liên kết hai ảnh sẵn có.
- [x] Đối chiếu `spec.md`, `plan.md` và hai bảng test UC-21/UC-22; số liệu hiện hành và phạm vi UI được ghi trong [biên bản kiểm chứng](verification.md).

## Sprint 3 Wave 1 — UC-F07-04

- **Nhánh**: `feat/tv7-sprint3-exchange-notify`.
- [x] **T009** `[UC-F07-04]` Đặc tả hai User Stories, chín AC và mười mã TC cho thông báo vòng đời, auto-reject và rollback.
- [x] **T010** `[US-F07-04-01]` Tích hợp helper thông báo đúng loại, đúng người, đúng link trong transaction gửi/chấp nhận/từ chối/hủy.
- [x] **T011** `[US-F07-04-02]` Thông báo cho proposer/buyer của các đề nghị và yêu cầu mua PENDING cạnh tranh trên X/Y thực sự bị từ chối tự động.
- [x] **T012** `[UC-F07-04]` Bổ sung test API/SQLite cho thông báo, chống lặp, phân quyền và rollback khi helper lỗi.
- [x] **T013** `[UC-F07-04]` Thêm SD-09 phát/đọc thông báo và SD-10 upload/lưu gallery; đối chiếu với hợp đồng API tích hợp, ghi rõ quyền sở hữu TV3/TV4/TV5/TV7.
- [x] **T014** `[UC-F07-04]` Chạy check/build, đối chiếu trực tiếp truy vết và chỉ ghi Pass khi có bằng chứng; không ghi nhận chạy lại script truy vết đã không còn trong repo.

## Chốt hồ sơ ba giai đoạn UC-21/UC-22

- [x] **T015** Đồng bộ đặc tả, Activity/Sequence/State Machine với nghiệp vụ; có nhánh auto-reject từ yêu cầu mua của TV6.
- [x] **T016** Đồng bộ SRS: cặp hai chiều, tối đa 5 đề nghị, đối soát 7 ngày, timeout 15 giây và thông báo nguyên tử; sửa liên kết tài liệu.
- [x] **T017** Đối chiếu 5 User Story, 25 AC, 96 dòng TC và tên test nguồn; tách 87 dòng ánh xạ Vitest với 9 dòng UI dùng kết quả nghiệm thu trước đợt chỉnh docs.
- [x] **T018** Chạy lại check/build trên snapshot b49baa1: 546/546 test toàn dự án, 91/91 TV7; ghi rõ cảnh báo build và phạm vi chưa chạy lại UI.
- [x] **T019** Ghi ma trận 25 AC và nguồn kiểm chứng trong [verification.md](verification.md); không sửa ma trận tổng hợp của TV8.
