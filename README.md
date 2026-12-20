# ELADE - Sàn thương mại điện tử C2C mua bán & trao đổi thiết bị điện tử

**Elade** là nền tảng C2C chạy trực tiếp trên web cho phép người dùng đăng tin **mua bán**, **trao đổi**, **trò chuyện 1-1 trực tiếp** và **đánh giá uy tín** thiết bị điện tử mới/đã qua sử dụng (điện thoại, laptop, máy tính bảng, tai nghe, đồng hồ thông minh, linh kiện & phụ kiện).

## Truy cập trực tiếp
https://elade.onrender.com

---

## ✨ CÁC CHỨC NĂNG CHÍNH CỦA HỆ THỐNG

1. **Đăng ký & Trang cá nhân**
   - Tạo tài khoản, đăng nhập, đổi mật khẩu và cập nhật thông tin liên hệ, khu vực sinh sống.
   - Tải lên và thay đổi ảnh đại diện, ảnh bìa ngay trên trang cá nhân.
   - Xem hồ sơ công khai của người bán gồm các thiết bị đang bán, đã bán và đánh giá từ những người đã giao dịch trước đó.

2. **Tìm kiếm, So sánh & Lưu tin yêu thích**
   - Tìm nhanh điện thoại, laptop, máy tính bảng, tai nghe, phụ kiện theo từ khóa, khu vực, hãng, tình trạng máy, mức giá và các tin có hỗ trợ đổi máy.
   - So sánh trực tiếp thông số và giá của tối đa 3 thiết bị cùng lúc để dễ chọn mua.
   - Lưu lại các tin đăng quan tâm để xem sau, đồng thời chuyển đổi linh hoạt giữa chế độ giao diện Sáng và Tối.

3. **Đăng bán & Quản lý tin đăng**
   - Mọi thành viên đều có thể đăng tin bán thiết bị ngay mà không cần mở cửa hàng riêng.
   - Đăng kèm nhiều hình ảnh thực tế, mô tả, thông số máy, tùy chọn nhận trao đổi và có thể tự nhập thêm danh mục, thương hiệu hoặc tình trạng máy nếu chưa có sẵn.
   - **Tự động duyệt tin sạch**: Tin đăng rõ ràng, đầy đủ ảnh thật, giá hợp lý từ thành viên uy tín sẽ được hệ thống tự động duyệt và hiển thị lên sàn ngay mà không phải chờ đợi.
   - Dễ dàng theo dõi, chỉnh sửa hoặc tạm ẩn/hiện lại các tin mình đã đăng.

4. **Mua hàng & Trao đổi thiết bị**
   - Gửi yêu cầu mua theo giá người bán đưa ra hoặc đề xuất mức giá muốn thương lượng.
   - Gửi đề nghị đổi máy bằng chính thiết bị bạn đang đăng bán (có thể kèm thêm tiền bù chênh lệch).
   - Người bán chủ động xem, chấp nhận hoặc từ chối các yêu cầu nhận được.

5. **Giao dịch xác nhận 2 chiều**
   - Khi hai bên đồng ý mua bán hoặc trao đổi, thiết bị sẽ được giữ riêng cho giao dịch đó để tránh bán trùng cho người khác.
   - Giao dịch chỉ hoàn tất khi cả người mua và người bán cùng bấm xác nhận đã giao - nhận máy. Nếu một bên hủy, tin đăng sẽ tự động mở bán trở lại.

6. **Nhắn tin trực tiếp & Đánh giá uy tín**
   - Nhắn tin trực tiếp 1-1 với người bán ngay trên cửa sổ trò chuyện nổi ở góc màn hình (tự động đính kèm sản phẩm đang hỏi) hoặc mở rộng toàn màn hình để xem toàn bộ lịch sử trò chuyện giữa hai người.
   - Sau khi giao dịch thành công, cả hai bên có thể chấm điểm từ 1 đến 5 sao và để lại nhận xét giúp cộng đồng giao dịch an tâm hơn.

7. **Thông báo, Báo cáo vi phạm & Kiểm duyệt thông minh**
   - Nhận thông báo kịp thời khi tin được duyệt tự động, khi có người hỏi mua, đề nghị đổi máy, nhắn tin mới hoặc đánh giá mới.
   - Hệ thống tự động chặn các tin có dấu hiệu rủi ro (từ khóa lừa đảo, link lạ, giá bất thường, thiếu ảnh thật, tài khoản mới) và tự động tạm dừng tin nếu nhận nhiều báo cáo từ cộng đồng (từ 3 báo cáo trở lên) để chuyển cho Quản trị viên xử lý.
   - Quản trị viên tập trung duyệt các tin bị gắn cờ rủi ro, xử lý báo cáo vi phạm, quản lý danh mục và khóa tài khoản xấu để giữ môi trường mua bán an toàn.

---

## 👥 DANH SÁCH CÁC ACTOR

| Actor | Vai trò trong hệ thống | Mô tả & Quyền hạn chính |
|---|---|---|
| **Khách vãng lai (`Guest`)** | Chưa đăng nhập | Xem trang chủ, tìm kiếm/lọc thiết bị công khai, xem chi tiết sản phẩm, so sánh cấu hình, xem trang cá nhân công khai của người bán, đăng ký và đăng nhập tài khoản. |
| **Thành viên (`USER`, tương thích `SELLER`)** | Tài khoản `ACTIVE` | Toàn quyền tham gia thị trường C2C với 2 vai trò ngữ cảnh:<br>- **Khi mua / đổi:** lưu tin yêu thích, trò chuyện với người bán, gửi/hủy yêu cầu mua, gửi/hủy đề nghị trao đổi, xác nhận/hủy giao dịch, đánh giá đối tác và báo cáo tin vi phạm.<br>- **Khi bán:** đăng tin thiết bị, quản lý/sửa/ẩn tin đăng, chấp nhận hoặc từ chối yêu cầu mua và đề nghị trao đổi, xác nhận/hủy giao dịch, đánh giá người mua.<br>- **Cá nhân:** cập nhật hồ sơ, đổi ảnh đại diện/ảnh bìa, đổi mật khẩu và nhận thông báo. |
| **Quản trị viên (`ADMIN`)** | Tài khoản quản trị | Kiểm duyệt tin đăng (`PENDING` -> `ACTIVE`/`REJECTED`), xử lý báo cáo vi phạm (`RESOLVED`/`DISMISSED` và gỡ tin vi phạm), thêm/sửa danh mục & thương hiệu, khóa/mở khóa tài khoản thành viên và xem nhật ký kiểm duyệt. Không thực hiện mua bán, đăng tin hay lưu tin. |

---

## 📋 DANH SÁCH CÁC USE CASE

> **Lưu ý nhánh & mã UC:** Nhánh `main` là bản đóng băng V1; phát triển bản nâng cấp **V2** thực hiện trên nhánh `v2`. Bảng dưới đây là tổng hợp 30 chức năng nghiệp vụ tổng quan; bộ đặc tả & kiểm thử chi tiết chính thức theo chuẩn 26 mã `UC-01..UC-26` nằm tại `docs/01-phantich/use-cases/` và `docs/03-kiemthu/use-cases/`.

### Nhóm 1: Tài khoản & Hồ sơ cá nhân (Auth & Profile)
| Mã UC | Tên Use Case | Actor | Mô tả ngắn |
|---|---|---|---|
| `UC-01` | Đăng ký tài khoản | Khách vãng lai | Tạo tài khoản thành viên mới bằng email, mật khẩu, họ tên và khu vực. |
| `UC-02` | Đăng nhập / Đăng xuất | Khách vãng lai, Thành viên, Admin | Xác thực phiên làm việc bằng JWT `httpOnly` cookie và kết thúc phiên an toàn. |
| `UC-03` | Xem & cập nhật hồ sơ cá nhân | Thành viên, Admin | Cập nhật họ tên, số điện thoại, khu vực, ảnh đại diện (`avatarUrl`) và ảnh bìa (`coverUrl`). |
| `UC-04` | Đổi mật khẩu | Thành viên, Admin | Xác minh mật khẩu cũ, cập nhật mật khẩu mới và yêu cầu đăng nhập lại. |
| `UC-05` | Xem trang cá nhân công khai | Khách vãng lai, Thành viên, Admin | Xem ảnh bìa, thông tin khu vực, tin đang bán/đã bán và đánh giá uy tín của thành viên. |

### Nhóm 2: Danh mục & Thương hiệu (Catalog)
| Mã UC | Tên Use Case | Actor | Mô tả ngắn |
|---|---|---|---|
| `UC-06` | Tra cứu danh mục & thương hiệu | Khách vãng lai, Thành viên, Admin | Xem danh sách danh mục thiết bị, thương hiệu và số lượng tin đang hoạt động. |
| `UC-07` | Quản trị danh mục & thương hiệu | Quản trị viên | Thêm mới hoặc chỉnh sửa danh mục, thương hiệu và ghi nhận nhật ký kiểm duyệt. |

### Nhóm 3: Đăng tin & Quản lý tin đăng (Listing)
| Mã UC | Tên Use Case | Actor | Mô tả ngắn |
|---|---|---|---|
| `UC-08` | Đăng tin thiết bị mới (kèm tự động duyệt) | Thành viên | Tải ảnh, nhập mô tả, giá, thông số, tình trạng, danh mục/hãng (có thể tự nhập mới); hệ thống chấm điểm rủi ro để tự duyệt ngay (`ACTIVE`) hoặc đưa vào `PENDING` cho Admin kiểm tra. |
| `UC-09` | Xem & lọc danh sách tin của tôi | Thành viên | Theo dõi tin đăng cá nhân theo từng trạng thái và phân trang. |
| `UC-10` | Chỉnh sửa tin đăng | Thành viên | Cập nhật thông tin thiết bị; khi thay đổi nội dung tin `ACTIVE`/`HIDDEN`/`REJECTED` sẽ chuyển về `PENDING` để duyệt lại. |
| `UC-11` | Ẩn / Bỏ ẩn tin đăng | Thành viên | Tạm ngừng hiển thị công khai (`ACTIVE` <-> `HIDDEN`) mà không cần xóa tin. |

### Nhóm 4: Khám phá, So sánh, Tin đã lưu, Chat & Đánh giá (Discovery, Saved, Chat, Review)
| Mã UC | Tên Use Case | Actor | Mô tả ngắn |
|---|---|---|---|
| `UC-12` | Tìm kiếm & lọc thiết bị | Khách vãng lai, Thành viên, Admin | Lọc theo từ khóa, danh mục, thương hiệu, khu vực, tình trạng, khoảng giá, nhận trao đổi; sắp xếp và chuyển chế độ Lưới/Danh sách. |
| `UC-13` | Xem chi tiết thiết bị | Khách vãng lai, Thành viên, Admin | Xem thư viện ảnh, bảng thông số kỹ thuật, hồ sơ người bán kèm đánh giá sao và tin tương tự. |
| `UC-14` | So sánh cấu hình thiết bị | Khách vãng lai, Thành viên | Chọn tối đa 3 thiết bị để đối chiếu giá, tình trạng và từng dòng thông số kỹ thuật. |
| `UC-15` | Lưu / Bỏ lưu tin quan tâm | Thành viên | Lưu thiết bị vào danh sách **Tin đã lưu** (`/saved`) và gỡ bỏ khi không còn nhu cầu. |
| `UC-16` | Trò chuyện 1-1 theo cặp người dùng | Thành viên | Mở pop-up chat đính kèm thẻ sản phẩm đang tư vấn hoặc dùng khung chat toàn màn hình (`/chat`), đánh dấu đã đọc. |
| `UC-17` | Gửi & xem đánh giá uy tín | Thành viên | Đánh giá 1-5 sao, chọn thẻ nhận xét nhanh và bình luận cho đối tác sau khi giao dịch `COMPLETED`. |

### Nhóm 5: Yêu cầu mua & Thông báo (Purchase & Notification)
| Mã UC | Tên Use Case | Actor | Mô tả ngắn |
|---|---|---|---|
| `UC-18` | Gửi yêu cầu mua / trả giá | Thành viên | Gửi đề nghị mua tin `ACTIVE` của người khác kèm giá đề xuất và lời nhắn. |
| `UC-19` | Theo dõi & hủy yêu cầu mua | Thành viên | Xem danh sách yêu cầu mua đã gửi theo trạng thái và hủy yêu cầu đang `PENDING`. |
| `UC-20` | Xem & đánh dấu đã đọc thông báo | Thành viên, Admin | Nhận thông báo sự kiện trên thanh điều hướng, đánh dấu từng thông báo hoặc tất cả là đã đọc. |

### Nhóm 6: Xử lý đơn & Giao dịch 2 chiều (Transaction)
| Mã UC | Tên Use Case | Actor | Mô tả ngắn |
|---|---|---|---|
| `UC-21` | Chấp nhận / Từ chối yêu cầu mua | Thành viên | Chủ tin chấp nhận yêu cầu mua (tạo `Transaction` và khóa tin sang `IN_TRANSACTION`) hoặc từ chối. |
| `UC-22` | Xác nhận hoàn tất giao dịch 2 chiều | Thành viên | Cả hai bên xác nhận đã giao/nhận thiết bị để hoàn tất giao dịch (`COMPLETED`) và chốt tin sang `SOLD`/`EXCHANGED`. |
| `UC-23` | Hủy giao dịch đang tiến hành | Thành viên | Một trong hai bên hủy giao dịch `IN_PROGRESS`, tự động mở khóa thiết bị liên quan về `ACTIVE`. |

### Nhóm 7: Đề nghị trao đổi (Exchange)
| Mã UC | Tên Use Case | Actor | Mô tả ngắn |
|---|---|---|---|
| `UC-24` | Gửi đề nghị trao đổi thiết bị | Thành viên | Chọn một tin `ACTIVE` của mình để đề nghị đổi lấy tin `ACTIVE` có bật `allowExchange` kèm tiền bù dự kiến. |
| `UC-25` | Chấp nhận / Từ chối / Hủy đề nghị trao đổi | Thành viên | Người nhận chấp nhận (khóa đồng thời 2 thiết bị vào giao dịch `EXCHANGE`) hoặc từ chối; người gửi có thể hủy khi đang `PENDING`. |

### Nhóm 8: Báo cáo vi phạm & Quản trị hệ thống (Report & Admin)
| Mã UC | Tên Use Case | Actor | Mô tả ngắn |
|---|---|---|---|
| `UC-26` | Báo cáo tin đăng vi phạm (hậu kiểm tự động) | Thành viên | Gửi báo cáo lừa đảo, hàng giả, sai thông số hoặc tin rác; nếu tin `ACTIVE` nhận đủ 3 báo cáo chờ xử lý, hệ thống tự chuyển về `PENDING` và báo chủ tin. |
| `UC-27` | Kiểm duyệt tin đăng gắn cờ rủi ro | Quản trị viên | Xem điểm rủi ro và lý do hệ thống gắn cờ trên các tin `PENDING`, quyết định duyệt (`ACTIVE`) hoặc từ chối (`REJECTED`). |
| `UC-28` | Xử lý báo cáo vi phạm | Quản trị viên | Đánh dấu báo cáo `RESOLVED` (kèm tùy chọn gỡ tin vi phạm) hoặc `DISMISSED` cùng ghi chú xử lý. |
| `UC-29` | Khóa / Mở khóa tài khoản | Quản trị viên | Khóa ngay tài khoản thành viên vi phạm hoặc mở khóa lại khi hợp lệ. |
| `UC-30` | Xem thống kê & nhật ký kiểm duyệt | Quản trị viên | Theo dõi số liệu tổng quan toàn sàn và tra cứu lịch sử thao tác quản trị (`AdminAuditLog`). |

---

## ⚡ CHẠY DỰ ÁN TRONG 4 BƯỚC (DEVELOPMENT)

```bash
# 1. Cài dependencies
npm install

# 2. Tạo file biến môi trường từ mẫu (bắt buộc JWT_SECRET >= 32 ký tự)
cp .env.example .env

# 3. Tạo database SQLite từ schema (15 bảng) và nạp dữ liệu mẫu
npx prisma db push
npx prisma db seed

# 4. Chạy dev server
npm run dev
```

Mở **http://localhost:3000**

### Chạy bản Production (Local)

```bash
npm run check   # TypeScript + ESLint + toàn bộ bộ test Vitest
npm run build   # Build production Next.js 16
npm run start   # Khởi chạy server production tại http://localhost:3000
```

> Nếu `npx prisma db seed` báo lỗi thiếu `tsx`, chạy lại `npm install`.
> Nếu cần khôi phục DB sạch: `npm run db:reset` (xóa DB → tạo lại → seed).

---

## 👤 TÀI KHOẢN DEMO (`prisma/seed.ts` & `prisma/seed-catalog.ts`)

Hệ thống áp dụng mô hình **2 nhóm vai trò** (`ADMIN` và `USER`, đã bỏ hoàn toàn bước nâng cấp Shop). Mọi tài khoản `USER` đều có đầy đủ quyền **mua hàng, đăng bán, quản lý tin đăng, lưu tin, trao đổi thiết bị, trò chuyện 1-1 và đánh giá uy tín**.

### Tài khoản chính (dùng cho demo nhanh)

| Email | Mật khẩu | Vai trò (`role`) | Quyền hạn & Khu vực |
|---|---|---|---|
| `admin@nhom5.vn` | `123456` | `ADMIN` | Quản trị viên toàn sàn - kiểm duyệt tin, xử lý báo cáo, quản trị danh mục/hãng, khóa tài khoản (không mua bán) |
| `mua@nhom5.vn` | `123456` | `USER` | Thành viên (mua, bán, trao đổi, chat, đánh giá) - Phạm Minh Mua (Hà Nội) |
| `an@nhom5.vn` | `123456` | `USER` | Thành viên (mua, bán, trao đổi, chat, đánh giá) - Nguyễn Văn An (Hà Nội) |
| `binh@nhom5.vn` | `123456` | `USER` | Thành viên (mua, bán, trao đổi, chat, đánh giá) - Trần Thị Bình (TP. Hồ Chí Minh) |
| `chi@nhom5.vn` | `123456` | `USER` | Thành viên (mua, bán, trao đổi, chat, đánh giá) - Lê Minh Chi (Đà Nẵng) |

### Tài khoản thành viên mở rộng (phân bổ dữ liệu theo khu vực)

| Email | Mật khẩu | Vai trò (`role`) | Họ tên & Khu vực |
|---|---|---|---|
| `dung@nhom5.vn` | `123456` | `USER` | Hoàng Minh Dũng (Hà Nội) |
| `linh@nhom5.vn` | `123456` | `USER` | Nguyễn Ngọc Linh (TP. Hồ Chí Minh) |
| `tuan@nhom5.vn` | `123456` | `USER` | Đặng Quốc Tuấn (Hải Phòng) |
| `huy@nhom5.vn` | `123456` | `USER` | Vũ Gia Huy (Cần Thơ) |
| `trang@nhom5.vn` | `123456` | `USER` | Phạm Thu Trang (Bình Dương) |
| `khanh@nhom5.vn` | `123456` | `USER` | Trịnh Bảo Khánh (Đà Nẵng) |

> Dữ liệu seed mặc định gồm: **11 người dùng** (`1 ADMIN`, `10 USER`), **5 danh mục**, **16 thương hiệu**, **115 tin đăng** (gồm đầy đủ mẫu `ACTIVE`, `PENDING`, `IN_TRANSACTION`, `HIDDEN`, `REJECTED`, `SOLD`, `EXCHANGED`, trong đó **95 sản phẩm có trên 3 hình ảnh minh họa**), **1 yêu cầu mua**, **1 đề nghị trao đổi (`PENDING`)**, **2 tin đã lưu (`CartItem`)**, **3 giao dịch mẫu (`COMPLETED`, `IN_PROGRESS`, `DISPUTED`)**, **1 hội thoại trò chuyện mẫu**, **2 đánh giá sao mẫu**, **1 báo cáo mẫu**, **2 thông báo** và **1 nhật ký kiểm duyệt mẫu**. Mật khẩu băm `bcryptjs` (cost 10).

---

## 🗂 CẤU TRÚC THƯ MỤC

```text
├─ prisma/
│  ├─ schema.prisma
│  ├─ seed.ts
│  ├─ seed-catalog.ts
│  └─ dev.db
├─ public/
│  ├─ images/
│  └─ uploads/
│     ├─ listings/
│     └─ profiles/
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx, globals.css, icon.svg, not-found.tsx, page.tsx
│  │  ├─ (auth)/, profile/
│  │  ├─ listings/, compare/, saved/, chat/, users/
│  │  ├─ seller/listings/
│  │  ├─ buyer/requests/
│  │  ├─ transactions/
│  │  ├─ exchanges/
│  │  ├─ admin/
│  │  └─ api/**
│  ├─ components/
│  │  ├─ layout/
│  │  └─ ui/
│  ├─ features/
│  │  ├─ auth/
│  │  ├─ catalog/
│  │  ├─ listing/
│  │  ├─ discovery/, cart/, chat/, review/, shop/
│  │  ├─ purchase/, notification/
│  │  ├─ transaction/
│  │  ├─ exchange/
│  │  └─ admin/
│  └─ lib/
│     ├─ prisma.ts
│     ├─ constants.ts
│     ├─ listing-state.ts
│     ├─ auto-moderation.ts
│     ├─ api-response.ts
│     ├─ notifications.ts
│     ├─ audit-log.ts
│     └─ auth.ts
├─ docs/
│  ├─ agile/
│  ├─ diagrams/
│  ├─ specs/
│  ├─ srs/
│  ├─ testing/
│  ├─ ui/
│  ├─ demo-script.md
│  ├─ deployment-guide.md
│  ├─ design-patterns.md
│  ├─ presentation-outline.md
│  └─ product-vision.md
├─ tests/
└─ AGENTS.md
```

---

## 📜 SCRIPTS

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy dev server (`http://localhost:3000`) |
| `npm run build` | Build production Next.js 16 |
| `npm run start` | Chạy bản production đã build (`http://localhost:3000`) |
| `npm run typecheck` | Kiểm tra TypeScript (`tsc --noEmit`) |
| `npm run lint` | Kiểm tra ESLint (`eslint .`) |
| `npm test` | Chạy bộ test Vitest |
| `npm run check` | **typecheck + lint + test** (bắt buộc xanh trước khi commit/PR) |
| `npm run db:push` | Đồng bộ `prisma/schema.prisma` → `prisma/dev.db` |
| `npm run db:seed` | Nạp dữ liệu mẫu idempotent |
| `npm run db:reset` | Xóa DB + tạo lại + seed |
| `npm run db:studio` | Mở Prisma Studio xem dữ liệu 15 bảng |

---
