# Test Cases - UC-22: Chấp nhận, từ chối đề nghị trao đổi

- **Nguồn đặc tả:** [UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/dac-ta.md](../../../01-phantich/use-cases/UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/dac-ta.md).
- **Endpoint liên quan:** `GET /api/exchange-offers`, `POST /api/exchange-offers/[id]/accept`, `POST /api/exchange-offers/[id]/reject`.
- **Quy tắc thiết kế kiểm chứng:** Template 9; mỗi dòng là một kịch bản hoặc giá trị biên độc lập, có AC nguồn. BVA tiền bù [0,2147483647], cặp hai chiều, tối đa 5 PENDING trên Y, hạn 7 ngày, quyền actor và transaction nguyên tử.
- **Dữ liệu:** fixture Vitest tạo user/tin riêng có UUID, không dùng hoặc xóa dữ liệu seed. Kiểm thử tay dùng `an@nhom5.vn`, `binh@nhom5.vn`, `mua@nhom5.vn`, `admin@nhom5.vn`, mật khẩu `123456` theo AGENTS; cần tự chuẩn bị X/Y ACTIVE phù hợp, không giả định seed lúc nào cũng có tin ở đúng trạng thái.
- **Bằng chứng:** [tests/exchange.test.ts](../../../../tests/exchange.test.ts). Tên `TC-F07-*` là mã test tự động kế thừa được ánh xạ sang AC-21/22 trong bảng; không phải test mới bị bỏ quên. `Pass` chỉ dành cho phạm vi có assertion tự động hoặc đã kiểm chứng bằng Edge/CDP. Static render không thay thế thao tác UI; ca UI/timeout chỉ ghi Pass sau khi thực sự chạy trên trình duyệt.
- **Trạng thái kiểm chứng:** `npm run check` đạt **427/427** lượt test thuộc **16/16** suite; riêng TV7 **91/91**. `npm run build` thành công; có 2 cảnh báo tracing filesystem trong `src/features/listing/upload.ts` thuộc TV3, không sửa ngoài vùng TV7. Số lượt Vitest khác số dòng TC được ánh xạ ở đây.
- **Kiểm chứng sơ đồ:** **10/10** sơ đồ Mermaid của UC-21/22 đã parse và render bằng Edge, không thẻ HTML trong nhãn, không lỗi chữ tiếng Việt; **25/25 AC** có TC truy vết. Kiểm chứng Edge/CDP trên bản production local gồm Light/Dark, mobile 390px, gửi/hủy/từ chối/chấp nhận, đóng xác nhận, mất mạng và timeout thật 15 giây; fixture riêng đã dọn sau chạy. Cột Chưa chạy (nếu còn) thể hiện thiếu bằng chứng thực thi, không đồng nghĩa tính năng đã hỏng.

---

## 1. `US-22.1` - Chấp nhận đề nghị để giữ chỗ đồng thời hai máy

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-22.1.1-1** | `AC-22.1.1` | Happy Path | Offer PENDING và X/Y ACTIVE | POST accept; kiểm tra tin/offer/Transaction | 200; hai máy IN_TRANSACTION, offer ACCEPTED; đúng buyer B/seller A và nguồn duy nhất | Vitest: TC-F07-02-01-01-1 | Pass |
| **TC-22.1.1-2** | `AC-22.1.1` | Happy Path | Có 4 offer cạnh tranh ở bốn vị trí X/Y, offer không liên quan và terminal | Accept offer chính | Chỉ 4 PENDING cạnh tranh REJECTED; thông báo từng đơn có tên target/offered của nó, không CUID | Vitest: TC-F07-02-01-01-2; TC-F07-04-02-01-1 | Pass |
| **TC-22.1.1-3** | `AC-22.1.1` | Happy Path | PurchaseRequest PENDING trên cả X/Y, một đơn không liên quan và terminal | Accept offer chính | Đơn mua trên X/Y REJECTED và báo đúng buyer bằng tên listing; không tác động đơn khác | Vitest: TC-F07-04-02-02-1 | Pass |
| **TC-22.1.1-4** | `AC-22.1.1` | Happy Path | Offer hợp lệ | Accept rồi đọc notification mới | Đúng một ACCEPTED cho B, link /transactions, isRead=false | Vitest: TC-F07-04-01-02-1 | Pass |
| **TC-22.1.2-1** | `AC-22.1.2` | Alternative | A mở hộp chấp nhận | Đóng hộp và kiểm tra trạng thái DB | Không thay đổi PENDING | Edge/CDP trên production local: mất mạng, timeout 15s hoặc thao tác xác nhận tương ứng | Pass |
| **TC-22.1.2-2** | `AC-22.1.2` | Alternative | A đã chấp nhận thành công | Mở liên kết trên thông báo kết quả | Có liên kết /transactions; buyerId=B, sellerId=A và IN_PROGRESS | Edge/CDP trên production local: mất mạng, timeout 15s hoặc thao tác xác nhận tương ứng | Pass |
| **TC-22.1.3-1** | `AC-22.1.3` | Exception | Thiếu phiên | POST accept | 401 UNAUTHENTICATED | Vitest: TC-F07-02-01-02-2 | Pass |
| **TC-22.1.3-2** | `AC-22.1.3` | Exception | Người gọi không phải receiver | POST accept | 403 FORBIDDEN | Vitest: TC-F07-02-01-02-2 | Pass |
| **TC-22.1.3-3** | `AC-22.1.3` | Exception | ID không tồn tại | POST accept | 404 NOT_FOUND | Vitest: TC-F07-02-01-02-2 | Pass |
| **TC-22.1.3-4** | `AC-22.1.3` | Exception | Origin khác nguồn | POST accept | 403 FORBIDDEN | Vitest: TC-22.1.3-2 | Pass |
| **TC-22.1.3-5** | `AC-22.1.3` | Exception | ADMIN có phiên hợp lệ | POST accept | 403 FORBIDDEN | Vitest: TC-21.1.3-2 | Pass |
| **TC-22.1.3-6** | `AC-22.1.3` | Exception | Có offer và purchase cạnh tranh; mock batch notification lỗi sau thông báo ACCEPTED | Accept; đọc lại toàn bộ dữ liệu | 500, rollback hai tin/offer/đơn cạnh tranh/Transaction và cả thông báo đã ghi trước đó | Vitest: TC-F07-04-02-03-1 với accept | Pass |
| **TC-22.1.4-1** | `AC-22.1.4` | Timeout | Request accept bị treo hoặc mất mạng | Xác nhận và chờ tối đa 15 giây | Nhả nút, giữ xác nhận, nhắc kiểm tra trạng thái; không tự retry | Edge/CDP trên production local: mất mạng, timeout 15s hoặc thao tác xác nhận tương ứng | Pass |
| **TC-22.1.5-1** | `AC-22.1.5` | Conflict | Y đã IN_TRANSACTION trước khi accept | POST accept | 409; X vẫn ACTIVE, offer PENDING, không Transaction/notification | Vitest: TC-F07-02-01-02-1; TC-F07-04-02-03-2 | Pass |
| **TC-22.1.5-2** | `AC-22.1.5` | Conflict | Một offer hợp lệ | Promise.all accept hai lần | 200+409; một Transaction/ACCEPTED notification, hai tin khóa cùng nhau | Vitest: TC-22.1.5-1 | Pass |
| **TC-22.1.5-3** | `AC-22.1.5` | Conflict | Hai offer dùng chung Y nhưng target X/Z khác nhau | Hai receiver accept bằng Promise.all | 200+409; chỉ cặp thắng bị khóa, tin đích thua ACTIVE, offer thua REJECTED | Vitest: TC-22.1.5-2 | Pass |
| **TC-22.1.5-4** | `AC-22.1.5` | Conflict | Offer đủ 7 ngày | POST accept | 409; CANCELLED đã đối soát, không khóa hoặc tạo Transaction | Vitest: TC-22.1.5-3 với accept | Pass |

## 2. `US-22.2` - Từ chối đề nghị còn chờ để kết thúc thương lượng

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TC-22.2.1-1** | `AC-22.2.1` | Happy Path | Receiver A, offer PENDING | POST reject | 200 REJECTED; một thông báo tên X/Y cho B; tin không đổi, không Transaction | Vitest: TC-F07-02-02-01-1; TC-F07-04-01-03-1; TC-21.2.1-2 với reject | Pass |
| **TC-22.2.2-1** | `AC-22.2.2` | Alternative | Hộp từ chối đang mở | Đóng hộp | Không POST, không thay đổi trạng thái | Edge/CDP trên production local: mất mạng, timeout 15s hoặc thao tác xác nhận tương ứng | Pass |
| **TC-22.2.3-1** | `AC-22.2.3` | Exception | Thiếu phiên | POST reject | 401 UNAUTHENTICATED | Vitest: TC-F07-02-02-01-1 | Pass |
| **TC-22.2.3-2** | `AC-22.2.3` | Exception | Người gọi không phải receiver | POST reject | 403 FORBIDDEN | Vitest: TC-F07-02-02-01-1 | Pass |
| **TC-22.2.3-3** | `AC-22.2.3` | Exception | ID không tồn tại | POST reject | 404 NOT_FOUND | Vitest: TC-F07-02-02-01-1 | Pass |
| **TC-22.2.3-4** | `AC-22.2.3` | Exception | ADMIN có phiên hợp lệ | POST reject | 403 FORBIDDEN | Vitest: TC-21.1.3-2 | Pass |
| **TC-22.2.3-5** | `AC-22.2.3` | Exception | Origin khác nguồn | POST reject | 403 FORBIDDEN | Vitest: TC-22.1.3-2 | Pass |
| **TC-22.2.3-6** | `AC-22.2.3` | Exception | Mock createNotification lỗi | POST reject | 500; offer PENDING, tin giữ nguyên, không thêm thông báo | Vitest: TC-F07-04-02-03-1 với reject | Pass |
| **TC-22.2.4-1** | `AC-22.2.4` | Timeout | Mạng lỗi hoặc request reject >15 giây | Xác nhận từ chối | Nút nhả, giữ xác nhận, nhắc kiểm tra trạng thái | Edge/CDP trên production local: mất mạng, timeout 15s hoặc thao tác xác nhận tương ứng | Pass |
| **TC-22.2.5-1** | `AC-22.2.5` | Conflict | Offer đã REJECTED | Reject lại | 409, không thông báo lặp, không mở khóa tin | Vitest: TC-F07-04-02-05-1 với reject | Pass |
| **TC-22.2.5-2** | `AC-22.2.5` | Conflict | Offer quá 7 ngày | POST reject | 409; CANCELLED đã đối soát, không có Transaction | Vitest: TC-22.1.5-3 với reject | Pass |
| **TC-22.2.5-3** | `AC-22.2.5` | Conflict | Receiver đồng thời accept/reject một offer | Promise.all hai thao tác | 200+409; trạng thái, khóa tin, số Transaction và thông báo đúng kết quả thắng | Vitest: TC-22.2.5-2 | Pass |

---

Truy vết: mọi AC của các User Story trên đều xuất hiện trong cột Mã AC. Trong thử nghiệm concurrency SQLite, 409 có thể đến từ kiểm tra trạng thái/count hoặc lỗi tranh chấp Prisma được ánh xạ; không yêu cầu chính xác một thông điệp lỗi duy nhất. Trong rollback helper, 500 là kết quả mong đợi của ca kiểm thử lỗi, không phải toàn bộ bộ test thất bại.
