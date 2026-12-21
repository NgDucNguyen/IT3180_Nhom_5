# Biên bản kiểm thử giao diện mạng chậm/lỗi - TV7 V2

Ngày kiểm tra: **21/12/2026**. Người phụ trách: **Nguyễn Đăng Minh - 202416567 (TV7)**.

## 1. Môi trường và phạm vi

- Code nghiệp vụ: `da37199a50bfb058c65fbb7a98700a3422f8eec1`, nền nhánh `v2`; không sửa nghiệp vụ để tạo ảnh.
- Next.js 16.4.6 chạy production local; Chrome headless 159.0.8154.110, Node v26.13.1, Windows.
- Viewport 1440 × 1050; chạy hai ca ở cả Light và Dark Mode: **4/4 lượt đạt**.
- CSDL là bản sao `test.db` riêng trong thư mục kiểm thử. Fixture hai thành viên, hai tin ACTIVE và một đề nghị PENDING được tạo riêng. Không tác động `dev.db` hoặc dữ liệu demo của người dùng.
- Ảnh là ảnh chụp thật qua Chrome DevTools Protocol, không chỉnh sửa nội dung ảnh. [Kết quả máy đọc và mã SHA-256 của ảnh](./result.json).

## 2. TC-21.4.4-1 - Lưu chỉnh sửa bị chậm hoặc mất kết nối

1. Đăng nhập bằng API thật, mở `/exchanges`, chọn Chỉnh sửa đề nghị, nhập tiền bù và lời nhắn mới.
2. CDP giữ request PATCH ở tầng mạng trước khi gửi tới server, không thay bộ đếm giờ trong ứng dụng. Chờ timeout thật 15 giây.
3. Kiểm tra lỗi xuất hiện trong modal, tiền bù/lời nhắn còn nguyên, aria-busy trở lại false và nút Lưu thay đổi hoạt động lại. Chỉ có một lần gửi PATCH, không tự retry.
4. Đối chiếu DB: đề nghị, thời hạn, hai tin, số Transaction và Notification giữ nguyên trong lần lỗi. Trong phép thử này request bị giữ trước server, vì vậy chứng minh được không ghi; không suy rộng rằng mọi timeout thực tế đều chưa commit.
5. Cho một lần lưu tiếp theo thất bại ngay với InternetDisconnected ở tầng mạng, kiểm tra DB không đổi và chụp ảnh.
6. Bỏ can thiệp mạng, người kiểm thử chủ động bấm Lưu thay đổi. Lưu thành công một lần, thêm đúng một thông báo, giữ createdAt. Không chấp nhận/từ chối hoặc tạo giao dịch.

| Chế độ | Thời gian từ bấm Lưu đến lỗi timeout | Kết quả |
| --- | ---: | --- |
| Light | 15.041 ms (khoảng 15,04 giây) | Pass |
| Dark | 15.042 ms (khoảng 15,04 giây) | Pass |

## 3. TC-22.3.4-1 - Tải danh sách chậm/lỗi và phục hồi

1. Proxy local chuyển tiếp dữ liệu thật từ Next; tạm giữ phần tiếp theo của luồng HTML sau shell/fallback. Không chèn hoặc dựng lại giao diện giả.
2. Trình duyệt hiển thị `Đang tải đề nghị trao đổi...`, skeleton và aria-busy=true. Chụp ảnh trước khi thả phần dữ liệu còn lại; sau đó danh sách hiện bình thường.
3. Chỉ trên DB kiểm thử riêng, tạm đổi tên bảng `exchange_offers` để gây lỗi truy vấn thật P2021 khi tải lại trang. Đây là fault injection cho nhánh lỗi tải dữ liệu, không phải sửa schema.prisma hay gây lỗi DB thật của dự án.
4. Quan sát error boundary `Chưa tải được đề nghị trao đổi` và nút `Thử tải lại` ở cả hai chế độ.
5. Khôi phục tên bảng rồi chủ động bấm Thử tải lại. Danh sách và bảng so sánh hiện lại, error boundary biến mất.
6. Đối chiếu request và DB: không tự gửi accept/reject/cancel/PATCH; không đổi đề nghị, tiền bù, tin đăng, Transaction hoặc Notification trong toàn bộ lượt đọc/phục hồi.

| Chế độ | Skeleton thật | Error boundary thật | Thử tải lại phục hồi | DB và request ghi |
| --- | --- | --- | --- | --- |
| Light | Pass | Pass | Pass | Không phát sinh thay đổi |
| Dark | Pass | Pass | Pass | Không phát sinh thay đổi |

Phạm vi kết luận: kiểm chứng nhánh tải chậm và lỗi truy vấn server của trang, không khẳng định đã mô phỏng mọi dạng mất mạng/DNS của trình duyệt. Lỗi P2021 trong log là lỗi được chủ động tạo trong DB thử nghiệm và đã khôi phục; không phải lỗi đang tồn tại trên DB demo.

## 4. Ảnh minh chứng

### TC-21 - Light

![tc-21 timeout light](tc-21-timeout-light.png)

![tc-21 offline light](tc-21-offline-light.png)

![tc-21 recovered light](tc-21-recovered-light.png)

### TC-21 - Dark

![tc-21 timeout dark](tc-21-timeout-dark.png)

![tc-21 offline dark](tc-21-offline-dark.png)

![tc-21 recovered dark](tc-21-recovered-dark.png)

### TC-22 - Light

![tc-22 loading light](../../../UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/evidence/ui-network-20261221/tc-22-loading-light.png)

![tc-22 error light](../../../UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/evidence/ui-network-20261221/tc-22-error-light.png)

![tc-22 recovered light](../../../UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/evidence/ui-network-20261221/tc-22-recovered-light.png)

### TC-22 - Dark

![tc-22 loading dark](../../../UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/evidence/ui-network-20261221/tc-22-loading-dark.png)

![tc-22 error dark](../../../UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/evidence/ui-network-20261221/tc-22-error-dark.png)

![tc-22 recovered dark](../../../UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/evidence/ui-network-20261221/tc-22-recovered-dark.png)

## 5. Chạy lại

Từ thư mục gốc repository trên Windows, sau khi đã cài dependency:

```powershell
npm.cmd run check
npm.cmd run build
node docs/03-kiemthu/use-cases/UC-21-gui-va-huy-de-nghi-trao-doi/evidence/ui-network-20261221/run-ui-network.mjs
```

Cần Python 3 (sqlite3 chuẩn), Node và Chrome tại Program Files/Google/Chrome/Application/chrome.exe. Không cài thêm thư viện. Script tự tạo thư mục tạm, sao chép test.db bằng SQLite backup, dùng port/profile Chrome riêng và tự dừng server/Chrome của phép thử. Có thể đặt TV7_UI_AUDIT_DIR vào **thư mục mới ngoài repo**; không dùng lại thư mục có isolated-ui.db. Không chạy db:reset trên dữ liệu demo.

## 6. Phạm vi bàn giao

Hai dòng TC được đổi từ Chưa chạy thành Pass dựa trên kết quả trên, kèm nguồn và ngày kiểm tra. Kết quả nghiệm thu V1 trước đây vẫn được giữ theo mốc lịch sử. Các ảnh, JSON, script và biên bản thuộc vùng kiểm thử UC-21/22 của TV7. Không đổi main hoặc v2; đưa qua nhánh riêng để review trước khi merge vào v2.

## 7. Kiểm tra sau khi bổ sung minh chứng

- Script tái hiện đính kèm đã được chạy lại từ thư mục gốc dự án với DB riêng mới: 4/4 lượt Light/Dark tiếp tục Pass.
- `npm.cmd run check` sau khi áp dụng tài liệu và script: typecheck, ESLint và Vitest đều đạt; **18/18 file, 675/675 test** (24,97 giây).
- Chỉ bổ sung/sửa hồ sơ kiểm thử trong UC-21/22. Code nghiệp vụ không đổi; không yêu cầu build lại vì ảnh UI đã chạy trên production build cùng code `da37199`.
