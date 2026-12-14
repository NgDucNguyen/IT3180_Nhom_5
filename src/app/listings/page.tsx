import Link from "next/link";
import { Container } from "@/components/layout";
import { EmptyState, ListingCard, Pagination } from "@/components/ui";
import { SearchIcon } from "@/components/ui/Icons";
import {
  getDiscoveryCatalog,
  normalizeDiscoverySearchParams,
  searchActiveListings,
  serializeDiscoverySearchParams,
} from "@/features/discovery";
import { DiscoveryFilterBar } from "@/features/discovery/components/DiscoveryFilterBar";

export const dynamic = "force-dynamic";

interface ListingsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Trang Khám phá & Tìm kiếm thiết bị (`/listings`) - Bố cục toàn chiều ngang:
 * Bộ lọc ngang + Modal Lọc Nâng Cao + Chuyển đổi Lưới 5 cột / Danh sách.
 */
export default async function ListingsPage({
  searchParams,
}: ListingsPageProps) {
  const resolvedParams = await searchParams;
  const normalizedFilters = normalizeDiscoverySearchParams(resolvedParams);
  const [catalog, result] = await Promise.all([
    getDiscoveryCatalog(normalizedFilters),
    searchActiveListings(normalizedFilters),
  ]);

  const { appliedFilters } = result;
  const viewMode = appliedFilters.view === "list" ? "list" : "grid";
  const serializedParams = serializeDiscoverySearchParams(appliedFilters);

  const activeCategory = catalog.categories.find(
    (c) => c.slug === appliedFilters.category || c.id === appliedFilters.category,
  );

  return (
    <main className="py-6 sm:py-8">
      <Container className="space-y-5">
        {/* Breadcrumb & Tiêu đề gọn */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs text-[#8c7a6b]"
            >
              <Link href="/" className="hover:text-[#7c4a2d]">
                Trang chủ
              </Link>
              <span>/</span>
              <span className="font-semibold text-[#3e2723]">
                {activeCategory ? activeCategory.name : "Khám phá"}
              </span>
            </nav>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight text-[#222222] sm:text-2xl">
              {activeCategory
                ? `${activeCategory.name} đang bán`
                : "Khám phá"}
              {appliedFilters.city ? ` tại ${appliedFilters.city}` : ""}
            </h1>
          </div>
        </div>

        {/* Bộ lọc ngang & Modal lọc nâng cao */}
        <DiscoveryFilterBar
          categories={catalog.categories}
          brands={catalog.brands}
          appliedFilters={appliedFilters}
          totalResults={result.total}
        />

        {/* Danh sách kết quả dạng Lưới 5 cột hoặc Danh sách ngang */}
        {result.items.length === 0 ? (
          <EmptyState
            icon={<SearchIcon className="h-7 w-7" />}
            title="Không tìm thấy thiết bị phù hợp"
            description="Hãy thử nới lỏng khoảng giá, đổi khu vực hoặc xóa bớt bộ lọc để xem thêm tin đăng mới."
            actionLabel="Xem tất cả thiết bị"
            actionHref="/listings"
          />
        ) : viewMode === "list" ? (
          <div className="space-y-3">
            {result.items.map((item, index) => (
              <div
                key={item.id}
                style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
                className="animate-elade-fade-up"
              >
                <ListingCard listing={item} layout="list" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {result.items.map((item, index) => (
              <div
                key={item.id}
                style={{ animationDelay: `${Math.min(index, 9) * 50}ms` }}
                className="animate-elade-fade-up"
              >
                <ListingCard listing={item} layout="grid" className="h-full" />
              </div>
            ))}
          </div>
        )}

        <Pagination
          currentPage={result.page}
          totalPages={result.totalPages}
          basePath="/listings"
          searchParams={serializedParams}
        />
      </Container>
    </main>
  );
}
