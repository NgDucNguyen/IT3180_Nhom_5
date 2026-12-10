# Activity Diagram — Luồng chính của hệ thống

> **Tổng hợp:** TV6 · **Nhóm 5 — IT3180**
> **Quy ước:** Mỗi sơ đồ có swimlane Tác nhân và Hệ thống; các quyết định mô tả
> luồng nghiệp vụ chính và nhánh lỗi cần thiết.

## Danh sách sơ đồ

| Mã | Luồng | Phân hệ chính |
|---|---|---|
| AD-01 | Đăng ký và đăng nhập | TV1 — Auth |
| AD-02 | Tạo tin và kiểm duyệt | TV3, TV8 — Listing, Admin |
| AD-03 | Chỉnh sửa, ẩn và bỏ ẩn tin | TV3 — Listing |
| AD-04 | Gửi và hủy yêu cầu mua | TV5 — Purchase |
| AD-05 | Chấp nhận hoặc từ chối yêu cầu mua | TV6 — Transaction |
| AD-06 | Xác nhận hoặc hủy giao dịch mua | TV6 — Transaction |
| AD-07 | Đề nghị và xử lý giao dịch trao đổi | TV7, TV6 — Exchange, Transaction |
| AD-08 | Báo cáo vi phạm và xử lý báo cáo | TV8 — Report, Admin |

## AD-01 — Đăng ký và đăng nhập

```mermaid
flowchart LR
    subgraph Actor["Tác nhân"]
        direction TB
        A([Bắt đầu]) --> B{Chọn đăng ký hay đăng nhập?}
        B -->|Đăng ký| C[Nhập email, mật khẩu, họ tên]
        B -->|Đăng nhập| D[Nhập email và mật khẩu]
        S[Nhận thông báo lỗi hoặc thành công] --> E([Kết thúc])
    end
    subgraph System["Hệ thống"]
        direction TB
        V1{Dữ liệu đăng ký hợp lệ?}
        V2{Email đã tồn tại?}
        R[Tạo tài khoản USER ACTIVE và hash mật khẩu]
        V3{Thông tin đăng nhập đúng?}
        V4{Tài khoản ACTIVE?}
        K[Phát hành cookie phiên httpOnly]
        X1[Trả lỗi 400 VALIDATION_ERROR]
        X2[Trả lỗi 409 CONFLICT]
        X3[Trả lỗi 401 UNAUTHENTICATED]
        X4[Trả lỗi 403 FORBIDDEN]
    end
    C --> V1
    V1 -->|Không| X1 --> S
    V1 -->|Có| V2
    V2 -->|Có| X2 --> S
    V2 -->|Không| R --> K --> S
    D --> V3
    V3 -->|Không| X3 --> S
    V3 -->|Có| V4
    V4 -->|Không| X4 --> S
    V4 -->|Có| K
```

## AD-02 — Tạo tin và kiểm duyệt

```mermaid
flowchart LR
    subgraph Actor["Tác nhân"]
        direction TB
        A([Bắt đầu]) --> B[Người bán nhập thông tin tin đăng]
        C[Admin xem tin PENDING]
        D{Duyệt tin?}
        E[Người bán xem kết quả]
        F([Kết thúc])
    end
    subgraph System["Hệ thống"]
        direction TB
        G{Phiên hợp lệ?}
        H{Dữ liệu và danh mục hợp lệ?}
        I[Tạo tin trạng thái PENDING]
        J[Đưa tin vào danh sách chờ duyệt]
        K[Chuyển tin sang ACTIVE]
        L[Chuyển tin sang REJECTED]
        X1[Trả lỗi xác thực hoặc quyền]
        X2[Trả lỗi 400 VALIDATION_ERROR]
    end
    B --> G
    G -->|Không| X1 --> E
    G -->|Có| H
    H -->|Không| X2 --> E
    H -->|Có| I --> J --> C
    C --> D
    D -->|Duyệt| K --> E
    D -->|Từ chối| L --> E
    E --> F
```

## AD-03 — Chỉnh sửa, ẩn và bỏ ẩn tin

```mermaid
flowchart LR
    subgraph Actor["Tác nhân"]
        direction TB
        A([Bắt đầu]) --> B{Chọn thao tác}
        B -->|Chỉnh sửa| C[Nhập nội dung cập nhật]
        B -->|Ẩn hoặc bỏ ẩn| D[Yêu cầu đổi trạng thái hiển thị]
        E[Nhận kết quả] --> F([Kết thúc])
    end
    subgraph System["Hệ thống"]
        direction TB
        G{Đúng chủ tin?}
        H{Tin đang ở trạng thái cho phép sửa?}
        I{Nội dung hợp lệ?}
        J{ACTIVE có thay đổi hoặc REJECTED?}
        K[Lưu nội dung và chuyển sang PENDING]
        L[Lưu nội dung, giữ trạng thái hiện tại]
        M{Trạng thái hiện tại?}
        N[Chuyển ACTIVE sang HIDDEN]
        O[Chuyển HIDDEN sang ACTIVE]
        X1[Trả lỗi 403 FORBIDDEN hoặc 404 NOT_FOUND]
        X2[Trả lỗi 400 VALIDATION_ERROR]
        X3[Trả lỗi 409 CONFLICT]
    end
    C --> G
    D --> G
    G -->|Không| X1 --> E
    G -->|Có, chỉnh sửa| H
    H -->|Không| X3 --> E
    H -->|Có| I
    I -->|Không| X2 --> E
    I -->|Có| J
    J -->|Có| K --> E
    J -->|Không| L --> E
    G -->|Có, ẩn/bỏ ẩn| M
    M -->|ACTIVE| N --> E
    M -->|HIDDEN| O --> E
    M -->|Trạng thái khác| X3 --> E
```

## AD-04 — Gửi và hủy yêu cầu mua

```mermaid
flowchart LR
    subgraph Actor["Tác nhân"]
        direction TB
        A([Bắt đầu]) --> B{Gửi mới hay hủy yêu cầu?}
        B -->|Gửi mới| C[Chọn tin và nhập giá đề xuất]
        B -->|Hủy| D[Chọn yêu cầu đã gửi]
        E[Nhận kết quả] --> F([Kết thúc])
    end
    subgraph System["Hệ thống"]
        direction TB
        G{Phiên người mua hợp lệ?}
        Q{Thao tác?}
        H{Tin ACTIVE, không phải tin của mình?}
        I{Yêu cầu gửi có hợp lệ?}
        J[Tạo PurchaseRequest PENDING]
        K{Đúng chủ yêu cầu và đang PENDING?}
        L[Chuyển yêu cầu sang CANCELLED]
        X1[Trả lỗi 401 hoặc 403]
        X2[Trả lỗi 404 hoặc 409]
        X3[Trả lỗi 400 VALIDATION_ERROR]
    end
    C --> G
    D --> G
    G -->|Không| X1 --> E
    G -->|Có| Q
    Q -->|Gửi mới| H
    H -->|Không| X2 --> E
    H -->|Có| I
    I -->|Giá không hợp lệ| X3 --> E
    I -->|Trùng PENDING| X2
    I -->|Hợp lệ| J --> E
    Q -->|Hủy| K
    K -->|Không| X2
    K -->|Có| L --> E
```

## AD-05 — Chấp nhận hoặc từ chối yêu cầu mua

```mermaid
flowchart LR
    subgraph Actor["Tác nhân"]
        direction TB
        A([Bắt đầu]) --> B[Người bán mở yêu cầu nhận được]
        C{Chấp nhận hay từ chối?}
        D[Nhận kết quả]
        E([Kết thúc])
    end
    subgraph System["Hệ thống"]
        direction TB
        F{Đúng chủ tin và yêu cầu PENDING?}
        G{Yêu cầu chấp nhận?}
        H[Chuyển yêu cầu sang REJECTED]
        I[Bắt đầu transaction dữ liệu]
        J{Khóa listing ACTIVE thành công?}
        K[Chuyển yêu cầu sang ACCEPTED]
        L[Từ chối các yêu cầu PENDING khác trên tin]
        M[Tạo Transaction PURCHASE IN_PROGRESS]
        N[Commit thay đổi]
        X1[Trả lỗi 401, 403, 404 hoặc 409]
        X2[Rollback và trả lỗi 409 CONFLICT]
    end
    B --> C --> F
    F -->|Không| X1 --> D
    F -->|Có| G
    G -->|Từ chối| H --> D
    G -->|Chấp nhận| I --> J
    J -->|Không| X2 --> D
    J -->|Có| K --> L --> M --> N --> D
    D --> E
```

## AD-06 — Xác nhận hoặc hủy giao dịch mua

```mermaid
flowchart LR
    subgraph Actor["Tác nhân"]
        direction TB
        A([Bắt đầu]) --> B[Buyer hoặc seller mở giao dịch]
        C[Chọn xác nhận]
        D[Chọn hủy]
        E[Nhận trạng thái giao dịch]
        Z([Kết thúc])
    end
    subgraph System["Hệ thống"]
        direction TB
        F{Là người tham gia và giao dịch IN_PROGRESS?}
        G{Người gọi đã xác nhận trước đó?}
        H[Bật cờ xác nhận của người gọi]
        I{Cả buyer và seller đã xác nhận?}
        J[Giữ IN_PROGRESS]
        K[Chuyển giao dịch COMPLETED và set completedAt]
        L[Chuyển listing sang SOLD]
        M[Chuyển giao dịch CANCELLED]
        N[Chuyển listing về ACTIVE]
        O{Là người tham gia và giao dịch IN_PROGRESS?}
        X[Trả lỗi 401, 403, 404 hoặc 409]
    end
    B --> C
    B --> D
    C --> F
    F -->|Không| X --> E
    F -->|Có| G
    G -->|Có| E
    G -->|Không| H --> I
    I -->|Chưa đủ| J --> E
    I -->|Đủ hai bên| K --> L --> E
    D --> O
    O -->|Không| X
    O -->|Có| M --> N --> E
    E --> Z
```

## AD-07 — Đề nghị và xử lý giao dịch trao đổi

```mermaid
flowchart LR
    subgraph Actor["Tác nhân"]
        direction TB
        A([Bắt đầu]) --> B[Proposer chọn listing Y của mình và listing X]
        C{Receiver chấp nhận, từ chối hay proposer hủy?}
        D[Buyer hoặc seller xác nhận hay hủy giao dịch]
        E[Nhận kết quả]
        F([Kết thúc])
    end
    subgraph System["Hệ thống"]
        direction TB
        G{Hai listing hợp lệ, ACTIVE và X cho phép trao đổi?}
        H{Không có đề nghị PENDING trùng?}
        I[Tạo ExchangeOffer PENDING]
        J{Đề nghị còn PENDING và người gọi có quyền từ chối/hủy?}
        J2{Đề nghị còn PENDING và người gọi là receiver?}
        K[Chuyển đề nghị sang REJECTED hoặc CANCELLED]
        L[Bắt đầu transaction dữ liệu]
        M{Khóa đồng thời X và Y thành công?}
        N[Chuyển đề nghị sang ACCEPTED]
        O[Tạo Transaction EXCHANGE IN_PROGRESS]
        P[Commit thay đổi]
        Q{Người gọi thuộc giao dịch và còn IN_PROGRESS?}
        R[Đặt cờ xác nhận của người gọi]
        S{Cả hai bên đã xác nhận?}
        T[COMPLETED; cả hai listing thành EXCHANGED]
        U[CANCELLED; cả hai listing trở lại ACTIVE]
        X1[Trả lỗi 400, 401, 403, 404 hoặc 409]
        X2[Rollback và trả lỗi 409 CONFLICT]
    end
    B --> G
    G -->|Không| X1 --> E
    G -->|Có| H
    H -->|Có| X1
    H -->|Không| I --> C
    C -->|Từ chối hoặc hủy| J
    J -->|Không| X1 --> E
    J -->|Có| K --> E
    C -->|Chấp nhận| J2
    J2 -->|Không| X1
    J2 -->|Có| L --> M
    M -->|Không| X2 --> E
    M -->|Có| N --> O --> P --> D
    D --> Q
    Q -->|Không| X1 --> E
    Q -->|Có, xác nhận| R --> S
    S -->|Chưa đủ| E
    S -->|Đủ hai bên| T --> E
    Q -->|Có, hủy| U --> E
    E --> F
```

## AD-08 — Báo cáo vi phạm và xử lý báo cáo

```mermaid
flowchart LR
    subgraph Actor["Tác nhân"]
        direction TB
        A([Bắt đầu]) --> B[Người dùng chọn tin, lý do và mô tả]
        C[Admin xem báo cáo PENDING]
        D{Giải quyết hay bác bỏ?}
        E[Người dùng hoặc admin nhận kết quả]
        F([Kết thúc])
    end
    subgraph System["Hệ thống"]
        direction TB
        G{Phiên hợp lệ, tin tồn tại và không phải tin của mình?}
        H{Đã có báo cáo PENDING trùng?}
        V{Dữ liệu báo cáo hợp lệ?}
        I[Tạo Report PENDING]
        J{Người gọi có quyền ADMIN?}
        K[Chuyển report sang RESOLVED]
        L{Admin yêu cầu ẩn tin vi phạm?}
        M[Chuyển listing sang HIDDEN]
        N[Chuyển report sang DISMISSED]
        X1[Trả lỗi 401, 403 hoặc 404]
        X2[Trả lỗi 409 CONFLICT]
        X3[Trả lỗi 400 VALIDATION_ERROR]
    end
    B --> V
    V -->|Không| X3 --> E
    V -->|Có| G
    G -->|Không| X1 --> E
    G -->|Có| H
    H -->|Có| X2 --> E
    H -->|Không| I --> E
    C --> J
    J -->|Không| X1
    J -->|Có| D
    D -->|Giải quyết| K --> L
    L -->|Có| M --> E
    L -->|Không| E
    D -->|Bác bỏ| N --> E
    E --> F
```

## Tài liệu tham chiếu

- [SRS Auth — TV1](../srs/module-tv1-auth.md)
- [SRS Listing — TV3](../srs/module-tv3-listing.md)
- [SRS Purchase — TV5](../srs/module-tv5-purchase.md)
- [SRS Transaction — TV6](../srs/module-tv6-transaction.md)
- [SRS Exchange — TV7](../srs/module-tv7-exchange.md)
- [SRS Admin & Report — TV8](../srs/module-tv8-admin-report.md)
