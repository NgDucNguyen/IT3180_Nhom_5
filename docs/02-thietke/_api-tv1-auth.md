# 04. Hợp đồng API — Auth và hồ sơ (TV1)

Đóng góp để TV2 tích hợp vào hợp đồng API Elade, đối chiếu với `origin/main` tại `23d5efd`. Bảy cặp method và path nằm trong sáu tệp route. Nhánh `feat/tv1-profile-sprint2` tại thời điểm biên soạn chưa có route tải ảnh và đổi mật khẩu.

## 1. Quy ước chung (API Conventions)

- Base URL cục bộ `http://localhost:3000`. Phản hồi JSON dùng `{"data": ...}` hoặc `{"error":{"code":"...","message":"..."}}`.
- Body dùng JSON, riêng upload dùng `multipart/form-data`. Trình duyệt tự sinh boundary khi gửi `FormData`.
- JWT HS256 có hạn tối đa 604.800 giây, issuer `electroswap` và audience `electroswap-web`. Cookie `electroswap_session` dùng `HttpOnly`, `SameSite=Lax`, `Path=/`, thêm `Secure` ở production.
- Route ghi kiểm tra cùng nguồn. `Origin` khác nguồn hoặc `Sec-Fetch-Site: cross-site` bị chặn. Route cần phiên xác minh JWT và đọc lại tài khoản từ DB.
- Hai vai trò nghiệp vụ là thành viên (`USER`, tương thích `SELLER`) và quản trị viên (`ADMIN`). Auth và hồ sơ không có bước nâng cấp Shop. DTO hiện vẫn có trường `shop` nullable.

## 2. Bảng tổng hợp Endpoint

| Nhóm | Method & Path | Mã UC | Quyền truy cập | Mô tả |
|---|---|---|---|---|
| Auth | `POST /api/auth/register` | [UC-01](../01-phantich/use-cases/UC-01-dang-ky-tai-khoan/dac-ta.md) | Công khai | Tạo tài khoản và cấp phiên |
| Auth | `POST /api/auth/login` | [UC-02](../01-phantich/use-cases/UC-02-dang-nhap-dang-xuat/dac-ta.md) | Công khai | Đăng nhập |
| Auth | `POST /api/auth/logout` | UC-02 | Công khai | Xóa cookie hiện tại |
| Hồ sơ | `GET /api/auth/me` | [UC-03](../01-phantich/use-cases/UC-03-cap-nhat-ho-so-va-anh/dac-ta.md) | Phiên ACTIVE | Đọc hồ sơ |
| Hồ sơ | `PATCH /api/auth/me` | UC-03 | Phiên ACTIVE | Sửa hồ sơ hoặc gỡ ảnh |
| Hồ sơ | `POST /api/auth/me/media` | UC-03 | Phiên ACTIVE | Lưu ảnh và cập nhật URL |
| Auth | `PATCH /api/auth/password` | [UC-04](../01-phantich/use-cases/UC-04-doi-mat-khau/dac-ta.md) | Phiên ACTIVE | Đổi mật khẩu |

## 3. Nhóm Auth và hồ sơ (UC-01 đến UC-04)

### 3.1. `POST /api/auth/register` (UC-01)

**Quyền** Công khai.

**Request JSON**

```json
{"email":"an@example.test","password":"MatKhauCu123","fullName":"Nguyễn Văn An","phone":"0912345678"}
```

Email được trim và chuyển chữ thường, tối đa 254 đơn vị UTF-16. Mật khẩu tối thiểu 8 đơn vị UTF-16 và tối đa 72 byte UTF-8. Họ tên sau trim dài 2–100 đơn vị UTF-16. Phone tùy chọn. Route chỉ đọc bốn trường ở ví dụ. Schema cấp `city` mặc định, route đặt `role=USER`, `status=ACTIVE`.

**Response `201 Created`** Kèm `Set-Cookie` cấp phiên và `Cache-Control: no-store`. Đây là DTO hồ sơ dùng chung trong nhóm Auth.

```json
{
  "data": {
    "id": "cmexample01",
    "email": "an@example.test",
    "fullName": "Nguyễn Văn An",
    "phone": "0912345678",
    "city": "Hà Nội",
    "avatarUrl": null,
    "coverUrl": null,
    "role": "USER",
    "status": "ACTIVE",
    "createdAt": "2026-12-13T03:00:00.000Z",
    "updatedAt": "2026-12-13T03:00:00.000Z",
    "shop": null
  }
}
```

Trường `shop` nếu có dữ liệu gồm `id`, `name`, `slug`, `avatarUrl`, `tagline`, `description`, `city`, `address`, `contactPhone`, `bannerTheme`, `isVerified`, `createdAt`, `updatedAt`.

**Lỗi** `400` dữ liệu sai, `403` cross-site, `409` email trùng, `500` lỗi máy chủ.

### 3.2. `POST /api/auth/login` (UC-02)

**Quyền** Công khai.

**Request JSON**

```json
{"email":"an@example.test","password":"MatKhauCu123"}
```

Mật khẩu là chuỗi khác rỗng, tối đa 72 byte UTF-8.

**Response `200 OK`** Cùng JSON DTO tại mục 3.1 theo tài khoản được xác thực. Kèm `Set-Cookie` cấp phiên và `Cache-Control: no-store`.

**Lỗi** `400` dữ liệu sai, `401` email chưa đăng ký hoặc mật khẩu sai, `403` cross-site hoặc tài khoản bị khóa khi mật khẩu đúng, `500` lỗi máy chủ.

### 3.3. `POST /api/auth/logout` (UC-02)

**Quyền** Công khai. Gọi lại được khi vắng cookie. Request không có body.

**Response `200 OK`** Cookie rỗng, `Max-Age=0`, `Expires` trong quá khứ và `Cache-Control: no-store`.

```json
{"data":{"message":"Đã đăng xuất."}}
```

**Lỗi** `403` cross-site.

### 3.4. `GET /api/auth/me` (UC-03)

**Quyền** Có cookie phiên của tài khoản `ACTIVE`. Request không có body.

**Response `200 OK`** Cùng JSON DTO tại mục 3.1, đọc theo ID trong phiên. Có `Cache-Control: no-store`.

**Lỗi** `401` thiếu phiên, JWT không hợp lệ hoặc tài khoản không còn tồn tại, `403` khóa tài khoản, `500` lỗi máy chủ.

### 3.5. `PATCH /api/auth/me` (UC-03)

**Quyền** Có cookie phiên của tài khoản `ACTIVE`.

**Request JSON**

```json
{"fullName":"Nguyễn Văn An","city":"Đà Nẵng","phone":null,"avatarUrl":null,"coverUrl":null}
```

Gửi ít nhất một trường trong ví dụ. Route chỉ cập nhật trường đã gửi. `fullName` dài 2–100 và `city` dài 2–60 đơn vị UTF-16 sau trim. Phone theo quy tắc UC-01 hoặc gửi `null`/chuỗi rỗng để gỡ. URL ảnh hỗ trợ đường dẫn bắt đầu bằng một dấu `/` hoặc HTTP(S) không có thông tin xác thực, tối đa 2048 đơn vị UTF-16. Gửi `null` hoặc chuỗi rỗng để gỡ ảnh. Trang hồ sơ trở về avatar chữ cái đầu hoặc bìa gradient tương ứng.

**Response `200 OK`** Cùng JSON DTO tại mục 3.1 với dữ liệu sau ghi. Có `Cache-Control: no-store`.

**Lỗi** `400` dữ liệu sai hoặc trường ngoài danh sách, `401` thiếu phiên hợp lệ, `403` cross-site hoặc bản ghi không còn thỏa điều kiện hoạt động, `500` lỗi máy chủ.

### 3.6. `POST /api/auth/me/media` (UC-03)

**Quyền** Có cookie phiên của tài khoản `ACTIVE`.

**Request multipart** `kind=avatar` hoặc `kind=cover`, phần `file` chứa tệp từ 1 đến 5.242.880 byte. Chữ ký đầu tệp phải khớp JPEG, PNG hoặc WebP. MIME nếu khai báo phải khớp chữ ký. Máy chủ chọn phần mở rộng theo kiểu nhận diện.

**Response `201 Created`** Có `Cache-Control: no-store`. Ví dụ tải ảnh đại diện.

```json
{
  "data": {
    "url": "/uploads/profiles/avatar-d8ad5373-6c48-4bd0-bd26-bbb8afcb4ace.png",
    "user": {
      "id": "cmexample01",
      "email": "an@example.test",
      "fullName": "Nguyễn Văn An",
      "phone": "0912345678",
      "city": "Hà Nội",
      "avatarUrl": "/uploads/profiles/avatar-d8ad5373-6c48-4bd0-bd26-bbb8afcb4ace.png",
      "coverUrl": null,
      "role": "USER",
      "status": "ACTIVE",
      "createdAt": "2026-12-13T03:00:00.000Z",
      "updatedAt": "2026-12-13T03:10:00.000Z",
      "shop": null
    }
  }
}
```

**Lỗi** `400` multipart, loại ảnh, cỡ, MIME hoặc chữ ký sai, `401` thiếu phiên hợp lệ, `403` cross-site hoặc bị khóa ở bước xác thực, `404` bản ghi không còn thỏa điều kiện lúc cập nhật URL (P2025), `500` lỗi hệ thống tệp hoặc DB.

### 3.7. `PATCH /api/auth/password` (UC-04)

**Quyền** Có cookie phiên của tài khoản `ACTIVE`.

**Request JSON**

```json
{"currentPassword":"MatKhauCu123","newPassword":"MatKhauMoi123","confirmPassword":"MatKhauMoi123"}
```

Mật khẩu hiện tại khác rỗng, tối đa 72 byte UTF-8. Mật khẩu mới ít nhất 8 điểm mã Unicode, tối đa 72 byte UTF-8, khác mật khẩu hiện tại và khớp xác nhận.

**Response `200 OK`** Kèm chỉ thị hết hạn cookie hiện tại và `Cache-Control: no-store`. UI chuyển tới `/login?passwordChanged=1`.

```json
{"data":{"reloginRequired":true}}
```

**Lỗi** `400` dữ liệu sai, `401` thiếu phiên hợp lệ hoặc mật khẩu hiện tại sai, `403` cross-site hoặc tài khoản mất trạng thái hoạt động ở bước lấy hash, `409` hash hoặc trạng thái vừa đổi lúc cập nhật, `500` lỗi máy chủ.

## 11. Danh mục mã lỗi nghiệp vụ

| HTTP | `error.code` | Ví dụ thông báo |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Nội dung JSON không hợp lệ. |
| 401 | `UNAUTHENTICATED` | Vui lòng đăng nhập. |
| 401 | `UNAUTHENTICATED` | Email hoặc mật khẩu không đúng. |
| 401 | `UNAUTHENTICATED` | Mật khẩu hiện tại không đúng. |
| 403 | `FORBIDDEN` | Nguồn gửi yêu cầu không được phép. |
| 403 | `FORBIDDEN` | Tài khoản đã bị khóa. |
| 404 | `NOT_FOUND` | Không tìm thấy bản ghi. |
| 409 | `CONFLICT` | Email đã được đăng ký. |
| 409 | `CONFLICT` | Dữ liệu đã tồn tại (vi phạm ràng buộc unique). |
| 409 | `CONFLICT` | Tài khoản vừa thay đổi. Vui lòng tải lại trang và thử lại. |
| 500 | `INTERNAL_ERROR` | Đã có lỗi xảy ra, vui lòng thử lại. |

```json
{"error":{"code":"UNAUTHENTICATED","message":"Email hoặc mật khẩu không đúng."}}
```

## Giả định và điểm cần chốt

| Vấn đề | Hành vi tại mốc đối chiếu | Đề xuất bàn giao |
|---|---|---|
| Thu hồi phiên khi đổi mật khẩu | Cookie hiện tại hết hạn. Các JWT khác có thể dùng tới hạn nếu tài khoản vẫn ACTIVE. | TV2 thống nhất `User.tokenVersion`. TV1 tăng phiên bản cùng lần ghi hash, đối chiếu khi đọc phiên và xác định cách chuyển đổi JWT cũ. Dùng `updatedAt` sẽ ảnh hưởng cả phiên sau thao tác sửa hồ sơ. |
| Vòng đời tệp ảnh | Thay/gỡ ảnh chỉ đổi URL. Lỗi DB sau ghi tệp có thể để lại ảnh mới trên đĩa. | Dọn tệp do hệ thống sinh trong `public/uploads/profiles/` khi không còn tham chiếu, gồm nhánh thất bại khi lưu URL. |
| Định danh thương hiệu và Shop | Cookie và JWT dùng tên cũ. DTO còn Shop nullable. | Xác định ảnh hưởng lên phần đọc DTO và cách chuyển đổi phiên trước khi đổi định danh hoặc bỏ Shop. |
| Đăng nhập sai và khóa giữa phiên | Login dùng thông báo chung khi sai mật khẩu hoặc email chưa đăng ký. Route chưa có bộ đếm. Khi bị khóa, API trả 403 và hồ sơ có thông báo kèm nút đăng xuất. | Chốt ngưỡng và cửa sổ giới hạn đăng nhập sai, cùng quy tắc hết hạn cookie khi tài khoản bị khóa. |
