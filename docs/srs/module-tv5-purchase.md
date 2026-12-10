# SRS — Module Yêu cầu mua phía người mua (TV5)

**Dự án:** Electronics Trading & Exchange Marketplace — Nhóm 5, IT3180
**Người phụ trách:** TV5 — Workflow Analyst luồng Mua & Buyer Request
**Phiên bản:** 2.0 — Cập nhật theo Sprint 2

## 1. Mục tiêu và phạm vi

### 1.1. Mục tiêu

Đặc tả chức năng yêu cầu mua thiết bị điện tử phía người mua,
giúp người dùng gửi yêu cầu mua, theo dõi các yêu cầu đã gửi
và hủy yêu cầu khi chưa được người bán xử lý.

### 1.2. Phạm vi

Phân hệ bao gồm:

- Gửi yêu cầu mua trên một tin đăng.
- Xem danh sách yêu cầu mua đã gửi.
- Hủy yêu cầu mua đang chờ phản hồi.

Chức năng người bán chấp nhận hoặc từ chối yêu cầu, tạo giao dịch
và xác nhận hoàn tất thuộc phân hệ giao dịch của TV6.

Trong Sprint 1, TV5 bàn giao tài liệu đặc tả thuộc task 1.10, gồm State Machine
Diagram, Sequence Diagram và năm quy tắc bất biến và khung kiểm tra nghiệp vụ gửi/hủy yêu cầu mua cùng unit test.

Trong Sprint 2, TV5 hoàn thiện tầng nghiệp vụ sử dụng Prisma để truy vấn và ghi dữ liệu trong SQLite, các API tạo/xem/hủy yêu cầu mua và giao diện quản lý yêu cầu đã gửi. Danh sách hỗ trợ lọc trạng thái và phân trang. Người mua có thể gửi lại yêu cầu khi yêu cầu cũ đã CANCELLED hoặc REJECTED nếu tin vẫn ACTIVE.

Danh tính người thao tác được lấy từ phiên đăng nhập. Các thao tác tạo và hủy yêu cầu mua được kiểm tra ở server và thực hiện trong giao dịch cơ sở dữ liệu.

Phần người bán chấp nhận hoặc từ chối yêu cầu trong sơ đồ thể hiện điểm phối hợp với TV6.

## 2. Actor liên quan

| Actor                  | Vai trò                                            |
| ---------------------- | -------------------------------------------------- |
| Người mua đã đăng nhập | Gửi, xem và hủy yêu cầu mua của mình               |
| Người bán              | Nhận và phản hồi yêu cầu mua thông qua phân hệ TV6 |

### 2.1. UC-F05-01 — Gửi yêu cầu mua thiết bị

| Mục                      | Nội dung                                                                                                                                                                                       |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã UC                    | UC-F05-01                                                                                                                                                                                      |
| Tên UC                   | Gửi yêu cầu mua thiết bị                                                                                                                                                                       |
| Tác nhân chính           | Người mua                                                                                                                                                                                      |
| Tác nhân phụ             | Không có                                                                                                                                                                                       |
| Mô tả ngắn               | Người mua gửi yêu cầu mua theo giá niêm yết hoặc đề xuất giá thương lượng cho một tin đăng.                                                                                                    |
| Tiền điều kiện           | Người mua có phiên đăng nhập hợp lệ và đã chọn một tin đăng.                                                                                                                                   |
| Hậu điều kiện thành công | Tạo PurchaseRequest mới có trạng thái PENDING, gắn với người mua của phiên và tin đã chọn. Giá đề xuất được lưu theo quy tắc INV-PUR-04. Tin đăng giữ nguyên trạng thái, chưa tạo Transaction. |
| Hậu điều kiện thất bại   | Không tạo yêu cầu mua, hệ thống thông báo nguyên nhân.                                                                                                                                         |

**Luồng sự kiện chính**

| STT | Thực hiện bởi | Hành động                                                                                                                                                            |
| --- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Người mua     | Chọn chức năng gửi yêu cầu mua trên tin đăng.                                                                                                                        |
| 2   | Hệ thống      | Hiển thị form với thông tin tin đăng và lựa chọn giá mua.                                                                                                            |
| 3   | Người mua     | Chọn đồng ý giá niêm yết hoặc nhập giá thương lượng, nhập lời nhắn nếu cần và xác nhận gửi.                                                                          |
| 4   | Hệ thống      | Kiểm tra nguồn yêu cầu, xác thực phiên và kiểm tra dữ liệu đầu vào.                                                                                                  |
| 5   | Hệ thống      | Trong giao dịch cơ sở dữ liệu, tìm tin và kiểm tra tin tồn tại, người mua khác chủ tin, tin đang ACTIVE và chưa có yêu cầu PENDING của cùng người mua trên cùng tin. |
| 6   | Hệ thống      | Nếu offeredPrice bằng 0, lấy giá niêm yết hiện tại của tin. Nếu offeredPrice lớn hơn 0, lấy giá người mua đề xuất. Tạo yêu cầu PENDING.                              |
| 7   | Hệ thống      | Trả HTTP 201 cùng dữ liệu yêu cầu vừa tạo và hiển thị thông báo thành công.                                                                                          |

**Luồng thay thế và ngoại lệ**

| STT | Thực hiện bởi | Hành động                                                                                                                       |
| --- | ------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 3a  | Người mua     | Gửi lại sau khi yêu cầu cũ đã CANCELLED hoặc REJECTED. Hệ thống tiếp tục kiểm tra ở bước 4 và tạo bản ghi mới nếu đủ điều kiện. |
| 4a  | Hệ thống      | Phiên đăng nhập thiếu hoặc không hợp lệ, trả HTTP 401 UNAUTHENTICATED và kết thúc.                                              |
| 4b  | Hệ thống      | JSON, listingId, offeredPrice hoặc message không hợp lệ, trả HTTP 400 VALIDATION_ERROR và cho phép người mua sửa dữ liệu.       |
| 4c  | Hệ thống      | Nguồn yêu cầu không được phép hoặc tài khoản bị khóa, trả HTTP 403 FORBIDDEN và kết thúc.                                       |
| 5a  | Hệ thống      | Tin không tồn tại, trả HTTP 404 NOT_FOUND và kết thúc.                                                                          |
| 5b  | Hệ thống      | Người mua đồng thời là chủ tin, trả HTTP 403 FORBIDDEN và kết thúc.                                                             |
| 5c  | Hệ thống      | Tin không ACTIVE hoặc trạng thái tin không hợp lệ, trả HTTP 409 CONFLICT và kết thúc.                                           |
| 5d  | Hệ thống      | Đã có yêu cầu PENDING của cùng người mua trên cùng tin, trả HTTP 409 CONFLICT và kết thúc.                                      |
| 6a  | Hệ thống      | Ghi dữ liệu thất bại, hoàn tác giao dịch cơ sở dữ liệu và trả lỗi theo cơ chế xử lý lỗi API.                                    |

### 2.2. UC-F05-02 — Xem và lọc yêu cầu mua đã gửi

| Mục                      | Nội dung                                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Mã UC                    | UC-F05-02                                                                                                           |
| Tên UC                   | Xem và lọc yêu cầu mua đã gửi                                                                                       |
| Tác nhân chính           | Người mua                                                                                                           |
| Tác nhân phụ             | Không có                                                                                                            |
| Mô tả ngắn               | Người mua theo dõi các yêu cầu đã gửi, lọc theo trạng thái và chuyển trang.                                         |
| Tiền điều kiện           | Người mua có phiên đăng nhập hợp lệ.                                                                                |
| Hậu điều kiện thành công | Hiển thị đúng các yêu cầu của người mua hiện tại theo bộ lọc và trang đã chọn, kèm thông tin tin đăng và người bán. |
| Hậu điều kiện thất bại   | Hiển thị thông báo hoặc chuyển đến trang đăng nhập tùy nguyên nhân. Dữ liệu nghiệp vụ giữ nguyên.                   |

**Luồng sự kiện chính**

| STT | Thực hiện bởi | Hành động                                                                                                                 |
| --- | ------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 1   | Người mua     | Truy cập /buyer/requests hoặc đường dẫn thay thế /my-requests.                                                            |
| 2   | Hệ thống      | Đọc phiên đăng nhập và lấy user.id của người mua hiện tại.                                                                |
| 3   | Hệ thống      | Đọc và kiểm tra các tham số status, page và limit trên URL.                                                               |
| 4   | Hệ thống      | Gọi getBuyerPurchaseRequests với user.id và bộ lọc. Đếm tổng số yêu cầu khớp điều kiện và lấy dữ liệu của trang hiện tại. |
| 5   | Hệ thống      | Hiển thị danh sách theo createdAt giảm dần, sau đó id giảm dần, cùng tổng số kết quả, bộ lọc và phân trang.               |
| 6   | Người mua     | Chọn trạng thái, số yêu cầu mỗi trang rồi áp dụng bộ lọc, hoặc chọn trang khác.                                           |
| 7   | Hệ thống      | Cập nhật URL và thực hiện lại từ bước 2 để hiển thị kết quả tương ứng.                                                    |

**Luồng thay thế và ngoại lệ**

| STT | Thực hiện bởi | Hành động                                                                                  |
| --- | ------------- | ------------------------------------------------------------------------------------------ |
| 2a  | Hệ thống      | Người dùng chưa đăng nhập hoặc có lỗi xác thực, chuyển đến /login.                         |
| 2b  | Hệ thống      | Người dùng là ADMIN, hiển thị thông báo dành cho tài khoản quản trị và liên kết về /admin. |
| 3a  | Hệ thống      | Bộ lọc không hợp lệ, hiển thị trạng thái lỗi và liên kết xóa bộ lọc.                       |
| 4a  | Hệ thống      | Không có yêu cầu phù hợp, hiển thị trạng thái danh sách rỗng.                              |
| 4b  | Hệ thống      | Trang được yêu cầu vượt quá trang cuối, chuyển đến trang cuối còn hợp lệ và giữ bộ lọc.    |

Trang /buyer/requests là Server Component, gọi trực tiếp
getBuyerPurchaseRequests sau khi đọc phiên và tham số URL.

API GET /api/purchase-requests cung cấp khả năng truy vấn danh sách cho
client gọi API. Nhánh mặc định và box=sent trả dữ liệu phân trang.
Nhánh box=received phục vụ hộp yêu cầu phía người bán và được mô tả
trong phạm vi phối hợp với TV6.

### 2.3. UC-F05-03 — Hủy yêu cầu mua đang chờ

| Mục                      | Nội dung                                                                                                  |
| ------------------------ | --------------------------------------------------------------------------------------------------------- |
| Mã UC                    | UC-F05-03                                                                                                 |
| Tên UC                   | Hủy yêu cầu mua đang chờ                                                                                  |
| Tác nhân chính           | Người mua                                                                                                 |
| Tác nhân phụ             | Không có                                                                                                  |
| Mô tả ngắn               | Người mua hủy yêu cầu của mình khi yêu cầu vẫn ở trạng thái PENDING.                                      |
| Tiền điều kiện           | Người mua có phiên đăng nhập hợp lệ và đang xem danh sách yêu cầu đã gửi.                                 |
| Hậu điều kiện thành công | Yêu cầu chuyển từ PENDING sang CANCELLED, bản ghi được giữ trong lịch sử, trạng thái tin đăng giữ nguyên. |
| Hậu điều kiện thất bại   | Thao tác hủy không cập nhật yêu cầu, hệ thống thông báo nguyên nhân và làm mới dữ liệu khi cần.           |

**Luồng sự kiện chính**

| STT | Thực hiện bởi | Hành động                                                                                                                             |
| --- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Người mua     | Chọn Hủy yêu cầu trên một yêu cầu đang PENDING.                                                                                       |
| 2   | Hệ thống      | Hiển thị hộp thoại xác nhận hủy.                                                                                                      |
| 3   | Người mua     | Xác nhận hủy yêu cầu.                                                                                                                 |
| 4   | Hệ thống      | Gửi PATCH /api/purchase-requests/[id]/cancel, kiểm tra nguồn yêu cầu và xác thực phiên.                                               |
| 5   | Hệ thống      | Trong giao dịch cơ sở dữ liệu, tìm yêu cầu, kiểm tra người thao tác là chủ yêu cầu và kiểm tra phép chuyển trạng thái sang CANCELLED. |
| 6   | Hệ thống      | Cập nhật có điều kiện theo id, buyerId và trạng thái PENDING để chuyển yêu cầu sang CANCELLED.                                        |
| 7   | Hệ thống      | Trả HTTP 200 cùng dữ liệu đã cập nhật, hiển thị thông báo và làm mới danh sách cùng số đếm.                                           |

**Luồng thay thế và ngoại lệ**

| STT | Thực hiện bởi | Hành động                                                                                                               |
| --- | ------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 3a  | Người mua     | Đóng hộp thoại xác nhận, kết thúc thao tác hủy.                                                                         |
| 4a  | Hệ thống      | Phiên đăng nhập thiếu hoặc không hợp lệ, API trả HTTP 401 UNAUTHENTICATED và giao diện chuyển đến /login.               |
| 4b  | Hệ thống      | Nguồn yêu cầu không được phép hoặc tài khoản bị khóa, trả HTTP 403 FORBIDDEN.                                           |
| 5a  | Hệ thống      | Yêu cầu không tồn tại, trả HTTP 404 NOT_FOUND và giao diện làm mới danh sách.                                           |
| 5b  | Hệ thống      | Người thao tác không phải chủ yêu cầu, trả HTTP 403 FORBIDDEN.                                                          |
| 5c  | Hệ thống      | Yêu cầu đã ACCEPTED, REJECTED hoặc CANCELLED, trả HTTP 409 CONFLICT và giao diện làm mới danh sách.                     |
| 6a  | Hệ thống      | Tại thời điểm cập nhật, yêu cầu không còn khớp điều kiện PENDING, trả HTTP 409 CONFLICT và giao diện làm mới danh sách. |

### 2.4. Hợp đồng API và đường dẫn giao diện

Các API lấy danh tính người thao tác từ phiên đăng nhập qua cookie.
POST và PATCH kiểm tra nguồn yêu cầu trước khi xử lý nghiệp vụ.

Kết quả thành công có dạng `{ "data": ... }`.
Kết quả thất bại có dạng
`{ "error": { "code": "...", "message": "..." } }`.

#### 2.4.1. POST /api/purchase-requests

Tạo yêu cầu mua mới cho người dùng đang đăng nhập.

| Nội dung                                                     | Đặc tả                                                                                               |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| Request body                                                 | JSON gồm listingId, offeredPrice và message tùy chọn                                                 |
| listingId                                                    | Chuỗi không rỗng sau khi loại bỏ khoảng trắng đầu/cuối                                               |
| offeredPrice                                                 | Số nguyên từ 0 đến 2147483647, đơn vị VND                                                            |
| message                                                      | Chuỗi tối đa 500 ký tự hoặc null. Khoảng trắng đầu/cuối được loại bỏ, chuỗi rỗng được lưu thành null |
| Danh tính người mua                                          | Lấy user.id từ phiên đăng nhập                                                                       |
| Trạng thái khi tạo                                           | Server đặt PENDING                                                                                   |
| Thành công                                                   | HTTP 201, data chứa yêu cầu vừa tạo cùng thông tin liên quan được chọn qua PURCHASE_REQUEST_SELECT   |
| Dữ liệu đầu vào sai                                          | HTTP 400 VALIDATION_ERROR                                                                            |
| Chưa xác thực                                                | HTTP 401 UNAUTHENTICATED                                                                             |
| Tự mua, tài khoản bị khóa hoặc nguồn yêu cầu không được phép | HTTP 403 FORBIDDEN                                                                                   |
| Tin không tồn tại                                            | HTTP 404 NOT_FOUND                                                                                   |
| Tin không ACTIVE hoặc đã có yêu cầu PENDING trùng            | HTTP 409 CONFLICT                                                                                    |

Ví dụ request body:

```json
{
  "listingId": "<mã tin đăng>",
  "offeredPrice": 0,
  "message": "Mình muốn mua thiết bị này."
}
```

Nếu offeredPrice bằng 0, service lấy giá niêm yết hiện tại của tin
để lưu vào yêu cầu mua. Nếu offeredPrice lớn hơn 0, service lưu
giá người mua đề xuất.

#### 2.4.2. GET /api/purchase-requests

Lấy danh sách yêu cầu mua của tài khoản đang đăng nhập.

| Tham số query | Ý nghĩa                                                                                                         |
| ------------- | --------------------------------------------------------------------------------------------------------------- |
| box           | Bỏ qua hoặc sent để lấy các yêu cầu đã gửi. received để lấy yêu cầu mà các tin của người bán hiện tại nhận được |
| status        | Tùy chọn. Một trong PENDING, ACCEPTED, REJECTED, CANCELLED                                                      |
| page          | Trang cần lấy, mặc định 1                                                                                       |
| limit         | Số yêu cầu mỗi trang, mặc định 20, tối đa 100                                                                   |

Với box bỏ qua hoặc box=sent, status và phân trang được áp dụng
cho danh sách yêu cầu của người mua hiện tại. Kết quả được sắp xếp
theo createdAt giảm dần, sau đó id giảm dần.

Ví dụ:

```text
GET /api/purchase-requests?status=PENDING&page=1&limit=20
```

Thành công trả HTTP 200 với cấu trúc:

```json
{
  "data": {
    "items": [],
    "page": 1,
    "limit": 20,
    "total": 0
  }
}
```

Mỗi phần tử trong items có thông tin yêu cầu, tin đăng, người bán,
shop, người mua và giao dịch liên quan theo PURCHASE_REQUEST_SELECT.

Với box=received, API trả `{ "data": [...] }`, lọc theo chủ tin để
giữ hợp đồng dữ liệu của phía TV6. Nhánh này hiện trả mảng toàn bộ
kết quả, chưa áp dụng bộ lọc status và phân trang. Các tham số
vẫn được kiểm tra hợp lệ trước khi truy vấn.

| Trường hợp lỗi                                                  | Kết quả                   |
| --------------------------------------------------------------- | ------------------------- |
| box hoặc status không hợp lệ, hoặc số trang vượt giới hạn xử lý | HTTP 400 VALIDATION_ERROR |
| Chưa xác thực                                                   | HTTP 401 UNAUTHENTICATED  |
| Tài khoản bị khóa                                               | HTTP 403 FORBIDDEN        |

#### 2.4.3. PATCH /api/purchase-requests/[id]/cancel

Hủy yêu cầu mua của người dùng đang đăng nhập.

| Nội dung                                                      | Đặc tả                                                               |
| ------------------------------------------------------------- | -------------------------------------------------------------------- |
| Path parameter id                                             | Mã PurchaseRequest cần hủy                                           |
| Request body                                                  | Không yêu cầu                                                        |
| Điều kiện quyền                                               | user.id của phiên phải bằng buyerId của yêu cầu                      |
| Điều kiện trạng thái                                          | Yêu cầu còn PENDING và được phép chuyển sang CANCELLED               |
| Cách cập nhật                                                 | Trong transaction, cập nhật có điều kiện theo id, buyerId và PENDING |
| Thành công                                                    | HTTP 200, data chứa yêu cầu sau khi chuyển sang CANCELLED            |
| Chưa xác thực                                                 | HTTP 401 UNAUTHENTICATED                                             |
| Sai chủ, tài khoản bị khóa hoặc nguồn yêu cầu không được phép | HTTP 403 FORBIDDEN                                                   |
| Yêu cầu không tồn tại                                         | HTTP 404 NOT_FOUND                                                   |
| Trạng thái kết thúc hoặc trạng thái đã đổi khi cập nhật       | HTTP 409 CONFLICT                                                    |

Bản ghi yêu cầu được giữ trong lịch sử sau khi hủy.
Trạng thái tin đăng giữ nguyên.

Các API trên trả Cache-Control: no-store.
Lỗi không mong đợi được chuyển cho cơ chế xử lý lỗi API chung,
thông thường trả HTTP 500 INTERNAL_ERROR.

#### 2.4.4. Đường dẫn giao diện

| Đường dẫn       | Chức năng                                                                                |
| --------------- | ---------------------------------------------------------------------------------------- |
| /listings/[id]  | Trang chi tiết tin có thao tác mở form gửi yêu cầu mua, phối hợp với TV4                 |
| /buyer/requests | Xem yêu cầu đã gửi, lọc trạng thái, phân trang, xác nhận hủy và gửi lại khi đủ điều kiện |
| /my-requests    | Đường dẫn thay thế sử dụng cùng trang quản lý yêu cầu mua                                |

Trang /buyer/requests sử dụng Server Component để đọc phiên
và gọi trực tiếp getBuyerPurchaseRequests.

## 3. State Machine Diagram — Trạng thái yêu cầu mua

Sơ đồ mô tả vòng đời của một `PurchaseRequest`, không phải vòng đời của
`Listing` hay `Transaction`.

```mermaid
stateDiagram-v2
    [*] --> PENDING: Người mua gửi yêu cầu hợp lệ

    PENDING --> CANCELLED: Người mua sở hữu yêu cầu hủy (TV5)
    PENDING --> ACCEPTED: Chủ tin chấp nhận yêu cầu (TV6)
    PENDING --> REJECTED: Chủ tin từ chối yêu cầu (TV6)

    ACCEPTED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
```

### 3.1. Ý nghĩa trạng thái

| Trạng thái  | Ý nghĩa                                                                    |
| ----------- | -------------------------------------------------------------------------- |
| `PENDING`   | Yêu cầu đã được gửi, đang chờ người bán phản hồi                           |
| `ACCEPTED`  | Người bán đã chấp nhận yêu cầu; tiếp tục xử lý giao dịch trong phân hệ TV6 |
| `REJECTED`  | Người bán đã từ chối yêu cầu                                               |
| `CANCELLED` | Người mua đã hủy yêu cầu trước khi người bán xử lý                         |

`ACCEPTED`, `REJECTED`, `CANCELLED` là trạng thái kết thúc của yêu cầu mua.
Không chuyển yêu cầu từ các trạng thái này về `PENDING` hoặc sang trạng thái
khác. `ACCEPTED` không có nghĩa là giao dịch đã hoàn tất.

### 3.2. Bảng chuyển trạng thái

| Trạng thái đầu  | Sự kiện           | Điều kiện                                                                            | Trạng thái sau | Phụ trách |
| --------------- | ----------------- | ------------------------------------------------------------------------------------ | -------------- | --------- |
| Chưa có yêu cầu | Gửi yêu cầu mua   | Đạt INV-PUR-01 đến INV-PUR-04 và có phiên đăng nhập hợp lệ                           | `PENDING`      | TV5       |
| `PENDING`       | Hủy yêu cầu       | Người thao tác là chủ yêu cầu và đạt INV-PUR-05                                      | `CANCELLED`    | TV5       |
| `PENDING`       | Chấp nhận yêu cầu | Người thao tác là chủ tin; tin vẫn `ACTIVE`; bảo đảm không phát sinh giao dịch trùng | `ACCEPTED`     | TV6       |
| `PENDING`       | Từ chối yêu cầu   | Người thao tác là chủ tin                                                            | `REJECTED`     | TV6       |

Gửi hoặc hủy yêu cầu mua không tự thay đổi trạng thái tin đăng và không tạo
giao dịch. Chỉ khi người bán chấp nhận, TV6 mới xử lý đồng thời việc chấp nhận
yêu cầu, khóa tin sang `IN_TRANSACTION` và tạo `Transaction`. Nếu TV6 chấp nhận
một yêu cầu khác trên cùng tin, yêu cầu đang chờ có thể chuyển sang `REJECTED`
theo quy tắc của phân hệ TV6.

## 4. Sequence Diagram — Luồng yêu cầu mua

Sơ đồ dưới đây là đặc tả nghiệp vụ của phân hệ. Phần kiểm tra
và cập nhật dữ liệu phải được thực hiện ở phía server; danh tính người thao tác
được lấy từ phiên đăng nhập, không tin `buyerId` do client tự cung cấp.

### 4.1. Hình 4.1 — Gửi yêu cầu, hủy hoặc nhận phản hồi

```mermaid
sequenceDiagram
    actor Buyer as Người mua
    participant Purchase as Phân hệ yêu cầu mua (TV5)
    participant DB as Cơ sở dữ liệu
    participant Transaction as Phân hệ giao dịch (TV6)
    actor Seller as Người bán

    Buyer->>Purchase: Gửi listingId, offeredPrice, message
    Purchase->>Purchase: Xác thực người mua và kiểm tra giá (INV-PUR-04)
    alt Phiên đăng nhập hoặc dữ liệu không hợp lệ
        Purchase-->>Buyer: Từ chối và thông báo lý do
    else Đầu vào hợp lệ
        Purchase->>DB: Kiểm tra tin, chủ tin và yêu cầu PENDING trùng
        DB-->>Purchase: Kết quả kiểm tra INV-PUR-01 đến INV-PUR-03
        alt Tin không tồn tại hoặc vi phạm bất biến
            Purchase-->>Buyer: Từ chối, không tạo yêu cầu
        else Đủ điều kiện gửi
            Note over Purchase,DB: Kiểm tra và ghi phải bảo đảm nguyên tử để tránh yêu cầu trùng khi gửi đồng thời
            Purchase->>DB: Tạo PurchaseRequest PENDING nếu điều kiện vẫn hợp lệ
            DB-->>Purchase: Yêu cầu mới hoặc xung đột tại thời điểm ghi
            alt Ghi thất bại hoặc phát hiện xung đột
                Purchase-->>Buyer: Thông báo thất bại, không ghi nhận thành công
            else Tạo thành công
                Purchase-->>Buyer: Thông báo gửi thành công, trạng thái PENDING
                Note over Buyer,Seller: Yêu cầu chờ người mua hủy hoặc người bán phản hồi
                alt Người mua chọn hủy
                    Buyer->>Purchase: Hủy yêu cầu đã gửi
                    Purchase->>Purchase: Xác thực người mua
                    alt Phiên đăng nhập không hợp lệ
                        Purchase-->>Buyer: Yêu cầu đăng nhập, không ghi dữ liệu
                    else Đã xác thực
                        Purchase->>DB: Kiểm tra quyền sở hữu và chuyển PENDING sang CANCELLED có điều kiện
                        DB-->>Purchase: Kết quả cập nhật
                        alt Đúng chủ yêu cầu và vẫn PENDING (INV-PUR-05)
                            Purchase-->>Buyer: Hủy thành công, trạng thái CANCELLED
                        else Không có quyền, không tồn tại hoặc trạng thái đã đổi
                            Purchase-->>Buyer: Từ chối hủy, giữ nguyên dữ liệu
                        end
                    end
                else Người bán phản hồi qua TV6
                    Seller->>Transaction: Chấp nhận hoặc từ chối yêu cầu
                    Transaction->>DB: Kiểm tra phiên đăng nhập, chủ tin, yêu cầu PENDING và điều kiện phản hồi
                    DB-->>Transaction: Kết quả kiểm tra
                    alt Không đủ điều kiện hoặc trạng thái đã đổi
                        Transaction-->>Seller: Từ chối thao tác, giữ nguyên dữ liệu
                    else Chấp nhận yêu cầu hợp lệ
                        Transaction->>DB: Trong một giao dịch DB, chuyển yêu cầu sang ACCEPTED, khóa tin và tạo Transaction
                        DB-->>Transaction: Kết quả giao dịch DB
                        Transaction-->>Seller: Thành công hoặc thất bại, không cập nhật dở dang
                    else Từ chối yêu cầu hợp lệ
                        Transaction->>DB: Chuyển PENDING sang REJECTED có điều kiện
                        DB-->>Transaction: Kết quả cập nhật
                        Transaction-->>Seller: Kết quả từ chối yêu cầu
                    end
                    Note over Buyer,Purchase: Người mua xem trạng thái mới khi tải lại danh sách yêu cầu đã gửi
                end
            end
        end
    end
```

**Lưu ý xử lý đồng thời:** hủy và phản hồi đều phải kiểm tra lại trạng thái
ngay lúc ghi. Nếu hai bên thao tác đồng thời, chỉ một chuyển trạng thái từ
`PENDING` được thành công; thao tác còn lại bị từ chối. Không được ghi đè
`ACCEPTED` hoặc `REJECTED` thành `CANCELLED`, hay chấp nhận yêu cầu đã hủy.
Nếu người mua chưa xác thực, không được thực hiện thao tác ghi dữ liệu.

### 4.2. Hình 4.2 — Xem và lọc yêu cầu mua đã gửi

```mermaid
sequenceDiagram
    actor Buyer as Người mua
    participant Browser as Trình duyệt
    participant Page as "BuyerRequestsPage"
    participant Auth as "lib/auth"
    participant Validation as "purchase/validation"
    participant Service as "purchase/service"
    participant DB as "Prisma / SQLite"

    Buyer->>Browser: Mở trang hoặc chọn bộ lọc và trang
    Browser->>+Page: GET /buyer/requests với status, page, limit
    Page->>+Auth: getCurrentUser()
    Auth-->>-Page: Người dùng hoặc lỗi xác thực

    alt [Thiếu phiên hoặc có lỗi xác thực]
        Page-->>Browser: Chuyển hướng đến /login
        Browser-->>Buyer: Hiển thị trang đăng nhập
    else [Người dùng là ADMIN]
        Page-->>Browser: Trả giao diện thông báo dành cho ADMIN
        Browser-->>Buyer: Hiển thị thông báo và liên kết về /admin
    else [Người mua có phiên hợp lệ]
        Page->>+Validation: parsePurchaseRequestFilters(params)
        Validation-->>-Page: Bộ lọc hợp lệ hoặc lỗi

        alt [Bộ lọc không hợp lệ]
            Page-->>Browser: Trả ErrorState cùng liên kết xóa bộ lọc
            Browser-->>Buyer: Hiển thị lỗi bộ lọc
        else [Bộ lọc hợp lệ]
            Page->>+Service: getBuyerPurchaseRequests(user.id, filters)
            Service->>+DB: Trong transaction, count và findMany theo buyerId cùng bộ lọc
            DB-->>-Service: total và items
            Service-->>-Page: items, page, limit, total

            alt [Trang vượt quá trang cuối hợp lệ]
                Page-->>Browser: Chuyển hướng về trang cuối và giữ bộ lọc
                Note over Browser,Page: Trình duyệt tải lại URL được chuyển hướng
            else [Không có kết quả]
                Page-->>Browser: Trả giao diện danh sách rỗng
                Browser-->>Buyer: Hiển thị thông báo chưa có yêu cầu phù hợp
            else [Có kết quả]
                Page-->>Browser: Trả danh sách, bộ lọc và phân trang
                Browser-->>Buyer: Hiển thị yêu cầu cùng trạng thái và giá
            end
        end
    end
    deactivate Page
```

Sơ đồ mô tả UC-F05-02. Trang Server Component gọi trực tiếp
getBuyerPurchaseRequests sau khi lấy danh tính từ phiên.
Khi người mua thay đổi bộ lọc hoặc chuyển trang, trình duyệt tải
URL tương ứng và hệ thống thực hiện lại luồng trên.

## 5. Đặc tả các quy tắc bất biến

### INV-PUR-01 — Chỉ tin ACTIVE nhận yêu cầu mua

- **Điều kiện:** `isListingAvailableForDeal(listing.status)` phải trả về `true`,
  tương ứng `listing.status === "ACTIVE"`.
- **Thời điểm kiểm tra:** khi xử lý gửi yêu cầu ở server, dựa trên trạng thái
  hiện tại trong DB; không chỉ dựa trên dữ liệu đã hiển thị ở trang chi tiết.
- **Khi vi phạm:** từ chối tạo yêu cầu nếu tin đang `PENDING`, `HIDDEN`,
  `REJECTED`, `IN_TRANSACTION`, `SOLD` hoặc `EXCHANGED`.
  Nếu tin không tồn tại, thông báo không tìm thấy tin.
- **Khi hợp lệ:** tạo yêu cầu `PENDING`; tin vẫn giữ trạng thái `ACTIVE`.
- **Ví dụ:** người mua đang xem tin `ACTIVE`, nhưng trước khi gửi tin đã được
  khóa sang `IN_TRANSACTION` thì hệ thống phải từ chối yêu cầu mới.

### INV-PUR-02 — Không mua tin của chính mình

- **Điều kiện:** `buyerId !== listing.sellerId`.
- **Nguồn dữ liệu:** `buyerId` lấy từ phiên đăng nhập hợp lệ;
  `listing.sellerId` lấy từ DB.
- **Khi vi phạm:** từ chối tạo yêu cầu và thông báo người dùng không được mua
  tin của chính mình, kể cả khi gửi yêu cầu trực tiếp ngoài giao diện.
- **Ví dụ:** người dùng A đăng tin X thì A không thể gửi yêu cầu mua X.

### INV-PUR-03 — Không có hai yêu cầu PENDING cho cùng người mua và tin

- **Điều kiện:** không tồn tại `PurchaseRequest` có đồng thời
  `buyerId` bằng người mua hiện tại, `listingId` bằng tin đang chọn và
  `status === "PENDING"`.
- **Phạm vi:** mỗi cặp `(buyerId, listingId)` có tối đa một yêu cầu `PENDING`.
  Những người mua khác nhau vẫn được gửi yêu cầu trên cùng một tin `ACTIVE`.
- **Khi vi phạm:** thông báo đã có yêu cầu đang chờ phản hồi; không tạo thêm
  bản ghi, kể cả khi bấm gửi nhiều lần hoặc gửi đồng thời từ nhiều cửa sổ.
- **Gửi lại:** yêu cầu cũ `REJECTED` hoặc `CANCELLED` không chặn một yêu cầu
  mới nếu tin vẫn `ACTIVE` và các quy tắc khác đều được đáp ứng.
  Bản ghi cũ giữ nguyên trạng thái kết thúc, không được mở lại.
- **Ví dụ:** A đã có yêu cầu `PENDING` trên tin X thì A không được gửi thêm
  yêu cầu trên X, nhưng B vẫn được gửi nếu đủ điều kiện.

### INV-PUR-04 — Giá đề xuất không âm

- **Điều kiện:** `offeredPrice` là số nguyên, đơn vị VND và
  `0 <= offeredPrice <= 2147483647`, phù hợp giới hạn kiểu `Int` của Prisma.
- **Giá trị dương:** thể hiện mức giá người mua đề xuất cho người bán.
- **Giá trị bằng 0:** thể hiện đồng ý mua đúng giá niêm yết của tin đăng,
  không có nghĩa là nhận thiết bị miễn phí.
- **Khi vi phạm:** thiếu giá, giá âm, giá thập phân hoặc dữ liệu không phải
  số nguyên hợp lệ phải bị từ chối; không tự chuyển giá sai thành `0`.
- **Ví dụ:** `0` và `5000000` hợp lệ; `-1`, `1000.5` và `"abc"` không hợp lệ.

### INV-PUR-05 — Chỉ hủy yêu cầu đang PENDING

- **Điều kiện trạng thái:**
  `canTransitionPurchaseRequest(request.status, "CANCELLED")` phải trả về
  `true`; theo bảng chuyển trạng thái hiện tại, chỉ `PENDING` đáp ứng điều kiện.
- **Điều kiện quyền:** người thao tác phải đăng nhập và là chủ yêu cầu,
  tức `currentUser.id === request.buyerId`.
- **Khi hợp lệ:** chuyển duy nhất yêu cầu đó từ `PENDING` sang `CANCELLED`;
  không đổi trạng thái tin đăng và không xóa bản ghi yêu cầu.
- **Khi vi phạm:** từ chối hủy yêu cầu không tồn tại, yêu cầu của người khác
  hoặc yêu cầu đã `ACCEPTED`, `REJECTED`, `CANCELLED`.
- **Ví dụ:** nếu người bán đã chấp nhận trước khi người mua xác nhận hủy,
  yêu cầu vẫn giữ `ACCEPTED`; việc hủy giao dịch sau đó thuộc TV6.

Tầng nghiệp vụ tại `src/features/purchase/service.ts` sử dụng Prisma singleton
từ `src/lib/prisma.ts`, các helper chuyển trạng thái tại
`src/lib/listing-state.ts` và hằng trạng thái từ `src/lib/constants.ts`.
Dữ liệu đầu vào được kiểm tra trong `src/features/purchase/validation.ts`.

## 6. Tiêu chí chấp nhận và kịch bản kiểm chứng

Bảng dưới đây liệt kê các kịch bản kiểm chứng nghiệp vụ của phân hệ.

Trong Sprint 1, khung kiểm tra nghiệp vụ được kiểm thử bằng dữ liệu giả.
Trong Sprint 2, `tests/purchase.test.ts` gồm 9 test case gắn mã TC-F05
và AC-F05, kiểm tra Route Handler cùng dữ liệu trong SQLite.

Các kịch bản gửi đồng thời và hủy đồng thời với phản hồi của người bán cần
được kiểm chứng riêng khi kiểm thử tích hợp với TV6. Bảng kịch bản dưới đây
không thay thế báo cáo kết quả thực thi kiểm thử.

| Mã        | Tình huống                                                                                             | Kết quả mong đợi                                                       | Quy tắc                  |
| --------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- | ------------------------ |
| TC-PUR-01 | Người mua đăng nhập, tin của người khác đang `ACTIVE`, giá là số nguyên dương và chưa có yêu cầu trùng | Tạo một yêu cầu `PENDING`; tin vẫn `ACTIVE`; chưa tạo `Transaction`    | INV-PUR-01–04            |
| TC-PUR-02 | Gửi yêu cầu với `offeredPrice = 0` và các điều kiện khác hợp lệ                                        | Gửi thành công; `0` được hiểu là đồng ý giá niêm yết                   | INV-PUR-04               |
| TC-PUR-03 | Gửi yêu cầu trên tin không tồn tại                                                                     | Thông báo không tìm thấy; không tạo yêu cầu                            | INV-PUR-01               |
| TC-PUR-04 | Gửi yêu cầu trên từng trạng thái tin khác `ACTIVE`, hoặc trạng thái tin đổi trước khi ghi              | Từ chối; không tạo yêu cầu                                             | INV-PUR-01               |
| TC-PUR-05 | Gửi yêu cầu trên tin của chính mình                                                                    | Từ chối; không tạo yêu cầu                                             | INV-PUR-02               |
| TC-PUR-06 | Đã có yêu cầu `PENDING` trên cùng cặp người mua và tin đăng                                            | Từ chối gửi trùng; vẫn chỉ có một yêu cầu `PENDING`                    | INV-PUR-03               |
| TC-PUR-07 | Gửi đồng thời hai yêu cầu hợp lệ cho cùng cặp người mua và tin đăng                                    | Chỉ một yêu cầu được tạo; yêu cầu còn lại bị từ chối do trùng          | INV-PUR-03               |
| TC-PUR-08 | Hai người mua khác nhau gửi yêu cầu trên cùng tin `ACTIVE`                                             | Mỗi người có thể tạo một yêu cầu `PENDING` nếu đủ điều kiện            | INV-PUR-03               |
| TC-PUR-09 | Yêu cầu cũ đã `REJECTED` hoặc `CANCELLED`, tin vẫn `ACTIVE`                                            | Có thể tạo yêu cầu mới; bản ghi cũ giữ nguyên trạng thái               | INV-PUR-01, 03           |
| TC-PUR-10 | Giá bị thiếu, âm, có phần thập phân hoặc không phải số nguyên hợp lệ                                   | Thông báo lỗi dữ liệu; không tạo yêu cầu                               | INV-PUR-04               |
| TC-PUR-11 | Chủ yêu cầu hủy khi yêu cầu còn `PENDING`                                                              | Chuyển sang `CANCELLED`; tin không đổi; yêu cầu không bị xóa           | INV-PUR-05               |
| TC-PUR-12 | Hủy từng yêu cầu đã `ACCEPTED`, `REJECTED` hoặc `CANCELLED`                                            | Từ chối; giữ nguyên trạng thái                                         | INV-PUR-05               |
| TC-PUR-13 | Hủy yêu cầu của người khác hoặc yêu cầu không tồn tại                                                  | Từ chối; không thay đổi dữ liệu                                        | INV-PUR-05               |
| TC-PUR-14 | Người mua hủy cùng lúc người bán chấp nhận hoặc từ chối                                                | Chỉ một chuyển trạng thái thành công; không ghi đè trạng thái kết thúc | INV-PUR-05, phối hợp TV6 |
| TC-PUR-15 | Chưa đăng nhập hoặc phiên không hợp lệ khi gửi/hủy yêu cầu                                             | Từ chối thao tác; không ghi dữ liệu                                    | Điều kiện xác thực       |

## 7. Tham chiếu và truy vết

| Nội dung                                            | Nguồn tham chiếu                                                                                                                    |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Nhiệm vụ Sprint 1 của TV5                           | Bảng đầu ra Sprint 1 trong `MEMBER-GUIDEBOOK.md`; task 1.10 trong `agileplan.tsv`; xác nhận bổ sung validation/test của nhóm trưởng |
| Trạng thái và điều kiện chuyển trạng thái           | `AGENTS.md`, mục 6; `src/lib/constants.ts`; `src/lib/listing-state.ts`                                                              |
| Dữ liệu `PurchaseRequest`, `Listing`, `Transaction` | `prisma/schema.prisma`; `docs/diagrams/erd.md`                                                                                      |
| Phạm vi gửi và hủy yêu cầu mua                      | `src/features/purchase/README.md`                                                                                                   |
| Phạm vi phản hồi của người bán và giao dịch         | `src/features/transaction/README.md`                                                                                                |
| Nghiệp vụ và kiểm thử Sprint 2 | `src/features/purchase/service.ts`; `src/features/purchase/validation.ts`; `tests/purchase.test.ts` |
| API và giao diện Sprint 2                           | `src/app/api/purchase-requests/route.ts`; `src/app/api/purchase-requests/[id]/cancel/**`; `src/app/buyer/requests/**`               |

## 8. Lịch sử bàn giao Sprint 1

Các đường dẫn mã nguồn trong bảng này phản ánh phiên bản Sprint 1.
Trong phiên bản Sprint 2, kiểu dữ liệu đầu vào và bộ lọc được khai báo trong
`src/features/purchase/validation.ts`, còn `PurchaseRequestDTO` được khai báo
trong `src/features/purchase/service.ts`. File `types.ts` của Sprint 1 đã được thay thế.

| Đầu ra                                               | Vị trí                                                               |
| ---------------------------------------------------- | -------------------------------------------------------------------- |
| State Machine Diagram bằng Mermaid `stateDiagram-v2` | Mục 3, kèm ý nghĩa trạng thái và bảng chuyển trạng thái              |
| Sequence Diagram bằng Mermaid `sequenceDiagram`      | Mục 4, gồm gửi yêu cầu, hủy hoặc người bán phản hồi và các nhánh lỗi |
| Đặc tả chi tiết năm quy tắc bất biến                 | Mục 5, từ INV-PUR-01 đến INV-PUR-05                                  |
| Tiêu chí kiểm chứng bổ trợ                           | Mục 6, gồm 15 kịch bản nghiệp vụ                                     |
| Khung kiểm tra điều kiện gửi/hủy yêu cầu             | `src/features/purchase/service.ts`, kiểu dữ liệu tại `types.ts`      |
| Unit test các quy tắc mua hàng                       | `tests/purchase.test.ts`                                             |

Các file bàn giao được commit trên nhánh riêng `feat/tv5-purchase`,
Pull Request gửi vào `main` để nhóm review.

### 8.1. Khung kiểm tra nghiệp vụ tại thời điểm Sprint 1

Phần này ghi nhận thiết kế khung nghiệp vụ đã bàn giao ở Sprint 1.
Các tên hàm và kiểu kết quả bên dưới thuộc phiên bản Sprint 1.

- `validatePurchaseRequest({ buyerId, offeredPrice, listing, existingRequests })`:
  kiểm tra giá, tin tồn tại/đang nhận yêu cầu, không tự mua và không trùng `PENDING`.
- `validateCancelPurchaseRequest({ buyerId, request })`: kiểm tra yêu cầu tồn tại,
  đúng người mua và có thể chuyển sang `CANCELLED`.
- Kết quả hợp lệ: `{ valid: true }`; khi bị từ chối:
  `{ valid: false, status, error: { code, message } }`.
- Chạy riêng: `npm test -- tests/purchase.test.ts`.
- Kiểm tra toàn dự án: `npm run check`.

Tại thời điểm Sprint 1, service sử dụng hàm thuần để kiểm tra điều kiện
trên dữ liệu được truyền vào.

Từ Sprint 2, service được hiện thực bằng các hàm `createPurchaseRequest`,
`getBuyerPurchaseRequests`, `listPurchaseRequests` và `cancelPurchaseRequest`.
Các hàm truy vấn hoặc cập nhật dữ liệu qua Prisma. API xác thực phiên,
lấy `user.id` và truyền danh tính người thao tác vào service.

## 9. Activity Diagram — Luồng yêu cầu mua

### 9.1. Hình 9.1 — Gửi yêu cầu mua thiết bị

```mermaid
flowchart TD
    subgraph Buyer["Người mua"]
        Start((" "))
        Choose["Chọn chức năng gửi yêu cầu mua"]
        Enter["Chọn giá mua, nhập lời nhắn và xác nhận gửi"]
        Receive["Nhận kết quả xử lý"]
        Finish(((" ")))
        Start --> Choose
        Receive --> Finish
    end

    subgraph System["Hệ thống ElectroSwap"]
        Form["Hiển thị form cùng thông tin tin đăng"]
        CheckSource{"Nguồn yêu cầu được phép?"}
        CheckSession{"Kết quả xác thực phiên?"}
        CheckInput{"Dữ liệu đầu vào hợp lệ?"}
        FindListing["Mở transaction và tìm tin theo listingId"]
        Exists{"Tin tồn tại?"}
        Own{"Người mua là chủ tin?"}
        Active{"Tin có trạng thái ACTIVE hợp lệ?"}
        FindPending["Tìm yêu cầu cùng buyerId và listingId đang PENDING"]
        Duplicate{"Có yêu cầu PENDING trùng?"}
        Price{"offeredPrice bằng 0?"}
        Listed["Lấy giá niêm yết hiện tại"]
        Offered["Lấy giá người mua đề xuất"]
        MergePrice{"Hợp nhánh giá mua"}
        Create["Tạo PurchaseRequest có trạng thái PENDING"]
        Stored{"Ghi dữ liệu thành công?"}
        Success["Commit transaction và trả HTTP 201"]
        Error400["Trả HTTP 400 VALIDATION_ERROR"]
        Error401["Trả HTTP 401 UNAUTHENTICATED"]
        Error403["Trả HTTP 403 FORBIDDEN"]
        Missing["Ném lỗi tin không tồn tại"]
        SelfPurchase["Ném lỗi tự mua tin của mình"]
        Unavailable["Ném lỗi tin không ACTIVE"]
        PendingExists["Ném lỗi yêu cầu PENDING trùng"]
        MergeBusinessError{"Hợp nhánh lỗi nghiệp vụ"}
        AbortBusiness["Kết thúc transaction do lỗi nghiệp vụ"]
        BusinessResponse["Trả HTTP 404 nếu thiếu tin, 403 nếu tự mua, 409 nếu tin không ACTIVE hoặc trùng PENDING"]
        WriteError["Hoàn tác transaction và trả lỗi theo cơ chế xử lý API chung"]
        MergeResult{"Hợp nhánh kết quả"}
    end

    Choose --> Form
    Form --> Enter
    Enter --> CheckSource
    CheckSource -- "[Không]" --> Error403
    CheckSource -- "[Có]" --> CheckSession
    CheckSession -- "[Thiếu hoặc không hợp lệ]" --> Error401
    CheckSession -- "[Tài khoản bị khóa]" --> Error403
    CheckSession -- "[Phiên hợp lệ, tài khoản hoạt động]" --> CheckInput
    CheckInput -- "[Không]" --> Error400
    CheckInput -- "[Có]" --> FindListing
    FindListing --> Exists
    Exists -- "[Không]" --> Missing
    Exists -- "[Có]" --> Own
    Own -- "[Có]" --> SelfPurchase
    Own -- "[Không]" --> Active
    Active -- "[Không]" --> Unavailable
    Active -- "[Có]" --> FindPending
    FindPending --> Duplicate
    Duplicate -- "[Có]" --> PendingExists
    Duplicate -- "[Không]" --> Price
    Price -- "[Có]" --> Listed
    Price -- "[Không, giá lớn hơn 0]" --> Offered
    Listed --> MergePrice
    Offered --> MergePrice
    MergePrice --> Create
    Create --> Stored
    Stored -- "[Có]" --> Success
    Stored -- "[Không]" --> WriteError
    Missing --> MergeBusinessError
    SelfPurchase --> MergeBusinessError
    Unavailable --> MergeBusinessError
    PendingExists --> MergeBusinessError
    MergeBusinessError --> AbortBusiness
    AbortBusiness --> BusinessResponse
    Success --> MergeResult
    Error400 --> MergeResult
    Error401 --> MergeResult
    Error403 --> MergeResult
    BusinessResponse --> MergeResult
    WriteError --> MergeResult
    MergeResult --> Receive
    style Start fill:#111111,stroke:#111111
    style Finish fill:#111111,stroke:#111111
```

Sơ đồ mô tả UC-F05-01, phân chia trách nhiệm giữa người mua và hệ thống.
Các bước tìm tin, kiểm tra điều kiện nghiệp vụ, xác định giá và tạo yêu cầu
được thực hiện trong transaction của createPurchaseRequest.

Dữ liệu đầu vào hợp lệ gồm listingId không rỗng, offeredPrice là số nguyên
từ 0 đến 2147483647 và message tối đa 500 ký tự hoặc null.
Nếu offeredPrice bằng 0, hệ thống lưu giá niêm yết tại thời điểm gửi.

Nếu phát hiện tin không tồn tại, tự mua, tin không ACTIVE hoặc yêu cầu
PENDING trùng, service ném lỗi và kết thúc transaction.
Nếu ghi thất bại, transaction được hoàn tác.
API trả mã lỗi tương ứng cho người mua.

Sau khi tạo thành công, yêu cầu có trạng thái PENDING.
Trạng thái tin đăng giữ nguyên và chưa tạo Transaction mua bán.

### 9.2. Hình 9.2 — Hủy yêu cầu mua đang chờ

```mermaid
flowchart TD
    subgraph Buyer["Người mua"]
        CancelStart((" "))
        ChooseCancel["Chọn Hủy yêu cầu trên yêu cầu PENDING"]
        ConfirmChoice{"Xác nhận hủy?"}
        CloseDialog["Đóng hộp thoại xác nhận"]
        ReceiveCancel["Nhận kết quả hủy và xem danh sách"]
        MergeEnd{"Hợp nhánh kết thúc"}
        CancelFinish(((" ")))

        CancelStart --> ChooseCancel
        ConfirmChoice -- "[Không]" --> CloseDialog
        CloseDialog --> MergeEnd
        ReceiveCancel --> MergeEnd
        MergeEnd --> CancelFinish
    end

    subgraph System["Hệ thống ElectroSwap"]
        ShowConfirm["Hiển thị hộp thoại xác nhận hủy"]
        SendCancel["Gửi PATCH /api/purchase-requests/id/cancel với mã yêu cầu đã chọn"]
        SourceAllowed{"Nguồn yêu cầu được phép?"}
        SessionResult{"Kết quả xác thực phiên?"}
        LoadRequest["Mở transaction và tìm yêu cầu theo requestId"]
        RequestExists{"Yêu cầu tồn tại?"}
        RequestOwner{"buyerId của yêu cầu bằng user.id?"}
        CanCancel{"Được phép chuyển trạng thái hiện tại sang CANCELLED?"}
        ConditionalUpdate["updateMany theo id, buyerId và PENDING để ghi CANCELLED"]
        Updated{"Số bản ghi cập nhật bằng 1?"}
        ReadUpdated["Đọc lại yêu cầu và commit transaction"]
        CancelSuccess["Trả HTTP 200 với yêu cầu CANCELLED"]
        RefreshSuccess["Hiển thị thành công và làm mới danh sách cùng số đếm"]

        Cancel401["Trả HTTP 401 UNAUTHENTICATED"]
        Login["Chuyển đến /login"]
        Cancel403["Trả HTTP 403 FORBIDDEN"]
        MissingRequest["Ném lỗi NOT_FOUND với HTTP 404"]
        WrongOwner["Ném lỗi FORBIDDEN với HTTP 403"]
        WrongState["Ném lỗi CONFLICT với HTTP 409"]
        MergeFailure{"Hợp nhánh lỗi nghiệp vụ"}
        AbortCancel["Kết thúc transaction do lỗi và trả mã tương ứng"]
        FailureCode{"Mã lỗi trả về?"}
        RefreshFailure["Hiển thị lỗi, đóng hộp thoại và làm mới danh sách"]
        MergeDisplayError{"Hợp nhánh lỗi hiển thị"}
        DisplayError["Hiển thị thông báo lỗi hủy yêu cầu"]
        MergeOutcome{"Hợp nhánh kết quả xử lý"}
    end

    ChooseCancel --> ShowConfirm
    ShowConfirm --> ConfirmChoice
    ConfirmChoice -- "[Có]" --> SendCancel
    SendCancel --> SourceAllowed
    SourceAllowed -- "[Không]" --> Cancel403
    SourceAllowed -- "[Có]" --> SessionResult
    SessionResult -- "[Thiếu hoặc không hợp lệ]" --> Cancel401
    SessionResult -- "[Tài khoản bị khóa]" --> Cancel403
    SessionResult -- "[Phiên hợp lệ, tài khoản hoạt động]" --> LoadRequest

    LoadRequest --> RequestExists
    RequestExists -- "[Không]" --> MissingRequest
    RequestExists -- "[Có]" --> RequestOwner
    RequestOwner -- "[Không]" --> WrongOwner
    RequestOwner -- "[Có]" --> CanCancel
    CanCancel -- "[Không]" --> WrongState
    CanCancel -- "[Có, yêu cầu đang PENDING]" --> ConditionalUpdate
    ConditionalUpdate --> Updated
    Updated -- "[Không]" --> WrongState
    Updated -- "[Có]" --> ReadUpdated
    ReadUpdated --> CancelSuccess
    CancelSuccess --> RefreshSuccess

    MissingRequest --> MergeFailure
    WrongOwner --> MergeFailure
    WrongState --> MergeFailure
    MergeFailure --> AbortCancel
    AbortCancel --> FailureCode
    FailureCode -- "[404 hoặc 409]" --> RefreshFailure
    FailureCode -- "[403]" --> MergeDisplayError
    Cancel403 --> MergeDisplayError
    MergeDisplayError --> DisplayError
    Cancel401 --> Login

    RefreshSuccess --> MergeOutcome
    RefreshFailure --> MergeOutcome
    DisplayError --> MergeOutcome
    Login --> MergeOutcome
    MergeOutcome --> ReceiveCancel

    style CancelStart fill:#111111,stroke:#111111
    style CancelFinish fill:#111111,stroke:#111111
```

Sơ đồ mô tả UC-F05-03, từ lúc người mua chọn hủy và xác nhận đến khi nhận
kết quả. Trong URL thực tế, id được thay bằng mã yêu cầu đã chọn.
Nếu đóng hộp thoại xác nhận, giao diện kết thúc thao tác trước khi gọi API.

Hàm cancelPurchaseRequest kiểm tra yêu cầu tồn tại, quyền sở hữu và phép
chuyển trạng thái bằng assertPurchaseRequestTransition trong transaction.
Lệnh updateMany kiểm tra lại đồng thời id, buyerId và trạng thái PENDING
ngay khi ghi. Nếu số bản ghi cập nhật khác 1, service trả lỗi CONFLICT.

Khi hủy thành công, bản ghi chuyển sang CANCELLED và được giữ trong lịch sử.
Trạng thái tin đăng giữ nguyên. BuyerRequestsView gọi router.refresh để
nạp lại danh sách và số đếm. Nếu nhận HTTP 404 hoặc 409, giao diện cũng làm
mới dữ liệu để phản ánh trạng thái hiện tại của yêu cầu.

Sơ đồ thể hiện luồng chính và các nhánh lỗi nghiệp vụ của UC-F05-03.
Lỗi DB ngoài dự kiến được hoàn tác và chuyển cho cơ chế xử lý lỗi API chung.
Lỗi kết nối được giao diện bắt và hiển thị thông báo cho người mua.
