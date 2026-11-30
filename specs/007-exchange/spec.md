# Feature Specification: F07 — Đề nghị Trao đổi thiết bị

- **Feature ID**: `F07`
- **Feature Folder**: `specs/007-exchange/`
- **Owner**: TV7 (BA/Designer — Exchange Owner)
- **Status**: In Progress (Sprint 1: validation + unit test; Sprint 2–3: API & UI khóa đồng thời 2 thiết bị)
- **Created**: 2026-11-30
- **Legacy SRS**: `docs/srs/module-tv7-exchange.md`

---

## 1. Mục tiêu & Phạm vi

Cho phép người đề nghị B chọn thiết bị Y của mình để đề nghị đổi lấy thiết bị X của người nhận A (có thể kèm tiền bù `cashTopUp` ≥ 0 VND). Khi A chấp nhận, hệ thống khóa đồng thời cả X và Y sang `IN_TRANSACTION` trong cùng 1 `prisma.$transaction` và tạo `Transaction` loại `EXCHANGE`.

### Actors liên quan

| Actor | Quyền & Tương tác |
|---|---|
| Người đề nghị B | Chọn thiết bị Y của mình để gửi đề nghị đổi lấy X; hủy đề nghị `PENDING` |
| Người nhận A | Chấp nhận hoặc từ chối đề nghị `PENDING` nhắm tới thiết bị X |

---

## 2. Cấu trúc Chức năng: UC → US → AC → TC

### UC-F07-01: Kiểm tra điều kiện & Gửi đề nghị trao đổi

- **Actor**: Người đề nghị B
- **Luồng chính**: B chọn thiết bị X của A, thiết bị Y của B, nhập `cashTopUp` → gọi `validateCreateExchangeOffer(input)` → hợp lệ thì tạo `ExchangeOffer` trạng thái `PENDING`.
- **Luồng ngoại lệ**: X trùng Y (`VALIDATION_ERROR`), X thuộc B hoặc Y không thuộc B (`FORBIDDEN`), X/Y không `ACTIVE` hoặc X không bật `allowExchange` hoặc trùng đề nghị `PENDING` (`CONFLICT`), `cashTopUp` âm/lẻ/vượt Int (`VALIDATION_ERROR`).

#### US-F07-01-01: Xác thực đầy đủ 7 quy tắc nghiệp vụ trước khi tạo đề nghị trao đổi (Priority: P1)

> Là **Người đề nghị B**, tôi muốn hệ thống kiểm tra chặt chẽ tính hợp lệ của hai thiết bị và tiền bù trước khi tạo đề nghị trao đổi.

**Acceptance Criteria (AC):**

- **AC-F07-01-01-01**: **Given** X ≠ Y, X không thuộc B, Y thuộc B, cả X và Y đều `ACTIVE`, X bật `allowExchange`, không trùng đề nghị `PENDING`, và `cashTopUp` là số nguyên trong `[0, 2147483647]`, **When** gọi `validateCreateExchangeOffer(input)`, **Then** trả `{ valid: true }`.
- **AC-F07-01-01-02**: **Given** vi phạm bất kỳ quy tắc nào (X === Y, tự đổi tin của mình, Y không thuộc B, một trong hai tin không `ACTIVE`, X không bật `allowExchange`, trùng `PENDING`, hoặc `cashTopUp` không hợp lệ), **When** gọi `validateCreateExchangeOffer(input)`, **Then** trả `{ valid: false, code, message }` đúng mã lỗi (`VALIDATION_ERROR` / `FORBIDDEN` / `CONFLICT`).

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F07-01-01-01-1` | `AC-F07-01-01-01` | Happy | Validate đề nghị hợp lệ (đổi ngang `cashTopUp = 0` và có tiền bù > 0) | Trả `valid === true` | `tests/exchange.test.ts` | Pass |
| `TC-F07-01-01-02-1` | `AC-F07-01-01-02` | Negative | X === Y hoặc `cashTopUp` âm/số thập phân/vượt Int | Trả `valid === false`, `code === "VALIDATION_ERROR"` | `tests/exchange.test.ts` | Pass |
| `TC-F07-01-01-02-2` | `AC-F07-01-01-02` | Security | X thuộc B hoặc Y không thuộc B | Trả `valid === false`, `code === "FORBIDDEN"` | `tests/exchange.test.ts` | Pass |
| `TC-F07-01-01-02-3` | `AC-F07-01-01-02` | Negative | X/Y không `ACTIVE`, X tắt `allowExchange`, hoặc đã có đề nghị `PENDING` trùng cặp | Trả `valid === false`, `code === "CONFLICT"` | `tests/exchange.test.ts` | Pass |

---

### UC-F07-02: Chấp nhận, Từ chối & Hủy đề nghị trao đổi

- **Actor**: Người nhận A (chấp nhận/từ chối), Người đề nghị B (hủy)
- **Luồng chính**:
  - A chấp nhận: trong `prisma.$transaction`, chuyển offer `PENDING → ACCEPTED`, khóa đồng thời cả X và Y từ `ACTIVE → IN_TRANSACTION`, tạo 1 `Transaction` loại `EXCHANGE`.
  - A từ chối (`PENDING → REJECTED`) hoặc B hủy (`PENDING → CANCELLED`): không đổi trạng thái X, Y.

#### US-F07-02-01: Chấp nhận đề nghị trao đổi và khóa đồng thời hai thiết bị (Priority: P1)

> Là **Người nhận A**, tôi muốn chấp nhận đề nghị trao đổi để khóa đồng thời cả hai thiết bị vào một giao dịch `EXCHANGE`.

**Acceptance Criteria (AC):**

- **AC-F07-02-01-01**: **Given** A là chủ thiết bị X, offer `PENDING`, cả X và Y đều `ACTIVE`, **When** A chấp nhận đề nghị, **Then** trong cùng `prisma.$transaction`: offer chuyển `ACCEPTED`, cả X và Y chuyển `IN_TRANSACTION`, tự động chuyển `REJECTED` mọi `ExchangeOffer` và `PurchaseRequest` `PENDING` khác liên quan tới X hoặc Y, và sinh đúng 1 `Transaction` (`type = EXCHANGE`).
- **AC-F07-02-01-02**: **Given** một trong hai thiết bị không còn `ACTIVE` hoặc sai người nhận, **When** chấp nhận đề nghị, **Then** rollback toàn bộ (không khóa lẻ 1 thiết bị) và trả `409 CONFLICT` / `403 FORBIDDEN`.

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-F07-02-01-01-1` | `AC-F07-02-01-01` | Happy | A chấp nhận đề nghị hợp lệ | Offer `ACCEPTED`, X và Y cùng `IN_TRANSACTION`, tạo 1 Transaction `EXCHANGE` | `tests/exchange.test.ts` | Planned |
| `TC-F07-02-01-01-2` | `AC-F07-02-01-01` | Happy/Rule | Khi chấp nhận offer (X, Y) có kèm offer/purchase request `PENDING` khác nhắm vào X hoặc Y | Mọi đề nghị/yêu cầu `PENDING` khác liên quan tới X hoặc Y tự động chuyển `REJECTED` | `tests/exchange.test.ts` | Planned |
| `TC-F07-02-01-02-1` | `AC-F07-02-01-02` | Negative | Chấp nhận khi Y đã bị khóa ở giao dịch khác | Rollback hoàn toàn, X vẫn `ACTIVE`, trả `409 CONFLICT` | `tests/exchange.test.ts` | Planned |

---

## 3. Ràng buộc dữ liệu, Trạng thái & Hợp đồng API

- **Validation Module**: `src/features/exchange/validation.ts` (`validateCreateExchangeOffer`).
- **Planned API Endpoints**: `POST/GET /api/exchange-offers`, `POST /api/exchange-offers/[id]/accept|reject|cancel`.
- **UI Routes**: `/exchanges`, `/exchange`.

---

## 4. Bảng truy vết nhanh của chức năng

| Feature | UC | US | AC | TC | File hiện thực | File kiểm thử |
|---|---|---|---|---|---|---|
| `F07` | `UC-F07-01` | `US-F07-01-01` | `AC-F07-01-01-01` | `TC-F07-01-01-01-1` | `src/features/exchange/validation.ts` | `tests/exchange.test.ts` |
| `F07` | `UC-F07-01` | `US-F07-01-01` | `AC-F07-01-01-02` | `TC-F07-01-01-02-1`, `TC-F07-01-01-02-2`, `TC-F07-01-01-02-3` | `src/features/exchange/validation.ts` | `tests/exchange.test.ts` |
| `F07` | `UC-F07-02` | `US-F07-02-01` | `AC-F07-02-01-01` | `TC-F07-02-01-01-1` | `src/app/api/exchange-offers/` (Sprint 2) | `tests/exchange.test.ts` |
| `F07` | `UC-F07-02` | `US-F07-02-01` | `AC-F07-02-01-02` | `TC-F07-02-01-02-1` | `src/app/api/exchange-offers/` (Sprint 2) | `tests/exchange.test.ts` |
