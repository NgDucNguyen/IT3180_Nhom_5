# Test Cases - UC-11: So sánh cấu hình thiết bị

- **Nguồn đặc tả:** [UC-11-so-sanh-cau-hinh-thiet-bi/dac-ta.md](../../../01-phantich/use-cases/UC-11-so-sanh-cau-hinh-thiet-bi/dac-ta.md)
- **Hàm / Tuyến trang liên quan:** `normalizeCompareIds()`, `buildCompareHref()`, `buildComparisonMatrix()`, `getListingsForComparison()`, `/compare`
- **Quy tắc thiết kế kiểm chứng:** Giới hạn tối đa `MAX_COMPARE_ITEMS = 3` thiết bị; khử ID trùng lặp; chỉ so sánh tin `ACTIVE`; chịu lỗi an toàn với `specsJson` rỗng hoặc hỏng cú pháp; tự dọn ID hết hạn khỏi `localStorage`.
- **Bổ sung kiểm chứng UI 21/12/2026:** `TC-11.1.2-1`, `TC-11.1.4-1` đạt Light/Dark trên Chrome/CDP; xem [biên bản tổng hợp TV4](../UC-10-kham-pha-tim-kiem-loc-tin/evidence/ui-v2-20261221/verification.md) và ảnh trong `evidence/ui-v2-20261221/`.

---

## 1. `US-11.1` - Chọn và so sánh cấu hình 2 đến 3 thiết bị

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-11.1.1-1** | `AC-11.1.1` | Happy Path | 3 tin `ACTIVE`: `lst-iphone15pm`, `lst-xiaomi14`, `lst-s24ultra` có `specsJson` đầy đủ. | Gọi `getListingsForComparison("lst-iphone15pm,lst-xiaomi14,lst-s24ultra")` và `buildComparisonMatrix()`. | Trả đúng 3 tin theo đúng thứ tự, không lộ `passwordHash`; so 2 máy đầu: `storage` giống nhau (`hasDifference: false`), `chip` khác nhau (`hasDifference: true`); so đủ 3 máy: `storage` chuyển `hasDifference: true`. | `Vitest` + UI | Pass |
| **TC-11.1.2-1** | `AC-11.1.2` | Alternative | Trình duyệt đã lưu 2 ID hợp lệ trong `localStorage` (`elade_compare_listings_v1`). | Mở trực tiếp `/compare` không kèm `?ids=`, sau đó bật checkbox **Chỉ hiện thông số khác biệt**. | Tự điều hướng sang `/compare?ids=...`; bật bộ lọc chỉ giữ các dòng có `hasDifference = true`. | Chrome/CDP Light + Dark, 21/12/2026 ([ảnh Light](evidence/ui-v2-20261221/tc-11-1-2-diff-light.png), [ảnh Dark](evidence/ui-v2-20261221/tc-11-1-2-diff-dark.png)) | Pass |
| **TC-11.1.3-1** | `AC-11.1.3` | Exception | Đầu vào có 4 ID kèm trùng lặp và khoảng trắng thừa: `[" lst-iphone15pm , lst-s24ultra ", "lst-iphone15pm", "lst-xiaomi14", "lst-mba-m3"]`. | Gọi `normalizeCompareIds()` và `buildCompareHref()`. | Khử trùng và cắt còn đúng `3` phần tử `["lst-iphone15pm", "lst-s24ultra", "lst-xiaomi14"]`; URL mã hóa đúng chuẩn. | `Vitest` | Pass |
| **TC-11.1.3-2** | `AC-11.1.3` | Exception | 3 bản ghi gồm: `a` JSON hợp lệ, `b` JSON hỏng `"{invalid-json-syntax"`, `c` `specsJson = null`; kèm mảng rỗng `[]`. | Gọi `buildComparisonMatrix()`. | Không ném ngoại lệ; dòng `ram` có `values = ["16GB", null, null]` và `hasDifference = true`; mảng rỗng trả `[]`. | `Vitest` | Pass |
| **TC-11.1.4-1** | `AC-11.1.4` | Timeout | Mất kết nối tạm thời khi bấm **So sánh ngay** trên `CompareBar`. | Tải trang `/compare?ids=...` khi offline, sau đó kết nối lại và tải lại. | Dữ liệu trong `localStorage` không bị mất; tải lại khôi phục nguyên vẹn bảng so sánh. | Chrome/CDP Light + Dark, 21/12/2026 ([biên bản & ảnh](../UC-10-kham-pha-tim-kiem-loc-tin/evidence/ui-v2-20261221/verification.md)) | Pass |
| **TC-11.1.5-1** | `AC-11.1.5` | Conflict | Query chứa 1 tin `ACTIVE` (`lst-iphone15pm`), 1 tin `PENDING` (`lst-tab-s9`) và 1 ID giả (`id-khong-ton-tai`). | Gọi `getListingsForComparison("lst-iphone15pm,lst-tab-s9,id-khong-ton-tai")` và kiểm tra UI `/compare`. | Chỉ giữ lại đúng 1 tin `ACTIVE` (`lst-iphone15pm`), `skippedCount = 2`; UI hiển thị banner cảnh báo và tự dọn 2 ID hết hạn khỏi `localStorage`. | `Vitest` + UI | Pass |
