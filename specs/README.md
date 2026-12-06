# Danh mục Spec theo Chức năng — ElectroSwap C2C (IT3180 Nhóm 5)

Thư mục `specs/` tổ chức toàn bộ đặc tả hệ thống theo **GitHub Spec Kit** và chuẩn truy vết 5 tầng:

```text
Feature (Fxx) ──▶ Use Case (UC-Fxx-yy) ──▶ User Story (US-Fxx-yy-zz) ──▶ Acceptance Criteria (AC-Fxx-yy-zz-nn) ──▶ Test Case (TC-Fxx-yy-zz-nn-k)
```

## 1. Danh mục 8 Chức năng & Phân công Sprint 2

> **Kế hoạch điều phối Sprint 2 + Prompt copy-paste cho 8 TV:** [sprint-2-plan.md](sprint-2-plan.md)

| Feature ID | Spec | Tasks Sprint 2 | Tên chức năng | Owner | Trạng thái |
|---|---|---|---|---|---|
| `F01` | [001-auth/spec.md](001-auth/spec.md) | [tasks.md](001-auth/tasks.md) | Xác thực & Hồ sơ người dùng | TV1 | Implemented (Sprint 1) + Sprint 2 Profile |
| `F02` | [002-catalog/spec.md](002-catalog/spec.md) | [tasks.md](002-catalog/tasks.md) | Nền tảng, Danh mục & Thương hiệu | TV2 | Implemented (Sprint 1) + Sprint 2 Admin |
| `F03` | [003-listing/spec.md](003-listing/spec.md) | [tasks.md](003-listing/tasks.md) | Đăng tin & Quản lý tin bán | TV3 | Implemented (Sprint 1) + Sprint 2 Rule |
| `F04` | [004-discovery/spec.md](004-discovery/spec.md) | [tasks.md](004-discovery/tasks.md) | Khám phá, Tìm kiếm, Lọc & UI Kit | TV4 | Implemented (Sprint 1) + Cart/Slots |
| `F05` | [005-purchase/spec.md](005-purchase/spec.md) | [tasks.md](005-purchase/tasks.md) | Yêu cầu mua (Phía người mua) | TV5 | Specified (Ready for Sprint 2) |
| `F06` | [006-transaction/spec.md](006-transaction/spec.md) | [tasks.md](006-transaction/tasks.md) | Xử lý đơn mua & Lịch sử giao dịch | TV6 | Implemented (Sprint 1) + Exchange Txn |
| `F07` | [007-exchange/spec.md](007-exchange/spec.md) | [tasks.md](007-exchange/tasks.md) | Đề nghị Trao đổi thiết bị | TV7 | In Progress (Sprint 1–2) |
| `F08` | [008-admin-report/spec.md](008-admin-report/spec.md) | [tasks.md](008-admin-report/tasks.md) | Báo cáo vi phạm & Quản trị Admin | TV8 | Specified (Ready for Sprint 2–4) |

## 2. Truy xuất nhanh danh sách UC / US / AC / TC

- **Bảng truy vết tổng hợp (tự động sinh):** [traceability-matrix.md](traceability-matrix.md)
- **Sinh lại bảng truy vết + kiểm tra AC thiếu TC:**
  ```powershell
  node scripts/trace-specs.mjs
  ```
- **Truy xuất lọc trực tiếp trên terminal:**
  ```powershell
  node scripts/trace-specs.mjs --feature F01
  node scripts/trace-specs.mjs --uc UC-F03-01
  node scripts/trace-specs.mjs --ac AC-F06-01-01-01
  node scripts/trace-specs.mjs --tc TC-F02-01-01-01-1
  ```

## 3. Quy trình làm việc với AI Agent (Spec Kit)

1. `/speckit-constitution` — Rà soát hiến pháp chung tại `.specify/memory/constitution.md`.
2. `/speckit-specify` — Viết/cập nhật `specs/0xx-<slug>/spec.md` (đủ `F → UC → US → AC → TC`).
3. `/speckit-clarify` — Rà soát ngoại lệ & edge case (tùy chọn).
4. `/speckit-plan` — Lập kế hoạch kỹ thuật bám theo `AGENTS.md`.
5. `/speckit-tasks` — Chia nhỏ task theo `US` và `TC`.
6. `/speckit-implement` — Code + viết test Vitest gắn ID `TC-... [AC-...]`, sau đó chạy `npm run check` và `node scripts/trace-specs.mjs`.
