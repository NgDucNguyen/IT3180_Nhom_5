# Test Cases - UC-22: Chấp nhận, từ chối đề nghị trao đổi

- **Nguồn đặc tả:** [UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/dac-ta.md](../../../01-phantich/use-cases/UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/dac-ta.md).
- **Endpoint liên quan:** `GET /api/exchange-offers`, `POST /api/exchange-offers/[id]/accept`, `POST /api/exchange-offers/[id]/reject`.
- **Quy tắc thiết kế kiểm chứng:** Template 9; kiểm tra quyền receiver, offer PENDING chưa hết hạn, điều kiện X/Y riêng khi chấp nhận, giữ chỗ nguyên tử hai máy, từ chối chéo và rollback thông báo. Reject không yêu cầu tin ACTIVE; kiểm tra cặp trùng/hạn mức khi tạo thuộc UC-21.
- **Dữ liệu:** fixture Vitest tạo user/tin riêng có UUID, không dùng hoặc xóa dữ liệu seed. Kiểm thử tay dùng `an@nhom5.vn`, `binh@nhom5.vn`, `mua@nhom5.vn`, `admin@nhom5.vn`, mật khẩu `123456` theo AGENTS; cần tự chuẩn bị X/Y ACTIVE phù hợp, không giả định seed lúc nào cũng có tin ở đúng trạng thái.
- **Bằng chứng:** [tests/exchange.test.ts](../../../../tests/exchange.test.ts) và [biên bản V1 lưu trữ](../../../_archive-sprint3/specs/007-exchange/verification.md). Mã TC-F07-* là định danh test kế thừa; các ca bổ sung dùng TC-21/TC-22. Mỗi mã ở cột Cách test được đối chiếu với mã nguồn test; một test tham số hóa có thể chứng minh nhiều dòng TC tài liệu.
- **Kiểm chứng V2 ngày 19/12/2026:** code TV7-01..08 tại `c2fa355`, nền `v2` tại `571f3d3`, bổ sung bộ test TV7-09..10 trên nhánh `feat/tv7-v2-exchange-tests-docs`. `npm run check` đạt TypeScript, **16/16 tệp**, **621/621 test**; riêng `tests/exchange.test.ts` **161/161**. Chạy trực tiếp trên repo chính với `prisma/test.db` cô lập, không ghi CSDL demo. Build của code nghiệp vụ tại `c2fa355` đã đạt; đợt này chỉ đổi test và tài liệu, không thay mã chạy.
- **Kiểm chứng tài liệu:** **35/35 AC** có TC truy vết; **147 dòng TC** (UC-21: 109, UC-22: 38); **12 sơ đồ Mermaid** trong hai đặc tả; đối chiếu mã AC/TC và tên test, kiểm tra liên kết, UTF-8 và cú pháp Mermaid. Kiểm tra cú pháp không thay thế nghiệm thu bố cục hình.
- **Phạm vi kết quả:** Test tự động gọi route thật với SQLite thật, không mock Prisma hoặc Auth. Mock helper thông báo chỉ dùng để kiểm tra rollback. Ca UI/timeout bổ sung V2 của TV7 đã được chạy ngày 21/12/2026 ở Light/Dark và đạt; xem biên bản bên dưới. Kết quả UI V1 tại `d1722d4` vẫn là mốc lịch sử riêng; không dùng test render tĩnh để thay cho tương tác trình duyệt.
- **Bổ sung kiểm chứng UI 21/12/2026:** `TC-22.3.4-1` đạt Light/Dark, code nghiệp vụ `da37199`; [kết quả, phương pháp và ảnh minh chứng](../UC-21-gui-va-huy-de-nghi-trao-doi/evidence/ui-network-20261221/verification.md). Hai ca của TV7 đạt tổng cộng 4/4 lượt theo chế độ; dữ liệu demo giữ nguyên.

---

## 1. `US-22.1` - Chấp nhận đề nghị để giữ chỗ đồng thời hai máy

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-22.1.1-1** | `AC-22.1.1` | Happy Path | Offer PENDING và X/Y ACTIVE | POST accept; kiểm tra tin/offer/Transaction | 200; hai máy IN_TRANSACTION, offer ACCEPTED; đúng buyer B/seller A và nguồn duy nhất | Vitest: TC-F07-02-01-01-1 | Pass |
| **TC-22.1.1-2** | `AC-22.1.1` | Happy Path | Có 4 offer cạnh tranh ở bốn vị trí X/Y, offer không liên quan và terminal | Accept offer chính | Chỉ 4 PENDING cạnh tranh REJECTED; thông báo từng đơn có tên target/offered của nó, không CUID | Vitest: TC-F07-02-01-01-2; TC-F07-04-02-01-1 | Pass |
| **TC-22.1.1-3** | `AC-22.1.1` | Happy Path | PurchaseRequest PENDING trên cả X/Y, một đơn không liên quan và terminal | Accept offer chính | Đơn mua trên X/Y REJECTED và báo đúng buyer bằng tên listing; không tác động đơn khác | Vitest: TC-F07-04-02-02-1 | Pass |
| **TC-22.1.1-4** | `AC-22.1.1` | Happy Path | Offer hợp lệ | Accept rồi đọc notification mới | Đúng một ACCEPTED cho B, link /transactions, isRead=false | Vitest: TC-F07-04-01-02-1 | Pass |
| **TC-22.1.2-1** | `AC-22.1.2` | Alternative | A mở hộp chấp nhận | Đóng hộp và kiểm tra trạng thái DB | Không thay đổi PENDING | Edge/CDP: đóng xác nhận chấp nhận; bằng chứng nghiệm thu trước đợt chỉnh docs | Pass |
| **TC-22.1.2-2** | `AC-22.1.2` | Alternative | A đã chấp nhận thành công | Mở liên kết trên thông báo kết quả | Có liên kết /transactions; buyerId=B, sellerId=A và IN_PROGRESS | Edge/CDP: mở liên kết giao dịch sau chấp nhận; bằng chứng nghiệm thu trước đợt chỉnh docs | Pass |
| **TC-22.1.3-1** | `AC-22.1.3` | Exception | Thiếu phiên | POST accept | 401 UNAUTHENTICATED | Vitest: TC-F07-02-01-02-2 | Pass |
| **TC-22.1.3-2** | `AC-22.1.3` | Exception | Người gọi không phải receiver | POST accept | 403 FORBIDDEN | Vitest: TC-F07-02-01-02-2 | Pass |
| **TC-22.1.3-3** | `AC-22.1.3` | Exception | ID không tồn tại | POST accept | 404 NOT_FOUND | Vitest: TC-F07-02-01-02-2 | Pass |
| **TC-22.1.3-4** | `AC-22.1.3` | Exception | Origin khác nguồn | POST accept | 403 FORBIDDEN | Vitest: TC-22.1.3-2 | Pass |
| **TC-22.1.3-5** | `AC-22.1.3` | Exception | ADMIN có phiên hợp lệ | POST accept | 403 FORBIDDEN | Vitest: TC-21.1.3-2 | Pass |
| **TC-22.1.3-6** | `AC-22.1.3` | Exception | Có offer và purchase cạnh tranh; mock batch notification lỗi sau thông báo ACCEPTED | Accept; đọc lại toàn bộ dữ liệu | 500, rollback hai tin/offer/đơn cạnh tranh/Transaction và cả thông báo đã ghi trước đó | Vitest: TC-F07-04-02-03-1 với accept | Pass |
| **TC-22.1.4-1** | `AC-22.1.4` | Timeout | Request accept bị treo hoặc mất mạng | Xác nhận và chờ tối đa 15 giây | Nhả nút, giữ xác nhận, nhắc kiểm tra trạng thái; không tự retry | Edge/CDP: lỗi mạng/timeout khi chấp nhận; bằng chứng nghiệm thu trước đợt chỉnh docs | Pass |
| **TC-22.1.5-1** | `AC-22.1.5` | Conflict | Y đã IN_TRANSACTION trước khi accept | POST accept | 409; X vẫn ACTIVE, offer PENDING, không Transaction/notification | Vitest: TC-F07-02-01-02-1; TC-F07-04-02-03-2 | Pass |
| **TC-22.1.5-2** | `AC-22.1.5` | Conflict | Một offer hợp lệ | Promise.all accept hai lần | 200+409; một Transaction/ACCEPTED notification, hai tin khóa cùng nhau | Vitest: TC-22.1.5-1 | Pass |
| **TC-22.1.5-3** | `AC-22.1.5` | Conflict | Hai offer dùng chung Y nhưng target X/Z khác nhau | Hai receiver accept bằng Promise.all | 200+409; chỉ cặp thắng bị khóa, tin đích thua ACTIVE, offer thua REJECTED | Vitest: TC-22.1.5-2 | Pass |
| **TC-22.1.5-4** | `AC-22.1.5` | Conflict | Offer đủ 7 ngày | POST accept | 409; CANCELLED đã đối soát, không khóa hoặc tạo Transaction | Vitest: TC-22.1.5-3 với accept | Pass |

## 2. `US-22.2` - Từ chối đề nghị còn chờ để kết thúc thương lượng

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-22.2.1-1** | `AC-22.2.1` | Happy Path | Receiver A, offer PENDING | POST reject | 200 REJECTED; một thông báo tên X/Y cho B; tin không đổi, không Transaction | Vitest: TC-F07-02-02-01-1; TC-F07-04-01-03-1; TC-21.2.1-2 với reject | Pass |
| **TC-22.2.2-1** | `AC-22.2.2` | Alternative | Hộp từ chối đang mở | Đóng hộp | Không POST, không thay đổi trạng thái | Edge/CDP: đóng xác nhận từ chối; bằng chứng nghiệm thu trước đợt chỉnh docs | Pass |
| **TC-22.2.3-1** | `AC-22.2.3` | Exception | Thiếu phiên | POST reject | 401 UNAUTHENTICATED | Vitest: TC-F07-02-02-01-1 | Pass |
| **TC-22.2.3-2** | `AC-22.2.3` | Exception | Người gọi không phải receiver | POST reject | 403 FORBIDDEN | Vitest: TC-F07-02-02-01-1 | Pass |
| **TC-22.2.3-3** | `AC-22.2.3` | Exception | ID không tồn tại | POST reject | 404 NOT_FOUND | Vitest: TC-F07-02-02-01-1 | Pass |
| **TC-22.2.3-4** | `AC-22.2.3` | Exception | ADMIN có phiên hợp lệ | POST reject | 403 FORBIDDEN | Vitest: TC-21.1.3-2 | Pass |
| **TC-22.2.3-5** | `AC-22.2.3` | Exception | Origin khác nguồn | POST reject | 403 FORBIDDEN | Vitest: TC-22.1.3-2 | Pass |
| **TC-22.2.3-6** | `AC-22.2.3` | Exception | Mock createNotification lỗi | POST reject | 500; offer PENDING, tin giữ nguyên, không thêm thông báo | Vitest: TC-F07-04-02-03-1 với reject | Pass |
| **TC-22.2.4-1** | `AC-22.2.4` | Timeout | Mạng lỗi hoặc request reject >15 giây | Xác nhận từ chối | Nút nhả, giữ xác nhận, nhắc kiểm tra trạng thái | Edge/CDP: lỗi mạng/timeout khi từ chối; bằng chứng nghiệm thu trước đợt chỉnh docs | Pass |
| **TC-22.2.5-1** | `AC-22.2.5` | Conflict | Offer đã REJECTED | Reject lại | 409, không thông báo lặp, không mở khóa tin | Vitest: TC-F07-04-02-05-1 với reject | Pass |
| **TC-22.2.5-2** | `AC-22.2.5` | Conflict | Offer quá 7 ngày | POST reject | 409; CANCELLED đã đối soát, không có Transaction | Vitest: TC-22.1.5-3 với reject | Pass |
| **TC-22.2.5-3** | `AC-22.2.5` | Conflict | Receiver đồng thời accept/reject một offer | Promise.all hai thao tác | 200+409; trạng thái, khóa tin, số Transaction và thông báo đúng kết quả thắng | Vitest: TC-22.2.5-2 | Pass |

## 3. `US-22.3` - So sánh hai thiết bị trước khi quyết định

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-22.3.1-1** | `AC-22.3.1` | Happy Path | DTO của đề nghị hợp lệ | GET/PATCH rồi render thẻ bằng DTO trả về | Có hai máy, giá, tình trạng, tiền bù và bảng so sánh | Vitest: V2-04: sửa tiền bù/lời nhắn; TV7-10-COMPARE | Pass |
| **TC-22.3.2-1** | `AC-22.3.2` | Alternative | Y=1 triệu, X=2 triệu, bù 250 nghìn | PATCH rồi render so sánh | X cao hơn 1 triệu; Y cộng bù thấp hơn X 750 nghìn | Vitest: TV7-10-COMPARE với 1000000/2000000/250000 | Pass |
| **TC-22.3.2-2** | `AC-22.3.2` | Alternative | Y=2 triệu, X=1 triệu, bù 0 | PATCH rồi render so sánh | X thấp hơn 1 triệu; Y cộng bù cao hơn X 1 triệu | Vitest: TV7-10-COMPARE với 2000000/1000000/0 | Pass |
| **TC-22.3.2-3** | `AC-22.3.2` | Alternative | X/Y cùng 1 triệu, bù 0 | PATCH rồi render so sánh | Hai giá bằng nhau; giá Y cộng tiền bù bằng giá X | Vitest: TV7-10-COMPARE với 1000000/1000000/0 | Pass |
| **TC-22.3.2-4** | `AC-22.3.2` | Alternative | Một máy JSON hỏng, máy kia có RAM | Đọc DTO và render thẻ | Vẫn có giá/tình trạng; bên thiếu RAM ghi Chưa cung cấp | Vitest: TV7-10-COMPARE-FALLBACK | Pass |
| **TC-22.3.3-1** | `AC-22.3.3` | Exception | JSON chứa __proto__/constructor và giá trị phức tạp | Parse cấu hình và render | Không hiện khóa hoặc giá trị nguy hiểm; RAM hợp lệ vẫn có | Vitest: chỉ đọc thông số riêng; TV7-10-COMPARE-FALLBACK | Pass |
| **TC-22.3.4-1** | `AC-22.3.4` | Timeout | Tải danh sách chậm; lỗi truy vấn trong DB kiểm thử riêng | Giữ luồng HTML để quan sát loading; gây lỗi tải, khôi phục DB và bấm Thử tải lại | Có trạng thái tải/lỗi; không suy ra đã accept hoặc tự gửi thao tác ghi | Chrome/CDP Light + Dark, 21/12/2026; [biên bản và ảnh](../UC-21-gui-va-huy-de-nghi-trao-doi/evidence/ui-network-20261221/verification.md) | Pass |
| **TC-22.3.5-1** | `AC-22.3.5` | Conflict | PATCH thay đổi tiền bù | Render lại bằng DTO mới | Chênh lệch dùng mức bù mới; giá chỉ tham khảo | Vitest: TV7-10-COMPARE; chỉ chứng minh render tĩnh từ DTO | Pass |
| **TC-22.3.5-2** | `AC-22.3.5` | Conflict | Y không còn ACTIVE trước khi accept | POST accept dù người dùng đã xem đề nghị trước đó | 409; không tạo Transaction hoặc khóa lẻ X | Vitest: TC-F07-02-01-02-1; TC-F07-04-02-03-2 | Pass |


---

Truy vết: mọi AC của các User Story trên đều xuất hiện trong cột Mã AC. 409 là kết quả của thao tác ghi không còn thỏa trạng thái. Riêng hai GET đối soát cùng tiến trình phải đều 200; không chấp nhận 409 chỉ vì dòng hết hạn đã được luồng khác chuyển. Trong rollback helper, 500 là kết quả mong đợi của ca kiểm thử lỗi, không phải toàn bộ bộ test thất bại.
