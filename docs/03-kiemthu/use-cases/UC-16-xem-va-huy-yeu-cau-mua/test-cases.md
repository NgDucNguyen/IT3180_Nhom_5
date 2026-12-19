# Test Cases - UC-16: Xem và hủy yêu cầu mua

- **Nguồn đặc tả:** [UC-16/dac-ta.md](../../../01-phantich/use-cases/UC-16-xem-va-huy-yeu-cau-mua/dac-ta.md).
- **Endpoint liên quan:** `GET /api/purchase-requests`, `PATCH /api/purchase-requests/[id]/cancel`.
  Page `/buyer/requests` gọi service trực tiếp; accept của TV6 chỉ dùng để chuẩn bị ca trạng thái vừa đổi.
- **Quy tắc thiết kế kiểm chứng:** Phạm vi người mua, count cùng bộ lọc, phân trang,
  hủy có điều kiện, không ghi đè ACCEPTED, lazy reconcile bảy ngày và rollback thông báo.
- **Test thực thi:** [tests/purchase.test.ts](../../../../tests/purchase.test.ts).
- **Fixture:** A=buyer USER/ACTIVE, B=seller, C=buyer khác, L=LOCKED; X thuộc B, ACTIVE,
  giá 8.500.000. R là yêu cầu mua fixture; thời điểm tạo có thể đặt riêng cho ca hết hạn.
  Fixture UUID và Transaction sinh trong ca accept được dọn theo listingId riêng, không dọn DB demo.
- **Quy ước bằng chứng:** Mã tài liệu mới được đối chiếu với `it` ghi ở cột Cách test;
  Pass backend không có nghĩa đã quan sát giao diện. Số dòng TC khác số `it` Vitest.

## 1. `US-16.1` - Xem, lọc và hủy yêu cầu của mình

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
|---|---|---|---|---|---|---|---|
| **TC-16.1.1-1** | `AC-16.1.1` | Happy Path | A có hai PENDING và một CANCELLED; C có một PENDING khác | GET status=PENDING, page=1, limit=1, thêm buyerId=C | 200; chỉ R mới nhất của A, total=2; buyerId query không đổi phạm vi; có listing/seller, không passwordHash | Vitest `TC-F05-02-01-01-1` | Pass |
| **TC-16.1.1-2** | `AC-16.1.1` | Happy Path | Giữ fixture ca danh sách, hai PENDING của A còn hạn | GET status=PENDING, page=2, limit=1 | 200; R cũ hơn trên trang 2, không lặp R mới nhất | Vitest `TC-F05-02-01-01-1` | Pass |
| **TC-16.1.1-3** | `AC-16.1.1` | Happy Path | A có ba yêu cầu khác trạng thái | GET không truyền bộ lọc | 200; total=3, page=1, limit=20; mọi item thuộc A | Vitest `TC-F05-02-01-01-1` | Pass |
| **TC-16.1.1-4** | `AC-16.1.1` | Happy Path | R thuộc A, PENDING; X ACTIVE | PATCH cancel bằng phiên A; đọc DB | 200; R thành CANCELLED; X vẫn ACTIVE, không xóa R | Vitest `TC-F05-03-01-01-1` | Pass |
| **TC-16.1.1-5** | `AC-16.1.1` | Happy Path | R PENDING; chưa có hủy khác cùng cặp trong 60 giây | Hủy R rồi truy vấn notification fixture | Một PURCHASE_REQUEST_CANCELLED gửi B, link /transactions; hủy lại không phát thêm | Vitest `TC-F05-04-01-07-1` | Pass |
| **TC-16.1.1-6** | `AC-16.1.1` | Happy Path | Thành viên đã gửi yêu cầu; có một PENDING còn hạn | Mở /buyer/requests, kiểm tra thẻ, chọn hủy và xác nhận | Đúng tên tin/người bán, hai giá và badge; PATCH 200, sau refresh chuyển CANCELLED và mất nút hủy | Playwright `TC-16.1.1-6` ([light](evidence/TC-16.1.1-6-light.png), [dark](evidence/TC-16.1.1-6-dark.png)) | Pass |
| **TC-16.1.2-1** | `AC-16.1.2` | Alternative | A không có ACCEPTED trong fixture | GET status=ACCEPTED, page=2, limit=1 | 200; items=[], total=0; không trả 404 | Vitest `TC-F05-02-01-01-1` | Pass |
| **TC-16.1.2-2** | `AC-16.1.2` | Alternative | Hộp thoại hủy R đang mở trên UI | Chọn đóng/hủy bỏ, kiểm tra Network và tải lại | Không gửi PATCH, R vẫn PENDING nếu không có thao tác khác | Playwright `TC-16.1.2-2` ([light](evidence/TC-16.1.2-2-light.png)) | Pass |
| **TC-16.1.2-3** | `AC-16.1.2` | Alternative | Page cuối chỉ còn một mục khớp bộ lọc PENDING | Hủy mục cuối, chờ refresh | Page chuyển về trang cuối hợp lệ và giữ bộ lọc/limit, không kẹt trang rỗng vượt tổng | Playwright `TC-16.1.2-3` ([light](evidence/TC-16.1.2-3-light.png)) | Pass |
| **TC-16.1.3-1** | `AC-16.1.3` | Exception | Guest không có phiên | GET hộp gửi | 401 UNAUTHENTICATED; không trả dữ liệu riêng tư | Vitest `TC-F05-02-01-02-1` | Pass |
| **TC-16.1.3-2** | `AC-16.1.3` | Exception | Phiên L có tài khoản LOCKED | GET hộp gửi | 403 FORBIDDEN | Vitest `TC-F05-02-01-02-1` | Pass |
| **TC-16.1.3-3** | `AC-16.1.3` | Exception | A; query status=INVALID | GET hộp gửi | 400 VALIDATION_ERROR, không suy ra một trạng thái mới | Vitest `TC-F05-02-01-02-1` | Pass |
| **TC-16.1.3-4** | `AC-16.1.3` | Exception | R PENDING thuộc A, caller C | PATCH cancel R bằng phiên C | 403 FORBIDDEN; R không bị hủy | Vitest `TC-F05-03-01-02-1` | Pass |
| **TC-16.1.3-5** | `AC-16.1.3` | Exception | A; ID yêu cầu không tồn tại | PATCH cancel ID thiếu | 404 NOT_FOUND | Vitest `TC-F05-03-01-02-1` | Pass |
| **TC-16.1.3-6** | `AC-16.1.3` | Exception | A; R PENDING; Origin khác ứng dụng | PATCH cancel R | 403 FORBIDDEN; R vẫn PENDING | Vitest `TC-F05-03-01-02-1` | Pass |
| **TC-16.1.4-1** | `AC-16.1.4` | Timeout | Hộp thoại hủy trên UI, request bị chặn bởi Offline | Xác nhận hủy rồi chờ fetch kết thúc lỗi | Hiện lỗi kết nối, mở lại thao tác; tải lại xác định trạng thái, không giả định DB chưa commit | Playwright `TC-16.1.4-1` ([light](evidence/TC-16.1.4-1-light.png)) | Pass |
| **TC-16.1.4-2** | `AC-16.1.4` | Timeout | UI đang có R nhưng cookie phiên đã hết hạn/xóa | Xác nhận hủy | API 401 và UI chuyển /login; không báo đã hủy thành công | Playwright `TC-16.1.4-2` ([light](evidence/TC-16.1.4-2-light.png)) | Pass |
| **TC-16.1.5-1** | `AC-16.1.5` | Conflict | R PENDING của A, một tiến trình local | Promise.all hai PATCH cancel cùng R | Đúng một 200 và một 409; chỉ một thông báo hủy gửi B | Vitest `TC-16.1.5-1` | Pass |
| **TC-16.1.5-2** | `AC-16.1.5` | Conflict | UI giữ R=PENDING nhưng acceptPurchaseRequest của B vừa commit | Gọi accept thật, sau đó PATCH cancel bằng A | 409; R vẫn ACCEPTED; đúng một Transaction, X vẫn IN_TRANSACTION; không phát thông báo hủy | Vitest `TC-16.1.5-2` | Pass |
| **TC-16.1.5-3** | `AC-16.1.5` | Conflict | R đã REJECTED | PATCH cancel bằng A | 409 CONFLICT, R vẫn REJECTED | Vitest `TC-F05-03-01-02-1` | Pass |

Ca TC-16.1.5-2 là accept **đã commit trước** khi gửi lệnh hủy từ màn hình cũ.
Không coi ca này là bằng chứng hai transaction accept/cancel chạy đua đa tiến trình.
Ca kiểm thử hủy sau ACCEPTED/CANCELLED cũng có trong vòng lặp của TC-F05-03-01-02-1.

## 2. `US-16.2` - Đối soát yêu cầu chờ quá hạn

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
|---|---|---|---|---|---|---|---|
| **TC-16.2.1-1** | `AC-16.2.1` | Happy Path | R của A PENDING, createdAt bằng thời điểm chuẩn bị trừ bảy ngày | Gọi getBuyerPurchaseRequests rồi gọi lại; đọc DB/notification | R thành CANCELLED; hai thông báo cho A/B, không nhân khi đọc lại; X không đổi | Vitest `TC-16.2.1-1` | Pass |
| **TC-16.2.2-1** | `AC-16.2.2` | Alternative | R của A có tuổi bảy ngày trừ 60 giây tại lúc chuẩn bị | Đọc danh sách ngay trong test | R còn PENDING và được trả trong bộ lọc PENDING | Vitest `TC-16.2.1-1` | Pass |
| **TC-16.2.2-2** | `AC-16.2.2` | Alternative | R của C đã quá hạn, A đọc hộp gửi của A | Gọi getBuyerPurchaseRequests cho A trước khi B đọc hộp nhận | R của C vẫn PENDING vì ngoài phạm vi A; khi B đọc hộp nhận mới đối soát R đó | Vitest `TC-16.2.1-1` | Pass |
| **TC-16.2.2-3** | `AC-16.2.2` | Alternative | R cũ ACCEPTED, tuổi lớn hơn bảy ngày; không gây lỗi helper | Đọc danh sách và đối chiếu R | R vẫn ACCEPTED sau một lần đối soát thành công; không thông báo hết hạn cho R | Vitest `TC-16.2.2-3` | Pass |
| **TC-16.2.2-4** | `AC-16.2.2` | Alternative | R cũ REJECTED, tuổi lớn hơn bảy ngày | Đọc danh sách và đối chiếu R | Giữ REJECTED, không phát thông báo hết hạn | Vitest `TC-16.2.2-4` | Pass |
| **TC-16.2.2-5** | `AC-16.2.2` | Alternative | R cũ CANCELLED, tuổi lớn hơn bảy ngày | Đọc danh sách và đối chiếu R | Giữ CANCELLED, không phát thông báo hết hạn lần nữa | Vitest `TC-16.2.2-5` | Pass |
| **TC-16.2.3-1** | `AC-16.2.3` | Exception | R PENDING quá hạn; helper thông báo ném lỗi; có thêm R ACCEPTED cũ | Gọi getBuyerPurchaseRequests và bắt lỗi | Service reject; R PENDING không bị đổi do rollback; không notification; R ACCEPTED giữ nguyên | Vitest `TC-16.2.3-1` | Pass |

Đã bổ sung ba test riêng TC-16.2.2-3/4/5 để xác nhận trạng thái cuối được giữ nguyên
sau đối soát thành công, không dùng test rollback làm bằng chứng thay thế.

## 3. Biên phân trang và thời hạn

| Dữ liệu | Kết quả mong đợi | Bằng chứng / giới hạn |
|---|---|---|
| page=1/2, limit=1, có hai PENDING | Mỗi trang một yêu cầu, mới trước, total=2 | TC-16.1.1-1/2 |
| page=0.5, limit=0.5 | Module chuẩn hóa thành page=1, limit=20 | Có assertion trong TC-F05-02-01-01-1 |
| page rất lớn làm tràn safe integer | API 400, không truyền skip lỗi xuống Prisma | Pass: TC-16.1.3-7 gọi GET purchase thật và nhận 400 |
| Tuổi R nhỏ hơn bảy ngày 60 giây | Không hủy khi truy vấn ngay | TC-16.2.2-1 |
| createdAt đặt ở thời điểm chuẩn bị trừ bảy ngày | Khi gọi service sau đó, R đủ hạn và bị hủy | TC-16.2.1-1; đồng hồ thật có thời gian trôi |
| Đúng cutoff -1 ms / bằng cutoff / +1 ms với đồng hồ cố định | Lần lượt chưa hủy / hủy / hủy theo tuổi | Pass: TC-16.2.1-2 cố định Date, kiểm tra cả ba phía của cutoff và đúng bốn thông báo cho hai yêu cầu hết hạn |

## 4. Thực thi và bàn giao

Kết quả lịch sử ngày 13/12/2026: tổng 27 dòng TC truy vết đủ 8/8 AC, 27 Pass trong bảng chính.
Không coi việc có dòng TC cho mỗi AC là bằng chứng mọi nhánh UI/biên đã chạy xong.

Chạy `npm.cmd run check` với DATABASE_URL trỏ CSDL kiểm thử riêng đã đồng bộ schema/seed.
Ngày chạy đối chiếu: 13/12/2026. Pass của Vitest chỉ xác nhận backend;
Pass của Playwright xác nhận đúng phạm vi giao diện đã thực thi ở cột Cách test.

Bằng chứng hồi quy bổ sung đã có trong TC-F05-04-01-08-2: helper ghi thông báo rồi
ném lỗi trong hủy thủ công phải rollback R về PENDING. Giữ mã cũ thay vì đổi lịch sử test.
Không thay service accept của TV6; kiểm tra deadline trước accept trực tiếp là điểm phối hợp còn cần TV6 xử lý.
Các ca UI đã chạy Chrome headless, fixture riêng; ảnh trong evidence của UC này.
Ca hủy thành công chờ RSC refresh hoàn tất trước khi kiểm tra nút, không coi thông báo thành công tức thời là DOM đã cập nhật.
[Báo cáo thực thi chung](../UC-15-gui-yeu-cau-mua/evidence/test-execution.md).

## 5. Hồi quy V2 - TV5-04 (19/12/2026)

| Phạm vi | Kết quả mong đợi | Bằng chứng tự động | Kết quả |
|---|---|---|---|
| GET box=received, status=PENDING, limit=1 | data.items/page/limit/total; dữ liệu đúng chủ tin; trang vượt trả rỗng | Vitest purchase: `TV5-01: received lọc, phân trang ổn định và chỉ trả yêu cầu trên tin của người bán hiện tại` | Pass |
| Các yêu cầu trùng createdAt; có listing thuộc người bán khác | id DESC làm khóa phụ, không lặp/bỏ sót hoặc lộ hộp nhận người khác; box sai 400, LOCKED 403 | Vitest purchase: `TV5-04: received không lặp hoặc bỏ sót khi trùng createdAt, không nhận tin của người bán khác` | Pass |
| DTO hộp nhận và server list | PENDING/REJECTED có buyer.phone=null; ACCEPTED giữ phone, không sửa phone gốc | Vitest purchase: `TV5-01: không lộ phone của yêu cầu PENDING/REJECTED qua API hoặc danh sách server` | Pass |
| DTO sent và service của Server Component | PENDING/REJECTED đều che phone, không có passwordHash | Vitest purchase: `TV5-04: danh sách sent và Server Component cũng che phone của PENDING/REJECTED` | Pass |

Đối chiếu V2: `npm.cmd run check` đạt 568/568 test trong 16 file; purchase 32/32, notification 17/17.
Vitest tự dùng `prisma/test.db` và global setup đồng bộ schema/seed, tách khỏi `prisma/dev.db`.
Ảnh và kết quả UI ngày 13/12 là lịch sử; chưa kiểm thử lại UI V2 trong lượt này.
