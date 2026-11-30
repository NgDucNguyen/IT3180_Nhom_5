# Feature Specification: [Fxx] — [FEATURE NAME]

- **Feature ID**: `Fxx`
- **Feature Folder**: `specs/0xx-[slug]/`
- **Owner**: TVx ([Vai trò])
- **Status**: Draft | In Progress | Implemented
- **Created**: [YYYY-MM-DD]
- **Legacy SRS**: `docs/srs/module-tvx-[slug].md` (nếu có)

---

## 1. Mục tiêu & Phạm vi

[Mô tả ngắn gọn mục tiêu chức năng, các Actor liên quan và giới hạn phạm vi (In Scope / Out of Scope).]

### Actors liên quan

| Actor | Quyền & Tương tác |
|---|---|
| Guest / Registered User / Admin | [Mô tả ngắn] |

---

## 2. Cấu trúc Chức năng: UC → US → AC → TC *(mandatory)*

> Quy ước ID bắt buộc theo Constitution:
> - Feature: `Fxx`
> - Use Case: `UC-Fxx-yy`
> - User Story: `US-Fxx-yy-zz`
> - Acceptance Criteria: `AC-Fxx-yy-zz-nn`
> - Test Case: `TC-Fxx-yy-zz-nn-k`

### UC-Fxx-01: [Tên Use Case 1]

- **Actor**: [Actor chính]
- **Tiền điều kiện**: [Preconditions]
- **Luồng chính**:
  1. [Bước 1]
  2. [Bước 2]
- **Luồng ngoại lệ**:
  - [Lỗi 1 → mã HTTP & error code]
- **Hậu điều kiện**: [Postconditions]

#### US-Fxx-01-01: [Tên User Story] (Priority: P1)

> Là **[Actor]**, tôi muốn **[hành động]** để **[giá trị nhận được]**.

**Acceptance Criteria (AC):**

- **AC-Fxx-01-01-01**: **Given** [trạng thái đầu], **When** [hành động], **Then** [kết quả mong đợi].
- **AC-Fxx-01-01-02**: **Given** [trạng thái lỗi/biên], **When** [hành động], **Then** [mã lỗi & hành vi mong đợi].

**Test Cases (TC) từ AC:**

| TC ID | AC ID | Loại | Kịch bản kiểm thử | Kết quả mong đợi | File Test | Trạng thái |
|---|---|---|---|---|---|---|
| `TC-Fxx-01-01-01-1` | `AC-Fxx-01-01-01` | Happy | [Mô tả kịch bản] | [Kết quả mong đợi] | `tests/[module].test.ts` | Planned / Pass |
| `TC-Fxx-01-01-02-1` | `AC-Fxx-01-01-02` | Negative | [Mô tả kịch bản lỗi] | [Mã lỗi mong đợi] | `tests/[module].test.ts` | Planned / Pass |

---

## 3. Ràng buộc dữ liệu, Trạng thái & Hợp đồng API

- **API Endpoints**: [Liệt kê Method + Path]
- **Validation & Business Rules**: [Các bất biến quan trọng]
- **State Machine**: [Chuyển trạng thái liên quan theo `src/lib/listing-state.ts`]

---

## 4. Bảng truy vết nhanh của chức năng (Feature Traceability)

| Feature | UC | US | AC | TC | File hiện thực | File kiểm thử |
|---|---|---|---|---|---|---|
| `Fxx` | `UC-Fxx-01` | `US-Fxx-01-01` | `AC-Fxx-01-01-01` | `TC-Fxx-01-01-01-1` | `src/...` | `tests/...` |
