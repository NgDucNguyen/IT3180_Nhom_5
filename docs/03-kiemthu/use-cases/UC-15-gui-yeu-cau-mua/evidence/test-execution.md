# Báo cáo chạy các ca TV5 còn thiếu - 13/12/2026

## 1. Phạm vi và môi trường

- Nhánh feat/tv5-docs-and-business-fixes; hoàn tất thực thi 20 ca trước đó chưa chạy.
- Chromium/Google Chrome headless trên Windows; ứng dụng Next.js production tại localhost:3016.
- Snapshot SQLite riêng có tiền tố tv5-ui-, tài khoản TV5 Browser Buyer/Seller, tin fixture giá 8.500.000 VND. Không dùng hoặc reset dev.db.
- Thêm 9 test Vitest: ba trạng thái cuối quá hạn, cutoff từng ms, page tràn số, giá 1 VND, hai PATCH đọc đồng thời, thông báo mới sau read-all và limit 100/101.
- npm run check đạt TypeScript và **409/409 test** thuộc 16 file; purchase 27/27, notification 11/11. Đã chạy trên DB kiểm thử riêng.
- 20 ca tồn đọng: **19 Pass, 1 Fail**. Toàn bộ 86 ca tài liệu sau cập nhật: **85 Pass, 1 Fail**. Số ca tài liệu khác số it tự động.
- Trình duyệt có 21 kết quả theo cặp mã/theme, gồm hai lượt kiểm tra component bổ sung; 19 Pass, 2 Fail cùng một ca cảnh báo trên hai theme.
- Các ca giao diện yêu cầu Light/Dark đã chạy cả hai theme. Ca lỗi mạng/phiên chạy Light; không suy ra đã kiểm tra mọi tổ hợp lỗi ở Dark/Mobile.
- Không sửa code production trong lượt test này, không thêm dependency vào package.json. Playwright dùng bản cài trong thư mục tạm.

## 2. Kết quả 20 ca đã bổ sung

| Mã TC | Kết quả | Cách thực thi |
|---|---|---|
| TC-15.1.1-5 | Pass | Chrome headless |
| TC-15.1.2-4 | Fail | Chrome headless |
| TC-15.1.2-5 | Pass | Chrome headless |
| TC-15.1.4-1 | Pass | Chrome headless |
| TC-15.1.4-2 | Pass | Chrome headless |
| TC-15.1.4-3 | Pass | Chrome headless |
| TC-16.1.1-6 | Pass | Chrome headless |
| TC-16.1.2-2 | Pass | Chrome headless |
| TC-16.1.2-3 | Pass | Chrome headless |
| TC-16.1.4-1 | Pass | Chrome headless |
| TC-16.1.4-2 | Pass | Chrome headless |
| TC-16.2.2-3 | Pass | Vitest |
| TC-16.2.2-4 | Pass | Vitest |
| TC-16.2.2-5 | Pass | Vitest |
| TC-17.1.1-8 | Pass | Chrome headless |
| TC-17.1.4-1 | Pass | Chrome headless |
| TC-17.1.4-2 | Pass | Chrome headless |
| TC-17.1.4-3 | Pass | Chrome headless |
| TC-17.1.5-1 | Pass | Vitest |
| TC-17.1.5-2 | Pass | Vitest |

## 3. Lỗi tích hợp cần TV4 xử lý

**TV5-UI-01 - Modal chi tiết không hiển thị cảnh báo giá dưới 10% (TC-15.1.2-4).**

1. Đăng nhập fixture người mua; mở tin ACTIVE khác chủ có giá 8.500.000 VND.
2. Bấm Gửi yêu cầu mua / Trả giá và nhập 1.000 VND.
3. Mong đợi cảnh báo giá dưới 10%; thực tế modal không có cảnh báo ở cả Light và Dark.

Nguồn nằm ở `src/features/discovery/components/ListingActionSlots.tsx` thuộc TV4. Trang `src/app/listings/[id]/page.tsx` hiện không truyền purchaseSlot của TV5; modal mặc định của TV4 có form riêng.

Form `PurchaseRequestForm` của TV5 hoạt động đúng khi mở từ Gửi lại yêu cầu tại /buyer/requests. Hai lượt TC-15.1.2-4-component Light/Dark đã Pass, có ảnh riêng; kết quả đó không thay thế ca tích hợp bị Fail.

Đề xuất để TV4 review: truyền `PurchaseRequestButton` vào prop purchaseSlot đã có của ListingActionSlots, kèm listingId/listingTitle/price/sellerId/isAvailableForDeal, hoặc đồng bộ cảnh báo trong form TV4. TV5 không sửa file ngoài vùng sở hữu.

[Ảnh lỗi Light](./TC-15.1.2-4-light.png) - [Ảnh lỗi Dark](./TC-15.1.2-4-dark.png) - [Form TV5 cảnh báo đúng](./TC-15.1.2-4-component-dark.png).

## 4. Giới hạn đã quan sát

- Đọc một thông báo khi PATCH bị abort vẫn điều hướng /transactions; GET cho thấy isRead=false và unreadCount=1. Đây là giới hạn đã mô tả của NotificationBell (TV4), không được báo là đã sửa.
- Xóa cookie mô phỏng mất phiên khi form đang mở, không phải chờ JWT hết hạn tự nhiên.
- Mất phản hồi sau commit được mô phỏng bằng route.fetch nhận 201 rồi route.abort; GET thấy đúng một PENDING, gửi lại trả 409.
- Hai lần đánh dấu đã đọc đồng thời được kiểm chứng trong tiến trình test local; không khẳng định thử đa tiến trình.
- Kiểm tra hạn bảy ngày trước accept trực tiếp vẫn cần TV6 phối hợp; các test này không sửa service của TV6.
- Bộ production đang dùng được build ở bước trước; lượt này chạy lại npm run check, không tuyên bố có một lần build mới.

## 5. Bằng chứng và chạy lại

[JSON trình duyệt và mã HTTP thu được](./browser-results.json). Ảnh từng ca nằm trong thư mục evidence của UC tương ứng; đường dẫn ở cột Cách test.

Script lặp lại: src/features/purchase/testing/run-browser-tests.mjs; fixture: browser-fixtures.ts cùng thư mục. Cần Chrome và công cụ Playwright ở thư mục tạm, không cài vào package.json của dự án.

Chuẩn bị CSDL snapshot riêng đã đồng bộ schema/seed, tên chứa tv5-ui-; chạy ứng dụng bằng DATABASE_URL của snapshot trên cổng 3016. Script từ chối chạy fixture nếu URL không có tiền tố này. Sau đó chạy cùng DATABASE_URL:

```powershell
node src/features/purchase/testing/run-browser-tests.mjs
```

Có thể đặt TV5_E2E_CASES thành danh sách mã cách nhau bằng dấu phẩy để chạy lại ca cụ thể. Full run hiện trả exit code 1 vì lỗi TV5-UI-01 chưa được TV4 sửa; không sửa kỳ vọng hoặc đổi Fail thành Pass để làm xanh báo cáo.
