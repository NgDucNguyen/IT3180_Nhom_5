# Use Case: Gửi, chỉnh sửa và hủy đề nghị trao đổi

> Chủ sở hữu: **TV7**. Bám Template 2 của bộ khuôn mẫu tài liệu nhóm và quy chuẩn biểu đồ đính kèm. Các lớp biên/điều khiển trong mô hình là tên logic của component, Route Handler và mô-đun hàm thực tế, không khẳng định mã nguồn cài đặt bằng OOP.

Quy ước: **B** là thành viên gửi đề nghị, sở hữu máy **Y**; **A** là thành viên nhận đề nghị, sở hữu máy mục tiêu **X**. Hai vai trò này đều là `USER` hoặc `SELLER` tương thích ngược, không phải hai loại tài khoản độc lập. `ADMIN` không tham gia trao đổi.

## 1. Thông tin chung

- **Mã Use Case:** UC-21.
- **Mức quan trọng:** Cao.
- **Tác nhân:** Chính B (người gửi); tác nhân phụ A nhận thông báo. SQLite, Prisma, hàng đợi ghi và hệ thống Elade là thành phần nội bộ, không phải actor.
- **Sự kiện kích hoạt:** Thành viên mở hộp đề nghị hoặc xác nhận thao tác trên đề nghị.
- **Liên quan:** [UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/dac-ta.md](../UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/dac-ta.md); [Hợp đồng API chung](../../../02-thietke/04-hop-dong-api.md); [Test Cases](../../../03-kiemthu/use-cases/UC-21-gui-va-huy-de-nghi-trao-doi/test-cases.md).

## 2. Mô tả ngắn gọn

B đề xuất dùng máy Y đổi máy X của A, có thể kèm tiền bù từ B sang A. B xem, chỉnh tiền bù/lời nhắn hoặc hủy đề nghị còn chờ; việc gửi chưa giữ chỗ thiết bị. Đề nghị không phản hồi được tự hủy theo quy tắc đối soát 7 ngày.

## 3. Tiền điều kiện

- Có phiên JWT hợp lệ trong cookie httpOnly, tài khoản ACTIVE và vai trò USER/SELLER. Thiếu phiên 401; ADMIN hoặc tài khoản khóa 403. Endpoint ghi kiểm tra Same-Origin.
- Có tin hoặc đề nghị cần thao tác; dữ liệu, quyền và trạng thái phải được kiểm tra lại ở backend, không tin ID hoặc danh tính do client tự gửi.

- **Khi gửi:** X và Y khác nhau, đều `ACTIVE`; X thuộc A và bật `allowExchange=true`; Y thuộc B, **không bắt buộc** bật `allowExchange`.
- **Khi chỉnh sửa:** B là proposer, đề nghị `PENDING`, chưa đủ 7 ngày và chưa có Transaction; cả A/B ACTIVE, X/Y đúng chủ và ACTIVE, X vẫn nhận đổi. Chỉ chấp nhận `cashTopUp` và/hoặc `message`; không đổi ID hai máy, hai bên hay trạng thái.
- **Khi hủy:** B là proposer của đề nghị `PENDING` chưa hết hạn. Không yêu cầu X/Y còn `ACTIVE` hoặc X còn bật `allowExchange`; thao tác hủy không thay đổi tin đăng.
- `cashTopUp` là số nguyên VND từ `0` đến `2.147.483.647`, luôn do **B trả A**. Không cho nhập số âm để đảo chiều. Nếu B muốn nhận tiền bù: hủy đề nghị cũ nếu còn `PENDING`, bật Nhận trao đổi cho Y, nhờ A gửi đề nghị ngược lại và nhập khoản A bù. Giá niêm yết không tự quyết định tiền bù; ứng dụng không thu hoặc thanh toán tiền.
- **Giới hạn khi gửi:** Mỗi cặp X/Y có tối đa một đề nghị `PENDING`, kiểm tra **cả hai chiều**. Mỗi `offeredListingId` có tối đa **5** đề nghị `PENDING`; đếm và tạo trong cùng DB transaction, nằm trong hàng đợi ghi trao đổi. Giới hạn này không ngăn người gửi hủy đề nghị còn hiệu lực.
- Đề nghị có thời hạn **7 × 24 giờ từ `createdAt`**. Đủ hạn (`now >= createdAt + 7 ngày`) chuyển `PENDING -> CANCELLED`, thông báo hai bên. Chỉ đối soát đề nghị có người truy cập là proposer hoặc receiver, trước đọc danh sách/tạo/chỉnh sửa/chấp nhận/từ chối/hủy. Đây là **đối soát khi truy cập**, không phải cron hay timer nền; khi không có truy cập, DB có thể tạm còn `PENDING` quá hạn nhưng không được chấp nhận thành giao dịch.
- Không thêm `EXPIRED`, không sửa Prisma schema hay helper chung của TV2. Thông báo hết hạn dùng `EXCHANGE_OFFER_CANCELLED`, phân biệt bằng tiêu đề/nội dung. Hai lần đọc lại không phát thông báo lặp.
- Mỗi thao tác ghi nghiệp vụ và thông báo của thao tác đó cùng transaction. Riêng đối soát hết hạn có transaction độc lập chạy trước: kết quả tự hủy đã commit vẫn giữ nếu thao tác tiếp theo trả `409`. Lỗi helper thông báo trong transaction nào rollback transaction đó.
- UI giới hạn chờ request ghi 15 giây, giữ form/đề nghị đang xác nhận và nhả nút khi request lỗi. Timeout ở client không chứng minh server chưa commit; phải kiểm tra danh sách trước khi gửi lại.

- **Phạm vi V2:** `runExchangeWrite` tuần tự hóa các thao tác ghi trao đổi trong **một tiến trình Node.js**, không phải khóa phân tán giữa nhiều server. Điều kiện `updateMany`, transaction và ràng buộc duy nhất tiếp tục bảo vệ trạng thái; test đồng thời trong tài liệu chạy trên một tiến trình với SQLite riêng.
- **Bảo vệ đối tác:** Tạo, chỉnh sửa và chấp nhận phải kiểm tra lại cả A/B là tài khoản ACTIVE, không phải ADMIN. Hủy hoặc từ chối không yêu cầu đối tác còn ACTIVE để người đang hoạt động vẫn có thể kết thúc đề nghị.

## 4. Luồng sự kiện cơ sở (Gửi, chỉnh sửa hoặc hủy đề nghị)

| STT | Thực hiện bởi | Hành động |
| --- | --- | --- |
| 1 | Thành viên B | Mở chi tiết máy X hoặc hộp Đề nghị Trao đổi để gửi, chỉnh sửa hoặc hủy. |
| 2 | Hệ thống | Kiểm tra phiên/role; đối soát đề nghị quá hạn của actor rồi tải tin có thể chọn hoặc đề nghị của actor. |
| 3 | Thành viên B | Gửi: chọn Y, tiền bù, lời nhắn và xác nhận. Chỉnh sửa: mở modal và nhập tiền bù/lời nhắn mới. Hủy: chọn đề nghị của mình rồi xác nhận. |
| 4 | Hệ thống | Thực hiện S-1: kiểm tra quyền, dữ liệu, trạng thái và hạn; với gửi kiểm tra cặp hai chiều cùng số PENDING trên Y; với chỉnh sửa thực hiện S-4. |
| 5 | Hệ thống | Thực hiện S-2: tạo PENDING, chỉnh nội dung giữ PENDING hoặc cập nhật CANCELLED có điều kiện, ghi thông báo khi nội dung/trạng thái thực sự thay đổi trong cùng transaction. |
| 6 | Hệ thống / Thành viên B | Trả DTO (201 gửi/200 chỉnh sửa hoặc hủy), cập nhật danh sách hoặc hiển thị lỗi; B xem kết quả và kiểm tra lại nếu timeout. |

## 5. Các luồng con

- **S-1: Kiểm tra và đối soát:** Trước nghiệp vụ, đối soát `PENDING` quá hạn của actor trong transaction riêng. Khi gửi, parse JSON, đọc X/Y, tìm cặp PENDING theo OR hai chiều và đếm PENDING trên Y trong transaction tạo; kiểm tra miền tiền bù, quyền, trạng thái, allowExchange của X. Khi hủy, chỉ proposer và đề nghị chưa hết hạn được chuyển PENDING sang CANCELLED.
- **S-2: Ghi nguyên tử:** Gửi tạo ExchangeOffer rồi `createNotification(..., tx)` tới A; hủy dùng `updateMany(where: id + PENDING)` yêu cầu count=1 rồi báo A, trả DTO. Lỗi thông báo rollback offer; xung đột trả 409. Không thay đổi tin đăng trong hai thao tác.
- **S-3: Đối soát hạn:** `reconcileExpiredExchangeOffers(userId, now)` chỉ chọn offer PENDING có actor tham gia và createdAt đủ hạn, duyệt từng dòng updateMany với id + PENDING + hạn. count=1 mới ghi nhận; count=0 bỏ qua, không ném 409. Chỉ ghi hai thông báo/offer thực sự chuyển cùng tx. Không xử lý trạng thái cuối và không tạo Transaction.

- **S-4: Chỉnh sửa thỏa thuận:** `PATCH /api/exchange-offers/[id]` dùng `parseExchangeOfferChanges`. Body là object không rỗng, chỉ gồm `cashTopUp` và/hoặc `message`; bỏ qua trường không gửi. Sau đối soát riêng, kiểm tra người gửi, thời hạn, máy và cả hai tài khoản trong transaction ghi. `updateMany` ràng buộc id, proposerId, PENDING, createdAt còn hạn và updatedAt đã đọc; count phải bằng 1. Giữ createdAt, chuẩn hóa lời nhắn, báo A bằng loại `EXCHANGE_OFFER_RECEIVED` với tiêu đề đã chỉnh sửa. Nếu dữ liệu chuẩn hóa không thay đổi: trả DTO, không ghi hoặc báo thêm.
- **S-5: So sánh trước khi gửi quyết định:** Xem bảng giá/tình trạng/cấu hình trên thẻ theo [US-22.3](../UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/dac-ta.md). Không tự định tiền bù, không khóa máy khi chỉ xem.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
| --- | --- | --- | --- | --- |
| 3a | Bước 3 | Đóng form hoặc hộp xác nhận | Không gửi request ghi | Kết thúc UC |
| 4a | Bước 4 / S-1 | JSON sai, tiền bù ngoài biên, message quá 500 hoặc box sai | 400 VALIDATION_ERROR; sửa dữ liệu | Bước 3 |
| 4b | Bước 2 hoặc 4 | Thiếu phiên, ADMIN/khóa, sai nguồn hoặc sai chủ | 401 UNAUTHENTICATED hoặc 403 FORBIDDEN; không chạy nghiệp vụ | Kết thúc UC |
| 4c | Bước 4 | Thiếu tin hoặc đề nghị | 404 NOT_FOUND | Kết thúc UC |
| 5a | Bước 5 / S-2 | Tin bị khóa, offer đã xử lý/hết hạn, trùng hai chiều, đủ hạn mức hoặc tranh chấp | Rollback transaction nghiệp vụ, 409 CONFLICT; tự hủy quá hạn đã commit riêng vẫn giữ | Bước 2 để tải lại |
| 5b | Bước 5 | Helper thông báo lỗi | Rollback transaction chứa helper; 500 INTERNAL_ERROR, không cập nhật một phần | Bước 2 để kiểm tra |
| 5c | Bước 3-6 | Mạng lỗi hoặc request ghi quá 15 giây | UI nhả nút, giữ nội dung khi hộp còn mở, báo kiểm tra danh sách; kết quả server có thể chưa rõ | Bước 2 trước khi thử lại |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| 1 | `targetListingId` | ID máy X của A | Có khi gửi | Chuỗi không rỗng sau trim; khác Y, tồn tại, ACTIVE, nhận đổi | ID tin trong danh sách máy nhận trao đổi |
| 2 | `offeredListingId` | ID máy Y của B | Có khi gửi | Chuỗi không rỗng, thuộc B, ACTIVE; không yêu cầu allowExchange | ID trong ownListings |
| 3 | `cashTopUp` | Khoản B bù A | Không | JSON number, số nguyên 0..2147483647; bỏ trống = 0, không nhận chuỗi số/null | `100000` |
| 4 | `message` | Lời nhắn | Không | string hoặc null; trim tối đa 500 ký tự; trắng = null | `Đổi kèm phụ kiện gốc` |
| 5 | `id` path | Đề nghị cần chỉnh sửa/hủy/xử lý | Có khi xử lý | Đề nghị tồn tại; đúng actor và còn PENDING chưa hết hạn | ID từ DTO |
| 6 | `box,page,limit,includeOwn` | Bộ lọc danh sách | Không | box sent/received/all; page/limit theo helper chung; includeOwn=true để lấy máy ACTIVE của mình | `?box=all&page=1&limit=20` |

**Hợp đồng chỉnh sửa:** `PATCH /api/exchange-offers/[id]`, body ví dụ `{ "cashTopUp": 250000, "message": "Hẹn gặp chiều nay" }`. Có thể chỉ gửi một trường. `message: null` hoặc chuỗi trắng xóa lời nhắn; không có cashTopUp thì giữ mức cũ. Khi tạo, body thiếu cashTopUp mặc định 0; khi PATCH không áp dụng mặc định này.

**Phân trang hiện hành:** `page` mặc định 1, `limit` mặc định 20, tối đa 100; page lớn hơn 10.000 hoặc Infinity trả 400. Helper dùng chung làm tròn xuống; limit trong khoảng (0,1) hiện thành 0 và trả trang rỗng, không phải yêu cầu sửa helper của TV7. Sắp xếp theo createdAt giảm dần rồi id giảm dần.

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
| --- | --- | --- | --- | --- |
| 1 | data ExchangeOfferDTO | Gửi, chỉnh sửa hoặc hủy thành công | JSON có X/Y, hai bên, cashTopUp, status, thời gian và transaction=null | `status: PENDING` khi gửi; `CANCELLED` khi hủy |
| 2 | data Page | Đọc danh sách đề nghị | items, page, limit, total; thêm offers và ownListings khi includeOwn=true | Danh sách sent/received/all theo phiên |
| 3 | error.code / error.message | Lỗi chuẩn | Thông điệp tiếng Việt trên UI; không lộ passwordHash | `409 CONFLICT` |
| 4 | Notification | Gửi đúng người và liên kết | Nội dung tên thiết bị, isRead=false; /exchanges hoặc /transactions hoặc /buyer/requests | `Đề nghị đổi Laptop lấy Điện thoại...` |

## 9. Hậu điều kiện

- Thành công gửi: một offer PENDING, một thông báo tới A; X/Y không bị giữ chỗ. Thành công hủy: CANCELLED và một thông báo tới A; không tạo Transaction, không sửa tin.
- Thành công chỉnh sửa: giữ PENDING, createdAt và hai tin; chỉ thay các trường được gửi. Nội dung đổi thì một thông báo tới A; gửi lại nội dung giống hiện tại không có thông báo mới. Việc chỉnh sửa không gia hạn 7 ngày.
- Thất bại nghiệp vụ: transaction của thao tác rollback toàn bộ, không có ghi một phần hoặc thông báo lặp. Đối soát quá hạn là transaction trước đó, có thể đã commit CANCELLED dù thao tác chính trả 409.
- Không ghi AdminAuditLog cho trao đổi thành viên. Không tự giao nhận, thanh toán hay xác nhận hoàn tất thay phân hệ TV6.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
| --- | --- | --- | --- | --- |
| **US-21.1** | Thành viên gửi đề nghị | Là thành viên gửi đề nghị, tôi muốn gửi máy Y kèm tiền bù để đổi lấy máy X. | Cao - ghép nhu cầu trao đổi và bảo vệ thiết bị | Tiền bù chỉ có chiều B trả A; tối đa 5 đề nghị cho mỗi Y. |
| **US-21.2** | Thành viên gửi đề nghị | Là thành viên gửi đề nghị, tôi muốn xem và hủy đề nghị còn chờ để chủ động dừng thương lượng. | Cao - kiểm soát các đề nghị đã gửi | Hủy đề nghị khác hủy Transaction sau chấp nhận (TV6). |
| **US-21.3** | Thành viên tham gia trao đổi | Là thành viên tham gia trao đổi, tôi muốn đề nghị không phản hồi tự hết hạn để không treo vô hạn. | Trung bình - giải phóng cặp thiết bị và hạn mức | Đối soát khi truy cập; không có lịch chạy nền. |
| **US-21.4** | Thành viên gửi đề nghị | Là người gửi, tôi muốn chỉnh tiền bù và lời nhắn của đề nghị còn hiệu lực để cập nhật thỏa thuận trước khi đối tác quyết định. | Cao - không phải tạo lại đề nghị chỉ vì đổi nội dung thỏa thuận | Không đổi hai máy, danh tính hoặc thời điểm gửi; người nhận muốn đề nghị chiều ngược phải gửi đề nghị mới. |

### 10.2. Acceptance Criteria

#### User Story ID: `US-21.1`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-21.1.1** | Happy Path | B là thành viên, X/Y ACTIVE đúng chủ, X nhận trao đổi, chưa có cặp PENDING, Y còn suất | Gửi dữ liệu hợp lệ | 201, ExchangeOffer PENDING với danh tính suy ra từ phiên và chủ X, một thông báo chưa đọc tới A; hai tin còn ACTIVE. |
| **AC-21.1.2** | Alternative | Gửi với cashTopUp bỏ trống hoặc 0, Y không bật nhận trao đổi | B xác nhận gửi | Đổi ngang hợp lệ; lời nhắn trắng thành null. UI giải thích chiều tiền bù và cách nhờ A gửi ngược nếu cần nhận bù. |
| **AC-21.1.3** | Exception | Dữ liệu sai/phiên thiếu hoặc khóa/sai role/CSRF/sai chủ/tin không hợp lệ | Gọi POST | 400 dữ liệu, 401 thiếu phiên, 403 ADMIN/khóa/CSRF/sai chủ, 404 thiếu tin, 409 tin không ACTIVE hoặc X không nhận đổi; không tạo offer. |
| **AC-21.1.4** | Timeout | B đã nhập máy, tiền bù, lời nhắn | Mạng lỗi hoặc request ghi quá 15 giây | UI nhả nút, giữ dữ liệu khi modal còn mở và nhắc kiểm tra danh sách; không khẳng định server chưa commit. |
| **AC-21.1.5** | Conflict | Đã có cặp PENDING một trong hai chiều hoặc Y có 5 đề nghị; có thể có request chạy đồng thời | Gửi tiếp | 409; không vượt một cặp PENDING hoặc 5 đề nghị trên Y, không thông báo trùng. |

#### User Story ID: `US-21.2`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-21.2.1** | Happy Path | B là proposer của đề nghị PENDING chưa hết hạn | Xác nhận hủy | 200, CANCELLED và một thông báo có tên X/Y tới A; không sửa trạng thái tin, không tạo Transaction. |
| **AC-21.2.2** | Alternative | Hộp xác nhận đang mở hoặc xem hộp sent/received/all | B đóng xác nhận hoặc chỉ đọc danh sách | Đóng xác nhận không POST; danh sách chỉ gồm đề nghị của người gọi, có phân trang và tùy chọn ownListings ACTIVE của chính mình. |
| **AC-21.2.3** | Exception | Thiếu phiên, người lạ, ADMIN hoặc ID không tồn tại | Gọi cancel/GET | 401/403/404 đúng nguyên nhân, không thay đổi đề nghị đang hiệu lực hay tiết lộ dữ liệu người khác. |
| **AC-21.2.4** | Timeout | Hộp xác nhận hủy đang mở | Request mạng lỗi hoặc quá 15 giây | Nhả nút và giữ hộp xác nhận; báo lỗi, nhắc kiểm tra danh sách trước khi thử lại. |
| **AC-21.2.5** | Conflict | Đề nghị đã ACCEPTED/REJECTED/CANCELLED, hết hạn hoặc vừa bị xử lý | B hủy lại hoặc hủy cùng lúc A chấp nhận | 409 cho luồng thua; nếu chấp nhận thắng có đúng một Transaction và hai tin bị khóa, nếu hủy thắng không khóa tin. |

#### User Story ID: `US-21.3`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-21.3.1** | Happy Path | Đề nghị PENDING của người truy cập đủ 7 ngày | Đọc danh sách hoặc thực hiện thao tác trao đổi | Đối soát chuyển CANCELLED, báo hai bên bằng tên X/Y, không khóa tin; đề nghị cũ không chiếm hạn mức/cặp khi gửi lại. |
| **AC-21.3.2** | Alternative | Chưa đủ hạn dù chỉ 1ms hoặc đề nghị đã ở trạng thái cuối | Chạy đối soát | Không đổi trạng thái, không phát thông báo hết hạn. |
| **AC-21.3.3** | Exception | Đề nghị quá hạn không có người truy cập tham gia, hoặc helper thông báo bị lỗi | Đối soát theo người truy cập | Không tác động đề nghị người khác; lỗi thông báo rollback lần đối soát và API báo 500 INTERNAL_ERROR nếu lỗi ngoài dự kiến. |
| **AC-21.3.4** | Timeout | Không có truy cập hoặc truy cập bị mất kết nối | Chờ qua mốc 7 ngày | Không cam kết tự chạy nền đúng thời điểm; lần truy cập hợp lệ kế tiếp đối soát, chỉ ghi trạng thái và thông báo cùng transaction. |
| **AC-21.3.5** | Conflict | Hai lần truy cập đối soát cùng đề nghị quá hạn | Đọc lại hoặc đọc đồng thời | Chỉ một lần chuyển PENDING sang CANCELLED và một thông báo mỗi bên; hai lượt GET hợp lệ trong cùng tiến trình đều trả 200; dòng đã chuyển bị bỏ qua, đọc lại thấy kết quả đã commit. |

#### User Story ID: `US-21.4`

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| **AC-21.4.1** | Happy Path | B là proposer, cả hai tài khoản hoạt động, offer PENDING còn hạn; X/Y đúng chủ và ACTIVE, X nhận đổi | PATCH tiền bù hoặc lời nhắn hợp lệ | 200 DTO mới; chỉ các trường được gửi thay đổi; một thông báo tới A nếu nội dung thực sự đổi; hai tin, createdAt và trạng thái đề nghị giữ nguyên. |
| **AC-21.4.2** | Alternative | Gửi một trường, xóa lời nhắn hoặc gửi lại nội dung đã chuẩn hóa giống bản hiện tại | PATCH dữ liệu hợp lệ | Không ghi đè trường bị bỏ qua; trắng/null xóa lời nhắn; không đổi nội dung thì trả 200 mà không cập nhật updatedAt hoặc phát thông báo mới. |
| **AC-21.4.3** | Exception | JSON hỏng, object rỗng, trường lạ, tiền bù sai kiểu/ngoài miền, message quá 500; hoặc thiếu phiên, sai người, ADMIN/khóa, CSRF, ID không có | Gọi PATCH | 400 dữ liệu; 401 phiên không hợp lệ; 403 sai quyền/khóa/nguồn; 404 thiếu ID. Không ghi nội dung hoặc thông báo. Lỗi helper ngoài dự kiến trả 500 và rollback transaction chỉnh sửa. |
| **AC-21.4.4** | Timeout | B đang nhập trong modal chỉnh sửa | Mạng lỗi hoặc quá 15 giây chờ | Hiện lỗi ngay trong modal, nhả nút và giữ nội dung nếu modal còn mở; kiểm tra danh sách trước khi thử lại vì server có thể đã commit. |
| **AC-21.4.5** | Conflict | Offer đã kết thúc/hết hạn, máy không còn hợp lệ hoặc đang được xử lý đồng thời | PATCH | 409 nếu trạng thái không cho phép; không hồi sinh offer hay gia hạn 7 ngày. Hai PATCH khác trường có thể cùng thành công theo thứ tự hàng đợi và giữ cả hai thay đổi. |

## 11. Các sơ đồ phân tích của Use Case

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

#### Hình 21.1 - act Gửi, chỉnh sửa và hủy đề nghị trao đổi [TV7]

```mermaid
flowchart TD
    subgraph MEMBER["Thành viên gửi đề nghị"]
        START(("Bắt đầu")) --> A1["1. Mở tin X hoặc hộp đề nghị"]
        A3["3. Chọn Y, nhập tiền bù và lời nhắn hoặc chọn chỉnh sửa, hủy"]
        A6["6. Xem kết quả và kiểm tra danh sách trước khi thử lại"] --> FINAL((("Kết thúc")))
    end
    subgraph SYSTEM["Hệ thống Elade"]
        A1 --> S2["2. Kiểm tra phiên và vai trò, đối soát hạn rồi tải dữ liệu"]
        S2 --> AUTH{"Phiên và vai trò hợp lệ?"}
        AUTH -- "[Có]" --> A3
        AUTH -- "[Không]" --> ERR["Trả 400, 401, 403, 404 hoặc 409 theo nguyên nhân"]
        A3 --> ACTION{"Chọn thao tác nào?"}
        ACTION -- "[Gửi]" --> V["4. S-1 kiểm tra quyền sở hữu, ACTIVE, nhận đổi, tiền bù"]
        ACTION -- "[Chỉnh sửa]" --> EDIT["4. S-4 kiểm tra proposer, hạn, tài khoản, máy và body PATCH"]
        EDIT --> EDITOK{"Còn hiệu lực và dữ liệu hợp lệ?"}
        EDITOK -- "[Không]" --> ERR
        EDITOK -- "[Có]" --> SAVE["5. S-4 sửa có điều kiện, giữ createdAt, báo A nếu nội dung đổi"]
        SAVE --> M
        ACTION -- "[Hủy]" --> C["4. S-1 kiểm tra proposer và PENDING chưa hết hạn"]
        ACTION -- "[Đóng form hoặc xác nhận]" --> NOOP["Không gửi request ghi"]
        V --> SEND{"Dữ liệu hợp lệ và còn suất, không trùng hai chiều?"}
        SEND -- "[Có]" --> CREATE["5. S-2 tạo PENDING và thông báo A cùng transaction"]
        SEND -- "[Không]" --> ERR
        C --> CAN{"Đúng quyền và đề nghị còn hiệu lực?"}
        CAN -- "[Có]" --> CANCEL["5. S-2 đổi CANCELLED và thông báo A cùng transaction"]
        CAN -- "[Không]" --> ERR
        CREATE --> M{"Hợp nhánh ghi"}
        CANCEL --> M
        M --> COMMIT{"Ghi và thông báo thành công?"}
        COMMIT -- "[Có]" --> OK["Commit và trả 201 khi gửi hoặc 200 khi hủy"]
        COMMIT -- "[Không]" --> ROLLBACK["Rollback, xung đột 409, lỗi helper 500"]
        ERR --> OUT{"Hợp nhánh kết quả"}
        OK --> OUT
        ROLLBACK --> OUT
        NOOP --> OUT
        OUT --> A6
    end
```

Số 1-6 khớp bảng luồng chính; làn thành viên và hệ thống tách rõ. Nút thoi có nhãn Hợp nhánh chỉ gom nhánh thay thế; mọi nút quyết định đều có guard đầy đủ.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

#### Hình 21.2 - class Các lớp tham gia trao đổi [TV7]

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

#### Hình 21.3 - sd Gửi đề nghị trao đổi [TV7]

```mermaid
sequenceDiagram
    autonumber
    actor B as Thành viên gửi đề nghị
    participant UI as "ui:ExchangeOfferModal"
    participant API as "api:ExchangeOffersRouteHandler"
    participant S as "service:ExchangeService"
    participant P as "prisma:PrismaClient"
    participant DB as "db:SQLite"
    B->>+UI: Chọn Y, tiền bù, lời nhắn và xác nhận gửi
    UI->>+API: POST /api/exchange-offers với JSON và cookie JWT
    API->>API: assertSameOrigin, requireUser, assertExchangeMember, parseExchangeOfferInput
    alt [Phiên, role, nguồn hoặc JSON không hợp lệ]
        API-->>UI: 400, 401 hoặc 403
    else [Yêu cầu hợp lệ ở tầng API]
        API->>+S: createExchangeOffer với proposer từ phiên
        S->>S: reconcileExpiredExchangeOffers theo proposer
        S->>+P: $transaction thao tác tạo
        P->>+DB: Đọc X/Y, cặp PENDING hai chiều và số PENDING trên Y
        DB-->>-P: Dữ liệu hiện hành
        P-->>S: Các kết quả truy vấn có select
        S->>S: validateCreateExchangeOffer và kiểm tra giới hạn 5
        alt [Thiếu tin, sai dữ liệu, sai chủ hoặc xung đột]
            S->>S: Ném ExchangeError, kết thúc callback
            P->>DB: ROLLBACK
            S-->>API: 400, 403, 404 hoặc 409
            API-->>UI: error.code và thông điệp
        else [Điều kiện tạo hợp lệ]
            S->>P: exchangeOffer.create với PENDING
            S->>P: createNotification RECEIVED tới A với tx
            P->>DB: Ghi offer và thông báo có tên X
            alt [Helper lỗi hoặc tranh chấp ghi]
                P->>DB: ROLLBACK toàn bộ thao tác tạo
                S-->>API: 500 helper lỗi hoặc 409 tranh chấp
                API-->>UI: error.code và message
            else [Thành công]
                P->>DB: COMMIT
                DB-->>P: Commit thành công
                S-->>API: ExchangeOfferDTO
                API-->>UI: 201 data
            end
        end
        deactivate P
        deactivate S
    end
    deactivate API
    UI-->>-B: Hiển thị kết quả, khi mạng lỗi giữ form và nhả nút sau tối đa 15 giây
```

Phân tầng Actor, view, controller, service, DAM và SQLite; gọi nét liền, trả về nét đứt, activation cân bằng. createNotification/createNotifications được gọi với tx; sơ đồ biểu diễn truy cập DB thông qua Prisma, không gọi SQL thô trong service.

#### Hình 21.4 - sd Hủy đề nghị trao đổi [TV7]

```mermaid
sequenceDiagram
    autonumber
    actor B as Thành viên gửi đề nghị
    participant UI as "ui:ExchangesWorkspace"
    participant API as "api:ExchangeActionRouteHandler"
    participant S as "service:ExchangeService"
    participant P as "prisma:PrismaClient"
    participant DB as "db:SQLite"
    B->>+UI: Chọn hủy đề nghị và xác nhận
    UI->>+API: POST /api/exchange-offers/{id}/cancel với cookie JWT
    API->>API: assertSameOrigin, requireUser, assertExchangeMember
    alt [Thiếu phiên, sai role hoặc khác nguồn]
        API-->>UI: 401 hoặc 403
    else [Phiên thành viên hợp lệ]
        API->>+S: updateExchangeOfferStatus với action cancel
        S->>S: reconcileExpiredExchangeOffers theo proposer
        S->>+P: $transaction và exchangeOffer.findUnique
        P->>+DB: Đọc offer, hạn và tên X/Y
        DB-->>-P: Dữ liệu hiện hành
        P-->>S: Offer hoặc không tồn tại
        alt [Thiếu offer, sai proposer, không PENDING hoặc đã hết hạn]
            S->>S: Ném ExchangeError
            P->>DB: ROLLBACK thao tác hủy
            S-->>API: 404, 403 hoặc 409
            API-->>UI: error.code và message
        else [Đủ điều kiện hủy]
            S->>P: exchangeOffer.updateMany id và PENDING sang CANCELLED
            S->>P: createNotification CANCELLED tới A với tên X/Y và tx
            alt [Count khác 1 hoặc helper lỗi]
                P->>DB: ROLLBACK
                S-->>API: 409 tranh chấp hoặc 500 helper lỗi
                API-->>UI: error.code và message
            else [Thành công]
                P->>DB: COMMIT
                S-->>API: ExchangeOfferDTO
                API-->>UI: 200 data
            end
        end
        deactivate P
        deactivate S
    end
    deactivate API
    UI-->>-B: Cập nhật đề nghị, lỗi mạng giữ xác nhận và nhắc kiểm tra danh sách
```

Nhánh hủy sử dụng ExchangesWorkspace và route cancel; không thay đổi trạng thái Listing hoặc tạo Transaction.

#### Hình 21.5 - sd Đối soát đề nghị quá hạn khi truy cập [TV7]

```mermaid
sequenceDiagram
    autonumber
    actor U as Thành viên tham gia trao đổi
    participant UI as "ui:ExchangesWorkspace"
    participant API as "api:ExchangeOffersRouteHandler"
    participant S as "service:ExchangeService"
    participant P as "prisma:PrismaClient"
    participant DB as "db:SQLite"
    U->>+UI: Mở hoặc tải lại danh sách
    UI->>+API: GET /api/exchange-offers với cookie JWT
    API->>API: requireUser và assertExchangeMember
    API->>+S: listExchangeOffersPage theo userId
    S->>S: Chờ runExchangeWrite trong tiến trình hiện tại
    S->>+P: $transaction đối soát riêng
    P->>+DB: Tìm PENDING của actor đã đủ 7 ngày
    DB-->>-P: Danh sách quá hạn và tên hai máy
    loop [Mỗi đề nghị quá hạn đã đọc]
        S->>P: updateMany với id, PENDING và createdAt đủ hạn
        P->>DB: Đổi có điều kiện sang CANCELLED
        DB-->>P: count
        alt [count bằng 1]
            S->>S: Ghi nhận dòng vừa chuyển
        else [Dòng đã được xử lý]
            S->>S: Bỏ qua, không ném 409 và không báo lại
        end
    end
    S->>P: Chỉ báo hai bên của các dòng vừa chuyển, cùng tx
    alt [Helper thông báo lỗi]
        P->>DB: ROLLBACK lần đối soát
        S-->>API: 500 nếu lỗi ngoài dự kiến
        API-->>UI: error.code và message
    else [Ghi thành công hoặc không còn dòng cần chuyển]
        P->>DB: COMMIT trạng thái và thông báo
        P-->>S: Số dòng thực sự chuyển
        S->>P: Đọc trang đề nghị của actor
        P-->>S: items, page, limit, total
        S-->>API: Trang kết quả
        API-->>UI: 200 data, hai lượt GET hợp lệ đều thành công
    end
    deactivate P
    deactivate S
    deactivate API
    UI-->>-U: Hiển thị trạng thái mới, không nhân đôi thông báo
```

V2 bỏ lỗi 409 chỉ vì dòng hết hạn đã được luồng khác xử lý. Transaction đối soát độc lập vẫn rollback khi ghi thông báo lỗi, không có tác vụ chạy nền khi không truy cập.

#### Hình 21.6 - sd Chỉnh sửa thỏa thuận còn chờ [TV7]

```mermaid
sequenceDiagram
    autonumber
    actor B as Thành viên gửi đề nghị
    participant UI as "edit:EditOfferModal"
    participant API as "api:ExchangeEditRouteHandler"
    participant S as "service:ExchangeService"
    participant P as "prisma:PrismaClient"
    participant DB as "db:SQLite"
    B->>+UI: Chỉnh tiền bù hoặc lời nhắn và lưu
    UI->>UI: Validate tại chỗ và chặn gửi lặp
    UI->>+API: PATCH /api/exchange-offers/{id}
    API->>API: assertSameOrigin, requireUser, assertExchangeMember
    API->>S: parseExchangeOfferChanges
    S-->>API: Dữ liệu đã chuẩn hóa hoặc lỗi 400
    alt [Phiên, nguồn hoặc dữ liệu không hợp lệ]
        API-->>UI: 400, 401 hoặc 403
    else [Request hợp lệ]
        API->>+S: editExchangeOffer với proposer từ phiên
        S->>S: Đối soát hạn riêng, rồi chờ runExchangeWrite
        S->>+P: $transaction và đọc offer cùng hai máy
        P->>+DB: Đọc quyền, trạng thái, createdAt và updatedAt
        DB-->>-P: Dữ liệu hiện hành
        P-->>S: Offer, hai máy và Transaction nguồn nếu có
        alt [Không tồn tại, sai người, hết hạn hoặc máy không hợp lệ]
            S->>P: Rollback callback chỉnh sửa
            S-->>API: 403, 404 hoặc 409 theo nguyên nhân
        else [Đủ điều kiện chỉnh sửa]
            alt [Nội dung đã giống bản hiện tại]
                S-->>API: DTO hiện tại, không thông báo mới
            else [Có thay đổi nội dung]
                S->>P: updateMany id, proposer, PENDING, hạn và updatedAt cũ
                P->>DB: Chỉ cập nhật cashTopUp hoặc message được gửi
                DB-->>P: Số dòng cập nhật
                S->>P: Nếu count bằng 1, thử ghi thông báo cho receiver cùng tx
                alt [count khác 1 hoặc helper thông báo thất bại]
                    P->>DB: ROLLBACK chỉnh sửa và thông báo
                    S-->>API: 409 hoặc 500
                else [Cập nhật một dòng và thông báo thành công]
                    P->>DB: Ghi Notification, COMMIT và đọc DTO
                    S-->>API: DTO mới, createdAt giữ nguyên
                end
            end
        end
        deactivate P
        deactivate S
        API-->>UI: 200 data hoặc error.code và message
    end
    deactivate API
    UI-->>-B: Cập nhật thẻ, lỗi giữ trong modal, không tự gia hạn đề nghị
```

Chỉnh sửa là quyền của proposer, không phải quyền sửa trực tiếp đề nghị của người nhận. Lỗi thông báo rollback cùng thay đổi, đối soát hết hạn là transaction độc lập trước đó.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

#### Hình 21.7 - stm ExchangeOffer [TV7]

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
