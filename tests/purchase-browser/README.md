# Kiểm thử trình duyệt TV5

Hai script được chuyển từ `src/features/purchase/testing/` trong TV5-01 của V2.
Chạy từ thư mục gốc dự án; giữ biến `DATABASE_URL` trỏ tới snapshot `tv5-ui-` riêng,
`TV5_E2E_URL` trỏ tới server dùng cùng snapshot và `TV5_PLAYWRIGHT_MODULE` trỏ tới
module Playwright cài bên ngoài dự án. Không chạy trên `dev.db` hoặc `test.db`.

```powershell
node tests/purchase-browser/run-browser-tests.mjs
```

## Hợp đồng cần TV6 đồng bộ khi tích hợp V2

`GET /api/purchase-requests?box=received` nay trả
`{ data: { items, page, limit, total } }`, có lọc `status` và phân trang như hộp gửi.
TV6 cần đọc `body.data.items` thay vì `body.data`, đồng thời bổ sung điều khiển
phân trang nếu dùng API này. Hàm `listPurchaseRequests()` vẫn trả mảng để giữ kiểu
dữ liệu cho Server Component hiện tại; cả hai đường đọc đều che `buyer.phone`
bằng `null` khi yêu cầu là `PENDING` hoặc `REJECTED`.

Các ca kiểm thử hồi quy TV5-01 nằm trong `tests/purchase.test.ts`.
