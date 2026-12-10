# Đặc tả Kiểm thử Giao diện (UI Test Cases) — Phân hệ Admin & Tổng hợp Toàn hệ thống

- **Dự án**: ElectroSwap C2C (IT3180 — Nhóm 5)
- **Người lập**: Thành viên 8 (`TV8` — QA / Test Lead)

---

## 1. Bảng tổng hợp kiểm thử giao diện (UI Testing Summary) toàn dự án

| Phân hệ | Tài liệu đặc tả UI | Các màn hình / Route kiểm thử | Số ca UI Test | Tỷ lệ Pass |
|---|---|---|---:|---:|
| `F01` Auth & Profile | `docs/testing/ui-auth-profile.md` | `/login`, `/register`, `/profile` | 12 | 100% |
| `F03` Listing | `docs/testing/ui-listing.md` | `/listings/create`, `/seller/listings`, `/my-listings` | 12 | 100% |
| `F04` & `Shop` | `docs/ui/wireframes-and-screens.md` | `/`, `/listings`, `/listings/[id]`, `/cart`, `/shops/[slug]`, `/seller/upgrade`, `/seller/shop` | 10 | 100% |
| `F05` Purchase | `docs/testing/ui-purchase.md` | Modal đặt mua trên `/listings/[id]`, `/buyer/requests`, `/my-requests` | 10 | 100% |
| `F06` Transaction | `docs/testing/ui-transaction.md` | `/transactions`, `/my-transactions` | 10 | 100% |
| `F07` Exchange | `docs/testing/ui-exchange.md` | Modal trao đổi trên `/listings/[id]`, `/exchanges`, `/exchange` | 10 | 100% |
| `F08` Admin & Report | Tài liệu này (Mục 2 bên dưới) | Modal báo cáo trên `/listings/[id]`, Bảng điều khiển `/admin` (4 tabs) | 10 | 100% |
| **Tổng cộng** | **7 bộ tài liệu kiểm thử UI** | **Toàn bộ 18 màn hình chức năng (21 routes)** | **74** | **100%** |

---

## 2. Chi tiết 10 ca kiểm thử UI phân hệ Báo cáo & Quản trị Admin (`UI-ADM-01` .. `UI-ADM-10`)

| Mã UI TC | Màn hình / Thành phần | Thao tác kiểm thử | Kết quả mong đợi | Trạng thái |
|---|---|---|---|---|
| `UI-ADM-01` | `/listings/[id]` (Action Slot TV8) | Người dùng mở tin đăng của chính mình | Nút "Báo cáo vi phạm" không kích hoạt gửi báo cáo tự thân hoặc hiển thị thông báo chặn `403` | **Pass** |
| `UI-ADM-02` | `/listings/[id]` (Modal Báo cáo) | Người dùng mở tin của người khác, bấm "Báo cáo vi phạm", bỏ trống lý do và bấm Gửi | Hiển thị cảnh báo validate trên form, không gửi request rỗng lên server | **Pass** |
| `UI-ADM-03` | `/listings/[id]` (Modal Báo cáo) | Người dùng chọn lý do, nhập mô tả và bấm Gửi thành công | Hiển thị thông báo gửi báo cáo thành công, đóng modal; gửi lặp lại lần 2 báo lỗi đã có báo cáo chờ xử lý | **Pass** |
| `UI-ADM-04` | `/admin` (Route Guard) | Khách chưa đăng nhập hoặc tài khoản `USER`/`SELLER` nhập thẳng URL `/admin` | Bị chuyển hướng về `/login` hoặc hiển thị thông báo từ chối truy cập (`403`) | **Pass** |
| `UI-ADM-05` | `/admin` — Tab Duyệt tin | Admin mở tab "Duyệt tin", lọc trạng thái `PENDING` và bấm nút "Duyệt" trên 1 tin | Tin biến mất khỏi danh sách `PENDING`, chuyển sang `ACTIVE` và hiển thị ngay ngoài trang chủ | **Pass** |
| `UI-ADM-06` | `/admin` — Tab Duyệt tin | Admin bấm "Từ chối" trên 1 tin `PENDING` | Tin chuyển sang trạng thái `REJECTED` và cập nhật badge trạng thái ngay trên bảng | **Pass** |
| `UI-ADM-07` | `/admin` — Tab Báo cáo vi phạm | Admin chọn báo cáo `PENDING`, nhập `adminNote`, tích chọn "Gỡ tin vi phạm" và bấm `RESOLVED` | Báo cáo chuyển trạng thái `RESOLVED` kèm ghi chú; tin liên quan chuyển `REJECTED` | **Pass** |
| `UI-ADM-08` | `/admin` — Tab Báo cáo vi phạm | Admin bấm bác bỏ (`DISMISSED`) cho 1 báo cáo không hợp lệ | Báo cáo chuyển `DISMISSED`, tin đăng gốc vẫn giữ trạng thái `ACTIVE` | **Pass** |
| `UI-ADM-09` | `/admin` — Tab Người dùng | Admin bấm "Khóa tài khoản" trên 1 tài khoản `USER` thường | Trạng thái chuyển sang `LOCKED`; trên dòng tài khoản `ADMIN` đang đăng nhập nút Khóa bị vô hiệu hóa | **Pass** |
| `UI-ADM-10` | `/admin` — Tab Cửa hàng | Admin bấm bật/tắt huy hiệu "Shop Uy Tín" (`isVerified`) cho một Shop | Huy hiệu xác minh cập nhật tức thì trên `/admin` và hiển thị đồng bộ tại `/shops/[slug]` | **Pass** |