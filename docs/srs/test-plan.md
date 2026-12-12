# Kế hoạch Kiểm thử Tổng thể (Test Plan) — Sprint 1, Sprint 2 & Sprint 3

- **Dự án**: ElectroSwap C2C — Sàn thương mại điện tử & Trao đổi thiết bị cũ (IT3180 — Nhóm 5)
- **Người phụ trách**: Thành viên 8 (`TV8` — QA / Test Lead)
- **Tài liệu tham chiếu**: [specs/traceability-matrix.md](../../specs/traceability-matrix.md) · [docs/srs/overview.md](overview.md) · [tests/README.md](../../tests/README.md)

---

## 1. Chiến lược kiểm thử theo Mô hình chữ V (V-Model)

Quá trình kiểm thử của nhóm được tổ chức song song với từng giai đoạn phát triển phần mềm theo **Mô hình chữ V (V-Model)**:

```mermaid
flowchart LR
    subgraph Left["Giai đoạn Phân tích & Thiết kế"]
        REQ["1. Yêu cầu nghiệp vụ & Vision"]
        SRS["2. Đặc tả SRS & Use Case (F01-F08 + Shop)"]
        ARCH["3. Kiến trúc hệ thống & Hợp đồng API"]
        CODE["4. Thiết kế chi tiết & Hàm nghiệp vụ"]
    end

    subgraph Right["Giai đoạn Kiểm thử tương ứng"]
        UAT["1'. Kiểm thử Chấp nhận (UAT / Demo Script)"]
        SYS["2'. Kiểm thử Hệ thống E2E (test-scenarios.md)"]
        INT["3'. Kiểm thử Tích hợp API + DB (Vitest)"]
        UNIT["4'. Kiểm thử Đơn vị & Quy tắc miền (Vitest)"]
    end

    REQ -. "Đối chiếu" .-> UAT
    SRS -. "Đối chiếu" .-> SYS
    ARCH -. "Đối chiếu" .-> INT
    CODE -. "Đối chiếu" .-> UNIT
```

---

## Phạm vi kiểm thử Sprint 3 (Wave 2 Sign-off)

- **Môi trường xác thực**: Node.js `v26.15.0`, Next.js `16.4.6` (Turbopack), Prisma ORM `6.19.3`, SQLite (`12` bảng dữ liệu, đã bổ sung `Notification` và `AdminAuditLog`), Vitest.
- **Bộ kiểm thử tự động Vitest (`13` bộ test / `367/367` tests Pass)**:
  - `12` bộ test gắn trực tiếp 8 phân hệ Spec `F01`–`F08` (`tests/auth.test.ts`, `tests/api-catalog.test.ts`, `tests/listing-state.test.ts`, `tests/listing.test.ts`, `tests/discovery.test.ts`, `tests/cart.test.ts`, `tests/purchase.test.ts`, `tests/notification.test.ts`, `tests/transaction.test.ts`, `tests/exchange.test.ts`, `tests/report-admin.test.ts`, `tests/three-actors.test.ts`).
  - `1` bộ test mở rộng phân hệ Cửa hàng (`tests/shop.test.ts`, `10` tests Pass) và bộ thông báo (`tests/notification.test.ts`, `6` tests Pass).
- **Kiểm thử E2E Sprint 3 (`UC-F08-06`)**:
  - Phủ đủ 4 kịch bản `E2E-01`..`E2E-04` (`TC-F08-06-01-01-1`..`TC-F08-06-01-01-4`) kèm xác minh `AdminAuditLog` và `Notification` trong `tests/three-actors.test.ts`.
  - Kịch bản trình duyệt `tests/e2e-sprint3.mjs` dùng driver ngoài (`PLAYWRIGHT_MODULE || "playwright-core"`, không thêm dependency vào `package.json`) để kiểm chứng phân quyền `401`/`403`/`400`, dữ liệu `/api/admin/stats` (`HIDDEN`, `IN_TRANSACTION`), `/api/admin/audit-logs` (không lộ `passwordHash`) và tab **Nhật ký kiểm duyệt** trên `/admin`.
- **Ma trận truy vết tự động (`specs/traceability-matrix.md`)**: Sinh bằng `node scripts/trace-specs.mjs` trên 8 tệp đặc tả (`specs/001-auth/spec.md`, `specs/002-catalog/spec.md`, `specs/003-listing/spec.md`, `specs/004-discovery/spec.md`, `specs/005-purchase/spec.md`, `specs/006-transaction/spec.md`, `specs/007-exchange/spec.md`, `specs/008-admin-report/spec.md`), đạt `8 Features`, `39 UC`, `46 US`, `120 AC`, `172/172 TC` gắn trong Vitest (`AC thiếu TC: 0`).
