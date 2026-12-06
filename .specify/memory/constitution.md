# ElectroSwap C2C (IT3180 Nhóm 5) Constitution

Hiến pháp kỹ thuật và quy trình làm việc **Spec-Driven Development (SDD)** cho dự án **Electronics Trading & Exchange Marketplace** (học phần IT3180 — Nhập môn Công nghệ phần mềm, Nhóm 5). Mọi AI Agent (Antigravity, Cursor, Copilot, Claude Code...) và 8 thành viên (TV1–TV8) bắt buộc tuân thủ trước khi viết bất kỳ dòng code hoặc test nào.

## Core Principles

### I. Spec-First & Functional Hierarchy (NON-NEGOTIABLE)
Mọi tính năng đều phải được đặc tả trước trong `specs/<id>-<slug>/spec.md` theo cấu trúc phân cấp **5 tầng định danh duy nhất**:

| Tầng | Định dạng ID | Ví dụ |
|---|---|---|
| **Feature (Chức năng)** | `Fxx` (`F01`–`F08`) | `F01` — Xác thực & Hồ sơ người dùng |
| **Use Case** | `UC-Fxx-yy` | `UC-F01-01` — Đăng ký tài khoản |
| **User Story** | `US-Fxx-yy-zz` | `US-F01-01-01` — Khách đăng ký bằng email và mật khẩu |
| **Acceptance Criteria** | `AC-Fxx-yy-zz-nn` | `AC-Fxx-yy-zz-nn` → `AC-F01-01-01-01` |
| **Test Case** | `TC-Fxx-yy-zz-nn-k` | `TC-F01-01-01-01-1` — Happy path đăng ký hợp lệ |

Quy tắc bắt buộc:
- Mỗi **Feature (`Fxx`)** chứa 1..n **Use Case (`UC-Fxx-yy`)**.
- Mỗi **Use Case** chứa 1..n **User Story (`US-Fxx-yy-zz`)** kèm luồng chính & luồng ngoại lệ.
- Mỗi **User Story** gắn với 1..n **Acceptance Criteria (`AC-Fxx-yy-zz-nn`)** kiểm chứng được (Given/When/Then).
- Mỗi **Acceptance Criteria** sinh ra ít nhất 1 **Test Case (`TC-Fxx-yy-zz-nn-k`)** tương ứng (ưu tiên đủ Happy path + Negative/Edge case).
- Không được implement chức năng mới hoặc sửa nghiệp vụ khi chưa cập nhật Spec và ID tương ứng.

### II. Bidirectional Traceability (Truy xuất 2 chiều AC ↔ TC)
- Mọi Test Case trong tài liệu (`specs/<id>-<slug>/spec.md`) phải ánh xạ rõ ràng về `AC`, `US`, `UC`, `F` và đường dẫn file test (`tests/*.test.ts`).
- Khi viết test tự động bằng Vitest, tên `describe` / `it` **khuyến nghị bắt buộc** gắn mã định danh:
  `it("TC-F01-01-01-01-1 [AC-F01-01-01-01]: mô tả ngắn", ...)`
- Toàn nhóm duy trì bảng truy vết tổng hợp `specs/traceability-matrix.md` được sinh tự động bằng script `scripts/trace-specs.mjs` để giảng viên và QA (TV8) có thể truy xuất ngay danh sách `F → UC → US → AC → TC` bất kỳ lúc nào.

### III. Strict Module Ownership (Phân vùng 8 thành viên)
Tuân thủ tuyệt đối bảng phân vùng sở hữu trong `AGENTS.md`:
- **F01 (`001-auth`) — TV1**: Auth & Hồ sơ (`src/features/auth/**`, `src/app/api/auth/**`, `src/app/(auth)/**`, `src/app/profile/**`, `src/lib/auth.ts`, `src/middleware.ts`, `tests/auth.test.ts`).
- **F02 (`002-catalog`) — TV2**: Base Setup & Danh mục (`prisma/**`, `src/lib/prisma.ts`, `constants.ts`, `api-response.ts`, `listing-state.ts`, `src/features/catalog/**`, `src/app/api/categories/**`, `src/app/api/brands/**`, `tests/listing-state.test.ts`, `tests/api-catalog.test.ts`, `AGENTS.md`).
- **F03 (`003-listing`) — TV3**: Đăng tin & Quản lý tin bán (`src/features/listing/**`, `src/app/api/listings/**`, `src/app/listings/create/**`, `src/app/seller/listings/**`, `src/app/my-listings/**`, `tests/listing.test.ts`).
- **F04 (`004-discovery`) — TV4**: Khám phá, Tìm kiếm & Lọc (`src/features/discovery/**`, `src/components/layout/**`, `src/components/ui/**`, `src/app/page.tsx`, `src/app/listings/**`, `src/app/layout.tsx`, `src/app/globals.css`, `tests/discovery.test.ts`).
- **F05 (`005-purchase`) — TV5**: Yêu cầu mua phía người mua (`src/features/purchase/**`, `src/app/api/purchase-requests/route.ts`, `src/app/api/purchase-requests/[id]/cancel/**`, `src/app/buyer/requests/**`, `src/app/my-requests/**`, `tests/purchase.test.ts`).
- **F06 (`006-transaction`) — TV6**: Xử lý đơn mua & Lịch sử giao dịch (`src/features/transaction/**`, `src/app/api/transactions/**`, `src/app/transactions/**`, `src/app/my-transactions/**`, `src/app/api/purchase-requests/[id]/accept/**`, `src/app/api/purchase-requests/[id]/reject/**`, `tests/transaction.test.ts`).
- **F07 (`007-exchange`) — TV7**: Đề nghị Trao đổi (`src/features/exchange/**`, `src/app/api/exchange-offers/**`, `src/app/exchanges/**`, `src/app/exchange/**`, `tests/exchange.test.ts`).
- **F08 (`008-admin-report`) — TV8**: Báo cáo vi phạm & Admin (`src/features/report/**`, `src/features/admin/**`, `src/app/api/reports/**`, `src/app/api/admin/**`, `src/app/admin/**`, `tests/report-admin.test.ts`).

AI Agent **tuyệt đối không sửa code ngoài vùng** của thành viên đang làm việc; cần thay đổi ở vùng khác phải dừng lại và báo chủ sở hữu.

### IV. Technical Stack & Security Guardrails
- **Stack cố định**: Next.js 16 (App Router, Server Components mặc định), TypeScript `strict: true` (cấm `any`, `@ts-ignore`), Tailwind CSS v4, Prisma 6 + SQLite (`prisma/dev.db`), JWT trong `httpOnly` cookie, `bcryptjs` cost 10, Vitest.
- **Prisma**: Chỉ dùng singleton `import { prisma } from "@/lib/prisma"`. Cấm `new PrismaClient()`, cấm `$queryRaw`/`$executeRaw`, luôn `select` tường minh, tuyệt đối không lộ `passwordHash`.
- **API Contract**: Mọi route handler trả `{ data: ... }` hoặc `{ error: { code, message } }` thông qua helper trong `src/lib/api-response.ts`.
- **State Machine**: Không hardcode chuỗi trạng thái; dùng `src/lib/constants.ts` và `src/lib/listing-state.ts`. Mọi thao tác khóa tin/giao dịch chạy trong `prisma.$transaction`.
- **Out of Scope (cấm tự thêm)**: Thanh toán online, vận chuyển, ký quỹ, chat, đánh giá/rating, đấu giá, AI gợi ý, CI/CD, deploy cloud.

### V. Verification & Quality Gate
- Mọi task kết thúc bắt buộc chạy `npm run check` (typecheck + Vitest) và `npm run build` (nếu có UI/route mới).
- Chạy `node scripts/trace-specs.mjs` để cập nhật `specs/traceability-matrix.md` và xác nhận không có `AC` nào bị bỏ sót `TC`.

## Development Workflow (Spec Kit)

Quy trình chuẩn cho từng thành viên khi phát triển chức năng trong Sprint:
1. `/speckit-constitution` — Rà soát hiến pháp chung (chỉ cập nhật khi cả nhóm thống nhất).
2. `/speckit-specify` — Tạo/cập nhật `specs/00x-<slug>/spec.md` đầy đủ `F → UC → US → AC → TC`.
3. `/speckit-clarify` *(tùy chọn)* — Làm rõ edge case & luồng ngoại lệ.
4. `/speckit-plan` — Lập kế hoạch kỹ thuật bám theo Next.js 16 + Prisma + phân vùng sở hữu.
5. `/speckit-tasks` — Sinh danh sách task có gắn ID `US`/`AC`/`TC`.
6. `/speckit-implement` — Viết code + test Vitest gắn ID `TC-... [AC-...]`, chạy `npm run check` và `node scripts/trace-specs.mjs`.

## Governance
- Hiến pháp này đồng bộ với `AGENTS.md`. Mọi sửa đổi ảnh hưởng phân vùng hoặc schema DB phải có sự đồng ý của TV1 (PM) và TV2 (Architect).
- Pull Request vào `develop` / `main` phải có mô tả kèm mã `F`/`UC`/`US`/`AC`/`TC` liên quan và kết quả `npm run check` xanh.

**Version**: 1.0.0 | **Ratified**: 2026-11-30 | **Last Amended**: 2026-11-30
