# Feature: Yêu cầu mua — phía Người mua — **TV5**

**Mũ 1:** Workflow Analyst (luồng Mua) — vẽ State Machine & Sequence Diagram

## Phạm vi
- Nút "Gửi yêu cầu mua" trên trang chi tiết tin
- Kiểm tra hợp lệ: không tự mua tin của mình, không gửi trùng khi đã có
  yêu cầu `PENDING`, tin phải `ACTIVE`
- Huỷ yêu cầu đã gửi
- Trang "Yêu cầu đã gửi"

## API Sprint 2
| Method | Route | Mô tả |
|---|---|---|
| POST | `/api/purchase-requests` | Gửi yêu cầu |
| GET | `/api/purchase-requests?status=PENDING&page=1&limit=20` | Yêu cầu của phiên, lọc và phân trang |
| PATCH | `/api/purchase-requests/[id]/cancel` | Huỷ (chỉ khi `PENDING`) |

> Người bán chấp nhận / từ chối thuộc **TV6**:
> `/api/purchase-requests/[id]/accept` và `/api/purchase-requests/[id]/reject`

GET mặc định trả `{ data: { items, page, limit, total } }`. Tham số `buyerId`
từ client không thay thế danh tính từ phiên. Riêng `?box=received` giữ response
mảng để tương thích giao diện TV6 đang có.

## Giao diện Sprint 2

- `/buyer/requests` và alias `/my-requests` dùng cùng trang: trạng thái và số mục
  mỗi trang nằm trong URL, áp dụng bộ lọc sẽ về trang đầu.
- Danh sách dùng `StatusBadge`, `PriceText`, `Pagination`; hủy qua `ConfirmDialog`,
  tải lại danh sách/tổng số sau thành công và quay về trang còn dữ liệu khi cần.
- `PurchaseRequestButton` gồm Modal và `PurchaseRequestForm`: chọn giá niêm yết
  hoặc thương lượng, lời nhắn tối đa 500 ký tự, chống bấm gửi lặp, hiển thị lỗi API.
  Component được dùng cho nút gửi lại trên tin vẫn ACTIVE sau yêu cầu CANCELLED/REJECTED.

### Điểm tích hợp Action Slot cho TV4

```tsx
import { PurchaseRequestButton } from "@/features/purchase/components/PurchaseRequestButton";

<PurchaseRequestButton
  listingId={listing.id}
  listingTitle={listing.title}
  price={listing.price}
  sellerId={listing.sellerId}
  isAvailableForDeal={isAvailableForDeal}
/>
```

TV4 có thể dùng component trên thay phần mua trong `ListingActionSlots.tsx`.
TV5 cung cấp component sẵn sàng tích hợp, không sửa file thuộc TV4.
Component dùng phiên từ `AppSessionProvider` đang có trong layout chung.

## Kiểm tra

- `npm test -- tests/purchase.test.ts`: 9 TC F05 kiểm thử API và tự dọn fixture.
- `npm run check`, `npm run build`, `node scripts/trace-specs.mjs`.
- Spec, task và kết quả kiểm chứng: `specs/005-purchase/`.

### DB kiểm thử riêng

Test Discovery của TV4 yêu cầu đúng 5 danh mục/6 thương hiệu từ seed. Nếu `dev.db`
có dữ liệu thêm, dùng DB kiểm thử riêng thay vì xóa dữ liệu hoặc sửa test TV4.
Ví dụ PowerShell (không đổi `.env`, không dùng `db:reset`):

```powershell
$env:DATABASE_URL = 'file:./tv5-sprint2-check-00000001.db'
if (!(Test-Path 'prisma/tv5-sprint2-check-00000001.db')) {
  New-Item 'prisma/tv5-sprint2-check-00000001.db' -ItemType File | Out-Null
}
npm.cmd run db:push
npm.cmd run db:seed
npm.cmd run check
npm.cmd run build
node scripts/trace-specs.mjs
```

Smoke test HTTP: chạy `npm.cmd run start -- --hostname 127.0.0.1 --port 3185`
với cùng DATABASE_URL, rồi trong terminal thứ hai đặt cùng DATABASE_URL và chạy
`npx.cmd --no-install tsx src/features/purchase/http-check.ts`.
Script tự tạo/dọn fixture; chỉ cho phép DB tên `tv5-sprint2-check-<8 hex>.db`.
Đây là kiểm tra HTTP/HTML phía server, chưa thay thế kiểm thử click modal trên browser.
Sau khi kiểm tra, dùng `Remove-Item Env:DATABASE_URL` trong terminal để trở lại
cấu hình `.env`; không xóa file DB.

## Model liên quan
`PurchaseRequest`, `Listing`

## Luật nghiệp vụ
- `offeredPrice > 0`, hoặc `0` = đồng ý giá niêm yết.
- Chỉ tin `ACTIVE` mới nhận yêu cầu.
- Không gửi yêu cầu lên tin của chính mình.
- Huỷ chỉ khi `PENDING` (`canTransitionPurchaseRequest`).

## File được sửa
`src/features/purchase/**`, `src/app/api/purchase-requests/**`,
`src/app/my-requests/**`
