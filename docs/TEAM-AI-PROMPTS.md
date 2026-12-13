# BỘ PROMPT GIAO VIỆC XÂY DỰNG LẠI TÀI LIỆU & HOÀN THIỆN NGHIỆP VỤ (TV1 -> TV8)

> **Hướng dẫn dành cho Trưởng nhóm / 8 Thành viên trước khi dán Prompt cho AI Agent:**
> 1. **Kéo code mới nhất từ `main` trước khi bắt đầu:** `git checkout main` -> `git pull origin main` -> tạo nhánh riêng `docs/tvX-rebuild-docs` (nếu có xử lý luôn lỗi nghiệp vụ trong code thì đặt tên `feat/tvX-docs-and-business-fixes`).
> 2. **Gửi đính kèm đủ 3 tài liệu đầu vào cho AI Agent của bạn:**
>    - File khuôn mẫu: `docs/DOCS-TEMPLATE.md`
>    - **File Quy chuẩn vẽ sơ đồ / biểu đồ chung** (do trưởng nhóm gửi đính kèm riêng)
>    - File luật phân vùng: `AGENTS.md`
> 3. **Thứ tự phối hợp để KHÔNG xung đột Git (Merge Conflict):**
>    - **Bước 1 (Song song - cả 8 TV):** Mỗi thành viên tạo các thư mục `UC-XX` riêng của mình trong `docs/01-phantich/use-cases/` và `docs/03-kiemthu/use-cases/`, đồng thời xử lý các luồng nghiệp vụ chưa tốt trong phạm vi code của mình + chạy `npm run check`.
>    - **Bước 2 (Đóng góp vào file tổng hợp mà không sửa đè nhau):**
>      - Để tránh 8 người cùng sửa file `02-thietke/04-hop-dong-api.md`, TV1, TV3, TV4, TV5, TV6, TV7, TV8 có thể xuất phần hợp đồng API của mình vào ghi chú PR (hoặc tạo file nháp `docs/02-thietke/_api-tvX.md` để **TV2** gộp vào `04-hop-dong-api.md` rồi xóa file nháp).
>      - **TV3 (BA Lead)** tổng hợp `docs/01-phantich/00-phan-tich-chung.md`.
>      - **TV2 (Architect)** tổng hợp `docs/02-thietke/01-kien-truc-he-thong.md`, `02-thiet-ke-csdl.md`, `03-thiet-ke-lop-va-nghiep-vu.md`, `04-hop-dong-api.md`.
>      - **TV4 (UI/UX Lead)** viết hoàn chỉnh `docs/02-thietke/05-thiet-ke-giao-dien.md`.
>      - **TV8 (QA Lead)** tổng hợp `docs/03-kiemthu/00-ke-hoach-kiem-thu.md` (RTM toàn sàn 26 UC).
> 4. **Quy tắc bắt buộc chung cho mọi Prompt:**
>    - Mọi sơ đồ phải vẽ bằng **Mermaid nhúng trực tiếp** vào file `.md`, tuyệt đối tuân thủ **File Quy chuẩn vẽ sơ đồ / biểu đồ chung** đính kèm.
>    - Cấm tuyệt đối sửa file code ngoài vùng sở hữu trong `AGENTS.md` (nếu xử lý luồng nghiệp vụ cần đổi `prisma/schema.prisma` hoặc file của TV khác -> đề xuất rõ trong mục *Assumption/Open Question* và mở Issue cho chủ sở hữu).
>    - Cấm nhắc tên sàn thương mại điện tử bên ngoài, cấm dùng emoji thô thay SVG icon trên UI, cấm `any`, kết thúc phải chạy `npm run check` xanh.

---

## BẢNG PHÂN CÔNG TỔNG QUAN (26 USE CASES & 3 GIAI ĐOẠN)

| TV | Vai trò kép | Mã UC phụ trách | File tổng hợp chủ trì (Mũ 1) |
| :---: | :--- | :--- | :--- |
| **TV1** | PM + Auth & Hồ sơ | `UC-01` .. `UC-04` | Soát nhất quán phạm vi, thuật ngữ & tiến độ 8 TV |
| **TV2** | System / DB Architect + Danh mục | `UC-05` .. `UC-06` | `02-thietke/01..04` (Kiến trúc, CSDL, Lớp, Hợp đồng API) |
| **TV3** | BA Lead + Đăng tin & Quản lý tin | `UC-07` .. `UC-09` | `01-phantich/00-phan-tich-chung.md` (UC tổng thể + State Machine) |
| **TV4** | UI/UX Lead + Khám phá, Lưu tin, Chat, Đánh giá | `UC-10` .. `UC-14` | `02-thietke/05-thiet-ke-giao-dien.md` (UI/UX & Luồng màn hình) |
| **TV5** | Workflow Analyst + Yêu cầu mua & Thông báo | `UC-15` .. `UC-17` | Phần API & Quy tắc Yêu cầu mua / Thông báo |
| **TV6** | Workflow Analyst + Giao dịch 2 chiều | `UC-18` .. `UC-20` | Phần API & Luồng Giao dịch / Xử lý giao dịch treo |
| **TV7** | BA/Designer + Trao đổi thiết bị | `UC-21` .. `UC-22` | Phần API & Sequence khóa đồng thời 2 thiết bị |
| **TV8** | QA/Test Lead + Báo cáo & Admin | `UC-23` .. `UC-26` | `03-kiemthu/00-ke-hoach-kiem-thu.md` (Kế hoạch & RTM 26 UC) |

---

## 1. PROMPT DÀNH CHO TV1 (PM + Auth & Hồ sơ)

> **Copy toàn bộ khối dưới đây và gửi kèm file `docs/DOCS-TEMPLATE.md` + File Quy chuẩn vẽ sơ đồ chung cho AI Agent của TV1:**

````markdown
Bạn là AI Agent hỗ trợ **TV1 (PM / Scrum Master + Chủ sở hữu phân hệ Auth & Hồ sơ)** trong dự án **Elade** (nền tảng C2C mua bán & trao đổi thiết bị điện tử bằng Next.js 16, TypeScript strict, Prisma 6, SQLite).

### 1. Tài liệu đầu vào bắt buộc phải đọc TRƯỚC khi làm việc
1. `AGENTS.md`: tuân thủ nghiêm ngặt vùng sở hữu của TV1 (`src/features/auth/**`, `src/app/api/auth/**`, `src/app/(auth)/**`, `src/app/profile/**`, `src/lib/auth.ts`, `tests/auth.test.ts`). KHÔNG sửa file code ngoài vùng TV1 (nếu cần đổi `prisma/schema.prisma` hoặc `src/lib/constants.ts`, hãy ghi rõ yêu cầu đề xuất mở Issue cho TV2).
2. `docs/DOCS-TEMPLATE.md`: bám sát 100% cấu trúc tiêu đề, bảng biểu và định dạng Markdown của 3 giai đoạn (`01-phantich`, `02-thietke`, `03-kiemthu`).
3. **Tệp Quy chuẩn vẽ sơ đồ / biểu đồ chung được đính kèm cùng prompt này**: MỌI sơ đồ Mermaid bạn tạo ra phải tuân thủ chính xác 100% quy ước ký hiệu, nhãn, mũi tên và bố cục trong tệp quy chuẩn đó.
4. Đọc toàn bộ mã nguồn thực tế trong vùng TV1 trên nhánh `main` để tài liệu khớp 100% với hành vi thực tế (không bịa endpoint hay trường dữ liệu).

### 2. Các luồng nghiệp vụ CHƯA TỐT trong phân hệ TV1 cần bạn phân tích, làm rõ và xử lý
Trước hoặc song song với việc viết tài liệu, hãy rà soát và xử lý dứt điểm các lỗ hổng nghiệp vụ sau trong mã nguồn TV1 (và viết test tương ứng trong `tests/auth.test.ts`):
1. **Đổi mật khẩu (`PATCH /api/auth/password`) chưa vô hiệu hóa phiên cũ trên thiết bị khác:** Hiện tại chỉ xóa cookie trên trình duyệt hiện tại (`clearSessionCookie`), nhưng JWT ký HMAC-SHA256 chưa có cơ chế đối chiếu thời điểm đổi mật khẩu (`iat < passwordChangedAt` hoặc `tokenVersion`), khiến phiên cũ ở thiết bị khác vẫn dùng được tới 7 ngày. Hãy làm rõ phương án xử lý: nếu chưa thêm cột DB ngay thì lập đề xuất rõ gửi TV2 thêm `tokenVersion`/`passwordChangedAt` vào `User` (và ghi rõ trong `Assumption/Open Question` + kiểm tra đối chiếu `updatedAt`/giải pháp trong phạm vi TV1).
2. **Tải ảnh đại diện & ảnh bìa (`POST /api/auth/me/media`) rò rỉ tệp rác và thiếu luồng gỡ ảnh về mặc định:**
   - Khi người dùng tải ảnh mới thành công, tệp ảnh cũ trong `public/uploads/profiles/` chưa được dọn xóa; và nếu bước `prisma.user.update` thất bại (VD: tài khoản vừa bị khóa đồng thời), tệp mới vừa ghi xuống ổ đĩa chưa được `unlink` để rollback! Hãy bổ sung cơ chế dọn tệp an toàn khi lỗi ghi DB và khi thay ảnh mới (chỉ xóa tệp nằm trong `/uploads/profiles/`).
   - Làm rõ và đặc tả đầy đủ luồng gỡ ảnh đại diện / ảnh bìa (`avatarUrl: null` / `coverUrl: null` qua `PATCH /api/auth/me`) để quay về ảnh bìa gradient + avatar chữ cái đầu mặc định.
3. **Tồn dư tên thương hiệu & vai trò cũ trong Auth:**
   - Trong `src/lib/auth.ts`, cookie vẫn đặt tên `electroswap_session`, `ISSUER = "electroswap"`, `AUDIENCE = "electroswap-web"`, và `PUBLIC_USER_SELECT` vẫn còn nối bảng `shop`. Hãy rà soát xem việc đổi tên cookie/issuer có làm hỏng test nào không, thống nhất ghi rõ cơ chế 2 vai trò (`Thành viên: USER / tương thích ngược SELLER` và `Quản trị viên: ADMIN`) bỏ hoàn toàn bước nâng cấp Shop.
4. **Chống dò mật khẩu (Brute-force) & Xử lý tài khoản bị khóa (`LOCKED`) ngay giữa phiên:**
   - Làm rõ và xử lý luồng: khi tài khoản bị Admin khóa (`LOCKED`) trong lúc đang mở phiên, `getCurrentUser()` trả `403 FORBIDDEN` -> cần đảm bảo UI/API xóa cookie hoặc hiện thông báo rõ ràng và điều hướng sạch về `/login`, tránh kẹt vòng lặp lỗi.
   - Bổ sung hoặc làm rõ giới hạn đăng nhập sai liên tiếp / quy chuẩn thông báo lỗi chung (`Email hoặc mật khẩu không đúng`, không để lộ email có tồn tại hay không).

### 3. Sản phẩm tài liệu bắt buộc phải hoàn thành (chuẩn `docs/DOCS-TEMPLATE.md`)
- **Phần 1 - Phân tích (`docs/01-phantich/use-cases/`):** Tạo đầy đủ 4 thư mục và file `dac-ta.md` (đủ 11 mục theo Template 2):
  1. `docs/01-phantich/use-cases/UC-01-dang-ky-tai-khoan/dac-ta.md`
  2. `docs/01-phantich/use-cases/UC-02-dang-nhap-dang-xuat/dac-ta.md`
  3. `docs/01-phantich/use-cases/UC-03-cap-nhat-ho-so-va-anh/dac-ta.md`
  4. `docs/01-phantich/use-cases/UC-04-doi-mat-khau/dac-ta.md`
  - Trong **Mục 11** của mỗi `dac-ta.md`, nhúng trực tiếp các sơ đồ bằng **Mermaid** (không dùng ảnh `.drawio.png`): **Activity Diagram**, **Class Diagram** (mức phân tích), **Sequence Diagram** (đủ luồng chính + ngoại lệ `400/401/403/409`), và **State Machine Diagram** (cho `UC-01`, `UC-02` thể hiện trạng thái phiên & tài khoản `ACTIVE`/`LOCKED`).
- **Phần 2 - Thiết kế (`docs/02-thietke/`):**
  - Tạo file đóng góp `docs/02-thietke/_api-tv1-auth.md` theo đúng khuôn **Template 6 (`04-hop-dong-api.md`)** đặc tả chi tiết 6 endpoint: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/me`, `POST /api/auth/me/media`, `PATCH /api/auth/password` (kèm JSON Request/Response thực tế và bảng mã lỗi) để TV2 gộp sạch vào `04-hop-dong-api.md`.
- **Phần 3 - Kiểm thử (`docs/03-kiemthu/use-cases/`):** Tạo đầy đủ 4 file `test-cases.md` theo đúng **Template 9**, truy vết 100% từ mã `AC-01..AC-04` trong `dac-ta.md` (mỗi dòng 1 TC đơn nguyên, đủ 5 loại `Happy Path / Alternative / Exception / Timeout / Conflict` và bảng biên mật khẩu, email, dung lượng ảnh `<= 5MB`, magic bytes):
  1. `docs/03-kiemthu/use-cases/UC-01-dang-ky-tai-khoan/test-cases.md`
  2. `docs/03-kiemthu/use-cases/UC-02-dang-nhap-dang-xuat/test-cases.md`
  3. `docs/03-kiemthu/use-cases/UC-03-cap-nhat-ho-so-va-anh/test-cases.md`
  4. `docs/03-kiemthu/use-cases/UC-04-doi-mat-khau/test-cases.md`

### 4. Tiêu chuẩn kiểm tra trước khi bàn giao
- Mọi khối `mermaid` phải đúng cú pháp, tuân thủ tệp Quy chuẩn vẽ sơ đồ đính kèm, không lỗi khi render trên GitHub/VS Code.
- Nếu có sửa code/test trong vùng TV1: chạy `npm run check` và báo rõ số lượng test pass + danh sách file đã tạo/sửa + danh sách Issue đề xuất cho TV2 (nếu cần đổi schema).
````

---

## 2. PROMPT DÀNH CHO TV2 (System / DB Architect + Danh mục & Lõi hệ thống)

> **Copy toàn bộ khối dưới đây và gửi kèm file `docs/DOCS-TEMPLATE.md` + File Quy chuẩn vẽ sơ đồ chung cho AI Agent của TV2:**

````markdown
Bạn là AI Agent hỗ trợ **TV2 (System / DB Architect + Chủ sở hữu Base Setup, Schema, State Machine, Auto-Moderation và Danh mục/Thương hiệu)** trong dự án **Elade** (Next.js 16, TypeScript strict, Prisma 6, SQLite).

### 1. Tài liệu đầu vào bắt buộc phải đọc TRƯỚC khi làm việc
1. `AGENTS.md`: tuân thủ nghiêm ngặt vùng sở hữu của TV2 (`prisma/**`, `src/lib/{prisma,constants,api-response,listing-state,auto-moderation,notifications,audit-log}.ts`, `src/features/catalog/**`, `src/app/api/categories/**`, `src/app/api/brands/**`, `tests/listing-state.test.ts`, `tests/api-catalog.test.ts`). KHÔNG sửa code trong vùng UI/feature của TV khác.
2. `docs/DOCS-TEMPLATE.md`: bám sát 100% cấu trúc 3 giai đoạn (`01-phantich`, `02-thietke`, `03-kiemthu`), đặc biệt **Template 3, 4, 5, 6** là các tài liệu thiết kế cốt lõi do TV2 chủ trì.
3. **Tệp Quy chuẩn vẽ sơ đồ / biểu đồ chung được đính kèm cùng prompt này**: MỌI sơ đồ Mermaid (Use Case, State Machine, Activity, Class, Sequence, Component, Deployment, ERD) phải tuân thủ chính xác 100% quy chuẩn đó.
4. Đọc kỹ `prisma/schema.prisma`, toàn bộ `src/lib/*`, `src/features/catalog/*`, và rà soát toàn bộ cây `src/app/api/**` để đảm bảo kiến trúc, ERD và Hợp đồng API phản ánh đúng 100% hiện trạng `main`.

### 2. Các luồng nghiệp vụ CHƯA TỐT trong vùng TV2 cần bạn làm rõ, xử lý và chuẩn hóa
1. **Xung đột cơ chế quản lý Danh mục & Thương hiệu (Admin CRUD vs Thành viên tự nhập khi đăng tin):**
   - Hiện `POST /api/categories` và `POST /api/brands` chỉ cho phép `ADMIN`, nhưng ở luồng đăng tin (TV3) người dùng được tự nhập danh mục/thương hiệu mới (`upsert` thẳng vào bảng `categories`/`brands` với `icon: "📦"`). Điều này dẫn tới nguy cơ sinh danh mục rác, sai chính tả và không có cơ chế quản trị!
   - Hãy làm rõ nghiệp vụ & bổ sung giải pháp chuẩn trong vùng TV2: bổ sung khả năng **Xóa danh mục / thương hiệu chưa có tin đăng** (hoặc gộp danh mục rác sang danh mục chuẩn kèm ghi `AdminAuditLog`), chuẩn hóa validation tên/slug (chặn slug rác, chặn emoji thô trong `icon`), và ban hành quy chuẩn API rõ ràng cho TV3 gọi chung qua service của TV2 thay vì tự `upsert` rời.
2. **Tồn dư bảng `shops` và hằng số Shop trong `prisma/schema.prisma` & `src/lib/constants.ts`:**
   - Hệ thống đã bỏ luồng nâng cấp lên Shop (mô hình 2 vai trò: Thành viên & Quản trị viên), nhưng bảng `shops`, `SHOP_BANNER_THEMES`, `AUDIT_ACTION.VERIFY_SHOP`, `NOTIFICATION_TYPE.SHOP_VERIFICATION_CHANGED` vẫn còn trong schema & constants để giữ tương thích ngược. Hãy ghi rõ chiến lược kiến trúc (giữ tương thích ngược hay tách rõ phần legacy) trong `02-thiet-ke-csdl.md` và cập nhật chú thích rõ ràng trong `constants.ts` / `schema.prisma` để không gây hiểu nhầm cho các thành viên khác.
3. **Lỗ hổng trong Kiểm duyệt tự động (`src/lib/auto-moderation.ts`) và Máy trạng thái (`src/lib/listing-state.ts`):**
   - Với các danh mục có biên độ giá rộng (như `Linh kiện & Phụ kiện`: từ 150.000đ đến 25.000.000đ), quy tắc so sánh `price < categoryAvgPrice * 0.15` hoặc `> categoryAvgPrice * 5` dễ gắn cờ nhầm tin hợp lệ! Hãy rà soát và hiệu chỉnh ngưỡng/điều kiện tính mặt bằng giá (VD: xét theo nhóm danh mục hoặc số lượng mẫu tối thiểu đủ lớn / ngưỡng linh hoạt) và bổ sung test trong `tests/auto-moderation.test.ts` (hoặc `tests/listing-state.test.ts`).
   - Bổ sung đầy đủ hàm chuyển trạng thái cho `Report` (`PENDING -> RESOLVED | DISMISSED`) và `User` (`ACTIVE <-> LOCKED`) vào `src/lib/listing-state.ts` để toàn bộ thực thể có trạng thái trên sàn đều đi qua State Machine tập trung.

### 3. Sản phẩm tài liệu bắt buộc phải hoàn thành (chuẩn `docs/DOCS-TEMPLATE.md`)
- **Phần 1 - Phân tích phân hệ Danh mục (`docs/01-phantich/use-cases/`):** Viết đầy đủ 2 file `dac-ta.md` (đủ 11 mục + Mermaid Activity, Class, Sequence Diagram nhúng trực tiếp):
  1. `docs/01-phantich/use-cases/UC-05-quan-ly-danh-muc-thiet-bi/dac-ta.md`
  2. `docs/01-phantich/use-cases/UC-06-quan-ly-thuong-hieu/dac-ta.md`
- **Phần 2 - Thiết kế Toàn hệ thống (`docs/02-thietke/`) - TV2 CHỦ TRÌ:**
  1. `docs/02-thietke/01-kien-truc-he-thong.md` (theo **Template 3**): Chiến lược, Tech Stack, 6 NFR, Kiến trúc 3-dãy & 8 mô-đun, **Component Diagram (Mermaid)**, **Deployment Diagram (Mermaid)**, Cấu trúc thư mục thực tế.
  2. `docs/02-thietke/02-thiet-ke-csdl.md` (theo **Template 4**): Quy tắc ánh xạ, **ERD 15 bảng (Mermaid `erDiagram`)**, Đặc tả chi tiết từng cột/ràng buộc/khóa chính/khóa ngoại của **đủ 15 bảng** khớp `prisma/schema.prisma`, Kiểm chứng 3NF, Bảng toàn bộ chỉ mục, Thiết kế tầng truy cập Prisma Singleton, Cơ chế bảo vệ đồng thời (`prisma.$transaction`, khóa nguyên tử 2 thiết bị, Optimistic Concurrency `updatedAt`).
  3. `docs/02-thietke/03-thiet-ke-lop-va-nghiep-vu.md` (theo **Template 5**): Nguyên lý OO, Design Patterns, **Class Diagram thiết kế chi tiết (Mermaid `classDiagram`)**, Bảng đặc tả lớp + bất biến `<<invariant>>`, Đặc tả thuật toán lõi (Kiểm duyệt tự động 2 lớp, Khóa đồng thời 2 thiết bị trao đổi, Đối soát giao dịch treo 7 ngày / 72 giờ) kèm sơ đồ Mermaid.
  4. `docs/02-thietke/04-hop-dong-api.md` (theo **Template 6**): Dựng khung chuẩn (Mục 1 Quy ước chung, Mục 2 Bảng tổng hợp toàn bộ ~45 endpoint trong `src/app/api/**`, Mục 4 chi tiết Catalog API, và Mục cuối Danh mục mã lỗi nghiệp vụ) — đồng thời sẵn sàng gộp các file `_api-tv*.md` của 7 thành viên còn lại.
- **Phần 3 - Kiểm thử phân hệ Danh mục (`docs/03-kiemthu/use-cases/`):** Viết đầy đủ 2 file `test-cases.md` theo **Template 9** truy vết từ `AC-05`, `AC-06`:
  1. `docs/03-kiemthu/use-cases/UC-05-quan-ly-danh-muc-thiet-bi/test-cases.md`
  2. `docs/03-kiemthu/use-cases/UC-06-quan-ly-thuong-hieu/test-cases.md`

### 4. Tiêu chuẩn kiểm tra trước khi bàn giao
- Đảm bảo **Component Diagram**, **Deployment Diagram**, **Class Diagram**, **ERD** và **State Machine** trong toàn bộ tài liệu đều nhúng Mermaid trực tiếp, hợp lệ cú pháp và tuân thủ 100% tệp Quy chuẩn vẽ sơ đồ đính kèm.
- Chạy `npm run check` và báo cáo kết quả cùng danh sách toàn bộ file đã tạo/chỉnh sửa.
````

---

## 3. PROMPT DÀNH CHO TV3 (BA Lead + Đăng tin & Quản lý tin bán)

> **Copy toàn bộ khối dưới đây và gửi kèm file `docs/DOCS-TEMPLATE.md` + File Quy chuẩn vẽ sơ đồ chung cho AI Agent của TV3:**

````markdown
Bạn là AI Agent hỗ trợ **TV3 (BA Lead + Chủ sở hữu phân hệ Đăng tin & Quản lý tin bán)** trong dự án **Elade** (Next.js 16, TypeScript strict, Prisma 6, SQLite).

### 1. Tài liệu đầu vào bắt buộc phải đọc TRƯỚC khi làm việc
1. `AGENTS.md`: tuân thủ nghiêm ngặt vùng sở hữu của TV3 (`src/features/listing/**`, `src/app/api/listings/**`, `src/app/listings/create/**`, `src/app/seller/listings/**`, `src/app/my-listings/**`, `tests/listing.test.ts`). KHÔNG sửa file code ngoài vùng TV3 (nếu cần đổi `prisma/schema.prisma` hoặc `src/lib/*`, ghi đề xuất Issue gửi TV2).
2. `docs/DOCS-TEMPLATE.md`: bám sát 100% cấu trúc 3 giai đoạn, đặc biệt **Template 1 (`00-phan-tich-chung.md`)** do TV3 chủ trì và **Template 2 (`dac-ta.md`)**, **Template 9 (`test-cases.md`)**.
3. **Tệp Quy chuẩn vẽ sơ đồ / biểu đồ chung được đính kèm cùng prompt này**: MỌI sơ đồ Mermaid (đặc biệt Use Case Diagram tổng thể toàn sàn, 6 State Machine Diagrams, Activity/Class/Sequence Diagrams của UC-07..09) phải tuân thủ chính xác 100% tệp quy chuẩn đó.
4. Đọc toàn bộ `src/features/listing/**`, `src/app/api/listings/**`, `src/lib/auto-moderation.ts`, `src/lib/listing-state.ts` để đảm bảo phân tích sát thực tế 100%.

### 2. Các luồng nghiệp vụ CHƯA TỐT trong phân hệ TV3 cần bạn làm rõ và xử lý
Hãy rà soát thực tế mã nguồn `src/features/listing/service.ts`, `validation.ts`, `upload.ts`, `ListingForm.tsx` và xử lý các điểm yếu nghiệp vụ sau (kèm test trong `tests/listing.test.ts`):
1. **Bỏ rơi các Yêu cầu mua / Đề nghị trao đổi `PENDING` khi Người bán SỬA hoặc ẨN tin:**
   - Hiện tại trong `editListing()` và `toggleListingVisibility()`, khi tin `ACTIVE` chuyển sang `PENDING` (do sửa giá/mô tả) hoặc `HIDDEN`, các `PurchaseRequest` và `ExchangeOffer` đang `PENDING` của người khác vẫn bị treo nguyên ở `PENDING` mà người mua không hề biết tin đã thay đổi giá/thông số hoặc bị ẩn!
   - Hãy xử lý rõ ràng theo nghiệp vụ an toàn: trong cùng `prisma.$transaction`, khi ẩn tin (`ACTIVE -> HIDDEN`) hoặc sửa nội dung/giá tin (`ACTIVE -> PENDING`), hãy **từ chối tự động các `PurchaseRequest` / `ExchangeOffer` đang `PENDING` liên quan** kèm thông báo cho người gửi (hoặc làm rõ luật chặn sửa giá khi còn đề nghị chờ, nêu rõ trong `BR` và `dac-ta.md`).
2. **Thiếu luồng XÓA tin đăng (`DELETE /api/listings/[id]`) và rò rỉ ảnh upload:**
   - Người bán hiện không thể xóa các tin nháp / chờ duyệt / bị từ chối / đã ẩn (`PENDING`, `REJECTED`, `HIDDEN`) — chỉ có thể ẩn tin. Hãy thiết kế & bổ sung luồng xóa tin hợp lệ (CHỈ cho phép xóa khi không ở `IN_TRANSACTION`, không có `Transaction` lịch sử gắn kèm) và dọn sạch tệp ảnh cũ thuộc `/uploads/listings/` khi xóa tin hoặc khi người bán gỡ ảnh khỏi tin!
3. **Tự nhập Danh mục / Thương hiệu / Tình trạng mới còn tồn tại lỗi nghiệp vụ:**
   - Trong `resolveAndAssertCatalogReferences()` (`src/features/listing/service.ts` dòng 62), khi thành viên tự tạo danh mục mới hệ thống đang gán cứng `icon: "📦"` (emoji thô vi phạm quy chuẩn SVG Icon của dự án!) và cho phép tạo danh mục trùng/rác không giới hạn. Hãy bỏ emoji thô, chuẩn hóa chuỗi nhập (độ dài tối thiểu/tối đa, chống ký tự rác, kiểm tra trùng không phân biệt hoa thường/dấu) và làm rõ quy trình phối hợp với TV2.
   - Làm rõ cách lưu trữ và hiển thị **Tình trạng chi tiết tự nhập** của người bán (vẫn ánh xạ về 4 nhóm chuẩn `NEW | LIKE_NEW | GOOD | FAIR` để lọc, đồng thời lưu mô tả tình trạng chi tiết nhất quán trong `specsJson`).
4. **Tính nhất quán giữa Tạo tin (Auto-Moderation) và Sửa tin (luôn ép về `PENDING`) + Lý do từ chối:**
   - Làm rõ trong đặc tả `UC-07` & `UC-08`: tại sao tạo tin dùng chấm điểm tự động Lớp 1 còn sửa tin đã duyệt phải duyệt lại (chống lách kiểm duyệt "đổi ruột" sau khi đã duyệt); đồng thời ghi nhận đề xuất cho TV2/TV8 về việc lưu/hiển thị lý do bị gắn cờ hoặc từ chối ngay tại màn hình Quản lý tin đăng của người bán.

### 3. Sản phẩm tài liệu bắt buộc phải hoàn thành (chuẩn `docs/DOCS-TEMPLATE.md`)
- **Phần 1A - Tài liệu Phân tích Toàn hệ thống (TV3 CHỦ TRÌ):**
  - `docs/01-phantich/00-phan-tich-chung.md` (theo **Template 1**):
    1. Danh sách 4 Tác nhân chuẩn (Khách vãng lai, Thành viên, Quản trị viên, Hệ thống tự động).
    2. **Use Case Diagram tổng thể toàn sàn (Mermaid)** gom đủ 8 phân hệ (`UC-01` .. `UC-26`) thể hiện rõ quan hệ `<<include>>` / `<<extend>>` + Bảng Danh mục 26 Use Case trỏ đúng link tương đối tới từng `dac-ta.md`.
    3. **Đủ 6 State Machine Diagrams (Mermaid `stateDiagram-v2`)**: `Listing`, `PurchaseRequest`, `ExchangeOffer`, `Transaction`, `Report`, `User` + bảng chuyển trạng thái hợp lệ.
    4. Bộ Quy tắc nghiệp vụ cốt lõi (`BR-01` .. `BR-12`) phủ toàn hệ thống Elade.
- **Phần 1B - Đặc tả 3 Use Case phân hệ Đăng tin (`docs/01-phantich/use-cases/`):** Đủ 11 mục theo **Template 2** + nhúng Mermaid **Activity, Class, Sequence, State Machine Diagram**:
  1. `docs/01-phantich/use-cases/UC-07-dang-tin-thiet-bi/dac-ta.md`
  2. `docs/01-phantich/use-cases/UC-08-sua-va-xoa-tin-dang/dac-ta.md`
  3. `docs/01-phantich/use-cases/UC-09-quan-ly-va-an-hien-tin/dac-ta.md`
- **Phần 2 - Thiết kế (`docs/02-thietke/`):**
  - Tạo file đóng góp `docs/02-thietke/_api-tv3-listing.md` theo **Template 6** đặc tả đầy đủ: `POST /api/listings/upload`, `POST /api/listings`, `GET /api/listings` (nhánh `mine=true`), `PATCH /api/listings/[id]`, `PATCH /api/listings/[id]/hide`, và `DELETE /api/listings/[id]` (nếu bổ sung) để TV2 gộp vào `04-hop-dong-api.md`.
- **Phần 3 - Kiểm thử (`docs/03-kiemthu/use-cases/`):** Đủ 3 file `test-cases.md` theo **Template 9** truy vết 100% từ `AC-07..AC-09` (gồm cả test biên ảnh `<= 5 ảnh`, `<= 5MB`, magic bytes, điểm rủi ro Lớp 1, Optimistic Concurrency `updatedAt` `409`):
  1. `docs/03-kiemthu/use-cases/UC-07-dang-tin-thiet-bi/test-cases.md`
  2. `docs/03-kiemthu/use-cases/UC-08-sua-va-xoa-tin-dang/test-cases.md`
  3. `docs/03-kiemthu/use-cases/UC-09-quan-ly-va-an-hien-tin/test-cases.md`

### 4. Tiêu chuẩn kiểm tra trước khi bàn giao
- Toàn bộ sơ đồ Mermaid tuân thủ 100% tệp Quy chuẩn vẽ sơ đồ đính kèm, render sạch không lỗi.
- Chạy `npm run check` và báo cáo kết quả + các file đã tạo/sửa.
````

---

## 4. PROMPT DÀNH CHO TV4 (UI/UX Lead + Khám phá, So sánh, Tin đã lưu, Hồ sơ công khai, Chat 1-1 & Đánh giá)

> **Copy toàn bộ khối dưới đây và gửi kèm file `docs/DOCS-TEMPLATE.md` + File Quy chuẩn vẽ sơ đồ chung cho AI Agent của TV4:**

````markdown
Bạn là AI Agent hỗ trợ **TV4 (UI/UX Lead + Chủ sở hữu phân hệ Khám phá, So sánh, Tin đã lưu, Hồ sơ công khai, Chat 1-1 & Đánh giá sao)** trong dự án **Elade** (Next.js 16, TypeScript strict, Prisma 6, SQLite).

### 1. Tài liệu đầu vào bắt buộc phải đọc TRƯỚC khi làm việc
1. `AGENTS.md`: tuân thủ nghiêm ngặt vùng sở hữu của TV4 (`src/features/{discovery,cart,chat,review,shop}/**`, `src/components/**`, `src/app/{page,layout,globals.css}`, `src/app/{listings,compare,saved,cart,chat,users}/**`, `src/app/api/{cart,conversations,reviews}/**`, `tests/{discovery,cart,chat,review}.test.ts`). KHÔNG sửa code ngoài vùng TV4.
2. `docs/DOCS-TEMPLATE.md`: bám sát 100% cấu trúc 3 giai đoạn, đặc biệt **Template 7 (`05-thiet-ke-giao-dien.md`)** do TV4 chủ trì và **Template 2**, **Template 9**.
3. **Tệp Quy chuẩn vẽ sơ đồ / biểu đồ chung được đính kèm cùng prompt này**: MỌI sơ đồ Mermaid phải tuân thủ chính xác 100% quy chuẩn đó.
4. Đọc toàn bộ mã nguồn thực tế trong `src/features/{discovery,cart,chat,review}/**` và `src/components/**` trên nhánh `main`.

### 2. Các luồng nghiệp vụ CHƯA TỐT trong phân hệ TV4 cần bạn làm rõ và xử lý
Rà soát trực tiếp mã nguồn hiện tại và xử lý dứt điểm các vấn đề nghiệp vụ sau (kèm test trong `tests/{discovery,cart,chat,review}.test.ts`):
1. **BUG LỚN trong Chat 1-1 (`src/features/chat/service.ts`):**
   - `getConversationMessages()` đang truy vấn `orderBy: { createdAt: "asc" }, take: 150` -> khi 2 người nhắn quá 150 tin, hệ thống chỉ lấy **150 tin CŨ NHẤT** và làm mất sạch các tin nhắn mới nhất! Phải sửa lại lấy `150` tin mới nhất (`orderBy: { createdAt: "desc" }, take: 150` rồi `.reverse()`) hoặc phân trang ngược theo cursor.
   - `getOrCreateConversation()` chưa kiểm tra trạng thái `ACTIVE` của người bán (`status === "LOCKED"`), chưa chặn `ADMIN` mở chat, và cho phép mở chat lên cả tin đang `PENDING` / `REJECTED` / `HIDDEN`! Hãy bổ sung điều kiện kiểm tra quyền & trạng thái hợp lệ.
   - Khi người dùng mở đọc hội thoại (`markConversationRead`), nên đồng bộ cập nhật các thông báo `NEW_CHAT_MESSAGE` tương ứng (`link = /chat?id=...`) hoặc khi có tin nhắn mới gửi tới khi `existingUnread` đã tồn tại thì cập nhật lại nội dung tin mới nhất để người nhận không bị sót thông tin.
2. **BUG THỐNG KÊ trong Đánh giá sao (`src/features/review/service.ts`):**
   - `getUserReviewSummary()` hiện lấy `take: 50` đánh giá rồi tính `averageRating` và `totalCount` trực tiếp trên mảng `rows` tối đa 50 phần tử -> nếu thành viên có trên 50 đánh giá thì điểm trung bình và tổng số đánh giá bị sai! Phải tách riêng `prisma.review.aggregate` / `count` để tính điểm trung bình & tổng số chính xác trên toàn bộ dữ liệu.
   - Làm rõ nghiệp vụ nhãn vai trò đánh giá cho giao dịch **Trao đổi (`EXCHANGE`)** (hiển thị vai trò rõ ràng thay vì chỉ gán cứng `"Từ người mua"` / `"Từ người bán"` gây khó hiểu) và cân nhắc quy định thời hạn gửi đánh giá sau khi `COMPLETED` (ghi rõ trong Business Rules / Assumption).
3. **Đồng bộ thuật ngữ "Tin đã lưu" (`/saved`) thay cho "Giỏ hàng" (`/cart`) & dọn tàn dư `shop`:**
   - Trong `src/features/cart/service.ts`, các thông báo lỗi vẫn ghi `"giỏ hàng của bạn"` và trả về `totalAmount` kiểu giỏ hàng thương mại điện tử. Hãy đồng bộ thông báo lỗi sang `"Tin đã lưu"` (giữ tương thích API `/api/cart` và alias `/cart -> /saved` để không gãy test cũ).
   - Làm rõ tình trạng các route/feature `shop` cũ (`/shops/**`, `/seller/shop`, `/seller/upgrade`) là đường dẫn chuyển hướng / tương thích ngược sang `/users/[id]` sau khi bỏ bước nâng cấp Shop.
4. **Tìm kiếm tiếng Việt không dấu & đồng bộ danh sách So sánh (`/compare`):**
   - Xử lý/làm rõ việc tìm kiếm từ khóa có dấu và không dấu tiếng Việt trên SQLite (`discovery/queries.ts`) và tự động lọc bỏ khỏi `localStorage` so sánh các tin đăng không còn tồn tại hoặc đã bị gỡ.

### 3. Sản phẩm tài liệu bắt buộc phải hoàn thành (chuẩn `docs/DOCS-TEMPLATE.md`)
- **Phần 1 - Phân tích 5 Use Case (`docs/01-phantich/use-cases/`):** Đủ 11 mục theo **Template 2** + nhúng Mermaid **Activity, Class, Sequence** (và **State Machine** với `UC-13` trạng thái tin nhắn đã đọc/chưa đọc, `UC-14` mở khóa quyền đánh giá sau `COMPLETED`):
  1. `docs/01-phantich/use-cases/UC-10-kham-pha-tim-kiem-loc-tin/dac-ta.md`
  2. `docs/01-phantich/use-cases/UC-11-so-sanh-cau-hinh-thiet-bi/dac-ta.md`
  3. `docs/01-phantich/use-cases/UC-12-luu-tin-yeu-thich/dac-ta.md`
  4. `docs/01-phantich/use-cases/UC-13-tro-chuyen-truc-tiep/dac-ta.md`
  5. `docs/01-phantich/use-cases/UC-14-xem-ho-so-cong-khai-va-danh-gia/dac-ta.md`
- **Phần 2A - Thiết kế Giao diện Toàn hệ thống (TV4 CHỦ TRÌ):**
  - `docs/02-thietke/05-thiet-ke-giao-dien.md` (theo **Template 7**): Hệ thống thiết kế Warm Brown + Dark/Light Mode, hệ thống SVG Icon tự vẽ & minh họa UFO trạng thái rỗng, bảng Semantic Tokens đầy đủ, Sitemap toàn bộ trang & Component dùng chung, **Sơ đồ luồng tương tác màn hình bằng Mermaid**, bảng đặc tả từng màn hình trọng tâm và UI/UX Acceptance Checklist.
- **Phần 2B - Đóng góp Hợp đồng API:**
  - Tạo `docs/02-thietke/_api-tv4-discovery-chat-review.md` theo **Template 6** cho các endpoint: `GET /api/listings` (công khai & lọc), `GET /api/listings/[id]`, `GET/POST/DELETE /api/cart`, `DELETE /api/cart/[listingId]`, `GET/POST /api/conversations`, `GET/POST /api/conversations/[id]/messages`, `PATCH /api/conversations/[id]/read`, `GET/POST /api/reviews`.
- **Phần 3 - Kiểm thử (`docs/03-kiemthu/use-cases/`):** Đủ 5 file `test-cases.md` theo **Template 9** truy vết 100% từ `AC-10..AC-14`:
  1. `docs/03-kiemthu/use-cases/UC-10-kham-pha-tim-kiem-loc-tin/test-cases.md`
  2. `docs/03-kiemthu/use-cases/UC-11-so-sanh-cau-hinh-thiet-bi/test-cases.md`
  3. `docs/03-kiemthu/use-cases/UC-12-luu-tin-yeu-thich/test-cases.md`
  4. `docs/03-kiemthu/use-cases/UC-13-tro-chuyen-truc-tiep/test-cases.md`
  5. `docs/03-kiemthu/use-cases/UC-14-xem-ho-so-cong-khai-va-danh-gia/test-cases.md`

### 4. Tiêu chuẩn kiểm tra trước khi bàn giao
- Tuyệt đối không dùng tên sàn thương mại điện tử bên ngoài, không dùng emoji thô thay SVG icon, không dùng dấu `—` trong chuỗi UI.
- Toàn bộ sơ đồ Mermaid đúng cú pháp và tuân thủ tệp Quy chuẩn vẽ sơ đồ đính kèm.
- Chạy `npm run check` (và `npm run build` nếu sửa UI) và báo cáo kết quả chi tiết.
````

---

## 5. PROMPT DÀNH CHO TV5 (Workflow Analyst - Yêu cầu mua & Thông báo)

> **Copy toàn bộ khối dưới đây và gửi kèm file `docs/DOCS-TEMPLATE.md` + File Quy chuẩn vẽ sơ đồ chung cho AI Agent của TV5:**

````markdown
Bạn là AI Agent hỗ trợ **TV5 (Workflow Analyst - Chủ sở hữu phân hệ Yêu cầu mua & Hệ thống Thông báo)** trong dự án **Elade** (Next.js 16, TypeScript strict, Prisma 6, SQLite).

### 1. Tài liệu đầu vào bắt buộc phải đọc TRƯỚC khi làm việc
1. `AGENTS.md`: tuân thủ nghiêm ngặt vùng sở hữu của TV5 (`src/features/purchase/**`, `src/features/notification/**`, `src/app/api/purchase-requests/route.ts`, `src/app/api/purchase-requests/[id]/cancel/**`, `src/app/api/notifications/**`, `src/app/buyer/requests/**`, `src/app/my-requests/**`, `tests/purchase.test.ts`, `tests/notification.test.ts`). KHÔNG sửa file code ngoài vùng TV5.
2. `docs/DOCS-TEMPLATE.md`: bám sát 100% cấu trúc 3 giai đoạn (`Template 2`, `Template 6`, `Template 9`).
3. **Tệp Quy chuẩn vẽ sơ đồ / biểu đồ chung được đính kèm cùng prompt này**: MỌI sơ đồ Mermaid phải tuân thủ chính xác 100% quy chuẩn đó.
4. Đọc toàn bộ `src/features/purchase/**`, `src/features/notification/**` và các route liên quan trên `main`.

### 2. Các luồng nghiệp vụ CHƯA TỐT trong phân hệ TV5 cần bạn làm rõ và xử lý
Rà soát trực tiếp mã nguồn `src/features/purchase/service.ts`, `validation.ts`, `src/features/notification/service.ts` và xử lý các vấn đề sau (kèm test trong `tests/purchase.test.ts`, `tests/notification.test.ts`):
1. **Rủi ro gửi trùng Yêu cầu mua `PENDING` khi bấm đúp (Race Condition) & thiếu chặn `ADMIN` / biên giá vô lý:**
   - Trong `createPurchaseRequest()`, bước kiểm tra `existingPending = tx.purchaseRequest.findFirst(...)` rồi `create(...)` không có khóa chống trùng đồng thời cấp DB -> 2 request song song có thể tạo 2 yêu cầu `PENDING` cùng lúc! Hãy kiểm tra bổ sung khóa/kiểm soát đồng thời (hoặc đề xuất TV2 thêm ràng buộc/xử lý chống race) và đảm bảo chặn tài khoản `ADMIN` gửi yêu cầu mua (`403 FORBIDDEN`) đúng mô hình 2 vai trò mới.
   - Rà soát luật `offeredPrice`: hiện có thể nhập giá trả phá rối (VD: `1.000đ` cho thiết bị `30.000.000đ`). Hãy thiết lập và đặc tả rõ quy tắc biên giá đề nghị hợp lý (VD: `offeredPrice === 0` hiểu là đồng ý giá niêm yết, hoặc nếu tự nhập giá trả thì nằm trong khoảng hợp lệ so với giá niêm yết, VD `>= 10%` giá niêm yết hoặc có cảnh báo rõ).
2. **Yêu cầu mua `PENDING` bị treo vô hạn nếu người bán không phản hồi:**
   - Giao dịch (`Transaction`) đã có cơ chế tự hủy sau 7 ngày, nhưng Yêu cầu mua (`PurchaseRequest PENDING`) chưa có thời hạn tự động hết hạn (TTL)! Nếu người bán không online, yêu cầu mua bị treo mãi ở `PENDING`. Hãy xây dựng hoặc đặc tả rõ cơ chế **tự động hết hạn Yêu cầu mua sau 7 ngày** (lazy reconcile khi gọi `getBuyerPurchaseRequests` / `listPurchaseRequests`, chuyển `PENDING -> CANCELLED` kèm thông báo) hoặc làm rõ chính sách hủy tự động trong đặc tả và code.
3. **Chống spam hủy - gửi lại liên tục & Sửa chuỗi văn bản cũ còn sót chữ "Shop":**
   - Trong `src/features/purchase/service.ts` dòng 85 còn ghi `"Bạn không thể tự gửi yêu cầu mua sản phẩm của Shop mình."` -> sửa thành `"Bạn không thể tự gửi yêu cầu mua thiết bị của chính mình."` và dọn sạch thuật ngữ "Shop" ở các UI/comment thuộc vùng TV5.
   - Xem xét cơ chế hạn chế spam chuông thông báo khi người mua liên tục gửi rồi hủy trên cùng 1 tin đăng.
4. **Hệ thống Thông báo (`src/features/notification/service.ts`) thiếu lọc theo nhóm loại & dọn thông báo cũ:**
   - Hiện `GET /api/notifications` mới chỉ lọc `unreadOnly=true|false`, chưa có lọc theo nhóm nghiệp vụ (`Mua bán`, `Trao đổi`, `Chat`, `Kiểm duyệt`), chưa có hành động xóa thông báo đã đọc và chưa đảm bảo tính tương thích link khi có thông báo lỗi/tin bị gỡ. Hãy bổ sung lọc an toàn hoặc đặc tả rõ hành vi điều hướng của từng trong 18 `NOTIFICATION_TYPE`.

### 3. Sản phẩm tài liệu bắt buộc phải hoàn thành (chuẩn `docs/DOCS-TEMPLATE.md`)
- **Phần 1 - Phân tích 3 Use Case (`docs/01-phantich/use-cases/`):** Đủ 11 mục theo **Template 2** + nhúng Mermaid **Activity, Class, Sequence** (và **State Machine** cho `PurchaseRequest` ở `UC-15`/`UC-16`):
  1. `docs/01-phantich/use-cases/UC-15-gui-yeu-cau-mua/dac-ta.md`
  2. `docs/01-phantich/use-cases/UC-16-xem-va-huy-yeu-cau-mua/dac-ta.md`
  3. `docs/01-phantich/use-cases/UC-17-quan-ly-thong-bao/dac-ta.md`
- **Phần 2 - Thiết kế (`docs/02-thietke/`):**
  - Tạo file đóng góp `docs/02-thietke/_api-tv5-purchase-notification.md` theo **Template 6** đặc tả đầy đủ: `POST /api/purchase-requests`, `GET /api/purchase-requests`, `PATCH /api/purchase-requests/[id]/cancel`, `GET /api/notifications`, `PATCH /api/notifications/[id]/read`, `PATCH /api/notifications/read-all`.
- **Phần 3 - Kiểm thử (`docs/03-kiemthu/use-cases/`):** Đủ 3 file `test-cases.md` theo **Template 9** truy vết 100% từ `AC-15..AC-17` (đặc biệt test hủy chéo lúc người bán vừa chấp nhận `409 CONFLICT`, test gửi trùng `409`, test phân trang + `unreadCount` độc lập trang):
  1. `docs/03-kiemthu/use-cases/UC-15-gui-yeu-cau-mua/test-cases.md`
  2. `docs/03-kiemthu/use-cases/UC-16-xem-va-huy-yeu-cau-mua/test-cases.md`
  3. `docs/03-kiemthu/use-cases/UC-17-quan-ly-thong-bao/test-cases.md`

### 4. Tiêu chuẩn kiểm tra trước khi bàn giao
- Toàn bộ sơ đồ Mermaid đúng cú pháp và tuân thủ 100% tệp Quy chuẩn vẽ sơ đồ đính kèm.
- Chạy `npm run check` và báo cáo kết quả + các file đã tạo/sửa.
````

---

## 6. PROMPT DÀNH CHO TV6 (Workflow Analyst - Xử lý đơn mua & Giao dịch 2 chiều)

> **Copy toàn bộ khối dưới đây và gửi kèm file `docs/DOCS-TEMPLATE.md` + File Quy chuẩn vẽ sơ đồ chung cho AI Agent của TV6:**

````markdown
Bạn là AI Agent hỗ trợ **TV6 (Workflow Analyst - Chủ sở hữu phân hệ Xử lý đơn mua & Giao dịch 2 chiều)** trong dự án **Elade** (Next.js 16, TypeScript strict, Prisma 6, SQLite).

### 1. Tài liệu đầu vào bắt buộc phải đọc TRƯỚC khi làm việc
1. `AGENTS.md`: tuân thủ nghiêm ngặt vùng sở hữu của TV6 (`src/features/transaction/**`, `src/app/api/transactions/**`, `src/app/transactions/**`, `src/app/my-transactions/**`, `src/app/api/purchase-requests/[id]/accept/**`, `src/app/api/purchase-requests/[id]/reject/**`, `tests/transaction.test.ts`). KHÔNG sửa file code ngoài vùng TV6.
2. `docs/DOCS-TEMPLATE.md`: bám sát 100% cấu trúc 3 giai đoạn (`Template 2`, `Template 6`, `Template 9`).
3. **Tệp Quy chuẩn vẽ sơ đồ / biểu đồ chung được đính kèm cùng prompt này**: MỌI sơ đồ Mermaid (đặc biệt **Activity Diagram** luồng giao dịch 2 chiều & xử lý giao dịch treo, **Sequence Diagram**, **State Machine Diagram**, **Class Diagram**) phải tuân thủ chính xác 100% quy chuẩn đó.
4. Đọc toàn bộ `src/features/transaction/**` và `tests/transaction.test.ts` trên `main` (lưu ý: `main` đã bổ sung cơ chế xử lý giao dịch treo 7 ngày tự hủy / 72 giờ tự hoàn tất / nút nhắc đối tác 12 giờ / Admin hủy giao dịch treo).

### 2. Các luồng nghiệp vụ CHƯA TỐT trong phân hệ TV6 cần bạn làm rõ và xử lý
Rà soát trực tiếp `src/features/transaction/service.ts` và `rules.ts` để xử lý dứt điểm các lỗ hổng nghiệp vụ thực tế sau (kèm test trong `tests/transaction.test.ts`):
1. **BUG NGHIỆP VỤ NGHIÊM TRỌNG trong `acceptPurchaseRequest()` (`src/features/transaction/service.ts` dòng 183-200):**
   - Khi người bán chấp nhận 1 `PurchaseRequest`, code hiện tại chỉ từ chối các `PurchaseRequest` cạnh tranh khác trên cùng `listingId`, **NHƯNG QUÊN TỪ CHỐI các `ExchangeOffer` đang `PENDING`** liên quan tới `listingId` đó (cả khi tin đó là `targetListingId` lẫn `offeredListingId`)! Trong khi `acceptExchangeOffer()` của TV7 đã từ chối cả 2 loại.
   - **Bắt buộc sửa ngay trong `acceptPurchaseRequest()`:** bên trong cùng `prisma.$transaction`, tìm và chuyển toàn bộ `ExchangeOffer PENDING` có `targetListingId === req.listingId || offeredListingId === req.listingId` sang `REJECTED` và gửi thông báo `EXCHANGE_OFFER_REJECTED` cho người đề nghị!
2. **Rủi ro bất đối xứng khi Hủy giao dịch sau khi 1 bên đã bấm xác nhận & Thiếu luồng Tranh chấp (Dispute Hold):**
   - Hiện tại nếu Người bán đã giao máy và bấm xác nhận (`sellerConfirmed = true`, bắt đầu đếm ngược 72 giờ), Người mua vẫn có thể đơn phương bấm `Hủy giao dịch` (`IN_PROGRESS -> CANCELLED`) mà không cần nhập lý do hay sự đồng thuận! Ngược lại, nếu 1 bên gian lận bấm xác nhận trước để chờ tự động hoàn tất sau 72h, bên kia lại chưa có nút **"Báo tranh chấp / Đóng băng đếm ngược 72h"** gửi Admin!
   - Hãy làm rõ nghiệp vụ này: bổ sung ít nhất trường **lý do hủy giao dịch** (tùy chọn hoặc bắt buộc khi bên kia đã xác nhận) gửi kèm thông báo cho đối tác, cảnh báo rõ trên UI khi hủy giao dịch đã có 1 bên xác nhận, và đề xuất/đặc tả rõ luồng tranh chấp chuyển Admin (mở Issue cho TV2/TV8 nếu cần thêm trạng thái `DISPUTED` vào schema).
3. **Điểm hạn chế của Lazy Reconciliation (`reconcileExpiredTransactions`) và thiếu lưu lý do kết thúc giao dịch:**
   - Hiện đối soát tự động chỉ chạy khi mở `/transactions` hoặc `/admin`; nếu không ai mở 2 trang này thì tin bị khóa quá 7 ngày vẫn chưa tự mở lại khi người khác xem `/listings/[id]`. Hãy phân tích rõ trong phần Thiết kế & Assumption (và đề xuất gọi đối soát an toàn hoặc lưu cột `resolutionType`: `MUTUAL_CONFIRMED`, `AUTO_COMPLETED`, `USER_CANCELLED`, `AUTO_CANCELLED`, `ADMIN_CANCELLED` gửi TV2).
4. **Cẩn trọng khi sửa `confirmTransaction()` để giữ tương thích toàn bộ 41 test hiện có trong `tests/transaction.test.ts`**, đồng thời bổ sung test mới cho lỗi quên từ chối `ExchangeOffer` cạnh tranh.

### 3. Sản phẩm tài liệu bắt buộc phải hoàn thành (chuẩn `docs/DOCS-TEMPLATE.md`)
- **Phần 1 - Phân tích 3 Use Case (`docs/01-phantich/use-cases/`):** Đủ 11 mục theo **Template 2** + nhúng Mermaid **Activity Diagram** (chi tiết có swimlane Người mua / Người bán / Hệ thống / Admin), **Class Diagram**, **Sequence Diagram**, **State Machine Diagram**:
  1. `docs/01-phantich/use-cases/UC-18-chap-nhan-tu-choi-yeu-cau-mua/dac-ta.md`
  2. `docs/01-phantich/use-cases/UC-19-xac-nhan-hoan-tat-giao-dich-2-chieu/dac-ta.md` *(bao gồm luồng xác nhận 2 chiều, đếm ngược tự hoàn tất 72 giờ & nút Nhắc đối tác giãn cách 12 giờ)*
  3. `docs/01-phantich/use-cases/UC-20-huy-giao-dich-va-xu-ly-treo/dac-ta.md` *(bao gồm luồng hủy giao dịch mở khóa 1 hoặc 2 thiết bị, tự động hủy sau 7 ngày chưa ai xác nhận và phối hợp Admin hủy cưỡng chế)*
- **Phần 2 - Thiết kế (`docs/02-thietke/`):**
  - Tạo file đóng góp `docs/02-thietke/_api-tv6-transaction.md` theo **Template 6** đặc tả đầy đủ: `POST /api/purchase-requests/[id]/accept`, `POST /api/purchase-requests/[id]/reject`, `GET /api/transactions`, `PATCH /api/transactions/[id]/confirm`, `PATCH /api/transactions/[id]/cancel`, `POST /api/transactions/[id]/remind`.
- **Phần 3 - Kiểm thử (`docs/03-kiemthu/use-cases/`):** Đủ 3 file `test-cases.md` theo **Template 9** truy vết 100% từ `AC-18..AC-20` (đủ các biên thời gian `7 ngày`, `72 giờ`, `12 giờ`, xác nhận lặp idempotent, hủy chéo lúc hoàn tất `409`, hoàn tất `PURCHASE -> SOLD` và `EXCHANGE -> EXCHANGED` 2 thiết bị):
  1. `docs/03-kiemthu/use-cases/UC-18-chap-nhan-tu-choi-yeu-cau-mua/test-cases.md`
  2. `docs/03-kiemthu/use-cases/UC-19-xac-nhan-hoan-tat-giao-dich-2-chieu/test-cases.md`
  3. `docs/03-kiemthu/use-cases/UC-20-huy-giao-dich-va-xu-ly-treo/test-cases.md`

### 4. Tiêu chuẩn kiểm tra trước khi bàn giao
- Toàn bộ sơ đồ Mermaid đúng cú pháp và tuân thủ 100% tệp Quy chuẩn vẽ sơ đồ đính kèm.
- Chạy `npm run check` và báo cáo kết quả + các file đã tạo/sửa.
````

---

## 7. PROMPT DÀNH CHO TV7 (BA / Designer - Đề nghị Trao đổi)

> **Copy toàn bộ khối dưới đây và gửi kèm file `docs/DOCS-TEMPLATE.md` + File Quy chuẩn vẽ sơ đồ chung cho AI Agent của TV7:**

````markdown
Bạn là AI Agent hỗ trợ **TV7 (BA / Designer + Chủ sở hữu phân hệ Đề nghị Trao đổi thiết bị)** trong dự án **Elade** (Next.js 16, TypeScript strict, Prisma 6, SQLite).

### 1. Tài liệu đầu vào bắt buộc phải đọc TRƯỚC khi làm việc
1. `AGENTS.md`: tuân thủ nghiêm ngặt vùng sở hữu của TV7 (`src/features/exchange/**`, `src/app/api/exchange-offers/**`, `src/app/exchanges/**`, `src/app/exchange/**`, `tests/exchange.test.ts`). KHÔNG sửa file code ngoài vùng TV7.
2. `docs/DOCS-TEMPLATE.md`: bám sát 100% cấu trúc 3 giai đoạn (`Template 2`, `Template 6`, `Template 9`).
3. **Tệp Quy chuẩn vẽ sơ đồ / biểu đồ chung được đính kèm cùng prompt này**: MỌI sơ đồ Mermaid (đặc biệt **Sequence Diagram** khóa đồng thời 2 thiết bị và từ chối chéo cả 2 loại đơn cạnh tranh, **Activity Diagram**, **Class Diagram**, **State Machine Diagram**) phải tuân thủ chính xác 100% quy chuẩn đó.
4. Đọc toàn bộ `src/features/exchange/**`, `src/app/api/exchange-offers/**` và `tests/exchange.test.ts` trên `main`.

### 2. Các luồng nghiệp vụ CHƯA TỐT trong phân hệ TV7 cần bạn làm rõ và xử lý
Rà soát trực tiếp `src/features/exchange/service.ts`, `validation.ts` và UI `ExchangeOfferModal.tsx` / `ExchangesWorkspace.tsx` để xử lý dứt điểm các vấn đề nghiệp vụ sau (kèm test trong `tests/exchange.test.ts`):
1. **Thông báo (`Notification`) lộ mã kỹ thuật CUID thay vì tên thiết bị (`src/features/exchange/service.ts` dòng 420, 427, 495, 496):**
   - Hiện tại các thông báo từ chối/hủy đang viết: `"Đề nghị ${item.id} bị từ chối..."`, `"Yêu cầu ${item.id} bị từ chối..."`, `"Người nhận đã từ chối đề nghị ${offer.id} của bạn."` -> cực kỳ khó hiểu với người dùng!
   - **Bắt buộc sửa:** truy vấn thêm `title` của thiết bị liên quan để hiển thị tên sản phẩm rõ ràng bằng tiếng Việt tự nhiên trong mọi thông báo.
2. **Tiền bù (`cashTopUp`) mới chỉ hỗ trợ 1 chiều (người đề nghị bù cho người nhận):**
   - Nếu người đề nghị mang máy giá cao hơn đổi máy giá thấp hơn và muốn người nhận bù tiền ngược lại, hiện chưa biểu diễn được hướng bù tiền! Hãy phân tích rõ trong đặc tả (và xử lý hoặc đề xuất TV2 thêm chiều bù tiền / hoặc làm rõ quy ước người đề nghị luôn là bên bù `>= 0` và hướng dẫn trường hợp ngược lại).
3. **Trùng đề nghị ngược chiều `(X <-> Y)` và thiếu giới hạn spam + tự hết hạn `PENDING`:**
   - Hiện `createExchangeOffer()` chỉ kiểm tra trùng cùng chiều `(targetListingId = X, offeredListingId = Y)`, nhưng nếu A gửi đổi `(X lấy Y)` và B cũng gửi đổi `(Y lấy X)` cùng lúc sẽ phát sinh 2 đề nghị `PENDING` ngược chiều dễ gây xung đột! Hãy kiểm tra trùng cả 2 chiều `(X, Y)` và `(Y, X)`.
   - Chưa chặn 1 tài khoản dùng 1 máy `Y` gửi spam quá nhiều đề nghị `PENDING` tới hàng chục người cùng lúc (nên giới hạn số đề nghị `PENDING` tối đa trên 1 `offeredListingId`, VD tối đa 5 hoặc làm rõ quy tắc).
   - Chưa có cơ chế tự động hết hạn cho `ExchangeOffer PENDING` sau 7 ngày không phản hồi (tương tự TV5).
4. **Cần làm rõ điều kiện `allowExchange` của máy đem đổi & nhãn vai trò khi sang `Transaction`:**
   - Làm rõ: máy mục tiêu (`targetListing`) bắt buộc `allowExchange = true`, còn máy đem đổi (`offeredListing`) chỉ cần `ACTIVE` thuộc sở hữu người đề nghị (có nên tự giải thích rõ trong UI & `dac-ta.md` không?).
   - Khi đề nghị được chấp nhận, `Transaction` gán `buyerId = proposerId`, `sellerId = receiverId`: hãy phối hợp ghi rõ ánh xạ vai trò này trong tài liệu để tránh nhầm lẫn với TV6/TV4 khi xác nhận giao dịch & đánh giá.
   - Đảm bảo chặn tài khoản `ADMIN` gửi đề nghị trao đổi (`403 FORBIDDEN`) đúng mô hình 2 vai trò.

### 3. Sản phẩm tài liệu bắt buộc phải hoàn thành (chuẩn `docs/DOCS-TEMPLATE.md`)
- **Phần 1 - Phân tích 2 Use Case (`docs/01-phantich/use-cases/`):** Đủ 11 mục theo **Template 2** + nhúng Mermaid **Activity Diagram**, **Class Diagram**, **Sequence Diagram** (chi tiết transaction khóa 2 máy + từ chối cạnh tranh `ExchangeOffer` & `PurchaseRequest` + Rollback `409`), **State Machine Diagram**:
  1. `docs/01-phantich/use-cases/UC-21-gui-va-huy-de-nghi-trao-doi/dac-ta.md`
  2. `docs/01-phantich/use-cases/UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/dac-ta.md`
- **Phần 2 - Thiết kế (`docs/02-thietke/`):**
  - Tạo file đóng góp `docs/02-thietke/_api-tv7-exchange.md` theo **Template 6** đặc tả đầy đủ: `GET /api/exchange-offers`, `POST /api/exchange-offers`, `POST /api/exchange-offers/[id]/accept`, `POST /api/exchange-offers/[id]/reject`, `POST /api/exchange-offers/[id]/cancel`.
- **Phần 3 - Kiểm thử (`docs/03-kiemthu/use-cases/`):** Đủ 2 file `test-cases.md` theo **Template 9** truy vết 100% từ `AC-21`, `AC-22` (bao gồm concurrency khóa đồng thời 2 máy, rollback khi thông báo lỗi, kiểm tra biên `cashTopUp`, tự đổi máy mình `403`, máy mục tiêu không nhận trao đổi `409`):
  1. `docs/03-kiemthu/use-cases/UC-21-gui-va-huy-de-nghi-trao-doi/test-cases.md`
  2. `docs/03-kiemthu/use-cases/UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/test-cases.md`

### 4. Tiêu chuẩn kiểm tra trước khi bàn giao
- Toàn bộ sơ đồ Mermaid đúng cú pháp và tuân thủ 100% tệp Quy chuẩn vẽ sơ đồ đính kèm.
- Chạy `npm run check` và báo cáo kết quả + các file đã tạo/sửa.
````

---

## 8. PROMPT DÀNH CHO TV8 (QA / Test Lead + Báo cáo vi phạm & Quản trị hệ thống)

> **Copy toàn bộ khối dưới đây và gửi kèm file `docs/DOCS-TEMPLATE.md` + File Quy chuẩn vẽ sơ đồ chung cho AI Agent của TV8:**

````markdown
Bạn là AI Agent hỗ trợ **TV8 (QA / Test Lead + Chủ sở hữu phân hệ Báo cáo vi phạm, Kiểm duyệt & Quản trị `/admin`)** trong dự án **Elade** (Next.js 16, TypeScript strict, Prisma 6, SQLite).

### 1. Tài liệu đầu vào bắt buộc phải đọc TRƯỚC khi làm việc
1. `AGENTS.md`: tuân thủ nghiêm ngặt vùng sở hữu của TV8 (`src/features/report/**`, `src/features/admin/**`, `src/app/api/reports/**`, `src/app/api/admin/**`, `src/app/admin/**`, `tests/README.md`, `tests/report-admin.test.ts`, `tests/three-actors.test.ts`). KHÔNG sửa file code ngoài vùng TV8.
2. `docs/DOCS-TEMPLATE.md`: bám sát 100% cấu trúc 3 giai đoạn, đặc biệt **Template 8 (`00-ke-hoach-kiem-thu.md`)** do TV8 chủ trì và **Template 2**, **Template 6**, **Template 9**.
3. **Tệp Quy chuẩn vẽ sơ đồ / biểu đồ chung được đính kèm cùng prompt này**: MỌI sơ đồ Mermaid phải tuân thủ chính xác 100% quy chuẩn đó.
4. Đọc toàn bộ `src/features/admin/**`, `src/app/api/admin/**`, `src/app/api/reports/**`, `tests/report-admin.test.ts`, `tests/three-actors.test.ts` trên nhánh `main`.

### 2. Các luồng nghiệp vụ CHƯA TỐT trong phân hệ TV8 cần bạn làm rõ và xử lý
Rà soát trực tiếp `src/features/admin/service.ts` và `src/features/admin/components/AdminDashboard.tsx` để xử lý dứt điểm các lỗ hổng nghiệp vụ nghiêm trọng sau (kèm test trong `tests/report-admin.test.ts`):
1. **BUG NGHIỆP VỤ NGHIÊM TRỌNG khi Khóa tài khoản (`updateUserStatusByAdmin` dòng 579):**
   - Hiện tại khi Admin khóa 1 tài khoản lừa đảo (`ACTIVE -> LOCKED`), **toàn bộ tin đăng `ACTIVE` của tài khoản đó vẫn tiếp tục hiển thị công khai trên sàn và nhận đơn mua**, các `PurchaseRequest`/`ExchangeOffer` đang chờ vẫn treo nguyên!
   - **Bắt buộc xử lý trong cùng `prisma.$transaction`:** khi khóa tài khoản (`LOCKED`), tự động chuyển các tin `ACTIVE` của người đó sang `HIDDEN` (hoặc `REJECTED`), từ chối các `PurchaseRequest` / `ExchangeOffer` đang `PENDING` mà người bị khóa tham gia kèm thông báo cho đối tác liên quan, và hiển thị cảnh báo cho Admin nếu tài khoản đó đang có giao dịch `IN_PROGRESS` cần can thiệp ở tab **Giao dịch đang xử lý**.
2. **Bỏ quên đơn chờ & báo cáo liên quan khi Admin gỡ tin vi phạm (`moderateListingByAdmin` & `resolveReportByAdmin`):**
   - Khi Admin từ chối/gỡ một tin `ACTIVE` (`-> REJECTED`), toàn bộ `PurchaseRequest` và `ExchangeOffer` đang `PENDING` trên tin đó vẫn kẹt ở `PENDING` mà người mua không nhận được thông báo -> hãy tự động từ chối và thông báo cho các bên liên quan!
   - Trong `resolveReportByAdmin()`: khi 1 tin có nhiều báo cáo `PENDING` (VD: bị Lớp 2 auto-hold do >= 3 báo cáo) và Admin chọn **Gỡ tin này**, cần đồng thời xử lý gọn các báo cáo `PENDING` khác trên cùng tin đó (hoặc ghi rõ quy tắc) VÀ **gửi thông báo kết quả xử lý về cho người đã báo cáo (`reporterId`)** (`NOTIFICATION_TYPE.REPORT_RESOLVED`).
   - Cho phép Admin gửi kèm **lý do từ chối (`reason`)** ở `PATCH /api/admin/listings/[id]/reject`, ghi vào `AdminAuditLog.reason` và truyền thẳng nội dung lý do vào thông báo gửi chủ tin để họ biết lý do bị từ chối.
3. **Dọn tàn dư luồng Shop trên giao diện `/admin` & bổ sung quản lý Danh mục/Thương hiệu:**
   - Trong `AdminDashboard.tsx`, nhiều nhãn vẫn còn ghi `"Người dùng & Shop"`, `"Chủ Shop"`, `"Xác minh Shop"` dù hệ thống đã thống nhất bỏ luồng Shop (2 nhóm vai trò: `Thành viên` và `Quản trị viên`) và tuyệt đối KHÔNG dùng dấu ngoặc ghi chú tiếng Anh kiểu `(PENDING)` trên UI Admin. Hãy tinh gọn giao diện Admin theo đúng mô hình 2 vai trò!
   - Xem xét bổ sung tab quản trị **Danh mục & Thương hiệu** trong `/admin` gọi API sẵn có của TV2 (`GET/POST/PATCH /api/categories`, `/api/brands`) để Admin thao tác được trực tiếp trên giao diện (nếu không đụng file ngoài vùng TV8).

### 3. Sản phẩm tài liệu bắt buộc phải hoàn thành (chuẩn `docs/DOCS-TEMPLATE.md`)
- **Phần 1 - Phân tích 4 Use Case (`docs/01-phantich/use-cases/`):** Đủ 11 mục theo **Template 2** + nhúng Mermaid **Activity, Class, Sequence, State Machine Diagram**:
  1. `docs/01-phantich/use-cases/UC-23-bao-cao-tin-dang-vi-pham/dac-ta.md` *(bao gồm hậu kiểm Lớp 2 tự đưa tin về `PENDING` khi đủ >= 3 báo cáo độc lập)*
  2. `docs/01-phantich/use-cases/UC-24-kiem-duyet-tin-va-xu-ly-bao-cao/dac-ta.md` *(bao gồm chấm điểm rủi ro & gỡ tin vi phạm)*
  3. `docs/01-phantich/use-cases/UC-25-quan-ly-tai-khoan-va-giao-dich-treo/dac-ta.md` *(bao gồm khóa/mở khóa tài khoản liên hoàn & hủy cưỡng chế giao dịch treo)*
  4. `docs/01-phantich/use-cases/UC-26-xem-thong-ke-va-nhat-ky-kiem-duyet/dac-ta.md`
- **Phần 2 - Thiết kế (`docs/02-thietke/`):**
  - Tạo file đóng góp `docs/02-thietke/_api-tv8-report-admin.md` theo **Template 6** đặc tả đầy đủ: `POST /api/reports`, `GET /api/reports`, `PATCH /api/reports/[id]`, `GET /api/admin/listings`, `PATCH /api/admin/listings/[id]/approve`, `PATCH /api/admin/listings/[id]/reject`, `GET /api/admin/users`, `PATCH /api/admin/users/[id]/status`, `PATCH /api/admin/transactions/[id]/cancel`, `GET /api/admin/stats`, `GET /api/admin/audit-logs`.
- **Phần 3A - Kế hoạch Kiểm thử Tổng thể Toàn hệ thống (TV8 CHỦ TRÌ):**
  - `docs/03-kiemthu/00-ke-hoach-kiem-thu.md` (theo **Template 8**): Chiến lược & nguyên tắc kiểm thử, bảng Phân vùng tương đương (EP) & Giá trị biên (BVA) toàn sàn, 4 cấp độ kiểm thử (Vitest Unit/API, Concurrency, Security/Auth, UI Light/Dark Mode), Bộ dữ liệu kiểm thử chuẩn Seed Data (khớp 5 tài khoản demo sau khi bỏ Shop), **Ma trận truy vết RTM đủ 26 Use Cases (`UC-01` .. `UC-26`)**, Tiêu chí nghiệm thu (Exit Criteria).
- **Phần 3B - Test Cases phân hệ Báo cáo & Admin (`docs/03-kiemthu/use-cases/`):** Đủ 4 file `test-cases.md` theo **Template 9** truy vết 100% từ `AC-23..AC-26`:
  1. `docs/03-kiemthu/use-cases/UC-23-bao-cao-tin-dang-vi-pham/test-cases.md`
  2. `docs/03-kiemthu/use-cases/UC-24-kiem-duyet-tin-va-xu-ly-bao-cao/test-cases.md`
  3. `docs/03-kiemthu/use-cases/UC-25-quan-ly-tai-khoan-va-giao-dich-treo/test-cases.md`
  4. `docs/03-kiemthu/use-cases/UC-26-xem-thong-ke-va-nhat-ky-kiem-duyet/test-cases.md`

### 4. Tiêu chuẩn kiểm tra trước khi bàn giao
- Đảm bảo 0 dấu ngoặc tiếng Anh thừa trên UI Admin, toàn bộ sơ đồ Mermaid đúng cú pháp và tuân thủ 100% tệp Quy chuẩn vẽ sơ đồ đính kèm.
- Chạy `npm run check` (và cập nhật số liệu test thực tế vào `00-ke-hoach-kiem-thu.md`) rồi báo cáo kết quả chi tiết.
````
