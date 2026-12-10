# Sơ đồ Triển khai (Deployment Diagram) — ElectroSwap C2C

> **Tác giả:** TV2 — System / DB Architect · **Cập nhật:** Sprint 2 / Final
> **Phạm vi vận hành:** Chạy **100% trên máy local** (Local Workstation), không dùng Cloud/Docker/DB server ngoài.

---

## 1. SƠ ĐỒ TRIỂN KHAI (DEPLOYMENT DIAGRAM)

### Hình 1.1 — Sơ đồ Triển khai trên Máy trạm Local (Local Workstation)

```mermaid
flowchart LR
    subgraph Workstation["<<device>> Local Workstation (Windows / macOS / Linux)"]
        subgraph Browser["<<executionEnvironment>> Web Browser"]
            FE["<<artifact>> Next.js Client Bundle (React 19 + Tailwind CSS v4)"]
            SessionBus["<<artifact>> AppSessionProvider & CustomEvents (auth/cart)"]
        end

        subgraph NodeRuntime["<<executionEnvironment>> Node.js Runtime (Port 3000)"]
            NextServer["<<artifact>> Next.js 16 App Router Server (21 Pages + 46 APIs)"]
            SecLayer["<<artifact>> Auth & Security Layer (JWT HS256 + assertSameOrigin + bcryptjs)"]
            PrismaEngine["<<artifact>> Prisma Client 6 Singleton (serverExternalPackages)"]
        end

        subgraph LocalFS["<<device>> Local File System"]
            SQLiteDB["<<artifact>> prisma/dev.db (SQLite 3 - 10 bảng)"]
            StaticAssets["<<artifact>> public/images/* (12 ảnh thiết bị mẫu)"]
        end
    end

    FE -- "HTTP localhost:3000 (HTML SSR + JSON)" --> NextServer
    SessionBus -- "HTTP localhost:3000 (JWT httpOnly Cookie)" --> NextServer
    FE -- "HTTP GET /images/*" --> StaticAssets
    NextServer --> SecLayer
    NextServer --> PrismaEngine
    SecLayer --> PrismaEngine
    PrismaEngine -- "SQLite File I/O (DATABASE_URL)" --> SQLiteDB
```

*Diễn giải:* Toàn bộ hệ thống ElectroSwap C2C đóng gói gọn trong một tiến trình **Node.js (Next.js 16)** phục vụ đồng thời tầng giao diện (SSR + Client Bundle) và 46 API Route Handlers tại cổng `3000`, kết nối trực tiếp file cơ sở dữ liệu nhúng `prisma/dev.db` thông qua `Prisma Client` singleton.

---

## 2. CẤU HÌNH BIẾN MÔI TRƯỜNG (`.env`)

File mẫu cấu hình được cung cấp tại [`.env.example`](../../.env.example). **Tuyệt đối không commit file `.env` thật lên Git.**

| Biến môi trường | Giá trị mẫu | Bắt buộc | Nơi sử dụng & Vai trò |
|---|---|---|---|
| `DATABASE_URL` | `"file:./dev.db"` | Có | `prisma/schema.prisma` — Trỏ đường dẫn file SQLite nội bộ tại `prisma/dev.db` |
| `JWT_SECRET` | Chuỗi ngẫu nhiên **≥ 32 byte UTF-8** | Có | `src/lib/auth.ts` (dòng 25–31) — Ký và xác thực JWT `HS256`; ném lỗi ngay nếu thiếu hoặc ngắn hơn 32 byte |
| `NODE_ENV` | `"development"` \| `"production"` | Tự động | `src/lib/prisma.ts` (cache singleton & log `warn/error`), `src/lib/auth.ts` (bật cờ cookie `Secure` khi `production`) |

> **Lưu ý kiểm thử:** Trong môi trường chạy `npm run dev` hoặc `npm test` local, `JWT_SECRET` trong `.env` phải có tối thiểu 32 ký tự (ví dụ sinh bằng Node.js: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).

---

## 3. BẢNG CỔNG MẠNG & TÀI NGUYÊN HỆ THỐNG

| Thành phần | Cổng / Đường dẫn | Giao thức | Ghi chú vận hành |
|---|---|---|---|
| **Next.js App Server (`dev` / `start`)** | `http://localhost:3000` | HTTP/1.1 | Phục vụ cả 21 trang UI (`src/app/**/page.tsx`) và 46 API endpoints (`src/app/api/**`) |
| **Prisma Studio (Tùy chọn DB UI)** | `http://localhost:5555` | HTTP | Chạy bằng `npm run db:studio` để kiểm tra dữ liệu 10 bảng |
| **SQLite Database File** | `prisma/dev.db` | File I/O | Tạo bằng `npx prisma db push`, nạp dữ liệu mẫu bằng `npx prisma db seed` |
| **Ảnh sản phẩm tĩnh** | `public/images/*` | Static HTTP | Gồm 11 ảnh thiết bị seed và 1 ảnh mặc định `placeholder-device.svg` |
| **Server External Packages** | `next.config.ts` | Node Native | Khai báo `serverExternalPackages: ["@prisma/client", "bcryptjs"]` để không bundle nhầm vào edge/client |

---

## 4. RANH GIỚI BẢO MẬT (SECURITY BOUNDARIES)

| Lớp bảo vệ | Cơ chế triển khai thực tế | Vị trí mã nguồn |
|---|---|---|
| **Phiên đăng nhập (Session Cookie)** | JWT `HS256` ký HMAC-SHA256, so sánh chữ ký chống timing attack bằng `timingSafeEqual`; lưu trong cookie `electroswap_session` với `httpOnly: true`, `sameSite: "lax"`, `maxAge: 7 ngày`, header `Cache-Control: no-store` | `src/lib/auth.ts` (dòng 8–93) |
| **Chống đánh cắp token & CSRF** | Cấm tuyệt đối lưu token ở `localStorage`; mọi route ghi (`POST` / `PATCH` / `DELETE`) kiểm tra `assertSameOrigin(request)` đối chiếu `Origin` với `Host` và chặn `Sec-Fetch-Site: cross-site` | `src/features/auth/validation.ts` (dòng 35–45) |
| **Mã hóa mật khẩu** | Băm mật khẩu bằng `bcryptjs` với `cost = 10`; không bao giờ trả `passwordHash` qua API nhờ `PUBLIC_USER_SELECT` và các `select` tường minh | `src/features/auth/`, `src/lib/auth.ts` (dòng 13–23) |
| **Kiểm soát truy cập (RBAC)** | 3 hàm guard: `requireUser` (`USER`/`SELLER`/`ADMIN`), `requireSeller` (`SELLER`), `requireAdmin` (`ADMIN`); mỗi request đều đọc lại `user.status` từ DB để chặn tài khoản `LOCKED` ngay lập tức | `src/lib/auth.ts` (dòng 95–133) |
| **Toàn vẹn dữ liệu giao dịch** | Mọi thao tác chấp nhận đơn mua/trao đổi, xác nhận 2 chiều hoặc xử lý báo cáo kèm gỡ tin đều bọc trong `prisma.$transaction` chống double-booking | `src/features/transaction/service.ts`, `src/features/exchange/service.ts`, `src/features/admin/service.ts` |
