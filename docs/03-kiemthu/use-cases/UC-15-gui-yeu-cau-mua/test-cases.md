# Test Cases - UC-15: Gửi yêu cầu mua

- **Nguồn đặc tả:** [UC-15/dac-ta.md](../../../01-phantich/use-cases/UC-15-gui-yeu-cau-mua/dac-ta.md).
- **Endpoint liên quan:** `POST /api/purchase-requests`; PATCH hủy chỉ dùng chuẩn bị chu kỳ gửi lại.
- **Quy tắc thiết kế kiểm chứng:** Phân quyền, tin ACTIVE khác chủ, giá nguyên, chống trùng PENDING,
  transaction nguyên tử, cảnh báo giá thấp và gộp thông báo 60 giây.
- **Test thực thi:** [tests/purchase.test.ts](../../../../tests/purchase.test.ts).
- **Quy ước bằng chứng:** Mã TC đầu dòng là mã tài liệu mới; cột Cách test ghi đúng mã `it` hiện có,
  gồm cả TC-F05 cũ. Một `it` có thể kiểm chứng nhiều dòng qua các assertion/nhánh dữ liệu;
  không coi số dòng tài liệu là số test Vitest mới. Pass chỉ áp dụng phạm vi nêu trong dòng, không bao gồm UI nếu chỉ chạy API.
- **Fixture:** A=buyer USER/ACTIVE, B=seller SELLER/ACTIVE, C=người mua khác, L=LOCKED;
  X thuộc B, ACTIVE, giá P=8.500.000 VND. Fixture tạo bằng UUID, không dùng để đăng nhập UI.
  Ca ADMIN đổi role của C trong test rồi khôi phục. Mỗi ca reset đúng dữ liệu fixture, không reset dev.db.
- **UI thủ công:** dùng tài khoản demo thành viên và tin ACTIVE khác chủ trong DB local,
  ghi lại tài khoản/tin/giá thực tế. Không dùng ảnh Sprint cũ làm bằng chứng cho giao diện mới.

## 1. `US-15.1` - Gửi theo giá niêm yết hoặc thương lượng

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
|---|---|---|---|---|---|---|---|
| **TC-15.1.1-1** | `AC-15.1.1` | Happy Path | A, X; offeredPrice=0, message hợp lệ; chưa có PENDING | Gọi POST, đọc response và bản ghi | 201; PENDING của A; giá lưu P; transaction null; Listing vẫn ACTIVE | Vitest `TC-F05-01-01-01-1` | Pass |
| **TC-15.1.1-2** | `AC-15.1.1` | Happy Path | Phiên A nhưng body thêm buyerId=C và status=ACCEPTED | Gọi POST rồi kiểm tra DTO/DB | 201; buyerId vẫn A, status vẫn PENDING; không lấy quyền từ body | Vitest `TC-F05-01-01-01-1` | Pass |
| **TC-15.1.1-3** | `AC-15.1.1` | Happy Path | A, X; chưa có yêu cầu cùng cặp trong 60 giây | Gọi POST rồi đọc notification fixture | Đúng một PURCHASE_REQUEST_RECEIVED gửi B, link /transactions, chưa đọc | Vitest `TC-F05-04-01-06-1` | Pass |
| **TC-15.1.1-4** | `AC-15.1.1` | Happy Path | A, X; message gồm đúng 500 ký tự a, giá 0 | Gọi POST | 201; không từ chối vì độ dài lời nhắn đúng biên | Vitest `TC-F05-01-01-03-2` | Pass |
| **TC-15.1.1-5** | `AC-15.1.1` | Happy Path | Đăng nhập thành viên, mở tin ACTIVE khác chủ, chưa có PENDING của mình | Mở modal, chọn niêm yết, gửi rồi mở trang yêu cầu | POST 201, modal đóng, yêu cầu PENDING hiển thị với đúng tin/người bán và giá; ghi ảnh và Network | Playwright `TC-15.1.1-5` ([light](evidence/TC-15.1.1-5-light.png), [dark](evidence/TC-15.1.1-5-dark.png)) | Pass |
| **TC-15.1.2-1** | `AC-15.1.2` | Alternative | P=8.500.000, giá đề nghị 849.999 | Gọi isLowPurchaseOffer | true vì thấp hơn 10%; đây là kiểm tra hàm quyết định, chưa xác nhận cảnh báo đã render | Vitest `TC-15.1.2-1` | Pass |
| **TC-15.1.2-2** | `AC-15.1.2` | Alternative | A, X; offeredPrice=7.000.000 | Gọi POST | 201; giữ giá thương lượng 7.000.000, không thay bằng P | Vitest `TC-F05-01-01-01-1` | Pass |
| **TC-15.1.2-3** | `AC-15.1.2` | Alternative | A, X; offeredPrice=2.147.483.647 | Gọi POST | 201, giữ giá nguyên ở biên trên hợp lệ | Vitest `TC-F05-01-01-01-1` | Pass |
| **TC-15.1.2-4** | `AC-15.1.2` | Alternative | Mở form mua tin khác chủ, biết giá P thực tế | Chọn thương lượng, nhập số nguyên dương nhỏ hơn 0,1P | Hiện cảnh báo giá dưới 10%, vẫn cho gửi nếu dữ liệu hợp lệ; không tự áp sàn 10% | Playwright `TC-15.1.2-4` ([light](evidence/TC-15.1.2-4-light.png), [dark](evidence/TC-15.1.2-4-dark.png)) | Fail |
| **TC-15.1.2-5** | `AC-15.1.2` | Alternative | Modal đang mở, chưa xác nhận gửi | Đóng modal; quan sát Network và danh sách | Không có POST tạo yêu cầu, không phát thông báo mới | Playwright `TC-15.1.2-5` ([light](evidence/TC-15.1.2-5-light.png)) | Pass |
| **TC-15.1.3-1** | `AC-15.1.3` | Exception | C được đặt ADMIN/ACTIVE, X khác chủ | Gọi POST và gọi service trực tiếp với C | 403 FORBIDDEN; không yêu cầu mới và không thông báo cho B | Vitest `TC-15.1.3-1` | Pass |
| **TC-15.1.3-2** | `AC-15.1.3` | Exception | Phiên B, X thuộc B | Gọi POST mua X | 403 FORBIDDEN; không tạo yêu cầu tự mua | Vitest `TC-F05-01-01-03-1` | Pass |
| **TC-15.1.3-3** | `AC-15.1.3` | Exception | Không cookie; body hợp lệ | Gọi POST | 401 UNAUTHENTICATED; không ghi yêu cầu | Vitest `TC-F05-01-01-03-1` | Pass |
| **TC-15.1.3-4** | `AC-15.1.3` | Exception | Phiên L có tài khoản LOCKED | Gọi POST | 403 FORBIDDEN; không ghi yêu cầu | Vitest `TC-F05-01-01-03-1` | Pass |
| **TC-15.1.3-5** | `AC-15.1.3` | Exception | Phiên A, Origin=https://other.example | Gọi POST | 403 FORBIDDEN vì sai nguồn; không tạo yêu cầu | Vitest `TC-F05-01-01-03-1` | Pass |
| **TC-15.1.3-6** | `AC-15.1.3` | Exception | A, X; offeredPrice=-1 | Gọi POST | 400 VALIDATION_ERROR; không ghi yêu cầu | Vitest `TC-F05-01-01-03-2` | Pass |
| **TC-15.1.3-7** | `AC-15.1.3` | Exception | A, X; offeredPrice=1.5 | Gọi POST | 400 VALIDATION_ERROR vì giá không nguyên | Vitest `TC-F05-01-01-03-2` | Pass |
| **TC-15.1.3-8** | `AC-15.1.3` | Exception | A, X; offeredPrice là chuỗi "100" | Gọi POST | 400 VALIDATION_ERROR, không ép chuỗi thành giá | Vitest `TC-F05-01-01-03-2` | Pass |
| **TC-15.1.3-9** | `AC-15.1.3` | Exception | A, X; offeredPrice=2.147.483.648 | Gọi POST | 400 VALIDATION_ERROR vì vượt miền Int | Vitest `TC-F05-01-01-03-2` | Pass |
| **TC-15.1.3-10** | `AC-15.1.3` | Exception | A, X; message gồm 501 ký tự a | Gọi POST | 400 VALIDATION_ERROR, không tạo yêu cầu | Vitest `TC-F05-01-01-03-2` | Pass |
| **TC-15.1.3-11** | `AC-15.1.3` | Exception | A, listingId không tồn tại, giá 0 | Gọi POST | 404 NOT_FOUND, không tạo yêu cầu | Vitest `TC-F05-01-01-03-2` | Pass |
| **TC-15.1.3-12** | `AC-15.1.3` | Exception | A; body là ký tự mở ngoặc nhọn chưa đóng | Gửi POST có JSON hỏng | 400 VALIDATION_ERROR, message về JSON không hợp lệ | Vitest `TC-F05-01-01-03-2` | Pass |
| **TC-15.1.4-1** | `AC-15.1.4` | Timeout | Form đã nhập giá/lời nhắn; chặn request bằng DevTools | Bật Offline rồi gửi | Khi fetch lỗi, hiện lỗi kết nối, mở lại nút và giữ dữ liệu; không tự báo thành công | Playwright `TC-15.1.4-1` ([light](evidence/TC-15.1.4-1-light.png)) | Pass |
| **TC-15.1.4-2** | `AC-15.1.4` | Timeout | Form mở từ trước; cookie phiên bị xóa/hết hạn | Gửi form | API 401, giao diện chuyển /login; không coi việc chuyển trang là gửi thành công | Playwright `TC-15.1.4-2` ([light](evidence/TC-15.1.4-2-light.png)) | Pass |
| **TC-15.1.4-3** | `AC-15.1.4` | Timeout | Server có thể đã commit POST nhưng phản hồi bị ngắt | Gửi rồi làm mất phản hồi; tải danh sách trước khi thử lại | Có thể thấy PENDING đã tạo; nếu có, gửi lại bị 409 và không sinh trùng | Playwright `TC-15.1.4-3` ([light](evidence/TC-15.1.4-3-light.png)) | Pass |
| **TC-15.1.5-1** | `AC-15.1.5` | Conflict | A, X chưa có PENDING; một tiến trình local | Gửi ba POST bằng Promise.all | Đúng một 201, hai 409; một PENDING và một thông báo; C vẫn gửi được sau đó | Vitest `TC-15.1.5-1` | Pass |
| **TC-15.1.5-2** | `AC-15.1.5` | Conflict | A đã có PENDING chưa quá hạn trên X | Gửi thêm POST tuần tự | 409 CONFLICT; vẫn chỉ một yêu cầu của A trên X | Vitest `TC-F05-01-01-02-2` | Pass |
| **TC-15.1.5-3** | `AC-15.1.5` | Conflict | X có status SOLD, A khác chủ | Gọi POST | 409 CONFLICT; không nhận yêu cầu mới trên tin cuối vòng đời | Vitest `TC-F05-01-01-02-2` | Pass |

## 2. `US-15.2` - Gửi lại và hạn chế spam thông báo

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
|---|---|---|---|---|---|---|---|
| **TC-15.2.1-1** | `AC-15.2.1` | Alternative | A có yêu cầu quá hạn trên X; X ACTIVE | Gửi/hủy ba chu kỳ trong 60 giây, rồi đặt fixture ra ngoài cửa sổ và gửi lại | Mỗi POST/PATCH hợp lệ thành công; thông báo nhận yêu cầu chỉ một trong cửa sổ, tăng thêm một ngoài cửa sổ; hết hạn không làm kẹt PENDING | Vitest `TC-15.2.1-1` | Pass |
| **TC-15.2.1-2** | `AC-15.2.1` | Alternative | Yêu cầu cũ CANCELLED của A trên X | Gọi POST gửi lại | 201, ID mới khác ID cũ; bản ghi cũ vẫn CANCELLED | Vitest `TC-F05-01-01-02-1` | Pass |
| **TC-15.2.1-3** | `AC-15.2.1` | Alternative | Yêu cầu cũ REJECTED của A trên X | Gọi POST gửi lại | 201, ID mới khác ID cũ; bản ghi cũ vẫn REJECTED | Vitest `TC-F05-01-01-02-1` | Pass |
| **TC-15.2.1-4** | `AC-15.2.1` | Exception | A, X; helper ghi thông báo thật rồi ném lỗi | Gọi createPurchaseRequest và bắt lỗi | Service reject; DB không còn yêu cầu mới hay thông báo; Listing vẫn ACTIVE | Vitest `TC-F05-04-01-08-1` | Pass |

## 3. Phân vùng và giá trị biên

| Dữ liệu | Vùng hợp lệ / không hợp lệ | Kết quả mong đợi | Bằng chứng hiện có |
|---|---|---|---|
| Giá -1 / 0 | -1 lỗi; 0 hợp lệ theo niêm yết | 400 / 201 | TC-15.1.3-6 / TC-15.1.1-1 |
| Giá 1 | Hợp lệ theo parser, đồng thời thuộc vùng cảnh báo nếu P lớn | API chấp nhận khi đủ điều kiện; UI cảnh báo | Pass: API và hàm cảnh báo trong TC-15.1.2-6, thêm ngày 13/12/2026 |
| Giá 2.147.483.647 / 2.147.483.648 | Biên trên hợp lệ / vượt biên | 201 / 400 | TC-15.1.2-3 / TC-15.1.3-9 |
| Giá chuỗi, null, boolean, số thập phân | Không hợp lệ | 400, không ép kiểu | TC-F05-01-01-03-2 có từng dữ liệu trong vòng lặp; bảng chính chọn đại diện riêng |
| 849.999 / 850.000 / 850.001 với P=8.500.000 | Dưới / bằng / trên 10% | isLowPurchaseOffer true / false / false | Cả ba giá trị có assertion trong TC-15.1.2-1; form gửi lại TV5 Pass, modal chi tiết TV4 Fail ở TC-15.1.2-4 |
| Message 500 / 501 ký tự a | Hợp lệ / vượt độ dài | 201 / 400 | TC-15.1.1-4 / TC-15.1.3-10 |

## 4. Thực thi và bàn giao

Tổng 32 dòng TC truy vết đủ 6/6 AC: 31 Pass, 1 Fail, không còn ca Chưa chạy trong bảng chính.
TC-15.1.2-4 Fail ở modal chi tiết của TV4; form gửi lại TV5 đã kiểm chứng cảnh báo đúng cả Light/Dark.
Đây là số ca tài liệu, không phải 32 `it` tự động hay xác nhận toàn bộ AC đã nghiệm thu UI.

Chạy trên CSDL kiểm thử riêng đã đồng bộ schema/seed; không ghi đè `.env` và không reset DB đang demo.
Từ PowerShell có thể dùng DATABASE_URL riêng cho phiên lệnh rồi chạy:

```powershell
npm.cmd run check
```

Các dòng Pass đối chiếu kết quả chạy ngày 13/12/2026 và mã test ở cột Cách test.
Các ca UI/mạng đã chạy bằng Chrome headless với fixture USER/ACTIVE TV5 Browser Buyer/Seller.
Các ca mất mạng dùng context.setOffline; mất phản hồi sau commit dùng route.fetch rồi abort.
Ca phiên hết hạn được mô phỏng bằng xóa cookie khi modal còn mở.
[Báo cáo thực thi và lỗi tích hợp](./evidence/test-execution.md) lưu phạm vi, ảnh và kết quả. Không nâng Fail thành Pass từ kết quả component riêng.
Test đồng thời hiện chỉ xác nhận trong một tiến trình local, không chứng minh UNIQUE cấp DB đa tiến trình.

## 5. Hồi quy V2 - TV5-04 (19/12/2026)

| Phạm vi | Kết quả mong đợi | Bằng chứng tự động | Kết quả |
|---|---|---|---|
| Chủ tin LOCKED nhưng listing ACTIVE | POST 409 CONFLICT, không tạo yêu cầu hoặc thông báo | Vitest purchase: `TV5-01: chặn người bán LOCKED dù tin vẫn ACTIVE, không ghi yêu cầu hay thông báo` | Pass |
| DTO sau POST yêu cầu PENDING | buyer.phone=null, không lộ số điện thoại gốc | Vitest purchase: `TV5-01: không lộ phone của yêu cầu PENDING/REJECTED qua API hoặc danh sách server` | Pass |

Đối chiếu V2: `npm.cmd run check` đạt 568/568 test trong 16 file; purchase 32/32, notification 17/17.
Vitest tự dùng `prisma/test.db` và global setup đồng bộ schema/seed, tách khỏi `prisma/dev.db`.
Kết quả và ảnh giao diện ngày 13/12 ở mục trên là lịch sử; chưa kiểm thử lại UI V2 trong lượt này.
