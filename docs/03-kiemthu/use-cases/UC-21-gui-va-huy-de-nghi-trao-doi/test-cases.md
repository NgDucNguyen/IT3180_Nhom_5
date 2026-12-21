# Test Cases - UC-21: Gửi, chỉnh sửa và hủy đề nghị trao đổi

- **Nguồn đặc tả:** [UC-21-gui-va-huy-de-nghi-trao-doi/dac-ta.md](../../../01-phantich/use-cases/UC-21-gui-va-huy-de-nghi-trao-doi/dac-ta.md).
- **Endpoint liên quan:** `GET /api/exchange-offers`, `POST /api/exchange-offers`, `POST /api/exchange-offers/[id]/cancel`, `PATCH /api/exchange-offers/[id]`.
- **Quy tắc thiết kế kiểm chứng:** Template 9; mỗi dòng là một kịch bản hoặc giá trị biên độc lập, có AC nguồn. BVA tiền bù [0,2147483647], cặp hai chiều, tối đa 5 PENDING trên Y, hạn 7 ngày, quyền actor và transaction nguyên tử.
- **Dữ liệu:** fixture Vitest tạo user/tin riêng có UUID, không dùng hoặc xóa dữ liệu seed. Kiểm thử tay dùng `an@nhom5.vn`, `binh@nhom5.vn`, `mua@nhom5.vn`, `admin@nhom5.vn`, mật khẩu `123456` theo AGENTS; cần tự chuẩn bị X/Y ACTIVE phù hợp, không giả định seed lúc nào cũng có tin ở đúng trạng thái.
- **Bằng chứng:** [tests/exchange.test.ts](../../../../tests/exchange.test.ts) và [biên bản V1 lưu trữ](../../../_archive-sprint3/specs/007-exchange/verification.md). Mã TC-F07-* là định danh test kế thừa; các ca bổ sung dùng TC-21/TC-22. Mỗi mã ở cột Cách test được đối chiếu với mã nguồn test; một test tham số hóa có thể chứng minh nhiều dòng TC tài liệu.
- **Kiểm chứng V2 ngày 19/12/2026:** code TV7-01..08 tại `c2fa355`, nền `v2` tại `571f3d3`, bổ sung bộ test TV7-09..10 trên nhánh `feat/tv7-v2-exchange-tests-docs`. `npm run check` đạt TypeScript, **16/16 tệp**, **621/621 test**; riêng `tests/exchange.test.ts` **161/161**. Chạy trực tiếp trên repo chính với `prisma/test.db` cô lập, không ghi CSDL demo. Build của code nghiệp vụ tại `c2fa355` đã đạt; đợt này chỉ đổi test và tài liệu, không thay mã chạy.
- **Kiểm chứng tài liệu:** **35/35 AC** có TC truy vết; **147 dòng TC** (UC-21: 109, UC-22: 38); **12 sơ đồ Mermaid** trong hai đặc tả; đối chiếu mã AC/TC và tên test, kiểm tra liên kết, UTF-8 và cú pháp Mermaid. Kiểm tra cú pháp không thay thế nghiệm thu bố cục hình.
- **Phạm vi kết quả:** Test tự động gọi route thật với SQLite thật, không mock Prisma hoặc Auth. Mock helper thông báo chỉ dùng để kiểm tra rollback. Ca UI/timeout bổ sung V2 của TV7 đã được chạy ngày 21/12/2026 ở Light/Dark và đạt; xem biên bản bên dưới. Kết quả UI V1 tại `d1722d4` vẫn là mốc lịch sử riêng; không dùng test render tĩnh để thay cho tương tác trình duyệt.
- **Bổ sung kiểm chứng UI 21/12/2026:** `TC-21.4.4-1` đạt Light/Dark, code nghiệp vụ `da37199`; [kết quả, phương pháp và ảnh minh chứng](evidence/ui-network-20261221/verification.md). Hai ca của TV7 đạt tổng cộng 4/4 lượt theo chế độ; dữ liệu demo giữ nguyên.

---

## 1. `US-21.1` - Gửi máy Y kèm tiền bù để đổi lấy máy X

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-21.1.1-1** | `AC-21.1.1` | Happy Path | B USER/SELLER; X/Y ACTIVE, X nhận đổi, Y thuộc B | POST dữ liệu hợp lệ; đọc offer/tin/notification | 201, đúng proposer/receiver, PENDING; X/Y ACTIVE, một RECEIVED tới A | Vitest: TC-F07-01-02-01-1; TC-F07-04-01-01-1 | Pass |
| **TC-21.1.1-2** | `AC-21.1.1` | Happy Path | B là USER, Y allowExchange=false | POST cashTopUp=0; render modal | 201; chấp nhận Y không bật nhận đổi; UI có quy ước tiền bù và hướng dẫn gửi ngược | Vitest: TC-21.1.1-2 | Pass |
| **TC-21.1.2-1** | `AC-21.1.2` | Alternative | X/Y hợp lệ, cashTopUp bỏ trống | POST rồi kiểm tra DTO | 201; cashTopUp=0; danh tính giả trong body bị bỏ qua | Vitest: TC-F07-01-02-01-1 | Pass |
| **TC-21.1.2-2** | `AC-21.1.2` | Alternative | X/Y mới; message chỉ khoảng trắng | POST message="   " | 201, message=null | Vitest: TC-21.1.2-1 với trắng | Pass |
| **TC-21.1.2-3** | `AC-21.1.2` | Alternative | X/Y mới; message=null | POST message=null | 201, message=null | Vitest: TC-21.1.2-1 với null | Pass |
| **TC-21.1.2-4** | `AC-21.1.2` | Alternative | X/Y mới; message dài đúng 500 ký tự | POST message 500 ký tự | 201, lưu đúng 500 ký tự | Vitest: TC-21.1.2-1 với 500 ký tự | Pass |
| **TC-21.1.3-1** | `AC-21.1.3` | Exception | X/Y mới hợp lệ; cashTopUp=-1 | POST một lần; đọc DB | 400; không tạo offer | Vitest: TC-21.1.3-1, tham số tương ứng | Pass |
| **TC-21.1.1-3** | `AC-21.1.1` | Happy Path | X/Y mới hợp lệ; cashTopUp=0 | POST một lần; đọc DB | 201; lưu đúng 0 VND | Vitest: TC-21.1.3-1, tham số tương ứng | Pass |
| **TC-21.1.1-4** | `AC-21.1.1` | Happy Path | X/Y mới hợp lệ; cashTopUp=1 | POST một lần; đọc DB | 201; lưu đúng 1 VND | Vitest: TC-21.1.3-1, tham số tương ứng | Pass |
| **TC-21.1.1-5** | `AC-21.1.1` | Happy Path | X/Y mới hợp lệ; cashTopUp=2147483646 | POST một lần; đọc DB | 201; lưu đúng 2147483646 VND | Vitest: TC-21.1.3-1, tham số tương ứng | Pass |
| **TC-21.1.1-6** | `AC-21.1.1` | Happy Path | X/Y mới hợp lệ; cashTopUp=2147483647 | POST một lần; đọc DB | 201; lưu đúng 2147483647 VND | Vitest: TC-21.1.3-1, tham số tương ứng | Pass |
| **TC-21.1.3-2** | `AC-21.1.3` | Exception | X/Y mới hợp lệ; cashTopUp=2147483648 | POST một lần; đọc DB | 400; không tạo offer | Vitest: TC-21.1.3-1, tham số tương ứng | Pass |
| **TC-21.1.3-3** | `AC-21.1.3` | Exception | X/Y mới hợp lệ; cashTopUp=0.5 | POST một lần; đọc DB | 400; không tạo offer | Vitest: TC-21.1.3-1, tham số tương ứng | Pass |
| **TC-21.1.3-4** | `AC-21.1.3` | Exception | Chưa đăng nhập | POST tạo với dữ liệu hợp lệ | 401 UNAUTHENTICATED | Vitest: TC-F07-01-02-02-1 | Pass |
| **TC-21.1.3-5** | `AC-21.1.3` | Exception | Có phiên B; raw JSON="{" | POST raw JSON hỏng | 400 VALIDATION_ERROR | Vitest: TC-F07-01-02-02-1 | Pass |
| **TC-21.1.3-6** | `AC-21.1.3` | Exception | Có phiên B; body=null | POST body null | 400 VALIDATION_ERROR | Vitest: TC-F07-01-02-02-1 | Pass |
| **TC-21.1.3-7** | `AC-21.1.3` | Exception | Có phiên B; body=[] | POST body mảng | 400 VALIDATION_ERROR | Vitest: TC-F07-01-02-02-1 | Pass |
| **TC-21.1.3-8** | `AC-21.1.3` | Exception | Có phiên B; thiếu hai ID | POST body rỗng | 400 VALIDATION_ERROR | Vitest: TC-F07-01-02-02-1 | Pass |
| **TC-21.1.3-9** | `AC-21.1.3` | Exception | Có phiên B; cashTopUp là chuỗi "1" | POST tiền bù sai kiểu | 400 VALIDATION_ERROR | Vitest: TC-F07-01-02-02-1 | Pass |
| **TC-21.1.3-10** | `AC-21.1.3` | Exception | X/Y mới; message dài 501 ký tự | POST message vượt biên | 400, không tạo offer | Vitest: TC-21.1.2-1 với 501 ký tự | Pass |
| **TC-21.1.3-11** | `AC-21.1.3` | Exception | X/Y mới; message=123 | POST message sai kiểu | 400, không tạo offer | Vitest: TC-21.1.2-1 với sai kiểu | Pass |
| **TC-21.1.3-12** | `AC-21.1.3` | Exception | Tài khoản B bị LOCKED | POST tạo khi tài khoản khóa | 403, không tạo offer hoặc notification | Vitest: TC-21.1.3-4 | Pass |
| **TC-21.1.3-13** | `AC-21.1.3` | Exception | ADMIN có phiên; endpoint GET danh sách | Gọi GET danh sách | 403 FORBIDDEN, không ghi nghiệp vụ | Vitest: TC-21.1.3-2 | Pass |
| **TC-21.1.3-14** | `AC-21.1.3` | Exception | ADMIN có phiên; endpoint POST tạo | Gọi POST tạo | 403 FORBIDDEN, không ghi nghiệp vụ | Vitest: TC-21.1.3-2 | Pass |
| **TC-21.1.3-15** | `AC-21.1.3` | Exception | ADMIN có phiên; endpoint POST accept | Gọi POST accept | 403 FORBIDDEN, không ghi nghiệp vụ | Vitest: TC-21.1.3-2 | Pass |
| **TC-21.1.3-16** | `AC-21.1.3` | Exception | ADMIN có phiên; endpoint POST reject | Gọi POST reject | 403 FORBIDDEN, không ghi nghiệp vụ | Vitest: TC-21.1.3-2 | Pass |
| **TC-21.1.3-17** | `AC-21.1.3` | Exception | ADMIN có phiên; endpoint POST cancel | Gọi POST cancel | 403 FORBIDDEN, không ghi nghiệp vụ | Vitest: TC-21.1.3-2 | Pass |
| **TC-21.1.3-18** | `AC-21.1.3` | Exception | B gửi vào tin của chính B | POST tạo | 403 FORBIDDEN, không tạo offer | Vitest: TC-21.1.3-3, nhánh tự đổi | Pass |
| **TC-21.1.3-19** | `AC-21.1.3` | Exception | X allowExchange=false, Y thuộc B | POST tạo | 409 CONFLICT, không tạo offer | Vitest: TC-21.1.3-3, nhánh allowExchange | Pass |
| **TC-21.1.3-20** | `AC-21.1.3` | Exception | Y thuộc người khác | POST tạo dưới phiên B | 403 FORBIDDEN | Vitest: TC-F07-01-02-02-1 | Pass |
| **TC-21.1.3-21** | `AC-21.1.3` | Exception | X/Y không tồn tại | POST ID thiếu trong DB | 404 NOT_FOUND | Vitest: TC-F07-01-02-02-1 | Pass |
| **TC-21.1.3-22** | `AC-21.1.3` | Exception | Request có Origin khác nguồn | POST tạo | 403 FORBIDDEN, không ghi nghiệp vụ | Vitest: TC-22.1.3-2 | Pass |
| **TC-21.1.4-1** | `AC-21.1.4` | Timeout | Modal đã nhập Y/tiền/lời nhắn, DevTools offline | Gửi; sau đó khôi phục mạng và kiểm tra danh sách | Form giữ dữ liệu khi còn mở, nút nhả, thông báo yêu cầu kiểm tra trạng thái trước gửi lại | Edge/CDP: offline khi submit; bằng chứng nghiệm thu trước đợt chỉnh docs | Pass |
| **TC-21.1.4-2** | `AC-21.1.4` | Timeout | Giữ request POST không phản hồi >15 giây | Gửi và chờ | Abort tại client, nhả nút; không kết luận DB chưa commit | Edge/CDP: giữ POST quá 15 giây; bằng chứng nghiệm thu trước đợt chỉnh docs | Pass |
| **TC-21.1.5-1** | `AC-21.1.5` | Conflict | Đã tồn tại PENDING B gửi Y lấy X | A gửi X lấy Y | 409, không thêm offer/notification | Vitest: TC-21.1.5-1 | Pass |
| **TC-21.1.5-2** | `AC-21.1.5` | Conflict | Chưa có offer cho cặp; hai request cùng chiều | Promise.all hai POST | Đúng 201+409, chỉ một cặp PENDING | Vitest: TC-21.1.5-2 với same | Pass |
| **TC-21.1.5-3** | `AC-21.1.5` | Conflict | Chưa có offer cho cặp; hai request ngược chiều | Promise.all hai POST | Đúng 201+409, chỉ một cặp PENDING | Vitest: TC-21.1.5-2 với reverse | Pass |
| **TC-21.1.5-4** | `AC-21.1.5` | Conflict | Y có 4 PENDING | Gửi đề nghị thứ 5 | 201; đủ 5 PENDING | Vitest: TC-21.1.5-3 | Pass |
| **TC-21.1.5-5** | `AC-21.1.5` | Conflict | Y có 5 PENDING | Gửi đề nghị thứ 6 | 409; không thêm thông báo hay PENDING | Vitest: TC-21.1.5-3 | Pass |
| **TC-21.1.1-7** | `AC-21.1.1` | Happy Path | Y có 5 PENDING, hủy một thành công | Gửi đến máy thứ 6 | 201; tổng trở lại đúng 5 | Vitest: TC-21.1.5-3 | Pass |
| **TC-21.1.5-6** | `AC-21.1.5` | Conflict | Y đang có 4 PENDING | Promise.all hai đề nghị đến X và Z mới | 201+409, tổng không vượt 5 | Vitest: TC-21.1.5-4 | Pass |

## 2. `US-21.2` - Xem và hủy đề nghị còn chờ để chủ động dừng thương lượng

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-21.2.1-1** | `AC-21.2.1` | Happy Path | B là proposer, offer PENDING | POST cancel; đọc DB và thông báo | 200, CANCELLED; không sửa X/Y, không Transaction, báo A | Vitest: TC-F07-02-02-01-1; TC-F07-04-01-04-1 | Pass |
| **TC-21.2.1-2** | `AC-21.2.1` | Happy Path | Tên X/Y phân biệt, offer mới | Hủy rồi đọc message | Message có đúng tên X/Y, không chứa offerId/listingId | Vitest: TC-21.2.1-2 với cancel | Pass |
| **TC-21.2.2-1** | `AC-21.2.2` | Alternative | Đang mở hộp xác nhận hủy | Bấm đóng và kiểm tra Network | Không POST, trạng thái giữ nguyên | Edge/CDP: đóng xác nhận hủy và kiểm tra Network; bằng chứng nghiệm thu trước đợt chỉnh docs | Pass |
| **TC-21.2.2-2** | `AC-21.2.2` | Alternative | B có nhiều đề nghị gửi | GET box=sent,page=1,limit=1 | Chỉ proposer B; đúng items/page/limit/total | Vitest: TC-F07-01-02-01-2 | Pass |
| **TC-21.2.2-3** | `AC-21.2.2` | Alternative | A có nhiều đề nghị nhận | GET box=received,page=1,limit=1 | Chỉ receiver A; đúng items/page/limit/total | Vitest: TC-F07-01-02-01-2 | Pass |
| **TC-21.2.2-4** | `AC-21.2.2` | Alternative | Người lạ chưa có đề nghị | GET theo phiên người lạ | 200 items=[],total=0 | Vitest: TC-F07-01-02-01-2 | Pass |
| **TC-21.2.2-5** | `AC-21.2.2` | Alternative | Actor có tin ACTIVE và HIDDEN | GET includeOwn=true | ownListings chỉ tin ACTIVE của actor | Vitest: TC-F07-03-01-02-1 | Pass |
| **TC-21.2.3-1** | `AC-21.2.3` | Exception | Thiếu phiên | POST cancel | 401 UNAUTHENTICATED | Vitest: TC-F07-02-02-01-1 | Pass |
| **TC-21.2.3-2** | `AC-21.2.3` | Exception | Người ngoài không phải proposer | POST cancel | 403 FORBIDDEN | Vitest: TC-F07-02-02-01-1 | Pass |
| **TC-21.2.3-3** | `AC-21.2.3` | Exception | ID không tồn tại | POST cancel | 404 NOT_FOUND | Vitest: TC-F07-02-02-01-1 | Pass |
| **TC-21.2.4-1** | `AC-21.2.4` | Timeout | Đang hủy, chặn mạng hoặc giữ request >15 giây | Xác nhận hủy | Nhả nút và giữ hộp, báo kiểm tra danh sách | Edge/CDP: lỗi mạng/timeout khi hủy; bằng chứng nghiệm thu trước đợt chỉnh docs | Pass |
| **TC-21.2.5-1** | `AC-21.2.5` | Conflict | Offer đã CANCELLED | Cancel lại | 409, không thông báo lặp | Vitest: TC-F07-04-02-05-1 với cancel | Pass |
| **TC-21.2.5-2** | `AC-21.2.5` | Conflict | Offer PENDING còn hạn | Promise.all cancel và accept | 200+409; hai tin và Transaction nhất quán với thao tác thắng | Vitest: TC-22.2.5-1 | Pass |
| **TC-21.2.5-3** | `AC-21.2.5` | Conflict | Offer PENDING đủ 7 ngày | POST cancel | 409 cho thao tác thủ công; đối soát đã giữ CANCELLED, không Transaction | Vitest: TC-22.1.5-3 với cancel | Pass |

## 3. `US-21.3` - Đề nghị không phản hồi tự hết hạn để không treo vô hạn

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-21.3.1-1** | `AC-21.3.1` | Happy Path | createdAt = now - đúng 7 ngày | reconcileExpiredExchangeOffers(actor,now); đọc DB | CANCELLED; X/Y ACTIVE; hai thông báo đúng người và tên thiết bị | Vitest: TC-21.3.1-1 | Pass |
| **TC-21.3.1-2** | `AC-21.3.1` | Happy Path | Cặp cũ đã quá hạn | POST tạo lại cùng cặp | Offer cũ CANCELLED, offer mới 201, chỉ một PENDING | Vitest: TC-21.3.1-2 | Pass |
| **TC-21.3.2-1** | `AC-21.3.2` | Alternative | createdAt = now - 7 ngày +1ms | Đối soát tại now cố định | Không đổi PENDING, không thông báo hết hạn | Vitest: TC-21.3.2-1 | Pass |
| **TC-21.3.2-2** | `AC-21.3.2` | Alternative | Offer đã ACCEPTED, quá 7 ngày | Đối soát tại now | Giữ trạng thái cuối, không phát thông báo hết hạn | Vitest: TC-21.3.2-1 với ACCEPTED | Pass |
| **TC-21.3.2-3** | `AC-21.3.2` | Alternative | Offer đã REJECTED, quá 7 ngày | Đối soát tại now | Giữ trạng thái cuối, không phát thông báo hết hạn | Vitest: TC-21.3.2-1 với REJECTED | Pass |
| **TC-21.3.2-4** | `AC-21.3.2` | Alternative | Offer đã CANCELLED, quá 7 ngày | Đối soát tại now | Giữ trạng thái cuối, không phát thông báo hết hạn | Vitest: TC-21.3.2-1 với CANCELLED | Pass |
| **TC-21.3.3-1** | `AC-21.3.3` | Exception | Offer quá hạn của A/B, C không tham gia | Đối soát theo C | Không đổi offer của A/B | Vitest: TC-21.3.3-1, nhánh C | Pass |
| **TC-21.3.1-3** | `AC-21.3.1` | Happy Path | Offer quá hạn của A/B | GET danh sách theo A | Tự CANCELLED trước đọc | Vitest: TC-21.3.3-1, nhánh A | Pass |
| **TC-21.3.3-2** | `AC-21.3.3` | Exception | Offer quá hạn, mock helper thông báo ném lỗi | Đối soát; đọc lại DB trước retry | Rollback: offer còn PENDING, không thêm thông báo | Vitest: TC-21.3.5-1 | Pass |
| **TC-21.3.4-1** | `AC-21.3.4` | Timeout | Offer quá 7 ngày theo createdAt mô phỏng, trước truy cập hợp lệ vẫn PENDING | Đọc trạng thái sau đối soát người ngoài rồi GET theo người tham gia | Không đổi trước truy cập hợp lệ; GET của actor mới CANCELLED, không cần đợi 7 ngày thật | Vitest: TC-21.3.3-1 (thời gian mô phỏng) | Pass |
| **TC-21.3.5-1** | `AC-21.3.5` | Conflict | Offer vừa được tự hủy | Đối soát lần thứ hai bằng actor còn lại | 0 thay đổi, không thông báo trùng | Vitest: TC-21.3.1-1 | Pass |
| **TC-21.3.5-2** | `AC-21.3.5` | Conflict | Offer quá hạn; hai actor truy cập đồng thời | Promise.all GET của A/B | Chỉ hai thông báo, một lần CANCELLED, cả hai response 200 trong cùng tiến trình, không báo lặp | Vitest: TC-21.3.5-2 | Pass |

### Bổ sung kiểm thử V2 cho các User Story hiện có

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-21.1.5-7** | `AC-21.1.5` | Conflict | Y chưa có đề nghị; 8 X khác nhau | Promise.all 8 POST dùng chung Y | 5 lần 201, 3 lần 409; đúng 5 PENDING và 5 thông báo, Y chưa bị khóa | Vitest: TV7-09-LIMIT | Pass |
| **TC-21.1.3-23** | `AC-21.1.3` | Exception | Đối tác tạo/chấp nhận bị LOCKED hoặc đổi sang ADMIN | Gọi route, đọc lại tin và thông báo | 403; không khóa máy, không thêm thông báo | Vitest: V2-02; TV7-09-ROLE | Pass |
| **TC-21.2.2-6** | `AC-21.2.2` | Alternative | page/limit âm, rỗng, sai kiểu, thập phân hoặc quá 100 | GET theo ma trận tham số | Mặc định/round xuống/clamp đúng helper; limit=0.5 hiện thành 0, items rỗng | Vitest: TV7-09-PAGE | Pass |
| **TC-21.2.3-4** | `AC-21.2.3` | Exception | page=Infinity, 1000001 hoặc 1e308 | GET danh sách | 400 VALIDATION_ERROR | Vitest: TV7-09-PAGE-ERROR | Pass |
| **TC-21.2.2-7** | `AC-21.2.2` | Alternative | 3 đề nghị có cùng createdAt | GET hai trang liên tiếp, limit=2 | Không mất/trùng ID, sắp xếp phụ id giảm dần; total=3 | Vitest: TV7-09-ORDER | Pass |
| **TC-21.3.5-3** | `AC-21.3.5` | Conflict | 3 đề nghị đủ hạn, một còn hạn và một đã REJECTED | 3 lần đối soát đồng thời từ hai bên | Chỉ 3 dòng CANCELLED, 6 thông báo; không đụng hai dòng còn lại hoặc tạo giao dịch | Vitest: TV7-09-BATCH | Pass |

## 4. `US-21.4` - Chỉnh sửa tiền bù và lời nhắn trước khi đối tác quyết định

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-21.4.1-1** | `AC-21.4.1` | Happy Path | B là proposer, đề nghị hợp lệ; cashTopUp=0 | PATCH, đọc lại DB và thông báo | 200; tiền bù 0, trường khác và createdAt giữ nguyên; một thông báo tới A, no-store | Vitest: TV7-10-CASH với 0 | Pass |
| **TC-21.4.1-2** | `AC-21.4.1` | Happy Path | B là proposer, đề nghị hợp lệ; cashTopUp=1 | PATCH, đọc lại DB và thông báo | 200; tiền bù 1, trường khác và createdAt giữ nguyên; một thông báo tới A, no-store | Vitest: TV7-10-CASH với 1 | Pass |
| **TC-21.4.1-3** | `AC-21.4.1` | Happy Path | B là proposer, đề nghị hợp lệ; cashTopUp=2147483646 | PATCH, đọc lại DB và thông báo | 200; tiền bù 2147483646, trường khác và createdAt giữ nguyên; một thông báo tới A, no-store | Vitest: TV7-10-CASH với 2147483646 | Pass |
| **TC-21.4.1-4** | `AC-21.4.1` | Happy Path | B là proposer, đề nghị hợp lệ; cashTopUp=2147483647 | PATCH, đọc lại DB và thông báo | 200; tiền bù 2147483647, trường khác và createdAt giữ nguyên; một thông báo tới A, no-store | Vitest: TV7-10-CASH với 2147483647 | Pass |
| **TC-21.4.1-5** | `AC-21.4.1` | Happy Path | Tiền bù và lời nhắn cùng thay đổi | PATCH cả hai trường | 200; lưu nội dung đã trim, báo A; không khóa tin, không gia hạn | Vitest: V2-04: sửa tiền bù/lời nhắn | Pass |
| **TC-21.4.2-1** | `AC-21.4.2` | Alternative | Lời nhắn cũ khác rỗng; PATCH message trắng | PATCH rồi đọc DB | message=null; tiền bù không đổi | Vitest: TV7-10-MESSAGE với trắng | Pass |
| **TC-21.4.2-2** | `AC-21.4.2` | Alternative | Lời nhắn cũ khác rỗng; PATCH message=null | PATCH rồi đọc DB | Xóa lời nhắn; tiền bù không đổi | Vitest: TV7-10-MESSAGE với null | Pass |
| **TC-21.4.2-3** | `AC-21.4.2` | Alternative | Lời nhắn mới đúng 500 ký tự, không gửi cashTopUp | PATCH message | 200; lưu đủ 500 ký tự; giữ tiền bù | Vitest: TV7-10-MESSAGE với 500 ký tự | Pass |
| **TC-21.4.2-4** | `AC-21.4.2` | Alternative | Dữ liệu chuẩn hóa giống hiện tại | PATCH lại tiền bù hiện có | 200; không thêm thông báo và không đổi thời hạn | Vitest: V2-04: sửa tiền bù/lời nhắn, nhánh no-op | Pass |
| **TC-21.4.3-1** | `AC-21.4.3` | Exception | cashTopUp=-1 | PATCH đề nghị còn hiệu lực | 400; không đổi nội dung hoặc thông báo | Vitest: V2-04: chỉnh sửa từ chối dữ liệu sai | Pass |
| **TC-21.4.3-2** | `AC-21.4.3` | Exception | cashTopUp=1.5 | PATCH đề nghị còn hiệu lực | 400; không đổi nội dung hoặc thông báo | Vitest: V2-04: chỉnh sửa từ chối dữ liệu sai | Pass |
| **TC-21.4.3-3** | `AC-21.4.3` | Exception | cashTopUp=2147483648 | PATCH đề nghị còn hiệu lực | 400; không đổi nội dung hoặc thông báo | Vitest: V2-04: chỉnh sửa từ chối dữ liệu sai | Pass |
| **TC-21.4.3-4** | `AC-21.4.3` | Exception | cashTopUp là chuỗi hoặc null | PATCH đề nghị còn hiệu lực | 400; không đổi nội dung hoặc thông báo | Vitest: V2-04: chỉnh sửa từ chối dữ liệu sai | Pass |
| **TC-21.4.3-5** | `AC-21.4.3` | Exception | message dài 501 ký tự | PATCH đề nghị còn hiệu lực | 400; không đổi nội dung hoặc thông báo | Vitest: V2-04: chỉnh sửa từ chối dữ liệu sai | Pass |
| **TC-21.4.3-6** | `AC-21.4.3` | Exception | JSON hỏng | PATCH đề nghị còn hiệu lực | 400; không đổi nội dung hoặc thông báo | Vitest: V2-04: JSON hỏng bị từ chối | Pass |
| **TC-21.4.3-7** | `AC-21.4.3` | Exception | Body null, array hoặc giá trị vô hướng | PATCH đề nghị còn hiệu lực | 400; không đổi nội dung hoặc thông báo | Vitest: TV7-10-BODY | Pass |
| **TC-21.4.3-8** | `AC-21.4.3` | Exception | Body chứa trường danh tính/trạng thái hoặc kiểu trường không hợp lệ | PATCH đề nghị còn hiệu lực | 400; không đổi nội dung hoặc thông báo | Vitest: TV7-10-BODY | Pass |
| **TC-21.4.3-9** | `AC-21.4.3` | Exception | Không có phiên đăng nhập | PATCH và đọc lại dữ liệu | 401 UNAUTHENTICATED; không ghi một phần | Vitest: V2-04: chặn sửa sai người | Pass |
| **TC-21.4.3-10** | `AC-21.4.3` | Exception | Cookie không hợp lệ | PATCH và đọc lại dữ liệu | 401 UNAUTHENTICATED; không ghi một phần | Vitest: TV7-10-AUTH với invalid-cookie | Pass |
| **TC-21.4.3-11** | `AC-21.4.3` | Exception | Người nhận A tự sửa đề nghị của B | PATCH và đọc lại dữ liệu | 403 FORBIDDEN; không ghi một phần | Vitest: V2-04: chặn sửa sai người | Pass |
| **TC-21.4.3-12** | `AC-21.4.3` | Exception | Người ngoài có phiên hợp lệ | PATCH và đọc lại dữ liệu | 403 FORBIDDEN; không ghi một phần | Vitest: TV7-10-AUTH với outsider | Pass |
| **TC-21.4.3-13** | `AC-21.4.3` | Exception | ADMIN có phiên hợp lệ | PATCH và đọc lại dữ liệu | 403 FORBIDDEN; không ghi một phần | Vitest: TV7-10-AUTH với admin | Pass |
| **TC-21.4.3-14** | `AC-21.4.3` | Exception | B đang bị khóa | PATCH và đọc lại dữ liệu | 403 FORBIDDEN; không ghi một phần | Vitest: TV7-10-LOCKED với proposer | Pass |
| **TC-21.4.3-15** | `AC-21.4.3` | Exception | A đang bị khóa | PATCH và đọc lại dữ liệu | 403 FORBIDDEN; không ghi một phần | Vitest: TV7-10-LOCKED với receiver | Pass |
| **TC-21.4.3-16** | `AC-21.4.3` | Exception | Origin khác nguồn | PATCH và đọc lại dữ liệu | 403 FORBIDDEN; không ghi một phần | Vitest: V2-04: chặn sửa sai người, nhánh CSRF | Pass |
| **TC-21.4.3-17** | `AC-21.4.3` | Exception | ID đề nghị không tồn tại | PATCH và đọc lại dữ liệu | 404 NOT_FOUND; không ghi một phần | Vitest: TV7-10-404 | Pass |
| **TC-21.4.3-18** | `AC-21.4.3` | Exception | Helper thông báo ném lỗi sau khi cập nhật | PATCH và đọc lại dữ liệu | 500 INTERNAL_ERROR; rollback cả nội dung và thông báo; không ghi một phần | Vitest: V2-04: JSON hỏng bị từ chối và lỗi thông báo hoàn tác | Pass |
| **TC-21.4.4-1** | `AC-21.4.4` | Timeout | Modal chỉnh sửa có dữ liệu; chặn phản hồi PATCH quá 15 giây | Lưu, chờ lỗi và khôi phục mạng; kiểm tra lại danh sách | Lỗi trong modal, giữ dữ liệu, nhả nút; không suy đoán server chưa commit | Chrome/CDP Light + Dark, 21/12/2026; [biên bản và ảnh](evidence/ui-network-20261221/verification.md) | Pass |
| **TC-21.4.5-1** | `AC-21.4.5` | Conflict | Đề nghị đã CANCELLED | PATCH nội dung mới | 409; không hồi sinh đề nghị; tự hủy quá hạn đã đối soát vẫn giữ | Vitest: V2-04: chặn sửa sai người, nhánh kết thúc | Pass |
| **TC-21.4.5-2** | `AC-21.4.5` | Conflict | Đề nghị đã ACCEPTED | PATCH nội dung mới | 409; không hồi sinh đề nghị; tự hủy quá hạn đã đối soát vẫn giữ | Vitest: TV7-10-TERMINAL với accept | Pass |
| **TC-21.4.5-3** | `AC-21.4.5` | Conflict | Đề nghị đã REJECTED | PATCH nội dung mới | 409; không hồi sinh đề nghị; tự hủy quá hạn đã đối soát vẫn giữ | Vitest: TV7-10-TERMINAL với reject | Pass |
| **TC-21.4.5-4** | `AC-21.4.5` | Conflict | Đề nghị đã quá hạn 7 ngày | PATCH nội dung mới | 409; không hồi sinh đề nghị; tự hủy quá hạn đã đối soát vẫn giữ | Vitest: V2-04: chỉnh sửa hết hạn | Pass |
| **TC-21.4.5-5** | `AC-21.4.5` | Conflict | X hoặc Y bị ẩn, X tắt nhận đổi hoặc một máy đổi chủ | PATCH nội dung mới | 409; không hồi sinh đề nghị; tự hủy quá hạn đã đối soát vẫn giữ | Vitest: TV7-10-LISTING | Pass |
| **TC-21.4.5-6** | `AC-21.4.5` | Conflict | PATCH chạy song song với accept | Promise.all hai request | Accept thành công; PATCH chỉ được ghi trước accept hoặc trả 409; đúng một Transaction | Vitest: V2-04: sửa và chấp nhận cùng lúc | Pass |
| **TC-21.4.5-7** | `AC-21.4.5` | Conflict | PATCH chạy song song với cancel hoặc reject | Promise.all hai request | Cuối cùng CANCELLED/REJECTED; PATCH không hồi sinh; số thông báo khớp số thao tác thành công | Vitest: TV7-10-RACE | Pass |
| **TC-21.4.5-8** | `AC-21.4.5` | Conflict | Hai PATCH sửa hai trường khác nhau | Promise.all sửa tiền bù và lời nhắn | Cả hai 200 theo hàng đợi; giữ cả hai thay đổi, hai thông báo tới A | Vitest: TV7-10-PARTIAL | Pass |


---

Truy vết: mọi AC của các User Story trên đều xuất hiện trong cột Mã AC. 409 là kết quả của thao tác ghi không còn thỏa trạng thái. Riêng hai GET đối soát cùng tiến trình phải đều 200; không chấp nhận 409 chỉ vì dòng hết hạn đã được luồng khác chuyển. Trong rollback helper, 500 là kết quả mong đợi của ca kiểm thử lỗi, không phải toàn bộ bộ test thất bại.
