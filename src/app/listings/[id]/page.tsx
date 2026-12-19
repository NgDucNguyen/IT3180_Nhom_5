import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout";
import {
  ListingCard,
  PriceText,
  StatusBadge,
  UserAvatar,
  formatPriceVnd,
} from "@/components/ui";
import {
  ExchangeSwapIcon,
  LocationPinIcon,
  StarIcon,
} from "@/components/ui/Icons";
import {
  CompareToggleButton,
  ListingActionSlots,
  ListingImageGallery,
  formatSpecLabel,
  getListingDetailById,
} from "@/features/discovery";
import { getCurrentUser } from "@/lib/auth";
import { CONDITION_LABEL_VI, LISTING_STATUS } from "@/lib/constants";

export const dynamic = "force-dynamic";

interface ListingDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: ListingDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const { listing } = await getListingDetailById(id);
  if (!listing) {
    return {
      title: "Không tìm thấy tin đăng | Elade",
      description: "Tin đăng thiết bị điện tử không tồn tại hoặc đã bị ẩn.",
    };
  }
  return {
    title: `${listing.title} - ${formatPriceVnd(listing.price)} | Elade`,
    description: listing.description.slice(0, 160),
  };
}

function maskPhoneForSsr(phone: string | null): string | null {
  if (!phone) return null;
  const clean = phone.trim();
  if (!clean) return null;
  if (clean.length <= 4) return "****";
  return `${clean.slice(0, Math.min(6, clean.length - 4))}****`;
}

/**
 * Trang Chi tiết sản phẩm (/listings/[id]) tông Nâu Ấm:
 * Thanh neo mục lục + Gallery ảnh + Khoảng giá thị trường + Chat nhanh 1 chạm +
 * Ẩn số điện thoại + Thông số 2 cột + Hồ sơ người bán kèm Đánh giá sao.
 */
export default async function ListingDetailPage({
  params,
}: ListingDetailPageProps) {
  const { id } = await params;
  let viewer: { id: string; role: string } | null = null;
  try {
    const currentUser = await getCurrentUser();
    if (currentUser) {
      viewer = { id: currentUser.id, role: currentUser.role };
    }
  } catch {
    viewer = null;
  }

  const { listing, relatedListings } = await getListingDetailById(id, { viewer });

  if (!listing) {
    notFound();
  }

  const conditionLabel =
    listing.specs.conditionDetail || CONDITION_LABEL_VI[listing.condition];
  const specEntries = Object.entries(listing.specs).filter(
    ([key]) => key !== "conditionDetail",
  );
  const brandName = listing.brand?.name ?? "Phụ kiện / Đa hãng";
  const createdDateFormatted = new Date(listing.createdAt).toLocaleDateString(
    "vi-VN",
    { day: "2-digit", month: "2-digit", year: "numeric" },
  );

  return (
    <main className="pb-14">
      {/* Thanh neo mục lục dính dưới Header (Sticky Anchor Bar) */}
      <div className="sticky top-16 z-30 border-b border-[#e7dfd8] bg-white/95 backdrop-blur-xs">
        <Container>
          <div className="flex items-center justify-between gap-4 py-2.5 text-xs font-bold">
            <nav className="flex items-center gap-5 text-[#6b5e55]">
              <a href="#tong-quan" className="text-[#7c4a2d] hover:underline">
                Tổng quan
              </a>
              <a href="#thong-so" className="hover:text-[#7c4a2d]">
                Thông tin chi tiết
              </a>
              <a href="#mo-ta" className="hover:text-[#7c4a2d]">
                Mô tả
              </a>
              {relatedListings.length > 0 && (
                <a href="#tuong-tu" className="hidden hover:text-[#7c4a2d] sm:inline">
                  Tin tương tự
                </a>
              )}
            </nav>
            <div className="hidden items-center gap-2 sm:flex">
              <span className="max-w-60 truncate text-[#3e2723]">
                {listing.title}
              </span>
              <PriceText amount={listing.price} size="sm" />
            </div>
          </div>
        </Container>
      </div>

      <Container className="mt-5">
        {/* Cảnh báo xem trước nếu tin chưa công khai (chủ tin hoặc Admin) */}
        {listing.status !== LISTING_STATUS.ACTIVE && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <StatusBadge status={listing.status} entity="listing" />
              <span className="font-semibold">
                Tin đăng này hiện không hiển thị trên trang công khai.
              </span>
            </div>
            <Link
              href={viewer?.role === "ADMIN" ? "/admin" : "/seller/listings"}
              className="font-bold text-[#7c4a2d] underline"
            >
              Quay lại trang quản lý →
            </Link>
          </div>
        )}

        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-[#8c7a6b]"
        >
          <Link href="/" className="hover:text-[#7c4a2d]">
            Trang chủ
          </Link>
          <span>/</span>
          <Link href="/listings" className="hover:text-[#7c4a2d]">
            Thiết bị điện tử
          </Link>
          <span>/</span>
          <Link
            href={`/listings?category=${listing.category.slug}`}
            className="hover:text-[#7c4a2d]"
          >
            {listing.category.name}
          </Link>
          <span>/</span>
          <span className="line-clamp-1 font-semibold text-[#3e2723]">
            {listing.title}
          </span>
        </nav>

        <div id="tong-quan" className="grid gap-6 lg:grid-cols-12">
          {/* CỘT TRÁI (7 cột): Gallery ảnh + Khoảng giá tham khảo + Thông số 2 cột + Mô tả */}
          <div className="space-y-5 lg:col-span-7">
            <ListingImageGallery
              title={listing.title}
              images={listing.images}
              condition={listing.condition}
              conditionLabel={conditionLabel}
              status={listing.status}
              allowExchange={listing.allowExchange}
            />

            {/* Thông số kỹ thuật dạng lưới 2 cột hiện đại */}
            <section
              id="thong-so"
              className="scroll-mt-32 rounded-3xl border border-[#e7dfd8] bg-white p-5 shadow-2xs sm:p-6"
            >
              <div className="flex items-center justify-between border-b border-[#efeae6] pb-3.5">
                <h2 className="text-base font-extrabold text-[#222222]">
                  Thông tin chi tiết
                </h2>
                <span className="rounded-full bg-[#faf7f4] px-3 py-1 text-xs font-semibold text-[#57493f]">
                  {brandName}
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-xl bg-[#faf7f4] px-3.5 py-2.5 text-xs">
                  <span className="text-[#6b5e55]">Tình trạng</span>
                  <span className="font-bold text-[#222222]">
                    {conditionLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-[#faf7f4] px-3.5 py-2.5 text-xs">
                  <span className="text-[#6b5e55]">Khu vực</span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#222222]">
                    <LocationPinIcon className="h-3.5 w-3.5 text-[#7c4a2d]" />
                    <span>{listing.seller.city}</span>
                  </span>
                </div>
                {specEntries.map(([key, value]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#faf7f4] px-3.5 py-2.5 text-xs"
                  >
                    <span className="text-[#6b5e55]">{formatSpecLabel(key)}</span>
                    <span className="text-right font-bold text-[#222222]">
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Mô tả chi tiết */}
            <section
              id="mo-ta"
              className="scroll-mt-32 rounded-3xl border border-[#e7dfd8] bg-white p-5 shadow-2xs sm:p-6"
            >
              <h2 className="text-base font-extrabold text-[#222222]">
                Mô tả chi tiết
              </h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#3e2723]">
                {listing.description}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#efeae6] pt-4 text-xs text-[#6b5e55]">
                <span>
                  Đăng ngày:{" "}
                  <strong className="text-[#3e2723]">{createdDateFormatted}</strong>
                </span>
                <span>•</span>
                <span>
                  Danh mục:{" "}
                  <Link
                    href={`/listings?category=${listing.category.slug}`}
                    className="font-semibold text-[#7c4a2d] hover:underline"
                  >
                    {listing.category.name}
                  </Link>
                </span>
                {listing.brand && (
                  <>
                    <span>•</span>
                    <span>
                      Hãng:{" "}
                      <Link
                        href={`/listings?brand=${listing.brand.slug}`}
                        className="font-semibold text-[#7c4a2d] hover:underline"
                      >
                        {listing.brand.name}
                      </Link>
                    </span>
                  </>
                )}
              </div>
            </section>
          </div>

          {/* CỘT PHẢI (5 cột): Giá + So sánh + Hồ sơ người bán (Sao) + Chat/Mua/Trao đổi */}
          <div className="space-y-5 lg:col-span-5">
            <div className="sticky top-28 space-y-5 rounded-3xl border border-[#e7dfd8] bg-white p-5 shadow-2xs sm:p-6">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs text-[#8c7a6b]">
                    <LocationPinIcon className="h-3.5 w-3.5 text-[#7c4a2d]" />
                    <span>{listing.seller.city}</span>
                  </span>
                </div>

                <h1 className="mt-2.5 text-xl font-extrabold leading-snug text-[#222222] sm:text-2xl">
                  {listing.title}
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <PriceText amount={listing.price} size="xl" />
                </div>

                {listing.allowExchange && listing.exchangePreference && (
                  <div className="mt-3 rounded-2xl border border-violet-200 bg-violet-50/70 p-3 text-xs text-violet-900">
                    <span className="inline-flex items-center gap-1 font-bold align-middle">
                      <ExchangeSwapIcon className="h-3.5 w-3.5 shrink-0" />
                      <span>Mong muốn đổi:</span>
                    </span>{" "}
                    {listing.exchangePreference}
                  </div>
                )}

                {listing.status === LISTING_STATUS.ACTIVE && (
                  <div className="mt-3">
                    <CompareToggleButton
                      listing={{
                        id: listing.id,
                        title: listing.title,
                        price: listing.price,
                        image: listing.images[0] ?? "/images/placeholder-device.svg",
                        categoryName: listing.category.name,
                      }}
                      variant="detail"
                    />
                  </div>
                )}
              </div>

              {/* Thẻ Người bán kèm Điểm đánh giá sao & liên kết Trang cá nhân */}
              <div className="rounded-2xl border border-[#e7dfd8] bg-[#faf7f4] p-4">
                <div className="flex items-center justify-between gap-3">
                  <Link
                    href={`/users/${listing.seller.id}`}
                    className="flex min-w-0 items-center gap-3 group"
                  >
                    <UserAvatar
                      userId={listing.seller.id}
                      fullName={listing.seller.fullName}
                      avatarUrl={listing.seller.avatarUrl}
                      className="h-12 w-12 text-base shadow-xs"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-[#222222] group-hover:text-[#7c4a2d]">
                        {listing.seller.fullName}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#6b5e55]">
                        {listing.seller.reviewCount > 0 ? (
                          <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                            <StarIcon filled className="h-3.5 w-3.5 text-amber-500" />
                            <span>{listing.seller.averageRating.toFixed(1)}</span>
                            <span className="font-normal text-[#6b5e55]">
                              ({listing.seller.reviewCount} đánh giá)
                            </span>
                          </span>
                        ) : (
                          <span>Thành viên mới</span>
                        )}
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <LocationPinIcon className="h-3.5 w-3.5 shrink-0 text-[#7c4a2d]" />
                          <span>{listing.seller.city}</span>
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#8c7a6b]">
                        Đang bán {listing.seller.activeListingCount ?? 0} tin · Đã bán{" "}
                        {listing.seller.soldListingCount ?? 0} tin
                      </p>
                    </div>
                  </Link>

                  <Link
                    href={`/users/${listing.seller.id}`}
                    className="shrink-0 rounded-xl border border-[#d8cec5] bg-white px-3 py-1.5 text-xs font-bold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
                  >
                    Xem trang →
                  </Link>
                </div>
              </div>

              {/* Cụm nút Chat, Hiện SĐT, Gửi yêu cầu mua, Đề nghị trao đổi */}
              <ListingActionSlots
                listingId={listing.id}
                listingTitle={listing.title}
                listingThumbnail={listing.images[0] ?? "/images/placeholder-device.svg"}
                price={listing.price}
                allowExchange={listing.allowExchange}
                exchangePreference={listing.exchangePreference}
                isAvailableForDeal={listing.isAvailableForDeal}
                sellerId={listing.seller.id}
                sellerName={listing.seller.fullName}
                sellerPhoneMasked={maskPhoneForSsr(listing.seller.phone)}
              />
            </div>
          </div>
        </div>

        {/* Tin tương tự cùng danh mục */}
        {relatedListings.length > 0 && (
          <section id="tuong-tu" className="mt-10 scroll-mt-32">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#222222] sm:text-lg">
                Tin đăng tương tự - {listing.category.name}
              </h2>
              <Link
                href={`/listings?category=${listing.category.slug}`}
                className="text-xs font-bold text-[#7c4a2d] hover:underline"
              >
                Xem thêm →
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {relatedListings.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          </section>
        )}
      </Container>
    </main>
  );
}
