import Link from "next/link";
import { Container } from "@/components/layout";
import { CategoryIcon } from "@/components/ui/Icons";
import { getHomeFeaturedData } from "@/features/discovery";
import { HomeFeedTabs } from "@/features/discovery/components/HomeFeedTabs";
import { HomeHeroSearchBar } from "@/features/discovery/components/HomeHeroSearchBar";

export const dynamic = "force-dynamic";

/**
 * Trang chủ Elade - Bố cục sàn C2C tông Nâu Ấm:
 * Hero hòa liền Header + Thanh tìm kiếm & chọn khu vực nổi vắt ngang mép dưới +
 * Dải icon danh mục gọn + Bảng tin dạng Tab 5 cột + Thương hiệu phổ biến.
 */
export default async function HomePage() {
  const { catalog, exchangeListings, latestListings } =
    await getHomeFeaturedData();

  return (
    <main className="pb-14">
      {/* Hero Banner hòa liền phía sau Header (overlay trên trang chủ) */}
      <section
        id="home-hero-section"
        className="relative -mt-16 overflow-hidden bg-gradient-to-br from-[#3e2414] via-[#6e3e22] to-[#985a31] pt-16 text-white"
      >
        {/* Nét cong trang trí ấm áp hai bên Hero */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 260"
          fill="none"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
        >
          <path
            d="M-80 220 C 90 110, 210 250, 320 120 C 370 60, 330 -10, 260 40 C 190 90, 220 185, 390 250"
            stroke="#F8B654"
            strokeWidth="18"
            strokeLinecap="round"
            opacity="0.5"
          />
          <path
            d="M1520 60 C 1350 20, 1260 190, 1110 130 C 1030 95, 1080 15, 1180 60 C 1275 100, 1340 240, 1510 210"
            stroke="#F8B654"
            strokeWidth="18"
            strokeLinecap="round"
            opacity="0.5"
          />
        </svg>

        <div
          aria-hidden
          className="animate-elade-float pointer-events-none absolute -left-24 top-6 h-64 w-64 rounded-full bg-amber-300/15 blur-3xl"
        />
        <div
          aria-hidden
          style={{ animationDelay: "3s" }}
          className="animate-elade-float pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-orange-200/15 blur-3xl"
        />

        <Container className="relative pb-16 pt-10 sm:pb-20 sm:pt-12">
          <div className="animate-elade-fade-up mx-auto max-w-3xl text-center">
            <h1 className="text-2xl font-extrabold tracking-tight text-white drop-shadow-xs sm:text-4xl">
              Giá tốt, gần bạn, chốt nhanh!
            </h1>
          </div>
        </Container>
      </section>

      {/* Thanh tìm kiếm nổi vắt ngang mép dưới Hero Banner */}
      <HomeHeroSearchBar />

      <Container className="mt-7 space-y-6">
        {/* Dải Danh mục ngang gọn gàng */}
        <section className="rounded-3xl border border-[#e7dfd8] bg-white p-4 shadow-2xs sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#3e2723] sm:text-base">
              Khám phá theo danh mục
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {catalog.categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/listings?category=${encodeURIComponent(cat.slug)}`}
                className="group flex flex-col items-center rounded-2xl border border-transparent bg-[#faf7f4] p-3 text-center transition-all duration-200 hover:-translate-y-1 hover:border-[#d8c4b4] hover:bg-[#f5ece4] hover:shadow-sm"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#7c4a2d] shadow-2xs transition group-hover:scale-105">
                  <CategoryIcon slugOrIcon={cat.slug || cat.icon} className="h-6 w-6" />
                </span>
                <span className="mt-2 line-clamp-1 text-xs font-bold text-[#3e2723] group-hover:text-[#7c4a2d]">
                  {cat.name}
                </span>
                <span className="mt-0.5 text-[11px] text-[#8c7a6b]">
                  {cat.activeCount} tin
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Bảng tin dạng Tab 5 cột */}
        <HomeFeedTabs
          latestListings={latestListings}
          exchangeListings={exchangeListings}
          totalActiveCount={catalog.totalActiveListings}
          totalExchangeCount={catalog.totalExchangeListings}
        />
      </Container>
    </main>
  );
}
