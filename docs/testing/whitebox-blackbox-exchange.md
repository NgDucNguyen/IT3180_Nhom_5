# Kiểm thử hộp trắng và hộp đen F07 — Đề nghị trao đổi thiết bị

**Phụ trách:** TV7 · **Phạm vi:** validateCreateExchangeOffer

Đối chiếu [hàm validation](../../src/features/exchange/validation.ts), [quy tắc trạng thái tin](../../src/lib/listing-state.ts), [đặc tả F07](../../specs/007-exchange/spec.md) và [test F07](../../tests/exchange.test.ts). Hàm nhận dữ liệu đã được lớp gọi chuẩn bị. Kiểm tra phiên đăng nhập, truy vấn cơ sở dữ liệu và khóa thiết bị thuộc các luồng kiểm thử tích hợp.

## 1. Kiểm thử hộp trắng

### Hình 1 — Đồ thị dòng điều khiển của validateCreateExchangeOffer [TV7]

```mermaid
flowchart TD
    N01(["1. Nhận và tách dữ liệu đầu vào"])
    N02{"2. ID của X và Y trùng nhau?"}
    N03{"3. X thuộc người đề nghị?"}
    N04{"4. Y không thuộc người đề nghị?"}
    N05{"5. X không ở trạng thái ACTIVE?"}
    N06{"6. Y không ở trạng thái ACTIVE?"}
    N07{"7. X không bật nhận trao đổi?"}
    N08{"8. cashTopUp không phải số nguyên?"}
    N09{"9. cashTopUp nhỏ hơn 0?"}
    N10{"10. cashTopUp lớn hơn 2147483647?"}
    N11{"11. Có đề nghị PENDING cùng cặp?"}
    N12["12. Trả VALIDATION_ERROR do trùng ID"]
    N13["13. Trả FORBIDDEN do tự trao đổi"]
    N14["14. Trả FORBIDDEN do sai chủ sở hữu Y"]
    N15["15. Trả CONFLICT do trạng thái X hoặc Y"]
    N16["16. Trả CONFLICT do X không nhận trao đổi"]
    N17["17. Trả VALIDATION_ERROR do tiền bù"]
    N18["18. Trả CONFLICT do trùng đề nghị"]
    N19["19. Trả valid bằng true"]
    N20(["20. Thoát hàm"])

    N01 --> N02
    N02 -->|Đúng| N12
    N02 -->|Sai| N03
    N03 -->|Đúng| N13
    N03 -->|Sai| N04
    N04 -->|Đúng| N14
    N04 -->|Sai| N05
    N05 -->|Đúng| N15
    N05 -->|Sai| N06
    N06 -->|Đúng| N15
    N06 -->|Sai| N07
    N07 -->|Đúng| N16
    N07 -->|Sai| N08
    N08 -->|Đúng| N17
    N08 -->|Sai| N09
    N09 -->|Đúng| N17
    N09 -->|Sai| N10
    N10 -->|Đúng| N17
    N10 -->|Sai| N11
    N11 -->|Đúng| N18
    N11 -->|Sai| N19
    N12 --> N20
    N13 --> N20
    N14 --> N20
    N15 --> N20
    N16 --> N20
    N17 --> N20
    N18 --> N20
    N19 --> N20
```

X là tin mục tiêu và Y là tin đem đổi. Đồ thị tách từng toán hạng của hai biểu thức OR để thể hiện cơ chế dừng sớm. Ví dụ, khi X không ACTIVE, hàm trả lỗi ngay ở nút 15 và bỏ qua việc kiểm tra Y ở nút 6.

Đồ thị có **20 nút**, **29 cạnh** và một thành phần liên thông. Độ phức tạp cyclomatic **V(G) = E − N + 2 = 29 − 20 + 2 = 11**. Mười nút quyết định nhị phân và một đường thành công tạo thành 11 đường dẫn cơ sở.

### 1.1. Đường dẫn độc lập và test đối chiếu

Mỗi ca bắt đầu từ fixture hợp lệ trong createValidInput. Chỉ thay đổi dữ liệu ghi trong bảng. Với các lỗi dùng chung mã TC, tên ca hoặc giá trị cụ thể xác định nhánh được chạy.

| Đường | Dãy nút | Điều kiện kiểm thử | Kỳ vọng | Test hiện có |
|---|---|---|---|---|
| P01 | 1→2→3→4→5→6→7→8→9→10→11→19→20 | Giữ nguyên fixture, tiền bù 0 | valid bằng true | TC-F07-01-01-01-1, tiền bù 0 |
| P02 | 1→2→12→20 | Đặt ID của Y bằng ID của X | VALIDATION_ERROR | TC-F07-01-01-02-1, cùng một tin |
| P03 | 1→2→3→13→20 | Đặt chủ của X là người đề nghị | FORBIDDEN | TC-F07-01-01-02-2, tự trao đổi |
| P04 | 1→2→3→4→14→20 | Đặt chủ của Y là người khác | FORBIDDEN | TC-F07-01-01-02-2, thiết bị người khác |
| P05 | 1→2→3→4→5→15→20 | Đặt X thành PENDING, giữ Y ACTIVE | CONFLICT | TC-F07-01-01-02-3, trạng thái tin mục tiêu |
| P06 | 1→2→3→4→5→6→15→20 | Giữ X ACTIVE, đặt Y thành PENDING | CONFLICT | TC-F07-01-01-02-3, trạng thái tin đem đổi |
| P07 | 1→2→3→4→5→6→7→16→20 | Tắt allowExchange của X | CONFLICT | TC-F07-01-01-02-3, tin mục tiêu không nhận trao đổi |
| P08 | 1→2→3→4→5→6→7→8→17→20 | Tiền bù 0,5 | VALIDATION_ERROR | TC-F07-01-01-02-1, tiền bù không hợp lệ 0.5 |
| P09 | 1→2→3→4→5→6→7→8→9→17→20 | Tiền bù −1 | VALIDATION_ERROR | TC-F07-01-01-02-1, tiền bù không hợp lệ -1 |
| P10 | 1→2→3→4→5→6→7→8→9→10→17→20 | Tiền bù 2.147.483.648 | VALIDATION_ERROR | TC-F07-01-01-02-1, vượt Prisma Int |
| P11 | 1→2→3→4→5→6→7→8→9→10→11→18→20 | Đặt hasPendingOffer bằng true | CONFLICT | TC-F07-01-01-02-3, trùng đề nghị PENDING |

P01 phủ các cạnh tiếp tục qua điều kiện. Mỗi đường P02–P11 thêm một cạnh đúng của một điều kiện riêng, kể cả khi hai điều kiện trả về cùng nút lỗi.

## 2. Kiểm thử hộp đen

### 2.1. Phân lớp tương đương

Các trường khác giữ giá trị hợp lệ khi kiểm tra một phân lớp. Giá trị tiền bù là số VND.

| Dữ liệu | Phân lớp hợp lệ | Phân lớp không hợp lệ | Test đối chiếu |
|---|---|---|---|
| ID hai tin | X và Y khác ID | Trùng ID | P01, P02 |
| Chủ sở hữu X | X thuộc người khác | X thuộc người đề nghị | P01, P03 |
| Chủ sở hữu Y | Y thuộc người đề nghị | Y thuộc người khác | P01, P04 |
| Trạng thái X và Y | Cả hai ACTIVE | X hoặc Y có trạng thái khác ACTIVE | P01, P05, P06 và các biến thể trạng thái trong test |
| Cờ nhận trao đổi | X bật, Y có thể bật hoặc tắt | X tắt | P07 và TC-F07-01-01-01-1 với Y tắt |
| Tiền bù | Số nguyên trong khoảng 0 đến 2.147.483.647 | Số nguyên âm, vượt giới hạn, số thập phân, NaN hoặc ±Infinity | P01, P08–P10 và bảng bên dưới |
| Đề nghị PENDING cùng cặp | Không có | Đã tồn tại | P01, P11 |

### 2.2. Giá trị biên cho cashTopUp

| Giá trị | Vị trí hoặc phân lớp | Kết quả mong đợi | Đối chiếu test hiện có |
|---|---|---|---|
| −1 | Ngay dưới cận dưới | VALIDATION_ERROR | Có |
| 0 | Cận dưới, đổi ngang | Hợp lệ | Có |
| 1 | Ngay trên cận dưới | Hợp lệ | Ca biên đề xuất |
| 500.000 | Đại diện miền hợp lệ | Hợp lệ | Có |
| 2.147.483.646 | Ngay dưới cận trên | Hợp lệ | Ca biên đề xuất |
| 2.147.483.647 | Cận trên của Prisma Int | Hợp lệ | Có |
| 2.147.483.648 | Ngay trên cận trên | VALIDATION_ERROR | Có |
| 0,5 | Số hữu hạn có phần lẻ | VALIDATION_ERROR | Có |
| NaN, +Infinity, −Infinity | Giá trị number không hữu hạn tại tầng hàm | VALIDATION_ERROR | Có |

Giá trị 1 và 2.147.483.646 là hai ca đề xuất bổ sung nếu cần chạy đủ ba điểm quanh mỗi cận. Test hiện tại đã có giá trị đại diện miền hợp lệ và đủ ca để đối chiếu 11 đường dẫn cơ sở. NaN và ±Infinity được truyền trực tiếp vào hàm trong unit test.
