# SRS — Tổng quan và danh mục User Stories Elade C2C

**Nhóm 5 — IT3180 · Tổng hợp: TV3 (BA Lead) · Cập nhật: 2026-12-13 · Sprint 3.**
Bản khởi tạo do TV1 soạn; bản này đồng bộ theo 8 feature spec và code đã tích hợp.

**Mốc tài liệu (lưu trữ Sprint 3):** đây là bản lưu trữ lịch sử trước khi nâng cấp Elade V2 trên nhánh `v2` (tài liệu đặc tả và kiểm thử V2 hiện hành nằm tại `docs/01-phantich/` và `docs/03-kiemthu/`).
Phân tích hiện hành theo mẫu mới nằm tại
[00-phan-tich-chung.md](../../01-phantich/00-phan-tich-chung.md), gồm đủ 26 UC,
sáu máy trạng thái và BR-01–12. Hệ mã F01–F08 vẫn được giữ để truy vết;
F03 hiện có thêm US xóa tin, tổng bộ spec là 39 UC/47 US/141 AC/208 TC.
Xem [Phase 7 TV3](../specs/003-listing/tasks.md) cho kết quả kiểm thử và giới hạn.

## 1. Phạm vi, nguồn và quy tắc đọc

Sàn C2C chạy local hỗ trợ đăng bán, khám phá, lưu tin quan tâm, gửi yêu cầu mua,
đề nghị trao đổi, xác nhận giao dịch hai chiều và kiểm duyệt. Sprint 3 bổ sung
đổi mật khẩu, upload ảnh local/gallery và ảnh bìa, so sánh cấu hình, chuông/thông
báo cá nhân và sự kiện nghiệp vụ, bộ lọc giao dịch, Admin Dashboard và Audit Log.
Ảnh tin đăng lưu ở `public/uploads/listings/`, tham chiếu qua `imagesJson`.
Tiền/giao nhận được hai bên thỏa thuận bên ngoài; không có thanh toán trực tuyến,
vận chuyển, ký quỹ, đấu giá, AI gợi ý, CI/CD hoặc triển khai cloud. Main Elade v2
đã có Chat 1-1, đánh giá sao và hồ sơ công khai, thuộc TV4; schema hiện có 15 model.

Nguồn chính: [constitution](../../.specify/memory/constitution.md),
[AGENTS](../../../AGENTS.md), [phân công Sprint 3](https://github.com/NgDucNguyen/IT3180_Nhom_5/blob/81a3687/SPRINT-3-ASSIGNMENT.md),
8 spec trong `docs/specs/001-auth` đến `docs/specs/008-admin-report` và route/service thật.
`to_complete_docs_sprint3.pdf` (phần TV3 trang 2, 4) và diagram-standards do người
dùng gửi là checklist đối chiếu; mã và số liệu lấy từ spec/code hiện hành.

TV3 tổng hợp US và sơ đồ UC tại file này. Các ca UI trước đây được ghi là lịch sử
trong tasks T010/T015; README/script browser cũ đã bị main dọn bỏ. Danh mục 39 UC/
46 US bên dưới thuộc bộ spec F01–F08, không phải số đếm mọi chức năng Elade v2.
Không sửa các file tổng hợp UML của TV2 hoặc tài liệu kiểm thử của TV8.

## 2. Actor và phân quyền

| Actor nghiệp vụ | Giá trị trong code | Quyền/bối cảnh |
|---|---|---|
| Khách vãng lai | Chưa có phiên, không phải role DB | Đọc tin/cửa hàng công khai, đăng ký/đăng nhập |
| Người dùng đã đăng nhập (abstract) | User ACTIVE, phiên JWT hợp lệ | Hồ sơ và chức năng theo role/ownership |
| Người mua | USER hoặc SELLER tương thích cũ | Gửi yêu cầu mua, lưu tin tại /saved, chat và đánh giá sau giao dịch |
| Người bán | USER hoặc SELLER tương thích cũ | Đăng tin/upload và quản lý tin của mình; không cần nâng cấp Shop |
| Quản trị viên | ADMIN | Kiểm duyệt, xử lý báo cáo, quản trị danh mục, tài khoản và xác minh Shop |

Hai nhóm quyền hiện hành là thành viên USER (giữ tương thích SELLER) và ADMIN.
Người mua/Người bán là vai trò nghiệp vụ của cùng một thành viên. API Shop cũ
còn tương thích nhưng không phải bước bắt buộc để đăng tin. Kế thừa actor biểu
diễn khả năng nghiệp vụ, không phải kế thừa bảng User.
LOCKED là trạng thái tài khoản, không phải actor hay role mới.

### Hình 2.0 — Kế thừa actor dùng chung cho bốn sơ đồ UC

```mermaid
classDiagram
    class Visitor {
        <<abstract>>
    }
    class Member {
        <<abstract>>
    }
    class MarketMember {
        <<abstract>>
    }
    class Guest {
        <<actor>>
    }
    class Buyer {
        <<actor>>
    }
    class Seller {
        <<actor>>
    }
    class Admin {
        <<actor>>
    }
    Guest --|> Visitor
    Member --|> Visitor
    MarketMember --|> Member
    Buyer --|> MarketMember
    Seller --|> MarketMember
    Admin --|> Member
```

Visitor = Người truy cập; Member = Người dùng đã đăng nhập; MarketMember = Người
tham gia mua/bán. Buyer và Seller cùng ứng với USER/SELLER theo ngữ cảnh, Admin ứng với ADMIN. Mermaid flowchart
không có đầu tam giác rỗng UML cho actor nên quan hệ kế thừa được thể hiện riêng
bằng classDiagram này, không dùng đường association để giả kế thừa trong sơ đồ UC.

### Hình 2.1 — Use Case tổng quan sàn

```mermaid
flowchart LR
    Visitor["Người truy cập (abstract)"]
    Member["Người dùng đăng nhập (abstract)"]
    Market["Người tham gia mua/bán (abstract)"]
    Seller["Người bán"]
    Admin["Quản trị viên"]
    subgraph System["uc Elade C2C — Tổng quan"]
        Browse(["Khám phá và xem thiết bị"])
        Store(["Xem Shop qua API tương thích"])
        Profile(["Xem hồ sơ cá nhân"])
        Password(["UC-F01-05: Đổi mật khẩu"])
        Cart(["Quản lý tin quan tâm"])
        Post(["Đăng tin thiết bị"])
        Own(["Quản lý tin bán của tôi"])
        Gallery(["UC-F03-05: Upload ảnh và gallery"])
        Compare(["UC-F04-05: So sánh cấu hình"])
        Media(["UC-F04-06: Xem Lightbox ảnh thiết bị"])
        Bell(["UC-F04-06: Chuông thông báo Navbar"])
        Notifications(["UC-F05-04: Thông báo cá nhân và yêu cầu mua"])
        Buy(["Gửi yêu cầu mua"])
        Exchange(["Gửi đề nghị trao đổi"])
        Confirm(["Xác nhận hoàn tất giao dịch"])
        Cancel(["Hủy giao dịch đang tiến hành"])
        DealNotice(["UC-F06-04: Thông báo và lọc giao dịch"])
        OfferNotice(["UC-F07-04: Thông báo trao đổi"])
        Report(["Báo cáo tin vi phạm"])
        Moderate(["Kiểm duyệt tin và báo cáo"])
        Catalog(["Quản trị danh mục và tài khoản"])
        StatsAudit(["UC-F08-05: Dashboard và nhật ký kiểm duyệt"])
        Session(["Kiểm tra phiên đăng nhập"])
        Post -. "«include»" .-> Session
        Buy -. "«include»" .-> Session
    end
    Visitor --> Browse
    Visitor --> Store
    Member --> Profile
    Member --> Password
    Member --> Notifications
    Member --> Bell
    Market --> Cart
    Market --> Buy
    Market --> Exchange
    Market --> Confirm
    Market --> Cancel
    Market --> DealNotice
    Market --> OfferNotice
    Market --> Report
    Seller --> Post
    Seller --> Own
    Seller --> Gallery
    Visitor --> Compare
    Visitor --> Media
    Admin --> Moderate
    Admin --> Catalog
    Admin --> StatsAudit
```

Đây là góc nhìn tổng hợp, không đếm số elip để suy ra số UC canonical. Danh mục
39 UC nằm ở mục 6; chi tiết mục tiêu/ngoại lệ nằm ở ba cụm dưới và SRS owner.
Trong UC-F04-06, Visitor được xem Lightbox; chỉ Member có chuông thông báo cá nhân.
Các UC nền tảng F02-03/05 và kiểm thử E2E F08-06 được truy vết ở mục 6, không gán
hệ thống/DB thành actor hay xem kiểm thử nội bộ là chức năng người dùng trên web.

### Hình 2.2 — Use Case Tài khoản và API Shop tương thích

```mermaid
flowchart LR
    Guest["Khách vãng lai"]
    Visitor["Người truy cập (abstract)"]
    Member["Người dùng đăng nhập (abstract)"]
    Buyer["Thành viên ở vai trò người mua"]
    Seller["Thành viên ở vai trò người bán"]
    Admin["Quản trị viên"]
    subgraph System["uc Elade C2C — Auth và Shop"]
        Register(["Đăng ký tài khoản"])
        Login(["Đăng nhập"])
        Logout(["Đăng xuất"])
        ViewProfile(["Xem hồ sơ cá nhân"])
        EditProfile(["Cập nhật hồ sơ"])
        Password(["UC-F01-05: Đổi mật khẩu từ hồ sơ"])
        Upgrade(["Nâng cấp tài khoản mở Shop"])
        CreateShop(["Khởi tạo Shop gắn với chủ sở hữu"])
        EditShop(["Cập nhật Shop của tôi"])
        Directory(["Xem danh sách Shop"])
        Storefront(["Xem gian hàng công khai"])
        Verify(["Xác minh hoặc bỏ xác minh Shop"])
        Upgrade -. "«include»" .-> CreateShop
        EditProfile -. "«extend» [chọn lưu hồ sơ]" .-> ViewProfile
        Password -. "«extend» [chọn đổi mật khẩu]" .-> ViewProfile
    end
    Guest --> Register
    Guest --> Login
    Member --> Logout
    Member --> ViewProfile
    Member --> Password
    Buyer --> Upgrade
    Seller --> EditShop
    Visitor --> Directory
    Visitor --> Storefront
    Admin --> Verify
```

Các UC Shop mô tả API tương thích còn tồn tại; main đã gỡ UI Shop và điều kiện
nâng cấp trước khi đăng bán. API mở Shop tạo Shop và nâng role trong transaction. Cập nhật hồ sơ mở rộng
việc xem hồ sơ tại điểm người dùng chọn lưu, không bắt buộc mỗi lần xem. Đổi
mật khẩu kiểm tra mật khẩu cũ, xóa phiên thành công và yêu cầu đăng nhập lại;
hợp đồng chi tiết tại UC-F01-05 của TV1.

### Hình 2.3 — Use Case Danh mục, Tin đăng, Khám phá và Giỏ quan tâm

```mermaid
flowchart LR
    Visitor["Người truy cập (abstract)"]
    Member["Người tham gia mua/bán (abstract)"]
    Seller["Người bán, chủ tin"]
    Admin["Quản trị viên"]
    subgraph System["uc Elade C2C — Catalog, Listing, Discovery, Cart"]
        Categories(["Tra cứu danh mục và thương hiệu"])
        Search(["Tìm và lọc thiết bị"])
        Detail(["Xem chi tiết thiết bị"])
        Compare(["UC-F04-05: So sánh 2–3 thiết bị ACTIVE"])
        Lightbox(["UC-F04-06: Phóng to và chuyển ảnh gallery"])
        Save(["Lưu tin quan tâm"])
        Cart(["Xem danh sách tin quan tâm"])
        RemoveCart(["Gỡ tin khỏi danh sách quan tâm"])
        Create(["Đăng tin thiết bị"])
        Mine(["Xem tin của tôi"])
        Edit(["Sửa nội dung tin"])
        Hide(["Ẩn hoặc bỏ ẩn tin"])
        Gallery(["UC-F03-05: Upload, chọn bìa và gỡ ảnh"])
        Validate(["Kiểm tra thông tin thiết bị"])
        Review(["Gửi tin duyệt lại"])
        Manage(["Thêm hoặc sửa danh mục, thương hiệu"])
        Create -. "«include»" .-> Validate
        Edit -. "«include»" .-> Validate
        Review -. "«extend» [ACTIVE/HIDDEN đổi hoặc REJECTED]" .-> Edit
        Save -. "«extend» [đã đăng nhập và chọn lưu]" .-> Detail
        Gallery -. "«extend» [thao tác vùng ảnh]" .-> Create
        Gallery -. "«extend» [thao tác vùng ảnh]" .-> Edit
        Lightbox -. "«extend» [bấm ảnh]" .-> Detail
    end
    Visitor --> Categories
    Visitor --> Search
    Visitor --> Detail
    Visitor --> Compare
    Visitor --> Lightbox
    Member --> Save
    Member --> Cart
    Member --> RemoveCart
    Seller --> Create
    Seller --> Mine
    Seller --> Edit
    Seller --> Hide
    Seller --> Gallery
    Admin --> Manage
```

Tạo/sửa tin dùng cùng validator; gửi duyệt lại chỉ chạy khi điều kiện đúng. Danh
sách tin cá nhân không phải danh sách công khai và không cho query tin của user khác.
Upload chấp nhận 1–5 ảnh/lần, tối đa 5 MB/ảnh; lưu gallery tối đa 5 ảnh với bìa ở
`imagesJson[0]`. Đổi ảnh ACTIVE/HIDDEN cũng phải về PENDING. So sánh đọc
`specsJson`; upload thuộc TV3, Lightbox và trang so sánh thuộc TV4.

### Hình 2.4 — Use Case Mua, Trao đổi, Giao dịch và Kiểm duyệt

```mermaid
flowchart LR
    Member["Người tham gia mua/bán (abstract)"]
    Authenticated["Người dùng đăng nhập (abstract)"]
    Seller["Người bán hoặc bên nhận đề nghị"]
    Admin["Quản trị viên"]
    subgraph System["uc Elade C2C — Purchase, Exchange, Transaction, Admin"]
        Buy(["Gửi yêu cầu mua"])
        ViewBuy(["Xem yêu cầu mua của tôi"])
        CancelBuy(["Hủy yêu cầu mua PENDING"])
        Offer(["Gửi đề nghị trao đổi"])
        ViewOffer(["Xem đề nghị trao đổi của tôi"])
        CancelOffer(["Hủy đề nghị trao đổi PENDING"])
        AcceptBuy(["Chấp nhận yêu cầu mua"])
        AcceptOffer(["Chấp nhận đề nghị trao đổi"])
        Reject(["Từ chối yêu cầu hoặc đề nghị"])
        LockOne(["Khóa một tin để tạo giao dịch mua"])
        LockTwo(["Khóa hai tin để tạo giao dịch đổi"])
        Confirm(["Xác nhận hoàn tất giao dịch của tôi"])
        CancelDeal(["Hủy giao dịch đang tiến hành"])
        Report(["Gửi báo cáo tin vi phạm"])
        Review(["Duyệt tin PENDING"])
        RejectListing(["Từ chối tin PENDING"])
        Resolve(["Xử lý báo cáo vi phạm"])
        Remove(["Gỡ tin bị báo cáo"])
        Accounts(["Khóa hoặc mở tài khoản"])
        Chat(["Chat 1-1 theo tin đăng (main Elade v2)"])
        Rating(["Đánh giá đối tác sau giao dịch (main Elade v2)"])
        Notifications(["UC-F05-04: Xem và đánh dấu đã đọc thông báo"])
        Bell(["UC-F04-06: Chuông thông báo Navbar"])
        DealHistory(["UC-F06-04: Lọc lịch sử và nhận thông báo giao dịch"])
        OfferNotice(["UC-F07-04: Nhận thông báo vòng đời trao đổi"])
        StatsAudit(["UC-F08-05: Xem thống kê và nhật ký kiểm duyệt"])
        AcceptBuy -. "«include»" .-> LockOne
        AcceptOffer -. "«include»" .-> LockTwo
        Remove -. "«extend» [rejectListing và cạnh trạng thái hợp lệ]" .-> Resolve
    end
    Member --> Buy
    Member --> ViewBuy
    Member --> CancelBuy
    Member --> Offer
    Member --> ViewOffer
    Member --> CancelOffer
    Member --> Confirm
    Member --> CancelDeal
    Member --> Report
    Member --> Chat
    Member --> Rating
    Member --> DealHistory
    Member --> OfferNotice
    Authenticated --> Notifications
    Authenticated --> Bell
    Seller --> AcceptBuy
    Seller --> AcceptOffer
    Seller --> Reject
    Admin --> Review
    Admin --> RejectListing
    Admin --> Resolve
    Admin --> Accounts
    Admin --> StatsAudit
```

Gửi, xem, hủy và xác nhận là các mục tiêu riêng, không gộp thành CRUD với tiền
điều kiện khác nhau. Bắt buộc khóa tin khi chấp nhận; chỉ gỡ tin khi tùy chọn và
state cho phép. Thông báo được phát bởi hành động nghiệp vụ trong cùng DB
transaction qua helper F02-05; Audit Log được ghi cùng thay đổi kiểm duyệt.
Chat và Review đã có trên main, chưa được cấp UC-Fxx trong bộ spec Sprint 3;
chỉ mô tả mục tiêu thực tế, không tự tạo mã của owner khác. F08-05 gồm cả Dashboard và Audit Log; F08-06 là bộ E2E, không phải mã riêng
cho Audit Log như bản mô tả cũ trong PDF. Phân quyền/ngoại lệ xem spec F05–F08.

## 3. Glossary và quy tắc nghiệp vụ chung

| Thuật ngữ | Nghĩa trong dự án |
|---|---|
| Listing | Tin bán một thiết bị, model Listing trong schema |
| Condition | Tình trạng thiết bị; khác Listing.status |
| PENDING | Tin chờ duyệt hoặc request/offer chờ xử lý, tùy entity |
| ACTIVE / HIDDEN | Tin đã duyệt đang công khai / tạm ẩn |
| REJECTED | Tin bị từ chối/gỡ, có thể gửi lại PENDING |
| IN_TRANSACTION | Tin bị khóa cho một giao dịch đang tiến hành |
| SOLD / EXCHANGED | Trạng thái cuối của tin sau giao dịch mua / đổi |
| PurchaseRequest | Yêu cầu mua; không phải Transaction và không phải thanh toán |
| ExchangeOffer | Đề nghị trao đổi bằng một thiết bị khác, có thể có khoản bù |
| Transaction | Giao dịch PURCHASE hoặc EXCHANGE; hoàn tất khi hai bên xác nhận |
| Shop | Hồ sơ cửa hàng của một chủ SELLER, quan hệ ownerId duy nhất |
| CartItem | Tin quan tâm; không phải giỏ thanh toán hoặc đơn hàng |
| Gallery / ảnh bìa | Mảng URL trong imagesJson; ảnh đầu là ảnh bìa; upload và lưu Listing là hai request riêng |
| Notification | Thông báo cá nhân có isRead và link điều hướng; API chỉ trả/đổi thông báo thuộc phiên |
| AdminAuditLog | Nhật ký hành động quản trị; không phải một actor hoặc lịch sử giao dịch người mua |
| Guard / Ownership | Kiểm tra phiên, role, trạng thái và quyền sở hữu ở server |
| AC / TC | Tiêu chí chấp nhận / kịch bản kiểm thử; it.each có thể tạo nhiều biến thể của một TC |

1. Chỉ Listing ACTIVE nhận yêu cầu mua/đổi mới; không tự gửi trên tin mình, không gửi trùng PENDING.
2. Tin mới chạy evaluateListingAutoModeration: AUTO_APPROVED tạo ACTIVE và thông báo, MANUAL_REVIEW tạo PENDING. Sửa ACTIVE/HIDDEN có đổi nội dung hoặc lưu REJECTED phải duyệt lại.
3. Lưu không đổi ACTIVE/HIDDEN giữ status/updatedAt; không tự bỏ ẩn PENDING.
4. Khóa một/hai listing cùng transaction khi chấp nhận; tối đa một giao dịch hiệu lực mỗi tin.
5. Hoàn tất cần cả hai xác nhận; PURCHASE → SOLD, EXCHANGE → hai tin EXCHANGED; hủy mở khóa ACTIVE.
6. IN_TRANSACTION/SOLD/EXCHANGED không cho sửa; SOLD/EXCHANGED không có cạnh trạng thái ra.
7. Tiền VND là số nguyên; auth dùng JWT httpOnly; role/status không lấy từ đăng ký client.
8. Schema hiện có 15 model, thêm Conversation, Message và Review bên cạnh Shop, CartItem, Notification và AdminAuditLog; imagesJson/specsJson là String JSON, không có ListingImage.
9. Upload kiểm tra MIME lẫn magic bytes JPEG/PNG/WebP; server sinh UUID, không dùng tên file client. Gallery mới/đổi chỉ nhận đường dẫn local hợp lệ, tối đa 5 ảnh; ảnh cũ không đổi được giữ lại.
10. Thông báo nghiệp vụ và Audit Log dùng transaction của hành động gốc để cùng commit/rollback; người dùng không được đọc/đánh dấu thông báo của tài khoản khác.

## 4. Danh mục 46 User Stories canonical F01–F08

Mỗi dòng dẫn đến spec gốc chứa Given/When/Then; không nhân bản hoặc đổi AC của
owner khác. Có 46 US, 120 AC và 172 TC canonical ở 8 feature. Bốn US Shop bổ trợ
ở mục 5 được giữ riêng, không cộng vào số đếm của script truy vết.

### F01 — 6 User Stories

| Mã US | Nhu cầu người dùng | Tiêu chí chấp nhận gốc |
|---|---|---|
| US-F01-01-01 | Là **Guest**, tôi muốn đăng ký tài khoản bằng email và mật khẩu để có thể đăng tin và tham gia giao dịch trên sàn. | `AC-F01-01-01-01`, `AC-F01-01-01-02`, `AC-F01-01-01-03` — [Spec](../specs/001-auth/spec.md) |
| US-F01-02-01 | Là **Guest**, tôi muốn đăng nhập vào tài khoản đã tạo để truy cập các chức năng cá nhân. | `AC-F01-02-01-01`, `AC-F01-02-01-02`, `AC-F01-02-01-03` — [Spec](../specs/001-auth/spec.md) |
| US-F01-03-01 | Là **Registered User**, tôi muốn đăng xuất để kết thúc phiên làm việc trên trình duyệt. | `AC-F01-03-01-01`, `AC-F01-03-01-02` — [Spec](../specs/001-auth/spec.md) |
| US-F01-04-01 | Là **Registered User / Admin**, tôi muốn hệ thống nhận diện đúng tài khoản đang đăng nhập và chặn truy cập trái phép phía server. | `AC-F01-04-01-01`, `AC-F01-04-01-02`, `AC-F01-04-01-03` — [Spec](../specs/001-auth/spec.md) |
| US-F01-04-02 | Là **Registered User**, tôi muốn cập nhật họ tên (`fullName`), số điện thoại (`phone`) và ảnh đại diện (`avatarUrl`) tại `/profile` để giữ thông tin liên hệ chính xác. | `AC-F01-04-02-01`, `AC-F01-04-02-02` — [Spec](../specs/001-auth/spec.md) |
| US-F01-05-01 | Là người dùng đã đăng nhập, tôi muốn đổi mật khẩu của mình sau khi xác nhận mật khẩu hiện tại để bảo vệ tài khoản. | `AC-F01-05-01-01`, `AC-F01-05-01-02`, `AC-F01-05-01-03`, `AC-F01-05-01-04`, `AC-F01-05-01-05` — [Spec](../specs/001-auth/spec.md) |

### F02 — 6 User Stories

| Mã US | Nhu cầu người dùng | Tiêu chí chấp nhận gốc |
|---|---|---|
| US-F02-01-01 | Là **Người dùng**, tôi muốn xem đầy đủ các danh mục thiết bị và số lượng tin đăng của từng danh mục để chọn lọc nhanh. | `AC-F02-01-01-01`, `AC-F02-01-01-02` — [Spec](../specs/002-catalog/spec.md) |
| US-F02-02-01 | Là **Người dùng / Module nội bộ**, tôi muốn xem danh sách thương hiệu và tra cứu chi tiết danh mục/thương hiệu theo `slug`. | `AC-F02-02-01-01`, `AC-F02-02-01-02`, `AC-F02-02-01-03` — [Spec](../specs/002-catalog/spec.md) |
| US-F02-03-01 | Là **Hệ thống**, tôi muốn mọi chuyển trạng thái đều đi qua state machine tập trung để ngăn sai lệch trạng thái nghiệp vụ. | `AC-F02-03-01-01`, `AC-F02-03-01-02` — [Spec](../specs/002-catalog/spec.md) |
| US-F02-04-01 | Là **Admin**, tôi muốn thêm mới và chỉnh sửa danh mục hoặc thương hiệu để mở rộng loại thiết bị hỗ trợ trên sàn. | `AC-F02-04-01-01`, `AC-F02-04-01-02` — [Spec](../specs/002-catalog/spec.md) |
| US-F02-05-01 | Là **Developer các phân hệ**, tôi muốn có sẵn bảng CSDL, hằng số và helper chạy được trong `prisma.$transaction` để ghi nhận thông báo và nhật ký kiểm duyệt nhất quán. | `AC-F02-05-01-01`, `AC-F02-05-01-02` — [Spec](../specs/002-catalog/spec.md) |
| US-F02-05-02 | Là **Hệ thống**, tôi muốn `getCategoryBySlug` và `getBrandBySlug` đếm tin `ACTIVE` trực tiếp ở tầng CSDL để giảm dữ liệu truyền tải và đạt mục tiêu hiệu năng WBS 2.2. | `AC-F02-05-02-01` — [Spec](../specs/002-catalog/spec.md) |

### F03 — 5 User Stories

| Mã US | Nhu cầu người dùng | Tiêu chí chấp nhận gốc |
|---|---|---|
| US-F03-01-01 | Là **Người bán**, tôi muốn đăng tin bán thiết bị kèm giá, tình trạng, thông số và tùy chọn nhận trao đổi để chờ Admin duyệt hiển thị. | `AC-F03-01-01-01`, `AC-F03-01-01-02`, `AC-F03-01-01-03` — [Spec](../specs/003-listing/spec.md) |
| US-F03-02-01 | Là **Người bán**, tôi muốn xem, lọc theo trạng thái và phân trang tất cả tin đăng của riêng mình để tiện quản lý. | `AC-F03-02-01-01`, `AC-F03-02-01-02`, `AC-F03-02-01-03` — [Spec](../specs/003-listing/spec.md) |
| US-F03-03-01 | Là **Chủ tin**, tôi muốn sửa thông tin thiết bị hợp lệ và gửi duyệt lại khi cần thiết. | `AC-F03-03-01-01`, `AC-F03-03-01-02`, `AC-F03-03-01-03`, `AC-F03-03-01-04` — [Spec](../specs/003-listing/spec.md) |
| US-F03-04-01 | Là **Chủ tin**, tôi muốn tạm ẩn tin đang bán và bỏ ẩn lại khi sẵn sàng mà không phải tạo tin mới. | `AC-F03-04-01-01`, `AC-F03-04-01-02` — [Spec](../specs/003-listing/spec.md) |
| US-F03-05-01 | Là người bán, tôi muốn tải ảnh thiết bị từ máy và chọn ảnh bìa để người mua xem được tình trạng thiết bị. | `AC-F03-05-01-01`, `AC-F03-05-01-02`, `AC-F03-05-01-03`, `AC-F03-05-01-04`, `AC-F03-05-01-05` — [Spec](../specs/003-listing/spec.md) |

### F04 — 6 User Stories

| Mã US | Nhu cầu người dùng | Tiêu chí chấp nhận gốc |
|---|---|---|
| US-F04-01-01 | Là **Người dùng**, tôi muốn xem nhanh các danh mục, tin mới đăng và tin nhận trao đổi ngay tại trang chủ. | `AC-F04-01-01-01` — [Spec](../specs/004-discovery/spec.md) |
| US-F04-02-01 | Là **Người mua / Người trao đổi**, tôi muốn lọc thiết bị theo từ khóa, danh mục, hãng, tình trạng, khoảng giá và tùy chọn trao đổi để tìm đúng máy cần. | `AC-F04-02-01-01`, `AC-F04-02-01-02` — [Spec](../specs/004-discovery/spec.md) |
| US-F04-03-01 | Là **Người dùng**, tôi muốn xem đầy đủ hình ảnh, bảng thông số kỹ thuật, người bán và các nút mua/trao đổi/báo cáo của tin hợp lệ. | `AC-F04-03-01-01`, `AC-F04-03-01-02`, `AC-F04-03-01-03` — [Spec](../specs/004-discovery/spec.md) |
| US-F04-04-01 | Là **Người mua / Người trao đổi**, tôi muốn lưu các tin đăng đang quan tâm vào giỏ (`CartItem`) để dễ so sánh và quay lại xem sau. | `AC-F04-04-01-01`, `AC-F04-04-01-02` — [Spec](../specs/004-discovery/spec.md) |
| US-F04-05-01 | Là **Người mua / Người trao đổi**, tôi muốn chọn 2–3 thiết bị để so sánh giá, tình trạng, hỗ trợ trao đổi và toàn bộ thông số kỹ thuật (`specsJson`) cạnh nhau nhằm chọn đúng thiết bị phù hợp. | `AC-F04-05-01-01`, `AC-F04-05-01-02`, `AC-F04-05-01-03` — [Spec](../specs/004-discovery/spec.md) |
| US-F04-06-01 | Là **Người dùng**, tôi muốn nhận thông báo ngay trên thanh điều hướng và phóng to thư viện ảnh thiết bị trên trang chi tiết để thao tác nhanh và kiểm tra máy rõ hơn. | `AC-F04-06-01-01`, `AC-F04-06-01-02` — [Spec](../specs/004-discovery/spec.md) |

### F05 — 4 User Stories

| Mã US | Nhu cầu người dùng | Tiêu chí chấp nhận gốc |
|---|---|---|
| US-F05-01-01 | Là **Người mua**, tôi muốn gửi yêu cầu mua thiết bị theo giá niêm yết (`0`) hoặc mức giá đề xuất kèm lời nhắn để người bán xem xét chấp nhận. | `AC-F05-01-01-01`, `AC-F05-01-01-02`, `AC-F05-01-01-03` — [Spec](../specs/005-purchase/spec.md) |
| US-F05-02-01 | Là **Người mua**, tôi muốn xem danh sách yêu cầu mua của mình, lọc theo trạng thái (`PENDING`/`ACCEPTED`/`REJECTED`/`CANCELLED`) và xem thông tin tin đăng đính kèm để theo dõi tiến độ. | `AC-F05-02-01-01`, `AC-F05-02-01-02` — [Spec](../specs/005-purchase/spec.md) |
| US-F05-03-01 | Là **Người mua**, tôi muốn hủy yêu cầu mua đang ở trạng thái `PENDING` khi thay đổi ý định trước khi người bán chấp nhận. | `AC-F05-03-01-01`, `AC-F05-03-01-02` — [Spec](../specs/005-purchase/spec.md) |
| US-F05-04-01 | Là người dùng đã đăng nhập, tôi muốn xem và quản lý trạng thái đã đọc của thông báo cá nhân. Khi là người bán, tôi muốn được thông báo về yêu cầu mua mới hoặc bị hủy để xử lý kịp thời. | `AC-F05-04-01-01`, `AC-F05-04-01-02`, `AC-F05-04-01-03`, `AC-F05-04-01-04`, `AC-F05-04-01-05`, `AC-F05-04-01-06`, `AC-F05-04-01-07`, `AC-F05-04-01-08` — [Spec](../specs/005-purchase/spec.md) |

### F06 — 6 User Stories

| Mã US | Nhu cầu người dùng | Tiêu chí chấp nhận gốc |
|---|---|---|
| US-F06-01-01 | Là **Người bán**, tôi muốn chấp nhận một yêu cầu mua để khóa thiết bị cho giao dịch và tự động từ chối các yêu cầu cạnh tranh khác. | `AC-F06-01-01-01`, `AC-F06-01-01-02` — [Spec](../specs/006-transaction/spec.md) |
| US-F06-02-01 | Là **Người bán**, tôi muốn từ chối yêu cầu mua không phù hợp mà vẫn giữ tin đang bán bình thường. | `AC-F06-02-01-01`, `AC-F06-02-01-02` — [Spec](../specs/006-transaction/spec.md) |
| US-F06-03-01 | Là **Người mua / Người bán**, tôi muốn giao dịch chỉ hoàn tất khi cả hai bên đã xác nhận để đảm bảo công bằng. | `AC-F06-03-01-01`, `AC-F06-03-01-02` — [Spec](../specs/006-transaction/spec.md) |
| US-F06-03-02 | Là **Người mua / Người bán**, tôi muốn hủy giao dịch đang `IN_PROGRESS` khi không thống nhất được để thiết bị được mở bán lại. | `AC-F06-03-02-01`, `AC-F06-03-02-02` — [Spec](../specs/006-transaction/spec.md) |
| US-F06-03-03 | Là **Hai bên tham gia giao dịch trao đổi**, tôi muốn khi cả hai xác nhận hoàn tất thì cả hai thiết bị cùng chuyển sang `EXCHANGED`, và khi một bên hủy thì cả hai thiết bị cùng được mở khóa về `ACTIVE`. | `AC-F06-03-03-01`, `AC-F06-03-03-02` — [Spec](../specs/006-transaction/spec.md) |
| US-F06-04-01 | Là người tham gia giao dịch, tôi muốn nhận thông báo khi đối tác thực hiện thao tác và lọc danh sách để tìm giao dịch cần theo dõi. | `AC-F06-04-01-01`, `AC-F06-04-02-01`, `AC-F06-04-03-01`, `AC-F06-04-04-01` — [Spec](../specs/006-transaction/spec.md) |

### F07 — 7 User Stories

| Mã US | Nhu cầu người dùng | Tiêu chí chấp nhận gốc |
|---|---|---|
| US-F07-01-01 | Là **Người đề nghị B**, tôi muốn hệ thống kiểm tra chặt chẽ tính hợp lệ của hai thiết bị và tiền bù trước khi tạo đề nghị trao đổi. | `AC-F07-01-01-01`, `AC-F07-01-01-02` — [Spec](../specs/007-exchange/spec.md) |
| US-F07-01-02 | Gửi và xem đề nghị qua API có xác thực | `AC-F07-01-02-01`, `AC-F07-01-02-02` — [Spec](../specs/007-exchange/spec.md) |
| US-F07-02-01 | Là **Người nhận A**, tôi muốn chấp nhận đề nghị trao đổi để khóa đồng thời cả hai thiết bị vào một giao dịch `EXCHANGE`. | `AC-F07-02-01-01`, `AC-F07-02-01-02` — [Spec](../specs/007-exchange/spec.md) |
| US-F07-02-02 | Từ chối và hủy đề nghị theo đúng quyền | `AC-F07-02-02-01` — [Spec](../specs/007-exchange/spec.md) |
| US-F07-04-01 | Là người tham gia trao đổi, tôi muốn nhận thông báo đúng lúc đề nghị được gửi, chấp nhận, từ chối hoặc hủy để theo dõi hành động của đối phương. | `AC-F07-04-01-01`, `AC-F07-04-01-02`, `AC-F07-04-01-03`, `AC-F07-04-01-04` — [Spec](../specs/007-exchange/spec.md) |
| US-F07-04-02 | Là người đã gửi đề nghị hoặc yêu cầu mua, tôi muốn được biết khi yêu cầu bị từ chối tự động và thông báo phải nhất quán với trạng thái đã lưu. | `AC-F07-04-02-01`, `AC-F07-04-02-02`, `AC-F07-04-02-03`, `AC-F07-04-02-04`, `AC-F07-04-02-05` — [Spec](../specs/007-exchange/spec.md) |
| US-F07-03-01 | Xem và thao tác đề nghị trao đổi | `AC-F07-03-01-01`, `AC-F07-03-01-02` — [Spec](../specs/007-exchange/spec.md) |

### F08 — 6 User Stories

| Mã US | Nhu cầu người dùng | Tiêu chí chấp nhận gốc |
|---|---|---|
| US-F08-01-01 | Là **Registered User**, tôi muốn báo cáo tin đăng có dấu hiệu lừa đảo/vi phạm kèm lý do để Admin kiểm tra và xử lý. | `AC-F08-01-01-01`, `AC-F08-01-01-02`, `AC-F08-01-01-03` — [Spec](../specs/008-admin-report/spec.md) |
| US-F08-02-01 | Là **Admin**, tôi muốn duyệt hoặc từ chối tin đăng `PENDING` để chỉ các tin hợp lệ mới hiển thị công khai trên sàn. | `AC-F08-02-01-01`, `AC-F08-02-01-02` — [Spec](../specs/008-admin-report/spec.md) |
| US-F08-03-01 | Là **Admin**, tôi muốn đánh dấu báo cáo là `RESOLVED` (kèm tùy chọn từ chối tin vi phạm ngay trong cùng giao dịch) hoặc `DISMISSED` kèm ghi chú `adminNote`. | `AC-F08-03-01-01`, `AC-F08-03-01-02` — [Spec](../specs/008-admin-report/spec.md) |
| US-F08-04-01 | Là **Admin**, tôi muốn khóa hoặc mở khóa tài khoản `USER` thường vi phạm để ngăn chặn hành vi xấu ngay lập tức. | `AC-F08-04-01-01`, `AC-F08-04-01-02` — [Spec](../specs/008-admin-report/spec.md) |
| US-F08-05-01 | Là **Admin**, tôi muốn xem số liệu thống kê theo trạng thái và nhật ký các thao tác kiểm duyệt để giám sát vận hành sàn minh bạch. | `AC-F08-05-01-01`, `AC-F08-05-01-02`, `AC-F08-05-02-01` — [Spec](../specs/008-admin-report/spec.md) |
| US-F08-06-01 | Là **QA / Test Lead**, tôi muốn chạy bộ kiểm thử tự động cho `E2E-01`..`E2E-04` (cả tầng tích hợp route và trình duyệt qua driver ngoài) mà không thêm package mới vào `package.json`. | `AC-F08-06-01-01` — [Spec](../specs/008-admin-report/spec.md) |


## 5. Bốn User Stories API Shop tương thích — không tính vào 46 US canonical

Phụ lục mô tả API Shop tương thích vẫn có trên main; các trang Shop/Upgrade cũ
đã được gỡ và không phải điều kiện tạo tin. Không triển khai thêm F09 hoặc sửa spec owner khác.
Nguồn kiểm chứng: [tests/shop.test.ts](../../tests/shop.test.ts),
[service Shop](../../src/features/shop/service.ts),
[validator Shop](../../src/features/shop/validation.ts) và các route dưới đây.
Các AC-SHP là mã tài liệu Shop; không giả định chúng đã được script F01–F08 lập chỉ mục.

### US-SHP-01 — Nâng cấp tài khoản mở Shop

Là Thành viên ở vai trò người mua, tôi muốn mở Shop để có quyền SELLER và đăng bán thiết bị.

- **AC-SHP-01-01:** Given USER ACTIVE chưa có Shop, When POST `/api/shop/upgrade`
  với input hợp lệ, Then trả 201, tạo Shop gắn ownerId từ phiên và đổi role SELLER
  trong cùng transaction; mặc định chưa được xác minh.
- **AC-SHP-01-02:** Given Guest/LOCKED/ADMIN, When nâng cấp, Then trả lần lượt
  401/403/403, không tạo Shop. Đã có Shop hoặc đã SELLER trả 409.
- **AC-SHP-01-03:** Given body sai hoặc slug chỉ định đã tồn tại, When gửi nâng cấp,
  Then trả 400 hoặc 409 và không để lại thay đổi nửa chừng; slug không chỉ định được tạo từ tên.

Nguồn: [POST upgrade](../../src/app/api/shop/upgrade/route.ts), upgradeUserToShop.

### US-SHP-02 — Cập nhật hồ sơ và giao diện Shop của mình

Là chủ Shop, tôi muốn cập nhật tên, ảnh, mô tả, liên hệ, khu vực và màu giao diện.

- **AC-SHP-02-01:** Given SELLER ACTIVE, When PATCH `/api/shop/me` với input hợp lệ,
  Then trả 200 và chỉ cập nhật Shop truy ra từ ownerId của phiên.
- **AC-SHP-02-02:** Given người chưa đủ vai trò hoặc chưa mở Shop, When cập nhật,
  Then trả 401/403; không được dùng payload để chọn Shop của người khác.
- **AC-SHP-02-03:** Given tên/slug/theme/ảnh/phone sai hoặc slug thuộc Shop khác,
  When lưu, Then trả 400/409. isVerified và ownerId không được tự gán qua form.

Nguồn: [GET/PATCH me](../../src/app/api/shop/me/route.ts), getMyShop/updateMyShop.
Ảnh Shop là dữ liệu avatar theo validator Shop; không đồng nhất với imagesJson của Listing.

### US-SHP-03 — Xem danh sách Shop và gian hàng công khai

Là người truy cập, tôi muốn tìm Shop và xem các thiết bị công khai của cửa hàng.

- **AC-SHP-03-01:** Given có Shop công khai, When GET `/api/shops` với q tùy chọn,
  Then trả danh sách theo service, không bắt buộc phiên đăng nhập.
- **AC-SHP-03-02:** Given Shop tồn tại, When GET `/api/shops/[slug]`, Then trả hồ sơ
  gian hàng và các listing ACTIVE; không lộ passwordHash hay tin ẩn/chờ duyệt.
- **AC-SHP-03-03:** Given không tìm thấy gian hàng, When GET chi tiết, Then trả
  404 NOT_FOUND; main đã gỡ UI `/shops` và `/shops/[slug]`, chỉ còn hợp đồng API tương thích.

Nguồn: [danh sách](../../src/app/api/shops/route.ts),
[chi tiết](../../src/app/api/shops/[slug]/route.ts), listPublicShops/getShopStorefront.

### US-SHP-04 — Admin xác minh hoặc bỏ xác minh Shop

Là Quản trị viên, tôi muốn quản lý huy hiệu xác minh của Shop.

- **AC-SHP-04-01:** Given ADMIN ACTIVE và Shop tồn tại, When PATCH
  `/api/admin/shops/[id]/verify` với isVerified boolean, Then trả 200 và cập nhật đúng Shop.
- **AC-SHP-04-02:** Given Guest hoặc tài khoản thường, When gọi API, Then trả
  401/403; khác origin bị chặn; người bán không thể tự xác minh Shop qua API hồ sơ.
- **AC-SHP-04-03:** Given body thiếu/sai boolean hoặc Shop không tồn tại, When
  xác minh, Then trả 400/404 theo route/service, không tạo Shop thay thế.

Nguồn: [route xác minh](../../src/app/api/admin/shops/[id]/verify/route.ts),
setShopVerifiedByAdmin trong service Admin (TV8).

## 6. Chỉ mục 39 Use Case và phối hợp

Số đếm xác nhận từ tám spec và [ma trận truy vết](../specs/traceability-matrix.md).
Một TC canonical có thể chạy nhiều bộ dữ liệu Vitest; 172 TC không đồng nghĩa
172 lượt test. Các diagram Hình 2.1–2.4 là góc nhìn tổng hợp và có thể tách một
UC thành các hành vi con; bảng sau là danh mục ID chính thức.

| Feature / Owner | UC | US | AC | TC | SRS |
|---|---:|---:|---:|---:|---|
| F01 / TV1 | 5 | 6 | 18 | 19 | [SRS F01](module-tv1-auth.md) |
| F02 / TV2 | 5 | 6 | 12 | 12 | [SRS F02](module-tv2-catalog.md) |
| F03 / TV3 | 5 | 5 | 17 | 36 | [SRS F03](module-tv3-listing.md) |
| F04 / TV4 | 6 | 6 | 13 | 13 | [SRS F04](module-tv4-discovery.md) |
| F05 / TV5 | 4 | 4 | 15 | 19 | [SRS F05](module-tv5-purchase.md) |
| F06 / TV6 | 4 | 6 | 14 | 31 | [SRS F06](module-tv6-transaction.md) |
| F07 / TV7 | 4 | 7 | 18 | 24 | [SRS F07](module-tv7-exchange.md) |
| F08 / TV8 | 6 | 6 | 13 | 18 | [SRS F08](module-tv8-admin-report.md) |
| **Tổng** | **39** | **46** | **120** | **172** | **8 phân hệ** |

| Feature | Mã UC | Mục tiêu/phạm vi theo spec hiện hành | Nguồn |
|---|---|---|---|
| F01 | UC-F01-01 | Đăng ký tài khoản mới | [Spec](../specs/001-auth/spec.md) |
| F01 | UC-F01-02 | Đăng nhập hệ thống | [Spec](../specs/001-auth/spec.md) |
| F01 | UC-F01-03 | Đăng xuất | [Spec](../specs/001-auth/spec.md) |
| F01 | UC-F01-04 | Xem hồ sơ phiên hiện tại & Kiểm tra phân quyền | [Spec](../specs/001-auth/spec.md) |
| F01 | UC-F01-05 | Đổi mật khẩu tài khoản (Sprint 3) | [Spec](../specs/001-auth/spec.md) |
| F02 | UC-F02-01 | Lấy danh sách danh mục thiết bị | [Spec](../specs/002-catalog/spec.md) |
| F02 | UC-F02-02 | Lấy danh sách thương hiệu | [Spec](../specs/002-catalog/spec.md) |
| F02 | UC-F02-03 | Kiểm soát chuyển trạng thái dùng chung (State Machine) | [Spec](../specs/002-catalog/spec.md) |
| F02 | UC-F02-04 | Quản trị danh mục & thương hiệu (Admin — Sprint 2) | [Spec](../specs/002-catalog/spec.md) |
| F02 | UC-F02-05 | Nền tảng Thông báo, Nhật ký kiểm duyệt & Tối ưu truy vấn Catalog (Sprint 3) | [Spec](../specs/002-catalog/spec.md) |
| F03 | UC-F03-01 | Tạo tin đăng mới | [Spec](../specs/003-listing/spec.md) |
| F03 | UC-F03-02 | Xem danh sách tin đăng của tôi | [Spec](../specs/003-listing/spec.md) |
| F03 | UC-F03-03 | Chỉnh sửa tin đăng | [Spec](../specs/003-listing/spec.md) |
| F03 | UC-F03-04 | Ẩn / Bỏ ẩn tin đăng | [Spec](../specs/003-listing/spec.md) |
| F03 | UC-F03-05 | Upload ảnh trực tiếp và quản lý gallery tin đăng | [Spec](../specs/003-listing/spec.md) |
| F04 | UC-F04-01 | Khám phá Trang chủ | [Spec](../specs/004-discovery/spec.md) |
| F04 | UC-F04-02 | Tìm kiếm và Lọc đa tiêu chí | [Spec](../specs/004-discovery/spec.md) |
| F04 | UC-F04-03 | Xem chi tiết thiết bị & Bảng thông số kỹ thuật | [Spec](../specs/004-discovery/spec.md) |
| F04 | UC-F04-04 | Lưu tin vào Giỏ / Danh sách quan tâm (CartItem) | [Spec](../specs/004-discovery/spec.md) |
| F04 | UC-F04-05 | So sánh cấu hình thiết bị (specsJson) | [Spec](../specs/004-discovery/spec.md) |
| F04 | UC-F04-06 | Chuông thông báo trên Navbar & Lightbox thư viện ảnh | [Spec](../specs/004-discovery/spec.md) |
| F05 | UC-F05-01 | Gửi yêu cầu mua thiết bị | [Spec](../specs/005-purchase/spec.md) |
| F05 | UC-F05-02 | Xem & Lọc danh sách yêu cầu mua của tôi | [Spec](../specs/005-purchase/spec.md) |
| F05 | UC-F05-03 | Hủy yêu cầu mua đang chờ xử lý | [Spec](../specs/005-purchase/spec.md) |
| F05 | UC-F05-04 | Quản lý thông báo cá nhân và thông báo yêu cầu mua | [Spec](../specs/005-purchase/spec.md) |
| F06 | UC-F06-01 | Chấp nhận yêu cầu mua (Chống Double-Booking) | [Spec](../specs/006-transaction/spec.md) |
| F06 | UC-F06-02 | Từ chối yêu cầu mua | [Spec](../specs/006-transaction/spec.md) |
| F06 | UC-F06-03 | Xác nhận hoàn tất & Hủy giao dịch | [Spec](../specs/006-transaction/spec.md) |
| F06 | UC-F06-04 | Thông báo trạng thái giao dịch & Lọc lịch sử | [Spec](../specs/006-transaction/spec.md) |
| F07 | UC-F07-01 | Kiểm tra điều kiện & Gửi đề nghị trao đổi | [Spec](../specs/007-exchange/spec.md) |
| F07 | UC-F07-02 | Chấp nhận, Từ chối & Hủy đề nghị trao đổi | [Spec](../specs/007-exchange/spec.md) |
| F07 | UC-F07-04 | Thông báo tự động trong vòng đời đề nghị trao đổi | [Spec](../specs/007-exchange/spec.md) |
| F07 | UC-F07-03 | Quản lý đề nghị trên giao diện | [Spec](../specs/007-exchange/spec.md) |
| F08 | UC-F08-01 | Báo cáo tin đăng vi phạm | [Spec](../specs/008-admin-report/spec.md) |
| F08 | UC-F08-02 | Admin duyệt / từ chối tin đăng chờ duyệt | [Spec](../specs/008-admin-report/spec.md) |
| F08 | UC-F08-03 | Admin xử lý báo cáo vi phạm | [Spec](../specs/008-admin-report/spec.md) |
| F08 | UC-F08-04 | Admin khóa / mở khóa tài khoản người dùng | [Spec](../specs/008-admin-report/spec.md) |
| F08 | UC-F08-05 | Thống kê tổng quan & Nhật ký kiểm duyệt Admin | [Spec](../specs/008-admin-report/spec.md) |
| F08 | UC-F08-06 | Tự động hóa kiểm thử E2E (`E2E-01`..`E2E-04`) | [Spec](../specs/008-admin-report/spec.md) |

UC-LST/US-LST là alias lịch sử của F03. Không tự đánh lại ID feature khác.
UC-F02-03/05 gồm quy tắc/helper/hạ tầng; UC-F08-06 là kiểm thử E2E, không tạo
màn hình nghiệp vụ mới. Riêng F08, spec hiện hành gộp Dashboard/Audit Log vào
UC-F08-05 và dùng UC-F08-06 cho E2E; đây là khác biệt với cách gọi trong PDF.

Class, ERD, architecture/deployment toàn hệ thống thuộc TV2. Activity/Sequence
chung tham chiếu [activity-diagram](../diagrams/activity-diagram.md) và
[sequence-diagram](../diagrams/sequence-diagram.md); TV3 không sửa các file này.

## 7. Đối chiếu PDF PTTK/SRS Sprint 3 và bàn giao

| Phần PDF giao TV3 (trang 2, 4) | Nội dung bàn giao |
|---|---|
| Tổng quan và sơ đồ UC có Sprint 3 | Phạm vi mục 1; bốn sơ đồ Hình 2.1–2.4 và actor hierarchy Hình 2.0; danh mục đủ 39 UC ở mục 6 |
| Đồng bộ bảng phân hệ và US/AC/TC | 8 phân hệ, 46 US/120 AC/172 TC theo spec; không cộng 4 US Shop bổ trợ vào số canonical |
| Upload local và phạm vi sản phẩm | Thư mục public/uploads/listings, imagesJson/gallery/bìa và Out-of-Scope ở mục 1, 3 |
| Đặc tả UC-F03-05 | [SRS TV3](module-tv3-listing.md), mục 3–8; Activity Hình 9.12, Sequence Hình 9.13 và Class/Module Hình 9.11 |
| Mục lục và kiểm chứng | [README SRS](README.md); [tasks T016–T018](../specs/003-listing/tasks.md) ghi kết quả render, check/build/trace thực tế |

Hồ sơ Sprint 2 trước đây (BUG-F03-01, 12 ca UI, 38 mục US ở mốc 2026-12-11)
là bằng chứng lịch sử trong [tasks TV3](../specs/003-listing/tasks.md)
và tasks, không dùng làm số đếm Sprint 3. Không suy ra Pass từ nội dung PDF.
Giới hạn phục vụ ảnh mới với npm start vẫn là điểm phối hợp TV2 ở T015;
luồng local hiện dùng npm run dev, không mở rộng yêu cầu triển khai production.

Sau main d63dab6, liên kết spec dùng docs/specs và các số đếm kiểm thử cũ chỉ là
mốc lịch sử. Script trace gốc đã bị main xóa; kết quả chạy lại/kiểm tra bổ trợ
được ghi ở T021, không tự khôi phục file ngoài phân vùng.

Nguồn Mermaid được commit trong Markdown, SVG/ảnh/log mới giữ local tại
`src/features/listing/evidence/final-report/sprint-3-docs/` để dùng cho báo cáo/PR.
Không xác nhận thay video, slide hoặc tài liệu owner khác. Người dùng tự tạo PR
vào main; cần ít nhất một thành viên khác approve và **Create a merge commit**.
