# Biên bản kiểm chứng TV7 - UC-21/UC-22

## 1. Phiên bản và phạm vi

- Ngày đối chiếu: **14/12/2026 (UTC+7)**.
- Nhánh: `docs/tv7-exchange-docs-review`; snapshot trước chỉnh hồ sơ kiểm thử: `b49baa16ffd391be52d8cbba78cd7b8386f76024`.
- Code nghiệp vụ cùng nền main `e75cda5`; hai commit tài liệu trước là `62fe704` và `b49baa1`. Đợt 3 cập nhật hồ sơ kiểm chứng.
- Đã đối chiếu SHA-256 của 223 tệp mã nguồn, test và cấu hình giữa working tree và bản sao kiểm thử. DATABASE_URL của bản sao trỏ CSDL riêng; không dùng CSDL demo đang chạy.
- Nguồn: [đặc tả UC-21](../../01-phantich/use-cases/UC-21-gui-va-huy-de-nghi-trao-doi/dac-ta.md), [đặc tả UC-22](../../01-phantich/use-cases/UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/dac-ta.md), [test UC-21](../../03-kiemthu/use-cases/UC-21-gui-va-huy-de-nghi-trao-doi/test-cases.md), [test UC-22](../../03-kiemthu/use-cases/UC-22-chap-nhan-tu-choi-de-nghi-trao-doi/test-cases.md) và [test nguồn](../../../tests/exchange.test.ts).

## 2. Kết quả chạy lại

| Hạng mục | Kết quả | Phạm vi chứng minh |
|---|---|---|
| `npm run check` | TypeScript đạt; 16/16 tệp, **546/546 lượt test** đạt | Test tự động toàn dự án trên bản sao và CSDL riêng |
| `tests/exchange.test.ts` trong lệnh check | **91/91 lượt** đạt | Validation, API/service, render tĩnh, test tham số hóa và tranh chấp |
| `npm run build` | Thành công, exit code 0 | Build production của cùng mã nguồn |
| Mermaid | **23/23** sơ đồ qua kiểm tra cú pháp | 10 sơ đồ UC-21/UC-22, 3 sơ đồ SRS và 10 sơ đồ trong bộ Sequence Diagram |
| Truy vết | **25/25 AC**, 5 User Story, **96 TC** | Mọi AC nguồn có ca kiểm thử; không có TC trùng mã hoặc dẫn tới AC không tồn tại |
| Tên test và liên kết | Các mã được dẫn ở cột Cách test có trong test nguồn; liên kết nội bộ trong hồ sơ TV7 hợp lệ | Đối chiếu trực tiếp nội dung và cây thư mục |

Build có 3 cảnh báo `Dynamic filesystem access causes tracing of the whole project`: `src/features/listing/image-cleanup.ts:25`, `src/features/listing/upload.ts:79` và `upload.ts:85`. Các cảnh báo không làm build thất bại; chúng thuộc vùng Đăng tin. Ca rollback cố tình gây lỗi helper có thể ghi log HTTP 500; Pass được xác định bởi assertion, trạng thái rollback và exit code suite.

## 3. Đơn vị thống kê và kết quả UI

| Bộ hồ sơ | User Story | AC | Dòng TC | Dòng ánh xạ Vitest | Dòng UI/Edge/CDP |
|---|---|---|---|---|---|
| UC-21 | 3 | 15 | 67 | 63 | 4 |
| UC-22 | 2 | 10 | 29 | 24 | 5 |
| Tổng | **5** | **25** | **96** | **87** | **9** |

91 là số lượt Vitest thực thi; 96 là số dòng kịch bản trong tài liệu. Một test có thể chứa nhiều assertion hoặc được tham số hóa, nên hai số không cần bằng nhau và không quy đổi thành phần trăm code coverage. Các test TC-F07 kế thừa được giữ để truy vết, không đổi tên test nguồn.

Chín dòng Edge/CDP giữ kết quả Pass đã được ghi trong [hồ sơ nghiệm thu tại commit d1722d4](https://github.com/NgDucNguyen/IT3180_Nhom_5/commit/d1722d4a71bcaad85588292372f172e2c8e9d52f). Đây là nguồn kết quả UI trước đợt chỉnh docs; **đợt này chưa chạy lại tương tác UI/timeout, Light/Dark, mobile hoặc render sơ đồ trên Edge**. Không dùng kết quả check/build để xác nhận lại những phạm vi đó. Test render server chỉ kiểm tra nội dung tĩnh.

## 4. Ma trận truy vết AC tới TC

Các mã AC dưới đây thuộc đúng User Story tương ứng trong đặc tả UC-21/UC-22. Chi tiết input, bước chạy, expected result và tên test nằm trong hai bảng test nguồn ở mục 1. Cột UI là kết quả nghiệm thu trước đợt chỉnh docs như mục 3.

| Mã AC | Tổng TC | Vitest | UI | Các mã TC |
|---|---|---|---|---|
| `AC-21.1.1` | 7 | 7 | 0 | TC-21.1.1-1, TC-21.1.1-2, TC-21.1.1-3, TC-21.1.1-4, TC-21.1.1-5, TC-21.1.1-6, TC-21.1.1-7 |
| `AC-21.1.2` | 4 | 4 | 0 | TC-21.1.2-1, TC-21.1.2-2, TC-21.1.2-3, TC-21.1.2-4 |
| `AC-21.1.3` | 22 | 22 | 0 | TC-21.1.3-1, TC-21.1.3-2, TC-21.1.3-3, TC-21.1.3-4, TC-21.1.3-5, TC-21.1.3-6, TC-21.1.3-7, TC-21.1.3-8, TC-21.1.3-9, TC-21.1.3-10, TC-21.1.3-11, TC-21.1.3-12, TC-21.1.3-13, TC-21.1.3-14, TC-21.1.3-15, TC-21.1.3-16, TC-21.1.3-17, TC-21.1.3-18, TC-21.1.3-19, TC-21.1.3-20, TC-21.1.3-21, TC-21.1.3-22 |
| `AC-21.1.4` | 2 | 0 | 2 | TC-21.1.4-1, TC-21.1.4-2 |
| `AC-21.1.5` | 6 | 6 | 0 | TC-21.1.5-1, TC-21.1.5-2, TC-21.1.5-3, TC-21.1.5-4, TC-21.1.5-5, TC-21.1.5-6 |
| `AC-21.2.1` | 2 | 2 | 0 | TC-21.2.1-1, TC-21.2.1-2 |
| `AC-21.2.2` | 5 | 4 | 1 | TC-21.2.2-1, TC-21.2.2-2, TC-21.2.2-3, TC-21.2.2-4, TC-21.2.2-5 |
| `AC-21.2.3` | 3 | 3 | 0 | TC-21.2.3-1, TC-21.2.3-2, TC-21.2.3-3 |
| `AC-21.2.4` | 1 | 0 | 1 | TC-21.2.4-1 |
| `AC-21.2.5` | 3 | 3 | 0 | TC-21.2.5-1, TC-21.2.5-2, TC-21.2.5-3 |
| `AC-21.3.1` | 3 | 3 | 0 | TC-21.3.1-1, TC-21.3.1-2, TC-21.3.1-3 |
| `AC-21.3.2` | 4 | 4 | 0 | TC-21.3.2-1, TC-21.3.2-2, TC-21.3.2-3, TC-21.3.2-4 |
| `AC-21.3.3` | 2 | 2 | 0 | TC-21.3.3-1, TC-21.3.3-2 |
| `AC-21.3.4` | 1 | 1 | 0 | TC-21.3.4-1 |
| `AC-21.3.5` | 2 | 2 | 0 | TC-21.3.5-1, TC-21.3.5-2 |
| `AC-22.1.1` | 4 | 4 | 0 | TC-22.1.1-1, TC-22.1.1-2, TC-22.1.1-3, TC-22.1.1-4 |
| `AC-22.1.2` | 2 | 0 | 2 | TC-22.1.2-1, TC-22.1.2-2 |
| `AC-22.1.3` | 6 | 6 | 0 | TC-22.1.3-1, TC-22.1.3-2, TC-22.1.3-3, TC-22.1.3-4, TC-22.1.3-5, TC-22.1.3-6 |
| `AC-22.1.4` | 1 | 0 | 1 | TC-22.1.4-1 |
| `AC-22.1.5` | 4 | 4 | 0 | TC-22.1.5-1, TC-22.1.5-2, TC-22.1.5-3, TC-22.1.5-4 |
| `AC-22.2.1` | 1 | 1 | 0 | TC-22.2.1-1 |
| `AC-22.2.2` | 1 | 0 | 1 | TC-22.2.2-1 |
| `AC-22.2.3` | 6 | 6 | 0 | TC-22.2.3-1, TC-22.2.3-2, TC-22.2.3-3, TC-22.2.3-4, TC-22.2.3-5, TC-22.2.3-6 |
| `AC-22.2.4` | 1 | 0 | 1 | TC-22.2.4-1 |
| `AC-22.2.5` | 3 | 3 | 0 | TC-22.2.5-1, TC-22.2.5-2, TC-22.2.5-3 |
| Tổng | **96** | **87** | **9** | **25 AC đều có TC** |

## 5. Cách đối chiếu lại

1. Đọc 5 User Story và 25 AC trong hai đặc tả; đối chiếu từng mã với cột Mã AC của bảng test cùng UC, rồi kiểm tra ngược từng dòng TC về AC nguồn.
2. Với dòng Vitest, tìm mã TC ở cột Cách test trong `tests/exchange.test.ts`, đọc assertion tương ứng; không suy ra rằng mọi bước UI được kiểm chứng từ một assertion render tĩnh.
3. Chạy `npm run check` và `npm run build` sau khi cấu hình môi trường kiểm thử riêng. Riêng TV7 có thể chạy `npm run test -- tests/exchange.test.ts`.
4. Kiểm tra liên kết theo vị trí file hiện tại, encoding UTF-8 và cú pháp Mermaid; nghiệm thu hình hiển thị cần render trên trình duyệt.
5. Nếu thay đổi giao diện hoặc cần nghiệm thu UI mới nhất, chạy lại từng ca Edge/CDP và cập nhật kết quả theo bằng chứng thực tế.

Repository hiện không còn `scripts/trace-specs.mjs`; biên bản này ghi nhận đối chiếu trực tiếp, không ghi nhận đã chạy lại script đó. Không sửa ma trận tổng hợp của TV8 trong đợt tài liệu TV7.
