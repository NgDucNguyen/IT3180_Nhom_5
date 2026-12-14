# Giai đoạn 1: Phân tích Hệ thống (Mức Toàn hệ thống)

> TV3 - BA Lead. Theo Template 1 của nhóm; đối chiếu code main a3de171 và thay đổi TV3.

## 1. Danh sách Tác nhân (Actors)

| Tác nhân/vai trò theo Template | Mô tả vai trò | Vị trí trong mô hình UML |
|---|---|---|
| Khách vãng lai (Guest) | Khám phá, lọc/so sánh, đọc tin và hồ sơ công khai, đăng ký/đăng nhập. | Actor ngoài; chưa có phiên. |
| Thành viên (USER, tương thích SELLER) | Đăng/quản lý tin, lưu tin, mua/đổi, chat, đánh giá, thông báo, báo cáo. | Actor ngoài; vừa mua vừa bán, không cần nâng cấp Shop. |
| Quản trị viên (ADMIN) | Catalog, kiểm duyệt/báo cáo, tài khoản, tranh chấp/giao dịch treo, thống kê/audit. | Actor ngoài; không tham gia mua/bán/lưu tin. |
| Hệ thống tự động / Auto-Reconcile | Tiền kiểm, hậu kiểm và đối soát theo thao tác truy cập. | Vai trò xử lý nội bộ, KHÔNG phải UML actor ngoài; không có cron/worker ngoài app được giả định. |

**Giải quyết khác biệt template/ký pháp:** Template minh họa nối System như actor, nhưng diagram-standards cấm hệ thống/SQLite nội bộ làm actor và ưu tiên CNPM IT3180. Vì vậy vẫn mô tả đủ bốn vai trò theo đề bài, chỉ vẽ ba actor ngoài; tự động hóa nằm trong boundary. Visitor/Authenticated là actor abstract để biểu diễn OR, không thêm nhóm quyền DB.

#### Hình 1.1 - Kế thừa actor phục vụ quy tắc OR

```mermaid
classDiagram
    class Visitor { <<abstract>> }
    class Authenticated { <<abstract>> }
    class Guest { <<actor>> }
    class Member { <<actor>> }
    class Admin { <<actor>> }
    Guest --|> Visitor
    Authenticated --|> Visitor
    Member --|> Authenticated
    Admin --|> Authenticated
```

Visitor là người truy cập; Authenticated là người có phiên. Một actor abstract nối hành vi chung, không nối các role trực tiếp để giả nghĩa OR.

## 2. Sơ đồ Use Case chung & Danh mục Ca sử dụng

### 2.1. Sơ đồ Use Case tổng quát

Hệ thống được chuẩn hóa với 3 tác nhân chính là **Khách vãng lai (Guest)**, **Thành viên (User)** và **Quản trị viên (Admin)**, xoay quanh **14 Use Case tổng quát** (tách rạch ròi từng nhóm nghiệp vụ, không dùng kế thừa từ `User`/`Admin` lên `Guest` để tránh kế thừa nhầm `Đăng ký tài khoản`).

```mermaid
flowchart LR
    Guest["Khách vãng lai (Guest)"]
    User["Thành viên (User)"]
    Admin["Quản trị viên (Admin)"]

    subgraph ELADE["Hệ thống Elade"]
        direction TB
        UC_REG(["Đăng ký tài khoản"])
        UC_DISC(["Khám phá, tìm kiếm & so sánh"])
        UC_PROF(["Quản lý hồ sơ cá nhân"])
        UC_LIST(["Đăng & quản lý tin đăng"])
        UC_BUY(["Thực hiện giao dịch mua bán"])
        UC_SWAP(["Thực hiện trao đổi thiết bị"])
        UC_CHAT(["Trò chuyện trực tiếp"])
        UC_REV(["Đánh giá đối tác"])
        UC_REP(["Báo cáo vi phạm"])
        UC_AUTH(["Đăng nhập & Đăng xuất"])

        UC_CAT(["Quản lý danh mục & thương hiệu"])
        UC_MOD(["Kiểm duyệt tin & xử lý báo cáo"])
        UC_UMGMT(["Quản lý tài khoản người dùng"])
        UC_STAT(["Thống kê & giám sát hệ thống"])
    end

    %% Liên kết Khách vãng lai (Guest)
    Guest --- UC_REG
    Guest --- UC_DISC

    %% Liên kết Thành viên (User)
    User --- UC_DISC
    User --- UC_PROF
    User --- UC_LIST
    User --- UC_BUY
    User --- UC_SWAP
    User --- UC_CHAT
    User --- UC_REV
    User --- UC_REP
    User --- UC_AUTH

    %% Liên kết Quản trị viên (Admin)
    UC_CAT --- Admin
    UC_MOD --- Admin
    UC_UMGMT --- Admin
    UC_STAT --- Admin
    UC_AUTH --- Admin

    classDef actorBox fill:#f8fafc,stroke:#1e293b,stroke-width:1.5px,color:#0f172a,font-weight:bold;
    classDef ucOval fill:#ffffff,stroke:#1e293b,stroke-width:1.2px,color:#0f172a;

    class Guest,User,Admin actorBox;
    class UC_REG,UC_DISC,UC_PROF,UC_LIST,UC_BUY,UC_SWAP,UC_CHAT,UC_REV,UC_REP,UC_AUTH,UC_CAT,UC_MOD,UC_UMGMT,UC_STAT ucOval;
    style ELADE fill:#ffffff,stroke:#334155,stroke-width:1.5px,color:#0f172a
```

---

### 2.2. Danh mục Ca sử dụng chi tiết

Mỗi Use Case ở sơ đồ tổng quát được phân rã thành các Use Case con (`UC-01` đến `UC-26`) tương ứng trong bảng dưới đây:

| Use Case tổng quát | Mã UC con | Tên Ca sử dụng con | Tác nhân | Quan hệ | Chi tiết đặc tả |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Đăng ký tài khoản** | UC-01 | Đăng ký tài khoản | Guest | - | dac-ta.md |
| **Đăng nhập & Đăng xuất** | UC-02 | Đăng nhập / Đăng xuất | User, Admin | - | dac-ta.md |
| **Quản lý hồ sơ cá nhân** | UC-03 | Cập nhật hồ sơ và ảnh | User, Admin | - | dac-ta.md |
| **Quản lý hồ sơ cá nhân** | UC-04 | Đổi mật khẩu | User, Admin | - | dac-ta.md |
| **Đăng & quản lý tin đăng** | UC-07 | Đăng tin thiết bị | User | include chấm điểm Lớp 1 | dac-ta.md |
| **Đăng & quản lý tin đăng** | UC-08 | Sửa và xóa tin đăng | User | include kiểm tra phiên | dac-ta.md |
| **Đăng & quản lý tin đăng** | UC-09 | Quản lý và ẩn/hiện tin | User | - | dac-ta.md |
| **Khám phá, tìm kiếm & so sánh** | UC-10 | Khám phá, tìm kiếm và lọc tin | Guest, User | - | dac-ta.md |
| **Khám phá, tìm kiếm & so sánh** | UC-11 | So sánh cấu hình | Guest, User | extend UC-10 tại chọn so sánh | dac-ta.md |
| **Khám phá, tìm kiếm & so sánh** | UC-12 | Lưu tin yêu thích | User | extend UC-10 tại chọn lưu | dac-ta.md |
| **Trò chuyện trực tiếp** | UC-13 | Trò chuyện trực tiếp | User | extend UC-10 tại chọn chat | dac-ta.md |
| **Trò chuyện trực tiếp** | UC-17 | Quản lý thông báo | User, Admin | - | dac-ta.md |
| **Thực hiện giao dịch mua bán** | UC-15 | Gửi yêu cầu mua | User | extend UC-10 tại chọn mua | dac-ta.md |
| **Thực hiện giao dịch mua bán** | UC-16 | Xem và hủy yêu cầu mua | User | - | dac-ta.md |
| **Thực hiện giao dịch mua bán** | UC-18 | Chấp nhận/từ chối yêu cầu mua | User | luồng chấp nhận include khóa tin | dac-ta.md |
| **Thực hiện giao dịch mua bán** | UC-19 | Xác nhận giao dịch hai chiều | User | - | dac-ta.md |
| **Thực hiện giao dịch mua bán** | UC-20 | Hủy giao dịch và xử lý treo | User | - | dac-ta.md |
| **Thực hiện trao đổi thiết bị** | UC-21 | Gửi/hủy đề nghị trao đổi | User | extend UC-10 tại chọn đổi | dac-ta.md |
| **Thực hiện trao đổi thiết bị** | UC-22 | Chấp nhận/từ chối trao đổi | User | luồng chấp nhận include khóa hai tin | dac-ta.md |
| **Đánh giá đối tác** | UC-14 | Hồ sơ công khai và đánh giá | Guest, User | - | dac-ta.md |
| **Báo cáo vi phạm** | UC-23 | Báo cáo tin vi phạm | User | - | dac-ta.md |
| **Quản lý danh mục & thương hiệu** | UC-05 | Quản lý danh mục | Admin | - | dac-ta.md |
| **Quản lý danh mục & thương hiệu** | UC-06 | Quản lý thương hiệu | Admin | - | dac-ta.md |
| **Kiểm duyệt tin & xử lý báo cáo** | UC-24 | Kiểm duyệt tin và báo cáo | Admin | - | dac-ta.md |
| **Quản lý tài khoản người dùng** | UC-25 | Tài khoản và giao dịch treo/tranh chấp | Admin | - | dac-ta.md |
| **Thống kê & giám sát hệ thống** | UC-26 | Thống kê và audit log | Admin | - | dac-ta.md |

## 3. Danh mục Yêu cầu Hệ thống (FR & NFR)

### 3.1. Yêu cầu chức năng (Functional Requirements - FR)

Các yêu cầu chức năng được tổ chức thành 8 nhóm theo miền nghiệp vụ, bao phủ toàn bộ 26 Use Case (`UC-01` .. `UC-26`) của hệ thống Elade:

| Mã | Nhóm chức năng & Mô tả yêu cầu | Ánh xạ Use Case |
|---|---|---|
| **FR-01** | **Tài khoản & Hồ sơ:** Cho phép người dùng đăng ký, đăng nhập, đăng xuất, cập nhật hồ sơ cá nhân, đổi mật khẩu và xem trang hồ sơ công khai. | `UC-01` .. `UC-04` |
| **FR-02** | **Đăng & Quản lý tin đăng:** Cho phép thành viên đăng tin bán hoặc trao đổi thiết bị kèm ảnh, chỉnh sửa, ẩn/hiện và xóa tin đăng của mình. | `UC-07` .. `UC-09` |
| **FR-03** | **Khám phá, So sánh & Lưu tin:** Hỗ trợ người dùng tìm kiếm, lọc đa tiêu chí, so sánh cấu hình tối đa 3 thiết bị và quản lý danh sách tin đã lưu. | `UC-10` .. `UC-12` |
| **FR-04** | **Yêu cầu mua & Thông báo:** Cho phép thành viên gửi, theo dõi hoặc hủy yêu cầu mua thiết bị đang công khai và nhận thông báo khi trạng thái thay đổi. | `UC-15` .. `UC-17` |
| **FR-05** | **Đề nghị trao đổi:** Cho phép thành viên đề nghị đổi thiết bị của mình lấy thiết bị khác (kèm tiền bù nếu có) và tự động khóa đồng thời cả hai tin khi được chấp nhận. | `UC-21` .. `UC-22` |
| **FR-06** | **Giao dịch & Lịch sử:** Cho phép người bán duyệt yêu cầu mua; hỗ trợ hai bên xác nhận hoàn tất hai chiều, hủy hoặc báo tranh chấp và tra cứu lịch sử giao dịch. | `UC-18` .. `UC-20` |
| **FR-07** | **Trò chuyện & Đánh giá:** Cho phép thành viên nhắn tin 1-1 theo tin đăng và đánh giá uy tín (1–5 sao, thẻ nhận xét) sau khi giao dịch hoàn tất. | `UC-13` .. `UC-14` |
| **FR-08** | **Báo cáo & Quản trị:** Cho phép thành viên báo cáo vi phạm; cung cấp công cụ cho Quản trị viên quản lý danh mục/thương hiệu, kiểm duyệt tin, khóa tài khoản, xử lý tranh chấp và xem thống kê/nhật ký kiểm duyệt. | `UC-05` .. `UC-06`, `UC-23` .. `UC-26` |

### 3.2. Yêu cầu phi chức năng (Non-Functional Requirements - NFR)

Các yêu cầu phi chức năng được chuẩn hóa theo tiêu chí đo lường và kiểm chứng được (chuẩn IEEE 830 / ISO 25010), đồng bộ với giải pháp kiến trúc tại [01-kien-truc-he-thong.md](../02-thietke/01-kien-truc-he-thong.md):

| Mã | Yêu cầu | Mục tiêu và đo lường |
|---|---|---|
| **NFR-SC-01** | Bảo vệ mật khẩu, phiên đăng nhập và lập tức vô hiệu hóa quyền truy cập khi tài khoản bị khóa. | Mật khẩu 8–72 byte băm `bcryptjs` (cost 10); `JWT HS256` trong cookie `httpOnly/SameSite` (7 ngày); trạng thái `LOCKED` chặn phiên tức thì. |
| **NFR-SC-02** | Ngăn chặn các lỗ hổng web phổ biến và kiểm soát an toàn tệp hình ảnh tải lên. | Kiểm tra Origin chống CSRF, không chèn HTML thô (chống XSS); chỉ nhận ảnh JPG/PNG/WebP ≤ 5 MB (kiểm tra magic bytes), tối đa 5 ảnh/tin. |
| **NFR-IN-01** | Đảm bảo toàn vẹn dữ liệu khi nhiều người thao tác đồng thời và chống lách kiểm duyệt. | **0 giao dịch trùng** nhờ khóa nguyên tử (`$transaction`/CAS); sửa tin đang mở/ẩn bắt buộc quay về `PENDING`; tối đa 1 đánh giá/bên/giao dịch hoàn tất. |
| **NFR-AU-01** | Ghi nhận đầy đủ nhật ký các thao tác quản trị để phục vụ đối chiếu và kiểm toán. | **100%** thao tác duyệt/gỡ tin, khóa tài khoản, xử lý tranh chấp, sửa danh mục lưu vào `AdminAuditLog` (người thực hiện, thời điểm, lý do). |
| **NFR-PF-01** | Kiểm soát khối lượng truy vấn và dữ liệu trả về để đảm bảo phản hồi ổn định. | Phân trang API mặc định 20, tối đa **100 bản ghi/trang**; `select` tường minh cột cần thiết, đánh chỉ mục `@@index`; so sánh tối đa 3 thiết bị cùng lúc. |
| **NFR-US-01** | Giao diện trực quan, tương thích đa màn hình và bảo toàn thao tác khi gặp sự cố mạng. | Hỗ trợ chế độ Sáng/Tối (Light/Dark Mode), responsive desktop/mobile; giữ nguyên dữ liệu biểu mẫu đang nhập khi lỗi mạng hoặc nhập liệu. |
| **NFR-MT-01** | Kiến trúc tách bạch, dễ cài đặt cục bộ và sẵn sàng nâng cấp hạ tầng về sau. | Modular Monolith 4 tầng (8 phân hệ), `TypeScript strict` (0 lỗi), 100% test Vitest đạt; cài đặt cục bộ ≤ 4 lệnh; sẵn sàng nâng cấp PostgreSQL/WebSocket. |

## 4. Sơ đồ Máy trạng thái (State Machine Diagrams)

Các sơ đồ dưới đây lấy tập cạnh chuẩn từ `src/lib/listing-state.ts` và service của từng phân hệ, tuân thủ quy chuẩn UML 2.5: đóng khung theo từng thực thể, duy nhất một điểm bắt đầu (`●`), duy nhất một điểm kết thúc (`◉`, riêng `User` luân chuyển hai chiều nên không có điểm kết thúc), nút rẽ nhánh hình thoi (`◇`) cho tiền kiểm Lớp 1 và cú pháp nhãn `Sự kiện [Điều kiện bảo vệ] / Hành động`. Xóa vật lý là thao tác hủy bản ghi khi chưa phát sinh lịch sử, không thêm trạng thái `DELETED` vào `ListingStatus`.

### 4.1. Máy trạng thái Tin đăng (`Listing`)

#### Hình 1.3 - Máy trạng thái Listing

```mermaid
flowchart LR
    subgraph FrameListing["Tin đăng (Listing)"]
        direction LR
        START((" "))
        TIEN_KIEM("Đang tiền kiểm")
        CHOICE{" "}
        S_PENDING("Chờ duyệt (PENDING)")
        S_REJECTED("Bị từ chối (REJECTED)")
        S_ACTIVE("Công khai (ACTIVE)")
        S_HIDDEN("Đang ẩn (HIDDEN)")
        S_IN_TX("Đang giao dịch (IN_TRANSACTION)")
        S_SOLD("Đã bán (SOLD)")
        S_EXCHANGED("Đã trao đổi (EXCHANGED)")
        FINAL(("●"))

        START -->|"Tạo tin"| TIEN_KIEM
        TIEN_KIEM -->|"Chấm điểm rủi ro"| CHOICE
        CHOICE -->|"[Điểm rủi ro ≤ 29] / Tự duyệt"| S_ACTIVE
        CHOICE -->|"[Điểm rủi ro ≥ 30] / Chờ duyệt"| S_PENDING

        S_PENDING -->|"Admin duyệt"| S_ACTIVE
        S_PENDING -->|"Admin từ chối"| S_REJECTED
        S_REJECTED -->|"Chủ tin sửa tin"| S_PENDING

        S_ACTIVE -->|"Chủ tin sửa tin"| S_PENDING
        S_ACTIVE -->|"Nhận báo cáo [≥ 3 đơn chờ]"| S_PENDING
        S_ACTIVE -->|"Chủ tin ẩn / Hủy đơn chờ"| S_HIDDEN
        S_HIDDEN -->|"Chủ tin bỏ ẩn"| S_ACTIVE
        S_HIDDEN -->|"Chủ tin sửa tin"| S_PENDING

        S_ACTIVE -->|"Admin gỡ tin / Hủy đơn chờ"| S_REJECTED
        S_HIDDEN -->|"Admin gỡ tin"| S_REJECTED

        S_ACTIVE -->|"Chấp nhận đơn / Khóa tin"| S_IN_TX
        S_IN_TX -->|"Hủy giao dịch / Mở khóa"| S_ACTIVE
        S_IN_TX -->|"Hoàn tất [Loại = Mua]"| S_SOLD
        S_IN_TX -->|"Hoàn tất [Loại = Trao đổi]"| S_EXCHANGED

        S_SOLD --> FINAL
        S_EXCHANGED --> FINAL
    end

    classDef stateBox fill:#f8fafc,stroke:#1e293b,stroke-width:1.5px,color:#0f172a;
    classDef startDot fill:#0f172a,stroke:#0f172a,color:#0f172a;
    classDef finalDot fill:#ffffff,stroke:#0f172a,stroke-width:2.5px,color:#0f172a;
    classDef choiceBox fill:#ffffff,stroke:#1e293b,stroke-width:1.5px,color:#0f172a;

    class TIEN_KIEM,S_PENDING,S_REJECTED,S_ACTIVE,S_HIDDEN,S_IN_TX,S_SOLD,S_EXCHANGED stateBox;
    class START startDot;
    class FINAL finalDot;
    class CHOICE choiceBox;
    style FrameListing fill:#ffffff,stroke:#334155,stroke-width:1.5px,color:#0f172a
```

Cạnh hợp lệ dựa trên constants/listing-state và service của owner; các trạng thái cuối không có cạnh quay lại.
| Trạng thái | Ý nghĩa | Điều kiện chuyển đi hợp lệ |
|---|---|---|
| PENDING | Chờ duyệt | ACTIVE, REJECTED |
| ACTIVE | Công khai, nhận yêu cầu mới | PENDING, HIDDEN, IN_TRANSACTION, REJECTED |
| HIDDEN | Ẩn tin đã duyệt | ACTIVE, PENDING, REJECTED |
| REJECTED | Bị từ chối/gỡ | PENDING |
| IN_TRANSACTION | Đang khóa cho giao dịch | ACTIVE, SOLD, EXCHANGED |
| SOLD / EXCHANGED | Kết thúc | Không có cạnh ra |

DELETE chỉ cho PENDING/HIDDEN/REJECTED không lịch sử/hoạt động cần giữ; kết thúc vật lý không nằm trong LISTING_TRANSITIONS.

### 4.2. Máy trạng thái Yêu cầu mua (`PurchaseRequest`)

#### Hình 1.4 - Máy trạng thái PurchaseRequest

```mermaid
flowchart LR
    subgraph FramePR["Yêu cầu mua (PurchaseRequest)"]
        direction LR
        START((" "))
        S_PENDING("Chờ phản hồi (PENDING)")
        S_ACCEPTED("Đã chấp nhận (ACCEPTED)")
        S_REJECTED("Bị từ chối (REJECTED)")
        S_CANCELLED("Đã hủy (CANCELLED)")
        FINAL(("●"))

        START -->|"Gửi yêu cầu mua"| S_PENDING
        S_PENDING -->|"Người bán nhận [Tin ACTIVE] / Tạo giao dịch"| S_ACCEPTED
        S_PENDING -->|"Người bán từ chối / Thông báo"| S_REJECTED
        S_PENDING -->|"Tin bị sửa, ẩn hoặc khóa / Tự từ chối"| S_REJECTED
        S_PENDING -->|"Người mua hủy đơn"| S_CANCELLED

        S_ACCEPTED --> FINAL
        S_REJECTED --> FINAL
        S_CANCELLED --> FINAL
    end

    classDef stateBox fill:#f8fafc,stroke:#1e293b,stroke-width:1.5px,color:#0f172a;
    classDef startDot fill:#0f172a,stroke:#0f172a,color:#0f172a;
    classDef finalDot fill:#ffffff,stroke:#0f172a,stroke-width:2.5px,color:#0f172a;

    class S_PENDING,S_ACCEPTED,S_REJECTED,S_CANCELLED stateBox;
    class START startDot;
    class FINAL finalDot;
    style FramePR fill:#ffffff,stroke:#334155,stroke-width:1.5px,color:#0f172a
```

Cạnh hợp lệ dựa trên constants/listing-state và service của owner; các trạng thái cuối không có cạnh quay lại.
| Trạng thái | Ý nghĩa | Điều kiện chuyển đi hợp lệ |
|---|---|---|
| PENDING | Chờ quyết định | ACCEPTED, REJECTED, CANCELLED |
| ACCEPTED / REJECTED / CANCELLED | Kết thúc | Không khôi phục bản ghi cũ |

### 4.3. Máy trạng thái Đề nghị trao đổi (`ExchangeOffer`)

#### Hình 1.5 - Máy trạng thái ExchangeOffer

```mermaid
flowchart LR
    subgraph FrameEO["Đề nghị trao đổi (ExchangeOffer)"]
        direction LR
        START((" "))
        S_PENDING("Chờ phản hồi (PENDING)")
        S_ACCEPTED("Đã chấp nhận (ACCEPTED)")
        S_REJECTED("Bị từ chối (REJECTED)")
        S_CANCELLED("Đã hủy (CANCELLED)")
        FINAL(("●"))

        START -->|"Gửi đề nghị đổi"| S_PENDING
        S_PENDING -->|"Người nhận đồng ý [2 tin ACTIVE, ≤ 7 ngày] / Khóa 2 tin"| S_ACCEPTED
        S_PENDING -->|"Người nhận từ chối / Thông báo"| S_REJECTED
        S_PENDING -->|"1 trong 2 tin đổi trạng thái / Tự từ chối"| S_REJECTED
        S_PENDING -->|"Người gửi hủy đề nghị"| S_CANCELLED
        S_PENDING -->|"Đối soát [Quá hạn 7 ngày] / Tự hủy"| S_CANCELLED

        S_ACCEPTED --> FINAL
        S_REJECTED --> FINAL
        S_CANCELLED --> FINAL
    end

    classDef stateBox fill:#f8fafc,stroke:#1e293b,stroke-width:1.5px,color:#0f172a;
    classDef startDot fill:#0f172a,stroke:#0f172a,color:#0f172a;
    classDef finalDot fill:#ffffff,stroke:#0f172a,stroke-width:2.5px,color:#0f172a;

    class S_PENDING,S_ACCEPTED,S_REJECTED,S_CANCELLED stateBox;
    class START startDot;
    class FINAL finalDot;
    style FrameEO fill:#ffffff,stroke:#334155,stroke-width:1.5px,color:#0f172a
```

Cạnh hợp lệ dựa trên constants/listing-state và service của owner; các trạng thái cuối không có cạnh quay lại.
| Trạng thái | Ý nghĩa | Điều kiện chuyển đi hợp lệ |
|---|---|---|
| PENDING | Chờ người nhận | ACCEPTED, REJECTED, CANCELLED |
| ACCEPTED / REJECTED / CANCELLED | Kết thúc | Không khôi phục bản ghi cũ |

### 4.4. Máy trạng thái Giao dịch (`Transaction`)

#### Hình 1.6 - Máy trạng thái Transaction

```mermaid
flowchart LR
    subgraph FrameTx["Giao dịch (Transaction)"]
        direction LR
        START((" "))
        S_IN_PROG("Đang thực hiện (IN_PROGRESS)")
        S_DISPUTED("Đang tranh chấp (DISPUTED)")
        S_COMPLETED("Hoàn tất (COMPLETED)")
        S_CANCELLED("Đã hủy (CANCELLED)")
        FINAL(("●"))

        START -->|"Chấp nhận mua hoặc đổi / Khóa tin"| S_IN_PROG
        S_IN_PROG -->|"Xác nhận [Đối tác chưa xác nhận] / Lưu cờ"| S_IN_PROG
        S_IN_PROG -->|"Xác nhận [Đối tác đã xác nhận] / Chốt tin"| S_COMPLETED
        S_IN_PROG -->|"Đối soát [Quá 72h sau xác nhận đầu] / Tự chốt"| S_COMPLETED
        S_IN_PROG -->|"Thành viên hủy / Mở khóa tin"| S_CANCELLED
        S_IN_PROG -->|"Đối soát [Quá 7 ngày chưa ai xác nhận] / Tự hủy"| S_CANCELLED
        S_IN_PROG -->|"Báo tranh chấp / Đóng băng hạn"| S_DISPUTED

        S_DISPUTED -->|"Admin xử hoàn tất / Chốt tin"| S_COMPLETED
        S_DISPUTED -->|"Admin xử hủy / Mở khóa tin"| S_CANCELLED

        S_COMPLETED --> FINAL
        S_CANCELLED --> FINAL
    end

    classDef stateBox fill:#f8fafc,stroke:#1e293b,stroke-width:1.5px,color:#0f172a;
    classDef startDot fill:#0f172a,stroke:#0f172a,color:#0f172a;
    classDef finalDot fill:#ffffff,stroke:#0f172a,stroke-width:2.5px,color:#0f172a;

    class S_IN_PROG,S_DISPUTED,S_COMPLETED,S_CANCELLED stateBox;
    class START startDot;
    class FINAL finalDot;
    style FrameTx fill:#ffffff,stroke:#334155,stroke-width:1.5px,color:#0f172a
```

Cạnh hợp lệ dựa trên constants/listing-state và service của owner; các trạng thái cuối không có cạnh quay lại.
| Trạng thái | Ý nghĩa | Điều kiện chuyển đi hợp lệ |
|---|---|---|
| IN_PROGRESS | Hai bên đang xử lý | COMPLETED, CANCELLED, DISPUTED |
| DISPUTED | Đóng băng đối soát, chờ Admin | COMPLETED, CANCELLED |
| COMPLETED / CANCELLED | Kết thúc | Không có cạnh ra |

DISPUTED không chạy deadline tự động. 72 giờ tính từ xác nhận đầu tiên; 7 ngày áp dụng khi chưa bên nào xác nhận; nhắc đối tác có cooldown 12 giờ. Các ngoại lệ hoàn tất phải có resolutionType/reason theo service TV6/TV8.

### 4.5. Máy trạng thái Báo cáo vi phạm (`Report`)

#### Hình 1.7 - Máy trạng thái Report

```mermaid
flowchart LR
    subgraph FrameReport["Báo cáo vi phạm (Report)"]
        direction LR
        START((" "))
        S_PENDING("Chờ xử lý (PENDING)")
        S_RESOLVED("Đã xử lý (RESOLVED)")
        S_DISMISSED("Đã bác bỏ (DISMISSED)")
        FINAL(("●"))

        START -->|"Gửi báo cáo"| S_PENDING
        S_PENDING -->|"Admin xác nhận vi phạm / Xử lý tin"| S_RESOLVED
        S_PENDING -->|"Admin bác bỏ / Ghi nhật ký"| S_DISMISSED

        S_RESOLVED --> FINAL
        S_DISMISSED --> FINAL
    end

    classDef stateBox fill:#f8fafc,stroke:#1e293b,stroke-width:1.5px,color:#0f172a;
    classDef startDot fill:#0f172a,stroke:#0f172a,color:#0f172a;
    classDef finalDot fill:#ffffff,stroke:#0f172a,stroke-width:2.5px,color:#0f172a;

    class S_PENDING,S_RESOLVED,S_DISMISSED stateBox;
    class START startDot;
    class FINAL finalDot;
    style FrameReport fill:#ffffff,stroke:#334155,stroke-width:1.5px,color:#0f172a
```

Cạnh hợp lệ dựa trên constants/listing-state và service của owner; các trạng thái cuối không có cạnh quay lại.
| Trạng thái | Ý nghĩa | Điều kiện chuyển đi hợp lệ |
|---|---|---|
| PENDING | Chờ xử lý | RESOLVED, DISMISSED |
| RESOLVED / DISMISSED | Kết thúc | Không có cạnh ra |

### 4.6. Máy trạng thái Tài khoản (`User`)

#### Hình 1.8 - Máy trạng thái User

```mermaid
flowchart LR
    subgraph FrameUser["Tài khoản (User)"]
        direction LR
        START((" "))
        S_ACTIVE("Đang hoạt động (ACTIVE)")
        S_LOCKED("Bị khóa (LOCKED)")

        START -->|"Đăng ký thành công"| S_ACTIVE
        S_ACTIVE -->|"Admin khóa / Ẩn tin ACTIVE & hủy đơn chờ"| S_LOCKED
        S_LOCKED -->|"Admin mở khóa / Khôi phục phiên"| S_ACTIVE
    end

    classDef stateBox fill:#f8fafc,stroke:#1e293b,stroke-width:1.5px,color:#0f172a;
    classDef startDot fill:#0f172a,stroke:#0f172a,color:#0f172a;

    class S_ACTIVE,S_LOCKED stateBox;
    class START startDot;
    style FrameUser fill:#ffffff,stroke:#334155,stroke-width:1.5px,color:#0f172a
```

Cạnh hợp lệ dựa trên constants/listing-state và service của owner; các trạng thái cuối không có cạnh quay lại.
| Trạng thái | Ý nghĩa | Điều kiện chuyển đi hợp lệ |
|---|---|---|
| ACTIVE | Được sử dụng phiên theo role | LOCKED |
| LOCKED | Không được sử dụng phiên đã cấp | ACTIVE |

## 5. Quy tắc nghiệp vụ cốt lõi (Business Rules)

| Mã | Quy tắc | Nguồn thực thi |
|---|---|---|
| BR-01 | Hai nhóm quyền: USER/SELLER tương thích vừa mua vừa bán, ADMIN chỉ quản trị; không yêu cầu nâng cấp Shop. | [AGENTS.md](../../AGENTS.md) |
| BR-02 | JWT httpOnly, kiểm tra ACTIVE từ DB mỗi yêu cầu; origin khi ghi, ownership tại server; không tin sellerId/status từ payload. | [src/lib/auth.ts](../../src/lib/auth.ts) |
| BR-03 | Tiền kiểm Lớp 1: <=29 tự duyệt, >=30 duyệt tay theo helper. Hậu kiểm >=3 report PENDING độc lập giữ tin để Admin kiểm tra. | [src/lib/auto-moderation.ts](../../src/lib/auto-moderation.ts) |
| BR-04 | Một tin tối đa một giao dịch hiệu lực; chấp nhận mua/đổi khóa một/hai tin nguyên tử và đóng đề nghị cạnh tranh. Sửa/ẩn tin của chủ đóng PR/EO chờ liên quan cùng thông báo. | [src/features/listing/pending-interests.ts](../../src/features/listing/pending-interests.ts) |
| BR-05 | COMPLETED khi hai bên xác nhận hoặc ngoại lệ đối soát/Admin có lý do; 7 ngày chưa xác nhận tự hủy, một bên 72 giờ tự hoàn tất, nhắc cách 12 giờ. DISPUTED đóng băng bộ đếm, chỉ Admin phân xử. | [src/features/transaction/service.ts](../../src/features/transaction/service.ts) |
| BR-06 | Một hội thoại mỗi cặp participantKey; mỗi bên chỉ một review 1–5 sao trên giao dịch COMPLETED và đúng đối tác. | [prisma/schema.prisma](../../prisma/schema.prisma) |
| BR-07 | Admin ghi Audit Log cùng transaction tác vụ quản trị; lý do nội bộ không mặc nhiên công khai cho chủ tin. | [src/lib/audit-log.ts](../../src/lib/audit-log.ts) |
| BR-08 | Giá nguyên VND >0 trong Prisma Int; condition bốn nhóm, conditionDetail chuẩn hóa; catalog tự nhập dùng validator TV2 và tái dùng tên/slug tương đương, không gán emoji icon. | [src/features/listing/validation.ts](../../src/features/listing/validation.ts) |
| BR-09 | Chỉ tin ACTIVE nhận mua/đổi mới; không tự gửi/trùng PENDING. Giá đầu vào 0 là đồng ý giá niêm yết; bản ghi cuối không hồi sinh, đối soát hết hạn theo module owner. | [src/features/purchase/service.ts](../../src/features/purchase/service.ts) |
| BR-10 | Upload 1–5 file/lần, >0 đến 5 MiB/file, MIME và magic bytes, UUID an toàn; gallery <=5 URL, bìa đầu mảng. Dọn ảnh sau commit chỉ cho URL upload không dùng chung, báo riêng lỗi I/O. | [src/features/listing/image-cleanup.ts](../../src/features/listing/image-cleanup.ts) |
| BR-11 | Không xóa tin có Transaction chính/thứ hai hoặc PR/EO/Report/Conversation/Message cần giữ. Chỉ xóa PENDING/HIDDEN/REJECTED đủ điều kiện; không thêm trạng thái DELETED. | [src/features/listing/service.ts](../../src/features/listing/service.ts) |
| BR-12 | Ghi có CAS id/sellerId/status/updatedAt; UI gửi expectedUpdatedAt để từ chối form cũ 409. Notification cùng tx; filesystem sau commit không được gọi là rollback DB. | [src/features/listing/service.ts](../../src/features/listing/service.ts) |

Phạm vi: local Next.js/Prisma/SQLite; không thanh toán, vận chuyển, ký quỹ, đấu giá, AI gợi ý hoặc deploy/CI. Chat và Review hiện đã có, không dùng Out-of-Scope cũ để loại bỏ chúng.

Giới hạn phối hợp TV2/TV8: quota catalog theo người tạo, xóa mềm giữ mọi lịch sử, lưu lý do kiểm duyệt công khai và ownership/thu gom file chưa gắn tin cần thống nhất schema/quyền. TV3 không đổi schema hay file owner khác. Phần đầy đủ của từng module nằm ở 26 link trên; không tuyên bố đã kiểm thử thay toàn bộ owner.

Nguồn chuẩn: [AGENTS.md](../../AGENTS.md), [constants.ts](../../src/lib/constants.ts), [listing-state.ts](../../src/lib/listing-state.ts), [schema.prisma](../../prisma/schema.prisma), [TEAM-AI-PROMPTS.md](../TEAM-AI-PROMPTS.md), [DOCS-TEMPLATE.md](../DOCS-TEMPLATE.md).
