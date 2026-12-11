# SRS — Tổng quan và danh mục User Stories ElectroSwap C2C

**Nhóm 5 — IT3180 · Tổng hợp: TV3 (BA Lead) · Cập nhật: 2026-12-11.**
Bản khởi tạo do TV1 soạn; bản này đồng bộ theo 8 feature spec và code đã tích hợp.

## 1. Phạm vi, nguồn và quy tắc đọc

Sàn C2C chạy local hỗ trợ đăng bán, khám phá, lưu tin quan tâm, gửi yêu cầu mua,
đề nghị trao đổi, xác nhận giao dịch hai chiều và kiểm duyệt. Tiền/giao nhận được
hai bên thỏa thuận bên ngoài; không có thanh toán trực tuyến, vận chuyển, chat,
rating, đấu giá hoặc triển khai cloud.

Nguồn chính: [constitution](../../.specify/memory/constitution.md),
[AGENTS](../../AGENTS.md), [phân công Sprint 2](../../SPRINT-2-ASSIGNMENT.md),
8 spec trong `specs/001-auth` đến `specs/008-admin-report` và route/service thật.
PDF hoàn thiện dự án và diagram-standards do người dùng gửi là checklist đối chiếu;
số liệu trong PDF là ảnh chụp thời điểm trước, không thay thế kết quả chạy hiện tại.

TV3 chỉ sửa các file thuộc vùng mình. Thay cho ba đường dẫn mới trong PDF, danh mục
US và sơ đồ UC được lưu tại file này; 12 ca UI nằm trong README feature listing.
Không sửa các file tổng hợp UML của TV2 hoặc tài liệu kiểm thử của TV8.

## 2. Actor và phân quyền

| Actor nghiệp vụ | Giá trị trong code | Quyền/bối cảnh |
|---|---|---|
| Khách vãng lai | Chưa có phiên, không phải role DB | Đọc tin/cửa hàng công khai, đăng ký/đăng nhập |
| Người dùng đã đăng nhập (abstract) | User ACTIVE, phiên JWT hợp lệ | Hồ sơ và chức năng theo role/ownership |
| Người mua | USER | Gửi yêu cầu mua, lưu tin, mở Shop |
| Người bán | SELLER | Đăng tin, quản lý tin/Shop của mình; tham gia mua/đổi theo điều kiện nghiệp vụ |
| Quản trị viên | ADMIN | Kiểm duyệt, xử lý báo cáo, quản trị danh mục, tài khoản và xác minh Shop |

Một tài khoản có một giá trị role tại một thời điểm; USER nâng cấp Shop thành
SELLER. Kế thừa actor là kế thừa khả năng nghiệp vụ, không phải kế thừa bảng User.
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
tham gia mua/bán. Buyer/Seller/Admin tương ứng USER/SELLER/ADMIN. Mermaid flowchart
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
    subgraph System["uc ElectroSwap C2C — Tổng quan"]
        Browse(["Khám phá và xem thiết bị"])
        Store(["Xem cửa hàng công khai"])
        Profile(["Xem hồ sơ cá nhân"])
        Cart(["Quản lý tin quan tâm"])
        Post(["Đăng tin thiết bị"])
        Own(["Quản lý tin bán của tôi"])
        Buy(["Gửi yêu cầu mua"])
        Exchange(["Gửi đề nghị trao đổi"])
        Confirm(["Xác nhận hoàn tất giao dịch"])
        Cancel(["Hủy giao dịch đang tiến hành"])
        Report(["Báo cáo tin vi phạm"])
        Moderate(["Kiểm duyệt tin và báo cáo"])
        Catalog(["Quản trị danh mục và tài khoản"])
        Session(["Kiểm tra phiên đăng nhập"])
        Post -. "«include»" .-> Session
        Buy -. "«include»" .-> Session
    end
    Visitor --> Browse
    Visitor --> Store
    Member --> Profile
    Market --> Cart
    Market --> Buy
    Market --> Exchange
    Market --> Confirm
    Market --> Cancel
    Market --> Report
    Seller --> Post
    Seller --> Own
    Admin --> Moderate
    Admin --> Catalog
```

Đây là góc nhìn tổng quan; chi tiết mục tiêu/ngoại lệ nằm ở ba cụm dưới và SRS owner.
Một actor abstract nối UC chung để biểu diễn OR giữa các vai trò kế thừa.

### Hình 2.2 — Use Case Tài khoản và Cửa hàng

```mermaid
flowchart LR
    Guest["Khách vãng lai"]
    Visitor["Người truy cập (abstract)"]
    Member["Người dùng đăng nhập (abstract)"]
    Buyer["Người mua USER"]
    Seller["Người bán SELLER"]
    Admin["Quản trị viên"]
    subgraph System["uc ElectroSwap C2C — Auth và Shop"]
        Register(["Đăng ký tài khoản"])
        Login(["Đăng nhập"])
        Logout(["Đăng xuất"])
        ViewProfile(["Xem hồ sơ cá nhân"])
        EditProfile(["Cập nhật hồ sơ"])
        Upgrade(["Nâng cấp tài khoản mở Shop"])
        CreateShop(["Khởi tạo Shop gắn với chủ sở hữu"])
        EditShop(["Cập nhật Shop của tôi"])
        Directory(["Xem danh sách Shop"])
        Storefront(["Xem gian hàng công khai"])
        Verify(["Xác minh hoặc bỏ xác minh Shop"])
        Upgrade -. "«include»" .-> CreateShop
        EditProfile -. "«extend» [chọn lưu hồ sơ]" .-> ViewProfile
    end
    Guest --> Register
    Guest --> Login
    Member --> Logout
    Member --> ViewProfile
    Buyer --> Upgrade
    Seller --> EditShop
    Visitor --> Directory
    Visitor --> Storefront
    Admin --> Verify
```

Mở Shop luôn tạo Shop và nâng role trong cùng transaction. Cập nhật hồ sơ mở rộng
việc xem hồ sơ tại điểm người dùng chọn lưu, không bắt buộc mỗi lần xem.

### Hình 2.3 — Use Case Danh mục, Tin đăng, Khám phá và Giỏ quan tâm

```mermaid
flowchart LR
    Visitor["Người truy cập (abstract)"]
    Member["Người tham gia mua/bán (abstract)"]
    Seller["Người bán, chủ tin"]
    Admin["Quản trị viên"]
    subgraph System["uc ElectroSwap C2C — Catalog, Listing, Discovery, Cart"]
        Categories(["Tra cứu danh mục và thương hiệu"])
        Search(["Tìm và lọc thiết bị"])
        Detail(["Xem chi tiết thiết bị"])
        Save(["Lưu tin quan tâm"])
        Cart(["Xem danh sách tin quan tâm"])
        RemoveCart(["Gỡ tin khỏi danh sách quan tâm"])
        Create(["Đăng tin thiết bị"])
        Mine(["Xem tin của tôi"])
        Edit(["Sửa nội dung tin"])
        Hide(["Ẩn hoặc bỏ ẩn tin"])
        Validate(["Kiểm tra thông tin thiết bị"])
        Review(["Gửi tin duyệt lại"])
        Manage(["Thêm hoặc sửa danh mục, thương hiệu"])
        Create -. "«include»" .-> Validate
        Edit -. "«include»" .-> Validate
        Review -. "«extend» [ACTIVE/HIDDEN đổi hoặc REJECTED]" .-> Edit
        Save -. "«extend» [đã đăng nhập và chọn lưu]" .-> Detail
    end
    Visitor --> Categories
    Visitor --> Search
    Visitor --> Detail
    Member --> Save
    Member --> Cart
    Member --> RemoveCart
    Seller --> Create
    Seller --> Mine
    Seller --> Edit
    Seller --> Hide
    Admin --> Manage
```

Tạo/sửa tin dùng cùng validator; gửi duyệt lại chỉ chạy khi điều kiện đúng. Danh
sách tin cá nhân không phải danh sách công khai và không cho query tin của user khác.

### Hình 2.4 — Use Case Mua, Trao đổi, Giao dịch và Kiểm duyệt

```mermaid
flowchart LR
    Member["Người tham gia mua/bán (abstract)"]
    Seller["Người bán hoặc bên nhận đề nghị"]
    Admin["Quản trị viên"]
    subgraph System["uc ElectroSwap C2C — Purchase, Exchange, Transaction, Admin"]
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
    Seller --> AcceptBuy
    Seller --> AcceptOffer
    Seller --> Reject
    Admin --> Review
    Admin --> RejectListing
    Admin --> Resolve
    Admin --> Accounts
```

Gửi, xem, hủy và xác nhận là các mục tiêu riêng, không gộp thành CRUD với tiền
điều kiện khác nhau. Bắt buộc khóa tin khi chấp nhận; chỉ gỡ tin khi tùy chọn và
state cho phép. Phân quyền và ngoại lệ chi tiết nằm ở spec F05–F08.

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
| Guard / Ownership | Kiểm tra phiên, role, trạng thái và quyền sở hữu ở server |
| AC / TC | Tiêu chí chấp nhận / kịch bản kiểm thử; it.each có thể tạo nhiều biến thể của một TC |

1. Chỉ Listing ACTIVE nhận yêu cầu mua/đổi mới; không tự gửi trên tin mình, không gửi trùng PENDING.
2. Tin tạo mới PENDING. Sửa ACTIVE/HIDDEN có đổi nội dung hoặc lưu REJECTED phải duyệt lại.
3. Lưu không đổi ACTIVE/HIDDEN giữ status/updatedAt; không tự bỏ ẩn PENDING.
4. Khóa một/hai listing cùng transaction khi chấp nhận; tối đa một giao dịch hiệu lực mỗi tin.
5. Hoàn tất cần cả hai xác nhận; PURCHASE → SOLD, EXCHANGE → hai tin EXCHANGED; hủy mở khóa ACTIVE.
6. IN_TRANSACTION/SOLD/EXCHANGED không cho sửa; SOLD/EXCHANGED không có cạnh trạng thái ra.
7. Tiền VND là số nguyên; auth dùng JWT httpOnly; role/status không lấy từ đăng ký client.
8. Schema hiện có 10 model, gồm Shop/CartItem; imagesJson/specsJson là String JSON, không có ListingImage.

## 4. Danh mục 34 User Stories F01–F08

Mỗi dòng dẫn đến spec gốc chứa Given/When/Then đầy đủ. Đây là chỉ mục BA, không
nhân bản hoặc tự sửa AC của owner khác. Trạng thái kiểm thử đọc từ spec/ma trận,
không suy ra Pass chỉ vì có dòng trong danh mục.

### 001 ? 5 User Stories

| M? US | Nhu c?u ng??i d?ng | Ti?u ch? ch?p nh?n g?c |
|---|---|---|
| US-F01-01-01 | Là **Guest**, tôi muốn đăng ký tài khoản bằng email và mật khẩu để có thể đăng tin và tham gia giao dịch trên sàn. | `AC-F01-01-01-01`, `AC-F01-01-01-02`, `AC-F01-01-01-03` ? [Spec](../../specs/001-auth/spec.md) |
| US-F01-02-01 | Là **Guest**, tôi muốn đăng nhập vào tài khoản đã tạo để truy cập các chức năng cá nhân. | `AC-F01-02-01-01`, `AC-F01-02-01-02`, `AC-F01-02-01-03` ? [Spec](../../specs/001-auth/spec.md) |
| US-F01-03-01 | Là **Registered User**, tôi muốn đăng xuất để kết thúc phiên làm việc trên trình duyệt. | `AC-F01-03-01-01`, `AC-F01-03-01-02` ? [Spec](../../specs/001-auth/spec.md) |
| US-F01-04-01 | Là **Registered User / Admin**, tôi muốn hệ thống nhận diện đúng tài khoản đang đăng nhập và chặn truy cập trái phép phía server. | `AC-F01-04-01-01`, `AC-F01-04-01-02`, `AC-F01-04-01-03` ? [Spec](../../specs/001-auth/spec.md) |
| US-F01-04-02 | Là **Registered User**, tôi muốn cập nhật họ tên (`fullName`), số điện thoại (`phone`) và ảnh đại diện (`avatarUrl`) tại `/profile` để giữ thông tin liên hệ chính xác. | `AC-F01-04-02-01`, `AC-F01-04-02-02` ? [Spec](../../specs/001-auth/spec.md) |

### 002 ? 4 User Stories

| M? US | Nhu c?u ng??i d?ng | Ti?u ch? ch?p nh?n g?c |
|---|---|---|
| US-F02-01-01 | Là **Người dùng**, tôi muốn xem đầy đủ các danh mục thiết bị và số lượng tin đăng của từng danh mục để chọn lọc nhanh. | `AC-F02-01-01-01`, `AC-F02-01-01-02` ? [Spec](../../specs/002-catalog/spec.md) |
| US-F02-02-01 | Là **Người dùng / Module nội bộ**, tôi muốn xem danh sách thương hiệu và tra cứu chi tiết danh mục/thương hiệu theo `slug`. | `AC-F02-02-01-01`, `AC-F02-02-01-02`, `AC-F02-02-01-03` ? [Spec](../../specs/002-catalog/spec.md) |
| US-F02-03-01 | Là **Hệ thống**, tôi muốn mọi chuyển trạng thái đều đi qua state machine tập trung để ngăn sai lệch trạng thái nghiệp vụ. | `AC-F02-03-01-01`, `AC-F02-03-01-02` ? [Spec](../../specs/002-catalog/spec.md) |
| US-F02-04-01 | Là **Admin**, tôi muốn thêm mới và chỉnh sửa danh mục hoặc thương hiệu để mở rộng loại thiết bị hỗ trợ trên sàn. | `AC-F02-04-01-01`, `AC-F02-04-01-02` ? [Spec](../../specs/002-catalog/spec.md) |

### 003 ? 4 User Stories

| M? US | Nhu c?u ng??i d?ng | Ti?u ch? ch?p nh?n g?c |
|---|---|---|
| US-F03-01-01 | Là **Người bán**, tôi muốn đăng tin bán thiết bị kèm giá, tình trạng, thông số và tùy chọn nhận trao đổi để chờ Admin duyệt hiển thị. | `AC-F03-01-01-01`, `AC-F03-01-01-02`, `AC-F03-01-01-03` ? [Spec](../../specs/003-listing/spec.md) |
| US-F03-02-01 | Là **Người bán**, tôi muốn xem, lọc theo trạng thái và phân trang tất cả tin đăng của riêng mình để tiện quản lý. | `AC-F03-02-01-01`, `AC-F03-02-01-02`, `AC-F03-02-01-03` ? [Spec](../../specs/003-listing/spec.md) |
| US-F03-03-01 | Là **Chủ tin**, tôi muốn sửa thông tin thiết bị hợp lệ và gửi duyệt lại khi cần thiết. | `AC-F03-03-01-01`, `AC-F03-03-01-02`, `AC-F03-03-01-03`, `AC-F03-03-01-04` ? [Spec](../../specs/003-listing/spec.md) |
| US-F03-04-01 | Là **Chủ tin**, tôi muốn tạm ẩn tin đang bán và bỏ ẩn lại khi sẵn sàng mà không phải tạo tin mới. | `AC-F03-04-01-01`, `AC-F03-04-01-02` ? [Spec](../../specs/003-listing/spec.md) |

### 004 ? 4 User Stories

| M? US | Nhu c?u ng??i d?ng | Ti?u ch? ch?p nh?n g?c |
|---|---|---|
| US-F04-01-01 | Là **Người dùng**, tôi muốn xem nhanh các danh mục, tin mới đăng và tin nhận trao đổi ngay tại trang chủ. | `AC-F04-01-01-01` ? [Spec](../../specs/004-discovery/spec.md) |
| US-F04-02-01 | Là **Người mua / Người trao đổi**, tôi muốn lọc thiết bị theo từ khóa, danh mục, hãng, tình trạng, khoảng giá và tùy chọn trao đổi để tìm đúng máy cần. | `AC-F04-02-01-01`, `AC-F04-02-01-02` ? [Spec](../../specs/004-discovery/spec.md) |
| US-F04-03-01 | Là **Người dùng**, tôi muốn xem đầy đủ hình ảnh, bảng thông số kỹ thuật, người bán và các nút mua/trao đổi/báo cáo của tin hợp lệ. | `AC-F04-03-01-01`, `AC-F04-03-01-02`, `AC-F04-03-01-03` ? [Spec](../../specs/004-discovery/spec.md) |
| US-F04-04-01 | Là **Người mua / Người trao đổi**, tôi muốn lưu các tin đăng đang quan tâm vào giỏ (`CartItem`) để dễ so sánh và quay lại xem sau. | `AC-F04-04-01-01`, `AC-F04-04-01-02` ? [Spec](../../specs/004-discovery/spec.md) |

### 005 ? 3 User Stories

| M? US | Nhu c?u ng??i d?ng | Ti?u ch? ch?p nh?n g?c |
|---|---|---|
| US-F05-01-01 | Là **Người mua**, tôi muốn gửi yêu cầu mua thiết bị theo giá niêm yết (`0`) hoặc mức giá đề xuất kèm lời nhắn để người bán xem xét chấp nhận. | `AC-F05-01-01-01`, `AC-F05-01-01-02`, `AC-F05-01-01-03` ? [Spec](../../specs/005-purchase/spec.md) |
| US-F05-02-01 | Là **Người mua**, tôi muốn xem danh sách yêu cầu mua của mình, lọc theo trạng thái (`PENDING`/`ACCEPTED`/`REJECTED`/`CANCELLED`) và xem thông tin tin đăng đính kèm để theo dõi tiến độ. | `AC-F05-02-01-01`, `AC-F05-02-01-02` ? [Spec](../../specs/005-purchase/spec.md) |
| US-F05-03-01 | Là **Người mua**, tôi muốn hủy yêu cầu mua đang ở trạng thái `PENDING` khi thay đổi ý định trước khi người bán chấp nhận. | `AC-F05-03-01-01`, `AC-F05-03-01-02` ? [Spec](../../specs/005-purchase/spec.md) |

### 006 ? 5 User Stories

| M? US | Nhu c?u ng??i d?ng | Ti?u ch? ch?p nh?n g?c |
|---|---|---|
| US-F06-01-01 | Là **Người bán**, tôi muốn chấp nhận một yêu cầu mua để khóa thiết bị cho giao dịch và tự động từ chối các yêu cầu cạnh tranh khác. | `AC-F06-01-01-01`, `AC-F06-01-01-02` ? [Spec](../../specs/006-transaction/spec.md) |
| US-F06-02-01 | Là **Người bán**, tôi muốn từ chối yêu cầu mua không phù hợp mà vẫn giữ tin đang bán bình thường. | `AC-F06-02-01-01`, `AC-F06-02-01-02` ? [Spec](../../specs/006-transaction/spec.md) |
| US-F06-03-01 | Là **Người mua / Người bán**, tôi muốn giao dịch chỉ hoàn tất khi cả hai bên đã xác nhận để đảm bảo công bằng. | `AC-F06-03-01-01`, `AC-F06-03-01-02` ? [Spec](../../specs/006-transaction/spec.md) |
| US-F06-03-02 | Là **Người mua / Người bán**, tôi muốn hủy giao dịch đang `IN_PROGRESS` khi không thống nhất được để thiết bị được mở bán lại. | `AC-F06-03-02-01`, `AC-F06-03-02-02` ? [Spec](../../specs/006-transaction/spec.md) |
| US-F06-03-03 | Là **Hai bên tham gia giao dịch trao đổi**, tôi muốn khi cả hai xác nhận hoàn tất thì cả hai thiết bị cùng chuyển sang `EXCHANGED`, và khi một bên hủy thì cả hai thiết bị cùng được mở khóa về `ACTIVE`. | `AC-F06-03-03-01`, `AC-F06-03-03-02` ? [Spec](../../specs/006-transaction/spec.md) |

### 007 ? 5 User Stories

| M? US | Nhu c?u ng??i d?ng | Ti?u ch? ch?p nh?n g?c |
|---|---|---|
| US-F07-01-01 | Là **Người đề nghị B**, tôi muốn hệ thống kiểm tra chặt chẽ tính hợp lệ của hai thiết bị và tiền bù trước khi tạo đề nghị trao đổi. | `AC-F07-01-01-01`, `AC-F07-01-01-02` ? [Spec](../../specs/007-exchange/spec.md) |
| US-F07-01-02 | Gửi và xem đề nghị qua API có xác thực | `AC-F07-01-02-01`, `AC-F07-01-02-02` ? [Spec](../../specs/007-exchange/spec.md) |
| US-F07-02-01 | Là **Người nhận A**, tôi muốn chấp nhận đề nghị trao đổi để khóa đồng thời cả hai thiết bị vào một giao dịch `EXCHANGE`. | `AC-F07-02-01-01`, `AC-F07-02-01-02` ? [Spec](../../specs/007-exchange/spec.md) |
| US-F07-02-02 | Từ chối và hủy đề nghị theo đúng quyền | `AC-F07-02-02-01` ? [Spec](../../specs/007-exchange/spec.md) |
| US-F07-03-01 | Xem và thao tác đề nghị trao đổi | `AC-F07-03-01-01`, `AC-F07-03-01-02` ? [Spec](../../specs/007-exchange/spec.md) |

### 008 ? 4 User Stories

| M? US | Nhu c?u ng??i d?ng | Ti?u ch? ch?p nh?n g?c |
|---|---|---|
| US-F08-01-01 | Là **Registered User**, tôi muốn báo cáo tin đăng có dấu hiệu lừa đảo/vi phạm kèm lý do để Admin kiểm tra và xử lý. | `AC-F08-01-01-01`, `AC-F08-01-01-02`, `AC-F08-01-01-03` ? [Spec](../../specs/008-admin-report/spec.md) |
| US-F08-02-01 | Là **Admin**, tôi muốn duyệt hoặc từ chối tin đăng `PENDING` để chỉ các tin hợp lệ mới hiển thị công khai trên sàn. | `AC-F08-02-01-01`, `AC-F08-02-01-02` ? [Spec](../../specs/008-admin-report/spec.md) |
| US-F08-03-01 | Là **Admin**, tôi muốn đánh dấu báo cáo là `RESOLVED` (kèm tùy chọn từ chối tin vi phạm ngay trong cùng giao dịch) hoặc `DISMISSED` kèm ghi chú `adminNote`. | `AC-F08-03-01-01`, `AC-F08-03-01-02` ? [Spec](../../specs/008-admin-report/spec.md) |
| US-F08-04-01 | Là **Admin**, tôi muốn khóa hoặc mở khóa tài khoản `USER` thường vi phạm để ngăn chặn hành vi xấu ngay lập tức. | `AC-F08-04-01-01`, `AC-F08-04-01-02` ? [Spec](../../specs/008-admin-report/spec.md) |


## 5. Bốn User Stories bổ sung cho Shop — tổng danh mục 38 US

Đặc tả BA dựa trên code Shop đã có, không triển khai thêm F09 hoặc sửa spec owner khác.
Nguồn kiểm chứng: [tests/shop.test.ts](../../tests/shop.test.ts),
[service Shop](../../src/features/shop/service.ts),
[validator Shop](../../src/features/shop/validation.ts) và các route dưới đây.
Các AC-SHP là mã tài liệu Shop; không giả định chúng đã được script F01–F08 lập chỉ mục.

### US-SHP-01 — Nâng cấp tài khoản mở Shop

Là Người mua USER, tôi muốn mở Shop để có quyền SELLER và đăng bán thiết bị.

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
  404 NOT_FOUND; trang giao diện sử dụng `/shops` và `/shops/[slug]` thật.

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

## 6. Chỉ mục phân hệ và phối hợp

| Feature | Owner | UC chính | Nguồn chi tiết |
|---|---|---|---|
| F01 | TV1 | UC-F01-01–04 | [Auth](module-tv1-auth.md), [spec](../../specs/001-auth/spec.md) |
| F02 | TV2 | UC-F02-01–04 | [Catalog và state](module-tv2-catalog.md), [spec](../../specs/002-catalog/spec.md) |
| F03 | TV3 | UC-F03-01–04 | [Listing](module-tv3-listing.md), [spec](../../specs/003-listing/spec.md) |
| F04 | TV4 | UC-F04-01–04 | [Discovery/Cart](module-tv4-discovery.md), [spec](../../specs/004-discovery/spec.md) |
| F05 | TV5 | UC-F05-01–03 | [Purchase](module-tv5-purchase.md), [spec](../../specs/005-purchase/spec.md) |
| F06 | TV6 | UC-F06-01–03 | [Transaction](module-tv6-transaction.md), [spec](../../specs/006-transaction/spec.md) |
| F07 | TV7 | UC-F07-01–03 | [Exchange](module-tv7-exchange.md), [spec](../../specs/007-exchange/spec.md) |
| F08 | TV8 | UC-F08-01–04 | [Admin/Report](module-tv8-admin-report.md), [spec](../../specs/008-admin-report/spec.md) |

UC-LST/US-LST là alias lịch sử của F03. Không tự đánh lại ID các feature khác.
Class, ERD, component/deployment toàn hệ thống thuộc TV2; Activity/Sequence tổng
đã có trong [activity-diagram](../diagrams/activity-diagram.md) và
[sequence-diagram](../diagrams/sequence-diagram.md). Chỉ mục này không xác nhận
thay cho owner rằng mọi biểu đồ/tài liệu chung đã hoàn chỉnh.

## 7. Đối chiếu checklist PDF và bàn giao báo cáo

| Phần PDF giao TV3 | Tình trạng và bằng chứng cần dùng |
|---|---|
| Việc 1: BUG-F03-01 | service sửa HIDDEN → PENDING; commit 8e733c0; helper cạnh trạng thái do TV2 cung cấp |
| Việc 2: test/trace | 29 TC F03 / 12 AC trong spec; 81 biến thể Vitest; chốt theo lần chạy hiện tại |
| Việc 3: 38 US | Mục 4 gồm 34 US canonical; mục 5 gồm 4 US Shop có AC và nguồn API |
| Việc 4: 4 UC diagram, actor/glossary | Hình 2.1–2.4, hierarchy Hình 2.0 và glossary mục 3 |
| Việc 5: UC ba cột, 12 UI cases | SRS module TV3 và README feature; kết quả browser phải chạy thật trước khi đóng task |

Các đường dẫn PDF gợi ý ngoài vùng TV3 được thay bằng vị trí có quyền ghi:
`docs/srs/user-stories.md` và `docs/diagrams/use-case-diagram.md` → file này;
`docs/testing/ui-listing.md` → `src/features/listing/README.md`. Nếu nhóm cần tách
đúng tên file trong checklist, PM/owner xác nhận phân vùng trước khi chuyển nội dung.

Số liệu 96 TC/9 TC F03/tiến độ 25% trong tài liệu cũ không dùng làm kết quả mới.
Lấy ma trận sinh tự động, log lệnh thật và bằng chứng của owner. Không khẳng định
video, slide, release tag, Vision/Backlog hoặc tài liệu các TV khác đã hoàn tất chỉ
vì hồ sơ TV3 xong. Người dùng sẽ tự tạo PR và nhóm thực hiện review trước merge.
