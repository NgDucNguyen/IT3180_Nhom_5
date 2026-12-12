# SRS — Module Đề nghị Trao đổi thiết bị (TV7)

- **Phiên bản:** 2.0
- **Sprint:** 2 · Rà soát tài liệu Sprint 3
- **Phụ trách:** TV7 — BA/Designer luồng Trao đổi

## 1. Mục tiêu

Đặc tả luồng người dùng B đem thiết bị Y của mình đề nghị đổi lấy
thiết bị X của người dùng A, có thể kèm tiền bù cashTopUp.

Phạm vi gồm gửi, xem, chấp nhận, từ chối và hủy đề nghị trao đổi trên API và giao diện.

## 2. Actor liên quan

| Actor | Vai trò |
|---|---|
| Người đề nghị B | Sở hữu Y, gửi hoặc hủy đề nghị |
| Người nhận A | Sở hữu X, chấp nhận hoặc từ chối đề nghị |

## 3. Use Case

### UC-EXC-01 — Gửi đề nghị trao đổi

| Mục | Nội dung |
|---|---|
| Mã UC | UC-EXC-01 |
| Tên UC | Gửi đề nghị trao đổi |
| Tác nhân chính | Người đề nghị B |
| Tác nhân phụ | Không có |
| Mô tả ngắn | B chọn thiết bị Y của mình để đề nghị đổi lấy X của A. |
| Tiền điều kiện | B đã đăng nhập. X còn ACTIVE và bật nhận trao đổi. |
| Hậu điều kiện thành công | Tạo đề nghị PENDING. Hai tin giữ nguyên trạng thái. |
| Hậu điều kiện thất bại | Không tạo đề nghị. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | B | Mở modal Đề nghị trao đổi tại trang chi tiết X. |
| 2 | Hệ thống | Tải các tin ACTIVE thuộc B để chọn Y. |
| 3 | B | Chọn Y, nhập tiền bù rồi gửi đề nghị. |
| 4 | Hệ thống | Xác thực phiên, đọc X và Y, kiểm tra các điều kiện tại mục 6.2. |
| 5 | Hệ thống | Tạo ExchangeOffer PENDING và trả HTTP 201. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 2a | Hệ thống | Trả 401 nếu chưa đăng nhập. |
| 4a | Hệ thống | Trả 400 khi dữ liệu không hợp lệ, gồm trường hợp X và Y trùng ID hoặc tiền bù sai. |
| 4b | Hệ thống | Trả 403 khi B tự đổi tin của mình hoặc chọn Y của người khác. |
| 4c | Hệ thống | Trả 404 nếu không tìm thấy X hoặc Y. |
| 4d | Hệ thống | Trả 409 khi X hoặc Y không còn ACTIVE, X không nhận trao đổi hoặc có đề nghị PENDING trùng cặp. |

### UC-EXC-02 — Chấp nhận đề nghị trao đổi

| Mục | Nội dung |
|---|---|
| Mã UC | UC-EXC-02 |
| Tên UC | Chấp nhận đề nghị trao đổi |
| Tác nhân chính | Người nhận A |
| Tác nhân phụ | Không có |
| Mô tả ngắn | A chấp nhận đề nghị để mở giao dịch trao đổi hai thiết bị. |
| Tiền điều kiện | A đã đăng nhập, là người nhận và vẫn sở hữu X. Đề nghị còn PENDING, X và Y còn đủ điều kiện. |
| Hậu điều kiện thành công | Đề nghị ACCEPTED, cả hai tin IN_TRANSACTION và có một giao dịch EXCHANGE ở trạng thái IN_PROGRESS. Các đề nghị và yêu cầu mua cạnh tranh đang PENDING chuyển sang REJECTED. |
| Hậu điều kiện thất bại | Không lưu một phần thay đổi. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | A | Chọn Chấp nhận ở tab Đã nhận và xác nhận thao tác. |
| 2 | Hệ thống | Xác thực phiên. Trong một transaction, đọc lại đề nghị và hai tin, kiểm tra quyền và điều kiện hiện tại. |
| 3 | Hệ thống | Khóa có điều kiện cả hai tin từ ACTIVE sang IN_TRANSACTION, mỗi tin phải cập nhật đúng một bản ghi. |
| 4 | Hệ thống | Cập nhật có điều kiện đề nghị từ PENDING sang ACCEPTED. |
| 5 | Hệ thống | Từ chối các ExchangeOffer PENDING khác có X hoặc Y ở bất kỳ phía nào và các PurchaseRequest PENDING cho X hoặc Y. |
| 6 | Hệ thống | Tạo Transaction EXCHANGE với listingId là X, secondaryListingId là Y và exchangeOfferId là ID đề nghị. Commit và trả HTTP 200. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 2a | Hệ thống | Trả 401 nếu thiếu phiên, 404 nếu đề nghị không tồn tại, 403 nếu sai người nhận hoặc A không còn sở hữu X. |
| 2b | Hệ thống | Trả 409 nếu đề nghị đã xử lý, đã có giao dịch hoặc hai tin không còn đủ điều kiện. |
| 3a | Hệ thống | Trả 409 và rollback nếu một tin vừa mất trạng thái ACTIVE hoặc đề nghị vừa được xử lý. |
| 5a | Hệ thống | Rollback toàn bộ thay đổi nếu thao tác ghi trong transaction thất bại. |

### UC-EXC-03 — Từ chối đề nghị

| Mục | Nội dung |
|---|---|
| Mã UC | UC-EXC-03 |
| Tên UC | Từ chối đề nghị |
| Tác nhân chính | Người nhận A |
| Tác nhân phụ | Không có |
| Tiền điều kiện | A đã đăng nhập, là người nhận và đề nghị còn PENDING. |
| Hậu điều kiện thành công | Đề nghị REJECTED. Hai tin giữ nguyên trạng thái và không phát sinh giao dịch. |
| Hậu điều kiện thất bại | Đề nghị và hai tin giữ nguyên trạng thái. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | A | Chọn Từ chối ở tab Đã nhận và xác nhận thao tác. |
| 2 | Hệ thống | Xác thực phiên, tìm đề nghị và kiểm tra quyền người nhận. |
| 3 | Hệ thống | Cập nhật có điều kiện từ PENDING sang REJECTED rồi trả HTTP 200. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 2a | Hệ thống | Trả 401 nếu thiếu phiên, 404 nếu không tìm thấy đề nghị, 403 nếu sai người nhận. |
| 3a | Hệ thống | Trả 409 nếu đề nghị đã được xử lý. |

### UC-EXC-04 — Hủy đề nghị

| Mục | Nội dung |
|---|---|
| Mã UC | UC-EXC-04 |
| Tên UC | Hủy đề nghị |
| Tác nhân chính | Người đề nghị B |
| Tác nhân phụ | Không có |
| Tiền điều kiện | B đã đăng nhập, là người gửi và đề nghị còn PENDING. |
| Hậu điều kiện thành công | Đề nghị CANCELLED. Hai tin giữ nguyên trạng thái và không phát sinh giao dịch. |
| Hậu điều kiện thất bại | Đề nghị và hai tin giữ nguyên trạng thái. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 1 | B | Chọn Hủy ở tab Đã gửi và xác nhận thao tác. |
| 2 | Hệ thống | Xác thực phiên, tìm đề nghị và kiểm tra quyền người gửi. |
| 3 | Hệ thống | Cập nhật có điều kiện từ PENDING sang CANCELLED rồi trả HTTP 200. |

| STT | Thực hiện bởi | Hành động |
|---|---|---|
| 2a | Hệ thống | Trả 401 nếu thiếu phiên, 404 nếu không tìm thấy đề nghị, 403 nếu sai người gửi. |
| 3a | Hệ thống | Trả 409 nếu đề nghị đã được xử lý. |


## 4. Yêu cầu chức năng

| Mã | Yêu cầu |
|---|---|
| FR-7.01 | Chặn dùng cùng một tin cho cả X và Y |
| FR-7.02 | Chặn đề nghị trao đổi tin của chính mình |
| FR-7.03 | Kiểm tra Y thuộc sở hữu người đề nghị |
| FR-7.04 | Kiểm tra cả X và Y đều ACTIVE |
| FR-7.05 | Kiểm tra X bật allowExchange |
| FR-7.06 | Chặn đề nghị PENDING trùng cặp X, Y |
| FR-7.07 | Kiểm tra tiền bù là số nguyên VND không âm |

### 4.1 API

| Endpoint | Đầu vào và quyền | Kết quả |
|---|---|---|
| `GET /api/exchange-offers` | Phiên đăng nhập, `box=sent\|received\|all` (mặc định `sent`), `page`, `limit`. Tùy chọn `includeOwn=true`. | HTTP 200 với `data.items`, `page`, `limit`, `total`. Khi yêu cầu `includeOwn`, trả thêm `offers` và `ownListings` gồm các tin ACTIVE của người dùng. Chỉ trả đề nghị thuộc hộp của người dùng hiện tại. |
| `POST /api/exchange-offers` | Phiên của B và JSON gồm `targetListingId`, `offeredListingId`, `cashTopUp` (mặc định 0), và trường tùy chọn message (tối đa 500 ký tự sau khi bỏ khoảng trắng đầu cuối). | HTTP 201 với đề nghị PENDING. Danh tính B lấy từ phiên đăng nhập. |
| `PATCH /api/exchange-offers/[id]/accept` | ID đề nghị, phiên của A, đề nghị còn PENDING. | HTTP 200 với giao dịch EXCHANGE vừa tạo. |
| `PATCH /api/exchange-offers/[id]/reject` | ID đề nghị, phiên của A, đề nghị còn PENDING. | HTTP 200 với đề nghị REJECTED. |
| `PATCH /api/exchange-offers/[id]/cancel` | ID đề nghị, phiên của B, đề nghị còn PENDING. | HTTP 200 với đề nghị CANCELLED. |

Ba endpoint accept, reject và cancel cũng nhận POST qua cùng handler. Các thao tác ghi kiểm tra cùng nguồn bằng `assertSameOrigin`. Phản hồi lỗi dùng `{ error: { code, message } }`.

### 4.2 Giao diện

- Modal ở Slot 2 trên `/listings/[id]` hiển thị X, cho B chọn Y trong các tin ACTIVE của mình, nhập tiền bù và gửi đề nghị.
- `/exchanges` có hai tab **Đã gửi** và **Đã nhận**, hiển thị X, Y, tiền bù và trạng thái. `/exchange` dùng cùng giao diện.
- Với đề nghị PENDING, người nhận thấy Chấp nhận và Từ chối, người gửi thấy Hủy. Các thao tác này có bước xác nhận.


## 5. Yêu cầu phi chức năng

- TypeScript strict; không dùng any.
- Không thêm dependency.
- Hàm validate không truy cập DB hoặc thay đổi dữ liệu đầu vào.
- Dùng constants và helper có sẵn trong src/lib.
- Biến và hàm đặt tên tiếng Anh theo camelCase.
- Kiểu dữ liệu đặt tên theo PascalCase.
- Comment và thông báo nghiệp vụ viết bằng tiếng Việt.
- Unit test không phụ thuộc dữ liệu SQLite.

## 6. Ràng buộc dữ liệu & trạng thái

### 6.1 Dữ liệu đầu vào của hàm validate

| Trường | Ý nghĩa |
|---|---|
| proposerId | ID người đề nghị, lấy từ phiên đăng nhập |
| targetListing | Thiết bị X, lấy từ dữ liệu backend |
| offeredListing | Thiết bị Y, lấy từ dữ liệu backend |
| cashTopUp | Tiền bù, đơn vị VND |
| hasPendingOffer | Có đề nghị PENDING cùng cặp X, Y hay không |

Hàm validate nhận dữ liệu đã được backend kiểm tra kiểu và đọc từ DB.
Xác thực phiên đăng nhập, kiểm tra tin tồn tại và truy vấn đề nghị trùng
thuộc trách nhiệm của lớp gọi hàm.

Không lấy proposerId hoặc thông tin sở hữu trực tiếp từ dữ liệu client
để quyết định quyền.

### 6.2 Quy tắc nghiệp vụ

1. targetListing.id khác offeredListing.id.
2. targetListing.sellerId khác proposerId.
3. offeredListing.sellerId bằng proposerId.
4. Cả hai tin phải ACTIVE.
5. Chỉ X bắt buộc bật allowExchange.
6. Không tồn tại đề nghị PENDING cho cùng cặp có hướng
   (targetListingId, offeredListingId).
7. cashTopUp là số nguyên từ 0 đến 2.147.483.647,
   phù hợp kiểu Prisma Int.

Quy ước của đặc tả: cashTopUp là khoản B bù thêm cho A.
Giá trị 0 biểu thị trao đổi ngang. Hệ thống chỉ ghi nhận số tiền,
không xử lý thanh toán.

### 6.3 Trạng thái đề nghị

#### Hình 6.1 — Vòng đời đề nghị trao đổi [TV7]

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> ACCEPTED: A chấp nhận
    PENDING --> REJECTED: A từ chối hoặc đề nghị khác được chấp nhận
    PENDING --> CANCELLED: B hủy
    ACCEPTED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
```

ACCEPTED, REJECTED và CANCELLED là các trạng thái cuối của đề nghị.

### 6.4 Trạng thái hai thiết bị

#### Hình 6.2 — Trạng thái hai tin khi trao đổi [TV7]

```mermaid
stateDiagram-v2
    ACTIVE --> IN_TRANSACTION: Chấp nhận đề nghị
    IN_TRANSACTION --> EXCHANGED: Cả hai bên xác nhận hoàn tất
    IN_TRANSACTION --> ACTIVE: Hủy giao dịch
    EXCHANGED --> [*]
```

Sơ đồ áp dụng cho cả X và Y.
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

## 7. Sequence Diagram

### Hình 7.1 — Gửi và chấp nhận đề nghị trao đổi [TV7]

```mermaid
sequenceDiagram
    actor B as Người đề nghị B
    actor A as Người nhận A
    participant E as Module Exchange
    participant V as Hàm validate
    participant DB as Prisma / SQLite
    participant T as Module Transaction (TV6)

    B->>E: Chọn Y đổi X, nhập cashTopUp
    E->>E: Xác thực người đề nghị
    E->>DB: Đọc X, Y và đề nghị PENDING cùng cặp
    DB-->>E: Dữ liệu kiểm tra
    E->>V: validateCreateExchangeOffer(input)

    alt Điều kiện không hợp lệ
        V-->>E: valid = false, code, message
        E-->>B: Thông báo lỗi
    else Điều kiện hợp lệ
        V-->>E: valid = true
        E->>DB: Tạo ExchangeOffer PENDING
        E-->>B: Gửi đề nghị thành công
    end

    A->>E: Chấp nhận đề nghị
    E->>E: Xác thực người nhận
    E->>DB: Bắt đầu prisma.$transaction
    E->>DB: Đọc lại đề nghị, X và Y
    E->>E: Kiểm tra quyền và điều kiện hiện tại

    alt Hợp lệ và mọi thao tác ghi thành công
        E->>DB: Khóa có điều kiện cả X và Y sang IN_TRANSACTION
        E->>DB: Cập nhật có điều kiện PENDING sang ACCEPTED
        E->>DB: Từ chối đề nghị và yêu cầu mua PENDING khác liên quan X hoặc Y
        E->>DB: Tạo Transaction EXCHANGE
        E->>DB: Commit
        E-->>A: Chấp nhận thành công
    else Điều kiện sai hoặc thao tác ghi thất bại
        E->>DB: Rollback
        E-->>A: Thông báo lỗi
    end

    Note over A,B: Hai bên giao nhận thiết bị và tiền bù ngoài hệ thống
    B->>T: Xác nhận hoàn tất
    A->>T: Xác nhận hoàn tất
    T->>DB: Trong một transaction: COMPLETED và cả X, Y EXCHANGED
```

Sơ đồ mô tả thao tác ghi khi gửi và chấp nhận đề nghị, cùng bước hoàn tất do phân hệ Transaction xử lý.

## 8. Tiêu chí chấp nhận

- [x] Đề nghị hợp lệ với tiền bù 0 hoặc số nguyên dương được chấp nhận.
- [x] Chặn hai tin trùng ID.
- [x] Chặn tự trao đổi tin của mình.
- [x] Chặn dùng thiết bị không thuộc người đề nghị.
- [x] Chặn mọi trạng thái khác ACTIVE ở X hoặc Y.
- [x] Chặn X không bật nhận trao đổi.
- [x] Không bắt buộc Y bật nhận trao đổi.
- [x] Chặn đề nghị PENDING trùng cặp.
- [x] Chặn tiền âm, số lẻ, NaN, Infinity và vượt miền Prisma Int.
- [x] Không thay đổi dữ liệu đầu vào.
- [x] npm run check đạt trên nhánh Sprint 3 Wave 1, xem kết quả tại mục 10.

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

Xem [đặc tả F07](../../specs/007-exchange/spec.md) để đối chiếu mã AC và TC. [Test F07](../../tests/exchange.test.ts) gồm kiểm thử validation, API, khóa hai tin trong DB và giao diện.

## 10. Sprint 3 Wave 1 — Thông báo vòng đời trao đổi

UC-F07-04 trong [spec F07](../../specs/007-exchange/spec.md) bổ sung thông báo theo hợp đồng chung của Sprint 3.

| Sự kiện | Người nhận | Loại thông báo | Link nội bộ |
|---|---|---|---|
| B gửi đề nghị | A, chủ X | EXCHANGE_OFFER_RECEIVED | /exchanges |
| A chấp nhận | B, người gửi | EXCHANGE_OFFER_ACCEPTED | /transactions |
| A từ chối | B, người gửi | EXCHANGE_OFFER_REJECTED | /exchanges |
| B hủy | A, người nhận | EXCHANGE_OFFER_CANCELLED | /exchanges |
| Auto-reject đề nghị PENDING cạnh tranh trên X/Y | Proposer của từng đề nghị bị từ chối | EXCHANGE_OFFER_REJECTED | /exchanges |
| Auto-reject yêu cầu mua PENDING trên X/Y | Buyer của từng yêu cầu bị từ chối | PURCHASE_REQUEST_REJECTED | /buyer/requests |

Helper thông báo nhận `tx` hiện tại để ghi cùng trạng thái và giao dịch. Lỗi helper làm rollback cả thao tác. Mỗi yêu cầu bị từ chối có một thông báo riêng; đề nghị không liên quan, trạng thái cuối và thao tác thất bại giữ nguyên thông báo.

SD-07 đã bổ sung bước ghi thông báo. SD-09 và SD-10 trong [bộ Sequence Diagram](../diagrams/sequence-diagram.md) mô tả thêm phát/đọc thông báo và upload/gallery theo hợp đồng TV3/TV4/TV5. Kết quả mới đạt 54 lượt test F07 và 309 lượt test toàn repo; phần chuông thông báo chờ tích hợp Wave 2.
