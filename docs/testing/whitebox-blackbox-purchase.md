# Phân tích kiểm thử hộp trắng và hộp đen — F05

## 1. Đối tượng phân tích

| Nội dung          | Giá trị                             |
| ----------------- | ----------------------------------- |
| Phân hệ           | F05 — Yêu cầu mua phía người mua    |
| Hàm phân tích     | validateCreatePurchaseRequestInput  |
| Mã nguồn          | src/features/purchase/validation.ts |
| Bộ test đối chiếu | tests/purchase.test.ts              |
| Người phụ trách   | TV5                                 |

Hàm nhận body có kiểu unknown, kiểm tra cấu trúc dữ liệu, mã tin,
giá đề xuất và lời nhắn. Khi hợp lệ, hàm trả về listingId đã trim,
offeredPrice và message đã chuẩn hóa. Khi đầu vào sai, hàm ném
PurchaseError có mã VALIDATION_ERROR và HTTP 400.

Kiểm tra tin tồn tại, trạng thái ACTIVE, quyền sở hữu và yêu cầu trùng
được thực hiện tiếp trong createPurchaseRequest tại service.ts.

## 2. Kiểm thử hộp trắng

### 2.1. Hình 1 — CFG rút gọn của hàm kiểm tra đầu vào

```mermaid
flowchart TD
    N1["1. Bắt đầu"]
    N2{"2. Body sai cấu trúc?"}
    N3["3. Ném lỗi dữ liệu không hợp lệ"]
    N4["4. Lấy listingId dạng chuỗi và trim"]
    N5{"5. listingId rỗng?"}
    N6["6. Ném lỗi thiếu mã sản phẩm"]
    N7{"7. offeredPrice sai kiểu, không nguyên hoặc ngoài khoảng?"}
    N8["8. Ném lỗi giá đề xuất"]
    N9["9. Khởi tạo message bằng null"]
    N10{"10. message khác undefined và null?"}
    N11{"11. message sai kiểu hoặc dài hơn 500?"}
    N12["12. Ném lỗi lời nhắn"]
    N13["13. Trim message, chuỗi rỗng thành null"]
    N14["14. Trả dữ liệu đã kiểm tra"]
    N15["15. Kết thúc"]

    N1 --> N2
    N2 -- "[Có]" --> N3
    N2 -- "[Không]" --> N4
    N3 --> N15
    N4 --> N5
    N5 -- "[Có]" --> N6
    N5 -- "[Không]" --> N7
    N6 --> N15
    N7 -- "[Có]" --> N8
    N7 -- "[Không]" --> N9
    N8 --> N15
    N9 --> N10
    N10 -- "[Có]" --> N11
    N10 -- "[Không]" --> N14
    N11 -- "[Có]" --> N12
    N11 -- "[Không]" --> N13
    N12 --> N15
    N13 --> N14
    N14 --> N15
```

CFG này mô hình hóa mỗi điều kiện if thành một nút quyết định.
Các biểu thức điều kiện ghép, toán tử ba ngôi và phép chuẩn hóa
chuỗi được gộp trong nút tương ứng.

### 2.2. Độ phức tạp của CFG rút gọn

| Đại lượng                  | Giá trị         |
| -------------------------- | --------------- |
| Số nút N                   | 15              |
| Số cạnh E                  | 19              |
| Số thành phần liên thông P | 1               |
| V(G) = E − N + 2P          | 19 − 15 + 2 = 6 |

Có 5 nút quyết định trong sơ đồ nên cũng tính được V(G) = 5 + 1 = 6.

Giá trị 6 áp dụng cho CFG rút gọn trên. Nếu tách riêng từng điều kiện
short-circuit trong các biểu thức && và ||, CFG sẽ có thêm nhánh.
Số liệu này chưa phải báo cáo độ phủ do công cụ đo trên mã nguồn.

### 2.3. Các đường đi cơ sở

| Đường | Dãy nút                    | Dữ liệu đại diện                                      | Kết quả                               |
| ----- | -------------------------- | ----------------------------------------------------- | ------------------------------------- |
| P1    | 1–2–3–15                   | body là null                                          | Lỗi dữ liệu                           |
| P2    | 1–2–4–5–6–15               | listingId chỉ có khoảng trắng                         | Lỗi thiếu mã tin                      |
| P3    | 1–2–4–5–7–8–15             | listingId hợp lệ, offeredPrice = -1                   | Lỗi giá                               |
| P4    | 1–2–4–5–7–9–10–14–15       | listingId hợp lệ, offeredPrice = 0, bỏ message        | Trả dữ liệu hợp lệ với message = null |
| P5    | 1–2–4–5–7–9–10–11–12–15    | Giá hợp lệ, message là số 123                         | Lỗi lời nhắn                          |
| P6    | 1–2–4–5–7–9–10–11–13–14–15 | Giá hợp lệ, message là chuỗi có khoảng trắng đầu/cuối | Trả dữ liệu với message đã trim       |

Các đường này được đối chiếu với hai test case
TC-F05-01-01-01-1 và TC-F05-01-01-03-2.
Một test case Vitest có thể thực thi nhiều bộ dữ liệu qua vòng lặp.

## 3. Kiểm thử hộp đen

### 3.1. Phân lớp tương đương của offeredPrice

Khi kiểm tra giá, giữ body và listingId hợp lệ để đầu vào đi đến
nhánh kiểm tra offeredPrice.

| Lớp                             | Dữ liệu đại diện   | Kết quả mong đợi                                               | Test hiện có      |
| ------------------------------- | ------------------ | -------------------------------------------------------------- | ----------------- |
| Hợp lệ, đồng ý giá niêm yết     | 0                  | Validation chấp nhận, service lấy giá niêm yết khi tạo yêu cầu | TC-F05-01-01-01-1 |
| Hợp lệ, giá thương lượng        | 7000000            | Lưu giá đề xuất nếu điều kiện nghiệp vụ khác hợp lệ            | TC-F05-01-01-01-1 |
| Hợp lệ, cận trên                | 2147483647         | Chấp nhận                                                      | TC-F05-01-01-01-1 |
| Không hợp lệ, giá âm            | -1                 | HTTP 400 VALIDATION_ERROR                                      | TC-F05-01-01-03-2 |
| Không hợp lệ, số thập phân      | 1.5                | HTTP 400 VALIDATION_ERROR                                      | TC-F05-01-01-03-2 |
| Không hợp lệ, vượt cận trên     | 2147483648         | HTTP 400 VALIDATION_ERROR                                      | TC-F05-01-01-03-2 |
| Không hợp lệ, chuỗi số          | "100"              | HTTP 400 VALIDATION_ERROR                                      | TC-F05-01-01-03-2 |
| Không hợp lệ, kiểu dữ liệu khác | true, null, [], {} | HTTP 400 VALIDATION_ERROR                                      | TC-F05-01-01-03-2 |

Chuỗi số không được tự ép thành number. Giá 0 là quy ước đồng ý
giá niêm yết. Giá trị lưu trong PurchaseRequest được service xác định
từ giá của tin tại thời điểm gửi.

### 3.2. Giá trị biên

| Trường       | Giá trị    | Kết quả mong đợi | Mức kiểm chứng trong bộ test hiện có |
| ------------ | ---------- | ---------------- | ------------------------------------ |
| offeredPrice | -1         | Từ chối          | Đã có trong TC-F05-01-01-03-2        |
| offeredPrice | 0          | Chấp nhận        | Đã có trong TC-F05-01-01-01-1        |
| offeredPrice | 1          | Chấp nhận        | Chưa có dữ liệu 1 riêng trong test   |
| offeredPrice | 2147483646 | Chấp nhận        | Chưa có dữ liệu này riêng trong test |
| offeredPrice | 2147483647 | Chấp nhận        | Đã có trong TC-F05-01-01-01-1        |
| offeredPrice | 2147483648 | Từ chối          | Đã có trong TC-F05-01-01-03-2        |
| message      | 500 ký tự  | Chấp nhận        | Đã có trong TC-F05-01-01-03-2        |
| message      | 501 ký tự  | Từ chối          | Đã có trong TC-F05-01-01-03-2        |

Các giá trị chưa có dữ liệu riêng là đề xuất bổ sung để tăng độ phủ biên.
Kết quả mong đợi được suy ra từ điều kiện trong validation.ts.

## 4. Đối chiếu với 9 test case F05

Các mã trong bảng dùng tiền tố TC-F05-.

| Mã TC      | Nội dung kiểm tra                                                  | Phần liên quan                      |
| ---------- | ------------------------------------------------------------------ | ----------------------------------- |
| 01-01-01-1 | Giá niêm yết, giá thương lượng, cận trên, đúng buyer theo phiên    | Validation và createPurchaseRequest |
| 01-01-02-1 | Gửi lại sau CANCELLED hoặc REJECTED                                | createPurchaseRequest               |
| 01-01-02-2 | Chặn trùng PENDING và tin không ACTIVE                             | createPurchaseRequest               |
| 01-01-03-1 | Chặn tự mua, khách chưa đăng nhập, tài khoản khóa và sai nguồn     | Route, auth và service              |
| 01-01-03-2 | Giá, JSON, listingId, message sai và tin không tồn tại             | Parser, validation và service       |
| 02-01-01-1 | Danh sách đúng người mua, lọc, phân trang và chọn dữ liệu an toàn  | getBuyerPurchaseRequests            |
| 02-01-02-1 | Chặn phiên không hợp lệ, tài khoản khóa và status lọc sai          | Route, auth và parser bộ lọc        |
| 03-01-01-1 | Chủ yêu cầu hủy PENDING, giữ trạng thái tin                        | cancelPurchaseRequest               |
| 03-01-02-1 | Chặn hủy khi sai chủ, sai trạng thái, thiếu bản ghi hoặc sai nguồn | Route và cancelPurchaseRequest      |

CFG ở mục 2 tập trung vào hàm kiểm tra đầu vào.
Bảng này thể hiện phạm vi rộng hơn của cả bộ test F05, gồm API,
quyền truy cập, truy vấn và cập nhật dữ liệu.

## 5. Cách kiểm chứng

Chạy tại thư mục gốc dự án với database kiểm thử đã chuẩn bị:

```powershell
npx.cmd --no-install vitest run tests/purchase.test.ts
npm.cmd run check
```

Ghi kết quả chạy thực tế trước khi commit tài liệu.
Chỉ công bố tỷ lệ bao phủ nhánh hoặc điều kiện khi đã có phép đo phù hợp.

## 6. Tham chiếu

- [Hàm validation](../../src/features/purchase/validation.ts).
- [Tầng nghiệp vụ](../../src/features/purchase/service.ts).
- [Bộ test F05](../../tests/purchase.test.ts).
- [SRS TV5](../srs/module-tv5-purchase.md).
