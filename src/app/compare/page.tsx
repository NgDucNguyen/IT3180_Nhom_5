import Link from "next/link";
import { Container } from "@/components/layout";
import { EmptyState, ListingCard } from "@/components/ui";
import { CompareScaleIcon } from "@/components/ui/Icons";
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
    sellerId: item.seller.id,
    sellerName: item.seller.fullName,
    shopName: item.seller.shop?.name ?? null,
    shopSlug: item.seller.shop?.slug ?? null,
    shopVerified: Boolean(item.seller.shop?.isVerified),
  }));

  const suggestedListings = featured
    ? featured.latestListings
        .filter((item) => !listings.some((selected) => selected.id === item.id))
        .slice(0, 5)
    : [];

  return (
    <main className="py-8">
      <Container>
        <div className="mb-6 rounded-2xl border border-[#e7dfd8] bg-white p-5 shadow-2xs">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-[#8c7a6b]"
          >
            <Link href="/" className="hover:text-[#7c4a2d]">
              Trang chủ
            </Link>
            <span>/</span>
            <Link href="/listings" className="hover:text-[#7c4a2d]">
              Khám phá
            </Link>
            <span>/</span>
            <span className="font-semibold text-[#3e2723]">
              So sánh cấu hình thiết bị
            </span>
          </nav>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <h1 className="inline-flex items-center gap-2 text-2xl font-extrabold tracking-tight text-[#222222]">
              <CompareScaleIcon className="h-6 w-6 text-[#7c4a2d]" />
              <span>So sánh cấu hình</span>
            </h1>
            <Link
              href="/listings"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd5cc] bg-[#faf7f4] px-3.5 py-2 text-xs font-bold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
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
              icon={<CompareScaleIcon className="h-7 w-7" />}
              title="Chưa có thiết bị nào trên bàn so sánh"
              description="Hãy bấm nút '+ So sánh' trên thẻ sản phẩm hoặc trang chi tiết để chọn 2–3 thiết bị bạn muốn đối chiếu cấu hình."
              actionLabel="Khám phá thiết bị ngay"
              actionHref="/listings"
            />
          </div>
        )}

        {suggestedListings.length > 0 && (
          <section className="mt-10">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#222222] sm:text-lg">
                Gợi ý thiết bị đang mở bán để chọn so sánh
              </h2>
              <Link
                href="/listings"
                className="text-xs font-bold text-[#7c4a2d] hover:underline"
              >
                Xem toàn bộ →
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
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
