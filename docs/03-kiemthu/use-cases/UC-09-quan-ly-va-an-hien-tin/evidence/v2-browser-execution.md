# Kiểm thử giao diện V2 cho UC-07..09 (TV2 tiếp nhận Listing)

- **Ngày kiểm tra:** 21/12/2026
- **Người thực hiện:** Vũ Anh Đức (`TV2`, tiếp nhận phần Listing V2)
- **Mốc mã nguồn (`v2`):** `e1de006ae34c78aa4e766be7dc6f83f780a2db2e` (không sửa `src/`)
- **Môi trường:** Next.js 16.4.6 production build local, Chrome headless `159.0.8154.110` (CDP), Node `v24.22.2`, viewport `1440x1080`
- **CSDL cô lập:** `prisma/tv2-ui-evidence.db` (đã seed riêng; riêng lượt kiểm tra `bump` `200` trước khi test cooldown `429` có lùi `updatedAt` của `lst-ipad-pro-m2` về 25 giờ trước **chỉ trên DB cô lập**). Không tác động `prisma/dev.db`.
- **Lỗi JavaScript (`pageErrors`):** `0`
- **Dữ liệu máy đọc & SHA-256 ảnh:** [v2-browser-results.json](./v2-browser-results.json)

## 1. Kết quả kiểm thử (7/7 lượt Light & Dark)

| UC | Kịch bản kiểm chứng thực tế | Light | Dark | Chi tiết quan sát |
| --- | --- | :---: | :---: | --- |
| `UC-07` | Mở `/listings/create` (tài khoản `an@nhom5.vn`) | [Ảnh](../../UC-07-dang-tin-thiet-bi/evidence/V2-uc07-create-rsc-light.png) - Pass | [Ảnh](../../UC-07-dang-tin-thiet-bi/evidence/V2-uc07-create-rsc-dark.png) - Pass | `0` request client tới `/api/categories` hoặc `/api/brands`; dropdown được nạp sẵn từ Server Component (`30` options); nút gửi hiển thị đúng nhãn V2 (`Đăng tin ngay`). |
| `UC-08` | Mở `/seller/listings?status=ACTIVE` và bật modal `Sửa tin` | [Ảnh](../../UC-08-sua-va-xoa-tin-dang/evidence/V2-uc08-edit-modal-light.png) - Pass | [Ảnh](../../UC-08-sua-va-xoa-tin-dang/evidence/V2-uc08-edit-modal-dark.png) - Pass | Modal `Chỉnh sửa tin đăng` mở sạch, giữ dữ liệu cũ, có cảnh báo chuyển về chờ duyệt lại & từ chối yêu cầu chờ; hiển thị rõ trên Light/Dark. |
| `UC-09` | Bấm `Đẩy tin` trên tin đủ điều kiện (`updatedAt` > 24h), sau đó bấm lại ngay | [Đẩy thành công](./V2-uc09-bump-success-light.png) · [Cooldown 429](./V2-uc09-bump-cooldown-light.png) - Pass | [Cooldown 429](./V2-uc09-bump-cooldown-dark.png) - Pass | Lần đầu trả `200`, hiện thông báo đẩy tin thành công; bấm lại ngay trả `429` và hiện `Tin đăng vừa được cập nhật/đẩy gần đây. Vui lòng thử lại sau khoảng 24 giờ.` |
| `UC-09` | Mở `/seller/listings?status=REJECTED` (`chi@nhom5.vn`, tin `lst-demo-rejected-1`), bấm `Đăng lại` -> xác nhận | [Hộp thoại](./V2-uc09-relist-dialog-light.png) · [Sau khi xác nhận](./V2-uc09-relist-success-light.png) - Pass | - | Mở `ConfirmDialog` `Đăng lại tin tương tự?`; bấm `Đăng lại tin` tạo tin mới thành công (`Đã đăng lại tin...`). |

## 2. Giới hạn phạm vi

- Không chạy lại toàn bộ 176 test API/validation (`tests/listing.test.ts` đảm nhiệm phần biên `specsJson`, body 0-byte, bait-and-switch `PENDING`, upload IDOR, dọn ảnh mồ côi).
- Kịch bản `relist` đã chụp đầy đủ 2 bước trên Light Mode; chưa chụp riêng Dark Mode cho hộp thoại `relist`.
- Kiểm tra trên desktop `1440x1080`; chưa chạy lại responsive `390px` (giới hạn Navbar cũ vẫn ghi nhận ở `test-cases.md`).
