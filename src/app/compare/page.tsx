import Link from "next/link";
import { Container } from "@/components/layout";
import { EmptyState, ListingCard } from "@/components/ui";
import {
  ComparePageClient,
  MAX_COMPARE_ITEMS,
  buildComparisonMatrix,
  getHomeFeaturedData,
  getListingsForComparison,
  normalizeCompareIds,
  type CompareClientListing,
} from "@/features/discovery";

export const dynamic = "force-dynamic";

interface ComparePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Trang So sánh cấu hình thiết bị (`/compare?ids=id1,id2,id3`).
 * - Chỉ truy vấn các tin đăng `ACTIVE` từ Prisma (không lộ `passwordHash`).
 * - Gộp toàn bộ khoá `specsJson` và làm nổi bật các hàng thông số khác biệt.
 *
 * Chủ sở hữu: TV4 (UI/UX Lead & Module Discovery).
 */
export default async function ComparePage({ searchParams }: ComparePageProps) {
  const resolvedParams = await searchParams;
  const requestedIds = normalizeCompareIds(resolvedParams.ids, MAX_COMPARE_ITEMS);
  const hasQueryIds = requestedIds.length > 0;

  const [listings, featured] = await Promise.all([
    getListingsForComparison(requestedIds),
    requestedIds.length < 2 ? getHomeFeaturedData() : Promise.resolve(null),
  ]);

  const skippedCount = Math.max(0, requestedIds.length - listings.length);
  const specRows = buildComparisonMatrix(listings);

  const clientListings: CompareClientListing[] = listings.map((item) => ({
    id: item.id,
    title: item.title,
    price: item.price,
    condition: item.condition,
    allowExchange: item.allowExchange,
    exchangePreference: item.exchangePreference,
    image: item.images[0] ?? "/images/placeholder-device.svg",
    categoryName: item.category.name,
    categorySlug: item.category.slug,
    brandName: item.brand?.name ?? "Phụ kiện / Đa hãng",
    sellerName: item.seller.fullName,
    shopName: item.seller.shop?.name ?? null,
    shopSlug: item.seller.shop?.slug ?? null,
    shopVerified: Boolean(item.seller.shop?.isVerified),
  }));

  const suggestedListings = featured
    ? featured.latestListings
        .filter((item) => !listings.some((selected) => selected.id === item.id))
        .slice(0, 4)
    : [];

  return (
    <main className="py-8">
      <Container>
        {/* Breadcrumb & Tiêu đề trang */}
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-slate-500"
          >
            <Link href="/" className="hover:text-indigo-600">
              Trang chủ
            </Link>
            <span>/</span>
            <Link href="/listings" className="hover:text-indigo-600">
              Khám phá
            </Link>
            <span>/</span>
            <span className="font-semibold text-slate-800">
              So sánh cấu hình thiết bị
            </span>
          </nav>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                ⚖️ So sánh cấu hình thiết bị
              </h1>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                Đặt cạnh nhau tối đa {MAX_COMPARE_ITEMS} thiết bị đang mở bán để
                đối chiếu giá, tình trạng, hỗ trợ trao đổi và toàn bộ thông số kỹ
                thuật.
              </p>
            </div>
            <Link
              href="/listings"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            >
              ← Quay lại Khám phá
            </Link>
          </div>
        </div>

        {clientListings.length > 0 ? (
          <ComparePageClient
            listings={clientListings}
            specRows={specRows}
            requestedIds={requestedIds}
            hasQueryIds={hasQueryIds}
            skippedCount={skippedCount}
          />
        ) : (
          <div className="space-y-8">
            <ComparePageClient
              listings={[]}
              specRows={[]}
              requestedIds={requestedIds}
              hasQueryIds={hasQueryIds}
              skippedCount={skippedCount}
            />
            <EmptyState
              icon="⚖️"
              title="Chưa có thiết bị nào trên bàn so sánh"
              description="Hãy bấm nút '+ So sánh' trên thẻ sản phẩm hoặc trang chi tiết để chọn 2–3 thiết bị bạn muốn đối chiếu cấu hình."
              actionLabel="Khám phá thiết bị ngay"
              actionHref="/listings"
            />
          </div>
        )}

        {/* Gợi ý thiết bị đang bán để người dùng chọn thêm nhanh */}
        {suggestedListings.length > 0 && (
          <section className="mt-10">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                Gợi ý thiết bị đang mở bán để chọn so sánh
              </h2>
              <Link
                href="/listings"
                className="text-xs font-bold text-indigo-600 hover:underline"
              >
                Xem toàn bộ →
              </Link>
            </div>
            <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {suggestedListings.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          </section>
        )}
      </Container>
    </main>
  );
}
