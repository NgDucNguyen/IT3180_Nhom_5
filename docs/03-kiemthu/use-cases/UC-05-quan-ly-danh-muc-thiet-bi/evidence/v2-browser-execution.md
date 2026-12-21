# Kiểm thử giao diện UC-05 (Danh mục thiết bị) - V2

- **Ngày kiểm tra:** 21/12/2026
- **Người thực hiện:** Vũ Anh Đức (`TV2`)
- **Mốc mã nguồn (`v2`):** `e1de006ae34c78aa4e766be7dc6f83f780a2db2e` + 3 bản sửa Catalog UI trong `AdminDashboard.tsx` & `CatalogTab.tsx` (theo ủy quyền làm thay TV8)
- **Môi trường:** Next.js 16.4.6 production build local, Chrome headless `159.0.8154.110` (CDP), Node `v24.22.2`, viewport `1440x1080`
- **CSDL cô lập:** `prisma/tv2-ui-evidence.db` (đã seed riêng cho thao tác quản trị) và `prisma/tv2-ui-broken.db` (SQLite rỗng 0 bảng để kích hoạt lỗi truy vấn server thật trên `/listings`). Không tác động `prisma/dev.db`.
- **Lỗi JavaScript (`pageErrors`):** `0`
- **Dữ liệu máy đọc & SHA-256 ảnh:** [v2-browser-results.json](./v2-browser-results.json)

## 1. Kết quả kiểm thử (8/8 lượt Light & Dark)

| Mã TC | Kịch bản kiểm chứng thực tế | Light | Dark | Ghi chú DB / Network |
| --- | --- | :---: | :---: | --- |
| `TC-05.1.4-1` (phần 1) | Mở `/listings` trên DB rỗng 0 bảng (lỗi server khi truy vấn danh mục/thương hiệu) | [Ảnh](./V2-uc05-listings-error-light.png) - Pass | [Ảnh](./V2-uc05-listings-error-dark.png) - Pass | Không trắng trang; hiện `Không thể tải danh sách thiết bị điện tử`, nút `Thử lại ngay` và link `Về Trang chủ`. |
| `TC-05.1.4-1` (phần 2) | Chặn `GET /api/categories` (`TimedOut`) khi mở tab danh mục trên `/admin` | [Ảnh](./V2-uc05-catalog-get-timeout-light.png) - Pass | [Ảnh](./V2-uc05-catalog-get-timeout-dark.png) - Pass | Hiện `<div role="alert">Failed to fetch</div>`, trang `/admin` không sập. |
| `TC-05.2.2-1` | Bấm `Hủy` khi sửa tại dòng, mở hộp `Hợp nhất danh mục` và hộp `Xóa danh mục` | [Ảnh](./V2-uc05-catalog-cancel-light.png) - Pass | [Ảnh](./V2-uc05-catalog-cancel-dark.png) - Pass | `0` request `POST`/`PATCH`/`DELETE`; tên danh mục trở lại giá trị gốc; DB không đổi (`categories: 5`, `brands: 16`, `auditLogs: 1`). |
| `TC-05.2.4-1` | Chặn mạng (`InternetDisconnected`) khi `POST` thêm mới, `PATCH` sửa tại dòng và `POST .../merge` | [Ảnh tạo/sửa](./V2-uc05-catalog-network-error-light.png) · [Ảnh gộp](./V2-uc05-catalog-merge-error-light.png) - Pass | [Ảnh tạo/sửa](./V2-uc05-catalog-network-error-dark.png) · [Ảnh gộp](./V2-uc05-catalog-merge-error-dark.png) - Pass | Giữ nguyên input (`Danh muc offline test`, `danh-muc-offline-test`, `Danh muc sua offline`); nút gửi/lưu/xác nhận được mở khóa; `role="alert"` hiển thị ngay **bên trong** hộp thoại hợp nhất (`mergeAlertInsideDialog: true`); DB không đổi. |

## 2. 3 lỗi Catalog UI đã sửa thay TV8 & kiểm chứng lại

1. **`AdminDashboard.tsx:876`:** Đã sửa nhãn tab bị lỗi mã hóa `Danh m?c & Th??ng hi?u` thành **`Danh mục & Thương hiệu`**.
2. **`CatalogTab.tsx`:** Đã chuyển thông báo `<div role="alert">` vào bên trong hộp thoại **Hợp nhất** và **Xóa** (ẩn bản ngoài backdrop khi đang mở dialog, tự xóa lỗi khi bấm `Hủy`).
3. **`CatalogTab.tsx:479-483`:** Đã đọc đúng trường `listingCount` từ API (hiển thị thật `32`, `30`, `16`, `18`, `19`) và đổi dấu `—` thành `-`.

## 3. Ghi chú ngoài phạm vi TV2

- **`src/app/listings/error.tsx` (`TV4`):** Trên production build của mốc `e1de006`, mô tả lỗi hiển thị `Minified React error #441...` từ `error.message` (đã được TV4 sửa trên nhánh PR `origin/test/tv4-v2-ui-evidence`).

## 4. Giới hạn phạm vi

- Kiểm tra trên viewport desktop `1440x1080`; chưa chạy riêng responsive mobile cho `CatalogTab`.
- Các ca phân quyền, validation, `409 CONFLICT`, atomic merge và audit log vẫn do `tests/api-catalog.test.ts` (Vitest) kiểm chứng.
