# Bộ biểu đồ tuần tự ElectroSwap C2C - lưu trữ Sprint 3

> Hồ sơ tham chiếu Sprint 3. Đặc tả hiện hành V2 của TV7 nằm tại [UC-21](../../01-phantich/use-cases/UC-21-gui-va-huy-de-nghi-trao-doi/dac-ta.md) và [UC-22](../../01-phantich/use-cases/UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/dac-ta.md). SD-07 được đối chiếu lại với luồng trao đổi V2; các SD còn lại giữ nội dung lịch sử của phân hệ tương ứng.

SD-01–SD-08 mô tả các luồng đại diện của F01–F08. Sprint 3 bổ sung SD-09 về thông báo và SD-10 về upload ảnh theo hợp đồng liên phân hệ. Thanh thực thi đánh dấu thời gian xử lý. Prisma Client và SQLite có hai lifeline riêng. Điều kiện rẽ nhánh nằm trong ngoặc vuông.

| Mã | Phân hệ | Luồng |
|---|---|---|
| SD-01 | [F01](../srs/module-tv1-auth.md) | Đăng nhập và kiểm tra tài khoản |
| SD-02 | [F02](../srs/module-tv2-catalog.md) | Xem danh mục và thêm danh mục bằng quyền quản trị |
| SD-03 | [F03](../srs/module-tv3-listing.md) | Đăng và sửa tin thiết bị |
| SD-04 | [F04](../srs/module-tv4-discovery.md) | Khám phá thiết bị và lưu vào giỏ quan tâm |
| SD-05 | [F05](../srs/module-tv5-purchase.md) | Gửi yêu cầu mua |
| SD-06 | [F06](../srs/module-tv6-transaction.md) | Chấp nhận yêu cầu mua và xác nhận giao dịch |
| SD-07 | [F07](../srs/module-tv7-exchange.md) | Chấp nhận trao đổi và khóa đồng thời hai thiết bị |
| SD-08 | [F08](../srs/module-tv8-admin-report.md) | Gửi báo cáo và xử lý vi phạm |
| SD-09 | F07 / Notification | Phát và đọc thông báo trong ứng dụng |
| SD-10 | F03 / F04 | Upload ảnh trực tiếp và lưu gallery tin đăng |

## Hình 1 — SD-01 · Đăng nhập và kiểm tra tài khoản

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng
    participant UI as "UI: Trang /login"
    participant API as "API: POST /api/auth/login"
    participant Guard as "Guard: Auth Validation"
    participant Auth as "Auth: Auth Helpers"
    participant DB as "Prisma: Prisma Client"
    participant SQLite as ":SQLite"

    User->>+UI: Gửi email và mật khẩu
    UI->>+API: POST /api/auth/login
    API->>Guard: assertSameOrigin(request), readAuthInput(request)
    alt [Nguồn hoặc dữ liệu không hợp lệ]
        Guard-->>API: AuthError
        API-->>UI: 403 hoặc 400
    else [Đầu vào hợp lệ]
        Guard-->>API: Email và mật khẩu đã đọc
        API->>+DB: prisma.user.findUnique theo email
        DB->>+SQLite: Thực thi truy vấn
        SQLite-->>-DB: Kết quả truy vấn
        DB-->>-API: Tài khoản và passwordHash nếu có
        API->>API: compare mật khẩu với passwordHash nếu tìm thấy tài khoản
        alt [Sai thông tin đăng nhập]
            API-->>UI: 401 UNAUTHENTICATED
        else [Tài khoản bị khóa]
            API-->>UI: 403 FORBIDDEN
        else [Mật khẩu đúng và tài khoản ACTIVE]
            API->>Auth: createSessionToken(user.id), setSessionCookie(response, token)
            Auth-->>API: Phản hồi đã gắn cookie phiên
            API-->>UI: 200 và thông tin công khai của người dùng
        end
    end
    deactivate API
    UI-->>-User: Hiển thị kết quả đăng nhập
```

Route đăng nhập kiểm tra mật khẩu và trạng thái tài khoản trước khi gắn cookie phiên HTTP-only. [Đặc tả F01](../srs/module-tv1-auth.md) · [Route Handler](../../../src/app/api/auth/login/route.ts)

## Hình 2 — SD-02 · Xem danh mục và thêm danh mục bằng quyền quản trị

```mermaid
sequenceDiagram
    autonumber
    actor Visitor as Khách truy cập
    actor Admin as Quản trị viên
    participant HTTP as "HTTP: Trình khách HTTP"
    participant API as "API: GET và POST /api/categories"
    participant Guard as "Guard: Auth và Catalog Validation"
    participant Catalog as "Catalog: Catalog Queries và Service"
    participant DB as "Prisma: Prisma Client"
    participant SQLite as ":SQLite"

    Visitor->>HTTP: Yêu cầu xem danh mục
    HTTP->>+API: GET /api/categories
    API->>Catalog: getCatalogCategories()
    Catalog->>+DB: Đọc danh mục
    DB->>+SQLite: Thực thi truy vấn
    SQLite-->>-DB: Kết quả truy vấn
    DB-->>-Catalog: Danh sách danh mục
    Catalog-->>API: Dữ liệu danh mục
    API-->>-HTTP: 200 và danh sách
    HTTP-->>Visitor: Danh mục

    Admin->>HTTP: Gửi dữ liệu danh mục mới
    HTTP->>+API: POST /api/categories
    API->>Guard: assertSameOrigin(request), requireAdmin(request)
    alt [Thiếu phiên hoặc thiếu quyền quản trị]
        Guard-->>API: Lỗi xác thực hoặc phân quyền
        API-->>HTTP: 401 hoặc 403
    else [Đủ quyền]
        API->>Guard: validateCreateCategory(body)
        alt [Dữ liệu sai]
            Guard-->>API: Lỗi validation
            API-->>HTTP: 400 VALIDATION_ERROR
        else [Dữ liệu hợp lệ]
            Guard-->>API: Dữ liệu tạo danh mục
            API->>Catalog: createCatalogCategory(input)
            Catalog->>DB: prisma.category.create
            alt [Xung đột trường duy nhất]
                DB-->>Catalog: Lỗi xung đột
                Catalog-->>API: Lỗi tạo danh mục
                API-->>HTTP: 409 CONFLICT
            else [Tạo thành công]
                DB-->>Catalog: Danh mục mới
                Catalog-->>API: Danh mục mới
                API-->>HTTP: 201 và danh mục mới
            end
        end
    end
    deactivate API
    HTTP-->>Admin: Kết quả tạo danh mục
```

Danh mục có thể được đọc công khai. Tạo danh mục yêu cầu quyền quản trị và dữ liệu hợp lệ. [Đặc tả F02](../srs/module-tv2-catalog.md) · [Route Handler](../../../src/app/api/categories/route.ts)

## Hình 3 — SD-03 · Đăng và sửa tin thiết bị

```mermaid
sequenceDiagram
    autonumber
    actor Seller as Người bán
    participant UI as "UI: Trang tạo và quản lý tin"
    participant API as "API: POST /api/listings và PATCH /api/listings/[id]"
    participant Guard as "Guard: Auth và Listing Validation"
    participant Listing as "Listing: Listing Service"
    participant DB as "Prisma: Prisma Client"
    participant SQLite as ":SQLite"

    Seller->>+UI: Lưu nội dung thiết bị
    alt [Tạo tin]
        UI->>API: POST /api/listings
    else [Sửa tin]
        UI->>API: PATCH /api/listings/{id}
    end
    activate API
    API->>Guard: assertSameOrigin, requireSeller khi tạo hoặc requireUser khi sửa, readListingBody, validateListingInput
    alt [Thiếu quyền hoặc dữ liệu sai]
        Guard-->>API: Lỗi xác thực, phân quyền hoặc validation
        API-->>UI: 400, 401 hoặc 403
    else [Đủ quyền và đầu vào hợp lệ]
        Guard-->>API: Người bán và dữ liệu tin
        alt [Tạo tin]
            API->>Listing: createListing(sellerId, input)
            Listing->>DB: Trong transaction kiểm tra tham chiếu danh mục và tạo tin PENDING
        else [Sửa tin]
            API->>Listing: editListing(sellerId, id, input)
            Listing->>+DB: Trong transaction đọc tin, kiểm tra chủ sở hữu và tham chiếu danh mục
            DB->>+SQLite: Thực thi truy vấn
            SQLite-->>-DB: Kết quả truy vấn
            DB-->>-Listing: Dữ liệu tin và danh mục
            Listing->>Listing: isListingEditable và xác định trạng thái tiếp theo
            opt [Tin REJECTED hoặc tin ACTIVE đổi nội dung]
                Listing->>Listing: Chọn PENDING để duyệt lại
            end
            opt [Có thay đổi nội dung hoặc trạng thái]
                Listing->>DB: listing.updateMany có điều kiện theo chủ tin, trạng thái và updatedAt
            end
        end
        alt [Vi phạm quy tắc hoặc cập nhật xung đột]
            Listing-->>API: ListingError
            API-->>UI: Phản hồi lỗi
        else [Thành công]
            Listing-->>API: Tin đăng
            API-->>UI: 201 khi tạo, 200 khi sửa
        end
    end
    deactivate API
    UI-->>-Seller: Hiển thị kết quả lưu tin
```

Tin mới vào hàng chờ duyệt. Khi sửa, service kiểm tra chủ sở hữu và dùng cập nhật có điều kiện nếu có thay đổi. [Đặc tả F03](../srs/module-tv3-listing.md) · [Route Handler](../../../src/app/api/listings/route.ts)

## Hình 4 — SD-04 · Khám phá thiết bị và lưu vào giỏ quan tâm

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng
    participant Page as "Page: App Router trang tin đăng"
    participant Query as "Query: Discovery Queries"
    participant UI as "UI: AddToCartButton và AppSessionProvider"
    participant API as "API: POST /api/cart"
    participant Cart as "Cart: Cart Service"
    participant DB as "Prisma: Prisma Client"
    participant SQLite as ":SQLite"

    User->>+Page: Mở /listings với bộ lọc
    Page->>Query: searchActiveListings(searchParams)
    Query->>+DB: Đếm và đọc các tin ACTIVE thỏa bộ lọc
    DB->>+SQLite: Thực thi truy vấn
    SQLite-->>-DB: Kết quả truy vấn
    DB-->>-Query: Danh sách và tổng số kết quả
    Query-->>Page: Kết quả phân trang
    Page-->>-User: Hiển thị danh sách thiết bị

    User->>+Page: Mở /listings/{id}
    Page->>Query: getListingDetailById(id)
    Query->>+DB: Đọc tin ACTIVE và tin liên quan
    DB->>+SQLite: Thực thi truy vấn
    SQLite-->>-DB: Kết quả truy vấn
    DB-->>-Query: Kết quả truy vấn
    Query-->>Page: Dữ liệu chi tiết tin
    Page-->>-User: Hiển thị trang chi tiết

    User->>+UI: Bấm Lưu vào giỏ quan tâm
    UI->>+API: POST /api/cart
    API->>API: assertSameOrigin, requireUser, parseAddCartInput
    alt [Thiếu phiên hoặc dữ liệu sai]
        API-->>UI: 400, 401 hoặc 403
    else [Đầu vào hợp lệ]
        API->>Cart: addToCart(userId, listingId)
        Cart->>DB: Kiểm tra tin và lưu CartItem nếu hợp lệ
        alt [Tin không khả dụng hoặc là tin của mình]
            Cart-->>API: CartError
            API-->>UI: Phản hồi lỗi
        else [Đã lưu vào giỏ]
            DB-->>Cart: Dữ liệu giỏ
            Cart-->>API: Thông tin giỏ
            API-->>UI: 201 và thông tin giỏ
            UI->>UI: Cập nhật trạng thái và gọi notifyCartChanged()
        end
    end
    deactivate API
    UI-->>-User: Hiển thị trạng thái lưu
```

Trang khám phá truy vấn dữ liệu từ Server Component. Giỏ quan tâm được cập nhật qua API và phát sự kiện để đồng bộ giao diện. [Đặc tả F04](../srs/module-tv4-discovery.md) · [Route Handler](../../../src/app/api/cart/route.ts)

## Hình 5 — SD-05 · Gửi yêu cầu mua

```mermaid
sequenceDiagram
    autonumber
    actor Buyer as Người mua
    participant UI as "UI: Modal yêu cầu mua"
    participant API as "API: POST /api/purchase-requests"
    participant Guard as "Guard: Auth và Purchase Validation"
    participant Purchase as "Purchase: Purchase Service"
    participant DB as "Prisma: Prisma Client"
    participant SQLite as ":SQLite"

    Buyer->>+UI: Xác nhận giá niêm yết hoặc nhập giá thương lượng
    UI->>+API: POST /api/purchase-requests
    API->>Guard: assertSameOrigin, requireUser, parseCreatePurchaseRequestInput
    alt [Thiếu phiên hoặc dữ liệu không hợp lệ]
        Guard-->>API: Lỗi xác thực hoặc validation
        API-->>UI: 400, 401 hoặc 403
    else [Đầu vào hợp lệ]
        Guard-->>API: Người mua, ID tin và offeredPrice
        API->>Purchase: createPurchaseRequest(buyerId, input)
        Purchase->>+DB: Trong transaction đọc tin và tìm yêu cầu PENDING trùng
        DB->>+SQLite: Thực thi truy vấn
        SQLite-->>-DB: Kết quả truy vấn
        DB-->>-Purchase: Tin và kết quả tìm yêu cầu trùng
        alt [Tin không tồn tại, sai điều kiện hoặc trùng yêu cầu]
            Purchase-->>API: PurchaseError
            API-->>UI: 404, 403 hoặc 409
        else [Có thể gửi yêu cầu]
            Purchase->>+DB: Tạo PurchaseRequest PENDING
            DB->>+SQLite: Thực thi truy vấn
            SQLite-->>-DB: Kết quả truy vấn
            DB-->>-Purchase: Yêu cầu mới
            Purchase-->>API: Yêu cầu mới
            API-->>UI: 201 và yêu cầu mua
        end
    end
    deactivate API
    UI-->>-Buyer: Hiển thị kết quả gửi yêu cầu
```

Giá gửi bằng 0 đại diện cho lựa chọn giá niêm yết. Service kiểm tra lại tình trạng tin và yêu cầu đang chờ trước khi ghi. [Đặc tả F05](../srs/module-tv5-purchase.md) · [Route Handler](../../../src/app/api/purchase-requests/route.ts)

## Hình 6 — SD-06 · Chấp nhận yêu cầu mua và xác nhận giao dịch

```mermaid
sequenceDiagram
    autonumber
    actor Seller as Người bán
    actor Buyer as Người mua
    participant UI as "UI: Trang xử lý đơn và giao dịch"
    participant API as "API: Đơn mua và xác nhận giao dịch"
    participant Tx as "Transaction: Transaction Service"
    participant Rules as "Rules: Transaction Rules"
    participant DB as "Prisma: Prisma Client"
    participant SQLite as ":SQLite"

    Seller->>UI: Chấp nhận yêu cầu mua
    UI->>+API: POST /api/purchase-requests/{id}/accept
    API->>API: assertSameOrigin và requireUser
    API->>+Tx: acceptPurchaseRequest(sellerId, requestId)
    Tx->>+DB: Bắt đầu transaction và đọc yêu cầu cùng tin
    DB->>+SQLite: Thực thi truy vấn
    SQLite-->>-DB: Kết quả truy vấn
    DB-->>-Tx: Yêu cầu mua và Listing
    Tx->>Rules: checkAcceptPurchaseRequest
    alt [Sai quyền hoặc không thể chấp nhận]
        Rules-->>Tx: Quy tắc không đạt
        Tx-->>API: Lỗi nghiệp vụ và không ghi dữ liệu
    else [Đạt điều kiện]
        Rules-->>Tx: Có thể chấp nhận
        Tx->>+DB: listing.updateMany với điều kiện ACTIVE
        DB->>+SQLite: Thực thi truy vấn
        SQLite-->>-DB: Kết quả truy vấn
        DB-->>-Tx: Số tin đã khóa
        alt [Không khóa được đúng một tin]
            Tx-->>API: 409 và rollback
        else [Khóa thành công]
            Tx->>+DB: Chấp nhận yêu cầu, từ chối yêu cầu mua cạnh tranh và tạo PURCHASE
            DB->>+SQLite: Thực thi truy vấn
            SQLite-->>-DB: Kết quả truy vấn
            DB-->>-Tx: Giao dịch IN_PROGRESS
            Tx-->>API: Giao dịch mới
        end
    end
    deactivate Tx
    API-->>-UI: Kết quả chấp nhận
    UI-->>Seller: Hiển thị kết quả

    loop [Mỗi bên xác nhận giao dịch]
        alt [Người mua xác nhận]
            Buyer->>UI: Bấm xác nhận
        else [Người bán xác nhận]
            Seller->>UI: Bấm xác nhận
        end
        UI->>+API: PATCH /api/transactions/{id}/confirm
        API->>API: assertSameOrigin và requireUser
        API->>+Tx: confirmTransaction(actorId, transactionId)
        Tx->>+DB: Trong transaction đọc giao dịch và các tin liên quan
        DB->>+SQLite: Thực thi truy vấn
        SQLite-->>-DB: Kết quả truy vấn
        DB-->>-Tx: Giao dịch hiện tại
        Tx->>Rules: checkCanActOnTransaction
        alt [Không đủ quyền hoặc giao dịch đã kết thúc]
            Tx-->>API: Lỗi nghiệp vụ
        else [Có thể xác nhận]
            Tx->>Rules: applyConfirmation
            opt [Đủ xác nhận hai bên]
                Tx->>Rules: getListingStatusOnComplete(type)
                Tx->>DB: Cập nhật tin SOLD với PURCHASE hoặc cả hai tin EXCHANGED với EXCHANGE
            end
            Tx->>+DB: Ghi cờ xác nhận và trạng thái giao dịch
            DB->>+SQLite: Thực thi truy vấn
            SQLite-->>-DB: Kết quả truy vấn
            DB-->>-Tx: Giao dịch sau cập nhật
            Tx-->>API: Kết quả xác nhận
        end
        deactivate Tx
        API-->>-UI: Cập nhật trạng thái hoặc hiển thị lỗi
    end
```

Khóa có điều kiện giúp ngăn hai yêu cầu cùng được chấp nhận cho một tin. Trạng thái COMPLETED chỉ được ghi khi cả hai bên xác nhận. [Đặc tả F06](../srs/module-tv6-transaction.md) · [Route Handler](../../../src/app/api/purchase-requests/%5Bid%5D/accept/route.ts)

## Hình 7 — SD-07 · Chấp nhận trao đổi và khóa đồng thời hai thiết bị

```mermaid
sequenceDiagram
    autonumber
    actor Owner as Người nhận đề nghị
    participant UI as "UI: ExchangesWorkspace"
    participant API as "API: POST /api/exchange-offers/[id]/accept"
    participant Guard as "Guard: Auth"
    participant Exchange as "Exchange: Exchange Service"
    participant State as "State: Listing State"
    participant Notify as "notify: Notification Helpers"
    participant DB as "Prisma: Prisma Client"
    participant SQLite as ":SQLite"

    Owner->>+UI: Xác nhận chấp nhận đề nghị ở tab Đã nhận
    UI->>+API: POST /api/exchange-offers/{id}/accept
    API->>Guard: assertSameOrigin(request), requireUser(request)
    alt [Yêu cầu hoặc phiên không hợp lệ]
        Guard-->>API: Lỗi xác thực hoặc nguồn yêu cầu
        API-->>UI: 401 hoặc 403
    else [Phiên hợp lệ]
        Guard-->>API: ID người nhận
        API->>+Exchange: acceptExchangeOffer(receiverId, offerId)
        Exchange->>Exchange: Đối soát hạn riêng, chờ hàng đợi ghi runExchangeWrite
        Exchange->>+DB: Bắt đầu prisma.$transaction và đọc đề nghị với X, Y
        DB->>+SQLite: Thực thi truy vấn
        SQLite-->>-DB: Kết quả truy vấn
        DB-->>-Exchange: Đề nghị, hai tin và giao dịch sẵn có nếu có
        alt [Không tìm thấy đề nghị hoặc sai người nhận]
            Exchange-->>API: 404 hoặc 403
        else [Đúng người nhận]
            Exchange->>Exchange: Kiểm tra chủ X/Y, PENDING còn hạn, hai tài khoản ACTIVE, X cho đổi và chưa có giao dịch
            Exchange->>State: assertExchangeOfferTransition và assertListingTransition cho X, Y
            alt [Đề nghị hoặc hai tin không còn hợp lệ]
                Exchange-->>API: 409 và rollback
            else [Đủ điều kiện]
                Exchange->>+DB: listing.updateMany có điều kiện ACTIVE cho từng tin X, Y
                DB->>+SQLite: Thực thi truy vấn
                SQLite-->>-DB: Kết quả truy vấn
                DB-->>-Exchange: Số bản ghi cập nhật của mỗi tin
                Exchange->>DB: Nếu khóa đủ hai tin, cập nhật có điều kiện PENDING sang ACCEPTED
                alt [Không khóa đủ hai tin hoặc đề nghị vừa đổi trạng thái]
                    Exchange-->>API: 409 và rollback toàn bộ
                else [Hai tin đã khóa và đề nghị đã được chấp nhận]
                    Exchange->>DB: Đọc ID, proposerId và receiverId của offer cạnh tranh, buyerId của yêu cầu mua trên X hoặc Y
                    Exchange->>DB: Từ chối có điều kiện ExchangeOffer đã đọc và kiểm tra số bản ghi
                    Exchange->>DB: Từ chối PurchaseRequest PENDING cho X hoặc Y
                    Exchange->>DB: Tạo EXCHANGE IN_PROGRESS gắn X, Y và đề nghị
                    Exchange->>Exchange: Chọn đối tác ngoài giao dịch chính cho từng offer, có thể là receiver
                    Exchange->>+Notify: createNotification ACCEPTED và createNotifications auto-reject, truyền tx
                    Notify->>DB: notification.create và createMany trong cùng transaction
                    DB-->>Notify: Kết quả ghi hoặc lỗi
                    Notify-->>-Exchange: Kết quả tạo thông báo hoặc lỗi
                    alt [Lỗi khi ghi dữ liệu]
                        DB-->>Exchange: Lỗi ghi
                        Exchange-->>API: Phản hồi lỗi sau rollback
                    else [Commit thành công]
                        DB-->>Exchange: Giao dịch mới
                        Exchange-->>API: Kết quả giao dịch
                    end
                end
            end
        end
        deactivate Exchange
        API-->>UI: 200 và giao dịch hoặc phản hồi lỗi
    end
    deactivate API
    UI-->>-Owner: Cập nhật đề nghị hoặc hiển thị lỗi
```

Khóa hai tin, chấp nhận đề nghị, từ chối yêu cầu cạnh tranh, tạo giao dịch và tạo thông báo phải thành công trong cùng transaction. Nếu ghi lỗi, mọi thay đổi đều rollback. [Đặc tả F07](../srs/module-tv7-exchange.md) · [Route Handler](../../../src/app/api/exchange-offers/%5Bid%5D/accept/route.ts)

## Hình 8 — SD-08 · Gửi báo cáo và xử lý vi phạm

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng
    actor Admin as Quản trị viên
    participant UI as "UI: Giao diện báo cáo và quản trị"
    participant API as "API: POST /api/reports và PATCH /api/reports/[id]"
    participant Moderation as "Moderation: Admin Service"
    participant DB as "Prisma: Prisma Client"
    participant SQLite as ":SQLite"

    User->>UI: Gửi lý do báo cáo tin
    UI->>+API: POST /api/reports
    API->>API: assertSameOrigin, requireUser, parseCreateReportInput
    alt [Thiếu phiên hoặc dữ liệu sai]
        API-->>UI: 400, 401 hoặc 403
    else [Phiên và dữ liệu hợp lệ]
        API->>Moderation: createListingReport(reporterId, input)
        Moderation->>+DB: Đọc tin và chủ tin
        DB->>+SQLite: Thực thi truy vấn
        SQLite-->>-DB: Kết quả truy vấn
        DB-->>-Moderation: Kết quả tìm tin
        alt [Tin không tồn tại hoặc là tin của mình]
            Moderation-->>API: 404 hoặc 403
            API-->>UI: Phản hồi lỗi
        else [Có thể báo cáo]
            Moderation->>+DB: report.create với trạng thái PENDING
            DB->>+SQLite: Thực thi truy vấn
            SQLite-->>-DB: Kết quả truy vấn
            DB-->>-Moderation: Báo cáo mới
            Moderation-->>API: Báo cáo mới
            API-->>UI: 201 và báo cáo
        end
    end
    deactivate API
    UI-->>User: Hiển thị kết quả gửi

    Admin->>UI: Xử lý báo cáo và chọn có gỡ tin hay không
    UI->>+API: PATCH /api/reports/{id}
    API->>API: assertSameOrigin, requireAdmin và kiểm tra dữ liệu
    alt [Thiếu quyền hoặc dữ liệu sai]
        API-->>UI: 401, 403 hoặc 400
    else [Đủ quyền và dữ liệu hợp lệ]
        API->>Moderation: resolveReportByAdmin(reportId, input)
        Moderation->>+DB: Trong transaction đọc báo cáo và trạng thái tin
        DB->>+SQLite: Thực thi truy vấn
        SQLite-->>-DB: Kết quả truy vấn
        DB-->>-Moderation: Kết quả tìm báo cáo
        alt [Không tìm thấy báo cáo]
            Moderation-->>API: 404 NOT_FOUND
            API-->>UI: Phản hồi lỗi
        else [Báo cáo tồn tại]
            opt [rejectListing bật và tin đang PENDING, ACTIVE hoặc HIDDEN]
                Moderation->>DB: Cập nhật Listing sang REJECTED
            end
            Moderation->>+DB: Ghi Report RESOLVED hoặc DISMISSED và ghi chú
            DB->>+SQLite: Thực thi truy vấn
            SQLite-->>-DB: Kết quả truy vấn
            DB-->>-Moderation: Báo cáo sau cập nhật
            Moderation-->>API: Kết quả xử lý
            API-->>UI: 200 và báo cáo đã cập nhật
        end
    end
    deactivate API
    UI-->>Admin: Hiển thị kết quả xử lý
```

Quản trị viên có thể cập nhật báo cáo và gỡ tin đủ điều kiện trong cùng transaction. [Đặc tả F08](../srs/module-tv8-admin-report.md) · [Route Handler](../../../src/app/api/reports/route.ts)


## Hình 9 — SD-09 · Phát và đọc thông báo trong ứng dụng [TV7]

```mermaid
sequenceDiagram
    autonumber
    actor Sender as Người đề nghị B
    actor Receiver as Người nhận A
    participant ExchangeUI as "view: ExchangeOfferModal"
    participant ExchangeAPI as "api: POST /api/exchange-offers"
    participant Exchange as "exchange: Exchange Service"
    participant Notify as "notify: Notification Helpers"
    participant DB as "prisma: Prisma Client"
    participant SQLite as ":SQLite"
    participant Bell as "view: NotificationBell theo contract TV4"
    participant NotifyAPI as "api: Notification Route Handlers theo contract TV5"

    Sender->>+ExchangeUI: Gửi Y đổi X
    ExchangeUI->>+ExchangeAPI: POST đề nghị
    ExchangeAPI->>ExchangeAPI: assertSameOrigin và requireUser
    ExchangeAPI->>+Exchange: createExchangeOffer với danh tính từ phiên
    Exchange->>DB: Bắt đầu prisma.$transaction, đọc X/Y và kiểm tra điều kiện
    DB->>+SQLite: Truy vấn dữ liệu trao đổi
    SQLite-->>-DB: Dữ liệu hiện tại
    DB-->>Exchange: Tin và đề nghị PENDING cùng cặp nếu có
    alt [Đầu vào hoặc trạng thái không hợp lệ]
        Exchange-->>ExchangeAPI: Lỗi nghiệp vụ
    else [Đủ điều kiện gửi]
        Exchange->>DB: exchangeOffer.create trạng thái PENDING
        DB-->>Exchange: Đề nghị mới
        Exchange->>+Notify: createNotification cho A, EXCHANGE_OFFER_RECEIVED, tx
        Notify->>+DB: notification.create, isRead mặc định false
        DB->>+SQLite: Ghi thông báo trong transaction đang mở
        SQLite-->>-DB: Kết quả ghi
        DB-->>-Notify: Kết quả ghi
        Notify-->>-Exchange: Hoàn tất hoặc lỗi
        alt [Tạo thông báo lỗi]
            Exchange->>DB: Rollback đề nghị và thông báo
            Exchange-->>ExchangeAPI: Phản hồi lỗi
        else [Tất cả thao tác thành công]
            Exchange->>DB: Commit đề nghị và thông báo
            Exchange-->>ExchangeAPI: Đề nghị mới
        end
    end
    deactivate Exchange
    ExchangeAPI-->>-ExchangeUI: 201 hoặc phản hồi lỗi
    ExchangeUI-->>-Sender: Hiển thị kết quả gửi

    Note over Bell,NotifyAPI: Phần đọc và chuông là hợp đồng Wave 1 của TV4 và TV5
    Receiver->>+Bell: Mở chuông thông báo
    Bell->>+NotifyAPI: GET /api/notifications?page=1&limit=10&unreadOnly=false
    NotifyAPI->>NotifyAPI: requireUser và getPagination
    alt [Thiếu phiên đăng nhập]
        NotifyAPI-->>Bell: 401 UNAUTHENTICATED
    else [Phiên hợp lệ]
        NotifyAPI->>+DB: Đọc thông báo theo userId và đếm tổng, chưa đọc
        DB->>+SQLite: Truy vấn riêng của A
        SQLite-->>-DB: Danh sách và số lượng
        DB-->>-NotifyAPI: Kết quả truy vấn
        NotifyAPI-->>Bell: items, unreadCount, page, limit, total
    end
    deactivate NotifyAPI
    Bell-->>-Receiver: Hiển thị số chưa đọc và danh sách
    Receiver->>Bell: Chọn một thông báo
    Bell->>+NotifyAPI: PATCH /api/notifications/{id}/read
    NotifyAPI->>NotifyAPI: requireUser và kiểm tra chủ thông báo
    alt [Thông báo không tồn tại hoặc thuộc người khác]
        NotifyAPI-->>Bell: 404 hoặc 403
    else [Thông báo thuộc A]
        NotifyAPI->>DB: Cập nhật isRead bằng true
        DB-->>NotifyAPI: Kết quả cập nhật
        NotifyAPI-->>Bell: 200 với id và isRead
        Bell->>Bell: Điều hướng theo link nội bộ, ví dụ /exchanges
    end
    deactivate NotifyAPI
    opt [A chọn đánh dấu tất cả đã đọc]
        Bell->>+NotifyAPI: PATCH /api/notifications/read-all
        NotifyAPI->>DB: Cập nhật thông báo chưa đọc của A
        DB-->>NotifyAPI: Số bản ghi cập nhật
        NotifyAPI-->>-Bell: 200 với updatedCount
    end
```

TV7 hiện thực phần phát thông báo trao đổi, bao gồm auto-reject ở SD-07. Chuông thông báo thuộc TV4; API đọc và đánh dấu đã đọc thuộc TV5, đã được mô tả trong hợp đồng API tích hợp. API đọc lọc theo userId hiện tại; helper tạo thông báo chỉ dùng ở bước ghi. Chi tiết giới hạn và đối soát của trao đổi nằm tại UC-21/UC-22.

Nguồn đối chiếu là [hợp đồng API tích hợp](../../02-thietke/04-hop-dong-api.md), [Exchange Service](../../../src/features/exchange/service.ts) và [helper thông báo](../../../src/lib/notifications.ts).

## Hình 10 — SD-10 · Upload ảnh trực tiếp và lưu gallery tin đăng [TV7]

```mermaid
sequenceDiagram
    autonumber
    actor Seller as Người bán
    participant Form as "view: ListingForm theo contract TV3"
    participant Upload as "api: POST /api/listings/upload theo contract TV3"
    participant Guard as "guard: Auth và kiểm tra ảnh theo contract TV3"
    participant Files as "storage: public/uploads/listings"
    participant ListingAPI as "api: Route Handler tin đăng"
    participant Listing as "listing: Listing Service"
    participant DB as "prisma: Prisma Client"
    participant SQLite as ":SQLite"
    participant Detail as "view: Gallery và Lightbox theo contract TV4"
    participant Query as "query: Discovery Queries"

    Note over Form,Detail: Upload, ảnh bìa và Lightbox là thiết kế liên phân hệ theo Sprint 3 Wave 1
    Seller->>+Form: Chọn ảnh từ máy
    Form->>+Upload: POST multipart/form-data, field file hoặc files
    Upload->>+Guard: assertSameOrigin, requireSeller và kiểm tra ảnh
    Guard->>Guard: Kiểm tra tối đa 5 ảnh, 5 MB mỗi ảnh, MIME và magic bytes JPG/PNG/WebP
    Guard-->>-Upload: Kết quả kiểm tra
    alt [Thiếu quyền hoặc ảnh không hợp lệ]
        Upload-->>Form: Phản hồi lỗi, không trả URL ảnh thành công
    else [Đủ quyền và toàn bộ ảnh hợp lệ]
        Upload->>+Files: Lưu ảnh với tên UUID và phần mở rộng hợp lệ
        Files-->>-Upload: Đường dẫn nội bộ đã lưu
        Upload-->>Form: 201, data.urls là mảng /uploads/listings/UUID.ext
    end
    deactivate Upload
    Form-->>-Seller: Hiển thị ảnh đã tải hoặc lỗi

    opt [Upload thành công và người bán lưu tin]
        Seller->>Form: Chọn ảnh bìa, xóa hoặc sắp xếp ảnh rồi lưu
        Form->>Form: Xếp URL ảnh bìa đầu mảng, tổng gallery tối đa 5 ảnh
        Form->>+ListingAPI: POST /api/listings hoặc PATCH /api/listings/{id}, gửi imagesJson
        ListingAPI->>ListingAPI: Xác thực và validate nội dung tin
        ListingAPI->>+Listing: createListing hoặc editListing
        Listing->>+DB: Lưu tin với imagesJson chứa mảng URL
        DB->>+SQLite: Ghi bản ghi Listing trong transaction
        SQLite-->>-DB: Kết quả ghi
        DB-->>-Listing: Tin sau cập nhật
        Listing-->>-ListingAPI: Kết quả nghiệp vụ
        ListingAPI-->>-Form: 201 hoặc 200 khi thành công, lỗi khi điều kiện không đạt
    end
    opt [Tin đã được duyệt ACTIVE]
        Seller->>Detail: Mở trang /listings/{id}
        Detail->>+Query: getListingDetailById(id)
        Query->>DB: Đọc tin ACTIVE và ảnh
        DB->>+SQLite: Đọc tin ACTIVE
        SQLite-->>-DB: Dữ liệu tin và imagesJson
        DB-->>Query: Dữ liệu tin
        Query-->>-Detail: Danh sách URL ảnh
        Detail-->>Seller: Hiển thị ảnh bìa và thumbnail
        Seller->>Detail: Chọn thumbnail hoặc mở ảnh
        Detail->>Detail: Đổi ảnh chính hoặc mở Lightbox, hỗ trợ Esc và trước/sau
    end
```

Hình mô tả giao tiếp upload/gallery của TV3 và Lightbox của TV4 theo hợp đồng API tích hợp. Ảnh upload tạo URL; người bán lưu tin sau đó mới ghi imagesJson. Tin cần ở trạng thái ACTIVE để hiển thị công khai; việc đạt ACTIVE theo cơ chế kiểm duyệt của phân hệ Đăng tin.

Nguồn đối chiếu là [hợp đồng API tích hợp](../../02-thietke/04-hop-dong-api.md), [ListingForm hiện có](../../../src/features/listing/components/ListingForm.tsx), [Listing Service](../../../src/features/listing/service.ts) và [Discovery Queries](../../../src/features/discovery/queries.ts).
