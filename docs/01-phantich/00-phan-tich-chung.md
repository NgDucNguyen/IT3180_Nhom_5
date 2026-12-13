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

#### Hình 1.2 - Use Case tổng thể, 26 UC thuộc tám phân hệ

```mermaid
flowchart LR
    Guest["Khách vãng lai"]
    Visitor["Người truy cập (abstract)"]
    Auth["Người có phiên (abstract)"]
    Member["Thành viên"]
    Admin["Quản trị viên"]
    subgraph ELADE["uc Elade - Toàn hệ thống"]
        subgraph G1["TV1 - Auth"]
            U01(["UC-01: Đăng ký tài khoản"])
            U02(["UC-02: Đăng nhập / Đăng xuất"])
            U03(["UC-03: Cập nhật hồ sơ và ảnh"])
            U04(["UC-04: Đổi mật khẩu"])
        end
        subgraph G2["TV2 - Catalog"]
            U05(["UC-05: Quản lý danh mục"])
            U06(["UC-06: Quản lý thương hiệu"])
        end
        subgraph G3["TV3 - Listing"]
            U07(["UC-07: Đăng tin thiết bị"])
            U08(["UC-08: Sửa và xóa tin đăng"])
            U09(["UC-09: Quản lý và ẩn/hiện tin"])
        end
        subgraph G4["TV4 - Discovery, Saved, Chat, Review"]
            U10(["UC-10: Khám phá, tìm kiếm và lọc tin"])
            U11(["UC-11: So sánh cấu hình"])
            U12(["UC-12: Lưu tin yêu thích"])
            U13(["UC-13: Trò chuyện trực tiếp"])
            U14(["UC-14: Hồ sơ công khai và đánh giá"])
        end
        subgraph G5["TV5 - Purchase, Notification"]
            U15(["UC-15: Gửi yêu cầu mua"])
            U16(["UC-16: Xem và hủy yêu cầu mua"])
            U17(["UC-17: Quản lý thông báo"])
        end
        subgraph G6["TV6 - Transaction"]
            U18(["UC-18: Chấp nhận/từ chối yêu cầu mua"])
            U19(["UC-19: Xác nhận giao dịch hai chiều"])
            U20(["UC-20: Hủy giao dịch và xử lý treo"])
        end
        subgraph G7["TV7 - Exchange"]
            U21(["UC-21: Gửi/hủy đề nghị trao đổi"])
            U22(["UC-22: Chấp nhận/từ chối trao đổi"])
        end
        subgraph G8["TV8 - Admin, Report"]
            U23(["UC-23: Báo cáo tin vi phạm"])
            U24(["UC-24: Kiểm duyệt tin và báo cáo"])
            U25(["UC-25: Tài khoản và giao dịch treo/tranh chấp"])
            U26(["UC-26: Thống kê và audit log"])
        end
        Risk(["Chấm điểm Lớp 1 - nội bộ"])
        Lock(["Khóa listing nguyên tử - nội bộ"])
        Session(["Kiểm tra phiên và tài khoản - nội bộ"])
        U07 -. "«include»" .-> Risk
        U08 -. "«include»" .-> Session
        AcceptBuy(["Chấp nhận mua - luồng con"])
        AcceptBuy -. "«extend» [chọn chấp nhận tại xử lý]" .-> U18
        AcceptBuy -. "«include»" .-> Lock
        AcceptSwap(["Chấp nhận đổi - luồng con"])
        AcceptSwap -. "«extend» [chọn chấp nhận tại xử lý]" .-> U22
        AcceptSwap -. "«include»" .-> Lock
        U11 -. "«extend» [chọn so sánh từ kết quả]" .-> U10
        U12 -. "«extend» [chọn lưu tin]" .-> U10
        U13 -. "«extend» [chọn nhắn người bán]" .-> U10
        U15 -. "«extend» [chọn mua tại chi tiết]" .-> U10
        U21 -. "«extend» [chọn đổi tại chi tiết]" .-> U10
    end
    Guest --> U01
    Visitor --> U02
    Auth --> U03
    Auth --> U04
    Auth --> U17
    Visitor --> U10
    Visitor --> U11
    Visitor --> U14
    Admin --> U05
    Admin --> U06
    Admin --> U24
    Admin --> U25
    Admin --> U26
    Member --> U07
    Member --> U08
    Member --> U09
    Member --> U12
    Member --> U13
    Member --> U15
    Member --> U16
    Member --> U18
    Member --> U19
    Member --> U20
    Member --> U21
    Member --> U22
    Member --> U23
```

Các elip nội bộ/luồng con không tạo UC thứ 27. Include chỉ áp dụng phần bắt buộc; extend có extension point. UC-02 dùng actor Visitor vì đăng nhập và đăng xuất có tiền điều kiện khác nhau; UC-14 tách quyền đọc công khai/ghi review trong đặc tả owner.

### Danh mục Ca sử dụng

| Mã UC | Tên Ca sử dụng | Tác nhân | Quan hệ | Chi tiết đặc tả |
|---|---|---|---|---|
| UC-01 | Đăng ký tài khoản | Khách vãng lai | - | [dac-ta.md](use-cases/UC-01-dang-ky-tai-khoan/dac-ta.md) |
| UC-02 | Đăng nhập / Đăng xuất | Người truy cập (abstract) | - | [dac-ta.md](use-cases/UC-02-dang-nhap-dang-xuat/dac-ta.md) |
| UC-03 | Cập nhật hồ sơ và ảnh | Người có phiên (abstract) | - | [dac-ta.md](use-cases/UC-03-cap-nhat-ho-so-va-anh/dac-ta.md) |
| UC-04 | Đổi mật khẩu | Người có phiên (abstract) | - | [dac-ta.md](use-cases/UC-04-doi-mat-khau/dac-ta.md) |
| UC-05 | Quản lý danh mục | Quản trị viên | - | [dac-ta.md](use-cases/UC-05-quan-ly-danh-muc-thiet-bi/dac-ta.md) |
| UC-06 | Quản lý thương hiệu | Quản trị viên | - | [dac-ta.md](use-cases/UC-06-quan-ly-thuong-hieu/dac-ta.md) |
| UC-07 | Đăng tin thiết bị | Thành viên | include chấm điểm Lớp 1 | [dac-ta.md](use-cases/UC-07-dang-tin-thiet-bi/dac-ta.md) |
| UC-08 | Sửa và xóa tin đăng | Thành viên | include kiểm tra phiên | [dac-ta.md](use-cases/UC-08-sua-va-xoa-tin-dang/dac-ta.md) |
| UC-09 | Quản lý và ẩn/hiện tin | Thành viên | - | [dac-ta.md](use-cases/UC-09-quan-ly-va-an-hien-tin/dac-ta.md) |
| UC-10 | Khám phá, tìm kiếm và lọc tin | Người truy cập (abstract) | - | [dac-ta.md](use-cases/UC-10-kham-pha-tim-kiem-loc-tin/dac-ta.md) |
| UC-11 | So sánh cấu hình | Người truy cập (abstract) | extend UC-10 tại chọn so sánh | [dac-ta.md](use-cases/UC-11-so-sanh-cau-hinh-thiet-bi/dac-ta.md) |
| UC-12 | Lưu tin yêu thích | Thành viên | extend UC-10 tại chọn lưu | [dac-ta.md](use-cases/UC-12-luu-tin-yeu-thich/dac-ta.md) |
| UC-13 | Trò chuyện trực tiếp | Thành viên | extend UC-10 tại chọn chat | [dac-ta.md](use-cases/UC-13-tro-chuyen-truc-tiep/dac-ta.md) |
| UC-14 | Hồ sơ công khai và đánh giá | Người truy cập (abstract) | - | [dac-ta.md](use-cases/UC-14-xem-ho-so-cong-khai-va-danh-gia/dac-ta.md) |
| UC-15 | Gửi yêu cầu mua | Thành viên | extend UC-10 tại chọn mua | [dac-ta.md](use-cases/UC-15-gui-yeu-cau-mua/dac-ta.md) |
| UC-16 | Xem và hủy yêu cầu mua | Thành viên | - | [dac-ta.md](use-cases/UC-16-xem-va-huy-yeu-cau-mua/dac-ta.md) |
| UC-17 | Quản lý thông báo | Người có phiên (abstract) | - | [dac-ta.md](use-cases/UC-17-quan-ly-thong-bao/dac-ta.md) |
| UC-18 | Chấp nhận/từ chối yêu cầu mua | Thành viên | luồng chấp nhận include khóa tin | [dac-ta.md](use-cases/UC-18-chap-nhan-tu-choi-yeu-cau-mua/dac-ta.md) |
| UC-19 | Xác nhận giao dịch hai chiều | Thành viên | - | [dac-ta.md](use-cases/UC-19-xac-nhan-hoan-tat-giao-dich-2-chieu/dac-ta.md) |
| UC-20 | Hủy giao dịch và xử lý treo | Thành viên | - | [dac-ta.md](use-cases/UC-20-huy-giao-dich-va-xu-ly-treo/dac-ta.md) |
| UC-21 | Gửi/hủy đề nghị trao đổi | Thành viên | extend UC-10 tại chọn đổi | [dac-ta.md](use-cases/UC-21-gui-va-huy-de-nghi-trao-doi/dac-ta.md) |
| UC-22 | Chấp nhận/từ chối trao đổi | Thành viên | luồng chấp nhận include khóa hai tin | [dac-ta.md](use-cases/UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/dac-ta.md) |
| UC-23 | Báo cáo tin vi phạm | Thành viên | - | [dac-ta.md](use-cases/UC-23-bao-cao-tin-dang-vi-pham/dac-ta.md) |
| UC-24 | Kiểm duyệt tin và báo cáo | Quản trị viên | - | [dac-ta.md](use-cases/UC-24-kiem-duyet-tin-va-xu-ly-bao-cao/dac-ta.md) |
| UC-25 | Tài khoản và giao dịch treo/tranh chấp | Quản trị viên | - | [dac-ta.md](use-cases/UC-25-quan-ly-tai-khoan-va-giao-dich-treo/dac-ta.md) |
| UC-26 | Thống kê và audit log | Quản trị viên | - | [dac-ta.md](use-cases/UC-26-xem-thong-ke-va-nhat-ky-kiem-duyet/dac-ta.md) |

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
