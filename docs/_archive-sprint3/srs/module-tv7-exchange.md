# SRS — Module Đề nghị Trao đổi thiết bị (TV7)

- **Phiên bản:** 3.1
- **Sprint:** 3 · Đồng bộ đặc tả UC-21/UC-22 và nghiệp vụ đã tích hợp
- **Phụ trách:** TV7 — BA/Designer luồng Trao đổi

## 1. Mục tiêu

Đặc tả luồng người dùng B đem thiết bị Y của mình đề nghị đổi lấy
thiết bị X của người dùng A, có thể kèm tiền bù cashTopUp.

Phạm vi gồm gửi, xem, chấp nhận, từ chối, hủy và đối soát đề nghị quá hạn trên API và giao diện. B là proposer sở hữu Y; A là receiver sở hữu X. Cả hai là thành viên `USER` hoặc `SELLER` tương thích ngược, có tài khoản `ACTIVE`; `ADMIN` không tham gia trao đổi.

Bộ hồ sơ chi tiết gồm [UC-21: Gửi và hủy đề nghị](../01-phantich/use-cases/UC-21-gui-va-huy-de-nghi-trao-doi/dac-ta.md), [UC-22: Chấp nhận và từ chối](../01-phantich/use-cases/UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/dac-ta.md) và [hợp đồng API TV7](../02-thietke/_api-tv7-exchange.md).

## 2. Actor liên quan

| Actor | Vai trò |
|---|---|
| Người đề nghị B | Sở hữu Y, gửi hoặc hủy đề nghị |
| Người nhận A | Sở hữu X, chấp nhận hoặc từ chối đề nghị |

## 3. Use Case

Các mã UC-EXC dưới đây định danh từng thao tác trong SRS. Hồ sơ ba giai đoạn dùng UC-21/UC-22 theo bảng ánh xạ:

| Thao tác trong SRS | Use Case của hồ sơ nộp | Phạm vi |
|---|---|---|
| UC-EXC-01 | UC-21 | Gửi đề nghị; kiểm tra cặp hai chiều và hạn mức |
| UC-EXC-04 | UC-21 | Xem/hủy đề nghị; đối soát hết hạn khi truy cập |
| UC-EXC-02 | UC-22 | Chấp nhận, giữ chỗ hai máy và tạo giao dịch |
| UC-EXC-03 | UC-22 | Từ chối đề nghị còn hiệu lực |

Mọi thao tác kiểm tra lại phiên và tài khoản trên server. API ghi kiểm tra Same-Origin; thiếu phiên trả `401`, tài khoản bị khóa, `ADMIN` hoặc sai quyền trả `403`. Trước nghiệp vụ, đối soát các đề nghị quá hạn có người gọi tham gia trong transaction riêng. Khi thao tác sau đó thất bại, kết quả tự hủy đã commit vẫn được giữ.

### UC-EXC-01 — Gửi đề nghị trao đổi

| Mục | Nội dung |
|---|---|
| Mã UC | UC-EXC-01 |
| Tên UC | Gửi đề nghị trao đổi |
| Tác nhân chính | Người đề nghị B |
| Tác nhân phụ | Không có |
| Mô tả ngắn | B chọn thiết bị Y của mình để đề nghị đổi lấy X của A. |
| Tiền điều kiện | B là thành viên ACTIVE; X/Y khác nhau và đều ACTIVE, X thuộc A và bật nhận trao đổi, Y thuộc B; chưa có cặp PENDING ở cả hai chiều và Y có dưới 5 đề nghị PENDING. |
| Hậu điều kiện thành công | Tạo đề nghị PENDING và một thông báo cho A trong cùng transaction. Hai tin giữ nguyên trạng thái. |
| Hậu điều kiện thất bại | Không tạo đề nghị hoặc thông báo từ thao tác gửi; đối soát hết hạn đã commit trước đó vẫn giữ. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | B | Mở modal Đề nghị trao đổi tại trang chi tiết X. |
| 2 | Hệ thống | Tải các tin ACTIVE thuộc B để chọn Y. |
| 3 | B | Chọn Y, nhập tiền bù và lời nhắn tùy chọn rồi gửi đề nghị. |
| 4 | Hệ thống | Xác thực phiên, đọc X và Y, kiểm tra các điều kiện tại mục 6.2. |
| 5 | Hệ thống | Trong cùng transaction, tạo ExchangeOffer PENDING và thông báo RECEIVED cho A; commit rồi trả HTTP 201. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 2a | Hệ thống | Trả 401 nếu chưa đăng nhập. |
| 4a | Hệ thống | Trả 400 khi dữ liệu không hợp lệ, gồm trường hợp X và Y trùng ID hoặc tiền bù sai. |
| 4b | Hệ thống | Trả 403 khi B tự đổi tin của mình hoặc chọn Y của người khác. |
| 4c | Hệ thống | Trả 404 nếu không tìm thấy X hoặc Y. |
| 4d | Hệ thống | Trả 409 khi X/Y không ACTIVE, X không nhận đổi, trùng cặp PENDING ở một trong hai chiều, Y đã có 5 đề nghị PENDING hoặc xảy ra tranh chấp ghi. |
| 5a | Hệ thống | Lỗi thông báo ngoài dự kiến trả 500; rollback cả đề nghị và thông báo trong transaction gửi. |

### UC-EXC-02 — Chấp nhận đề nghị trao đổi

| Mục | Nội dung |
|---|---|
| Mã UC | UC-EXC-02 |
| Tên UC | Chấp nhận đề nghị trao đổi |
| Tác nhân chính | Người nhận A |
| Tác nhân phụ | Không có |
| Mô tả ngắn | A chấp nhận đề nghị để mở giao dịch trao đổi hai thiết bị. |
| Tiền điều kiện | A là thành viên ACTIVE, là receiver và vẫn sở hữu X; B còn sở hữu Y. Đề nghị PENDING chưa đủ 7 ngày, chưa có Transaction nguồn; X/Y khác nhau, ACTIVE, X nhận đổi. |
| Hậu điều kiện thành công | Đề nghị ACCEPTED, cả hai tin IN_TRANSACTION và có một giao dịch EXCHANGE ở trạng thái IN_PROGRESS. Các đề nghị và yêu cầu mua cạnh tranh đang PENDING chuyển sang REJECTED. |
| Hậu điều kiện thất bại | Không lưu một phần thay đổi trong transaction chấp nhận; kết quả đối soát hết hạn đã commit trước đó vẫn giữ. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | A | Chọn Chấp nhận ở tab Đã nhận và xác nhận thao tác. |
| 2 | Hệ thống | Xác thực phiên. Trong một transaction, đọc lại đề nghị và hai tin, kiểm tra quyền và điều kiện hiện tại. |
| 3 | Hệ thống | Khóa có điều kiện cả hai tin từ ACTIVE sang IN_TRANSACTION, mỗi tin phải cập nhật đúng một bản ghi. |
| 4 | Hệ thống | Cập nhật có điều kiện đề nghị từ PENDING sang ACCEPTED. |
| 5 | Hệ thống | Từ chối các ExchangeOffer PENDING khác có X hoặc Y ở bất kỳ phía nào và các PurchaseRequest PENDING cho X hoặc Y. |
| 6 | Hệ thống | Tạo Transaction EXCHANGE IN_PROGRESS: listingId=X, secondaryListingId=Y, exchangeOfferId=đề nghị, buyerId=B, sellerId=A. Ghi thông báo chấp nhận và thông báo cho từng đơn cạnh tranh bị từ chối trong cùng transaction; commit rồi trả HTTP 200. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 2a | Hệ thống | Trả 401 nếu thiếu phiên, 404 nếu đề nghị không tồn tại, 403 nếu sai người nhận hoặc A không còn sở hữu X. |
| 2b | Hệ thống | Trả 409 nếu đề nghị đã xử lý/hết hạn, đã có Transaction hoặc hai tin không còn đủ điều kiện. Đề nghị đã tự hủy do hết hạn giữ CANCELLED. |
| 3a | Hệ thống | Trả 409 và rollback nếu một tin vừa mất trạng thái ACTIVE hoặc đề nghị vừa được xử lý. |
| 5a | Hệ thống | Rollback toàn bộ thay đổi nếu thao tác ghi trong transaction thất bại. |

### UC-EXC-03 — Từ chối đề nghị

| Mục | Nội dung |
|---|---|
| Mã UC | UC-EXC-03 |
| Tên UC | Từ chối đề nghị |
| Tác nhân chính | Người nhận A |
| Tác nhân phụ | Không có |
| Tiền điều kiện | A là thành viên ACTIVE và receiver; đề nghị PENDING chưa hết hạn. Không yêu cầu X/Y còn ACTIVE hoặc còn nhận trao đổi. |
| Hậu điều kiện thành công | Đề nghị REJECTED và một thông báo cho B trong cùng transaction; hai tin giữ nguyên, không tạo giao dịch. |
| Hậu điều kiện thất bại | Transaction từ chối rollback, hai tin giữ nguyên; đối soát đã commit trước đó vẫn giữ. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | A | Chọn Từ chối ở tab Đã nhận và xác nhận thao tác. |
| 2 | Hệ thống | Xác thực phiên, tìm đề nghị và kiểm tra quyền người nhận. |
| 3 | Hệ thống | Cập nhật id+PENDING sang REJECTED, count=1, ghi thông báo cho B trong cùng transaction rồi trả HTTP 200. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 2a | Hệ thống | Trả 401 nếu thiếu phiên, 404 nếu không tìm thấy đề nghị, 403 nếu sai người nhận. |
| 3a | Hệ thống | Trả 409 nếu đề nghị đã được xử lý/hết hạn hoặc cập nhật tranh chấp; lỗi helper thông báo ngoài dự kiến trả 500 và rollback transaction thao tác. |

### UC-EXC-04 — Hủy đề nghị

| Mục | Nội dung |
|---|---|
| Mã UC | UC-EXC-04 |
| Tên UC | Hủy đề nghị |
| Tác nhân chính | Người đề nghị B |
| Tác nhân phụ | Không có |
| Tiền điều kiện | B là thành viên ACTIVE và proposer; đề nghị PENDING chưa hết hạn. Không yêu cầu X/Y còn ACTIVE hoặc X còn nhận trao đổi. |
| Hậu điều kiện thành công | Đề nghị CANCELLED và một thông báo cho A trong cùng transaction; hai tin giữ nguyên, không tạo giao dịch. |
| Hậu điều kiện thất bại | Transaction hủy rollback, hai tin giữ nguyên; đối soát đã commit trước đó vẫn giữ. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | B | Chọn Hủy ở tab Đã gửi và xác nhận thao tác. |
| 2 | Hệ thống | Xác thực phiên, tìm đề nghị và kiểm tra quyền người gửi. |
| 3 | Hệ thống | Cập nhật id+PENDING sang CANCELLED, count=1, ghi thông báo cho A trong cùng transaction rồi trả HTTP 200. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 2a | Hệ thống | Trả 401 nếu thiếu phiên, 404 nếu không tìm thấy đề nghị, 403 nếu sai người gửi. |
| 3a | Hệ thống | Trả 409 nếu đề nghị đã được xử lý/hết hạn hoặc cập nhật tranh chấp; lỗi helper thông báo ngoài dự kiến trả 500 và rollback transaction thao tác. |


## 4. Yêu cầu chức năng

| Mã | Yêu cầu |
|---|---|
| FR-7.01 | Chặn dùng cùng một tin cho cả X và Y |
| FR-7.02 | Chặn đề nghị trao đổi tin của chính mình |
| FR-7.03 | Kiểm tra Y thuộc sở hữu người đề nghị |
| FR-7.04 | Kiểm tra X/Y ACTIVE khi tạo hoặc chấp nhận; không áp điều kiện này lên hủy/từ chối |
| FR-7.05 | Kiểm tra X bật allowExchange khi tạo hoặc chấp nhận |
| FR-7.06 | Chặn đề nghị PENDING trùng cặp ở cả hai chiều X/Y và Y/X |
| FR-7.07 | Tiền bù là số nguyên VND trong 0..2147483647, theo chiều B trả A |
| FR-7.08 | Mỗi offeredListingId có tối đa 5 đề nghị PENDING; đếm và tạo trong cùng transaction |
| FR-7.09 | Đối soát PENDING đủ 7 ngày từ createdAt thành CANCELLED khi người tham gia truy cập; báo hai bên |
| FR-7.10 | Chỉ thành viên ACTIVE tham gia; kiểm tra quyền theo phiên, chặn ADMIN ở cả API đọc và ghi |
| FR-7.11 | Request ghi UI giới hạn chờ 15 giây; nhả nút, giữ dữ liệu khi hộp còn mở và nhắc kiểm tra danh sách |
| FR-7.12 | Thao tác nghiệp vụ và thông báo cùng transaction; chấp nhận khóa hai tin, từ chối cạnh tranh và tạo tối đa một Transaction |

### 4.1 API

| Endpoint | Đầu vào và quyền | Kết quả |
|---|---|---|
| `GET /api/exchange-offers` | Phiên đăng nhập, `box=sent\|received\|all` (mặc định `sent`), `page`, `limit`. Tùy chọn `includeOwn=true`. | HTTP 200 với `data.items`, `page`, `limit`, `total`. Khi yêu cầu `includeOwn`, trả thêm `offers` và `ownListings` gồm các tin ACTIVE của người dùng. Chỉ trả đề nghị thuộc hộp của người dùng hiện tại. |
| `POST /api/exchange-offers` | Phiên của B và JSON gồm `targetListingId`, `offeredListingId`, `cashTopUp` (mặc định 0), và trường tùy chọn message (tối đa 500 ký tự sau khi bỏ khoảng trắng đầu cuối). | HTTP 201 với đề nghị PENDING. Danh tính B lấy từ phiên đăng nhập. |
| `POST /api/exchange-offers/[id]/accept` | ID đề nghị, phiên của A, đề nghị còn PENDING. | HTTP 200 với giao dịch EXCHANGE vừa tạo. |
| `POST /api/exchange-offers/[id]/reject` | ID đề nghị, phiên của A, đề nghị còn PENDING. | HTTP 200 với đề nghị REJECTED. |
| `POST /api/exchange-offers/[id]/cancel` | ID đề nghị, phiên của B, đề nghị còn PENDING. | HTTP 200 với đề nghị CANCELLED. |

`POST` là hợp đồng chính cho accept/reject/cancel; `PATCH` là alias dùng chung handler, quyền và kết quả. Các thao tác ghi kiểm tra cùng nguồn bằng `assertSameOrigin`. Thành công trả `{ data: ... }`, lỗi trả `{ error: { code, message } }`; phản hồi có `Cache-Control: no-store`.

Trước danh sách, tạo và xử lý đề nghị, service đối soát hạn theo người gọi. Vì vậy GET có thể commit kết quả tự hủy và thông báo trong transaction riêng. Hợp đồng, DTO, mã lỗi và phân trang chi tiết nằm trong [phần API TV7](../02-thietke/_api-tv7-exchange.md).

### 4.2 Giao diện

- Modal ở Slot 2 trên `/listings/[id]` hiển thị X, cho B chọn Y trong các tin ACTIVE của mình, nhập tiền bù và gửi đề nghị.
- `/exchanges` có các tab **Tất cả**, **Đã gửi**, **Đã nhận**, hiển thị X/Y, tiền bù và trạng thái. Bộ chọn máy mục tiêu gợi ý tối đa 50 tin ACTIVE nhận đổi của người khác; `/exchange` dùng cùng trang.
- Với đề nghị PENDING, người nhận thấy Chấp nhận và Từ chối, người gửi thấy Hủy. Các thao tác này có bước xác nhận; backend kiểm tra lại quyền, hạn và trạng thái.
- Khóa nút khi đang gửi; request ghi dùng timeout 15 giây. Khi lỗi mạng hoặc timeout, nhả nút, giữ nội dung khi hộp còn mở và hướng dẫn kiểm tra danh sách trước khi gửi lại. Timeout ở client không chứng minh server chưa commit.
- Sau chấp nhận, liên kết `/transactions` đưa hai bên sang phân hệ TV6 để xác nhận, hủy hoặc xử lý giao dịch.


## 5. Yêu cầu phi chức năng

- TypeScript strict; không dùng any.
- Không thêm dependency.
- Hàm validate không truy cập DB hoặc thay đổi dữ liệu đầu vào.
- Dùng constants và helper có sẵn trong src/lib.
- Biến và hàm đặt tên tiếng Anh theo camelCase.
- Kiểu dữ liệu đặt tên theo PascalCase.
- Comment và thông báo nghiệp vụ viết bằng tiếng Việt.
- Test hàm validation thuần không truy cập SQLite; test API/service dùng fixture CSDL riêng và dọn theo ID.

## 6. Ràng buộc dữ liệu & trạng thái

### 6.1 Dữ liệu đầu vào của hàm validate

| Trường | Ý nghĩa |
|---|---|
| proposerId | ID người đề nghị, lấy từ phiên đăng nhập |
| targetListing | Thiết bị X, lấy từ dữ liệu backend |
| offeredListing | Thiết bị Y, lấy từ dữ liệu backend |
| cashTopUp | Tiền bù, đơn vị VND |
| hasPendingOffer | Có đề nghị PENDING cho X/Y hoặc Y/X; service truy vấn cả hai chiều |

Hàm validate nhận dữ liệu đã được backend kiểm tra kiểu và đọc từ DB.
Xác thực phiên đăng nhập, kiểm tra tin tồn tại và truy vấn đề nghị trùng
thuộc trách nhiệm của lớp gọi hàm.

Không lấy proposerId hoặc thông tin sở hữu trực tiếp từ dữ liệu client
để quyết định quyền.

### 6.2 Quy tắc nghiệp vụ

1. Khi tạo, X/Y là hai tin khác nhau, ACTIVE; X thuộc A, Y thuộc B và A khác B.
2. Chỉ X bắt buộc bật `allowExchange`; Y có thể không bật nhận đổi.
3. Không được có đề nghị PENDING cho cặp thiết bị ở bất kỳ chiều nào: `(target=X,offered=Y)` và `(target=Y,offered=X)`.
4. Mỗi `offeredListingId` có tối đa 5 đề nghị PENDING. Đếm và tạo trong cùng transaction để kiểm soát gửi đồng thời.
5. `cashTopUp` là JSON number nguyên trong 0..2147483647, bỏ trống mặc định 0; không nhận số âm, số lẻ, chuỗi số hoặc null. Lời nhắn được trim, tối đa 500 ký tự, trắng hoặc bỏ trống thành null.
6. Tiền bù luôn theo chiều B trả A; giá niêm yết không tự tính khoản bù. Nếu B muốn nhận bù, hủy đề nghị cũ còn hiệu lực rồi nhờ A gửi ngược khi Y đã bật nhận đổi. Ứng dụng chỉ ghi nhận thỏa thuận, không thu hoặc chuyển tiền.
7. Đề nghị PENDING đủ `7 × 24 giờ` tính từ `createdAt` tự chuyển CANCELLED trong lần truy cập hợp lệ tiếp theo của proposer hoặc receiver. Đối soát chạy trước đọc danh sách/tạo/chấp nhận/từ chối/hủy; không có cron hay timer nền, không thêm trạng thái EXPIRED.
8. Đối soát chỉ tác động đề nghị có người gọi tham gia, ghi hai thông báo cùng transaction; đọc lại không phát lặp. Khi chưa có truy cập, DB có thể tạm còn PENDING quá hạn nhưng accept vẫn kiểm tra thời hạn và trả 409.
9. Khi chấp nhận, kiểm tra receiver còn sở hữu X, proposer còn sở hữu Y, X còn nhận đổi, X/Y ACTIVE, offer PENDING chưa hết hạn và chưa sinh Transaction. Hai cập nhật khóa tin và cập nhật offer đều có điều kiện, kiểm tra số dòng rồi commit cùng giao dịch và thông báo.
10. Khi từ chối/hủy, chỉ yêu cầu đúng receiver/proposer và offer PENDING chưa hết hạn; không yêu cầu tin ACTIVE, không sửa trạng thái tin hoặc tạo giao dịch. Sau ACCEPTED, việc hủy giao dịch thuộc TV6, không gọi cancel đề nghị để mở khóa máy.
11. Đối soát hết hạn có transaction riêng chạy trước nghiệp vụ. Nếu thao tác tiếp theo trả 409, kết quả CANCELLED đã commit vẫn giữ. Lỗi thông báo rollback transaction chứa lần ghi đó.

### 6.3 Trạng thái đề nghị

#### Hình 6.1 — Vòng đời đề nghị trao đổi [TV7]

```mermaid
stateDiagram-v2
    [*] --> PENDING : createExchangeOffer [hợp lệ, không trùng, còn suất] / ghi đề nghị và báo A
    PENDING --> ACCEPTED : acceptExchangeOffer [receiver, X/Y hợp lệ, chưa hết hạn] / khóa X/Y và tạo giao dịch
    PENDING --> REJECTED : updateExchangeOfferStatus [receiver, reject, chưa hết hạn] / báo B
    PENDING --> REJECTED : acceptExchangeOffer khác [cạnh tranh X hoặc Y] / báo proposer
    PENDING --> REJECTED : acceptPurchaseRequest [tin mua trùng X hoặc Y] / báo proposer
    PENDING --> CANCELLED : updateExchangeOfferStatus [proposer, cancel, chưa hết hạn] / báo A
    PENDING --> CANCELLED : reconcileExpiredExchangeOffers [đủ 7 ngày, người tham gia truy cập] / báo hai bên
    ACCEPTED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
```

ACCEPTED, REJECTED và CANCELLED là các trạng thái cuối của đề nghị.

### 6.4 Trạng thái hai thiết bị

#### Hình 6.2 — Trạng thái hai tin khi trao đổi [TV7]

```mermaid
stateDiagram-v2
    ACTIVE --> IN_TRANSACTION : acceptExchangeOffer [X/Y ACTIVE, offer hợp lệ] / giữ chỗ cả hai tin
    IN_TRANSACTION --> EXCHANGED : Hoàn tất giao dịch [đủ điều kiện xác nhận hoặc đối soát TV6] / ghi COMPLETED
    IN_TRANSACTION --> ACTIVE : Hủy giao dịch [đủ điều kiện nghiệp vụ TV6] / ghi CANCELLED
    EXCHANGED --> [*]
```

Sơ đồ trích đoạn áp dụng cho cả X và Y trong giao dịch EXCHANGE. Chi tiết xác nhận hai chiều, đối soát treo, tranh chấp và hủy nằm tại [UC-19](../01-phantich/use-cases/UC-19-xac-nhan-hoan-tat-giao-dich-2-chieu/dac-ta.md) và [UC-20](../01-phantich/use-cases/UC-20-huy-giao-dich-va-xu-ly-treo/dac-ta.md).

- TV7 xử lý chấp nhận đề nghị và khóa hai tin.
- TV6 xử lý hoàn tất hoặc hủy Transaction.
- ExchangeOffer vẫn ACCEPTED khi Transaction hoàn tất hoặc bị hủy.

### 6.5 Bất biến khi ghi dữ liệu

- Mỗi ExchangeOffer sinh tối đa một Transaction.
- Mỗi thiết bị tham gia tối đa một giao dịch đang thực hiện.
- Chuyển trạng thái đề nghị, khóa hai tin, tự từ chối các yêu cầu cạnh tranh và tạo Transaction
  phải nằm trong một prisma.$transaction.
- Thao tác cập nhật phải có điều kiện trạng thái hiện tại;
  kiểm tra số bản ghi cập nhật, rollback nếu không đúng.
- Từ chối hoặc hủy đề nghị không tự đưa tin về ACTIVE:
  tin có thể đã tham gia giao dịch khác.
- Điều kiện cập nhật và rollback trong transaction bảo vệ luồng chấp nhận khỏi việc khóa trùng thiết bị.
- Thông báo tên thiết bị, không đưa CUID vào nội dung hiển thị; mỗi đơn bị auto-reject có thông báo riêng cho proposer/buyer.
- Chấp nhận yêu cầu mua tại UC-18 cũng tự từ chối offer PENDING có tin mua ở phía target hoặc offered; thao tác thuộc TV6 và không tạo giao dịch EXCHANGE cho offer bị từ chối.

## 7. Sequence Diagram

### Hình 7.1 - sd Hợp đồng gửi và chấp nhận đề nghị [TV7]

```mermaid
sequenceDiagram
    autonumber
    actor B as Người đề nghị B
    actor A as Người nhận A
    participant E as ":Elade"
    B->>+E: Gửi Y đổi X, tiền bù và lời nhắn
    E->>E: Kiểm tra phiên, đối soát hạn và điều kiện tạo
    alt [Sai dữ liệu, sai quyền, trùng cặp hoặc đủ 5 đề nghị]
        E-->>B: 400, 401, 403, 404 hoặc 409 theo nguyên nhân
    else [Đề nghị hợp lệ và ghi thành công]
        E-->>B: 201, đề nghị PENDING, hai tin chưa bị khóa
        E-->>A: Có thông báo đề nghị mới với tên thiết bị
    else [Lỗi ghi ngoài dự kiến]
        E-->>B: 500, không ghi một phần đề nghị và thông báo
    end
    deactivate E
    opt [A chọn chấp nhận đề nghị đã nhận]
        A->>+E: Xác nhận chấp nhận đề nghị
        E->>E: Kiểm tra phiên, đối soát hạn, quyền và điều kiện X/Y
        alt [Thiếu phiên, sai quyền, không tồn tại hoặc xung đột]
            E-->>A: 401, 403, 404 hoặc 409 theo nguyên nhân
        else [Mọi điều kiện và phép ghi thành công]
            E-->>A: 200, Transaction EXCHANGE IN_PROGRESS, X/Y IN_TRANSACTION
            E-->>B: Thông báo chấp nhận, liên kết /transactions
            Note over A,B: Các đơn cạnh tranh PENDING được từ chối và thông báo cùng transaction
        else [Lỗi ghi ngoài dự kiến]
            E-->>A: 500, rollback transaction chấp nhận
        end
        deactivate E
    end
```

Đây là System Sequence Diagram ở mức phân tích: tác nhân tương tác với một hộp đen `:Elade`. Hai thao tác gửi/chấp nhận là các request độc lập, mỗi thao tác có đối soát trước và transaction nghiệp vụ riêng. Sơ đồ tuần tự thiết kế chi tiết được nhúng trong [UC-21](../01-phantich/use-cases/UC-21-gui-va-huy-de-nghi-trao-doi/dac-ta.md) và [UC-22](../01-phantich/use-cases/UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/dac-ta.md).

Giao nhận thiết bị và tiền bù diễn ra ngoài ứng dụng. Sau chấp nhận, hai bên dùng phân hệ Giao dịch của TV6 để xác nhận hoặc xử lý giao dịch; ACCEPTED của đề nghị không đồng nghĩa Transaction đã COMPLETED.

## 8. Tiêu chí chấp nhận

- [x] Đề nghị hợp lệ với tiền bù 0 hoặc số nguyên dương được chấp nhận.
- [x] Chặn hai tin trùng ID.
- [x] Chặn tự trao đổi tin của mình.
- [x] Chặn dùng thiết bị không thuộc người đề nghị.
- [x] Khi gửi/chấp nhận, chặn X/Y khác ACTIVE; hủy/từ chối giữ nguyên tin.
- [x] Chặn X không bật nhận trao đổi.
- [x] Không bắt buộc Y bật nhận trao đổi.
- [x] Chặn đề nghị PENDING trùng cặp cả hai chiều, giới hạn tối đa 5 đề nghị PENDING cho mỗi Y.
- [x] Đối soát đề nghị đủ 7 ngày khi người tham gia truy cập, tự hủy và báo hai bên, không phát lặp.
- [x] Chặn tiền âm, số lẻ, NaN, Infinity và vượt miền Prisma Int.
- [x] Không thay đổi dữ liệu đầu vào.
- [x] Có test tự động cho validation, API, hạn mức, hết hạn, tranh chấp và rollback; bằng chứng được liên kết tại mục 9.

- [x] API phân trang đúng hộp đã gửi hoặc đã nhận và giới hạn dữ liệu theo người dùng.
- [x] Chấp nhận khóa cả hai tin, tạo đúng một giao dịch và tự từ chối các yêu cầu cạnh tranh.
- [x] Rollback nếu một trong hai tin không thể khóa.
- [x] Từ chối và hủy đúng quyền, giữ nguyên trạng thái hai tin.
- [x] Modal chỉ nạp Y thuộc người gửi đang ACTIVE và giao diện hiển thị thao tác theo vai trò.

## 9. Truy vết

| Yêu cầu | File hiện thực | Test |
|---|---|---|
| FR-7.01 | src/features/exchange/validation.ts | Hai tin trùng ID |
| FR-7.02 | src/features/exchange/validation.ts | Tự trao đổi |
| FR-7.03 | src/features/exchange/validation.ts | Sai chủ sở hữu Y |
| FR-7.04 | src/features/exchange/validation.ts | Trạng thái X/Y |
| FR-7.05 | src/features/exchange/validation.ts | allowExchange |
| FR-7.06 | src/features/exchange/validation.ts | Đề nghị trùng |
| FR-7.07 | src/features/exchange/validation.ts | Tiền bù hợp lệ và không hợp lệ |
| FR-7.08 | src/features/exchange/service.ts | AC-21.1.5: giới hạn 5 và tạo đồng thời |
| FR-7.09 | src/features/exchange/service.ts | AC-21.3.1–AC-21.3.5: hết hạn, cô lập actor, rollback và chống lặp |
| FR-7.10 | src/app/api/exchange-offers/**; src/features/exchange/service.ts | AC-21.1.3, AC-22.1.3, AC-22.2.3: phiên, role và quyền |
| FR-7.11 | src/features/exchange/components/** | AC-21.1.4, AC-21.2.4, AC-22.1.4, AC-22.2.4: timeout và giữ dữ liệu |
| FR-7.12 | src/features/exchange/service.ts | AC-22.1.1, AC-22.1.3, AC-22.1.5: khóa nguyên tử, thông báo và rollback |

Xem [test UC-21](../03-kiemthu/use-cases/UC-21-gui-va-huy-de-nghi-trao-doi/test-cases.md), [test UC-22](../03-kiemthu/use-cases/UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/test-cases.md) và [tests/exchange.test.ts](../../tests/exchange.test.ts) để đối chiếu yêu cầu với bằng chứng. [Spec F07](../specs/007-exchange/spec.md) giữ ánh xạ các mã TC-F07 kế thừa. Test render chỉ kiểm tra nội dung tĩnh; kết quả tương tác UI được ghi riêng trong hồ sơ kiểm thử.

## 10. Thông báo vòng đời trao đổi và tích hợp Sprint 3

UC-F07-04 trong [spec F07](../specs/007-exchange/spec.md) bổ sung thông báo theo hợp đồng chung của Sprint 3.

| Sự kiện | Người nhận | Loại thông báo | Link nội bộ |
|---|---|---|---|
| B gửi đề nghị | A, chủ X | EXCHANGE_OFFER_RECEIVED | /exchanges |
| A chấp nhận | B, người gửi | EXCHANGE_OFFER_ACCEPTED | /transactions |
| A từ chối | B, người gửi | EXCHANGE_OFFER_REJECTED | /exchanges |
| B hủy | A, người nhận | EXCHANGE_OFFER_CANCELLED | /exchanges |
| Đối soát đề nghị đủ 7 ngày | A và B | EXCHANGE_OFFER_CANCELLED | /exchanges |
| Auto-reject đề nghị PENDING cạnh tranh trên X/Y | Proposer của từng đề nghị bị từ chối | EXCHANGE_OFFER_REJECTED | /exchanges |
| Auto-reject yêu cầu mua PENDING trên X/Y | Buyer của từng yêu cầu bị từ chối | PURCHASE_REQUEST_REJECTED | /buyer/requests |

Helper thông báo nhận `tx` hiện tại để ghi cùng trạng thái và giao dịch. Lỗi helper làm rollback cả thao tác. Mỗi yêu cầu bị từ chối có một thông báo riêng; đề nghị không liên quan, trạng thái cuối và thao tác thất bại giữ nguyên thông báo.

SD-07, SD-09 và SD-10 trong [bộ Sequence Diagram](../diagrams/sequence-diagram.md) mô tả giao tiếp giữa trao đổi, thông báo và upload/gallery. Hợp đồng tích hợp nằm trong [tài liệu API tổng hợp](../02-thietke/04-hop-dong-api.md); TV7 phụ trách phát thông báo trao đổi, TV5 cung cấp API đọc/đánh dấu và TV4 cung cấp chuông. Kết quả kiểm chứng và trạng thái từng ca được theo dõi trong hai bảng test tại mục 9.
