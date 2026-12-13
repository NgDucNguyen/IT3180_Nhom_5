# Kế hoạch kỹ thuật và kiểm chứng F07 - TV7

## 1. Phạm vi và hồ sơ nguồn

Phân hệ gồm gửi/xem/hủy đề nghị tại UC-21 và chấp nhận/từ chối tại UC-22. Nhánh rà soát tài liệu: `docs/tv7-exchange-docs-review`; snapshot kiểm chứng `b49baa1`, code nghiệp vụ cùng nền main `e75cda5`.

- [Đặc tả UC-21](../../01-phantich/use-cases/UC-21-gui-va-huy-de-nghi-trao-doi/dac-ta.md), [đặc tả UC-22](../../01-phantich/use-cases/UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/dac-ta.md).
- [SRS TV7](../../srs/module-tv7-exchange.md), [API TV7](../../02-thietke/_api-tv7-exchange.md), [spec kế thừa F07](spec.md).
- [Biên bản kiểm chứng](verification.md) lưu kết quả, số lượng và phạm vi nghiệm thu.

## 2. Kiến trúc và quyền truy cập

- Next.js Route Handler xác thực bằng `requireUser`, chặn ADMIN bằng `assertExchangeMember`; endpoint ghi kiểm tra `assertSameOrigin` trước khi đọc đầu vào.
- Service nằm trong `src/features/exchange/service.ts`; validation thuần tại `validation.ts`. Dùng Prisma singleton, select tường minh và response no-store; không trả passwordHash.
- Dùng constants, helper trạng thái và helper thông báo hiện có. Không đổi schema, dependency hoặc code ngoài phân hệ TV7 trong đợt sửa tài liệu.

## 3. Quy tắc và ranh giới transaction

- Khi tạo: X/Y ACTIVE, khác nhau và đúng chủ; chỉ X cần nhận đổi. Kiểm tra cặp PENDING cả hai chiều và giới hạn 5 đề nghị trên Y trong cùng transaction tạo.
- `cashTopUp` là số nguyên VND 0..2147483647, theo chiều B trả A; message trim tối đa 500 ký tự. Hệ thống ghi nhận thỏa thuận, không thanh toán.
- Trước đọc danh sách/tạo/accept/reject/cancel, đối soát PENDING đủ 7 ngày của người tham gia. Chuyển CANCELLED và báo hai bên cùng transaction đối soát riêng; không có tác vụ nền.
- Accept: kiểm tra receiver/chủ X, chủ Y, hạn và trạng thái; khóa có điều kiện từng tin, mỗi count=1; chuyển offer ACCEPTED, từ chối các offer/purchase PENDING cạnh tranh, tạo một Transaction EXCHANGE và thông báo cùng transaction.
- Reject/cancel: đúng receiver/proposer, PENDING chưa hết hạn; cập nhật có điều kiện và thông báo cùng transaction, không thay đổi tin đăng.
- Lỗi rollback transaction đang xử lý. Kết quả đối soát đã commit trước đó vẫn giữ khi nghiệp vụ tiếp theo trả 409. Lỗi tranh chấp Prisma được ánh xạ CONFLICT.
- Sau ACCEPTED, xác nhận/hủy/tranh chấp Transaction thuộc TV6; ExchangeOffer vẫn ở trạng thái cuối ACCEPTED.

## 4. Hợp đồng và giao diện

- `GET /api/exchange-offers`: box sent/received/all, mặc định sent; page/limit theo helper. includeOwn=true trả thêm ownListings ACTIVE của người gọi.
- `POST /api/exchange-offers`: tạo đề nghị, trả 201; proposer từ phiên, receiver từ chủ X.
- `POST /api/exchange-offers/[id]/accept|reject|cancel`: trả 200; PATCH là alias tương thích.
- `/exchanges` và `/exchange` dùng cùng giao diện, có tab tất cả/gửi/nhận, bộ chọn tối đa 50 máy mục tiêu và modal trao đổi; tải lại danh sách đọc đủ các trang.
- Request ghi dùng timeout 15 giây và khóa nút chống gửi lặp. Khi lỗi, nhả nút, giữ nội dung nếu hộp còn mở; hướng dẫn kiểm tra danh sách trước khi thử lại vì server có thể đã commit.

## 5. Cách kiểm chứng và kết quả

| Kiểm tra | Kết quả ngày 14/12/2026 |
|---|---|
| `npm run check` | TypeScript đạt; 16/16 tệp, 546/546 lượt test đạt |
| `tests/exchange.test.ts` trong lệnh check | 91/91 lượt đạt, gồm validation, API/service, render tĩnh và các ca tham số hóa |
| `npm run build` | Thành công; 3 cảnh báo tracing filesystem tại image-cleanup/upload thuộc phân hệ Đăng tin |
| Truy vết tài liệu | 5 US, 25/25 AC có TC; 96 TC: 67 UC-21 và 29 UC-22; mọi mã Vitest được dẫn đều có trong test nguồn |
| Liên kết và sơ đồ | 23 sơ đồ trong hai đặc tả, SRS và bộ Sequence Diagram được kiểm tra cú pháp; liên kết trong hồ sơ TV7 được đối chiếu với cây thư mục |
| UI/browser | Giữ kết quả nghiệm thu trước đợt chỉnh docs có nguồn tại d1722d4; chưa chạy lại tương tác UI trong đợt này |

Test chạy trên bản sao có mã nguồn/test/cấu hình giống nhánh hiện tại và DATABASE_URL trỏ CSDL riêng; fixture được tạo/dọn theo ID, không tác động dữ liệu demo. Không dùng số lượt test tự động để xác nhận lại kết quả UI.

Repository hiện không có `scripts/trace-specs.mjs`. Thay vì ghi nhận lệnh không thể chạy, kiểm chứng trực tiếp các mã trong đặc tả, hai bảng TC và `tests/exchange.test.ts`; ma trận kết quả nằm trong [verification.md](verification.md).
