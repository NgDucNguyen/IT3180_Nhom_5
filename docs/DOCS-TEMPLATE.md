# BỘ KHUÔN MẪU TÀI LIỆU DỰ ÁN ELADE (CHUẨN 3 GIAI ĐOẠN)

> **Mục đích:** Định nghĩa cấu trúc thư mục và khuôn mẫu trình bày chuẩn cho toàn bộ hệ thống tài liệu `docs/` mới của dự án **Elade** (Nhóm 5 - IT3180), gồm **3 phần lớn**:
> 1. `docs/01-phantich/` - **Phân tích hệ thống**
> 2. `docs/02-thietke/` - **Thiết kế hệ thống**
> 3. `docs/03-kiemthu/` - **Kiểm thử hệ thống**
>
> **Quy định bắt buộc về sơ đồ / biểu đồ:**
> - **100% sơ đồ được vẽ bằng Mermaid và nhúng trực tiếp vào file `.md`** (KHÔNG dùng ảnh `.drawio.png`, KHÔNG tạo thư mục `diagrams/` rời).
> - **Tuân thủ tuyệt đối tệp Quy chuẩn vẽ sơ đồ / biểu đồ chung** do trưởng nhóm gửi đính kèm (quy ước đặt tên nút, hướng mũi tên, ký hiệu điều kiện rẽ nhánh, stereotype, đặt tên lớp/phương thức, nhãn tiếng Việt chuẩn).
> - **Bộ 7 loại biểu đồ bắt buộc trong hệ thống tài liệu:**
>   1. **Use Case Diagram** (Sơ đồ Ca sử dụng)
>   2. **State Machine Diagram** (Sơ đồ Máy trạng thái)
>   3. **Activity Diagram** (Sơ đồ Hoạt động)
>   4. **Class Diagram** (Sơ đồ Lớp - phân tích & thiết kế)
>   5. **Sequence Diagram** (Sơ đồ Tuần tự)
>   6. **Component Diagram** (Sơ đồ Thành phần)
>   7. **Deployment Diagram** (Sơ đồ Triển khai)
>   *(Bổ sung **ERD** bằng Mermaid `erDiagram` tại `02-thiet-ke-csdl.md` và **UI Navigation Flow** bằng Mermaid `flowchart` tại `05-thiet-ke-giao-dien.md`.)*

---

## 0. CÂY THƯ MỤC CHUẨN `docs/` & BẢNG ÁNH XẠ 7 LOẠI BIỂU ĐỒ

### 0.1. Cây thư mục `docs/` chuẩn

```text
docs/
├── 01-phantich/
│   ├── 00-phan-tich-chung.md                       # TV3 (BA Lead) chủ trì tổng hợp
│   └── use-cases/
│       ├── UC-01-dang-ky-tai-khoan/dac-ta.md       # TV1
│       ├── UC-02-dang-nhap-dang-xuat/dac-ta.md     # TV1
│       ├── UC-03-cap-nhat-ho-so-va-anh/dac-ta.md   # TV1
│       ├── UC-04-doi-mat-khau/dac-ta.md            # TV1
│       ├── UC-05-quan-ly-danh-muc-thiet-bi/dac-ta.md   # TV2
│       ├── UC-06-quan-ly-thuong-hieu/dac-ta.md         # TV2
│       ├── UC-07-dang-tin-thiet-bi/dac-ta.md           # TV3
│       ├── UC-08-sua-va-xoa-tin-dang/dac-ta.md         # TV3
│       ├── UC-09-quan-ly-va-an-hien-tin/dac-ta.md      # TV3
│       ├── UC-10-kham-pha-tim-kiem-loc-tin/dac-ta.md   # TV4
│       ├── UC-11-so-sanh-cau-hinh-thiet-bi/dac-ta.md   # TV4
│       ├── UC-12-luu-tin-yeu-thich/dac-ta.md           # TV4
│       ├── UC-13-tro-chuyen-truc-tiep/dac-ta.md        # TV4
│       ├── UC-14-xem-ho-so-cong-khai-va-danh-gia/dac-ta.md  # TV4
│       ├── UC-15-gui-yeu-cau-mua/dac-ta.md             # TV5
│       ├── UC-16-xem-va-huy-yeu-cau-mua/dac-ta.md      # TV5
│       ├── UC-17-quan-ly-thong-bao/dac-ta.md           # TV5
│       ├── UC-18-chap-nhan-tu-choi-yeu-cau-mua/dac-ta.md         # TV6
│       ├── UC-19-xac-nhan-hoan-tat-giao-dich-2-chieu/dac-ta.md   # TV6
│       ├── UC-20-huy-giao-dich-va-xu-ly-treo/dac-ta.md           # TV6
│       ├── UC-21-gui-va-huy-de-nghi-trao-doi/dac-ta.md           # TV7
│       ├── UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/dac-ta.md    # TV7
│       ├── UC-23-bao-cao-tin-dang-vi-pham/dac-ta.md              # TV8
│       ├── UC-24-kiem-duyet-tin-va-xu-ly-bao-cao/dac-ta.md       # TV8
│       ├── UC-25-quan-ly-tai-khoan-va-giao-dich-treo/dac-ta.md   # TV8
│       └── UC-26-xem-thong-ke-va-nhat-ky-kiem-duyet/dac-ta.md    # TV8
│
├── 02-thietke/
│   ├── 01-kien-truc-he-thong.md                    # TV2 chủ trì (Component + Deployment)
│   ├── 02-thiet-ke-csdl.md                         # TV2 chủ trì (ERD + 15 bảng SQLite)
│   ├── 03-thiet-ke-lop-va-nghiep-vu.md             # TV2 chủ trì (Class Diagram + Patterns + Lõi)
│   ├── 04-hop-dong-api.md                          # TV2 dựng khung; TV1-TV8 đóng góp mục API
│   └── 05-thiet-ke-giao-dien.md                    # TV4 chủ trì (UI/UX + Sitemap + Flow)
│
└── 03-kiemthu/
    ├── 00-ke-hoach-kiem-thu.md                     # TV8 (QA Lead) chủ trì tổng hợp RTM
    └── use-cases/
        ├── UC-01-dang-ky-tai-khoan/test-cases.md   # TV1
        ├── ... (đủ 26 thư mục tương ứng 1-1 với 01-phantich/use-cases/)
        └── UC-26-xem-thong-ke-va-nhat-ky-kiem-duyet/test-cases.md  # TV8
```

### 0.2. Bảng ánh xạ vị trí 7 loại biểu đồ Mermaid

| STT | Loại biểu đồ | Cú pháp Mermaid chuẩn | Vị trí nhúng trong `docs/` |
| :---: | :--- | :--- | :--- |
| 1 | **Use Case Diagram** | `flowchart LR` (Actor + `subgraph` System Boundary + quan hệ `<<include>>` / `<<extend>>`) | `01-phantich/00-phan-tich-chung.md` (toàn sàn) & đầu mục 11 của `dac-ta.md` (khi UC có quan hệ mở rộng/bao hàm) |
| 2 | **State Machine Diagram** | `stateDiagram-v2` | `01-phantich/00-phan-tich-chung.md` (6 máy trạng thái: `Listing`, `PurchaseRequest`, `ExchangeOffer`, `Transaction`, `Report`, `User`) & mục 11 của `dac-ta.md` liên quan |
| 3 | **Activity Diagram** | `flowchart TD` (có swimlane `subgraph` theo Actor / UI / Backend / DB và nút quyết định hình thoi `{...}`) | Mục 11 của mỗi `01-phantich/use-cases/UC-XX-.../dac-ta.md` |
| 4 | **Class Diagram** | `classDiagram` | Mục 11 của `dac-ta.md` (mức phân tích) & `02-thietke/03-thiet-ke-lop-va-nghiep-vu.md` (mức thiết kế chi tiết kèm bất biến) |
| 5 | **Sequence Diagram** | `sequenceDiagram` (có `autonumber`, `activate`/`deactivate`, khối `alt`/`else`/`opt`) | Mục 11 của mỗi `01-phantich/use-cases/UC-XX-.../dac-ta.md` & `02-thietke/03-thiet-ke-lop-va-nghiep-vu.md` (luồng đồng thời) |
| 6 | **Component Diagram** | `flowchart TB` (các `subgraph` tầng: Giao diện, Route Handlers, Services, Prisma Data Access, Lưu trữ cục bộ) | `02-thietke/01-kien-truc-he-thong.md` (Mục 4) |
| 7 | **Deployment Diagram** | `flowchart LR` (các nút `<<device>>`, `<<execution environment>>`, `<<artifact>>` và giao thức kết nối) | `02-thietke/01-kien-truc-he-thong.md` (Mục 5) |
| + | **ERD & UI Flow** | `erDiagram` / `flowchart LR` | `02-thietke/02-thiet-ke-csdl.md` (Mục 2) & `02-thietke/05-thiet-ke-giao-dien.md` (Mục 3) |

### 0.3. Lưu ý kỹ thuật để Mermaid không lỗi cú pháp
- Luôn bọc nhãn chứa ký tự đặc biệt (dấu ngoặc đơn `()`, ngoặc vuông `[]`, dấu hai chấm `:`, dấu gạch chéo `/`) trong dấu ngoặc kép `"..."`: ví dụ `A["Kiểm tra phiên (JWT Cookie)"]`.
- Tuyệt đối không dùng thẻ HTML (`<br>` chỉ dùng khi cần ngắt dòng trong `flowchart`; không dùng `<script>`, không dùng ký tự đặc biệt chưa thoát trong `stateDiagram-v2`).
- Nhúng trực tiếp trong khối fenced code ```` ```mermaid ```` ngay tại vị trí của mục tương ứng, không dẫn link ra file ảnh ngoài.

---

## TEMPLATE 1: `docs/01-phantich/00-phan-tich-chung.md`

*(Chủ sở hữu hợp nhất: **TV3 - BA Lead**; các thành viên TV1, TV2, TV4-TV8 cung cấp danh mục UC và bảng trạng thái của module mình.)*

````markdown
# Giai đoạn 1: Phân tích Hệ thống (Mức Toàn hệ thống)

## 1. Danh sách Tác nhân (Actors)

| Tác nhân | Mô tả vai trò |
|---|---|
| **Khách vãng lai (Guest)** | Xem trang chủ, khám phá, tìm kiếm, lọc, so sánh thiết bị, xem chi tiết tin đăng, xem hồ sơ công khai & đánh giá uy tín, đăng ký hoặc đăng nhập. |
| **Thành viên (`USER`, tương thích ngược `SELLER`)** | Toàn quyền đăng tin bán/trao đổi, quản lý tin đăng, lưu tin yêu thích, gửi/nhận yêu cầu mua, gửi/nhận đề nghị trao đổi, xác nhận giao dịch 2 chiều, trò chuyện 1-1, đánh giá sao đối tác và báo cáo tin vi phạm. |
| **Quản trị viên (`ADMIN`)** | Kiểm duyệt tin đăng bị gắn cờ, xử lý báo cáo vi phạm, quản lý danh mục/thương hiệu, khóa/mở khóa tài khoản, hủy giao dịch treo/tranh chấp và xem thống kê + nhật ký kiểm duyệt. Không thực hiện mua hàng, đăng bán hay lưu tin. |
| **Hệ thống (System / Auto-Reconcile)** | Tác nhân nội bộ thực thi kiểm duyệt tự động Lớp 1 (chấm điểm rủi ro khi đăng tin), hậu kiểm Lớp 2 (tạm giữ tin khi đủ >= 3 báo cáo) và đối soát giao dịch quá hạn (tự hủy sau 7 ngày / tự hoàn tất sau 72 giờ). |

---

## 2. Sơ đồ Use Case chung & Danh mục Ca sử dụng

```mermaid
flowchart LR
    %% Lưu ý: Điều chỉnh chi tiết theo Quy chuẩn vẽ sơ đồ chung đính kèm
    Guest(["Khách vãng lai"])
    Member(["Thành viên"])
    Admin(["Quản trị viên"])
    Sys(["Hệ thống tự động"])

    subgraph ELADE["Hệ thống Elade - Mua bán & Trao đổi Thiết bị Điện tử C2C"]
        subgraph G_AUTH["Phân hệ Xác thực & Hồ sơ (TV1)"]
            UC01(("UC-01: Đăng ký"))
            UC02(("UC-02: Đăng nhập / Đăng xuất"))
            UC03(("UC-03: Cập nhật hồ sơ & ảnh"))
            UC04(("UC-04: Đổi mật khẩu"))
        end
        subgraph G_CAT["Phân hệ Danh mục (TV2)"]
            UC05(("UC-05: Quản lý danh mục"))
            UC06(("UC-06: Quản lý thương hiệu"))
        end
        %% Bổ sung đầy đủ các nhóm phân hệ TV3 .. TV8 (UC-07 .. UC-26)
    end

    Guest --> UC01
    Guest --> UC02
    Member --> UC02
    Member --> UC03
    Member --> UC04
    Admin --> UC02
    Admin --> UC05
    Admin --> UC06
```

### Danh mục Ca sử dụng

| Mã UC | Tên Ca sử dụng | Tác nhân | Quan hệ | Chi tiết đặc tả |
|---|---|---|---|---|
| UC-01 | Đăng ký tài khoản | Khách vãng lai | - | [dac-ta.md](./use-cases/UC-01-dang-ky-tai-khoan/dac-ta.md) |
| UC-02 | Đăng nhập / Đăng xuất | Khách vãng lai, Thành viên, Quản trị viên | - | [dac-ta.md](./use-cases/UC-02-dang-nhap-dang-xuat/dac-ta.md) |
| ... | *(Liệt kê đầy đủ từ UC-01 đến UC-26, ghi rõ quan hệ `<<include>>` / `<<extend>>`)* | ... | ... | ... |

---

## 3. Sơ đồ Máy trạng thái (State Machine Diagrams)

### 3.1. Máy trạng thái của Tin đăng (`Listing`)

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Đăng tin sạch (riskScore <= 29)
    [*] --> PENDING : Đăng tin rủi ro (riskScore >= 30)
    PENDING --> ACTIVE : Admin duyệt
    PENDING --> REJECTED : Admin từ chối
    ACTIVE --> HIDDEN : Người bán ẩn tin
    HIDDEN --> ACTIVE : Người bán bỏ ẩn
    ACTIVE --> PENDING : Người bán sửa tin / >= 3 báo cáo cộng đồng
    HIDDEN --> PENDING : Người bán sửa tin
    REJECTED --> PENDING : Người bán chỉnh sửa gửi duyệt lại
    ACTIVE --> REJECTED : Admin gỡ tin vi phạm
    HIDDEN --> REJECTED : Admin gỡ tin vi phạm
    ACTIVE --> IN_TRANSACTION : Chấp nhận Yêu cầu mua / Đề nghị trao đổi
    IN_TRANSACTION --> ACTIVE : Hủy giao dịch / Tự hủy quá 7 ngày / Admin hủy
    IN_TRANSACTION --> SOLD : Hoàn tất giao dịch Mua (2 chiều hoặc tự động 72h)
    IN_TRANSACTION --> EXCHANGED : Hoàn tất giao dịch Trao đổi (2 chiều hoặc tự động 72h)
    SOLD --> [*]
    EXCHANGED --> [*]
```

| Trạng thái | Ý nghĩa | Điều kiện chuyển đi hợp lệ |
|---|---|---|
| `PENDING` | Chờ Admin kiểm duyệt | `ACTIVE`, `REJECTED` |
| `ACTIVE` | Đang hiển thị công khai, nhận mua/đổi | `PENDING`, `IN_TRANSACTION`, `HIDDEN`, `REJECTED` |
| `IN_TRANSACTION` | Đang khóa trong đúng 1 giao dịch | `ACTIVE`, `SOLD`, `EXCHANGED` |
| `HIDDEN` | Người bán tạm ẩn khỏi sàn | `PENDING`, `ACTIVE`, `REJECTED` |
| `REJECTED` | Bị Admin từ chối / gỡ vi phạm | `PENDING` |
| `SOLD` / `EXCHANGED` | Trạng thái kết thúc | *(Không thể chuyển ra)* |

### 3.2. Máy trạng thái của Yêu cầu mua (`PurchaseRequest`) & Đề nghị trao đổi (`ExchangeOffer`)

```mermaid
stateDiagram-v2
    [*] --> PENDING : Thành viên gửi yêu cầu / đề nghị
    PENDING --> ACCEPTED : Chủ tin chấp nhận (sinh Transaction)
    PENDING --> REJECTED : Chủ tin từ chối / Tự từ chối do tin bị khóa
    PENDING --> CANCELLED : Người gửi chủ động hủy
    ACCEPTED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
```

### 3.3. Máy trạng thái của Giao dịch (`Transaction`)

```mermaid
stateDiagram-v2
    [*] --> IN_PROGRESS : Chủ tin chấp nhận Yêu cầu mua / Đề nghị trao đổi
    IN_PROGRESS --> COMPLETED : Đủ 2 cờ xác nhận HOẶC 1 bên xác nhận quá 72 giờ
    IN_PROGRESS --> CANCELLED : Một bên hủy / Chưa ai xác nhận quá 7 ngày / Admin hủy treo
    COMPLETED --> [*]
    CANCELLED --> [*]
```

### 3.4. Máy trạng thái của Báo cáo vi phạm (`Report`) & Tài khoản (`User`)

```mermaid
stateDiagram-v2
    state "Báo cáo vi phạm (Report)" as R {
        [*] --> R_PENDING : Thành viên gửi báo cáo
        R_PENDING --> RESOLVED : Admin xác nhận xử lý
        R_PENDING --> DISMISSED : Admin bỏ qua báo cáo
        RESOLVED --> [*]
        DISMISSED --> [*]
    }
    state "Tài khoản (User)" as U {
        [*] --> U_ACTIVE : Đăng ký thành công
        U_ACTIVE --> LOCKED : Admin khóa tài khoản
        LOCKED --> U_ACTIVE : Admin mở khóa tài khoản
    }
```

---

## 4. Quy tắc nghiệp vụ cốt lõi (Business Rules)

- **BR-01 (Phân quyền 2 vai trò):** Hệ thống gồm 2 nhóm quyền chính: Thành viên (`USER`, tương thích ngược `SELLER`) vừa mua vừa bán/trao đổi trực tiếp không cần bước nâng cấp Shop; Quản trị viên (`ADMIN`) chỉ quản trị & kiểm duyệt, không tham gia mua/bán/lưu tin.
- **BR-02 (Bảo vệ phiên & Tài khoản bị khóa):** Phiên đăng nhập lưu bằng JWT trong `httpOnly cookie` (`SameSite=Lax`), kiểm tra lại trạng thái `ACTIVE` từ CSDL trên mỗi yêu cầu để khóa tài khoản có hiệu lực ngay lập tức.
- **BR-03 (Kiểm duyệt tự động 2 lớp):** Lớp 1 chấm điểm rủi ro (`0..100`) khi đăng tin (`<= 29` tự duyệt `ACTIVE`, `>= 30` vào `PENDING`); Lớp 2 tự đưa tin `ACTIVE` nhận `>= 3` báo cáo `PENDING` độc lập về `PENDING` để Admin kiểm tra.
- **BR-04 (Chống giao dịch trùng & Khóa nguyên tử):** Một tin đăng chỉ được nằm trong tối đa 1 giao dịch `IN_PROGRESS`; chấp nhận 1 yêu cầu mua hoặc đề nghị trao đổi phải khóa đồng thời tin liên quan trong 1 DB transaction và tự động từ chối mọi yêu cầu/đề nghị cạnh tranh đang `PENDING`.
- **BR-05 (Xác nhận 2 chiều & Xử lý giao dịch treo):** Giao dịch hoàn tất khi cả 2 bên xác nhận; chưa bên nào xác nhận quá 7 ngày tự hủy và mở lại tin; 1 bên đã xác nhận quá 72 giờ tự hoàn tất; nhắc đối tác giãn cách 12 giờ; Admin có quyền hủy cưỡng chế kèm nhật ký.
- **BR-06 (Hội thoại 1-1 duy nhất & Đánh giá uy tín):** Giữa 2 người dùng chỉ tồn tại duy nhất 1 cuộc hội thoại (`participantKey`), đính kèm sản phẩm theo từng tin nhắn; mỗi bên trong giao dịch `COMPLETED` chỉ được gửi tối đa 1 đánh giá (`1..5` sao) cho đối tác.
- **BR-07 (Truy vết kiểm duyệt):** Mọi thao tác quản trị của Admin đều phải ghi vào `AdminAuditLog` trong cùng DB transaction.
````

---

## TEMPLATE 2: `docs/01-phantich/use-cases/UC-XX-<ten-khong-dau>/dac-ta.md`

*(Mỗi thành viên viết đầy đủ 11 mục theo đúng khuôn mẫu này cho từng UC mình phụ trách.)*

````markdown
# Use Case: <Tên Use Case>

## 1. Thông tin chung
- **Mã Use Case:** UC-XX
- **Mức quan trọng:** Cao / Trung bình / Thấp
- **Tác nhân:** <Tên tác nhân chính / phụ>
- **Sự kiện kích hoạt:** <Hành động của tác nhân hoặc sự kiện hệ thống khởi phát UC>

## 2. Mô tả ngắn gọn
<1 đoạn văn ngắn 2-4 câu mô tả mục tiêu nghiệp vụ và giá trị của Use Case trong hệ thống Elade.>

## 3. Tiền điều kiện
- <Điều kiện về phiên đăng nhập / vai trò tác nhân>
- <Điều kiện về trạng thái dữ liệu tồn tại trong CSDL trước khi chạy UC>

## 4. Luồng sự kiện cơ sở (<Tên luồng chính>)
1. <Tác nhân thực hiện thao tác trên giao diện...>
2. <Hệ thống hiển thị / tải dữ liệu...>
3. <Tác nhân nhập dữ liệu và gửi yêu cầu...>
4. Hệ thống thực hiện luồng con **S-1: <Tên luồng con kiểm tra hợp lệ>**.
5. Hệ thống thực hiện luồng con **S-2: <Tên luồng con xử lý giao dịch CSDL / cập nhật trạng thái>**.
6. <Hệ thống trả kết quả, gửi thông báo (nếu có) và cập nhật giao diện.>

## 5. Các luồng con
- **S-1: <Tên luồng con 1>**
  1. <Bước 1...>
  2. <Bước 2...>
- **S-2: <Tên luồng con 2>**
  1. <Bước 1...>
  2. <Bước 2...>

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1 | Ở bước 3 | <Điều kiện bỏ trống / sai định dạng / thao tác hủy> | <Thông báo lỗi cụ thể hoặc đóng hộp thoại, không ghi DB> | Quay lại bước 3 / Kết thúc UC |
| 2 | Ở bước 4 (`S-1`) | <Sai quyền / không phải chủ sở hữu / tài khoản bị khóa> | Từ chối (`HTTP 401` hoặc `403`) và báo rõ nguyên nhân | Kết thúc UC |
| 3 | Ở bước 5 (`S-2`) | <Xung đột trạng thái / trùng dữ liệu / thao tác đồng thời> | Rollback transaction, trả `HTTP 409 CONFLICT`, thông báo và tải lại trạng thái mới nhất | Quay lại bước 3 |
| 4 | Ở bước 5 | <Mất kết nối / quá thời gian chờ Timeout> | Mở lại nút bấm, giữ nguyên dữ liệu người dùng đã nhập, báo lỗi kết nối | Kết thúc UC |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `<ten_truong>` | <Mô tả ngữ nghĩa> | Có / Không | <Kiểu dữ liệu, biên độ dài, miền giá trị> | `<Ví dụ cụ thể>` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `<ten_truong>` | <Mô tả ngữ nghĩa> | <Định dạng JSON / hiển thị UI> | `<Ví dụ cụ thể>` |

## 9. Hậu điều kiện
- <Trạng thái các bản ghi CSDL được tạo mới / cập nhật sau khi UC thành công.>
- <Thông báo (`Notification`) / Nhật ký (`AdminAuditLog`) phát sinh (nếu có) và trạng thái giao diện sau khi hoàn tất.>

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| **US-XX.1** | <Tác nhân> | Là <Tác nhân>, tôi muốn <hành động>, để <giá trị đạt được>. | **Cao** - <Lý do nghiệp vụ> | <Giả định hiện hành hoặc điểm nghiệp vụ cần chốt> |

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-XX.1`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-XX.1.1** | Happy Path | <Trạng thái tiền điều kiện đầy đủ> | <Hành động chính của người dùng> | <Mã HTTP, thay đổi DB, thông báo và hiển thị UI mong đợi> |
| **AC-XX.1.2** | Alternative | <Ngữ cảnh nhánh thay thế hợp lệ> | <Hành động thay thế (VD: bấm Hủy, dùng tùy chọn phụ)> | <Hành vi hệ thống tương ứng> |
| **AC-XX.1.3** | Exception | <Ngữ cảnh đầu vào sai / vi phạm quy tắc / sai quyền> | <Gửi dữ liệu vi phạm hoặc gọi API trái phép> | <Mã HTTP `400`/`401`/`403`/`404`, thông điệp lỗi tiếng Việt, không ghi DB> |
| **AC-XX.1.4** | Timeout | <Mạng gián đoạn hoặc máy chủ không phản hồi / phiên hết hạn> | <Người dùng bấm gửi thao tác> | <UI mở khóa nút, giữ dữ liệu form, báo lỗi hoặc chuyển `/login` nếu `401`> |
| **AC-XX.1.5** | Conflict | <Hai yêu cầu đồng thời hoặc dữ liệu vừa đổi trạng thái trước 1 tích tắc> | <Thực thi thao tác ghi đồng thời> | <Đảm bảo toàn vẹn bằng DB transaction / điều kiện nguyên tử; trả `409 CONFLICT` cho yêu cầu đến sau> |

## 11. Các sơ đồ phân tích của Use Case

*(Tất cả sơ đồ vẽ bằng Mermaid nhúng trực tiếp, tuân thủ Quy chuẩn vẽ sơ đồ chung đính kèm.)*

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

```mermaid
flowchart TD
    %% Vẽ swimlane rõ ràng giữa Tác nhân / Giao diện / Hệ thống xử lý
    subgraph ACTOR["Tác nhân"]
        A0((Bắt đầu)) --> A1["Thao tác khởi phát"]
    end
    subgraph SYSTEM["Hệ thống Elade"]
        A1 --> S1{"Kiểm tra quyền & dữ liệu hợp lệ?"}
        S1 -- "Không" --> S2["Trả lỗi 400 / 401 / 403"]
        S2 --> E1(((Kết thúc)))
        S1 -- "Có" --> S3["Xử lý nghiệp vụ trong Transaction"]
        S3 --> S4{"Thành công (không xung đột 409)?"}
        S4 -- "Không" --> S5["Rollback & Trả 409 CONFLICT"]
        S5 --> E1
        S4 -- "Có" --> S6["Lưu CSDL & Gửi thông báo"]
        S6 --> E2(((Kết thúc)))
    end
```

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

```mermaid
classDiagram
    %% Các lớp thực thể, biên (UI/Route) và điều khiển (Service) tham gia trực tiếp vào UC-XX
    class ExampleRouteHandler {
        +POST(request) NextResponse
    }
    class ExampleService {
        +executeAction(actorId, input) ResultDTO
    }
    class DomainEntity {
        +String id
        +String status
        +DateTime createdAt
    }
    ExampleRouteHandler --> ExampleService : ủy thác xử lý
    ExampleService --> DomainEntity : đọc / ghi qua Prisma
```

### 11.3. Sơ đồ Tuần tự (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor User as Tác nhân
    participant UI as Giao diện Web (Next.js)
    participant API as Route Handler (/api/...)
    participant SVC as Service nghiệp vụ
    participant DB as CSDL SQLite (Prisma)

    User->>UI: Thực hiện thao tác
    UI->>API: HTTP POST / PATCH (JSON + Cookie JWT)
    activate API
    API->>API: Kiểm tra Same-Origin & requireUser()
    API->>SVC: Gọi hàm nghiệp vụ(userId, input)
    activate SVC
    SVC->>DB: BEGIN Transaction & kiểm tra điều kiện
    alt Dữ liệu hợp lệ & không xung đột
        SVC->>DB: Ghi bản ghi + Notification / AuditLog
        DB-->>SVC: Commit thành công
        SVC-->>API: Trả DTO kết quả
        API-->>UI: 200 / 201 { data: ... }
        UI-->>User: Hiển thị kết quả & thông báo thành công
    else Vi phạm quy tắc hoặc xung đột đồng thời
        DB-->>SVC: Rollback
        SVC-->>API: Ném DomainError (400 / 403 / 409)
        API-->>UI: { error: { code, message } }
        UI-->>User: Hiển thị thông báo lỗi & giữ nguyên dữ liệu form
    end
    deactivate SVC
    deactivate API
```

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

*(Bắt buộc đưa vào nếu UC-XX làm thay đổi trạng thái của một thực thể; nếu UC chỉ đọc/truy vấn dữ liệu thì ghi rõ: "Use Case chỉ thực hiện truy vấn dữ liệu, không làm thay đổi trạng thái thực thể.")*

```mermaid
stateDiagram-v2
    [*] --> TRANG_THAI_1 : Khởi tạo
    TRANG_THAI_1 --> TRANG_THAI_2 : Sự kiện chuyển đổi
    TRANG_THAI_2 --> [*]
```
````

---

## TEMPLATE 3: `docs/02-thietke/01-kien-truc-he-thong.md`

*(Chủ sở hữu: **TV2 - System / DB Architect**.)*

````markdown
# Thiết kế Kiến trúc Hệ thống

## 1. Chiến lược thiết kế & Công nghệ lựa chọn

### 1.1. Chiến lược thiết kế
- **Phát triển toàn bộ hệ thống lõi theo kiến trúc Modular Monolith trên nền tảng Full-stack Next.js App Router:** Tự xây dựng giao diện Web (Server & Client Components), tầng Backend Route Handlers (`/api/**`), tầng Dịch vụ nghiệp vụ theo 8 phân hệ dọc (`src/features/**`), máy trạng thái chuẩn hóa (`src/lib/listing-state.ts`), cơ chế kiểm duyệt lai 2 lớp (`src/lib/auto-moderation.ts`) và tầng lưu trữ SQLite cục bộ qua Prisma ORM.
- **Vận hành hoàn toàn trên máy cục bộ (Local-first):** Không phụ thuộc dịch vụ đám mây hay thanh toán trung gian, tối ưu cho môi trường học thuật, kiểm thử tự động và trình diễn sản phẩm.

### 1.2. Công nghệ lựa chọn (Tech Stack)

| Thành phần | Công nghệ lựa chọn |
|---|---|
| **Framework Full-stack** | Next.js 16 (App Router, Server Components mặc định) |
| **Ngôn ngữ** | TypeScript (`strict: true`, cấm `any`) |
| **Giao diện (UI)** | Tailwind CSS v4 (hỗ trợ Light Mode Warm Brown & Dark Mode Warm Espresso + bộ SVG Icon tự vẽ) |
| **ORM & CSDL** | Prisma 6 (Singleton Client tại `src/lib/prisma.ts`) + SQLite (`prisma/dev.db`, 15 bảng) |
| **Xác thực & Bảo mật** | JWT ký HMAC-SHA256 lưu trong `httpOnly cookie`, băm mật khẩu `bcryptjs` (cost 10), kiểm tra Same-Origin |
| **Lưu trữ tệp** | Hệ thống tệp cục bộ (`public/uploads/listings/`, `public/uploads/profiles/`, `public/images/catalog/`) |
| **Kiểm thử** | Vitest (Unit & API Integration tests tại `tests/`) |

---

## 2. Các yêu cầu phi chức năng (Non-Functional Requirements)

| Nhóm yêu cầu | Mã | Mô tả yêu cầu cụ thể | Giải pháp kiến trúc đáp ứng |
|---|---|---|---|
| **Hiệu năng** | NFR-01 | Trang danh sách/tìm kiếm phản hồi nhanh ở local (`< 500 ms`); tránh truy vấn N+1 khi nạp thống kê đánh giá & số tin nhắn chưa đọc. | Đánh chỉ mục tổ hợp trong `prisma/schema.prisma`; dùng `select` đúng cột cần thiết; gộp truy vấn thống kê bằng `groupBy` (`getUsersReviewStatsMap`, `unreadGroups`). |
| **Bảo mật** | NFR-02 | Chống lộ `passwordHash`, chống XSS/CSRF, khóa tài khoản có hiệu lực tức thì, chặn tải tệp giả mạo định dạng. | `httpOnly` + `SameSite=Lax` cookie; `assertSameOrigin` trên mọi API ghi; `getCurrentUser()` đối chiếu trạng thái `ACTIVE` trong DB; kiểm tra magic bytes (JPG/PNG/WebP) và đổi tên tệp bằng UUID. |
| **Truy vết hoạt động** | NFR-03 | Lưu vết đầy đủ mọi thao tác kiểm duyệt, quản lý danh mục, khóa tài khoản và hủy giao dịch treo của Admin. | Bảng `admin_audit_logs` ghi nguyên tử cùng `prisma.$transaction` qua helper `recordAdminAudit()`. |
| **Toàn vẹn & Đồng thời** | NFR-04 | Một tin đăng chỉ tham gia tối đa 1 giao dịch `IN_PROGRESS`; giao dịch trao đổi khóa đồng thời cả 2 máy; giao dịch treo được tự xử lý sau 7 ngày / 72 giờ. | `prisma.$transaction` kết hợp cập nhật có điều kiện (`updateMany` kèm trạng thái cũ); ràng buộc `@unique` trên `participantKey`, `(transactionId, reviewerId)`, `(userId, listingId)`. |
| **Khả năng bảo trì** | NFR-05 | 8 thành viên phát triển song song 8 phân hệ dọc mà không xung đột mã nguồn. | Tổ chức theo Feature-Sliced Vertical Modules (`src/features/<module>/`) + dùng chung hằng số & state machine tại `src/lib/`. |
| **Khả năng mở rộng** | NFR-06 | Dễ chuyển từ SQLite sang PostgreSQL và từ polling chat sang WebSocket/SSE ở giai đoạn mở rộng sau này. | Cô lập truy vấn sau Prisma Client Singleton và tầng Service độc lập với Route Handler. |

---

## 3. Kiến trúc tổng thể & Mô-đun hóa hệ thống

### 3.1. Mô hình kiến trúc 3-dãy (3-Tier Architecture)
- **Dãy trình diễn (Presentation Tier):** Trình duyệt Web hiển thị giao diện React / Next.js App Router (Server Components kết hợp Client Components tương tác), quản lý giao diện Sáng/Tối và polling thông báo / chat.
- **Dãy ứng dụng (Application Tier):** Máy chủ Node.js chạy Next.js 16 gồm 3 lớp rõ rệt: `Route Handlers / Pages (src/app/)` -> `Feature Services & Rules (src/features/**)` -> `Shared Core Libraries (src/lib/)`.
- **Dãy dữ liệu (Data Tier):** Cơ sở dữ liệu quan hệ SQLite (`prisma/dev.db`) qua Prisma Client Singleton và kho tệp ảnh cục bộ (`public/uploads/**`).

### 3.2. Phân chia 8 mô-đun nghiệp vụ (Modular Monolith)

| Mô-đun | Thành viên | Ca sử dụng phụ trách | Trách nhiệm chính |
|---|---|---|---|
| `auth` | TV1 | UC-01 .. UC-04 | Đăng ký, đăng nhập/đăng xuất JWT `httpOnly`, cập nhật hồ sơ, upload ảnh đại diện/ảnh bìa, đổi mật khẩu. |
| `catalog` & `lib` | TV2 | UC-05 .. UC-06 | Schema 15 bảng, hằng số, State Machine, kiểm duyệt tự động, helper API/Notification/AuditLog và CRUD Danh mục & Thương hiệu. |
| `listing` | TV3 | UC-07 .. UC-09 | Đăng tin, tải ảnh thiết bị, tự nhập danh mục/thương hiệu/tình trạng, chỉnh sửa, ẩn/bỏ ẩn và quản lý tin đăng. |
| `discovery`, `cart`, `chat`, `review` | TV4 | UC-10 .. UC-14 | Khám phá, lọc nâng cao, so sánh cấu hình, tin đã lưu, trang cá nhân công khai, chat 1-1 đính kèm sản phẩm và đánh giá sao. |
| `purchase` & `notification` | TV5 | UC-15 .. UC-17 | Gửi/xem/hủy yêu cầu mua trả giá và quản lý trung tâm thông báo toàn sàn. |
| `transaction` | TV6 | UC-18 .. UC-20 | Chấp nhận/từ chối yêu cầu mua, xác nhận giao dịch 2 chiều, hủy giao dịch, nhắc đối tác và đối soát tự động 7 ngày / 72 giờ. |
| `exchange` | TV7 | UC-21 .. UC-22 | Gửi/hủy/từ chối/chấp nhận đề nghị trao đổi 2 thiết bị kèm tiền bù và khóa đồng thời 2 tin đăng. |
| `report` & `admin` | TV8 | UC-23 .. UC-26 | Báo cáo tin vi phạm (hậu kiểm Lớp 2), kiểm duyệt tin đăng, khóa/mở khóa tài khoản, hủy giao dịch treo, thống kê và nhật ký kiểm duyệt. |

---

## 4. Sơ đồ Thành phần (Component Diagram)

```mermaid
flowchart TB
    %% Tuân thủ Quy chuẩn vẽ Component Diagram chung đính kèm
    subgraph UI["<<giao diện>> Presentation Tier (Next.js Pages & Client Components)"]
        UI_PUB["Khám phá, Chi tiết & So sánh"]
        UI_MEM["Hồ sơ, Tin đăng, Lưu tin, Chat 1-1, Giao dịch, Trao đổi"]
        UI_ADM["Bảng điều khiển Quản trị (/admin)"]
    end

    subgraph API["<<API>> Next.js Route Handlers (src/app/api/**)"]
        API_AUTH["Auth & Profile API"]
        API_CAT["Catalog API"]
        API_LIST["Listing & Upload API"]
        API_SOC["Saved, Chat & Review API"]
        API_DEAL["Purchase, Exchange & Transaction API"]
        API_ADM["Report, Notification & Admin API"]
    end

    subgraph SVC["<<dịch vụ>> Business Logic Services (src/features/** & src/lib/**)"]
        SVC_CORE["Shared Core: Auth, StateMachine, AutoModeration, Notifications, AuditLog"]
        SVC_MODS["8 Feature Services (auth, catalog, listing, discovery/chat/review, purchase, transaction, exchange, admin)"]
    end

    subgraph DATA["<<dữ liệu>> Persistence & Local Storage"]
        PRISMA["Prisma Client Singleton (src/lib/prisma.ts)"]
        SQLITE[("SQLite DB (prisma/dev.db)")]
        FS[("Kho tệp cục bộ (public/uploads/**)")]
    end

    UI_PUB --> API_CAT
    UI_PUB --> API_LIST
    UI_MEM --> API_AUTH
    UI_MEM --> API_LIST
    UI_MEM --> API_SOC
    UI_MEM --> API_DEAL
    UI_MEM --> API_ADM
    UI_ADM --> API_CAT
    UI_ADM --> API_ADM

    API_AUTH & API_CAT & API_LIST & API_SOC & API_DEAL & API_ADM --> SVC_MODS
    SVC_MODS --> SVC_CORE
    SVC_MODS & SVC_CORE --> PRISMA
    PRISMA --> SQLITE
    API_AUTH & API_LIST --> FS
```

**Mô tả các thành phần và giao diện chính:**
- *(TV2 điền mô tả chi tiết từng nhóm thành phần, giao diện cung cấp / yêu cầu và chiều phụ thuộc 1 chiều.)*

---

## 5. Sơ đồ Triển khai (Deployment Diagram)

```mermaid
flowchart LR
    %% Tuân thủ Quy chuẩn vẽ Deployment Diagram chung đính kèm
    subgraph CLIENT["<<device>> Máy khách (Trình duyệt Web)"]
        BROWSER["<<execution environment>> Chrome / Edge / Safari\nNext.js Hydration + Client UI\nlocalStorage (theme, compareIds)"]
    end

    subgraph HOST["<<device>> Máy chủ cục bộ (Windows / macOS / Linux - localhost:3000)"]
        subgraph NODE["<<execution environment>> Node.js 20+ / Next.js 16 Server"]
            APP["<<artifact>> Elade Web App\nApp Router + API Route Handlers + Services"]
            ORM["<<artifact>> Prisma Query Engine"]
        end
        subgraph STORAGE["<<storage>> Lưu trữ cục bộ"]
            DB[("<<artifact>> prisma/dev.db\nSQLite 15 bảng")]
            UPLOADS[("<<artifact>> public/uploads/\nlistings/ & profiles/")]
        end
    end

    BROWSER -- "HTTP / REST JSON + Cookie JWT (httpOnly)" --> APP
    APP -- "Prisma Client API" --> ORM
    ORM -- "SQLite File I/O / SQL" --> DB
    APP -- "Node fs/promises File I/O" --> UPLOADS
```

**Mô tả các nút triển khai và giao thức kết nối:**
- *(TV2 mô tả chi tiết từng nút triển khai, cổng kết nối, tệp cấu hình `.env` và quy trình khởi chạy local `npm run dev` / `npm run build`.)*

---

## 6. Cấu trúc thư mục mã nguồn

```text
npcnpm/
├── docs/                   # Tài liệu 3 giai đoạn: 01-phantich, 02-thietke, 03-kiemthu
├── prisma/                 # schema.prisma (15 bảng), seed.ts, seed-catalog.ts, dev.db
├── public/                 # images/elade-*.svg, images/catalog/**, uploads/{listings,profiles}/
├── src/
│   ├── app/                # Next.js App Router (Pages + API Route Handlers)
│   ├── components/         # layout/ & ui/ (TV4)
│   ├── features/           # 8 phân hệ dọc (auth, catalog, listing, discovery, cart, chat, review, purchase, notification, transaction, exchange, report, admin)
│   └── lib/                # prisma, auth, constants, api-response, listing-state, auto-moderation, notifications, audit-log
└── tests/                  # Bộ kiểm thử tự động Vitest (16+ file)
```
````

---

## TEMPLATE 4: `docs/02-thietke/02-thiet-ke-csdl.md`

*(Chủ sở hữu: **TV2 - System / DB Architect**.)*

````markdown
# Thiết kế Lưu trữ Cố định (Cơ sở dữ liệu)

## 1. Lựa chọn hệ quản trị CSDL & Quy tắc ánh xạ

### 1.1. Lựa chọn hệ quản trị CSDL
- Hệ thống sử dụng **CSDL quan hệ SQLite** (`prisma/dev.db`) kết hợp **Prisma 6 ORM** (Singleton Client tại `src/lib/prisma.ts`).
- Do SQLite không hỗ trợ kiểu `enum` gốc qua Prisma, toàn bộ cột trạng thái lưu dạng `TEXT` và được kiểm soát thống nhất tại nguồn sự thật duy nhất `src/lib/constants.ts`.
- Đơn vị tiền tệ: `INTEGER` (VNĐ, không dùng `Float` để tránh sai số làm tròn).

### 1.2. Ánh xạ từ mô hình lĩnh vực sang bảng CSDL
- **R1 & R2:** Ánh xạ từng đối tượng lĩnh vực sang 1 bảng (`users`, `categories`, `brands`, `listings`, `purchase_requests`, `exchange_offers`, `transactions`, `reports`, `cart_items`, `notifications`, `admin_audit_logs`, `conversations`, `messages`, `reviews`, `shops`).
- **R5 (Thuộc tính bán cấu trúc / đa trị nhẹ):** `listings.specsJson`, `listings.imagesJson`, `reviews.tagsJson`, `admin_audit_logs.metadataJson` lưu chuỗi JSON đã chuẩn hóa; còn các tập thực thể lớn tách thành bảng riêng (`messages`, `notifications`, `reports`).
- **R6 (Quan hệ `N-N`):** `cart_items` (Tin đã lưu giữa `users` và `listings` với `UNIQUE(user_id, listing_id)`); `conversations` (1 hội thoại duy nhất cho mỗi cặp 2 người dùng với `UNIQUE(participantKey)`).
- **R7 (Quan hệ `1-N` & `1-1`):** Bổ sung khóa ngoại phía nhiều và ràng buộc `@unique` cho quan hệ `1-1` (`transactions.purchaseRequestId`, `transactions.exchangeOfferId`, `shops.ownerId`).

---

## 2. Sơ đồ bảng CSDL quan hệ (ERD)

```mermaid
erDiagram
    users ||--o{ listings : "đăng bán"
    categories ||--o{ listings : "phân loại"
    brands ||--o{ listings : "thương hiệu"
    listings ||--o{ purchase_requests : "nhận yêu cầu mua"
    users ||--o{ purchase_requests : "gửi yêu cầu mua"
    listings ||--o{ exchange_offers : "thiết bị mục tiêu / đem đổi"
    users ||--o{ exchange_offers : "đề nghị / nhận đổi"
    listings ||--o{ transactions : "thiết bị chính / phụ"
    purchase_requests ||--o| transactions : "phát sinh 0..1"
    exchange_offers ||--o| transactions : "phát sinh 0..1"
    transactions ||--o{ reviews : "có 0..2 đánh giá"
    users ||--o{ reviews : "viết / nhận đánh giá"
    users ||--o{ conversations : "tham gia chat 1-1"
    conversations ||--o{ messages : "chứa tin nhắn"
    listings ||--o{ messages : "đính kèm tư vấn"
    users ||--o{ cart_items : "lưu tin"
    listings ||--o{ cart_items : "được lưu"
    listings ||--o{ reports : "bị báo cáo"
    users ||--o{ reports : "báo cáo"
    users ||--o{ notifications : "nhận thông báo"
    users ||--o{ admin_audit_logs : "thực hiện kiểm duyệt"
    users ||--o| shops : "tương thích ngược"
```

**Tóm tắt các mối quan hệ giữa 15 bảng:**
- *(TV2 liệt kê đầy đủ bản số `1..1`, `0..1`, `0..*` và chính sách `ON DELETE` cho từng cặp bảng theo đúng `prisma/schema.prisma`.)*

---

## 3. Đặc tả chi tiết 15 bảng CSDL

*(Lặp lại khuôn bảng sau cho đủ 15 bảng: `users`, `categories`, `brands`, `listings`, `purchase_requests`, `exchange_offers`, `transactions`, `reports`, `cart_items`, `shops`, `notifications`, `admin_audit_logs`, `conversations`, `messages`, `reviews`.)*

### 3.1. Bảng `users` (Tài khoản người dùng)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `TEXT (CUID)` | `PRIMARY KEY` | Mã định danh người dùng |
| 2 | `email` | `TEXT` | `NOT NULL, UNIQUE` | Email đăng nhập duy nhất |
| ... | ... | ... | ... | ... |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | *Không có* | | | |

---

## 4. Kiểm chứng chuẩn hóa 3NF & Tối ưu chỉ mục

### 4.1. Kiểm chứng các dạng chuẩn (1NF, 2NF, 3NF)
- **Đạt chuẩn 1NF / 2NF / 3NF:** *(TV2 phân tích rõ các cột JSON phi chuẩn có chủ đích như `specsJson`/`imagesJson` và lý do đánh đổi hiệu năng trên SQLite.)*

### 4.2. Chỉ mục tối ưu truy vấn (`@@index` / `@@unique`)

| Tên / Bảng | Cột đánh chỉ mục | Mục đích tối ưu |
|---|---|---|
| `listings` | `(categoryId, status)`, `(brandId, status)`, `(status, createdAt)` | Lọc khám phá & sắp xếp tin mới nhất (`UC-10`) |
| `transactions` | `status`, `buyerId`, `sellerId`, `listingId` | Danh sách giao dịch & đối soát quá hạn (`UC-19`, `UC-20`) |
| ... | *(Liệt kê đầy đủ toàn bộ chỉ mục trong `prisma/schema.prisma`)* | ... |

---

## 5. Thiết kế tầng truy cập dữ liệu (Prisma Singleton & Feature Services)

| Module / Service | Bảng phụ trách | Các phương thức truy cập chính |
|---|---|---|
| `src/lib/prisma.ts` | Toàn bộ 15 bảng | Khởi tạo duy nhất 1 `PrismaClient` (Singleton trên `globalThis`) |
| `src/features/catalog/service.ts` | `categories`, `brands`, `admin_audit_logs` | `createCatalogCategory`, `updateCatalogCategory`, `createCatalogBrand`, `updateCatalogBrand` |
| ... | *(Liệt kê đủ 8 phân hệ)* | ... |

---

## 6. Bảo vệ CSDL: Giao dịch & Kiểm soát xung đột đồng thời

### 6.1. Cơ chế khóa đồng thời 2 thiết bị trao đổi (`UC-22`) & khóa tin mua bán (`UC-18`)
- *(Trình bày cụ thể `prisma.$transaction` + cập nhật có điều kiện `updateMany({ where: { id, status: "ACTIVE" } })` + từ chối cạnh tranh và kiểm tra `count !== 1 -> Rollback + 409 CONFLICT`.)*

### 6.2. Kiểm soát xung đột sửa tin (`Optimistic Concurrency` bằng `updatedAt`) & xác nhận 2 chiều (`UC-08`, `UC-19`)
- *(Trình bày rõ điều kiện `WHERE id = ? AND status = ? AND updatedAt = ?` và cách chống ghi đè trạng thái.)*
````

---

## TEMPLATE 5: `docs/02-thietke/03-thiet-ke-lop-va-nghiep-vu.md`

*(Chủ sở hữu: **TV2 - System / DB Architect** phối hợp với TV3, TV6, TV7, TV8.)*

````markdown
# 03. Thiết kế Lớp & Cơ chế Nghiệp vụ Cốt lõi

Tài liệu này cụ thể hóa tầng **Business Logic (`src/features/**`)**, tầng **Shared Core (`src/lib/**`)**, các nguyên lý thiết kế hướng đối tượng, mẫu thiết kế (Design Patterns) và các thuật toán lõi của hệ thống Elade.

---

## 1. Nguyên lý thiết kế hướng đối tượng

| Nguyên lý | Áp dụng cụ thể trong dự án |
| :--- | :--- |
| **High Cohesion - Low Coupling** | Tách 3 lớp: Route Handlers chỉ xác thực & gọi Service; Feature Services xử lý luật nghiệp vụ & transaction; Shared Core (`src/lib/*`) cung cấp State Machine, Auto-Moderation, Audit Log, Notification độc lập. |
| **SRP (Single Responsibility)** | Mỗi module/file giữ 1 trách nhiệm rõ ràng: `listing-state.ts` chỉ kiểm tra chuyển trạng thái; `auto-moderation.ts` chỉ chấm điểm rủi ro; `transaction/rules.ts` chỉ kiểm tra quy tắc giao dịch & deadline. |
| **OCP (Open/Closed)** | Bộ quy tắc chấm điểm rủi ro trong `auto-moderation.ts` và danh mục trạng thái trong `constants.ts` dễ mở rộng thêm tiêu chí mới mà không sửa luồng gọi ở Route Handler. |
| **LSP (Liskov Substitution)** | Các lớp lỗi miền (`AuthError`, `ListingError`, `PurchaseError`, `TransactionServiceError`, `ExchangeError`, `ChatError`, `ReviewError`, `AdminReportError`) đều kế thừa `Error` với chuẩn `{ code, message, status }` để ánh xạ đồng nhất sang HTTP Response. |
| **ISP (Interface Segregation)** | Tách rõ từng nhóm DTO và `Prisma.Select` chuyên biệt (`PUBLIC_USER_SELECT`, `SELLER_LISTING_SELECT`, `TRANSACTION_SELECT`) thay vì trả toàn bộ thực thể nặng và rò rỉ dữ liệu nhạy cảm. |
| **DIP & Pure Functions** | Các hàm quy tắc (`rules.ts`, `listing-state.ts`, `evaluateListingContentRisk`) viết dạng pure function không phụ thuộc DB, giúp kiểm thử đơn vị độc lập bằng Vitest. |
| **Law of Demeter** | Route Handlers và UI không truy cập trực tiếp chi tiết nội bộ của module khác mà chỉ gọi qua các hàm công khai được export từ Service. |

---

## 2. Các mẫu thiết kế (Design Patterns) áp dụng

| Mẫu thiết kế | Vai trò trong kiến trúc | Thành phần áp dụng | Lợi ích trực tiếp |
| :--- | :--- | :--- | :--- |
| **Singleton** (`<<singleton>>`) | Đảm bảo chỉ có duy nhất 1 kết nối `PrismaClient` trong toàn bộ tiến trình Node.js (kể cả khi Next.js HMR). | `src/lib/prisma.ts` | Tránh cạn kết nối SQLite và lỗi khóa tệp `dev.db`. |
| **State Machine (Finite State Table)** | Tập trung hóa toàn bộ chuyển trạng thái hợp lệ cho `Listing`, `PurchaseRequest`, `ExchangeOffer`, `Transaction`. | `src/lib/listing-state.ts` | Ngăn chuyển trạng thái sai luật (VD: sửa tin `SOLD`, nhảy cóc trạng thái). |
| **Facade** (`<<facade>>`) | Che giấu quy trình phức tạp phía sau 1 hàm dịch vụ duy nhất cho Route Handler. | `createListing()`, `acceptExchangeOffer()`, `reconcileExpiredTransactions()` | Route Handler gọn nhẹ, toàn bộ ghi DB + Notification + AuditLog nằm trong 1 transaction. |
| **Strategy / Rule Evaluator** | Đóng gói các quy tắc đánh giá rủi ro và đánh giá thời hạn giao dịch thành hàm độc lập dễ kiểm thử. | `evaluateListingAutoModeration()`, `evaluateTransactionDeadline()` | Dễ điều chỉnh ngưỡng rủi ro / thời hạn (`7 ngày`, `72 giờ`, `12 giờ`) tại `constants.ts`. |
| **DTO & Projection Mapper** | Lọc bỏ trường nhạy cảm (`passwordHash`) và chuẩn hóa dữ liệu JSON trước khi trả ra client. | `serializeListing()`, `serializeMessage()`, `toCartItemDTO()` | Bảo mật tuyệt đối và định dạng API nhất quán. |

---

## 3. Thiết kế lớp chi tiết & Bất biến (`<<invariant>>`)

### 3.1. Sơ đồ lớp thiết kế

```mermaid
classDiagram
    class ListingStateMachine {
        +canTransitionListing(from, to) boolean
        +assertListingTransition(from, to) void
        +canTransitionTransaction(from, to) boolean
        +isTransactionReadyToComplete(flags) boolean
    }
    class AutoModerationEngine {
        +evaluateListingContentRisk(input) RiskScore
        +evaluateListingAutoModeration(db, input) AutoModerationResult
    }
    class ListingService {
        +createListing(sellerId, input) SellerListing
        +editListing(sellerId, id, input) SellerListing
        +toggleListingVisibility(sellerId, id) SellerListing
    }
    class TransactionService {
        +acceptPurchaseRequest(sellerId, reqId) TransactionDTO
        +confirmTransaction(actorId, txId) TransactionDTO
        +cancelTransaction(actorId, txId) TransactionDTO
        +reconcileExpiredTransactions(now) ReconcileSummary
        +remindTransactionPartner(actorId, txId) TransactionDTO
        +cancelTransactionByAdmin(adminId, txId, reason) TransactionDTO
    }
    class ExchangeService {
        +createExchangeOffer(proposerId, input) ExchangeOfferDTO
        +acceptExchangeOffer(receiverId, offerId) Transaction
        +updateExchangeOfferStatus(actorId, offerId, action) ExchangeOfferDTO
    }
    class AdminService {
        +moderateListingByAdmin(listingId, action, adminId) Listing
        +resolveReportByAdmin(reportId, input, adminId) Report
        +updateUserStatusByAdmin(adminId, targetId, status) User
    }

    ListingService --> AutoModerationEngine : chấm điểm Lớp 1
    ListingService --> ListingStateMachine : kiểm tra chuyển trạng thái
    TransactionService --> ListingStateMachine : khóa / hoàn tất / mở lại tin
    ExchangeService --> ListingStateMachine : khóa đồng thời 2 tin
    AdminService --> TransactionService : đối soát giao dịch quá hạn
    AdminService --> ListingStateMachine : duyệt / gỡ tin
```

### 3.2. Đặc tả lớp tầng Business Logic & Shared Core

| Lớp / Module | Thuộc tính / Phụ thuộc chính | Phương thức công khai (Public Methods) | Bất biến (`<<invariant>>`) |
| :--- | :--- | :--- | :--- |
| **`ListingService`** | `prisma`, `AutoModerationEngine`, `ListingStateMachine`, `notifications` | `createListing()`, `getSellerListings()`, `editListing()`, `toggleListingVisibility()` | Không sửa tin ở `IN_TRANSACTION`/`SOLD`/`EXCHANGED`; sửa tin `ACTIVE`/`HIDDEN`/`REJECTED` phải đưa về kiểm duyệt lại; dùng `updatedAt` chống ghi đè. |
| **`TransactionService`** | `prisma`, `rules.ts`, `ListingStateMachine`, `notifications`, `audit-log` | `acceptPurchaseRequest()`, `confirmTransaction()`, `cancelTransaction()`, `reconcileExpiredTransactions()`, `remindTransactionPartner()`, `cancelTransactionByAdmin()` | Không bao giờ `COMPLETED` nếu thiếu xác nhận hợp lệ; `COMPLETED` luôn đồng bộ `Listing -> SOLD/EXCHANGED`; nhắc đối tác giãn cách tối thiểu `12 giờ`. |
| ... | *(TV2 hoàn thiện đủ bảng đặc tả cho cả 8 phân hệ + Shared Core)* | ... | ... |

---

## 4. Đặc tả chi tiết phương thức & thuật toán cốt lõi

### 4.1. `evaluateListingAutoModeration(db, input)` (Kiểm duyệt tự động Lớp 1)
- **Tiền điều kiện:** ...
- **Hậu điều kiện:** ...
- **Luồng xử lý chi tiết:** *(Mô tả từng bước chấm điểm 8 nhóm tiêu chí, ngưỡng `<= 29` -> `AUTO_APPROVED`, `>= 30` -> `MANUAL_REVIEW`.)*

### 4.2. `acceptExchangeOffer(receiverId, offerId)` (Khóa đồng thời 2 thiết bị trao đổi)
- **Tiền điều kiện / Hậu điều kiện / Luồng xử lý chi tiết:** ...

### 4.3. `reconcileExpiredTransactions(now)` (Đối soát giao dịch treo 7 ngày / 72 giờ)
- **Tiền điều kiện / Hậu điều kiện / Luồng xử lý chi tiết:** ...

---

## 5. Sơ đồ luồng cơ chế lõi đặc thù của Elade

```mermaid
flowchart TD
    START(["Đăng tin mới (UC-07)"]) --> L1["Lớp 1: Chấm điểm rủi ro (0..100)\nTừ khóa cấm, giá lệch, ảnh thật, mô tả, uy tín, chống spam"]
    L1 --> D1{"riskScore <= 29?"}
    D1 -- "Có (An toàn)" --> ACT["Tự duyệt -> ACTIVE\nGửi thông báo duyệt tự động"]
    D1 -- "Không (>= 30)" --> PEN["Đưa vào PENDING kèm danh sách lý do\nChờ Admin duyệt tay (UC-24)"]
    ACT --> L2{"Nhận >= 3 báo cáo PENDING độc lập?"}
    L2 -- "Có (Lớp 2 Hậu kiểm)" --> HOLD["Tự chuyển ACTIVE -> PENDING\nThông báo chủ tin & chờ Admin"]
    L2 -- "Không" --> LIVE["Tiếp tục mở bán trên sàn"]
```
````

---

## TEMPLATE 6: `docs/02-thietke/04-hop-dong-api.md`

*(**TV2** dựng khung chung Mục 1, Mục 2 và Mục cuối; từng thành viên **TV1..TV8** biên soạn phần chi tiết Endpoint của phân hệ mình.)*

````markdown
# 04. Hợp đồng API (REST API Contract)

Tài liệu quy định hợp đồng giao tiếp HTTP/REST giữa Frontend và Backend cho toàn bộ 26 Use Case (`UC-01` .. `UC-26`) của hệ thống Elade.

---

## 1. Quy ước chung (API Conventions)

- **Base URL (cục bộ):** `http://localhost:3000` (tiền tố API: `/api`, tệp ảnh tĩnh: `/uploads/listings/{uuid}.{ext}` và `/uploads/profiles/{kind}-{uuid}.{ext}`).
- **Định dạng dữ liệu:**
  - Mặc định `Content-Type: application/json; charset=utf-8`.
  - Riêng `POST /api/listings/upload` và `POST /api/auth/me/media` dùng `multipart/form-data`.
- **Xác thực & Chống CSRF:**
  - JWT ký HMAC-SHA256 lưu trong cookie `httpOnly`, `SameSite=Lax`.
  - Mọi endpoint ghi (`POST`, `PATCH`, `DELETE`) kiểm tra cùng nguồn gốc (`assertSameOrigin`).
- **Khuôn JSON chuẩn thống nhất:**

```json
// Thành công
{ "data": { } }

// Thất bại
{ "error": { "code": "VALIDATION_ERROR", "message": "Mô tả lỗi tiếng Việt rõ ràng" } }
```

- **Bảng mã trạng thái HTTP sử dụng:**

| Mã HTTP | Mã `error.code` | Khi nào trả về |
| :--- | :--- | :--- |
| `200 OK` | - | Truy vấn, cập nhật, hủy, xác nhận, đăng xuất thành công |
| `201 Created` | - | Đăng ký, tạo tin đăng, tải ảnh, gửi yêu cầu mua/trao đổi/báo cáo/đánh giá thành công |
| `400 Bad Request` | `VALIDATION_ERROR` | Dữ liệu đầu vào sai định dạng, thiếu trường bắt buộc, vi phạm biên giá trị |
| `401 Unauthorized` | `UNAUTHENTICATED` | Chưa đăng nhập, cookie thiếu hoặc JWT hết hạn/không hợp lệ |
| `403 Forbidden` | `FORBIDDEN` | Sai vai trò, không phải chủ sở hữu, tài khoản bị khóa `LOCKED`, hoặc sai nguồn gốc (CSRF) |
| `404 Not Found` | `NOT_FOUND` | Không tìm thấy tài nguyên |
| `409 Conflict` | `CONFLICT` | Trùng dữ liệu, vi phạm chuyển trạng thái State Machine, xung đột đồng thời hoặc chưa hết cooldown |
| `500 Internal Server Error` | `INTERNAL_ERROR` | Lỗi máy chủ không mong đợi |

---

## 2. Bảng tổng hợp Endpoint

| Nhóm / Module | Method & Path | Mã UC | Quyền truy cập | Mô tả ngắn |
| :--- | :--- | :--- | :--- | :--- |
| `auth` (TV1) | `POST /api/auth/register` | `UC-01` | Công khai | Đăng ký tài khoản thành viên mới |
| `auth` (TV1) | `POST /api/auth/login` | `UC-02` | Công khai | Đăng nhập, cấp JWT `httpOnly cookie` |
| ... | *(Liệt kê đầy đủ toàn bộ ~45 endpoint hiện có trong `src/app/api/**`)* | ... | ... | ... |

---

## 3. Nhóm Auth & Hồ sơ (`UC-01` .. `UC-04` - TV1)

### 3.1. `POST /api/auth/register` (`UC-01`)
* **Quyền:** Công khai.
* **Request Body (`application/json`):**
```json
{
  "email": "thanhvien@nhom5.vn",
  "password": "Password123",
  "fullName": "Nguyễn Văn A",
  "phone": "0912345678",
  "city": "Hà Nội"
}
```
* **Response `201 Created`:**
```json
{
  "data": {
    "id": "clx...",
    "email": "thanhvien@nhom5.vn",
    "fullName": "Nguyễn Văn A",
    "role": "USER",
    "status": "ACTIVE"
  }
}
```
* **Lỗi có thể trả:** `400 VALIDATION_ERROR`, `409 CONFLICT` (Email đã tồn tại).

*(Tương tự viết tiếp cho Mục 4 Catalog - TV2, Mục 5 Listing - TV3, Mục 6 Discovery/Saved/Chat/Review - TV4, Mục 7 Purchase & Notification - TV5, Mục 8 Transaction - TV6, Mục 9 Exchange - TV7, Mục 10 Report & Admin - TV8.)*

---

## 11. Danh mục mã lỗi nghiệp vụ

| Mã lỗi (`error.code`) | HTTP | Endpoint liên quan | Mô tả ngắn |
| :--- | :---: | :--- | :--- |
| `UNAUTHENTICATED` | `401` | Mọi endpoint yêu cầu đăng nhập | Chưa có phiên hoặc JWT hết hạn |
| ... | ... | ... | ... |
````

---

## TEMPLATE 7: `docs/02-thietke/05-thiet-ke-giao-dien.md`

*(Chủ sở hữu: **TV4 - UI/UX Lead**.)*

````markdown
# 05. Thiết kế Giao diện & Trải nghiệm Người dùng (UI/UX & Luồng màn hình)

Tài liệu đặc tả hệ thống thiết kế giao diện **Elade** (Warm Brown + Dark/Light Mode + hệ thống SVG Icon tự vẽ), bản đồ điều hướng, sơ đồ luồng tương tác và danh mục nghiệm thu UI/UX.

---

## 1. Hệ thống thiết kế giao diện & Nguyên tắc UX cốt lõi

### 1.1. Bố cục thích ứng theo vai trò & thiết bị (Responsive & Role-Adaptive Layout)
- **Header 2 trạng thái thông minh:**
  - *Trạng thái Hero Overlay (đầu trang `/`):* Trong suốt nổi trên ảnh bìa Warm Brown, bên trái `Dành cho người bán`, ở giữa 5 danh mục chính, bên phải cụm nút tối bán trong suốt (`Tim | Chuông | Liên hệ | Quản lý tin | Đăng tin | Avatar | Chuyển Sáng/Tối`). Thanh tìm kiếm nổi nằm vắt ngang chân Hero.
  - *Trạng thái Sticky Solid (khi cuộn qua Hero hoặc ở các trang trong):* Nền đặc tương phản cao, thanh tìm kiếm `[Khu vực | Từ khóa | Tìm]` chuyển động mượt lên giữa Header.
- **Phân biệt rõ vai trò Thành viên và Quản trị viên:** Thành viên thấy đầy đủ nút Đăng tin, Quản lý tin, Tin đã lưu, Chat nổi góc trái; Quản trị viên tập trung tại `/admin` và ẩn các nút mua bán.

### 1.2. Kiểu chữ, Chủ đề Sáng/Tối, Biểu tượng SVG & Khả năng tiếp cận
- **Chủ đề màu:** Light Mode (`Warm Brown`: nền `#faf7f4`, bề mặt `#ffffff`, màu nhấn `#7c4a2d` / `#3e2723`) và Dark Mode (`Warm Espresso`), lưu lựa chọn vào `localStorage`.
- **Hệ thống biểu tượng & minh họa SVG tự vẽ:** 100% icon dùng `@/components/ui/Icons.tsx` (lưới 24x24, nét 1.8px) và hình minh họa trạng thái rỗng `EmptyUfoIllustration.tsx`; cấm dùng emoji thô thay cho icon giao diện.
- **Avatar & Ảnh bìa mặc định thông minh:** Tài khoản chưa đặt ảnh tự động sinh ảnh bìa gradient xác định theo ID/tên và ảnh đại diện chữ cái đầu đồng tông màu (`avatar-gradient.ts` + `UserAvatar.tsx` có `onError` fallback).

### 1.3. Bảng mã màu & tín hiệu ngữ nghĩa (Semantic Tokens)

| Ngữ cảnh áp dụng | Trạng thái / Nhãn | Màu hiển thị & Tín hiệu thị giác | Ý nghĩa & Hành vi tương tác |
| :--- | :--- | :--- | :--- |
| **Tin đăng (`Listing`)** | `ACTIVE` (Đang bán) | Xanh lá (`emerald`) + chấm tròn | Cho phép lưu tin, chat, mua, đề nghị trao đổi |
| | `PENDING` (Chờ duyệt) | Vàng hổ phách (`amber`) | Đang chờ Admin kiểm duyệt thủ công |
| | `IN_TRANSACTION` (Đang giao dịch) | Xanh dương (`sky`) | Khóa tạm thời, không nhận đơn mới |
| | `SOLD` / `EXCHANGED` | Tím / Xám trung tính | Đã kết thúc vòng đời |
| | `REJECTED` (Từ chối) | Đỏ (`rose`) | Bị gỡ hoặc từ chối duyệt |
| **Giao dịch (`Transaction`)** | `IN_PROGRESS` | Khung đếm ngược vàng (`7 ngày`) hoặc xanh (`72 giờ`) | Hiển thị 2 cờ xác nhận & nút `Nhắc đối tác` |
| **Trao đổi (`Exchange`)** | Huy hiệu `Trao đổi` | Tím (`violet`) + `ExchangeSwapIcon` | Chỉ báo tin cho phép đổi thiết bị |

### 1.4. Quy chuẩn 4 loại phản hồi & Các điểm tối ưu UX trọng tâm
- *(TV4 trình bày 4 cấp độ phản hồi Info / Success / Warning / Error và các tối ưu UX cốt lõi: Pop-up Chat góc trái đính kèm sản phẩm, gộp tìm kiếm vào thanh lọc `/listings`, hồ sơ 3 khối xếp chồng `/users/[id]`, bộ đếm ngược giao dịch treo.)*

---

## 2. Kiến trúc thông tin & Bản đồ điều hướng (Sitemap & Components)

### 2.1. Danh sách trang (Pages)

| STT | Route | Vai trò truy cập | Use Case phục vụ | API chính sử dụng |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `/` | Công khai | `UC-10` | Server Query + `GET /api/listings` |
| 2 | `/listings` | Công khai | `UC-10` | `GET /api/listings`, `GET /api/categories`, `GET /api/brands` |
| ... | *(Liệt kê đầy đủ toàn bộ các trang hiện có trong `src/app/`)* | ... | ... | ... |

### 2.2. Các Component tái sử dụng (`src/components/**`)

| Component | Vai trò & Tối ưu UX tích hợp | Trang sử dụng |
| :--- | :--- | :--- |
| `Navbar` | Header 2 trạng thái, tìm kiếm khu vực + từ khóa, badge tin chưa đọc, `NotificationBell`, `ThemeToggle` | Toàn ứng dụng |
| `FloatingChatWidget` | Pop-up trò chuyện góc trái đính kèm thẻ sản phẩm, thu gọn/mở rộng sang `/chat` | Toàn ứng dụng (Thành viên) |
| ... | *(Liệt kê đầy đủ các component dùng chung)* | ... |

---

## 3. Sơ đồ luồng tương tác giao diện (UI Navigation Flow)

```mermaid
flowchart LR
    HOME["Trang chủ (/)"] --> EXPLORE["Khám phá (/listings)"]
    HOME --> DETAIL["Chi tiết tin (/listings/[id])"]
    EXPLORE --> DETAIL
    EXPLORE --> COMPARE["So sánh (/compare)"]
    DETAIL --> SAVED["Tin đã lưu (/saved)"]
    DETAIL --> CHAT_POP["Pop-up Chat góc trái"]
    CHAT_POP --> CHAT_FULL["Hộp thư (/chat)"]
    DETAIL --> BUY_MODAL["Gửi yêu cầu mua"]
    BUY_MODAL --> MY_REQ["Yêu cầu đã gửi (/buyer/requests)"]
    DETAIL --> EX_MODAL["Đề nghị trao đổi"]
    EX_MODAL --> EX_PAGE["Quản lý trao đổi (/exchanges)"]
    MY_REQ --> TX_PAGE["Giao dịch 2 chiều (/transactions)"]
    EX_PAGE --> TX_PAGE
    TX_PAGE --> REVIEW["Đánh giá sao (ReviewModal)"]
    REVIEW --> PROFILE["Hồ sơ công khai (/users/[id])"]
```

---

## 4. Đặc tả chi tiết từng màn hình trọng tâm

| Màn hình | Bố cục & Thành phần hiển thị | Tương tác thông minh & Kiểm tra tại Client | Xử lý Trạng thái rỗng / Xung đột |
| :--- | :--- | :--- | :--- |
| **1. Trang chủ (`/`)** | ... | ... | ... |
| **2. Khám phá (`/listings`)** | ... | ... | ... |
| **3. Chi tiết tin (`/listings/[id]`)** | ... | ... | ... |
| *(Bổ sung đủ các màn hình: Đăng tin, Quản lý tin, Tin đã lưu, Chat, Giao dịch, Trao đổi, Hồ sơ, Admin)* | ... | ... | ... |

---

## 5. Danh mục nghiệm thu Giao diện & Trải nghiệm (UI/UX Acceptance Checklist)

1. *(Kiểm tra Light Mode & Dark Mode trên tất cả trang.)*
2. *(Kiểm tra Responsive Desktop / Tablet / Mobile.)*
3. *(Kiểm tra 100% không dùng emoji thô, không dấu `—`, trạng thái rỗng dùng `EmptyUfoIllustration`.)*
4. *(Kiểm tra giữ dữ liệu form khi lỗi mạng / `409 Conflict` và khóa nút chống bấm đúp.)*
````

---

## TEMPLATE 8: `docs/03-kiemthu/00-ke-hoach-kiem-thu.md`

*(Chủ sở hữu hợp nhất: **TV8 - QA / Test Lead**.)*

````markdown
# Giai đoạn 3: Kế hoạch Kiểm thử Tổng thể (Test Plan)

Tài liệu định nghĩa chiến lược kiểm thử, kỹ thuật thiết kế ca kiểm thử (Phân vùng tương đương EP & Phân tích giá trị biên BVA), bộ dữ liệu kiểm thử chuẩn và Ma trận truy vết 2 chiều (`UC <-> US <-> AC <-> TC`) cho toàn bộ 26 Use Case của hệ thống Elade.

---

## 1. Nguyên tắc & Kỹ thuật Thiết kế Test Case

1. **Truy vết hai chiều (`UC <-> US <-> AC <-> TC`):** Mọi Test Case đều gắn mã `AC-XX.y.z` gốc trong `dac-ta.md` (đủ 5 loại: *Happy Path*, *Alternative*, *Exception*, *Timeout*, *Conflict*).
2. **Tính đơn nguyên (Atomic Test Case):** Mỗi dòng Test Case kiểm tra đúng 1 kịch bản / 1 điều kiện biên độc lập; các AC nhiều nhánh tách thành `TC-XX.y.z-1`, `TC-XX.y.z-2`...
3. **Bảng Phân vùng tương đương (EP) & Phân tích giá trị biên (BVA):**

| Tham số kiểm tra | Biên dưới lỗi | Biên hợp lệ | Biên trên lỗi | Mã TC kiểm chứng |
| :--- | :--- | :--- | :--- | :--- |
| Mật khẩu đăng ký / đổi (`password`) | `5 ký tự` (`< 6`) | `6 .. 72 ký tự` | Rỗng / quá dài | `TC-01.1.3-1`, `TC-04.1.3-1` |
| Giá bán thiết bị (`price`) | `<= 0 VND` | `>= 1.000 VND` (an toàn `>= 50.000 VND`) | Số âm / chuỗi không phải số nguyên | `TC-07.1.3-1` |
| Số ảnh tải lên tin đăng | `0 ảnh` (bị cộng điểm rủi ro `+30`) | `1 .. 5 ảnh`, mỗi ảnh `<= 5MB` | `6 ảnh` hoặc `5.1MB` hoặc sai magic bytes | `TC-07.1.3-2`, `TC-07.1.3-3` |
| Điểm rủi ro kiểm duyệt Lớp 1 (`riskScore`) | - | `0 .. 29` (tự duyệt `ACTIVE`) | `30 .. 100` (giữ `PENDING`) | `TC-07.2.1`, `TC-07.2.2` |
| Ngưỡng hậu kiểm cộng đồng Lớp 2 | `1..2 báo cáo` (vẫn `ACTIVE`) | `>= 3 báo cáo PENDING` độc lập (`-> PENDING`) | Trùng người báo cáo (`409`) | `TC-23.1.1`, `TC-23.1.5` |
| Thời hạn giao dịch treo (0/2 và 1/2) | `< 7 ngày` (0/2) / `< 72 giờ` (1/2) | `>= 7 ngày` (`AUTO_CANCEL`) / `>= 72 giờ` (`AUTO_COMPLETE`) | Giao dịch đã `COMPLETED`/`CANCELLED` | `TC-19.2.1`, `TC-20.2.1` |
| Thời gian giãn cách nhắc đối tác | `< 12 giờ` (`409 CONFLICT`) | `>= 12 giờ` (`200 OK`) | - | `TC-19.2.2`, `TC-19.2.3` |
| Số sao đánh giá (`rating`) | `0 sao` | `1 .. 5 sao` | `6 sao` / số thập phân | `TC-14.2.1`, `TC-14.2.3` |
| Số thiết bị so sánh (`/compare`) | `0 .. 1 máy` | `2 .. 4 máy` | `5 máy` (bị chặn thêm) | `TC-11.1.1`, `TC-11.1.3` |

---

## 2. Các cấp độ kiểm thử & Công cụ

| Cấp độ | Công cụ thực thi | Mục tiêu kiểm chứng |
| :--- | :--- | :--- |
| **Unit & Pure Rule Test** | `Vitest` (`npm test`) | Kiểm tra `listing-state.ts`, `auto-moderation.ts`, `transaction/rules.ts`, `exchange/validation.ts`, `discovery/compare.ts`. |
| **API & Service Integration Test** | `Vitest` + Prisma SQLite local | Kiểm tra mã HTTP, JSON `{ data }` / `{ error }`, phân quyền, Same-Origin CSRF, giao dịch nguyên tử và Audit Log. |
| **Concurrency & Race Condition Test** | `Vitest` (`Promise.all`) | Kiểm tra chấp nhận trùng 2 yêu cầu mua, khóa trùng 2 thiết bị trao đổi, hủy chéo lúc chấp nhận, đánh giá trùng 2 lần. |
| **UI / UX Manual & Responsive Test** | Trình duyệt Desktop & Mobile (Light + Dark Mode) | Kiểm tra Header 2 trạng thái, Pop-up Chat góc trái, Upload ảnh, giữ form khi lỗi `409`/Timeout, trạng thái rỗng UFO SVG. |

---

## 3. Bộ Dữ liệu Kiểm thử Chuẩn (Test Seed Data)

*(Dữ liệu chuẩn sau khi chạy `npm run db:reset`, mật khẩu chung: `123456`)*

| Tài khoản (Email) | Họ tên | Khu vực | Vai trò | Vai trò kiểm thử chính |
| :--- | :--- | :--- | :--- | :--- |
| `admin@nhom5.vn` | Quản trị viên | Hà Nội | `ADMIN` | Kiểm duyệt tin, xử lý báo cáo, khóa user, hủy giao dịch treo, quản lý danh mục |
| `mua@nhom5.vn` | Phạm Minh Mua | Hà Nội | `USER` | Thành viên đi mua, lưu tin, gửi yêu cầu mua, chat, đánh giá |
| `an@nhom5.vn` | Nguyễn Văn An | Hà Nội | `USER` | Thành viên đăng bán & nhận đơn mua/trao đổi |
| `binh@nhom5.vn` | Trần Thị Bình | TP. Hồ Chí Minh | `USER` | Thành viên trao đổi chéo khu vực & kiểm thử xung đột đồng thời |
| `chi@nhom5.vn` | Lê Minh Chi | Đà Nẵng | `USER` | Thành viên có tin bị báo cáo mẫu, kiểm thử hậu kiểm & báo cáo |

---

## 4. Ma trận Truy vết Tổng hợp (RTM)

| Mã UC | Tên Use Case | Phụ trách | User Stories | Số AC | Tổng số TC đơn nguyên | Tài liệu Test Case |
| :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| `UC-01` | Đăng ký tài khoản | TV1 | `US-01.1` .. | ... | **... TC** | [test-cases.md](./use-cases/UC-01-dang-ky-tai-khoan/test-cases.md) |
| ... | *(Đủ 26 dòng từ UC-01 đến UC-26)* | ... | ... | ... | ... | ... |
| **Tổng** | **26 Use Cases** | **TV1-TV8** | **... US** | **... AC** | **... TC** | - |

---

## 5. Tiêu chí Nghiệm thu (Exit Criteria)

1. `npm run check` (`tsc --noEmit && vitest run`) và `npm run build` đạt **100% Pass**, không còn lỗi mức Critical/High.
2. Toàn bộ bài kiểm thử xung đột đồng thời (`409 CONFLICT`) đảm bảo không phát sinh 2 giao dịch `IN_PROGRESS` trên cùng 1 tin đăng và không mất dữ liệu thông báo/nhật ký.
3. Toàn bộ 26 tài liệu `dac-ta.md` và `test-cases.md` truy vết khép kín `UC <-> US <-> AC <-> TC`, tất cả sơ đồ Mermaid render hợp lệ không lỗi cú pháp.
````

---

## TEMPLATE 9: `docs/03-kiemthu/use-cases/UC-XX-<ten-khong-dau>/test-cases.md`

*(Mỗi thành viên viết 1 file `test-cases.md` tương ứng với mỗi `dac-ta.md` trong phân hệ của mình.)*

````markdown
# Test Cases - UC-XX: <Tên Use Case>

- **Nguồn đặc tả:** [UC-XX-<ten-khong-dau>/dac-ta.md](../../../01-phantich/use-cases/UC-XX-<ten-khong-dau>/dac-ta.md)
- **Endpoint liên quan:** `<METHOD /api/...>`, `<METHOD /api/...>`
- **Quy tắc thiết kế kiểm chứng:** <Tóm tắt ngắn các luật biên, phân quyền, khóa đồng thời hoặc state machine trọng tâm của UC này.>

---

## 1. `US-XX.1` - <Tên User Story 1>

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-XX.1.1-1** | `AC-XX.1.1` | Happy Path | <Tài khoản seed, trạng thái tin/đơn, dữ liệu đầu vào cụ thể> | <Bước 1, Bước 2...> | HTTP `200`/`201`, DB cập nhật đúng cột/trạng thái, UI cập nhật & hiển thị thông báo rõ ràng. | `Vitest` + UI | Pass / Chưa chạy |
| **TC-XX.1.2-1** | `AC-XX.1.2` | Alternative | <Ngữ cảnh nhánh thay thế> | <Thao tác nhánh thay thế> | <Hành vi đúng yêu cầu, không ghi sai DB> | UI | Pass / Chưa chạy |
| **TC-XX.1.3-1** | `AC-XX.1.3` | Exception | <Đầu vào vi phạm biên / sai quyền> | <Gửi request vi phạm> | HTTP `400`/`401`/`403`/`404`, `error.code` đúng chuẩn, DB không đổi. | `Vitest` | Pass / Chưa chạy |
| **TC-XX.1.4-1** | `AC-XX.1.4` | Timeout | <Giả lập phiên hết hạn / mất kết nối> | <Thực hiện thao tác> | UI mở khóa nút, giữ nguyên nội dung nhập, báo lỗi kết nối hoặc điều hướng `/login`. | UI | Chưa chạy |
| **TC-XX.1.5-1** | `AC-XX.1.5` | Conflict | <2 request đồng thời hoặc trạng thái vừa đổi trước đó> | <Bắn song song `Promise.all` hoặc sửa trạng thái rồi gửi> | Đúng 1 luồng thành công, luồng sau nhận HTTP `409 CONFLICT`, DB toàn vẹn. | `Vitest` (Concurrency) | Pass / Chưa chạy |
````
