# Hướng dẫn Triển khai & Vận hành Local — ElectroSwap C2C

> **Tác giả:** TV2 — System / DB Architect · **Cập nhật:** Sprint 3 / Final
> **Phạm vi:** Hệ thống chạy **100% trên máy local** (Next.js 16 + SQLite 3 qua Prisma 6), không cần cài đặt dịch vụ cơ sở dữ liệu hay hạ tầng đám mây bên ngoài.

---

## 1. YÊU CẦU MÔI TRƯỜNG

| Thành phần | Phiên bản tối thiểu / Khuyến nghị | Ghi chú |
|---|---|---|
| **Node.js** | `>= 20.x` (khuyến nghị LTS 20 / 22) | Hỗ trợ `node:crypto` và Next.js 16 |
| **npm** | `>= 10.x` | Đi kèm Node.js |
| **Hệ điều hành** | Windows 10/11, macOS, hoặc Linux | Hỗ trợ PowerShell / Bash |
| **Cơ sở dữ liệu** | SQLite 3 (nhúng qua Prisma `6.19.3`) | Không cần cài đặt DBMS server |

---

## 2. CẤU HÌNH BIẾN MÔI TRƯỜNG (`.env`)

1. Sao chép file mẫu [`.env.example`](../.env.example) thành `.env` tại thư mục gốc dự án:
   - **Windows (PowerShell):** `Copy-Item .env.example .env`
   - **macOS / Linux:** `cp .env.example .env`
2. Mở `.env` và cấu hình đầy đủ 2 biến bắt buộc:

```env
# Database SQLite nội bộ (tự sinh tại prisma/dev.db)
DATABASE_URL="file:./dev.db"

# Khóa bí mật ký JWT HS256 (BẮT BUỘC >= 32 byte UTF-8)
JWT_SECRET="electroswap-nhom5-it3180-local-dev-secret-key-2026"
```

> **Cảnh báo bảo mật (`src/lib/auth.ts`):** Hàm `secret()` bắt buộc `JWT_SECRET` có độ dài tối thiểu **32 byte**. Nếu để giá trị ngắn hơn (`change-me-in-local-dev` chỉ 22 byte), mọi thao tác đăng nhập/xác thực sẽ ném lỗi `JWT_SECRET phải có ít nhất 32 byte.`.
>
> Có thể sinh khóa ngẫu nhiên bằng lệnh:
> ```bash
> node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
> ```

---

## 3. CÀI ĐẶT & KHỞI CHẠY MÔI TRƯỜNG PHÁT TRIỂN (DEVELOPMENT)

### Chạy từng bước

```bash
# Bước 1: Cài đặt thư viện
npm install

# Bước 2: Sinh Prisma Client & tạo bảng SQLite từ prisma/schema.prisma (12 bảng)
npx prisma generate
npx prisma db push

# Bước 3: Nạp dữ liệu mẫu idempotent
npx prisma db seed

# Bước 4: Khởi chạy server phát triển tại http://localhost:3000
npm run dev
```

### Khởi chạy nhanh bằng 1 chuỗi lệnh

- **Windows PowerShell:**
  ```powershell
  npm install; if ($LASTEXITCODE -eq 0) { npx prisma db push }; if ($LASTEXITCODE -eq 0) { npx prisma db seed }; if ($LASTEXITCODE -eq 0) { npm run dev }
  ```
- **macOS / Linux (Bash):**
  ```bash
  npm install && npx prisma db push && npx prisma db seed && npm run dev
  ```

---

## 4. BUILD & VẬN HÀNH BẢN PRODUCTION LOCAL

Trước khi đóng gói hoặc trình diễn chính thức, thực hiện kiểm tra chất lượng và chạy bản build production:

```bash
# 1. Kiểm tra TypeScript (strict: true) và toàn bộ test tự động Vitest
npm run check

# 2. Build production bundle (Next.js 16 App Router)
npm run build

# 3. Chạy ứng dụng ở chế độ Production tại http://localhost:3000
npm run start
```

> Lưu ý:
> - Trong chế độ `production` (`npm run start`), `src/lib/auth.ts` bật cờ cookie `Secure` khi giao thức là HTTPS; nếu chạy trình duyệt trên `http://localhost:3000` (HTTP local), hãy kiểm tra trình duyệt cho phép cookie `localhost` hoặc chạy `npm run dev` khi quay demo trên máy trạm HTTP.
> - Next.js lập chỉ mục danh sách tệp tĩnh trong `public/` tại thời điểm khởi động `npm run start`, vì vậy ảnh mới upload vào `public/uploads/listings/` nên kiểm thử trực tiếp trên `npm run dev`.

---

## 5. TÀI KHOẢN DEMO & DỮ LIỆU KHỞI TẠO (12 BẢNG)

Sau khi chạy `npx prisma db seed` (hoặc `npm run db:reset`), cơ sở dữ liệu `prisma/dev.db` có đủ **12 bảng** (`users`, `shops`, `categories`, `brands`, `listings`, `cart_items`, `purchase_requests`, `exchange_offers`, `transactions`, `reports`, `notifications`, `admin_audit_logs`) với bộ dữ liệu đồng bộ:

| Email | Mật khẩu | Vai trò | Tên hiển thị & Cửa hàng gắn kèm |
|---|---|---|---|
| `admin@nhom5.vn` | `123456` | `ADMIN` | Quản trị viên toàn sàn |
| `mua@nhom5.vn` | `123456` | `USER` | Phạm Minh Mua (tài khoản Người mua; có sẵn 1 yêu cầu mua & 1 báo cáo mẫu) |
| `an@nhom5.vn` | `123456` | `SELLER` | Nguyễn Văn An — **An Tech Store** (`an-tech-store`, Đã xác minh) |
| `binh@nhom5.vn` | `123456` | `SELLER` | Trần Thị Bình — **Bình Mobile & Gear** (`binh-mobile-gear`, Đã xác minh) |
| `chi@nhom5.vn` | `123456` | `SELLER` | Lê Minh Chi — **Chi Gaming & Audio Hub** (`chi-gaming-audio-hub`, Chưa xác minh) |

**Thống kê dữ liệu mẫu:** `5 Users` · `3 Shops` · `5 Categories` · `6 Brands` · `11 Listings` (`9 ACTIVE`, `1 PENDING`, `1 SOLD`, 6 tin bật `allowExchange`) · `1 PurchaseRequest` · `1 Report` · `2 Notifications` · `2 AdminAuditLogs`.

---

## 6. DANH MỤC ĐẦY ĐỦ 53 API ENDPOINTS

Hệ thống gồm **43 file `route.ts`** với **53 API endpoints** chuẩn hóa định dạng `{ data }` / `{ error: { code, message } }`:

| Nhóm | Số lượng | Endpoints |
|---|---|---|
| **Auth (TV1)** | **6** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/me`, `PATCH /api/auth/password` |
| **Catalog (TV2)** | **6** | `GET /api/categories`, `POST /api/categories`, `PATCH /api/categories/[id]`, `GET /api/brands`, `POST /api/brands`, `PATCH /api/brands/[id]` |
| **Listing (TV3)** | **5** | `GET /api/listings`, `POST /api/listings`, `POST /api/listings/upload`, `PATCH /api/listings/[id]`, `PATCH /api/listings/[id]/hide` |
| **Shop (TV4)** | **5** | `POST /api/shop/upgrade`, `GET /api/shop/me`, `PATCH /api/shop/me`, `GET /api/shops`, `GET /api/shops/[slug]` |
| **Cart (TV4)** | **4** | `GET /api/cart`, `POST /api/cart`, `DELETE /api/cart`, `DELETE /api/cart/[listingId]` |
| **Purchase (TV5 & TV6)** | **5** | `GET /api/purchase-requests`, `POST /api/purchase-requests`, `PATCH /api/purchase-requests/[id]/cancel`, `POST /api/purchase-requests/[id]/accept`, `POST /api/purchase-requests/[id]/reject` |
| **Notification (TV5)** | **3** | `GET /api/notifications`, `PATCH /api/notifications/[id]/read`, `PATCH /api/notifications/read-all` |
| **Exchange (TV7)** | **5** | `GET /api/exchange-offers`, `POST /api/exchange-offers`, `PATCH` *(alias `POST`)* `/api/exchange-offers/[id]/accept`, `PATCH` *(alias `POST`)* `/api/exchange-offers/[id]/reject`, `PATCH` *(alias `POST`)* `/api/exchange-offers/[id]/cancel` |
| **Transaction (TV6)** | **3** | `GET /api/transactions`, `PATCH /api/transactions/[id]/confirm`, `PATCH /api/transactions/[id]/cancel` |
| **Report (TV8)** | **3** | `GET /api/reports`, `POST /api/reports`, `PATCH /api/reports/[id]` |
| **Admin (TV8)** | **8** | `GET /api/admin/listings`, `PATCH /api/admin/listings/[id]/approve`, `PATCH /api/admin/listings/[id]/reject`, `GET /api/admin/users`, `PATCH /api/admin/users/[id]/status`, `PATCH /api/admin/shops/[id]/verify`, `GET /api/admin/stats`, `GET /api/admin/audit-logs` |

---

## 7. KIỂM TRA SAU TRIỂN KHAI (SMOKE TEST)

1. Chạy `npm run check` → đảm bảo 0 lỗi TypeScript và toàn bộ **13 file test Vitest (367/367 tests)** đều **Pass**.
2. Chạy `npm run build` → đảm bảo biên dịch toàn bộ **22 route trang** và **43 route handler (53 endpoints)** thành công.
3. Chạy `node scripts/trace-specs.mjs` → xác nhận **120/120 AC (100%)** và **172/172 TC (100%)** gắn trực tiếp trong Vitest.
4. Mở `http://localhost:3000` (`npm run dev`) kiểm tra nhanh các màn hình cốt lõi & Sprint 3:
   - Trang chủ `/`, trang khám phá `/listings` và trang so sánh `/compare` hiển thị tin `ACTIVE`, bảng so sánh tối đa 3 thiết bị và Lightbox phóng to ảnh trên `/listings/[id]`.
   - Trang cửa hàng `/shops` hiển thị đủ 3 Shop mẫu; vào `/shops/an-tech-store` xem gian hàng công khai.
   - Đăng nhập bằng `mua@nhom5.vn` / `123456`, thêm tin vào `/cart`, kiểm tra bộ đếm giỏ hàng và chuông thông báo `NotificationBell` trên `Navbar`.
   - Đăng nhập bằng `an@nhom5.vn` / `123456`, thử upload ảnh JPG/PNG/WebP và đặt ảnh bìa tại `/listings/create`.
   - Đăng nhập bằng `admin@nhom5.vn` / `123456`, truy cập `/admin` xem KPI thống kê, biểu đồ trạng thái, tab Nhật ký kiểm duyệt, duyệt tin `PENDING`, xử lý báo cáo và xác minh Shop.

---

## 8. XỬ LÝ SỰ CỐ & QUY TRÌNH ĐÓNG GÓI RELEASE `v1.0.0`

### 8.1. Xử lý sự cố thường gặp
- **Lỗi `Unable to open database file` / thiếu bảng:** Chạy `npx prisma generate` sau đó `npm run db:reset`.
- **Test `discovery.test.ts` báo sai trạng thái tin seed sau khi test thủ công:** Chạy lại `npm run db:seed` (hoặc `npm run db:reset`) để đưa toàn bộ bản ghi mẫu (như `lst-tab-s9` ở `PENDING`) về đúng trạng thái gốc trước khi chạy `npm run check`.
- **Cổng `3000` đang bận:** Khởi chạy trên cổng khác bằng `npm run dev -- -p 3001`.

### 8.2. Gắn Baseline Tag `v1.0.0` (Chỉ thực hiện sau khi cả 8 TV merge xong PR vào `main`)
Sau khi toàn bộ Pull Request của cả 8 thành viên (`TV1`–`TV8`) đã được merge vào nhánh `main`, TV2 thực hiện kiểm tra cuối cùng và gắn tag phát hành:

```bash
git checkout main
git pull origin main
npm run check
npm run build
git tag -a v1.0.0 -m "Release v1.0.0 - Final Submission IT3180 Nhom 5"
git push origin v1.0.0
```
