# Sprint Backlogs — Elade C2C

Bản đối chiếu của TV1 dựa trên WBS (tham chiếu lịch sử V1, không còn liên kết hiện hành), [Product Backlog](product-backlog.md), lịch sử merge và kết quả nghiệm thu Sprint 3 trên `main` tại `e96f1f4`. Các buổi Review, Retrospective và demo cần nhóm xác nhận riêng.

## Sprint 1 · 03–16/11/2026

**Mục tiêu.** Chốt nền tảng dữ liệu và kiến trúc, đặc tả chức năng, xác thực cơ bản, tạo và khám phá tin.

| WBS | Đầu ra | Người phụ trách | Trạng thái và bằng chứng |
|---|---|---|---|
| 1.1–1.2 | Phạm vi MVP, phân vùng và quy tắc nhóm | TV1, TV2, TV3 | Hoàn thành. [SRS tổng quan](../../_archive-sprint3/srs/overview.md), [AGENTS](../../../AGENTS.md). |
| 1.3–1.5 | State Machine, Prisma/SQLite, seed và catalog | TV2, TV5, TV6 | Hoàn thành. [Trạng thái](../../../src/lib/listing-state.ts), [schema](../../../prisma/schema.prisma), [test catalog](../../../tests/api-catalog.test.ts). |
| 1.6–1.7 | UI dùng chung, trang chủ, tìm kiếm và chi tiết | TV4 | Hoàn thành. UI (tham chiếu lịch sử V1, không còn liên kết hiện hành), [test discovery](../../../tests/discovery.test.ts). |
| 1.8 | Đăng ký, đăng nhập, đăng xuất và phiên | TV1 | Hoàn thành. [Merge Auth Sprint 1](https://github.com/NgDucNguyen/IT3180_Nhom_5/commit/4a4b96c), [test Auth](../../../tests/auth.test.ts). |
| 1.9 | Tạo tin bán và kiểm tra dữ liệu đầu vào | TV3 | Hoàn thành. [Merge Listing Sprint 1](https://github.com/NgDucNguyen/IT3180_Nhom_5/commit/9abbe11), [test Listing](../../../tests/listing.test.ts). |
| 1.10 | Đặc tả và khung nghiệp vụ nhóm mua, giao dịch, trao đổi và Admin | TV5–TV8 | Hoàn thành. Mục lục SRS (tham chiếu lịch sử V1, không còn liên kết hiện hành). |
| 1.11 | Kiểm tra tích hợp và demo Sprint 1 | TV8, cả nhóm | Có kết quả kiểm tra bản tích hợp hiện tại. Kết quả buổi demo Sprint 1 cần xác nhận riêng. |

### Sprint 1 Review và Retrospective

| Hạng mục | Kết quả / Hành động |
|---|---|
| Review | Auth, catalog, tạo tin và discovery có mã hoặc kiểm thử tương ứng. Chuyển cập nhật hồ sơ và các luồng giao dịch sang Sprint 2. |
| Retrospective | Chuẩn hóa mã truy vết AC/TC qua các spec và test. Lưu kết quả demo theo commit trong lần tổng kết tiếp theo. Đây là hành động đề xuất từ rà soát repo. |

## Sprint 2 · 17–30/11/2026

**Mục tiêu.** Hoàn thiện hồ sơ, quản lý tin, yêu cầu mua, xác nhận giao dịch, tin đã lưu và tích hợp các luồng báo cáo, trao đổi.

| WBS | Đầu ra | Người phụ trách | Trạng thái và bằng chứng |
|---|---|---|---|
| 2.1 | Cập nhật hồ sơ và đồng bộ Navbar | TV1, TV4 | Hoàn thành. [PR #14](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/14), checklist F01 (tham chiếu lịch sử V1, không còn liên kết hiện hành). |
| 2.2 | Dữ liệu ảnh mẫu và catalog tích hợp | TV2 | Ảnh mẫu và catalog đã tích hợp tại mốc đối chiếu. Wave 0 tiếp tục tối ưu truy vấn và bổ sung [số đo trên SQLite đã seed](../../_archive-sprint3/srs/module-tv2-catalog.md). [PR #8](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/8), [PR #9](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/9). |
| 2.3 | Quản lý và gửi duyệt lại tin sau chỉnh sửa | TV3 | Hoàn thành. Quy tắc `HIDDEN → PENDING` và mã test F03 đã tích hợp qua [PR #23](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/23). |
| 2.4 | Gửi, xem và hủy yêu cầu mua | TV5 | Hoàn thành. [PR #13](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/13). |
| 2.5 | Chấp nhận, từ chối, hoàn tất và hủy giao dịch | TV6 | Hoàn thành. [PR #11](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/11). |
| 2.6 | Trao đổi trên giao diện và gửi báo cáo vi phạm | TV7, TV8 | Hoàn thành. [PR #10](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/10), [PR #15](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/15), [PR #19](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/19). |
| 2.7 | Kiểm thử tự động yêu cầu mua và giao dịch | TV5, TV6, TV8 | Hoàn thành. [Test yêu cầu mua](../../../tests/purchase.test.ts), [test giao dịch](../../../tests/transaction.test.ts). |
| 2.8 | Sprint Review, Retrospective, demo và kế hoạch kế tiếp | TV1, cả nhóm | Có kết quả đối chiếu trong bảng dưới. Cần xác nhận kết quả buổi họp và demo thực tế. |
| 2.9–2.10 | Mở và quản lý Shop, lưu tin trong Cart | TV4 | Hoàn thành. [PR #17](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/17), [PR #12](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/12). |

### Sprint 2 Review và Retrospective

| Hạng mục | Kết quả / Hành động |
|---|---|
| Review | Tại `ceb72cb` checklist có 57/62 mục đã đánh dấu. Năm mục F03 còn lại đã hoàn thành qua PR #23. Tại `5b25e27`, kiểm tra lại đạt 291/291 ca Vitest trên 12 tệp với SQLite đã seed. |
| Retrospective | Theo dõi riêng các mốc triển khai, tích hợp và bàn giao. Khi tổng kết với nhóm, đối chiếu PR đã merge, truy vết và bằng chứng demo. |

## Sprint 3 · Trao đổi và mở rộng theo Wave

**Mục tiêu.** Hoàn thiện các luồng trao đổi, thông báo, ảnh, so sánh, bảo mật tài khoản, quản trị và tự động hóa E2E theo phân công Sprint 3 (tham chiếu lịch sử V1, không còn liên kết hiện hành).

| WBS | Đầu ra | Chủ trì | Trạng thái đối chiếu |
|---|---|---|---|
| 3.1–3.2 | Đề nghị, khóa hai tin, hoàn tất và hủy giao dịch trao đổi | TV6, TV7 | Đã tích hợp qua [PR #10](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/10), [PR #18](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/18) và [PR #21](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/21). |
| 3.3 | Thống kê cá nhân trên `/profile` | TV1 | Đã tích hợp qua [PR #25](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/25) tại mốc `5b25e27`. |
| 3.4 · Wave 0 | Schema, helper, cấu hình upload và số đo hiệu năng catalog | TV2 | Đã tích hợp qua [PR #26](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/26) tại `1ea2207`. |
| 3.5 · Wave 1 | Đổi mật khẩu trong hồ sơ và cập nhật hồ sơ Agile | TV1 | Đã tích hợp và nghiệm thu. [PR #30](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/30), UC-F01-05 (tham chiếu lịch sử V1, không còn liên kết hiện hành). |
| 3.6 · Wave 1 | Tải nhiều ảnh trực tiếp và chọn ảnh bìa | TV3 | Đã tích hợp và nghiệm thu. [PR #32](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/32). |
| 3.7 · Wave 1 | So sánh cấu hình, chuông thông báo và Lightbox | TV4 | Đã tích hợp và nghiệm thu. [PR #29](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/29). |
| 3.8 · Wave 1 | API thông báo và sự kiện yêu cầu mua | TV5 | Đã tích hợp và nghiệm thu. [PR #31](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/31). |
| 3.9 · Wave 1 | Thông báo và bộ lọc giao dịch | TV6 | Đã tích hợp và nghiệm thu. [PR #28](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/28). |
| 3.10 · Wave 1 | Thông báo trao đổi và sơ đồ tuần tự | TV7 | Đã tích hợp và nghiệm thu. [PR #27](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/27). |
| 3.11 · Wave 1 | Thống kê Admin, nhật ký kiểm duyệt và tự động hóa E2E | TV8 | Đã tích hợp và nghiệm thu. [PR #33](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/33). |
| 3.12 · Wave 2 | Kiểm tra chuông, upload/Lightbox và E2E-01–E2E-04 | TV3–TV5, TV8 | Đã tích hợp và nghiệm thu hồi quy. [PR #34](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/34) sửa kiểm thử Shop/Discovery. [PR #35](https://github.com/NgDucNguyen/IT3180_Nhom_5/pull/35) chốt QA Sign-off. |

**Kết quả nghiệm thu:** Sprint 3 đã hoàn tất Wave 0, Wave 1 và Wave 2 QA Sign-off trên `main` tại `e96f1f4`. Vitest đạt 13/13 file và 367/367 test Pass (100%). Ma trận truy vết có 39 UC, 46 US, 120/120 AC có TC (100%) và 172/172 TC gắn Vitest (100%). [Báo cáo kiểm thử](../../_archive-sprint3/testing/test-execution-report.md), [ma trận truy vết](../../_archive-sprint3/specs/traceability-matrix.md).

## Theo dõi bổ sung V2 - Auth do TV5 tiếp nhận (20/12/2026)

Nhánh thực hiện: feat/tv5-v2-auth-takeover, xuất phát từ v2. TV5 thực hiện nhiệm vụ TV1-01..14; quyền sở hữu module vẫn theo AGENTS. Commit mới từ TV1-07 ghi [TV5], không viết lại lịch sử tác giả các commit trước. Main V1 giữ nguyên.

| Nhiệm vụ | Đầu ra V2 | Trạng thái trên nhánh |
|---|---|---|
| TV1-01..04 | tokenVersion, secret mẫu, bcrypt giả, sliding window, Unicode và Same-Origin | Code và test tự động đạt |
| TV1-05..07 | Streaming upload, dọn ảnh, ProfileForm chỉ gửi thay đổi, city tùy chỉnh, next an toàn | Code và hồi quy API đạt; giao diện cần kiểm tra lại |
| TV1-08..09 | Logout-all, SecurityPanel, metadata, loading/error | Code, test API và build đạt; UI cần kiểm tra lại |
| TV1-10..11 | Test upload, thu hồi phiên, hạn mức và phân quyền | Toàn bộ check 670/670 test trong 18 file đạt, riêng nhánh hiện tại |
| TV1-12..14 | Đặc tả UC-01..04, test cases, PM docs và nhãn archive V1 | Đã cập nhật; kiểm tra link nội bộ trước commit |

Không đổi các SP của PBI lịch sử hoặc tự nhận bản V2 đã nghiệm thu/merge. Các công việc mới dùng mã TV1-xx trong phân công; ước lượng chung cần nhóm thống nhất. Trước PR vào v2: kiểm tra Light/Dark, luồng upload rồi lưu hồ sơ, logout-all ở hai phiên và ít nhất một review.
