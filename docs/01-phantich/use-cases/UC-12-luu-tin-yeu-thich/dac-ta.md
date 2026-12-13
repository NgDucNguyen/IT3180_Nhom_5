# Use Case: Lưu và quản lý tin yêu thích

## 1. Thông tin chung
- **Mã Use Case:** UC-12
- **Mức quan trọng:** Cao
- **Tác nhân:** Thành viên (`USER`, tương thích ngược `SELLER`)
- **Sự kiện kích hoạt:** Thành viên nhấn biểu tượng trái tim (Lưu tin) trên thẻ thiết bị / trang chi tiết, hoặc truy cập trang **Tin đã lưu** (`/saved`, hỗ trợ alias `/cart`).

## 2. Mô tả ngắn gọn
Use Case cho phép Thành viên lưu lại các thiết bị đang mở bán (`ACTIVE`) mà mình quan tâm vào danh sách **Tin đã lưu** (`/saved`), xem số lượng tin đã lưu đồng bộ trên thanh điều hướng, nhận biết nhanh các tin đã lưu vừa chuyển sang hết bán/ẩn, và gỡ bỏ từng tin hoặc dọn sạch các tin không còn khả dụng.

## 3. Tiền điều kiện
- Người dùng đã đăng nhập với vai trò **Thành viên** (`USER` hoặc `SELLER`), tài khoản ở trạng thái `ACTIVE`.
- Tài khoản **Quản trị viên (`ADMIN`)** không được sử dụng tính năng lưu tin.
- Thiết bị muốn lưu tồn tại trong CSDL, đang ở trạng thái `ACTIVE` và không thuộc sở hữu của chính người dùng.

## 4. Luồng sự kiện cơ sở (Lưu tin và quản lý danh sách Tin đã lưu)
1. Thành viên nhấn biểu tượng trái tim (**Lưu tin**) trên thẻ thiết bị hoặc trang chi tiết `/listings/[id]`.
2. Giao diện gửi yêu cầu `POST /api/cart` kèm `{ listingId }`.
3. Hệ thống thực hiện luồng con **S-1: Kiểm tra phiên, vai trò và điều kiện hợp lệ của tin đăng**.
4. Hệ thống chèn bản ghi mới vào bảng `cart_items` (`UNIQUE(userId, listingId)`) và tính lại tổng số `totalCount`.
5. Giao diện chuyển biểu tượng trái tim sang trạng thái đã lưu, phát sự kiện đồng bộ badge trên Header.
6. Khi Thành viên truy cập `/saved`, hệ thống gọi `GET /api/cart` (hoặc nạp Server Component) trả về danh sách `items[]` kèm cờ `available` (`listing.status === "ACTIVE"`), `totalCount` và `availableCount`.

## 5. Các luồng con
- **S-1: Kiểm tra phiên, vai trò và điều kiện hợp lệ của tin đăng**
  1. Kiểm tra nguồn gốc yêu cầu (`assertSameOrigin`) và phiên đăng nhập (`requireUser`).
  2. Kiểm tra vai trò: nếu `user.role === "ADMIN"` -> từ chối `403 FORBIDDEN`.
  3. Tìm `Listing` theo `listingId`: nếu không tồn tại -> `404 NOT_FOUND`; nếu `listing.sellerId === userId` -> `403 FORBIDDEN`; nếu `listing.status !== "ACTIVE"` -> `409 CONFLICT`.
  4. Kiểm tra trùng bản ghi `(userId, listingId)` trong `cart_items`: nếu đã tồn tại -> `409 CONFLICT`.
- **S-2: Gỡ 1 tin hoặc dọn danh sách Tin đã lưu**
  1. Gỡ 1 tin: gửi `DELETE /api/cart/[listingId]`; nếu không tìm thấy bản ghi khớp `(userId, listingId)` -> trả `404 NOT_FOUND`.
  2. Dọn tin hết bán / xóa tất cả: gửi `DELETE /api/cart?onlyUnavailable=true` (chỉ xóa các tin có `listing.status != ACTIVE`) hoặc `DELETE /api/cart` (xóa toàn bộ).

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1 | Ở bước 1 | Khách vãng lai chưa đăng nhập bấm biểu tượng trái tim | Trả `401 UNAUTHENTICATED`, giao diện điều hướng sang `/login` | Kết thúc UC |
| 2 | Ở bước 3 (`S-1`) | Request khác nguồn gốc (CSRF) hoặc tài khoản là `ADMIN` hoặc tự lưu tin của chính mình | Từ chối bằng `403 FORBIDDEN` kèm thông báo cụ thể, không ghi DB | Kết thúc UC |
| 3 | Ở bước 3 (`S-1`) | `listingId` rỗng hoặc JSON lỗi | Trả `400 VALIDATION_ERROR` | Quay lại bước 1 |
| 4 | Ở bước 3 (`S-1`) | `listingId` không tồn tại | Trả `404 NOT_FOUND` (*"Tin đăng không tồn tại."*) | Kết thúc UC |
| 5 | Ở bước 3 (`S-1`) | Tin không còn `ACTIVE` hoặc đã nằm trong danh sách Tin đã lưu (kể cả bấm đúp gặp lỗi Prisma `P2002`) | Trả `409 CONFLICT` kèm thông báo tiếng Việt rõ ràng | Tiếp tục bước 5 |
| 6 | Ở bước 6 | Thành viên gỡ 1 tin hoặc bấm **Dọn tin hết bán** / **Xóa tất cả** | Thực hiện luồng con **S-2** và cập nhật lại danh sách cùng badge Header | Quay lại bước 6 |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `listingId` | Mã tin đăng cần lưu hoặc gỡ | Có | Chuỗi không rỗng, tồn tại trong bảng `listings` | `lst-iphone15pm` |
| 2 | `onlyUnavailable` | Chỉ xóa các tin không còn `ACTIVE` (query cho `DELETE /api/cart`) | Không | `"true"` hoặc bỏ trống | `true` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `item` | Bản ghi tin vừa lưu kèm thông tin tin đăng | `CartItemDTO` (`id`, `listingId`, `available`, `listing`) | `{ id, listingId, available: true, ... }` |
| 2 | `items[]` | Danh sách toàn bộ tin đã lưu sắp xếp mới nhất trước | Mảng `CartItemDTO[]` | `[...]` |
| 3 | `totalCount`, `availableCount` | Tổng số tin đã lưu và số tin còn đang mở bán | Số nguyên không âm | `totalCount: 3, availableCount: 2` |
| 4 | `deletedCount` | Số bản ghi vừa được xóa (với `DELETE /api/cart`) | Số nguyên không âm | `1` |

## 9. Hậu điều kiện
- Khi lưu thành công: bảng `cart_items` có thêm 1 bản ghi duy nhất cho cặp `(userId, listingId)` và badge trái tim trên Header tăng lên 1.
- Khi gỡ hoặc dọn thành công: các bản ghi tương ứng bị xóa khỏi `cart_items` và giao diện `/saved` cập nhật ngay lập tức.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog

| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| **US-12.1** | Thành viên | Là Thành viên, tôi muốn bấm trái tim lưu các tin thiết bị quan tâm và quản lý tại trang Tin đã lưu (`/saved`) để dễ dàng theo dõi giá và liên hệ mua/trao đổi sau. | **Cao** - Giữ chân người mua quay lại tương tác với các tin quan tâm. | Giữ tương thích endpoint `/api/cart`, bảng `cart_items` và chuyển hướng `/cart -> /saved` để tương thích với mã nguồn cũ. |

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-12.1`

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-12.1.1** | Happy Path | Thành viên đã đăng nhập, tin `lst-iphone15pm` của người khác đang `ACTIVE`. | Bấm lưu tin (`POST /api/cart`), mở `/saved` (`GET /api/cart`), sau đó gỡ tin (`DELETE /api/cart/lst-iphone15pm`). | Lưu trả `201`, `totalCount = 1`; xem trả `200` đầy đủ không có `passwordHash`; gỡ trả `200`, `totalCount = 0`. |
| **AC-12.1.2** | Alternative | Trong `/saved` có 1 tin `ACTIVE` và 1 tin vừa chuyển sang `SOLD`. | Thành viên bấm **Dọn tin hết bán** (`DELETE /api/cart?onlyUnavailable=true`). | Trả `200`, `deletedCount = 1`, chỉ xóa tin `SOLD` và giữ nguyên tin `ACTIVE`. |
| **AC-12.1.3** | Exception | Khách chưa đăng nhập, `ADMIN`, chủ tin tự lưu tin mình, sai Origin, hoặc `listingId` không tồn tại / chưa `ACTIVE`. | Gửi `POST /api/cart`. | Trả đúng `401` (Guest), `403` (Admin / tự lưu tin mình / sai Origin), `404` (không tồn tại), `409` (tin không `ACTIVE`). |
| **AC-12.1.4** | Timeout | Mất kết nối khi bấm nút trái tim trên thẻ tin. | Gửi `POST /api/cart`. | Trạng thái nút không bị kẹt khóa, giữ trạng thái trước đó và thông báo lỗi kết nối. |
| **AC-12.1.5** | Conflict | Thành viên bấm đúp cực nhanh nút trái tim trên cùng 1 thiết bị. | 2 request `POST /api/cart` chạy đồng thời. | Ràng buộc `@@unique([userId, listingId])` đảm bảo đúng 1 request trả `201`, request thứ 2 bắt mã `P2002` trả `409 CONFLICT`. |

## 11. Các sơ đồ phân tích của Use Case

### 11.1. Sơ đồ Hoạt động (Activity Diagram)

#### Hình 12.1 - Sơ đồ Hoạt động UC-12: Lưu tin yêu thích [TV4]

```mermaid
flowchart TD
    subgraph Actor["Thành viên"]
        Start(("Bắt đầu")) --> A1["Nhấn biểu tượng trái tim trên tin đăng"]
        A4["Xem biểu tượng đã lưu và cập nhật số lượng trên Header"] --> End(("Kết thúc"))
        A5["Xem thông báo lỗi hoặc chuyển sang Đăng nhập"] --> End
    end

    subgraph System["Hệ thống Elade"]
        A1 --> S1{"Đã đăng nhập và không phải ADMIN?"}
        S1 -- "[Chưa đăng nhập]" --> E1["Trả 401 UNAUTHENTICATED"]
        E1 --> A5
        S1 -- "[Là ADMIN hoặc sai Origin]" --> E2["Trả 403 FORBIDDEN"]
        E2 --> A5
        S1 -- "[Thành viên hợp lệ]" --> S2{"Tin tồn tại, ACTIVE và không phải tin của mình?"}
        S2 -- "[Không tồn tại]" --> E3["Trả 404 NOT_FOUND"]
        E3 --> A5
        S2 -- "[Tin của chính mình]" --> E2
        S2 -- "[Không ở trạng thái ACTIVE]" --> E4["Trả 409 CONFLICT"]
        E4 --> A5
        S2 -- "[Hợp lệ]" --> S3{"Đã tồn tại trong cart_items?"}
        S3 -- "[Đã lưu trước đó]" --> E4
        S3 -- "[Chưa lưu]" --> S4["Tạo bản ghi cart_items và đếm lại totalCount"]
        S4 --> A4
    end
```

*Diễn giải:* Sơ đồ hoạt động kiểm soát đủ các điều kiện phân quyền (chặn Guest, chặn Admin, chặn tự lưu tin mình), trạng thái tin `ACTIVE` và ràng buộc chống lưu trùng.

### 11.2. Sơ đồ Lớp phân tích (Class Diagram)

#### Hình 12.2 - Sơ đồ Lớp phân tích UC-12: Tin đã lưu [TV4]

```mermaid
classDiagram
    class CartRouteHandler {
        +GET(request) NextResponse
        +POST(request) NextResponse
        +DELETE(request) NextResponse
    }
    class CartService {
        +getUserCart(userId) CartSummaryDTO
        +addToCart(userId, listingId) AddCartResult
        +removeFromCart(userId, listingId) RemoveCartResult
        +clearCart(userId, onlyUnavailable) ClearCartResult
    }
    class User {
        +String id
        +String role
        +String status
    }
    class CartItem {
        +String id
        +DateTime createdAt
    }
    class Listing {
        +String id
        +String title
        +Int price
        +String status
    }

    CartRouteHandler ..> CartService : gọi xử lý nghiệp vụ
    CartService ..> CartItem : thêm, xóa và đếm
    User "1" --> "0..*" CartItem : sở hữu
    Listing "1" --> "0..*" CartItem : được lưu
```

*Diễn giải:* Lớp liên kết `CartItem` đóng vai trò bảng quan hệ `N-N` giữa `User` và `Listing` với khóa duy nhất `(userId, listingId)`.

### 11.3. Sơ đồ Tuần tự (Sequence Diagram)

#### Hình 12.3 - Sơ đồ Tuần tự UC-12: Lưu tin vào danh sách Tin đã lưu [TV4]

```mermaid
sequenceDiagram
    autonumber
    actor Member as "Thành viên"
    participant UI as "UI: AddToCartButton / CartView"
    participant API as "API: POST /api/cart"
    participant SVC as "Service: cart/service"
    participant DB as "Prisma / SQLite"

    Member->>+UI: Bấm biểu tượng trái tim (Lưu tin)
    UI->>+API: POST /api/cart { listingId } + Cookie JWT
    API->>API: assertSameOrigin() & requireUser()
    alt [Chưa đăng nhập hoặc là ADMIN]
        API-->>UI: 401 UNAUTHENTICATED hoặc 403 FORBIDDEN
        UI-->>Member: Điều hướng /login hoặc báo không có quyền
    else [Thành viên hợp lệ]
        API->>+SVC: addToCart(userId, listingId)
        SVC->>+DB: listing.findUnique(listingId)
        DB-->>-SVC: Thông tin tin đăng
        alt [Tin của mình, không tồn tại hoặc không ACTIVE]
            SVC-->>API: Ném CartError (403 / 404 / 409)
            API-->>UI: { error: { code, message } }
            UI-->>Member: Hiển thị thông báo lỗi
        else [Tin hợp lệ]
            SVC->>+DB: cartItem.create(userId, listingId)
            alt [Trùng khóa duy nhất P2002]
                DB-->>SVC: Lỗi P2002
                SVC-->>API: Ném CartError(CONFLICT, 409)
                API-->>UI: 409 CONFLICT
                UI-->>Member: Báo thiết bị đã có trong Tin đã lưu
            else [Ghi thành công]
                DB-->>-SVC: CartItem mới
                SVC->>+DB: cartItem.count(userId)
                DB-->>-SVC: totalCount
                SVC-->>-API: { item, totalCount }
                API-->>-UI: 201 Created { data }
                UI-->>-Member: Đổi biểu tượng tim đỏ và cập nhật badge
            end
        end
    end
```

*Diễn giải:* Sơ đồ tuần tự thể hiện đầy đủ nhánh xác thực, chặn `ADMIN`, kiểm tra trạng thái `ACTIVE` và xử lý xung đột trùng bản ghi `P2002`.

### 11.4. Sơ đồ Máy trạng thái liên quan (State Machine Diagram)

Use Case `UC-12` tạo hoặc xóa bản ghi trong `cart_items`, không làm thay đổi trạng thái của `Listing`; cờ hiển thị `available` trên `/saved` được suy diễn động từ `listing.status === "ACTIVE"`.
