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

Hệ thống được chuẩn hóa với 3 tác nhân chính là **Guest**, **User** và **Admin**, xoay quanh 9 Use Case cốt lõi (mức mục tiêu người dùng). Tác nhân `User` kế thừa các quyền xem/tìm kiếm cơ bản từ `Guest`.

```mermaid
flowchart LR
    Guest["Guest"]
    User["User"]
    Admin["Admin"]

    %% Kế thừa tác nhân
    User -.->|kế thừa| Guest

    subgraph ELADE["uc Elade - Sơ đồ Use Case tổng quát"]
        M1(["UC-M1: Quản lý tài khoản & Xác thực"])
        M2(["UC-M2: Quản lý tin đăng thiết bị"])
        M3(["UC-M3: Khám phá & Tìm kiếm thiết bị"])
        M4(["UC-M4: Trò chuyện & Quản lý thông báo"])
        M5(["UC-M5: Giao dịch mua bán"])
        M6(["UC-M6: Giao dịch trao đổi (Swap)"])
        M7(["UC-M7: Đánh giá uy tín & Báo cáo vi phạm"])
        M8(["UC-M8: Quản trị danh mục & Kiểm duyệt"])
        M9(["UC-M9: Thống kê & Giám sát hệ thống"])
    end

    %% Liên kết Tác nhân - Use Case chính
    Guest --> M1
    Guest --> M3
    Guest --> M7

    User --> M2
    User --> M4
    User --> M5
    User --> M6

    Admin --> M1
    Admin --> M4
    Admin --> M8
    Admin --> M9
```

---

### 2.2. Danh mục Ca sử dụng chi tiết

Mỗi Use Case chính ở sơ đồ tổng quát được phân rã thành các Use Case con tương ứng trong bảng dưới đây:

| Use Case chính (Mức tổng quát) | Mã UC con | Tên Ca sử dụng con | Tác nhân | Quan hệ | Chi tiết đặc tả |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **UC-M1: Quản lý tài khoản & Xác thực** | UC-01 | Đăng ký tài khoản | Guest | - | dac-ta.md |
| **UC-M1: Quản lý tài khoản & Xác thực** | UC-02 | Đăng nhập / Đăng xuất | Guest, User, Admin | - | dac-ta.md |
| **UC-M1: Quản lý tài khoản & Xác thực** | UC-03 | Cập nhật hồ sơ và ảnh | User, Admin | - | dac-ta.md |
| **UC-M1: Quản lý tài khoản & Xác thực** | UC-04 | Đổi mật khẩu | User, Admin | - | dac-ta.md |
| **UC-M2: Quản lý tin đăng thiết bị** | UC-07 | Đăng tin thiết bị | User | include chấm điểm Lớp 1 | dac-ta.md |
| **UC-M2: Quản lý tin đăng thiết bị** | UC-08 | Sửa và xóa tin đăng | User | include kiểm tra phiên | dac-ta.md |
| **UC-M2: Quản lý tin đăng thiết bị** | UC-09 | Quản lý và ẩn/hiện tin | User | - | dac-ta.md |
| **UC-M3: Khám phá & Tìm kiếm thiết bị** | UC-10 | Khám phá, tìm kiếm và lọc tin | Guest, User | - | dac-ta.md |
| **UC-M3: Khám phá & Tìm kiếm thiết bị** | UC-11 | So sánh cấu hình | Guest, User | extend UC-10 tại chọn so sánh | dac-ta.md |
| **UC-M3: Khám phá & Tìm kiếm thiết bị** | UC-12 | Lưu tin yêu thích | User | extend UC-10 tại chọn lưu | dac-ta.md |
| **UC-M4: Trò chuyện & Quản lý thông báo** | UC-13 | Trò chuyện trực tiếp | User | extend UC-10 tại chọn chat | dac-ta.md |
| **UC-M4: Trò chuyện & Quản lý thông báo** | UC-17 | Quản lý thông báo | User, Admin | - | dac-ta.md |
| **UC-M5: Giao dịch mua bán** | UC-15 | Gửi yêu cầu mua | User | extend UC-10 tại chọn mua | dac-ta.md |
| **UC-M5: Giao dịch mua bán** | UC-16 | Xem và hủy yêu cầu mua | User | - | dac-ta.md |
| **UC-M5: Giao dịch mua bán** | UC-18 | Chấp nhận/từ chối yêu cầu mua | User | luồng chấp nhận include khóa tin | dac-ta.md |
| **UC-M5: Giao dịch mua bán** | UC-19 | Xác nhận giao dịch hai chiều | User | - | dac-ta.md |
| **UC-M5: Giao dịch mua bán** | UC-20 | Hủy giao dịch và xử lý treo | User | - | dac-ta.md |
| **UC-M6: Giao dịch trao đổi (Swap)** | UC-21 | Gửi/hủy đề nghị trao đổi | User | extend UC-10 tại chọn đổi | dac-ta.md |
| **UC-M6: Giao dịch trao đổi (Swap)** | UC-22 | Chấp nhận/từ chối trao đổi | User | luồng chấp nhận include khóa hai tin | dac-ta.md |
| **UC-M7: Đánh giá uy tín & Báo cáo vi phạm** | UC-14 | Hồ sơ công khai và đánh giá | Guest, User | - | dac-ta.md |
| **UC-M7: Đánh giá uy tín & Báo cáo vi phạm** | UC-23 | Báo cáo tin vi phạm | User | - | dac-ta.md |
| **UC-M8: Quản trị danh mục & Kiểm duyệt** | UC-05 | Quản lý danh mục | Admin | - | dac-ta.md |
| **UC-M8: Quản trị danh mục & Kiểm duyệt** | UC-06 | Quản lý thương hiệu | Admin | - | dac-ta.md |
| **UC-M8: Quản trị danh mục & Kiểm duyệt** | UC-24 | Kiểm duyệt tin và báo cáo | Admin | - | dac-ta.md |
| **UC-M8: Quản trị danh mục & Kiểm duyệt** | UC-25 | Tài khoản và giao dịch treo/tranh chấp | Admin | - | dac-ta.md |
| **UC-M9: Thống kê & Giám sát hệ thống** | UC-26 | Thống kê và audit log | Admin | - | dac-ta.md |

## 3. Sơ đồ Máy trạng thái (State Machine Diagrams)

Các bảng sau lấy tập cạnh từ helper TV2; six diagrams tách riêng từng entity. Initial AUTO_APPROVED không giả lập cạnh PENDING -> ACTIVE. Xóa vật lý là kết thúc bản ghi, không thêm enum DELETED.

### 3.1. Máy trạng thái Tin đăng (`Listing`)

#### Hình 1.3 - Máy trạng thái Listing

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Tạo tin AUTO_APPROVED
    [*] --> PENDING : Tạo tin MANUAL_REVIEW
    PENDING --> ACTIVE : Admin duyệt
    PENDING --> REJECTED : Admin từ chối
    ACTIVE --> PENDING : Sửa nội dung hoặc hậu kiểm cộng đồng
    HIDDEN --> PENDING : Sửa nội dung
    REJECTED --> PENDING : Sửa gửi lại
    ACTIVE --> HIDDEN : Chủ tin ẩn
    HIDDEN --> ACTIVE : Chủ tin bỏ ẩn
    ACTIVE --> REJECTED : Admin gỡ tin
    HIDDEN --> REJECTED : Admin gỡ tin
    ACTIVE --> IN_TRANSACTION : Chấp nhận mua hoặc đổi
    IN_TRANSACTION --> ACTIVE : Hủy giao dịch
    IN_TRANSACTION --> SOLD : Hoàn tất mua
    IN_TRANSACTION --> EXCHANGED : Hoàn tất đổi
    SOLD --> [*]
    EXCHANGED --> [*]
    PENDING --> [*] : Xóa vật lý hợp lệ
    HIDDEN --> [*] : Xóa vật lý hợp lệ
    REJECTED --> [*] : Xóa vật lý hợp lệ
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

### 3.2. Máy trạng thái Yêu cầu mua (`PurchaseRequest`)

#### Hình 1.4 - Máy trạng thái PurchaseRequest

```mermaid
stateDiagram-v2
    [*] --> PENDING : Gửi hợp lệ
    PENDING --> ACCEPTED : Người bán chấp nhận, tạo Transaction
    PENDING --> REJECTED : Từ chối hoặc tin đổi/ẩn/khóa
    PENDING --> CANCELLED : Người gửi hủy hoặc hết hạn
    ACCEPTED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
```

Cạnh hợp lệ dựa trên constants/listing-state và service của owner; các trạng thái cuối không có cạnh quay lại.
| Trạng thái | Ý nghĩa | Điều kiện chuyển đi hợp lệ |
|---|---|---|
| PENDING | Chờ quyết định | ACCEPTED, REJECTED, CANCELLED |
| ACCEPTED / REJECTED / CANCELLED | Kết thúc | Không khôi phục bản ghi cũ |

### 3.3. Máy trạng thái Đề nghị trao đổi (`ExchangeOffer`)

#### Hình 1.5 - Máy trạng thái ExchangeOffer

```mermaid
stateDiagram-v2
    [*] --> PENDING : Gửi hai thiết bị hợp lệ
    PENDING --> ACCEPTED : Chấp nhận và khóa hai tin
    PENDING --> REJECTED : Từ chối hoặc một tin đổi/ẩn/khóa
    PENDING --> CANCELLED : Người gửi hủy hoặc hết hạn
    ACCEPTED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
```

Cạnh hợp lệ dựa trên constants/listing-state và service của owner; các trạng thái cuối không có cạnh quay lại.
| Trạng thái | Ý nghĩa | Điều kiện chuyển đi hợp lệ |
|---|---|---|
| PENDING | Chờ người nhận | ACCEPTED, REJECTED, CANCELLED |
| ACCEPTED / REJECTED / CANCELLED | Kết thúc | Không khôi phục bản ghi cũ |

### 3.4. Máy trạng thái Giao dịch (`Transaction`)

#### Hình 1.6 - Máy trạng thái Transaction

```mermaid
stateDiagram-v2
    [*] --> IN_PROGRESS : Chấp nhận yêu cầu mua hoặc trao đổi
    IN_PROGRESS --> COMPLETED : Hai bên xác nhận hoặc đối soát 72 giờ
    IN_PROGRESS --> CANCELLED : Thành viên hủy, quá 7 ngày hoặc Admin hủy
    IN_PROGRESS --> DISPUTED : Thành viên báo tranh chấp
    DISPUTED --> COMPLETED : Admin phân xử hoàn tất
    DISPUTED --> CANCELLED : Admin phân xử hủy
    COMPLETED --> [*]
    CANCELLED --> [*]
```

Cạnh hợp lệ dựa trên constants/listing-state và service của owner; các trạng thái cuối không có cạnh quay lại.
| Trạng thái | Ý nghĩa | Điều kiện chuyển đi hợp lệ |
|---|---|---|
| IN_PROGRESS | Hai bên đang xử lý | COMPLETED, CANCELLED, DISPUTED |
| DISPUTED | Đóng băng đối soát, chờ Admin | COMPLETED, CANCELLED |
| COMPLETED / CANCELLED | Kết thúc | Không có cạnh ra |

DISPUTED không chạy deadline tự động. 72 giờ tính từ xác nhận đầu tiên; 7 ngày áp dụng khi chưa bên nào xác nhận; nhắc đối tác có cooldown 12 giờ. Các ngoại lệ hoàn tất phải có resolutionType/reason theo service TV6/TV8.

### 3.5. Máy trạng thái Báo cáo vi phạm (`Report`)

#### Hình 1.7 - Máy trạng thái Report

```mermaid
stateDiagram-v2
    [*] --> PENDING : Gửi báo cáo
    PENDING --> RESOLVED : Admin xử lý
    PENDING --> DISMISSED : Admin bỏ qua
    RESOLVED --> [*]
    DISMISSED --> [*]
```

Cạnh hợp lệ dựa trên constants/listing-state và service của owner; các trạng thái cuối không có cạnh quay lại.
| Trạng thái | Ý nghĩa | Điều kiện chuyển đi hợp lệ |
|---|---|---|
| PENDING | Chờ xử lý | RESOLVED, DISMISSED |
| RESOLVED / DISMISSED | Kết thúc | Không có cạnh ra |

### 3.6. Máy trạng thái Tài khoản (`User`)

#### Hình 1.8 - Máy trạng thái User

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Đăng ký thành công
    ACTIVE --> LOCKED : Admin khóa
    LOCKED --> ACTIVE : Admin mở khóa
```

Cạnh hợp lệ dựa trên constants/listing-state và service của owner; các trạng thái cuối không có cạnh quay lại.
| Trạng thái | Ý nghĩa | Điều kiện chuyển đi hợp lệ |
|---|---|---|
| ACTIVE | Được sử dụng phiên theo role | LOCKED |
| LOCKED | Không được sử dụng phiên đã cấp | ACTIVE |

## 4. Quy tắc nghiệp vụ cốt lõi (Business Rules)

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
