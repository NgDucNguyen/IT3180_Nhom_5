# Use Case: Chấp nhận, từ chối đề nghị trao đổi

> Chủ sở hữu: **TV7**. Bám Template 2 của bộ khuôn mẫu tài liệu nhóm và quy chuẩn biểu đồ đính kèm. Các lớp biên/điều khiển trong mô hình là tên logic của component, Route Handler và mô-đun hàm thực tế, không khẳng định mã nguồn cài đặt bằng OOP.

Quy ước: **B** là thành viên gửi đề nghị, sở hữu máy **Y**; **A** là thành viên nhận đề nghị, sở hữu máy mục tiêu **X**. Hai vai trò này đều là `USER` hoặc `SELLER` tương thích ngược, không phải hai loại tài khoản độc lập. `ADMIN` không tham gia trao đổi.

## 1. Thông tin chung

- **Mã Use Case:** UC-22.
- **Mức quan trọng:** Cao.
- **Tác nhân:** Chính A (người nhận); tác nhân phụ B và những thành viên có đơn cạnh tranh nhận thông báo. SQLite, Prisma, hàng đợi ghi và hệ thống Elade là thành phần nội bộ, không phải actor.
- **Sự kiện kích hoạt:** Thành viên mở hộp đề nghị hoặc xác nhận thao tác trên đề nghị.
- **Liên quan:** [UC-21-gui-va-huy-de-nghi-trao-doi/dac-ta.md](../UC-21-gui-va-huy-de-nghi-trao-doi/dac-ta.md); [Hợp đồng API chung](../../../02-thietke/04-hop-dong-api.md); [Test Cases](../../../03-kiemthu/use-cases/UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/test-cases.md).

## 2. Mô tả ngắn gọn

A xem so sánh hai máy, tiền bù và lời nhắn hiện tại rồi quyết định chấp nhận hoặc từ chối đề nghị của B. Chấp nhận phải giữ chỗ cả hai máy, loại bỏ cả đơn mua và đề nghị trao đổi cạnh tranh, tạo đúng một giao dịch và thông báo nguyên tử; từ chối chỉ kết thúc đề nghị, không khóa hay mở khóa tin.

## 3. Tiền điều kiện

- Có phiên JWT hợp lệ trong cookie httpOnly, tài khoản ACTIVE và vai trò USER/SELLER. Thiếu phiên 401; ADMIN hoặc tài khoản khóa 403. Endpoint ghi kiểm tra Same-Origin.
- Có tin hoặc đề nghị cần thao tác; dữ liệu, quyền và trạng thái phải được kiểm tra lại ở backend, không tin ID hoặc danh tính do client tự gửi.

- **Điều kiện chung:** A là receiver; đề nghị tồn tại, còn `PENDING` và chưa hết hạn. Quyền được xác định từ phiên và dữ liệu trên server.
- **Khi chấp nhận:** A vẫn là chủ X; B vẫn sở hữu Y; X/Y và A/B khác nhau, cả hai tin `ACTIVE`, X bật `allowExchange=true`. Y không bắt buộc bật `allowExchange`. Đề nghị chưa có Transaction nguồn.
- **Khi từ chối:** Chỉ kiểm tra receiver, thời hạn và trạng thái đề nghị. Không yêu cầu X/Y còn `ACTIVE`, không kiểm tra lại chủ X/Y hoặc cờ nhận trao đổi; không khóa hay mở khóa tin.
- `cashTopUp` là số nguyên VND từ `0` đến `2.147.483.647`, luôn do **B trả A**. Không cho nhập số âm để đảo chiều. Nếu B muốn nhận tiền bù: hủy đề nghị cũ nếu còn `PENDING`, bật Nhận trao đổi cho Y, nhờ A gửi đề nghị ngược lại và nhập khoản A bù. Giá niêm yết không tự quyết định tiền bù; ứng dụng không thu hoặc thanh toán tiền.
- Kiểm tra cặp trùng hai chiều và giới hạn 5 đề nghị trên mỗi `offeredListingId` được thực hiện khi **tạo đề nghị ở UC-21**; accept/reject không đếm lại hạn mức và không tạo đề nghị mới.
- Đề nghị có thời hạn **7 × 24 giờ từ `createdAt`**. Đủ hạn (`now >= createdAt + 7 ngày`) chuyển `PENDING -> CANCELLED`, thông báo hai bên. Chỉ đối soát đề nghị có người truy cập là proposer hoặc receiver, trước đọc danh sách/tạo/chỉnh sửa/chấp nhận/từ chối/hủy. Đây là **đối soát khi truy cập**, không phải cron hay timer nền; khi không có truy cập, DB có thể tạm còn `PENDING` quá hạn nhưng không được chấp nhận thành giao dịch.
- Không thêm `EXPIRED`, không sửa Prisma schema hay helper chung của TV2. Thông báo hết hạn dùng `EXCHANGE_OFFER_CANCELLED`, phân biệt bằng tiêu đề/nội dung. Hai lần đọc lại không phát thông báo lặp.
- Mỗi thao tác ghi nghiệp vụ và thông báo của thao tác đó cùng transaction. Riêng đối soát hết hạn có transaction độc lập chạy trước: kết quả tự hủy đã commit vẫn giữ nếu thao tác tiếp theo trả `409`. Lỗi helper thông báo trong transaction nào rollback transaction đó.
- UI giới hạn chờ request ghi 15 giây, giữ form/đề nghị đang xác nhận và nhả nút khi request lỗi. Timeout ở client không chứng minh server chưa commit; phải kiểm tra danh sách trước khi gửi lại.

- **Phạm vi V2:** `runExchangeWrite` tuần tự hóa các thao tác ghi trao đổi trong **một tiến trình Node.js**, không phải khóa phân tán giữa nhiều server. Điều kiện `updateMany`, transaction và ràng buộc duy nhất tiếp tục bảo vệ trạng thái; test đồng thời trong tài liệu chạy trên một tiến trình với SQLite riêng.
- **Bảo vệ đối tác:** Tạo, chỉnh sửa và chấp nhận phải kiểm tra lại cả A/B là tài khoản ACTIVE, không phải ADMIN. Hủy hoặc từ chối không yêu cầu đối tác còn ACTIVE để người đang hoạt động vẫn có thể kết thúc đề nghị.

## 4. Luồng sự kiện cơ sở (Chấp nhận hoặc từ chối đề nghị)

| STT | Thực hiện bởi | Hành động |
| --- | --- | --- |
| 1 | Thành viên A | Mở hộp đề nghị đã nhận. |
| 2 | Hệ thống | Kiểm tra phiên/role, đối soát quá hạn của A và tải danh sách cùng bảng so sánh; không trả dữ liệu của người ngoài. |
| 3 | Thành viên A | Chọn chấp nhận hoặc từ chối và đồng ý trong hộp xác nhận. |
| 4 | Hệ thống | Thực hiện S-1: kiểm tra receiver, PENDING và thời hạn; riêng khi chấp nhận kiểm tra thêm chủ X/Y, cả A/B còn hoạt động, trạng thái tin và cờ nhận trao đổi. |
| 5 | Hệ thống | Thực hiện S-2: chấp nhận khóa X/Y, từ chối cả hai loại đơn cạnh tranh, tạo Transaction và thông báo; hoặc từ chối offer và báo B. Mỗi thao tác là một transaction nguyên tử. |
| 6 | Hệ thống / Thành viên A | Trả 200 và cập nhật danh sách; A mở /transactions nếu chấp nhận, hoặc kiểm tra lại trạng thái khi có lỗi. |

## 5. Các luồng con

- **S-1: Kiểm tra:** Đối soát hạn của A trước, sau đó tải đề nghị và kiểm tra receiver, `PENDING`, thời hạn. Khi **chấp nhận**, đọc thêm X/Y và Transaction nguồn: A phải còn là chủ X, B còn sở hữu Y, hai tin/hai actor khác nhau, cả hai tài khoản ACTIVE và không phải ADMIN, X nhận đổi và X/Y `ACTIVE`; chưa có Transaction và các chuyển trạng thái phải hợp lệ. Khi **từ chối**, chỉ cần A là receiver của đề nghị `PENDING` chưa hết hạn; không áp dụng các điều kiện của thao tác chấp nhận lên X/Y.
- **S-2a: Chấp nhận nguyên tử:** Trong `prisma.$transaction`, lần lượt `listing.updateMany` cho X/Y với điều kiện ACTIVE; yêu cầu mỗi count=1. Chuyển offer chính PENDING sang ACCEPTED bằng updateMany, count=1. Tìm PENDING cạnh tranh ở cả bốn vị trí `target=X`, `offered=X`, `target=Y`, `offered=Y`, loại offer chính. Tìm PurchaseRequest PENDING có listingId trong [X,Y]. Đổi các ID đọc được sang REJECTED và kiểm tra số dòng. Tạo Transaction EXCHANGE IN_PROGRESS, gắn exchangeOfferId duy nhất; ghi một thông báo ACCEPTED cho B và một thông báo cho mỗi đơn thực sự bị auto-reject. Commit tất cả hoặc rollback tất cả.
- **S-2b: Từ chối nguyên tử:** `updateExchangeOfferStatus(A,id,"reject")` dùng updateMany id+PENDING, count=1, chuyển REJECTED và ghi một thông báo cho B trong cùng tx. Không thay đổi trạng thái X/Y, kể cả tin vừa HIDDEN do luồng khác.
- **S-3: Ánh xạ cho TV6/TV4:** `buyerId=proposerId=B`, `sellerId=receiverId=A`, `listingId=X`, `secondaryListingId=Y`. Đây là vai trò kỹ thuật cho hai cờ xác nhận/review, không phải thay đổi chủ sở hữu. Việc xác nhận, hoàn tất hoặc hủy Transaction thuộc TV6; không dùng cancel đề nghị sau ACCEPTED để mở khóa máy. Đề nghị ACCEPTED vẫn là trạng thái cuối dù Transaction sau đó CANCELLED/COMPLETED.

- **S-4: Người nhận thông báo cạnh tranh:** Với ExchangeOffer bị từ chối tự động, nếu proposer của offer cạnh tranh thuộc cặp A/B và receiver nằm ngoài cặp này thì báo receiver; các trường hợp khác báo proposer. PurchaseRequest báo buyer. Không mặc định mọi thông báo cạnh tranh gửi proposer hoặc báo lại người đang tham gia giao dịch chính.
- **S-5: So sánh nhanh:** `ExchangeCompareSnippet` đọc DTO, tính `giá X - giá Y` và `giá Y + tiền bù - giá X`, diễn đạt cao/thấp/bằng, hiển thị tình trạng bằng StatusBadge. `parseExchangeSpecs` chỉ nhận JSON object, đọc tối đa 25 khóa đầu và chỉ lấy chuỗi/số hữu hạn/boolean, loại khóa nguy hiểm; bảng hiển thị tối đa 6 khóa. JSON dài hơn 16.384 ký tự, null, array hoặc JSON hỏng được coi là không có cấu hình. Giá là tham khảo, không tự tạo hoặc thu tiền bù.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
| --- | --- | --- | --- | --- |
| 3a | Bước 3 | Đóng form hoặc hộp xác nhận | Không gửi request ghi | Kết thúc UC |
| 4a | Bước 4 / S-1, khi chấp nhận | Offer PENDING nhưng X/Y không ACTIVE, Y đổi chủ hoặc X không còn nhận trao đổi | 409 CONFLICT, không khóa lẻ thiết bị; nếu A không còn là chủ X thì 403 FORBIDDEN | Bước 2 |
| 4b | Bước 2 hoặc 4 | Thiếu phiên, ADMIN/khóa, sai nguồn hoặc sai chủ | 401 UNAUTHENTICATED hoặc 403 FORBIDDEN; không chạy nghiệp vụ | Kết thúc UC |
| 4c | Bước 4 | ID đề nghị không tồn tại | 404 NOT_FOUND | Kết thúc UC |
| 5a | Bước 5 / S-2 | Offer đã xử lý/hết hạn, cập nhật có điều kiện không đủ số dòng hoặc tranh chấp; riêng accept có thể gặp tài khoản đối tác bị khóa (403) hoặc tin không còn hoạt động hay Transaction nguồn đã tồn tại | Rollback transaction nghiệp vụ, 409 CONFLICT; tự hủy quá hạn đã commit riêng vẫn giữ | Bước 2 để tải lại |
| 5b | Bước 5 | Helper thông báo lỗi | Rollback transaction chứa helper; 500 INTERNAL_ERROR, không cập nhật một phần | Bước 2 để kiểm tra |
| 5c | Bước 3-6 | Mạng lỗi hoặc request ghi quá 15 giây | UI nhả nút, giữ nội dung khi hộp còn mở, báo kiểm tra danh sách; kết quả server có thể chưa rõ | Bước 2 trước khi thử lại |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| 1 | `id` path | Đề nghị cần chấp nhận hoặc từ chối | Có | Đề nghị tồn tại; người gọi là receiver, còn PENDING và chưa hết hạn | ID từ DTO |
| 2 | Cookie JWT / Origin | Danh tính và nguồn request | Có phiên; kiểm tra Origin khi có | ACTIVE, USER/SELLER; same-origin theo helper chung | Cookie do đăng nhập cấp |

**Dữ liệu đọc để so sánh:** `GET /api/exchange-offers?box=received&page=1&limit=20` trả giá, condition, specsJson của cả hai Listing và cashTopUp. Không có endpoint định giá riêng; bảng không gọi ghi DB khi chỉ xem. A không được PATCH đề nghị của B; xem [UC-21](../UC-21-gui-va-huy-de-nghi-trao-doi/dac-ta.md) nếu muốn gửi chiều ngược.

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
| --- | --- | --- | --- | --- |
| 1 | data ExchangeOfferDTO | Từ chối thành công | JSON có X/Y, hai bên, cashTopUp, status, thời gian; transaction=null, tin giữ nguyên | `status: REJECTED` |
| 2 | data Transaction DTO | Chấp nhận thành công | JSON có id,status,type,listingId,secondaryListingId,exchangeOfferId,buyerId,sellerId | `type: EXCHANGE, status: IN_PROGRESS` |
| 3 | error.code / error.message | Lỗi chuẩn | Thông điệp tiếng Việt trên UI; không lộ passwordHash | `409 CONFLICT` |
| 4 | Notification | Gửi đúng người và liên kết | Nội dung tên thiết bị, isRead=false; /exchanges hoặc /transactions hoặc /buyer/requests | `Đề nghị đổi Laptop lấy Điện thoại...` |

## 9. Hậu điều kiện

- Thành công chấp nhận: offer ACCEPTED, X/Y IN_TRANSACTION, một Transaction EXCHANGE IN_PROGRESS; các ExchangeOffer/PurchaseRequest cạnh tranh PENDING trên cả hai máy REJECTED và thông báo đúng người. Thành công từ chối: chỉ offer REJECTED cùng thông báo tới B, tin không đổi.
- Thất bại nghiệp vụ: transaction của thao tác rollback toàn bộ, không có ghi một phần hoặc thông báo lặp. Đối soát quá hạn là transaction trước đó, có thể đã commit CANCELLED dù thao tác chính trả 409.
- Không ghi AdminAuditLog cho trao đổi thành viên. Không tự giao nhận, thanh toán hay xác nhận hoàn tất thay phân hệ TV6.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
| --- | --- | --- | --- | --- |
| **US-22.1** | Thành viên nhận đề nghị | Là thành viên nhận đề nghị, tôi muốn chấp nhận đề nghị để giữ chỗ đồng thời hai máy. | Cao - không tạo giao dịch kép hoặc khóa lẻ | Transaction buyerId=B, sellerId=A là ánh xạ kỹ thuật. |
| **US-22.2** | Thành viên nhận đề nghị | Là thành viên nhận đề nghị, tôi muốn từ chối đề nghị còn chờ để kết thúc thương lượng. | Cao - phản hồi rõ và giữ tin đăng nguyên trạng | Chỉ receiver được từ chối; proposer dùng UC-21 để hủy. |
| **US-22.3** | Thành viên tham gia trao đổi | Là người tham gia, tôi muốn đối chiếu giá, tình trạng và cấu hình hai máy trước khi quyết định. | Trung bình - hỗ trợ cân nhắc thỏa thuận | Giá niêm yết chỉ tham khảo; bảng không tự định giá hoặc quyết định tiền bù. |

### 10.2. Acceptance Criteria

#### User Story ID: `US-22.1`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-22.1.1** | Happy Path | A là receiver và chủ X, offer còn PENDING chưa hết hạn; X/Y hợp lệ | A xác nhận chấp nhận | 200, khóa X/Y IN_TRANSACTION, offer ACCEPTED, từ chối chéo cả ExchangeOffer và PurchaseRequest PENDING trên X/Y, tạo một Transaction EXCHANGE IN_PROGRESS và thông báo cùng tx. |
| **AC-22.1.2** | Alternative | A mở xác nhận nhưng chưa đồng ý, hoặc đã nhận thành công | Đóng xác nhận hoặc mở /transactions | Đóng không ghi DB; sau thành công UI có liên kết giao dịch, B là buyer/A là seller kỹ thuật, hai bên xác nhận qua phân hệ TV6. |
| **AC-22.1.3** | Exception | Thiếu phiên/sai quyền/ADMIN/CSRF/ID không tồn tại hoặc helper thông báo lỗi | Gọi accept | 401/403/404 theo lỗi; helper lỗi trả 500 và rollback cả khóa tin, offer, đơn cạnh tranh, Transaction và thông báo. |
| **AC-22.1.4** | Timeout | A đang chấp nhận | Mạng lỗi hoặc quá 15 giây | Nhả nút, giữ hộp xác nhận và báo kiểm tra danh sách; không tự gửi lại hoặc suy đoán server chưa commit. |
| **AC-22.1.5** | Conflict | Một tin vừa bị khóa, offer đã xử lý/hết hạn hoặc hai lần accept đồng thời | Gọi accept | 409 cho luồng thua, không khóa lẻ hoặc tạo giao dịch kép; đề nghị hết hạn giữ kết quả CANCELLED của lần đối soát trước. |

#### User Story ID: `US-22.2`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-22.2.1** | Happy Path | A là receiver của offer PENDING chưa hết hạn | Xác nhận từ chối | 200, REJECTED, báo B bằng tên X/Y; không đổi tin và không tạo Transaction. |
| **AC-22.2.2** | Alternative | A mở hộp từ chối | Đóng hộp xác nhận | Không gọi API, đề nghị và tin giữ nguyên. |
| **AC-22.2.3** | Exception | Thiếu phiên/sai receiver/ADMIN/CSRF/ID không tồn tại hoặc thông báo lỗi | Gọi reject | 401/403/404 theo lỗi; helper lỗi trả 500 và rollback REJECTED cùng thông báo. |
| **AC-22.2.4** | Timeout | Đang gửi từ chối | Mạng lỗi hoặc quá 15 giây | Nhả nút, giữ xác nhận và báo kiểm tra lại trạng thái. |
| **AC-22.2.5** | Conflict | Offer ở trạng thái cuối/hết hạn hoặc reject tranh chấp với accept/cancel | Gọi reject | Một chuyển trạng thái thắng, luồng còn lại 409; không phát thông báo lặp hay mở khóa tin. |

#### User Story ID: `US-22.3`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-22.3.1** | Happy Path | Người xem tham gia đề nghị và DTO có giá/tình trạng/cấu hình hai máy | Xem thẻ đề nghị | Hiện hai cột máy đem đổi và máy mục tiêu, giá, tình trạng và tối đa 6 khóa cấu hình chung để đối chiếu. Không tạo giao dịch hoặc thông báo chỉ vì xem. |
| **AC-22.3.2** | Alternative | Giá bằng nhau, một máy rẻ hơn hoặc cấu hình thiếu/JSON hỏng | Xem so sánh | Chênh lệch nêu đúng cao/thấp/bằng; thông số thiếu ghi Chưa cung cấp khi khóa đó có ở bên kia. JSON hỏng không làm hỏng thẻ; vẫn xem được giá và tình trạng. |
| **AC-22.3.3** | Exception | specsJson chứa khóa nguy hiểm hoặc thuộc tính không được chấp nhận | Đọc thông số và render | Chỉ đọc thuộc tính riêng bằng Object.hasOwn, loại __proto__/constructor/prototype và giá trị phức tạp; không thực thi nội dung như mã hoặc HTML. |
| **AC-22.3.4** | Timeout | Tải danh sách hoặc thao tác trước đó chưa có kết quả | Chờ hoặc gặp lỗi mạng | Không suy ra đã chấp nhận/từ chối từ bảng so sánh. UI có loading/error và yêu cầu kiểm tra lại trạng thái; thao tác ghi vẫn có hộp xác nhận riêng. |
| **AC-22.3.5** | Conflict | Tiền bù hoặc trạng thái đã đổi ở phía server | Nhận DTO PATCH hoặc tải lại danh sách | Bảng dùng tiền bù trong DTO mới; chấp nhận kiểm tra lại điều kiện ở server. Bảng đang mở không giữ chỗ máy và không bảo đảm máy vẫn còn sẵn. |

## 11. Các sơ đồ phân tích của Use Case

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

#### Hình 22.1 - act Chấp nhận, từ chối đề nghị trao đổi [TV7]

```mermaid
flowchart TD
    subgraph MEMBER["Thành viên nhận đề nghị"]
        START(("Bắt đầu")) --> A1["1. Mở hộp đề nghị nhận"]
        A3["3. Xem so sánh, tiền bù và lời nhắn mới nhất rồi chọn và xác nhận"]
        A6["6. Xem kết quả hoặc mở giao dịch"] --> FINAL((("Kết thúc")))
    end
    subgraph SYSTEM["Hệ thống Elade"]
        A1 --> S2["2. Kiểm tra phiên, vai trò và đối soát hạn, tải đề nghị"]
        S2 --> AUTH{"Phiên thành viên hợp lệ?"}
        AUTH -- "[Có]" --> A3
        AUTH -- "[Không]" --> AUTHERR["Trả 401 hoặc 403"]
        A3 --> CONF{"Xác nhận thao tác?"}
        CONF -- "[Không, đóng hộp]" --> NOOP["Không ghi dữ liệu"]
        CONF -- "[Có]" --> S4["4. S-1 kiểm tra receiver, trạng thái đề nghị và hạn"]
        S4 --> VALID{"Đúng quyền và đề nghị còn hiệu lực?"}
        VALID -- "[Không]" --> ERR["Trả 403, 404 hoặc 409"]
        VALID -- "[Có]" --> ACT{"Thao tác đã chọn?"}
        ACT -- "[Từ chối]" --> REJECT["5. S-2 đổi REJECTED có điều kiện và báo B cùng tx"]
        ACT -- "[Chấp nhận]" --> ELIGIBLE{"A/B hoạt động, đúng chủ X/Y, hai tin ACTIVE và X nhận đổi?"}
        ELIGIBLE -- "[Không]" --> ERR
        ELIGIBLE -- "[Có]" --> LOCK["5. S-2 cập nhật từng tin ACTIVE sang IN_TRANSACTION"]
        LOCK --> LOCKED{"Cả hai count đều bằng 1?"}
        LOCKED -- "[Không]" --> ROLLBACK["Rollback toàn bộ thao tác, trả 409 hoặc 500"]
        LOCKED -- "[Có]" --> ACCEPT["Đổi offer PENDING sang ACCEPTED có điều kiện"]
        ACCEPT --> CROSS["Từ chối chéo ExchangeOffer và PurchaseRequest PENDING trên cả X và Y"]
        CROSS --> TX["Tạo Transaction EXCHANGE IN_PROGRESS, buyer B, seller A"]
        TX --> NOTIFY["Ghi thông báo chấp nhận và từng đơn bị từ chối cùng tx"]
        NOTIFY --> MERGE{"Hợp nhánh ghi"}
        REJECT --> MERGE
        MERGE --> SUCCESS{"Các phép ghi và thông báo thành công?"}
        SUCCESS -- "[Có]" --> OK["Commit và trả 200"]
        SUCCESS -- "[Không]" --> ROLLBACK
        AUTHERR --> OUT{"Hợp nhánh kết quả"}
        ERR --> OUT
        NOOP --> OUT
        ROLLBACK --> OUT
        OK --> OUT
        OUT --> A6
    end
```

Số 1-6 khớp bảng luồng chính; làn thành viên và hệ thống tách rõ. Nút thoi có nhãn Hợp nhánh chỉ gom nhánh thay thế; mọi nút quyết định đều có guard đầy đủ.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

#### Hình 22.2 - class Các lớp tham gia trao đổi [TV7]

```mermaid
classDiagram
    class User {
        +id: String
        +fullName: String
        +role: String
        +status: String
    }
    class Listing {
        +id: String
        +title: String
        +sellerId: String
        +price: Int
        +condition: String
        +specsJson: String
        +status: String
        +allowExchange: Boolean
    }
    class ExchangeOffer {
        +id: String
        +proposerId: String
        +receiverId: String
        +targetListingId: String
        +offeredListingId: String
        +cashTopUp: Int
        +message: String
        +status: String
        +createdAt: DateTime
        +updatedAt: DateTime
    }
    class Transaction {
        +id: String
        +exchangeOfferId: String
        +listingId: String
        +secondaryListingId: String
        +buyerId: String
        +sellerId: String
        +type: String
        +status: String
    }
    class PurchaseRequest {
        +id: String
        +listingId: String
        +buyerId: String
        +status: String
    }
    class Notification {
        +id: String
        +userId: String
        +type: String
        +message: String
        +isRead: Boolean
    }
    class ExchangeOfferModal {
        <<view>>
        +submit(event) Promise
    }
    class ExchangesWorkspace {
        <<view>>
        +ExchangesWorkspace(props) JSX
    }
    class EditOfferModal {
        <<view>>
        +submit(event) Promise
    }
    class ExchangeOfferCard {
        <<view>>
    }
    class ExchangeCompareSnippet {
        <<view>>
    }
    class ExchangeOffersHook {
        <<control>>
        +useExchangeOffers(initialOffers) State
        +refresh() Promise
        +performAction() Promise
        +saved(offer) void
    }
    class ExchangeEditRouteHandler {
        <<controller>>
        +PATCH(request, context) NextResponse
    }
    class ExchangeWriteQueue {
        <<control>>
        +runExchangeWrite(operation) Promise
    }
    class ExchangeOffersRouteHandler {
        <<controller>>
        +GET(request) NextResponse
        +POST(request) NextResponse
    }
    class ExchangeActionRouteHandler {
        <<controller>>
        +POST(request, context) NextResponse
        +PATCH(request, context) NextResponse
    }
    class ExchangeService {
        <<service>>
        +editExchangeOffer(proposerId, offerId, changes) ExchangeOfferDTO
        +parseExchangeOfferChanges(request) Changes
        +createExchangeOffer(proposerId, input) ExchangeOfferDTO
        +listExchangeOffersPage(userId, params) Page
        +acceptExchangeOffer(receiverId, offerId) Transaction
        +updateExchangeOfferStatus(actorId, offerId, action) ExchangeOfferDTO
        +reconcileExpiredExchangeOffers(userId, now) Int
    }
    class PrismaClient {
        <<DAM>>
        +$transaction(callback) Promise
    }
    class SQLite {
        <<database>>
    }
    User "1" --> "0..*" Listing : owns
    User "1" --> "0..*" ExchangeOffer : proposes
    User "1" --> "0..*" ExchangeOffer : receives
    Listing "1" --> "0..*" ExchangeOffer : target
    Listing "1" --> "0..*" ExchangeOffer : offered
    ExchangeOffer "0..1" -- "0..1" Transaction : exchangeOrigin
    Listing "1" --> "0..*" PurchaseRequest : receives
    User "1" --> "0..*" PurchaseRequest : sends
    User "1" --> "0..*" Notification : receives
    User "1" --> "0..*" Transaction : buyer
    User "1" --> "0..*" Transaction : seller
    Listing "1" --> "0..*" Transaction : primaryListing
    Listing "0..1" --> "0..*" Transaction : secondaryListing
    ExchangeOfferModal ..> ExchangeOffersRouteHandler : gửi HTTP
    ExchangesWorkspace ..> ExchangeOfferCard : hiển thị
    ExchangesWorkspace ..> ExchangeOffersHook : dùng hook
    ExchangesWorkspace ..> EditOfferModal : mở chỉnh sửa
    ExchangeOfferCard ..> ExchangeCompareSnippet : hiển thị so sánh
    ExchangeOffersHook ..> ExchangeActionRouteHandler : gửi HTTP
    EditOfferModal ..> ExchangeEditRouteHandler : gửi PATCH
    ExchangeEditRouteHandler ..> ExchangeService : gọi hàm
    ExchangeService ..> ExchangeWriteQueue : tuần tự hóa ghi
    ExchangeOffersRouteHandler ..> ExchangeService : gọi hàm
    ExchangeActionRouteHandler ..> ExchangeService : gọi hàm
    ExchangeService ..> PrismaClient : đọc và ghi có select
    PrismaClient ..> SQLite : lưu trữ
    ExchangeService ..> Notification : ghi qua helper chung
    ExchangeService ..> ExchangeOffer : xử lý vòng đời
    ExchangeService ..> Transaction : tạo khi chấp nhận
    ExchangeService ..> PurchaseRequest : từ chối cạnh tranh
```

Association có bội số và vai trò, dependency nét đứt mô tả gọi hàm. ExchangeOffer có thể sinh 0..1 Transaction; Transaction thuộc các loại khác có thể không có ExchangeOffer. secondaryListing nullable vì dùng chung với giao dịch mua. Mô hình chỉ trích thuộc tính liên quan từ Prisma; DTO thời gian được JSON hóa thành ISO 8601.

### 11.3. Sơ đồ Tuần tự (Sequence Diagram)

#### Hình 22.3 - sd Chấp nhận, từ chối đề nghị trao đổi [TV7]

```mermaid
sequenceDiagram
    autonumber
    actor A as Thành viên nhận đề nghị
    participant UI as "ui:ExchangesWorkspace"
    participant API as "api:ExchangeActionRouteHandler"
    participant S as "service:ExchangeService"
    participant P as "prisma:PrismaClient"
    participant DB as "db:SQLite"
    A->>+UI: Xác nhận chấp nhận hoặc từ chối
    UI->>+API: POST /api/exchange-offers/{id}/accept hoặc reject
    API->>API: assertSameOrigin, requireUser, assertExchangeMember
    alt [Không có phiên hoặc sai role, nguồn]
        API-->>UI: 401 hoặc 403
    else [Phiên thành viên hợp lệ]
        API->>+S: acceptExchangeOffer hoặc updateExchangeOfferStatus
        S->>S: reconcileExpiredExchangeOffers theo actor trước transaction nghiệp vụ
        S->>S: Chờ runExchangeWrite trong tiến trình hiện tại
        S->>+P: $transaction và exchangeOffer.findUnique
        P->>+DB: Đọc offer, riêng accept đọc thêm hai Listing và Transaction nguồn
        DB-->>-P: Trạng thái và chủ sở hữu hiện hành
        P-->>S: Dữ liệu và createdAt
        alt [Không tồn tại, sai receiver hoặc đã hết hiệu lực]
            S->>S: Ném ExchangeError 404, 403 hoặc 409
            P->>DB: ROLLBACK callback
            S-->>API: Domain error
            API-->>UI: error.code và message
        else [Offer PENDING, chưa hết hạn, đúng receiver]
            alt [Chấp nhận]
                S->>S: Kiểm tra chủ X/Y, hai tin khác nhau, X nhận đổi và cả A/B hoạt động
                alt [Sai chủ X hoặc điều kiện thiết bị không hợp lệ]
                    S->>S: Ném ExchangeError, sai chủ X trả 403, điều kiện khác trả 409
                    P->>DB: ROLLBACK thao tác chấp nhận
                    S-->>API: 403 FORBIDDEN khi sai chủ X hoặc đối tác bị khóa, 409 khi máy không hợp lệ
                    API-->>UI: error.code và message
                else [Quyền sở hữu và cờ nhận đổi hợp lệ]
                    S->>S: assertExchangeOfferTransition và assertListingTransition cho X/Y
                    S->>P: listing.updateMany X, where ACTIVE, set IN_TRANSACTION
                    P->>DB: Cập nhật có điều kiện máy X
                    DB-->>P: count X
                    P-->>S: lockTarget.count
                    S->>P: listing.updateMany Y, where ACTIVE, set IN_TRANSACTION
                    P->>DB: Cập nhật có điều kiện máy Y
                    DB-->>P: count Y
                    P-->>S: lockOffered.count
                    alt [Một count khác 1 hoặc trạng thái đã đổi]
                        S->>S: Ném ExchangeError CONFLICT
                        P->>DB: ROLLBACK cả khóa X và Y
                        S-->>API: 409 CONFLICT
                        API-->>UI: Tải lại dữ liệu trước khi thử lại
                    else [Khóa thành công cả hai máy]
                        S->>P: exchangeOffer.updateMany id chính và PENDING sang ACCEPTED, kiểm tra count
                        S->>P: exchangeOffer.findMany PENDING cạnh tranh ở bốn vị trí X/Y
                        S->>P: purchaseRequest.findMany PENDING có listingId là X hoặc Y
                        P->>DB: Đọc ID, người nhận thông báo và tên thiết bị cạnh tranh
                        DB-->>P: Hai nhóm đơn cạnh tranh
                        P-->>S: competingOffers và competingPurchases
                        S->>P: exchangeOffer.updateMany ID cạnh tranh và PENDING sang REJECTED
                        S->>P: purchaseRequest.updateMany ID cạnh tranh và PENDING sang REJECTED
                        S->>S: So sánh số dòng cập nhật với hai nhóm đã đọc
                        S->>P: transaction.create EXCHANGE, IN_PROGRESS, buyerId B, sellerId A
                        S->>S: Chọn proposer hoặc receiver ngoài cặp A/B cho từng offer cạnh tranh
                        S->>P: createNotification ACCEPTED và createNotifications auto-reject với tx
                        P->>DB: Ghi giao dịch và toàn bộ thông báo
                        alt [Count sai, unique hoặc tranh chấp ghi, helper thông báo lỗi]
                            P->>DB: ROLLBACK offer, hai tin, cả hai nhóm cạnh tranh, Transaction và Notification
                            S-->>API: 409 xung đột hoặc 500 helper lỗi
                            API-->>UI: error.code và message
                        else [Mọi phép ghi thành công]
                            P->>DB: COMMIT nguyên tử
                            DB-->>P: Commit thành công
                            S-->>API: Transaction DTO
                            API-->>UI: 200 data Transaction
                        end
                    end
                end
            else [Từ chối]
                S->>P: exchangeOffer.updateMany với id và PENDING sang REJECTED
                S->>P: createNotification tới proposer bằng tên X/Y với tx
                alt [Count sai hoặc helper lỗi]
                    P->>DB: ROLLBACK
                    S-->>API: 409 hoặc 500
                    API-->>UI: error.code và message
                else [Thành công]
                    P->>DB: COMMIT
                    S-->>API: ExchangeOfferDTO
                    API-->>UI: 200 data ExchangeOffer
                end
            end
        end
        deactivate P
        deactivate S
    end
    deactivate API
    UI-->>-A: Hiển thị trạng thái hoặc lỗi, liên kết /transactions khi thành công
```

Phân tầng Actor, view, controller, service, DAM và SQLite; gọi nét liền, trả về nét đứt, activation cân bằng. createNotification/createNotifications được gọi với tx; sơ đồ biểu diễn truy cập DB thông qua Prisma, không gọi SQL thô trong service.

#### Hình 22.4 - sd Xem so sánh và quyết định trao đổi [TV7]

```mermaid
sequenceDiagram
    autonumber
    actor A as Thành viên nhận đề nghị
    participant UI as "ui:ExchangesWorkspace"
    participant API as "api:ExchangeOffersRouteHandler"
    participant S as "service:ExchangeService"
    participant P as "prisma:PrismaClient"
    participant DB as "db:SQLite"
    participant Compare as "compare:ExchangeCompareSnippet"
    A->>+UI: Xem hoặc tải lại đề nghị đã nhận
    UI->>+API: GET /api/exchange-offers?box=received
    API->>API: requireUser và assertExchangeMember
    API->>+S: listExchangeOffersPage theo phiên
    S->>S: Đối soát hạn trước khi đọc
    S->>+P: Đọc trang DTO theo receiverId
    P->>+DB: Select giá, tình trạng, specsJson và tiền bù
    DB-->>-P: Dữ liệu các đề nghị của A
    P-->>-S: Trang kết quả
    S-->>-API: items, page, limit, total
    API-->>-UI: 200 data
    UI->>+Compare: Render bảng từ DTO
    Compare->>Compare: Parse JSON an toàn, đọc thuộc tính riêng
    alt [Thiếu hoặc hỏng cấu hình]
        Compare->>Compare: Bỏ dữ liệu lỗi, vẫn hiển thị giá và tình trạng
    else [Thông số hợp lệ]
        Compare->>Compare: Lấy tối đa 6 khóa để đối chiếu
    end
    Compare-->>-UI: Bảng tham khảo và chênh lệch sau tiền bù
    opt [A chọn chấp nhận hoặc từ chối]
        UI->>UI: Mở ConfirmDialog và gửi API khi xác nhận
        Note over API,DB: Luồng ghi kiểm tra lại quyền và trạng thái như Hình 22.3
    end
    UI-->>-A: Xem giá trị tham khảo, chỉ xem không giữ chỗ máy
```

Giá niêm yết và tiền bù là hai thông tin khác nhau. Bảng so sánh không tạo Transaction, quyền và điều kiện chấp nhận luôn được kiểm tra lại ở backend.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

#### Hình 22.5 - stm ExchangeOffer [TV7]

```mermaid
stateDiagram-v2
    [*] --> PENDING : createExchangeOffer [hợp lệ và còn suất] / ghi đề nghị
    PENDING --> ACCEPTED : acceptExchangeOffer [receiver và hai máy ACTIVE, chưa hết hạn] / khóa hai máy và tạo giao dịch
    PENDING --> REJECTED : updateExchangeOfferStatus [receiver, reject, chưa hết hạn] / báo proposer
    PENDING --> REJECTED : acceptExchangeOffer khác [cạnh tranh X hoặc Y] / từ chối chéo và báo đối tác ngoài giao dịch
    PENDING --> REJECTED : acceptPurchaseRequest [tin mua trùng X hoặc Y, đề nghị PENDING] / xử lý thông báo theo phân hệ TV6
    PENDING --> CANCELLED : updateExchangeOfferStatus [proposer, cancel, chưa hết hạn] / báo receiver
    PENDING --> CANCELLED : reconcileExpiredExchangeOffers [đủ 7 ngày và có truy cập] / báo hai bên
    PENDING --> PENDING : editExchangeOffer [proposer, còn hạn, máy và tài khoản hợp lệ] / sửa nội dung, giữ createdAt
    ACCEPTED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
```

Toàn bộ vòng đời ExchangeOffer dùng đúng bốn trạng thái hiện có; UC-21 phụ trách tạo/hủy/hết hạn, UC-22 phụ trách chấp nhận/từ chối và từ chối cạnh tranh. Khi một yêu cầu mua được chấp nhận tại [UC-18](../UC-18-chap-nhan-tu-choi-yeu-cau-mua/dac-ta.md), `acceptPurchaseRequest` của TV6 cũng từ chối các đề nghị `PENDING` có X hoặc Y trùng tin mua trong cùng transaction mua; phần xác định người nhận thông báo ở luồng mua thuộc phạm vi TV6, không được sửa bởi TV7. Các trạng thái cuối không có đường quay về PENDING; giao dịch mua cạnh tranh không tạo Transaction EXCHANGE cho đề nghị bị từ chối.

Đối chiếu mã nguồn: `src/features/exchange/validation.ts`, `service.ts`, `components/ExchangeOfferModal.tsx`, `components/ExchangesWorkspace.tsx`, `components/EditOfferModal.tsx`, `components/ExchangeOfferCard.tsx`, `components/ExchangeCompareSnippet.tsx`, `hooks/use-exchange-offers.ts`, `write-queue.ts`, `comparison.ts`, `src/app/api/exchange-offers/**`, `prisma/schema.prisma` và `src/lib/listing-state.ts`. `ExchangeActionRouteHandler` đại diện ba file accept/reject/cancel, không phải một endpoint mới. Chi tiết API và test dùng đúng file đóng góp TV7, không sửa hợp đồng tổng hợp của TV2.

Mốc đối chiếu V2: code TV7-01..08 tại `c2fa355`, nền `v2` tại `571f3d3`. `ExchangeEditRouteHandler` là file `src/app/api/exchange-offers/[id]/route.ts`; PATCH ở đây chỉ cập nhật tiền bù/lời nhắn. Hợp đồng API chung do TV2 quản lý; tài liệu này mô tả bổ sung V2 trong vùng TV7.
