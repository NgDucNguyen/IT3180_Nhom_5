# PHÂN CÔNG CÔNG VIỆC SPRINT 2 — NHÓM 5 (IT3180)

> **Mục tiêu Sprint 2:** Hoàn thiện toàn bộ luồng nghiệp vụ chính (Yêu cầu mua, Trao đổi, Giao dịch, Báo cáo & Admin, cập nhật hồ sơ, quản lý danh mục) theo chuẩn **Spec-Driven Development** (`F → UC → US → AC → TC`) và đảm bảo **100% AC có TC xanh**.

---

## 1. Bảng chia việc cho 8 thành viên

| Thành viên | Chức năng | Việc cần làm trong Sprint 2 | Nhánh Git | Tài liệu làm việc |
|---|---|---|---|---|
| **TV1** | **F01** — Auth & Hồ sơ | Thêm chức năng **cập nhật hồ sơ cá nhân** (`fullName`, `phone`, `avatarUrl`) ở `/profile` + API; gắn mã `TC` vào `tests/auth.test.ts`. | `feat/tv1-sprint2-profile` | [Spec](specs/001-auth/spec.md) · [Tasks](specs/001-auth/tasks.md) |
| **TV2** | **F02** — Nền tảng & Danh mục | Thêm API **Admin thêm/sửa danh mục & thương hiệu** (`requireAdmin`); bổ sung cạnh `ACTIVE/HIDDEN → PENDING` trong `listing-state.ts`; gắn mã `TC` vào test. | `feat/tv2-sprint2-catalog-admin` | [Spec](specs/002-catalog/spec.md) · [Tasks](specs/002-catalog/tasks.md) |
| **TV3** | **F03** — Đăng tin | Áp dụng quy tắc **sửa tin đang `HIDDEN` cũng chuyển về `PENDING` duyệt lại** (chống lách kiểm duyệt); bổ sung test và gắn mã `TC` vào `tests/listing.test.ts`. | `feat/tv3-sprint2-listing-rules` | [Spec](specs/003-listing/spec.md) · [Tasks](specs/003-listing/tasks.md) |
| **TV4** | **F04** — Khám phá & UI Kit | Hoàn thiện UX nút **Lưu vào giỏ quan tâm (`CartItem`)** trên `/listings/[id]`, hỗ trợ gắn 3 Action Slots cho TV5/TV7/TV8; gắn mã `TC` vào `tests/discovery.test.ts` & `tests/cart.test.ts`. | `feat/tv4-sprint2-cart-slots` | [Spec](specs/004-discovery/spec.md) · [Tasks](specs/004-discovery/tasks.md) |
| **TV5** | **F05** — Yêu cầu mua | Xây dựng trọn bộ **Yêu cầu mua**: API gửi (giá niêm yết `0` hoặc thương lượng), xem/lọc + phân trang, hủy yêu cầu `PENDING`; UI `/buyer/requests` (`/my-requests`) + modal mua; viết `tests/purchase.test.ts` (9 TC). | `feat/tv5-sprint2-purchase` | [Spec](specs/005-purchase/spec.md) · [Tasks](specs/005-purchase/tasks.md) |
| **TV6** | **F06** — Xử lý đơn & Giao dịch | Mở rộng **xác nhận & hủy cho giao dịch `EXCHANGE`** (đồng thời đổi trạng thái cả 2 thiết bị sang `EXCHANGED` hoặc mở khóa về `ACTIVE`); hoàn thiện UI `/transactions`; gắn mã `TC` vào `tests/transaction.test.ts`. | `feat/tv6-sprint2-exchange-txn` | [Spec](specs/006-transaction/spec.md) · [Tasks](specs/006-transaction/tasks.md) |
| **TV7** | **F07** — Đề nghị Trao đổi | Xây dựng trọn bộ API **Đề nghị Trao đổi** (gửi, xem, chấp nhận khóa đồng thời 2 thiết bị + tự từ chối các đề nghị/yêu cầu `PENDING` khác, từ chối, hủy); UI `/exchanges`; bổ sung test tích hợp trong `tests/exchange.test.ts`. | `feat/tv7-sprint2-exchange-api` | [Spec](specs/007-exchange/spec.md) · [Tasks](specs/007-exchange/tasks.md) |
| **TV8** | **F08** — Báo cáo & Admin | Xây dựng trọn bộ **Báo cáo vi phạm & Admin**: API báo cáo (chặn tự báo cáo & spam), duyệt/từ chối tin, xử lý báo cáo (kèm tùy chọn gỡ tin `rejectListing`), khóa/mở user thường; UI `/admin`; viết `tests/report-admin.test.ts` (11 TC) + `docs/srs/test-plan.md`. | `feat/tv8-sprint2-admin-report` | [Spec](specs/008-admin-report/spec.md) · [Tasks](specs/008-admin-report/tasks.md) |

---

## 2. Thứ tự phối hợp giữa các thành viên

1. **Làm song song ngay từ đầu:** TV1, TV2, TV4, TV5, TV7, TV8 đều có thể bắt đầu ngay vì `requireUser`/`requireAdmin` (TV1) và `listing-state.ts` (TV2) đã có sẵn từ Sprint 1.
2. **Điểm đồng bộ nhẹ:**
   - TV2 merge sớm cập nhật `listing-state.ts` (`ACTIVE/HIDDEN → PENDING`) để TV3 dùng chung.
   - TV6 và TV7 dùng chung mô hình `Transaction` (`type = "EXCHANGE"`, `listingId`, `secondaryListingId`) đã có sẵn trong `prisma/schema.prisma`.

---

## 3. Cách làm việc với AI Coding Agent (3 bước cực gọn)

### Bước 1: Pull code mới nhất & tách nhánh cá nhân
```powershell
git checkout main
git pull origin main
git checkout -b <nhánh-git-trong-bảng-trên>
```

### Bước 2: Mở AI Agent (Antigravity / Cursor / Copilot / Claude Code) & dán prompt theo từng Phase
> **Mẹo:** Chia theo **Phase 1 & 2** rồi mới đến **Phase 3 & 4** trong `tasks.md` để AI làm chính xác nhất.

```text
Đọc AGENTS.md, specs/[0xx-slug]/spec.md và specs/[0xx-slug]/tasks.md.
Làm [Phase 1 & 2] trong tasks.md, tuyệt đối chỉ sửa file trong vùng [TVx] và gắn đúng mã TC-... [AC-...] vào test Vitest.
Làm xong chạy npm run check và node scripts/trace-specs.mjs rồi báo kết quả.
```
*(Prompt chi tiết riêng cho từng bạn có sẵn trong [specs/sprint-2-plan.md](specs/sprint-2-plan.md).)*

### Bước 3: Kiểm tra & mở Pull Request
Trước khi push, bắt buộc chạy 3 lệnh đều xanh:
```powershell
npm run check                  # TypeScript + toàn bộ Vitest
npm run build                  # Build Next.js (nếu có UI/route mới)
node scripts/trace-specs.mjs   # Cập nhật bảng truy vết specs/traceability-matrix.md
```

---

## 4. Checklist trước khi mở Pull Request (Definition of Done)

- [ ] Chỉ sửa file nằm trong **phân vùng sở hữu** của mình (xem [AGENTS.md](AGENTS.md) mục 3).
- [ ] Không dùng `any`, `console.log`, `new PrismaClient()`, không lộ `passwordHash`.
- [ ] Mọi test trong `tests/*.test.ts` đều gắn mã `TC-Fxx-... [AC-Fxx-...]`.
- [ ] Đã đổi trạng thái các TC hoàn thành từ `Planned` → `Pass` trong `specs/0xx-<slug>/spec.md`.
- [ ] Đã chạy `npm run check`, `npm run build` và `node scripts/trace-specs.mjs` không lỗi.
- [ ] Mở PR vào `main` (hoặc `develop`), mô tả rõ các mã `UC`/`US`/`AC`/`TC` đã làm và nhờ ít nhất 1 thành viên khác review.

---

*Tra cứu độ phủ toàn nhóm:* [specs/traceability-matrix.md](specs/traceability-matrix.md) · *Truy xuất nhanh 1 chức năng:* `node scripts/trace-specs.mjs --feature Fxx`
