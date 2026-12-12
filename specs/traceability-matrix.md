# Traceability Matrix — ElectroSwap C2C (IT3180 Nhóm 5)

> File này được sinh tự động bằng `node scripts/trace-specs.mjs` (quét 2 chiều `specs/*/spec.md` ↔ `tests/*.test.ts`). Không sửa tay — hãy cập nhật trong từng `spec.md` và file test rồi chạy lại script.

## 1. Tổng quan độ phủ Spec → Test

| Chỉ số | Giá trị |
|---|---|
| Tổng số Chức năng (Feature) | **8** |
| Tổng số Use Case (UC) | **31** |
| Tổng số User Story (US) | **37** |
| Tổng số Acceptance Criteria (AC) | **88** |
| Tổng số Test Case (TC) | **129** |
| Độ phủ AC → TC trong Spec | **88/88 (100%)** |
| Mã TC đã gắn trực tiếp trong Vitest | **129/129 (100%)** |

## 2. Thống kê theo từng Chức năng

| Feature | Tên chức năng | Owner | UC | US | AC | TC | TC gắn Vitest | Spec |
|---|---|---|---:|---:|---:|---:|---:|---|
| `F01` | Xác thực & Hồ sơ người dùng | TV1 (PM / Scrum Master — Auth Owner) | 4 | 5 | 13 | 14 | 14/14 | [001-auth/spec.md](001-auth/spec.md) |
| `F02` | Nền tảng, Danh mục & Thương hiệu | TV2 (System / DB Architect — Base Setup & Catalog Owner) | 5 | 6 | 12 | 12 | 12/12 | [002-catalog/spec.md](002-catalog/spec.md) |
| `F03` | Đăng tin & Quản lý tin bán | TV3 (BA Lead — Listing Owner) | 4 | 4 | 12 | 29 | 29/29 | [003-listing/spec.md](003-listing/spec.md) |
| `F04` | Khám phá, Tìm kiếm, Lọc & UI Kit | TV4 (UI/UX Lead — Discovery & Shared UI Owner) | 4 | 4 | 8 | 8 | 8/8 | [004-discovery/spec.md](004-discovery/spec.md) |
| `F05` | Yêu cầu mua (Phía người mua) | TV5 (Workflow Analyst — Purchase Request Owner) | 4 | 4 | 15 | 19 | 19/19 | [005-purchase/spec.md](005-purchase/spec.md) |
| `F06` | Xử lý đơn mua & Lịch sử giao dịch | TV6 (Workflow Analyst — Transaction Owner) | 3 | 5 | 10 | 22 | 22/22 | [006-transaction/spec.md](006-transaction/spec.md) |
| `F07` | Đề nghị Trao đổi thiết bị | TV7 (BA/Designer — Exchange Owner) | 3 | 5 | 9 | 14 | 14/14 | [007-exchange/spec.md](007-exchange/spec.md) |
| `F08` | Báo cáo vi phạm & Quản trị Admin | TV8 (QA / Test Lead — Report & Admin Owner) | 4 | 4 | 9 | 11 | 11/11 | [008-admin-report/spec.md](008-admin-report/spec.md) |

## 3. Danh sách truy vết chi tiết (F → UC → US → AC → TC ↔ Vitest)

| Feature | UC | US | AC | TC | Loại | Kịch bản kiểm thử | File Test | Vị trí trong Vitest | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|
| `F01` | `UC-F01-01` | `US-F01-01-01` | `AC-F01-01-01-01` | `TC-F01-01-01-01-1` | Happy | Đăng ký với email, password ≥ 8 ký tự, fullName, phone hợp lệ | `tests/auth.test.ts` | `tests/auth.test.ts:255` | Pass |
| `F01` | `UC-F01-01` | `US-F01-01-01` | `AC-F01-01-01-02` | `TC-F01-01-01-02-1` | Negative | Đăng ký lại với email đã tồn tại (khác chữ hoa/thường) | `tests/auth.test.ts` | `tests/auth.test.ts:297` | Pass |
| `F01` | `UC-F01-01` | `US-F01-01-01` | `AC-F01-01-01-03` | `TC-F01-01-01-03-1` | Negative | Đăng ký với mật khẩu < 8 ký tự, > 72 byte hoặc email/phone sai | `tests/auth.test.ts` | `tests/auth.test.ts:312` | Pass |
| `F01` | `UC-F01-01` | `US-F01-01-01` | `AC-F01-01-01-03` | `TC-F01-01-01-03-2` | Security | Gửi kèm `role: "ADMIN"` trong payload đăng ký | `tests/auth.test.ts` | `tests/auth.test.ts:279` | Pass |
| `F01` | `UC-F01-02` | `US-F01-02-01` | `AC-F01-02-01-01` | `TC-F01-02-01-01-1` | Happy | Đăng nhập bằng tài khoản `ACTIVE` hợp lệ | `tests/auth.test.ts` | `tests/auth.test.ts:342` | Pass |
| `F01` | `UC-F01-02` | `US-F01-02-01` | `AC-F01-02-01-02` | `TC-F01-02-01-02-1` | Negative | Đăng nhập với mật khẩu sai hoặc email không tồn tại | `tests/auth.test.ts` | `tests/auth.test.ts:349` | Pass |
| `F01` | `UC-F01-02` | `US-F01-02-01` | `AC-F01-02-01-03` | `TC-F01-02-01-03-1` | Negative | Đăng nhập vào tài khoản đang `LOCKED` | `tests/auth.test.ts` | `tests/auth.test.ts:393` | Pass |
| `F01` | `UC-F01-03` | `US-F01-03-01` | `AC-F01-03-01-01` | `TC-F01-03-01-01-1` | Happy | Gọi `POST /api/auth/logout` | `tests/auth.test.ts` | `tests/auth.test.ts:438` | Pass |
| `F01` | `UC-F01-03` | `US-F01-03-01` | `AC-F01-03-01-02` | `TC-F01-03-01-02-1` | Security | Gửi `POST /api/auth/logout` với header `Origin` khác host | `tests/auth.test.ts` | `tests/auth.test.ts:413` | Pass |
| `F01` | `UC-F01-04` | `US-F01-04-01` | `AC-F01-04-01-01` | `TC-F01-04-01-01-1` | Happy | Gọi `GET /api/auth/me` với cookie hợp lệ | `tests/auth.test.ts` | `tests/auth.test.ts:361` | Pass |
| `F01` | `UC-F01-04` | `US-F01-04-01` | `AC-F01-04-01-02` | `TC-F01-04-01-02-1` | Negative | Gọi `GET /api/auth/me` không cookie / JWT hỏng | `tests/auth.test.ts` | `tests/auth.test.ts:368` | Pass |
| `F01` | `UC-F01-04` | `US-F01-04-01` | `AC-F01-04-01-03` | `TC-F01-04-01-03-1` | Security | User thường gọi `requireAdmin` hoặc user bị `LOCKED` dùng cookie cũ | `tests/auth.test.ts` | `tests/auth.test.ts:386` | Pass |
| `F01` | `UC-F01-04` | `US-F01-04-02` | `AC-F01-04-02-01` | `TC-F01-04-02-01-1` | Happy | User `ACTIVE` cập nhật `fullName`, `phone`, `avatarUrl` hợp lệ | `tests/auth.test.ts` | `tests/auth.test.ts:137` | Pass |
| `F01` | `UC-F01-04` | `US-F01-04-02` | `AC-F01-04-02-02` | `TC-F01-04-02-02-1` | Negative/Security | Guest, tài khoản khóa, khác origin, dữ liệu sai hoặc gửi `role: "ADMIN"` | `tests/auth.test.ts` | `tests/auth.test.ts:192` | Pass |
| `F02` | `UC-F02-01` | `US-F02-01-01` | `AC-F02-01-01-01` | `TC-F02-01-01-01-1` | Happy | Gọi `GET /api/categories` kiểm tra status, format `{ data }`, sort `vi`, `listingCount` | `tests/api-catalog.test.ts` | `tests/api-catalog.test.ts:148` | Pass |
| `F02` | `UC-F02-01` | `US-F02-01-01` | `AC-F02-01-01-02` | `TC-F02-01-01-02-1` | Security | Guest hoặc User thường gọi `POST /api/categories` | `tests/api-catalog.test.ts` | `tests/api-catalog.test.ts:168` | Pass |
| `F02` | `UC-F02-02` | `US-F02-02-01` | `AC-F02-02-01-01` | `TC-F02-02-01-01-1` | Happy | Gọi `GET /api/brands` | `tests/api-catalog.test.ts` | `tests/api-catalog.test.ts:192` | Pass |
| `F02` | `UC-F02-02` | `US-F02-02-01` | `AC-F02-02-01-02` | `TC-F02-02-01-02-1` | Security | Guest hoặc User thường gọi `POST /api/brands` | `tests/api-catalog.test.ts` | `tests/api-catalog.test.ts:206` | Pass |
| `F02` | `UC-F02-02` | `US-F02-02-01` | `AC-F02-02-01-03` | `TC-F02-02-01-03-1` | Happy/Edge | Gọi `getCategoryBySlug` / `getBrandBySlug` với slug thật và slug không tồn tại | `tests/api-catalog.test.ts` | `tests/api-catalog.test.ts:228` | Pass |
| `F02` | `UC-F02-03` | `US-F02-03-01` | `AC-F02-03-01-01` | `TC-F02-03-01-01-1` | Happy/Negative | Kiểm tra bảng chuyển trạng thái Listing và trạng thái cuối `SOLD`/`EXCHANGED` | `tests/listing-state.test.ts` | `tests/listing-state.test.ts:24` | Pass |
| `F02` | `UC-F02-03` | `US-F02-03-01` | `AC-F02-03-01-02` | `TC-F02-03-01-02-1` | Happy/Negative | Kiểm tra chuyển trạng thái Transaction và Request/Offer | `tests/listing-state.test.ts` | `tests/listing-state.test.ts:83` | Pass |
| `F02` | `UC-F02-04` | `US-F02-04-01` | `AC-F02-04-01-01` | `TC-F02-04-01-01-1` | Happy | Admin tạo mới và sửa danh mục / thương hiệu hợp lệ | `tests/api-catalog.test.ts` | `tests/api-catalog.test.ts:243` | Pass |
| `F02` | `UC-F02-04` | `US-F02-04-01` | `AC-F02-04-01-02` | `TC-F02-04-01-02-1` | Security/Negative | User thường gọi API tạo/sửa hoặc Admin gửi `slug` trùng | `tests/api-catalog.test.ts` | `tests/api-catalog.test.ts:342` | Pass |
| `F02` | `UC-F02-05` | `US-F02-05-01` | `AC-F02-05-01-01` | `TC-F02-05-01-01-1` | Happy | Gọi `createNotification`, `createNotifications` trong `prisma.$transaction` và `recordAdminAudit` kèm `metadata` & `reason` | `tests/api-catalog.test.ts` | `tests/api-catalog.test.ts:495` | Pass |
| `F02` | `UC-F02-05` | `US-F02-05-01` | `AC-F02-05-01-02` | `TC-F02-05-01-02-1` | Edge/Negative | Kiểm tra type guard (`isNotificationType`, `isAuditAction`, `isAuditTargetType`), `LISTING_UPLOAD_CONFIG`, `sanitizeNotificationLink("//evil.com")` và `createNotifications([])` | `tests/api-catalog.test.ts` | `tests/api-catalog.test.ts:567` | Pass |
| `F02` | `UC-F02-05` | `US-F02-05-02` | `AC-F02-05-02-01` | `TC-F02-05-02-01-1` | Happy/Perf | Gọi `getCategoryBySlug("dien-thoai")`, `getBrandBySlug("apple")`, đối chiếu với `prisma.listing.count` và đo thời gian phản hồi | `tests/api-catalog.test.ts` | `tests/api-catalog.test.ts:596` | Pass |
| `F03` | `UC-F03-01` | `US-F03-01-01` | `AC-F03-01-01-01` | `TC-F03-01-01-01-1` | Happy | Tạo tin hợp lệ, trim dữ liệu và kiểm tra response/DB | `tests/listing.test.ts` | `tests/listing.test.ts:96` | Pass |
| `F03` | `UC-F03-01` | `US-F03-01-01` | `AC-F03-01-01-01` | `TC-F03-01-01-01-2` | Security | Client giả mạo sellerId và status ACTIVE | `tests/listing.test.ts` | `tests/listing.test.ts:110` | Pass |
| `F03` | `UC-F03-01` | `US-F03-01-01` | `AC-F03-01-01-01` | `TC-F03-01-01-01-3` | Edge | Bỏ trống trường tùy chọn, tắt nhận trao đổi | `tests/listing.test.ts` | `tests/listing.test.ts:116` | Pass |
| `F03` | `UC-F03-01` | `US-F03-01-01` | `AC-F03-01-01-02` | `TC-F03-01-01-02-1` | Negative | Giá âm, bằng 0, số lẻ, vượt Int hoặc sai kiểu | `tests/listing.test.ts` | `tests/listing.test.ts:124` | Pass |
| `F03` | `UC-F03-01` | `US-F03-01-01` | `AC-F03-01-01-02` | `TC-F03-01-01-02-2` | Negative | Title/description/condition/JSON sai hoặc catalog không tồn tại | `tests/listing.test.ts` | `tests/listing.test.ts:138` | Pass |
| `F03` | `UC-F03-01` | `US-F03-01-01` | `AC-F03-01-01-02` | `TC-F03-01-01-02-3` | Negative | Body null, mảng hoặc chuỗi | `tests/listing.test.ts` | `tests/listing.test.ts:144` | Pass |
| `F03` | `UC-F03-01` | `US-F03-01-01` | `AC-F03-01-01-02` | `TC-F03-01-01-02-4` | Negative | Body JSON hỏng | `tests/listing.test.ts` | `tests/listing.test.ts:148` | Pass |
| `F03` | `UC-F03-01` | `US-F03-01-01` | `AC-F03-01-01-03` | `TC-F03-01-01-03-1` | Security | Request tạo, sửa hoặc ẩn tin đến từ origin khác | `tests/listing.test.ts` | `tests/listing.test.ts:196` | Pass |
| `F03` | `UC-F03-02` | `US-F03-02-01` | `AC-F03-02-01-01` | `TC-F03-02-01-01-1` | Happy | Lấy đủ bảy trạng thái của phiên, mới nhất trước | `tests/listing.test.ts` | `tests/listing.test.ts:212` | Pass |
| `F03` | `UC-F03-02` | `US-F03-02-01` | `AC-F03-02-01-01` | `TC-F03-02-01-01-2` | Happy | Lọc status và chuyển trang | `tests/listing.test.ts` | `tests/listing.test.ts:224` | Pass |
| `F03` | `UC-F03-02` | `US-F03-02-01` | `AC-F03-02-01-01` | `TC-F03-02-01-01-3` | Edge | User chưa có tin | `tests/listing.test.ts` | `tests/listing.test.ts:245` | Pass |
| `F03` | `UC-F03-02` | `US-F03-02-01` | `AC-F03-02-01-02` | `TC-F03-02-01-02-1` | Security | Guest/phiên hỏng đọc tin riêng; đồng thời kiểm tra guard tạo/sửa/ẩn | `tests/listing.test.ts` | `tests/listing.test.ts:157` | Pass |
| `F03` | `UC-F03-02` | `US-F03-02-01` | `AC-F03-02-01-02` | `TC-F03-02-01-02-2` | Security | Truyền sellerId khác phiên | `tests/listing.test.ts` | `tests/listing.test.ts:167` | Pass |
| `F03` | `UC-F03-02` | `US-F03-02-01` | `AC-F03-02-01-02` | `TC-F03-02-01-02-3` | Security | Tài khoản có phiên bị khóa sau khi đăng nhập | `tests/listing.test.ts` | `tests/listing.test.ts:185` | Pass |
| `F03` | `UC-F03-02` | `US-F03-02-01` | `AC-F03-02-01-03` | `TC-F03-02-01-03-1` | Edge | Page âm, limit quá lớn hoặc số dương nhỏ hơn 1 | `tests/listing.test.ts` | `tests/listing.test.ts:234` | Pass |
| `F03` | `UC-F03-02` | `US-F03-02-01` | `AC-F03-02-01-03` | `TC-F03-02-01-03-2` | Negative | Mine/status/page không hợp lệ | `tests/listing.test.ts` | `tests/listing.test.ts:241` | Pass |
| `F03` | `UC-F03-03` | `US-F03-03-01` | `AC-F03-03-01-01` | `TC-F03-03-01-01-1` | Happy | Chủ tin sửa tiêu đề/giá của tin `ACTIVE` và tin `REJECTED` | `tests/listing.test.ts` | `tests/listing.test.ts:252` | Pass |
| `F03` | `UC-F03-03` | `US-F03-03-01` | `AC-F03-03-01-01` | `TC-F03-03-01-01-2` | Security/Rule | Chủ tin sửa nội dung tin đang `HIDDEN` (quy tắc chống lách duyệt Sprint 2) | `tests/listing.test.ts` | `tests/listing.test.ts:262` | Pass |
| `F03` | `UC-F03-03` | `US-F03-03-01` | `AC-F03-03-01-01` | `TC-F03-03-01-01-3` | Security/Rule | ACTIVE → ẩn → sửa HIDDEN → thử bỏ ẩn | `tests/listing.test.ts` | `tests/listing.test.ts:272` | Pass |
| `F03` | `UC-F03-03` | `US-F03-03-01` | `AC-F03-03-01-02` | `TC-F03-03-01-02-1` | Negative | Sửa tin `IN_TRANSACTION`/`SOLD`/`EXCHANGED` hoặc user khác sửa tin | `tests/listing.test.ts` | `tests/listing.test.ts:316` | Pass |
| `F03` | `UC-F03-03` | `US-F03-03-01` | `AC-F03-03-01-02` | `TC-F03-03-01-02-2` | Security | User khác sửa tin ACTIVE/HIDDEN | `tests/listing.test.ts` | `tests/listing.test.ts:171` | Pass |
| `F03` | `UC-F03-03` | `US-F03-03-01` | `AC-F03-03-01-03` | `TC-F03-03-01-03-1` | Happy | Sửa giá và bỏ thương hiệu trên tin PENDING | `tests/listing.test.ts` | `tests/listing.test.ts:286` | Pass |
| `F03` | `UC-F03-03` | `US-F03-03-01` | `AC-F03-03-01-03` | `TC-F03-03-01-03-2` | Security | Tắt trao đổi kèm sellerId/status giả mạo | `tests/listing.test.ts` | `tests/listing.test.ts:293` | Pass |
| `F03` | `UC-F03-03` | `US-F03-03-01` | `AC-F03-03-01-03` | `TC-F03-03-01-03-3` | Edge | Lưu không đổi nội dung ACTIVE/HIDDEN | `tests/listing.test.ts` | `tests/listing.test.ts:302` | Pass |
| `F03` | `UC-F03-03` | `US-F03-03-01` | `AC-F03-03-01-04` | `TC-F03-03-01-04-1` | Negative | PATCH rỗng hoặc sai dữ liệu trên ACTIVE/HIDDEN | `tests/listing.test.ts` | `tests/listing.test.ts:325` | Pass |
| `F03` | `UC-F03-03` | `US-F03-03-01` | `AC-F03-03-01-04` | `TC-F03-03-01-04-2` | Negative | Sửa hoặc ẩn id không tồn tại | `tests/listing.test.ts` | `tests/listing.test.ts:204` | Pass |
| `F03` | `UC-F03-04` | `US-F03-04-01` | `AC-F03-04-01-01` | `TC-F03-04-01-01-1` | Happy | Ẩn tin `ACTIVE` thành `HIDDEN` và bỏ ẩn `HIDDEN` thành `ACTIVE` | `tests/listing.test.ts` | `tests/listing.test.ts:335` | Pass |
| `F03` | `UC-F03-04` | `US-F03-04-01` | `AC-F03-04-01-02` | `TC-F03-04-01-02-1` | Negative | Thử ẩn tin `SOLD`/`EXCHANGED`/`PENDING` hoặc sai chủ tin | `tests/listing.test.ts` | `tests/listing.test.ts:347` | Pass |
| `F03` | `UC-F03-04` | `US-F03-04-01` | `AC-F03-04-01-02` | `TC-F03-04-01-02-2` | Security | User khác ẩn tin ACTIVE/HIDDEN | `tests/listing.test.ts` | `tests/listing.test.ts:178` | Pass |
| `F04` | `UC-F04-01` | `US-F04-01-01` | `AC-F04-01-01-01` | `TC-F04-01-01-01-1` | Happy | Gọi `getHomeDiscoveryData()` trên dữ liệu seed | `tests/discovery.test.ts` | `tests/discovery.test.ts:142` | Pass |
| `F04` | `UC-F04-02` | `US-F04-02-01` | `AC-F04-02-01-01` | `TC-F04-02-01-01-1` | Happy | Lọc `/listings?category=dien-thoai&allowExchange=true` | `tests/discovery.test.ts` | `tests/discovery.test.ts:155` | Pass |
| `F04` | `UC-F04-02` | `US-F04-02-01` | `AC-F04-02-01-02` | `TC-F04-02-01-02-1` | Edge | Truyền `minPrice=30000000&maxPrice=10000000` và `sort=invalid` | `tests/discovery.test.ts` | `tests/discovery.test.ts:97` | Pass |
| `F04` | `UC-F04-03` | `US-F04-03-01` | `AC-F04-03-01-01` | `TC-F04-03-01-01-1` | Happy | Lấy chi tiết tin `ACTIVE` (`listing-01`) | `tests/discovery.test.ts` | `tests/discovery.test.ts:198` | Pass |
| `F04` | `UC-F04-03` | `US-F04-03-01` | `AC-F04-03-01-02` | `TC-F04-03-01-02-1` | Negative | Lấy chi tiết tin `PENDING` (`listing-10`) hoặc ID giả | `tests/discovery.test.ts` | `tests/discovery.test.ts:209` | Pass |
| `F04` | `UC-F04-03` | `US-F04-03-01` | `AC-F04-03-01-03` | `TC-F04-03-01-03-1` | Edge | Parse `specsJson` / `imagesJson` lỗi cú pháp JSON | `tests/discovery.test.ts` | `tests/discovery.test.ts:87` | Pass |
| `F04` | `UC-F04-04` | `US-F04-04-01` | `AC-F04-04-01-01` | `TC-F04-04-01-01-1` | Happy | User thêm tin `ACTIVE` vào giỏ, xem danh sách và xóa khỏi giỏ | `tests/cart.test.ts` | `tests/cart.test.ts:213` | Pass |
| `F04` | `UC-F04-04` | `US-F04-04-01` | `AC-F04-04-01-02` | `TC-F04-04-01-02-1` | Negative | Guest thêm vào giỏ hoặc truyền `listingId` không tồn tại | `tests/cart.test.ts` | `tests/cart.test.ts:162` | Pass |
| `F05` | `UC-F05-01` | `US-F05-01-01` | `AC-F05-01-01-01` | `TC-F05-01-01-01-1` | Happy | Gửi yêu cầu mua với `offeredPrice = 0` (đồng ý giá niêm yết) và với giá thương lượng dương | `tests/purchase.test.ts` | `tests/purchase.test.ts:190` | Pass |
| `F05` | `UC-F05-01` | `US-F05-01-01` | `AC-F05-01-01-02` | `TC-F05-01-01-02-1` | Happy | Gửi yêu cầu mua mới sau khi yêu cầu trước đã `CANCELLED` hoặc `REJECTED` | `tests/purchase.test.ts` | `tests/purchase.test.ts:214` | Pass |
| `F05` | `UC-F05-01` | `US-F05-01-01` | `AC-F05-01-01-02` | `TC-F05-01-01-02-2` | Negative | Gửi yêu cầu mua trùng khi đang có `PENDING` hoặc tin đang `IN_TRANSACTION`/`HIDDEN` | `tests/purchase.test.ts` | `tests/purchase.test.ts:226` | Pass |
| `F05` | `UC-F05-01` | `US-F05-01-01` | `AC-F05-01-01-03` | `TC-F05-01-01-03-1` | Security | Người bán tự gửi yêu cầu mua tin của chính mình hoặc Guest gọi API | `tests/purchase.test.ts` | `tests/purchase.test.ts:241` | Pass |
| `F05` | `UC-F05-01` | `US-F05-01-01` | `AC-F05-01-01-03` | `TC-F05-01-01-03-2` | Negative | Gửi `offeredPrice < 0`, số thập phân, vượt Int hoặc `listingId` không tồn tại | `tests/purchase.test.ts` | `tests/purchase.test.ts:250` | Pass |
| `F05` | `UC-F05-02` | `US-F05-02-01` | `AC-F05-02-01-01` | `TC-F05-02-01-01-1` | Happy | Lấy danh sách yêu cầu mua của tôi có lọc `status=PENDING` và phân trang `page=1&limit=20` | `tests/purchase.test.ts` | `tests/purchase.test.ts:267` | Pass |
| `F05` | `UC-F05-02` | `US-F05-02-01` | `AC-F05-02-01-02` | `TC-F05-02-01-02-1` | Negative | Guest gọi API hoặc truyền `status=INVALID` | `tests/purchase.test.ts` | `tests/purchase.test.ts:292` | Pass |
| `F05` | `UC-F05-03` | `US-F05-03-01` | `AC-F05-03-01-01` | `TC-F05-03-01-01-1` | Happy | Chủ yêu cầu hủy `PurchaseRequest` đang `PENDING` | `tests/purchase.test.ts` | `tests/purchase.test.ts:298` | Pass |
| `F05` | `UC-F05-03` | `US-F05-03-01` | `AC-F05-03-01-02` | `TC-F05-03-01-02-1` | Negative | Hủy yêu cầu đã `ACCEPTED` hoặc hủy yêu cầu của người khác | `tests/purchase.test.ts` | `tests/purchase.test.ts:309` | Pass |
| `F05` | `UC-F05-04` | `US-F05-04-01` | `AC-F05-04-01-01` | `TC-F05-04-01-01-1` | Happy | Lấy danh sách có phân trang, có cả thông báo của người khác trong DB | `tests/notification.test.ts` | `tests/notification.test.ts:87` | Pass |
| `F05` | `UC-F05-04` | `US-F05-04-01` | `AC-F05-04-01-02` | `TC-F05-04-01-02-1` | Happy | Lọc unreadOnly=true, chuyển trang và đối chiếu số chưa đọc | `tests/notification.test.ts` | `tests/notification.test.ts:105` | Pass |
| `F05` | `UC-F05-04` | `US-F05-04-01` | `AC-F05-04-01-03` | `TC-F05-04-01-03-1` | Happy | Đánh dấu thông báo của mình đã đọc, sau đó gọi lại | `tests/notification.test.ts` | `tests/notification.test.ts:114` | Pass |
| `F05` | `UC-F05-04` | `US-F05-04-01` | `AC-F05-04-01-03` | `TC-F05-04-01-03-2` | Security | Đánh dấu thông báo của người khác và ID không tồn tại | `tests/notification.test.ts` | `tests/notification.test.ts:127` | Pass |
| `F05` | `UC-F05-04` | `US-F05-04-01` | `AC-F05-04-01-04` | `TC-F05-04-01-04-1` | Happy | Đánh dấu tất cả đã đọc, sau đó gọi lại | `tests/notification.test.ts` | `tests/notification.test.ts:134` | Pass |
| `F05` | `UC-F05-04` | `US-F05-04-01` | `AC-F05-04-01-05` | `TC-F05-04-01-05-1` | Security | Guest và tài khoản LOCKED gọi cả ba API | `tests/notification.test.ts` | `tests/notification.test.ts:147` | Pass |
| `F05` | `UC-F05-04` | `US-F05-04-01` | `AC-F05-04-01-06` | `TC-F05-04-01-06-1` | Integration | Gửi yêu cầu mua hợp lệ và thử gửi trùng | `tests/purchase.test.ts` | `tests/purchase.test.ts:113` | Pass |
| `F05` | `UC-F05-04` | `US-F05-04-01` | `AC-F05-04-01-07` | `TC-F05-04-01-07-1` | Integration | Hủy yêu cầu PENDING rồi thử hủy lại | `tests/purchase.test.ts` | `tests/purchase.test.ts:137` | Pass |
| `F05` | `UC-F05-04` | `US-F05-04-01` | `AC-F05-04-01-08` | `TC-F05-04-01-08-1` | Negative | Tạo thông báo thất bại trong transaction tạo yêu cầu | `tests/purchase.test.ts` | `tests/purchase.test.ts:154` | Pass |
| `F05` | `UC-F05-04` | `US-F05-04-01` | `AC-F05-04-01-08` | `TC-F05-04-01-08-2` | Negative | Tạo thông báo thất bại trong transaction hủy yêu cầu | `tests/purchase.test.ts` | `tests/purchase.test.ts:171` | Pass |
| `F06` | `UC-F06-01` | `US-F06-01-01` | `AC-F06-01-01-01` | `TC-F06-01-01-01-1` | Happy | Chấp nhận 1 request khi listing có 2 request `PENDING` | `tests/transaction.test.ts` | `tests/transaction.test.ts:35` | Pass |
| `F06` | `UC-F06-01` | `US-F06-01-01` | `AC-F06-01-01-02` | `TC-F06-01-01-02-1` | Concurrency | Gọi accept đồng thời cho 2 request cùng 1 listing (double-booking) | `tests/transaction.test.ts` | `tests/transaction.test.ts:54` | Pass |
| `F06` | `UC-F06-01` | `US-F06-01-01` | `AC-F06-01-01-02` | `TC-F06-01-01-02-2` | Security | Người không phải chủ listing gọi accept | `tests/transaction.test.ts` | `tests/transaction.test.ts:39` | Pass |
| `F06` | `UC-F06-01` | `US-F06-01-01` | `AC-F06-01-01-02` | `TC-F06-01-01-02-3` | Negative | Chấp nhận request không còn `PENDING` | `tests/transaction.test.ts` | `tests/transaction.test.ts:45` | Pass |
| `F06` | `UC-F06-02` | `US-F06-02-01` | `AC-F06-02-01-01` | `TC-F06-02-01-01-1` | Happy | Chủ listing từ chối request `PENDING` | `tests/transaction.test.ts` | `tests/transaction.test.ts:65` | Pass |
| `F06` | `UC-F06-02` | `US-F06-02-01` | `AC-F06-02-01-02` | `TC-F06-02-01-02-1` | Negative | Từ chối request không còn `PENDING` hoặc sai chủ tin | `tests/transaction.test.ts` | `tests/transaction.test.ts:75` | Pass |
| `F06` | `UC-F06-03` | `US-F06-03-01` | `AC-F06-03-01-01` | `TC-F06-03-01-01-1` | Happy | Buyer xác nhận (giữ `IN_PROGRESS`), lặp lại vẫn `200`, Seller xác nhận → `COMPLETED` | `tests/transaction.test.ts` | `tests/transaction.test.ts:372` | Pass |
| `F06` | `UC-F06-03` | `US-F06-03-01` | `AC-F06-03-01-02` | `TC-F06-03-01-02-1` | Negative | Người thứ 3 confirm hoặc confirm lại sau khi đã `COMPLETED` | `tests/transaction.test.ts` | `tests/transaction.test.ts:99` | Pass |
| `F06` | `UC-F06-03` | `US-F06-03-01` | `AC-F06-03-01-02` | `TC-F06-03-01-02-2` | Negative | Từ chối xác nhận giao dịch đã `COMPLETED` | `tests/transaction.test.ts` | `tests/transaction.test.ts:105` | Pass |
| `F06` | `UC-F06-03` | `US-F06-03-01` | `AC-F06-03-01-01` | `TC-F06-03-01-01-2` | Rule | Chỉ bật cờ xác nhận của người mua khi mới có một bên xác nhận | `tests/transaction.test.ts` | `tests/transaction.test.ts:127` | Pass |
| `F06` | `UC-F06-03` | `US-F06-03-01` | `AC-F06-03-01-01` | `TC-F06-03-01-01-3` | Rule | Người xác nhận thứ hai bật cờ còn thiếu | `tests/transaction.test.ts` | `tests/transaction.test.ts:138` | Pass |
| `F06` | `UC-F06-03` | `US-F06-03-01` | `AC-F06-03-01-01` | `TC-F06-03-01-01-4` | Rule | Xác nhận lặp giữ nguyên cờ đã có | `tests/transaction.test.ts` | `tests/transaction.test.ts:149` | Pass |
| `F06` | `UC-F06-03` | `US-F06-03-01` | `AC-F06-03-01-01` | `TC-F06-03-01-01-5` | Rule | Nhận biết người mua đã xác nhận | `tests/transaction.test.ts` | `tests/transaction.test.ts:162` | Pass |
| `F06` | `UC-F06-03` | `US-F06-03-01` | `AC-F06-03-01-01` | `TC-F06-03-01-01-6` | Rule | Nhận biết người bán chưa xác nhận | `tests/transaction.test.ts` | `tests/transaction.test.ts:173` | Pass |
| `F06` | `UC-F06-03` | `US-F06-03-01` | `AC-F06-03-01-01` | `TC-F06-03-01-01-7` | Rule | Xác định listing của giao dịch `PURCHASE` khi hoàn tất | `tests/transaction.test.ts` | `tests/transaction.test.ts:186` | Pass |
| `F06` | `UC-F06-03` | `US-F06-03-01` | `AC-F06-03-01-01` | `TC-F06-03-01-01-8` | Rule | Kiểm tra buyer là bên tham gia hợp lệ của giao dịch `PURCHASE` đang tiến hành | `tests/transaction.test.ts` | `tests/transaction.test.ts:95` | Pass |
| `F06` | `UC-F06-03` | `US-F06-03-02` | `AC-F06-03-02-01` | `TC-F06-03-02-01-1` | Happy | Buyer hoặc Seller hủy giao dịch đang `IN_PROGRESS` | `tests/transaction.test.ts` | `tests/transaction.test.ts:460` | Pass |
| `F06` | `UC-F06-03` | `US-F06-03-02` | `AC-F06-03-02-02` | `TC-F06-03-02-02-1` | Negative | Hủy giao dịch đã `COMPLETED` hoặc người ngoài hủy | `tests/transaction.test.ts` | `tests/transaction.test.ts:508` | Pass |
| `F06` | `UC-F06-03` | `US-F06-03-03` | `AC-F06-03-03-01` | `TC-F06-03-03-01-1` | Happy | Hai bên xác nhận hoàn tất giao dịch `EXCHANGE` | `tests/transaction.test.ts` | `tests/transaction.test.ts:222` | Pass |
| `F06` | `UC-F06-03` | `US-F06-03-03` | `AC-F06-03-03-01` | `TC-F06-03-03-01-2` | Rule | Người tham gia được phép thao tác trên giao dịch `EXCHANGE` đang tiến hành | `tests/transaction.test.ts` | `tests/transaction.test.ts:114` | Pass |
| `F06` | `UC-F06-03` | `US-F06-03-03` | `AC-F06-03-03-01` | `TC-F06-03-03-01-3` | Rule | Xác định trạng thái listing của giao dịch `EXCHANGE` khi hoàn tất | `tests/transaction.test.ts` | `tests/transaction.test.ts:192` | Pass |
| `F06` | `UC-F06-03` | `US-F06-03-03` | `AC-F06-03-03-02` | `TC-F06-03-03-02-1` | Happy | Một bên hủy giao dịch `EXCHANGE` đang `IN_PROGRESS` | `tests/transaction.test.ts` | `tests/transaction.test.ts:312` | Pass |
| `F07` | `UC-F07-01` | `US-F07-01-01` | `AC-F07-01-01-01` | `TC-F07-01-01-01-1` | Happy | Validate đề nghị hợp lệ (đổi ngang `cashTopUp = 0` và có tiền bù > 0) | `tests/exchange.test.ts` | `tests/exchange.test.ts:48` | Pass |
| `F07` | `UC-F07-01` | `US-F07-01-01` | `AC-F07-01-01-02` | `TC-F07-01-01-02-1` | Negative | X === Y hoặc `cashTopUp` âm/số thập phân/vượt Int | `tests/exchange.test.ts` | `tests/exchange.test.ts:59` | Pass |
| `F07` | `UC-F07-01` | `US-F07-01-01` | `AC-F07-01-01-02` | `TC-F07-01-01-02-2` | Security | X thuộc B hoặc Y không thuộc B | `tests/exchange.test.ts` | `tests/exchange.test.ts:69` | Pass |
| `F07` | `UC-F07-01` | `US-F07-01-01` | `AC-F07-01-01-02` | `TC-F07-01-01-02-3` | Negative | X/Y không `ACTIVE`, X tắt `allowExchange`, hoặc đã có đề nghị `PENDING` trùng cặp | `tests/exchange.test.ts` | `tests/exchange.test.ts:94` | Pass |
| `F07` | `UC-F07-01` | `US-F07-01-02` | `AC-F07-01-02-01` | `TC-F07-01-02-01-1` | Happy/Rule | Tạo đề nghị, giả mạo danh tính và gửi trùng | `tests/exchange.test.ts` | `tests/exchange.test.ts:259` | Pass |
| `F07` | `UC-F07-01` | `US-F07-01-02` | `AC-F07-01-02-01` | `TC-F07-01-02-01-2` | Security | Phân trang sent/received theo phiên | `tests/exchange.test.ts` | `tests/exchange.test.ts:274` | Pass |
| `F07` | `UC-F07-01` | `US-F07-01-02` | `AC-F07-01-02-02` | `TC-F07-01-02-02-1` | Negative | Thiếu phiên, JSON sai, đầu vào sai, thiếu tin, sai quyền | `tests/exchange.test.ts` | `tests/exchange.test.ts:293` | Pass |
| `F07` | `UC-F07-02` | `US-F07-02-01` | `AC-F07-02-01-01` | `TC-F07-02-01-01-1` | Happy | A chấp nhận đề nghị hợp lệ | `tests/exchange.test.ts` | `tests/exchange.test.ts:308` | Pass |
| `F07` | `UC-F07-02` | `US-F07-02-01` | `AC-F07-02-01-01` | `TC-F07-02-01-01-2` | Happy/Rule | Khi chấp nhận offer (X, Y) có kèm offer/purchase request `PENDING` khác nhắm vào X hoặc Y | `tests/exchange.test.ts` | `tests/exchange.test.ts:323` | Pass |
| `F07` | `UC-F07-02` | `US-F07-02-01` | `AC-F07-02-01-02` | `TC-F07-02-01-02-1` | Negative | Chấp nhận khi Y đã bị khóa ở giao dịch khác | `tests/exchange.test.ts` | `tests/exchange.test.ts:357` | Pass |
| `F07` | `UC-F07-02` | `US-F07-02-01` | `AC-F07-02-01-02` | `TC-F07-02-01-02-2` | Security | Sai người nhận, thiếu phiên hoặc đề nghị không tồn tại | `tests/exchange.test.ts` | `tests/exchange.test.ts:367` | Pass |
| `F07` | `UC-F07-02` | `US-F07-02-02` | `AC-F07-02-02-01` | `TC-F07-02-02-01-1` | Happy/Security | Reject/cancel theo quyền, chặn xử lý lại | `tests/exchange.test.ts` | `tests/exchange.test.ts:376` | Pass |
| `F07` | `UC-F07-03` | `US-F07-03-01` | `AC-F07-03-01-01` | `TC-F07-03-01-01-1` | UI | Render tab, cặp máy, tiền bù, quyền thao tác và danh sách rỗng | `tests/exchange.test.ts` | `tests/exchange.test.ts:395` | Pass |
| `F07` | `UC-F07-03` | `US-F07-03-01` | `AC-F07-03-01-02` | `TC-F07-03-01-02-1` | UI/API | Modal nhận X và API nạp thiết bị Y theo phiên | `tests/exchange.test.ts` | `tests/exchange.test.ts:423` | Pass |
| `F08` | `UC-F08-01` | `US-F08-01-01` | `AC-F08-01-01-01` | `TC-F08-01-01-01-1` | Happy | User gửi báo cáo hợp lệ cho tin `ACTIVE` của người khác | `tests/report-admin.test.ts` | `tests/report-admin.test.ts:151` | Pass |
| `F08` | `UC-F08-01` | `US-F08-01-01` | `AC-F08-01-01-02` | `TC-F08-01-01-02-1` | Security | Tự báo cáo tin của chính mình | `tests/report-admin.test.ts` | `tests/report-admin.test.ts:174` | Pass |
| `F08` | `UC-F08-01` | `US-F08-01-01` | `AC-F08-01-01-02` | `TC-F08-01-01-02-2` | Negative | Gửi báo cáo lần 2 khi báo cáo đầu trên cùng tin vẫn đang `PENDING` | `tests/report-admin.test.ts` | `tests/report-admin.test.ts:189` | Pass |
| `F08` | `UC-F08-01` | `US-F08-01-01` | `AC-F08-01-01-03` | `TC-F08-01-01-03-1` | Negative | Guest gửi báo cáo, hoặc `reason` rỗng, hoặc `listingId` không tồn tại | `tests/report-admin.test.ts` | `tests/report-admin.test.ts:223` | Pass |
| `F08` | `UC-F08-02` | `US-F08-02-01` | `AC-F08-02-01-01` | `TC-F08-02-01-01-1` | Happy | Admin duyệt tin `PENDING → ACTIVE` và từ chối tin `PENDING → REJECTED` | `tests/report-admin.test.ts` | `tests/report-admin.test.ts:253` | Pass |
| `F08` | `UC-F08-02` | `US-F08-02-01` | `AC-F08-02-01-02` | `TC-F08-02-01-02-1` | Security | User thường gọi API duyệt tin hoặc duyệt tin đã `SOLD` | `tests/report-admin.test.ts` | `tests/report-admin.test.ts:279` | Pass |
| `F08` | `UC-F08-03` | `US-F08-03-01` | `AC-F08-03-01-01` | `TC-F08-03-01-01-1` | Happy | Admin xử lý `RESOLVED` kèm `rejectListing: true` và `adminNote` trên tin `ACTIVE` | `tests/report-admin.test.ts` | `tests/report-admin.test.ts:297` | Pass |
| `F08` | `UC-F08-03` | `US-F08-03-01` | `AC-F08-03-01-01` | `TC-F08-03-01-01-2` | Happy | Admin xử lý `DISMISSED` báo cáo không hợp lệ | `tests/report-admin.test.ts` | `tests/report-admin.test.ts:337` | Pass |
| `F08` | `UC-F08-03` | `US-F08-03-01` | `AC-F08-03-01-02` | `TC-F08-03-01-02-1` | Negative | Xử lý lại báo cáo đã `RESOLVED` hoặc `rejectListing: true` trên tin `SOLD` | `tests/report-admin.test.ts` | `tests/report-admin.test.ts:366` | Pass |
| `F08` | `UC-F08-04` | `US-F08-04-01` | `AC-F08-04-01-01` | `TC-F08-04-01-01-1` | Happy | Admin khóa rồi mở khóa tài khoản `USER` thường | `tests/report-admin.test.ts` | `tests/report-admin.test.ts:425` | Pass |
| `F08` | `UC-F08-04` | `US-F08-04-01` | `AC-F08-04-01-02` | `TC-F08-04-01-02-1` | Security | Admin tự khóa mình, khóa Admin khác, hoặc `USER` thường gọi API | `tests/report-admin.test.ts` | `tests/report-admin.test.ts:459` | Pass |
