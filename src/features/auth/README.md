# Feature: Auth & Hồ sơ cá nhân — **TV1**

**Mũ 1:** PM / Scrum Master · **Mũ 2:** Module Auth

## Phạm vi
- Đăng ký tài khoản (email + mật khẩu), hash `bcryptjs` cost 10
- Đăng nhập / đăng xuất, JWT trong **httpOnly cookie**
- Helper phân quyền server `USER` / `SELLER` / `ADMIN`
- Xem & cập nhật hồ sơ (`fullName`, `phone`, `avatarUrl`)

## API đã triển khai
| Method | Route | Mô tả |
|---|---|---|
| POST | `/api/auth/register` | Đăng ký |
| POST | `/api/auth/login` | Đăng nhập → set cookie |
| POST | `/api/auth/logout` | Xoá cookie |
| GET | `/api/auth/me` | Thông tin user hiện tại |
| PATCH | `/api/auth/me` | Cập nhật hồ sơ của người đang đăng nhập |

## Model liên quan
`User` — xem `docs/diagrams/erd.md`

## File được sửa
`src/features/auth/**`, `src/app/api/auth/**`, `src/app/(auth)/**`,
`src/app/profile/**`, `src/lib/auth.ts`, `src/middleware.ts`

## Lưu ý bảo mật
- **Cấm** lưu token vào localStorage
- Không bao giờ trả `passwordHash` trong response
- Cookie: `httpOnly`, `sameSite: "lax"`, `secure: false` (localhost)
- Dùng `JWT_SECRET` từ `.env`

## Trạng thái triển khai — TV1 Sprint 1–2

Đã có bốn API Auth, PATCH hồ sơ, form `/login`, `/register`, xem/sửa `/profile` và logout.
Xem đặc tả tại `docs/srs/module-tv1-auth.md`, kế hoạch hiện tại `SPRINT-2-PLAN.md`.
Sprint 1 đã merge qua PR #2 vào main; làm việc tiếp trên nhánh riêng, PR đích main khi được yêu cầu.

### Cấu hình local

- Dùng Node 22 (Node 18 không chạy được Next.js của repo).
- `JWT_SECRET` trong `.env` phải ngẫu nhiên và có ít nhất 32 byte;
  không dùng nguyên giá trị mẫu `change-me-in-local-dev`.
- Chạy `npm ci`, `npm run db:generate`, `npm run db:push`, `npm run db:seed`.
- Nếu Prisma báo `Schema engine error` khi file DB chưa tồn tại, tạo file SQLite rỗng
  tại `prisma/dev.db` rồi chạy lại `db:push`; không sửa schema để xử lý lỗi môi trường.
- Kiểm tra: `npm run check`, `npm run build`, `npm run dev`.

### Tích hợp cho các thành viên khác

```ts
import { getCurrentUser, requireUser, requireSeller, requireAdmin } from "@/lib/auth";
import { authErrorResponse } from "@/features/auth/errors";

// Server Component: await getCurrentUser() → user an toàn hoặc null.
// Route Handler: await requireUser(request) / requireAdmin(request).
// Bọc bằng try/catch; return authErrorResponse(error) để giữ đúng 401/403.
```

Helper đọc lại role/status từ DB; tài khoản LOCKED ném AuthError 403.
Không có/sai/hết hạn phiên: getCurrentUser trả null, requireUser ném 401.
Không nhận userId/role từ body để thay thế các helper này.
Navbar đã dùng GET `/api/auth/me` qua AppSessionProvider; ProfileForm phát notifyAuthChanged
sau khi lưu để cập nhật tên và thông tin phiên trên UI. PATCH chỉ nhận fullName/phone/avatarUrl.
Ảnh đại diện nhận đường dẫn nội bộ bắt đầu bằng `/` hoặc URL HTTP(S).
Payload có email/role/status/id/shop trả `400` và giữ nguyên hồ sơ.
Proxy redirect toàn cục cần chốt ownership theo Next.js 16; xác thực và quyền luôn kiểm tra
trong route/service. Thu hồi JWT từng phiên chưa nằm trong bản này.


### Kiểm thử Chrome tùy chọn

Kịch bản `tests/auth-browser.mjs` dùng Chrome và driver Playwright cài ngoài repo,
không sửa package.json/lockfile. Cần Python 3 để dọn đúng tài khoản test trong SQLite local.
Chỉ chạy trên DB demo local `prisma/dev.db`, không dùng DB của môi trường khác.

```bash
# Terminal 1 (Node 22)
npm run dev -- --hostname 127.0.0.1 --port 3180

# Terminal 2: công cụ test tách biệt
npm install --prefix /tmp/it3180-browser playwright-core --no-package-lock
PLAYWRIGHT_MODULE=/tmp/it3180-browser/node_modules/playwright-core/index.mjs node tests/auth-browser.mjs
```

Có thể đặt CHROME_PATH, AUTH_BASE_URL và AUTH_EVIDENCE_DIR khi cần.
Script kiểm tra đăng ký/phone, cookie httpOnly, reload, logout, redirect profile,
đăng nhập sai/đúng, mobile 375px và cảnh báo hydration. Tài khoản test được dọn trong finally.
Ảnh minh chứng đã lưu trong `evidence/` để review PR.


### Kiểm thử và DB local

Schema hiện có Shop/CartItem: sau khi cập nhật main cần sinh Prisma Client và đồng bộ DB.
Sao lưu DB trước khi db:push/seed; không dùng db:reset nếu cần giữ dữ liệu đang có.
Test catalog/discovery yêu cầu đúng dữ liệu seed. DB local có danh mục hoặc hãng tự tạo
có thể làm các assertion đếm bản ghi fail; nên chạy npm run check trên DB kiểm thử riêng
qua DATABASE_URL, không xóa dữ liệu cá nhân để làm test xanh.

Các file chung AGENTS.md và README gốc còn mô tả develop: owner cần đồng bộ riêng.
TV1 không sửa các file chung hoặc nhánh PR của thành viên khác trong thay đổi này.
