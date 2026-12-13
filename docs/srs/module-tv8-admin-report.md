# Đặc tả Yêu cầu Phần mềm (SRS) — Phân hệ F08: Báo cáo Vi phạm & Quản trị Admin

- **Mã phân hệ**: `F08`
- **Tài liệu liên kết**: [specs/008-admin-report/spec.md](../../specs/008-admin-report/spec.md) · [docs/srs/test-plan.md](test-plan.md) · [specs/traceability-matrix.md](../../specs/traceability-matrix.md)
- **Người phụ trách**: Thành viên 8 (`TV8` — QA / Test Lead & Report/Admin Owner)
- **Trạng thái**: Hoàn thành 100% (`14/14` `report-admin.test.ts` + `11/11` `three-actors.test.ts`; `18/18` TC gắn Vitest)

---

## 1. Mục tiêu & Phạm vi phân hệ

Phân hệ **Báo cáo vi phạm & Quản trị Admin (`F08`)** đảm bảo tính minh bạch, an toàn nội dung và tuân thủ quy tắc nghiệp vụ trên sàn giao dịch đồ điện tử cũ **ElectroSwap C2C**:

- Cho phép người dùng đã đăng nhập gửi báo cáo vi phạm đối với các tin đăng nghi ngờ lừa đảo, sai sự thật hoặc vi phạm quy định (ngăn chặn tự báo cáo tin của chính mình và chống spam gửi trùng báo cáo `PENDING`).
- Cung cấp bảng điều khiển quản trị tập trung tại `/admin` cho phép Quản trị viên (`ADMIN`) duyệt hoặc từ chối tin đăng chờ kiểm duyệt (`PENDING`), xử lý các báo cáo vi phạm (`RESOLVED` kèm tùy chọn gỡ tin vi phạm trong cùng giao dịch, hoặc `DISMISSED`), và khóa/mở khóa tài khoản người dùng (`USER` / `SELLER`).
- Mọi thao tác quản trị đều được bảo vệ nghiêm ngặt phía máy chủ thông qua hàm kiểm tra phân quyền `requireAdmin(request)` và chống giả mạo nguồn gốc yêu cầu `assertSameOrigin(request)`.

---

## 2. Tác nhân (Actors) & Biểu đồ Use Case

### 2.1. Danh sách Tác nhân

| Tác nhân | Loại | Vai trò & Quyền hạn trong phân hệ F08 |
|---|---|---|
| `Người dùng đã đăng nhập` | Tác nhân chính | Tài khoản có `role` là `USER` hoặc `SELLER` ở trạng thái `ACTIVE`; được quyền gửi báo cáo vi phạm cho tin đăng của người khác (`UC-REP-01`). |
| `Quản trị viên` | Tác nhân chính | Tài khoản có `role = "ADMIN"` ở trạng thái `ACTIVE`; được quyền duyệt/từ chối tin đăng (`UC-ADM-01`), xử lý báo cáo vi phạm (`UC-ADM-02`) và khóa/mở khóa tài khoản người dùng (`UC-ADM-03`). |

### 2.2. Sơ đồ Use Case phân hệ F08

```mermaid
flowchart LR
    User(("Người dùng đã đăng nhập"))
    Admin(("Quản trị viên"))

    subgraph Boundary["Hệ thống ElectroSwap C2C — Phân hệ F08"]
        UC1(["UC-REP-01: Báo cáo tin đăng vi phạm"])
        UC2(["UC-ADM-01: Duyệt / Từ chối tin đăng chờ duyệt"])
        UC3(["UC-ADM-02: Xử lý báo cáo vi phạm"])
        UC4(["UC-ADM-03: Khóa / Mở khóa tài khoản người dùng"])
        UC_Reject(["Gỡ tin đăng vi phạm (REJECTED)"])
        UC_Auth(["Xác thực & Kiểm tra quyền Admin"])
    end

    User --> UC1
    Admin --> UC2
    Admin --> UC3
    Admin --> UC4

    UC_Reject -. "<<extend>> [rejectListing = true]" .-> UC3
    UC2 -. "<<include>>" .-> UC_Auth
    UC3 -. "<<include>>" .-> UC_Auth
    UC4 -. "<<include>>" .-> UC_Auth
```

---

## 2. Danh mục Use Case (F08 – 6 UC, 6 US, 13 AC)

- **UC-F08-01 (Gửi báo cáo vi phạm tin đăng)**: Người dùng đã đăng nhập gửi báo cáo cho tin đăng `ACTIVE` của người khác (`201`, trạng thái `PENDING`). Tự báo cáo tin của chính mình bị chặn `403`; gửi lặp khi báo cáo trước còn `PENDING` bị chặn `409`.
- **UC-F08-02 (Xử lý báo cáo vi phạm)**: Chỉ `ADMIN` được truy cập (`USER` thường bị chặn `403`). Quản trị viên nhập `adminNote`, cập nhật trạng thái `RESOLVED` (`200`) và có thể bật tùy chọn từ chối tin vi phạm để chuyển tin sang `REJECTED`.
- **UC-F08-03 (Quản trị trạng thái tài khoản)**: `ADMIN` thực hiện khóa (`LOCKED`) hoặc mở khóa (`ACTIVE`) tài khoản người dùng. Tài khoản ở trạng thái `LOCKED` bị chặn `403` khi gọi `/api/auth/me`.
- **UC-F08-04 (Kiểm duyệt tin đăng trên `/admin`)**: Duyệt hoặc từ chối tin đăng chờ kiểm duyệt trên bảng quản trị và thông báo kết quả cho chủ tin.
- **UC-F08-05 (Dashboard thống kê Admin)**: Cung cấp API `GET /api/admin/stats` tổng hợp số liệu tin đăng, giao dịch, báo cáo, tài khoản và Shop. Giao diện `/admin` hiển thị 4 thẻ KPI và 3 biểu đồ thanh ngang bằng Tailwind thuần (bao gồm nhãn `Đang ẩn (HIDDEN)` và `Đang giao dịch (IN_TRANSACTION)`).
- **UC-F08-06 (Nhật ký kiểm duyệt & Thông báo quản trị)**: Lưu bảng `AdminAuditLog` (`id`, `adminId`, `action`, `targetType`, `targetId`, `reason`, `metadataJson`, `createdAt`) và truy vấn qua `GET /api/admin/audit-logs` trên tab **Nhật ký kiểm duyệt** tại `/admin`. Mọi hành động quản trị đều gọi `recordAdminAudit` (`RESOLVE_REPORT`, `LOCK_USER`, `UNLOCK_USER`) đồng thời phát `createNotification` (`LISTING_REJECTED`, `ACCOUNT_STATUS_CHANGED`) trong cùng giao dịch cơ sở dữ liệu.

## 3. Hợp đồng API, Phân quyền (RBAC) & Tác dụng phụ giao dịch

- **Phân quyền RBAC**: Toàn bộ API `/api/admin/**` (`GET /api/admin/stats`, `GET /api/admin/audit-logs`, xử lý báo cáo và khóa/mở khóa tài khoản) bắt buộc quyền `ADMIN`; tài khoản `USER` thường bị từ chối với mã `403`.
- **Bảo mật dữ liệu đầu ra**: Phản hồi từ `GET /api/admin/audit-logs` và các endpoint quản trị tuyệt đối không trả trường `passwordHash` hoặc thông tin xác thực nhạy cảm.
- **Nhất quán giao dịch**: `recordAdminAudit` và `createNotification` nhận transaction client (`tx?: Prisma.TransactionClient`) để đảm bảo cập nhật nghiệp vụ, bản ghi `AdminAuditLog` và thông báo `Notification` cùng commit hoặc cùng rollback.

## 4. Kiểm thử tự động & Kịch bản E2E

- **Kiểm thử đơn vị và tích hợp (Vitest)**: `tests/report-admin.test.ts` đạt `14/14` tests Pass và `tests/three-actors.test.ts` đạt `11/11` tests Pass (`18/18` Test Cases của `F08` đã gắn trong `specs/traceability-matrix.md`, `AC thiếu TC: 0`).
- **Kiểm thử E2E (`E2E-01..E2E-04`)**: Bao phủ luồng phối hợp ba tác nhân (người mua, người bán, quản trị viên) từ gửi báo cáo vi phạm, xử lý báo cáo/khóa tài khoản trên `/admin`, ghi nhận `AdminAuditLog` đến phát thông báo cho người dùng liên quan.

## 5. Bổ sung Elade v2 — Kiểm duyệt lai (Auto-Moderation) & Hậu kiểm tự động

Phân hệ `F08` phối hợp với `src/lib/auto-moderation.ts` để tối ưu vai trò Quản trị viên theo mô hình **Hybrid Moderation**:

1. **Hàng chờ duyệt thông minh trên `/admin`**:
   - Hệ thống tự động duyệt (`ACTIVE`) các tin sạch từ thành viên uy tín (`riskScore <= 29`).
   - Những tin bị giữ ở `PENDING` hiển thị kèm **Điểm rủi ro (`riskScore/100`)** và **thẻ lý do gắn cờ** (từ khóa rủi ro, giá bất thường, thiếu ảnh thật, tài khoản mới, số báo cáo chờ xử lý) ngay trên tab **Kiểm duyệt tin đăng** của `AdminDashboard.tsx`.
2. **Lớp 2 — Hậu kiểm tự động theo báo cáo cộng đồng**:
   - Trong `createListingReport` (`src/features/admin/service.ts`), khi một tin `ACTIVE` tích lũy đủ **`>= 3` báo cáo `PENDING` độc lập** (`AUTO_MODERATION_THRESHOLDS.COMMUNITY_REPORT_HOLD_COUNT`), hệ thống tự động thực hiện chuyển trạng thái hợp lệ `ACTIVE -> PENDING` trong cùng transaction và phát thông báo tới chủ tin đăng.
   - Quản trị viên xem xét lý do báo cáo trên `/admin` để quyết định duyệt mở lại (`ACTIVE`) hoặc từ chối/gỡ tin (`REJECTED`) kèm khóa tài khoản nếu phát hiện gian lận.
3. **Kiểm thử bổ sung**: `tests/auto-moderation.test.ts` kiểm chứng cả Lớp 1 (tự duyệt tin sạch, giữ tin rủi ro/tài khoản mới) và Lớp 2 (ngưỡng 3 báo cáo tự động tạm dừng tin).
