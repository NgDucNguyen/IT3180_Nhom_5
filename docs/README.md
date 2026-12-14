# Tài liệu Dự án Elade (Nhóm 5 - IT3180)

Thư mục `docs/` được tổ chức theo 4 nhóm tài liệu chính phục vụ báo cáo, phát triển và nghiệm thu phiên bản **Elade v2**:

## 1. Quản lý dự án & Bàn giao (`00-quan-ly/`)
- [product-vision.md](./00-quan-ly/product-vision.md) — Tầm nhìn sản phẩm, đối tượng sử dụng & phạm vi
- [agile/product-backlog.md](./00-quan-ly/agile/product-backlog.md) — Product Backlog & ước lượng Story Points
- [agile/sprint-backlogs.md](./00-quan-ly/agile/sprint-backlogs.md) — Kế hoạch & tiến độ các Sprint
- [deployment-guide.md](./00-quan-ly/deployment-guide.md) — Hướng dẫn cài đặt, seed DB & vận hành local
- [demo-script.md](./00-quan-ly/demo-script.md) — Kịch bản trình diễn hệ thống
- [presentation-outline.md](./00-quan-ly/presentation-outline.md) — Dàn ý slide thuyết trình & danh mục bàn giao

## 2. Giai đoạn 1 — Phân tích & Mô hình hóa yêu cầu (`01-phantich/`)
- [00-phan-tich-chung.md](./01-phantich/00-phan-tich-chung.md) — Tác nhân, Sơ đồ Use Case tổng quát, Danh mục FR/NFR, 6 Máy trạng thái & Quy tắc nghiệp vụ
- `use-cases/UC-01` .. `UC-26` — Đặc tả chi tiết từng Use Case, quy tắc nghiệp vụ & sơ đồ luồng

## 3. Giai đoạn 2 — Thiết kế kiến trúc, Dữ liệu & Giao diện (`02-thietke/`)
- [01-kien-truc-he-thong.md](./02-thietke/01-kien-truc-he-thong.md) — Kiến trúc Modular Monolith, NFR & triển khai
- [02-thiet-ke-csdl.md](./02-thietke/02-thiet-ke-csdl.md) — Thiết kế 15 bảng SQLite chuẩn 3NF & ERD
- [03-thiet-ke-lop-va-nghiep-vu.md](./02-thietke/03-thiet-ke-lop-va-nghiep-vu.md) — Thiết kế lớp BCE, State Machine & dịch vụ lõi
- [04-hop-dong-api.md](./02-thietke/04-hop-dong-api.md) — Hợp đồng REST API đầy đủ cho toàn bộ 54 Route Handlers
- [05-thiet-ke-giao-dien.md](./02-thietke/05-thiet-ke-giao-dien.md) — Design System (Light/Dark), Sitemap 16 trang & UX
- [design-patterns.md](./02-thietke/design-patterns.md) — Các mẫu thiết kế (Singleton, MVC, State Machine, Strategy, Observer...)

## 4. Giai đoạn 3 — Kế hoạch & Kết quả kiểm thử (`03-kiemthu/`)
- [00-ke-hoach-kiem-thu.md](./03-kiemthu/00-ke-hoach-kiem-thu.md) — Chiến lược kiểm thử, EP/BVA & tổng hợp kết quả Vitest
- `use-cases/UC-01` .. `UC-26` — Bộ test cases chi tiết & minh chứng ảnh chụp (`evidence/`)

## 5. Tài nguyên phụ & Lưu trữ
- `screenshots/` — Ảnh chụp màn hình giao diện Elade
- `_internal/` — Quy chuẩn viết tài liệu (`DOCS-TEMPLATE.md`, `TEAM-AI-PROMPTS.md`)
- `_archive-sprint3/` — Lưu trữ tài liệu mốc v1 (Sprint 3 - ElectroSwap C2C: `srs/`, `specs/`, `testing/`, `diagrams/`, `ui/`, `api-drafts/`)
