# Kế hoạch Kiểm thử Tổng thể (Test Plan) — Sprint 1 & Sprint 2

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