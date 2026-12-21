# Test Cases - UC-17: Quản lý thông báo cá nhân

- **Nguồn đặc tả:** [UC-17/dac-ta.md](../../../01-phantich/use-cases/UC-17-quan-ly-thong-bao/dac-ta.md).
- **Endpoint liên quan:** `GET /api/notifications`, `PATCH /api/notifications/[id]/read`,
  `PATCH /api/notifications/read-all`.
- **Quy tắc thiết kế kiểm chứng:** Chỉ dữ liệu của phiên, phân trang và lọc an toàn,
  unreadCount độc lập trang/nhóm, cập nhật đúng chủ, idempotence và link an toàn.
- **Test thực thi:** [tests/notification.test.ts](../../../../tests/notification.test.ts).
- **Fixture:** A=owner ACTIVE, C=người khác ACTIVE, L=LOCKED. A có N1/N2 chưa đọc,
  N3 đã đọc; C có N4 chưa đọc. Cả bốn ban đầu cùng type PURCHASE_REQUEST_RECEIVED,
  thứ tự thời gian N3 mới hơn N2 mới hơn N1. Ca nhóm thêm một NEW_CHAT_MESSAGE chưa đọc cho A.
  UUID và dữ liệu được tạo/dọn riêng, không dùng mật khẩu fixture để đăng nhập UI.
- **Quy ước bằng chứng:** Mã TC đầu dòng thuộc tài liệu mới; cột Cách test chỉ đúng mã
  `it` đã có. Một `it` chứa nhiều assertion có thể làm bằng chứng cho nhiều dòng đơn nguyên.
  Không đổi mã TC-F05 trong lịch sử, không suy ra UI Pass từ API Pass.

## 1. `US-17.1` - Xem/lọc và đánh dấu thông báo cá nhân

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
|---|---|---|---|---|---|---|---|
| **TC-17.1.1-1** | `AC-17.1.1` | Happy Path | Có bảng NOTIFICATION_GROUPS và constants hiện tại | So sánh danh sách type trong bốn nhóm với NOTIFICATION_TYPE_VALUES | Đủ 18 type, không thiếu/thêm/trùng giá trị khi phân nhóm | Vitest `TC-17.1.1-1` | Pass |
| **TC-17.1.1-2** | `AC-17.1.1` | Happy Path | Phiên A, fixture N1..N4 | GET kèm userId=C | 200; chỉ N3/N2/N1 của A; total=3, unreadCount=2, mặc định page=1/limit=10 | Vitest `TC-F05-04-01-01-1` | Pass |
| **TC-17.1.1-3** | `AC-17.1.1` | Happy Path | A có ba thông báo | GET page=2, limit=2 | 200; items chỉ N1, total=3, unreadCount vẫn 2 | Vitest `TC-F05-04-01-01-1` | Pass |
| **TC-17.1.1-4** | `AC-17.1.1` | Happy Path | A có N1/N2 chưa đọc, N3 đã đọc | GET unreadOnly=true, limit=1, page=2 | 200; N1, total=2, unreadCount=2; badge không bằng số item trang | Vitest `TC-F05-04-01-02-1` | Pass |
| **TC-17.1.1-5** | `AC-17.1.1` | Happy Path | Thêm một chat chưa đọc cho A, tổng chưa đọc=3 | GET group=chat, unreadOnly=true, limit=1 | Một NEW_CHAT_MESSAGE; total=1 nhưng unreadCount=3 | Vitest `TC-17.1.1-1` | Pass |
| **TC-17.1.1-6** | `AC-17.1.1` | Happy Path | Fixture có thêm chat nhưng không có thông báo exchange | GET group=exchange | items=[], total=0; unreadCount vẫn 3 | Vitest `TC-17.1.1-1` | Pass |
| **TC-17.1.1-7** | `AC-17.1.1` | Happy Path | A có thông báo | GET và kiểm tra tập key của item | Chỉ id/type/title/message/link/isRead/createdAt; không trả userId/passwordHash | Vitest `TC-F05-04-01-01-1` | Pass |
| **TC-17.1.1-8** | `AC-17.1.1` | Happy Path | Người dùng ACTIVE có thông báo; biết số chưa đọc qua API | Mở chuông, đối chiếu tiêu đề/nội dung/thời gian, chọn một tin rồi GET lại | Chỉ thông báo của mình, badge khớp quy tắc hiển thị TV4; PATCH thành công thì DB đã đọc; link điều hướng đúng. Không yêu cầu điều khiển group chưa có | Playwright `TC-17.1.1-8` ([light](evidence/TC-17.1.1-8-light.png), [dark](evidence/TC-17.1.1-8-dark.png)) | Pass |
| **TC-17.1.2-1** | `AC-17.1.2` | Alternative | N1 thuộc A | PATCH read N1 hai lần tuần tự, đọc DB/badge | Cả hai 200 với id/isRead=true; DB đã đọc; unreadCount từ 2 còn 1 | Vitest `TC-F05-04-01-03-1` | Pass |
| **TC-17.1.2-2** | `AC-17.1.2` | Alternative | A có hai chưa đọc; C có N4 chưa đọc | PATCH read-all bằng A | 200/updatedCount=2; A hết chưa đọc, N4 của C vẫn chưa đọc | Vitest `TC-F05-04-01-04-1` | Pass |
| **TC-17.1.2-3** | `AC-17.1.2` | Alternative | Read-all trước đó đã thành công, chưa có tin mới | PATCH read-all lần hai | 200/updatedCount=0, không phải lỗi 404/409 | Vitest `TC-F05-04-01-04-1` | Pass |
| **TC-17.1.2-4** | `AC-17.1.2` | Alternative | A đã đọc tất cả | GET unreadOnly=true | 200/items=[], total=0, unreadCount=0 | Vitest `TC-F05-04-01-04-1` | Pass |
| **TC-17.1.3-1** | `AC-17.1.3` | Exception | N2 có link protocol-relative //evil.example | GET danh sách bằng A | N2 trả link=/, không điều hướng ra ngoài origin | Vitest `TC-17.1.3-1` | Pass |
| **TC-17.1.3-2** | `AC-17.1.3` | Exception | N1 có link /listings/missing-id, tin không tồn tại | GET rồi đọc N1 trực tiếp từ DB fixture | Response link=/listings; link DB giữ nguyên và N1 vẫn chưa đọc | Vitest `TC-17.1.3-1` | Pass |
| **TC-17.1.3-3** | `AC-17.1.3` | Exception | N4 thuộc C, caller A | PATCH read N4 | 403 FORBIDDEN; N4 vẫn chưa đọc | Vitest `TC-F05-04-01-03-2` | Pass |
| **TC-17.1.3-4** | `AC-17.1.3` | Exception | A; ID thông báo không tồn tại | PATCH read ID thiếu | 404 NOT_FOUND | Vitest `TC-F05-04-01-03-2` | Pass |
| **TC-17.1.3-5** | `AC-17.1.3` | Exception | Guest không cookie | GET thông báo | 401 UNAUTHENTICATED, không lộ dữ liệu | Vitest `TC-F05-04-01-05-1` | Pass |
| **TC-17.1.3-6** | `AC-17.1.3` | Exception | Phiên L, tài khoản LOCKED | GET thông báo | 403 FORBIDDEN | Vitest `TC-F05-04-01-05-1` | Pass |
| **TC-17.1.3-7** | `AC-17.1.3` | Exception | A, N1 thuộc A nhưng Origin khác ứng dụng | PATCH read N1 | 403 FORBIDDEN; chưa đọc vẫn giữ nguyên | Vitest `TC-F05-04-01-05-1` | Pass |
| **TC-17.1.3-8** | `AC-17.1.3` | Exception | A; group=invalid | GET thông báo | 400 VALIDATION_ERROR | Vitest `TC-17.1.1-1` | Pass |
| **TC-17.1.3-9** | `AC-17.1.3` | Exception | A; unreadOnly=invalid | GET thông báo | 400 VALIDATION_ERROR | Vitest `TC-F05-04-01-02-1` | Pass |
| **TC-17.1.3-10** | `AC-17.1.3` | Exception | A; page=1e30 | GET thông báo | 400 VALIDATION_ERROR vì page/skip không an toàn | Vitest `TC-F05-04-01-01-1` | Pass |
| **TC-17.1.4-1** | `AC-17.1.4` | Timeout | Chuông đang dùng tài khoản ACTIVE, chặn GET bằng Offline | Mở chuông, chờ fetch lỗi, bật mạng và chọn thử lại | Hiện lỗi tải/thử lại, kết thúc loading; khi thử lại thành công mới đồng bộ badge | Playwright `TC-17.1.4-1` ([light](evidence/TC-17.1.4-1-light.png)) | Pass |
| **TC-17.1.4-2** | `AC-17.1.4` | Timeout | Có chưa đọc trên chuông; chặn PATCH read-all | Chọn đánh dấu tất cả, chờ lỗi | Hiện lỗi kết nối, mở lại nút; không coi lỗi mạng là bằng chứng DB chưa cập nhật | Playwright `TC-17.1.4-2` ([light](evidence/TC-17.1.4-2-light.png)) | Pass |
| **TC-17.1.4-3** | `AC-17.1.4` | Timeout | Chuông đã tải N1 chưa đọc; PATCH một tin bị lỗi | Chọn N1, quan sát điều hướng rồi GET lại số đếm | UI hiện tại vẫn điều hướng và cập nhật lạc quan; GET xác nhận DB thật. Ghi nhận giới hạn phối hợp TV4, không giả định API đã ghi | Playwright `TC-17.1.4-3` ([light](evidence/TC-17.1.4-3-light.png)) | Pass |
| **TC-17.1.5-1** | `AC-17.1.5` | Conflict | N1 thuộc A, chưa đọc | Gửi hai PATCH read cùng N1 bằng Promise.all, đọc DB | Kết quả idempotent, không đảo ngược isRead hay ảnh hưởng C; mục tiêu hai 200 nếu không có lỗi DB, cần ghi lại mã thực nhận | Vitest `TC-17.1.5-1` | Pass |
| **TC-17.1.5-2** | `AC-17.1.5` | Conflict | A vừa read-all thành công; sau câu cập nhật có một thông báo mới cho A | Tạo tin mới sau read-all, GET unreadOnly=true | Tin mới vẫn isRead=false; unreadCount=1, không được suy rằng read-all làm mọi tin tương lai đã đọc | Vitest `TC-17.1.5-2` | Pass |

## 2. Phân vùng dữ liệu và biên

| Dữ liệu | Kết quả mong đợi | Bằng chứng / giới hạn |
|---|---|---|
| Không truyền page/limit | page=1, limit=10 | TC-17.1.1-2 |
| page=0.5, limit=0.5 | page=1, limit=10 sau chuẩn hóa của module | Có assertion trong TC-F05-04-01-01-1 |
| Trang 3 với limit=2 trong tổng ba thông báo | items rỗng, không 404 | Có assertion trong TC-F05-04-01-01-1 |
| limit=100 / 101 | Cả hai tối đa 100 sau helper, không kéo quá giới hạn | Pass: TC-17.1.1-9 gọi GET với từng giá trị và kiểm tra limit trả về bằng 100 |
| unreadOnly=true/false | Lọc chưa đọc / tất cả, vẫn trong phiên | TC-F05-04-01-02-1 |
| group=__proto__ | 400, không dùng thuộc tính kế thừa làm nhóm | Có assertion trong TC-17.1.1-1 |
| Link https ngoài, backslash, mã hóa slash/control, legacy /seller/shop | Về / | Các giá trị có assertion riêng trong TC-17.1.3-1 |
| Đã đọc một tin gọi lại | 200/isRead=true | TC-17.1.2-1 là tuần tự; TC-17.1.5-1 nay đã kiểm tra hai PATCH đồng thời, cùng 200 |

## 3. Chính sách và kết quả thực thi

Kết quả lịch sử ngày 13/12/2026: tổng 27 dòng TC truy vết đủ 5/5 AC, 27 Pass trong bảng chính.
TC-17.1.4-3 Pass theo hành vi giới hạn đã đặc tả: PATCH bị abort, UI vẫn điều hướng, GET xác nhận DB chưa đọc; không có nghĩa lỗi cập nhật lạc quan của TV4 đã được sửa.

Chạy `npm.cmd run check` với DATABASE_URL trỏ CSDL kiểm thử riêng đã đồng bộ schema/seed.
Ngày chạy đối chiếu: 13/12/2026. Pass chỉ áp dụng các assertion đã có và phạm vi từng dòng;
không có test UI tự động trong file Vitest này.

Không có TC xóa thông báo như chức năng đã triển khai: chính sách hiện tại giữ thông báo đã đọc,
chưa có DELETE hay nút dọn. V2 có bộ lọc trên `/notifications`; chuông dẫn tới trang này, không có bộ lọc ngay trong dropdown.
Ca lỗi PATCH một tin trên UI phản ánh giới hạn đã ghi trong đặc tả, không xác nhận trải nghiệm chịu lỗi đã hoàn thiện.
UI được chạy bằng Chrome headless và fixture riêng. Ca GET mất mạng đợi Navbar khởi tạo phiên xong mới ngắt mạng, tránh nhầm lỗi tiền điều kiện với lỗi chuông.
[Báo cáo thực thi chung](../UC-15-gui-yeu-cau-mua/evidence/test-execution.md) và [JSON trình duyệt](../UC-15-gui-yeu-cau-mua/evidence/browser-results.json).

## 4. Hồi quy V2 - TV5-02..04 (19/12/2026)

| Phạm vi | Kết quả mong đợi | Bằng chứng | Kết quả |
|---|---|---|---|
| group=transaction, unreadOnly và phân trang | Gộp purchase/exchange, loại chat; total theo lọc, unreadCount toàn bộ; chỉ dữ liệu của phiên | Vitest notification: `TV5-02: nhóm giao dịch gộp mua và trao đổi, giữ phân trang và phạm vi người nhận` | Pass |
| group=moderation, đánh dấu một tin đã đọc | Đúng dữ liệu/total, unreadCount giảm đúng; không sửa thông báo người khác; unreadOnly=1 trả 400 | Vitest notification: `TV5-04: lọc kiểm duyệt kết hợp chưa đọc, số đếm và quyền sở hữu sau thao tác đọc` | Pass |
| Các thông báo trùng createdAt | id DESC làm khóa phụ, không lặp giữa trang; trang vượt trả items rỗng, giữ total/unreadCount | Vitest notification: `TV5-04: phân trang thông báo trùng thời gian tạo có thứ tự ổn định và không lặp` | Pass |
| Link /notifications, backslash và mã hóa độc hại | Cho phép /notifications và query hợp lệ; link ngoài/backslash/đường dẫn lạ về / | Vitest notification: `TC-17.1.3-1` và `TV5-04: phân trang thông báo trùng thời gian tạo có thứ tự ổn định và không lặp` | Pass |
| Đứng yên ở tab hiển thị; sau đó ẩn và hiện lại | Tự refresh, ẩn dừng timer, hiện tải ngay, cleanup gỡ listener | Vitest scheduler: `tự cập nhật khi đứng yên; dừng khi tab ẩn và tải ngay khi trở lại` | Pass (logic polling) |
| Tab ẩn từ đầu hoặc đang có request | Không gọi khi ẩn; abort request khi ẩn/cleanup | Vitest scheduler: `tab ẩn từ đầu không gọi API; hủy request khi ẩn hoặc cleanup` | Pass (logic polling) |
| Request chậm hoặc lỗi mạng | Không gọi chồng, không mất lịch thử lại | Vitest scheduler: `request chậm không bị gọi chồng; lỗi mạng vẫn được thử lại` | Pass (logic polling) |
| Trang /notifications Light/Dark | Bộ lọc, phân trang, đọc một/tất cả, loading/error, link từ chuông hoạt động đúng trên trình duyệt | [Biên bản V2 21/12/2026](evidence/notification-ui-execution.md): V2-NOTIFY-01..06 Light/Dark, ảnh và JSON; loading/error ở thao tác PATCH chậm/mất mạng và thử lại | Pass (UI Light/Dark, đúng phạm vi biên bản) |
| Badge tại /transactions hoặc /chat | Tạo thông báo từ tài khoản khác, quan sát badge đổi; tab ẩn không gọi polling | [Biên bản V2 21/12/2026](evidence/notification-ui-execution.md): V2-NOTIFY-07..08 tại /transactions; POST mua thật, tab ẩn thật 18 giây không thêm GET, hiện lại badge cập nhật; [JSON đo visibility](evidence/notification-visibility-results.json) | Pass (UI Light/Dark tại /transactions) |

Đối chiếu V2: `npm.cmd run check` đạt 568/568 test trong 16 file; purchase 32/32, notification 17/17.
Vitest tự dùng `prisma/test.db` và global setup đồng bộ schema/seed, tách khỏi `prisma/dev.db`.
Kết quả tự động không nâng ảnh và kết quả UI ngày 13/12 thành bằng chứng UI V2.

Ngày 21/12/2026, bổ sung đúng hai dòng UI còn chờ theo danh sách minh chứng của nhóm: **16/16 lượt trình duyệt Pass**, 18 ảnh và hai JSON trên code `e1de006`. Check đạt 675/675 test, 18 file; build đạt với 6 cảnh báo tracing Listing đã có. Loading/error kiểm chứng ở thao tác cập nhật thông báo; chưa chủ động gây lỗi riêng server error boundary. Không sửa hoặc nhận nghiệm thu Auth UC-01..04 trong lượt này.
