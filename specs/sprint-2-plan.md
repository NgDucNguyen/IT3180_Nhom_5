# Kế hoạch Phân công Sprint 2 — ElectroSwap C2C (IT3180 Nhóm 5)

> File này dùng chung cho **cả 8 thành viên (TV1–TV8)** và **mọi AI Coding Agent** (Antigravity, Cursor, Copilot, Claude Code...).
> Đọc kèm: [`.specify/memory/constitution.md`](../.specify/memory/constitution.md) · [`AGENTS.md`](../AGENTS.md) · [`specs/traceability-matrix.md`](traceability-matrix.md).

---

## 1. Bảng phân công tổng thể Sprint 2

| TV | Feature | Nhánh Git cá nhân | Trọng tâm Sprint 2 | Spec & Tasks | Phụ thuộc |
|---|---|---|---|---|---|
| **TV1** | `F01` Auth & Hồ sơ | `feat/tv1-sprint2-profile` | `US-F01-04-02` Cập nhật hồ sơ (`PATCH /api/profile` + `/profile`), gắn ID TC vào test | [spec](001-auth/spec.md) · [tasks](001-auth/tasks.md) | — |
| **TV2** | `F02` Danh mục & Nền tảng | `feat/tv2-sprint2-catalog-admin` | `UC-F02-04` Admin thêm/sửa danh mục & hãng, thống nhất cạnh `ACTIVE/HIDDEN → PENDING` trong `listing-state.ts`, gắn ID TC | [spec](002-catalog/spec.md) · [tasks](002-catalog/tasks.md) | `requireAdmin` (TV1) |
| **TV3** | `F03` Đăng tin | `feat/tv3-sprint2-listing-rules` | Áp dụng quy tắc sửa tin `HIDDEN → PENDING` (`AC-F03-03-01-01`), gắn ID TC vào `tests/listing.test.ts` | [spec](003-listing/spec.md) · [tasks](003-listing/tasks.md) | `listing-state.ts` (TV2) |
| **TV4** | `F04` Khám phá & UI Kit | `feat/tv4-sprint2-cart-slots` | Hoàn thiện `US-F04-04-01` (Giỏ quan tâm `CartItem` trên `/listings/[id]`), hỗ trợ tích hợp 3 Action Slots, gắn ID TC | [spec](004-discovery/spec.md) · [tasks](004-discovery/tasks.md) | — |
| **TV5** | `F05` Yêu cầu mua | `feat/tv5-sprint2-purchase` | Toàn bộ `UC-F05-01..03`: API gửi/xem/lọc/hủy yêu cầu mua, UI `/buyer/requests`, `/my-requests`, Action Slot mua, `tests/purchase.test.ts` | [spec](005-purchase/spec.md) · [tasks](005-purchase/tasks.md) | `requireUser` (TV1), `listing-state` (TV2) |
| **TV6** | `F06` Giao dịch | `feat/tv6-sprint2-exchange-txn` | `US-F06-03-03` Mở rộng xác nhận/hủy cho giao dịch `EXCHANGE` (đồng thời 2 tin), hoàn thiện UI `/transactions`, gắn ID TC | [spec](006-transaction/spec.md) · [tasks](006-transaction/tasks.md) | TV5 & TV7 |
| **TV7** | `F07` Trao đổi | `feat/tv7-sprint2-exchange-api` | `UC-F07-02` API gửi/xem/chấp nhận/từ chối/hủy đề nghị trao đổi (khóa 2 tin + auto-reject `PENDING` khác), UI `/exchanges`, `tests/exchange.test.ts` | [spec](007-exchange/spec.md) · [tasks](007-exchange/tasks.md) | `requireUser` (TV1), `listing-state` (TV2) |
| **TV8** | `F08` Báo cáo & Admin | `feat/tv8-sprint2-admin-report` | Toàn bộ `UC-F08-01..04`: API báo cáo, duyệt tin, xử lý báo cáo (`rejectListing`), khóa/mở user, UI `/admin`, `tests/report-admin.test.ts` | [spec](008-admin-report/spec.md) · [tasks](008-admin-report/tasks.md) | `requireAdmin` (TV1), `listing-state` (TV2) |

---

## 2. Quy trình bắt buộc cho từng thành viên

1. **Pull nhánh mới nhất và tách nhánh cá nhân:**
   ```powershell
   git checkout main
   git pull origin main
   git checkout -b feat/tvX-sprint2-<mo-ta>
   ```
2. **Mở AI Coding Agent** (Antigravity, Cursor, Copilot, Claude Code...) và dán **Prompt chuẩn** của mình ở Mục 3 bên dưới.
3. **Trước khi commit & mở PR**, bắt buộc chạy đủ 3 lệnh:
   ```powershell
   npm run check
   npm run build
   node scripts/trace-specs.mjs
   ```
4. **Cập nhật cột Trạng thái** của các `TC-...` đã xong trong `specs/00x-<slug>/spec.md` từ `Planned` → `Pass`, chạy lại `node scripts/trace-specs.mjs`, rồi push nhánh & mở Pull Request (cần ≥ 1 bạn khác approve).

---

## 3. Prompt chuẩn copy-paste cho từng thành viên (dùng được trên mọi Coding Agent)

### TV1 (`F01` — Auth & Hồ sơ)
```text
Đọc .specify/memory/constitution.md, AGENTS.md, specs/001-auth/spec.md và specs/001-auth/tasks.md.
Bạn là TV1, tuyệt đối chỉ sửa các file thuộc phân vùng TV1.
Thực hiện toàn bộ task Sprint 2 trong specs/001-auth/tasks.md (cập nhật hồ sơ US-F01-04-02 và gắn mã TC-... [AC-...] vào tests/auth.test.ts).
Cập nhật trạng thái TC trong specs/001-auth/spec.md sang Pass, chạy npm run check, npm run build và node scripts/trace-specs.mjs.
```

### TV2 (`F02` — Nền tảng & Danh mục)
```text
Đọc .specify/memory/constitution.md, AGENTS.md, specs/002-catalog/spec.md và specs/002-catalog/tasks.md.
Bạn là TV2, tuyệt đối chỉ sửa các file thuộc phân vùng TV2.
Thực hiện toàn bộ task Sprint 2 trong specs/002-catalog/tasks.md (Admin thêm/sửa danh mục & thương hiệu UC-F02-04, đồng bộ listing-state.ts và gắn mã TC-... [AC-...] vào test).
Cập nhật trạng thái TC trong specs/002-catalog/spec.md sang Pass, chạy npm run check và node scripts/trace-specs.mjs.
```

### TV3 (`F03` — Đăng tin & Quản lý tin bán)
```text
Đọc .specify/memory/constitution.md, AGENTS.md, specs/003-listing/spec.md và specs/003-listing/tasks.md.
Bạn là TV3, tuyệt đối chỉ sửa các file thuộc phân vùng TV3.
Thực hiện toàn bộ task Sprint 2 trong specs/003-listing/tasks.md (áp dụng quy tắc sửa tin HIDDEN → PENDING theo AC-F03-03-01-01 và gắn mã TC-... [AC-...] vào tests/listing.test.ts).
Cập nhật trạng thái TC trong specs/003-listing/spec.md sang Pass, chạy npm run check, npm run build và node scripts/trace-specs.mjs.
```

### TV4 (`F04` — Khám phá, Tìm kiếm & UI Kit)
```text
Đọc .specify/memory/constitution.md, AGENTS.md, specs/004-discovery/spec.md và specs/004-discovery/tasks.md.
Bạn là TV4, tuyệt đối chỉ sửa các file thuộc phân vùng TV4.
Thực hiện toàn bộ task Sprint 2 trong specs/004-discovery/tasks.md (hoàn thiện US-F04-04-01 Giỏ quan tâm trên /listings/[id] và gắn mã TC-... [AC-...] vào tests/discovery.test.ts, tests/cart.test.ts).
Cập nhật trạng thái TC trong specs/004-discovery/spec.md sang Pass, chạy npm run check, npm run build và node scripts/trace-specs.mjs.
```

### TV5 (`F05` — Yêu cầu mua)
```text
Đọc .specify/memory/constitution.md, AGENTS.md, specs/005-purchase/spec.md và specs/005-purchase/tasks.md.
Bạn là TV5, tuyệt đối chỉ sửa các file thuộc phân vùng TV5.
Thực hiện toàn bộ task Sprint 2 trong specs/005-purchase/tasks.md (API POST/GET /api/purchase-requests, PATCH cancel, UI /buyer/requests & /my-requests, viết tests/purchase.test.ts đủ 9 TC gắn mã TC-... [AC-...]).
Cập nhật trạng thái TC trong specs/005-purchase/spec.md sang Pass, chạy npm run check, npm run build và node scripts/trace-specs.mjs.
```

### TV6 (`F06` — Xử lý đơn mua & Giao dịch)
```text
Đọc .specify/memory/constitution.md, AGENTS.md, specs/006-transaction/spec.md và specs/006-transaction/tasks.md.
Bạn là TV6, tuyệt đối chỉ sửa các file thuộc phân vùng TV6.
Thực hiện toàn bộ task Sprint 2 trong specs/006-transaction/tasks.md (mở rộng confirm/cancel cho giao dịch EXCHANGE theo US-F06-03-03, hoàn thiện UI /transactions và gắn mã TC-... [AC-...] vào tests/transaction.test.ts).
Cập nhật trạng thái TC trong specs/006-transaction/spec.md sang Pass, chạy npm run check, npm run build và node scripts/trace-specs.mjs.
```

### TV7 (`F07` — Đề nghị Trao đổi)
```text
Đọc .specify/memory/constitution.md, AGENTS.md, specs/007-exchange/spec.md và specs/007-exchange/tasks.md.
Bạn là TV7, tuyệt đối chỉ sửa các file thuộc phân vùng TV7.
Thực hiện toàn bộ task Sprint 2 trong specs/007-exchange/tasks.md (API /api/exchange-offers và accept/reject/cancel khóa đồng thời 2 tin + auto-reject PENDING khác, UI /exchanges, viết test gắn mã TC-... [AC-...] trong tests/exchange.test.ts).
Cập nhật trạng thái TC trong specs/007-exchange/spec.md sang Pass, chạy npm run check, npm run build và node scripts/trace-specs.mjs.
```

### TV8 (`F08` — Báo cáo vi phạm & Admin)
```text
Đọc .specify/memory/constitution.md, AGENTS.md, specs/008-admin-report/spec.md và specs/008-admin-report/tasks.md.
Bạn là TV8, tuyệt đối chỉ sửa các file thuộc phân vùng TV8.
Thực hiện toàn bộ task Sprint 2 trong specs/008-admin-report/tasks.md (API /api/reports và /api/admin/** dùng requireAdmin, UI /admin, viết tests/report-admin.test.ts đủ 11 TC gắn mã TC-... [AC-...]).
Cập nhật trạng thái TC trong specs/008-admin-report/spec.md sang Pass, chạy npm run check, npm run build và node scripts/trace-specs.mjs.
```
