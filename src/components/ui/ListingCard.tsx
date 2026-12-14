import Link from "next/link";
import { AddToCartButton } from "@/features/cart";
import { CompareToggleButton } from "@/features/discovery/components/CompareToggleButton";
import { CONDITION_LABEL_VI, LISTING_STATUS, type Condition } from "@/lib/constants";
import {
  CameraIcon,
  ExchangeSwapIcon,
  LocationPinIcon,
  StarIcon,
} from "./Icons";
import { PriceText } from "./PriceText";
import { StatusBadge } from "./StatusBadge";

export interface ListingCardItem {
  id: string;
  title: string;
  price: number;
  condition: string;
  allowExchange: boolean;
  exchangePreference?: string | null;
  status?: string;
  images?: string[];
  imagesJson?: string | null;
  specsJson?: string | null;
  category: {
    id?: string;
    name: string;
    slug?: string;
    icon?: string | null;
  };
  brand?: {
    id?: string;
    name: string;
    slug?: string;
  } | null;
  seller?: {
    id?: string;
    fullName: string;
    city?: string | null;
    averageRating?: number;
    reviewCount?: number;
    shop?: {
      name: string;
      slug: string;
      city?: string | null;
      avatarUrl?: string | null;
      isVerified?: boolean;
    } | null;
  } | null;
  createdAt?: Date | string;
}

export interface ListingCardProps {
  listing: ListingCardItem;
  showStatus?: boolean;
  layout?: "grid" | "list";
  className?: string;
}

const DEFAULT_DEVICE_IMAGE = "/images/placeholder-device.svg";

export function resolveListingImages(
  images?: string[],
  imagesJson?: string | null,
): string[] {
  if (Array.isArray(images) && images.length > 0) {
    return images;
  }
  if (!imagesJson) {
    return [DEFAULT_DEVICE_IMAGE];
  }
  try {
    const parsed: unknown = JSON.parse(imagesJson);
    if (
      Array.isArray(parsed) &&
      parsed.length > 0 &&
      typeof parsed[0] === "string"
    ) {
      return parsed as string[];
    }
  } catch {
    // Fallback ảnh mặc định nếu JSON không hợp lệ
  }
  return [DEFAULT_DEVICE_IMAGE];
}

function formatShortSpecs(condition: string, specsJson?: string | null, brandName?: string | null): string {
  const parts: string[] = [];
  let customCondition: string | null = null;
  const specValues: string[] = [];

  if (specsJson) {
    try {
      const parsed: unknown = JSON.parse(specsJson);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
          if (typeof v !== "string" || !v.trim()) continue;
          if (k === "conditionDetail") {
            customCondition = v.trim();
          } else if (specValues.length < 2) {
            specValues.push(v.trim());
          }
        }
      }
    } catch {
      // Bỏ qua nếu specsJson không phải JSON object
    }
  }

  const condLabel = customCondition ?? CONDITION_LABEL_VI[condition as Condition];
  if (condLabel) parts.push(condLabel);
  if (brandName) parts.push(brandName);
  parts.push(...specValues);

  return parts.slice(0, 3).join(" · ");
}

function formatRelativeDate(value?: Date | string): string {
  if (!value) return "";
  const time = typeof value === "string" ? Date.parse(value) : value.getTime();
  if (!Number.isFinite(time)) return "";
  const diffMin = Math.max(0, Math.floor((Date.now() - time) / 60000));
  if (diffMin < 1) return "Vừa đăng";
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} ngày trước`;
  return new Date(time).toLocaleDateString("vi-VN");
}

/**
 * ListingCard - Thẻ sản phẩm thiết bị điện tử Elade tông Nâu Ấm.
 * Hỗ trợ hiển thị cả dạng lưới (grid 1:1) lẫn dạng danh sách ngang (list).
 */
export function ListingCard({
  listing,
  showStatus = false,
  layout = "grid",
  className = "",
}: ListingCardProps) {
  const imageList = resolveListingImages(listing.images, listing.imagesJson);
  const coverImage = imageList[0] ?? DEFAULT_DEVICE_IMAGE;
  const isActive = !listing.status || listing.status === LISTING_STATUS.ACTIVE;
  const specsLine = formatShortSpecs(listing.condition, listing.specsJson, listing.brand?.name);
  const cityLabel = listing.seller?.city ?? listing.seller?.shop?.city ?? "Toàn quốc";
  const timeLabel = formatRelativeDate(listing.createdAt);
  const sellerHref = listing.seller?.id ? `/users/${listing.seller.id}` : null;

  if (layout === "list") {
    return (
      <article
        className={`elade-card-hover group relative flex flex-col overflow-hidden rounded-2xl border border-[#e7dfd8] bg-white hover:border-[#c8b6a6] sm:flex-row ${className}`.trim()}
      >
        <div className="relative h-48 w-full shrink-0 overflow-hidden bg-[#f6f4f2] sm:h-auto sm:w-52">
          <Link href={`/listings/${listing.id}`} className="block h-full w-full">
            <img
              src={coverImage}
              alt={listing.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          </Link>

          {listing.allowExchange && (
            <span className="pointer-events-none absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
              <ExchangeSwapIcon className="h-3 w-3" />
              <span>Trao đổi</span>
            </span>
          )}

          {isActive && (
            <div className="absolute right-2.5 top-2.5 z-10">
              <AddToCartButton
                listingId={listing.id}
                sellerId={listing.seller?.id}
                variant="heart"
              />
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/65 via-black/25 to-transparent px-2.5 pb-2 pt-5 text-[11px] font-medium text-white">
            <span>{timeLabel}</span>
            {imageList.length > 1 && (
              <span className="inline-flex items-center gap-1">
                <CameraIcon className="h-3 w-3" />
                <span>{imageList.length}</span>
              </span>
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between p-3.5 sm:p-4">
          <div>
            <div className="flex items-start justify-between gap-3">
              <h3 className="line-clamp-2 text-base font-bold leading-snug text-[#222222] transition-colors group-hover:text-[#7c4a2d]">
                <Link href={`/listings/${listing.id}`}>{listing.title}</Link>
              </h3>
              {showStatus && listing.status && (
                <StatusBadge status={listing.status} entity="listing" />
              )}
            </div>

            {specsLine && (
              <p className="mt-1 line-clamp-1 text-xs text-[#6b5e55]">{specsLine}</p>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <PriceText amount={listing.price} size="lg" />
              {listing.allowExchange && listing.exchangePreference && (
                <span className="line-clamp-1 rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">
                  Đổi: {listing.exchangePreference}
                </span>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#f2ece7] pt-3 text-xs text-[#6b5e55]">
            <div className="flex flex-wrap items-center gap-2.5">
              {listing.seller && (
                sellerHref ? (
                  <Link
                    href={sellerHref}
                    className="font-semibold text-[#3e2723] hover:text-[#7c4a2d]"
                  >
                    {listing.seller.fullName}
                  </Link>
                ) : (
                  <span className="font-semibold text-[#3e2723]">
                    {listing.seller.fullName}
                  </span>
                )
              )}
              {listing.seller?.reviewCount ? (
                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-amber-600">
                  <StarIcon filled className="h-3 w-3 text-amber-500" />
                  <span>
                    {listing.seller.averageRating?.toFixed(1)} ({listing.seller.reviewCount})
                  </span>
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1 text-[#8c7a6b]">
                <LocationPinIcon className="h-3.5 w-3.5 shrink-0" />
                <span>{cityLabel}</span>
              </span>
            </div>

            {isActive && (
              <CompareToggleButton
                listing={{
                  id: listing.id,
                  title: listing.title,
                  price: listing.price,
                  image: coverImage,
                  categoryName: listing.category.name,
                }}
                variant="card"
              />
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className={`elade-card-hover group relative flex flex-col overflow-hidden rounded-2xl border border-[#e7dfd8] bg-white hover:border-[#c8b6a6] ${className}`.trim()}
    >
      {/* Ảnh vuông 1:1 */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#f6f4f2]">
        <Link href={`/listings/${listing.id}`} className="block h-full w-full">
          <img
            src={coverImage}
            alt={listing.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        </Link>

        {/* Góc trên trái: Nhãn trao đổi / trạng thái */}
        <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1">
          {listing.allowExchange && (
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
              <ExchangeSwapIcon className="h-3 w-3" />
              <span>Trao đổi</span>
            </span>
          )}
          {showStatus && listing.status && (
            <StatusBadge
              status={listing.status}
              entity="listing"
              className="bg-white/95 shadow-xs"
            />
          )}
        </div>

        {/* Góc trên phải: Nút trái tim Lưu tin */}
        {isActive && (
          <div className="absolute right-2 top-2 z-10">
            <AddToCartButton
              listingId={listing.id}
              sellerId={listing.seller?.id}
              variant="heart"
            />
          </div>
        )}

        {/* Dải gradient dưới ảnh: Thời gian đăng + số lượng ảnh */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/60 via-black/20 to-transparent px-2.5 pb-1.5 pt-6 text-[10px] font-medium text-white">
          <span>{timeLabel}</span>
          {imageList.length > 1 && (
            <span className="inline-flex items-center gap-1">
              <CameraIcon className="h-3 w-3" />
              <span>{imageList.length}</span>
            </span>
          )}
        </div>
      </div>

      {/* Nội dung thẻ gọn gàng, mật độ cao */}
      <div className="flex min-w-0 flex-1 flex-col justify-between p-2.5 sm:p-3">
        <div>
          <h3 className="line-clamp-2 min-h-[2.4rem] text-[13px] font-bold leading-snug text-[#222222] transition-colors group-hover:text-[#7c4a2d]">
            <Link href={`/listings/${listing.id}`} className="focus:outline-none">
              {listing.title}
            </Link>
          </h3>

          {specsLine && (
            <p className="mt-1 line-clamp-1 text-[11px] text-[#7a6b60]">
              {specsLine}
            </p>
          )}
        </div>

        <div className="mt-2.5">
          <PriceText amount={listing.price} size="md" />

          <div className="mt-2 flex items-center justify-between gap-1.5 border-t border-[#f2ece7] pt-2 text-[11px] text-[#7a6b60]">
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              <span className="inline-flex min-w-0 items-center gap-1 truncate">
                <LocationPinIcon className="h-3 w-3 shrink-0" />
                <span className="truncate">{cityLabel}</span>
              </span>
              {listing.seller?.reviewCount ? (
                <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-amber-600">
                  <StarIcon filled className="h-3 w-3 text-amber-500" />
                  <span>{listing.seller.averageRating?.toFixed(1)}</span>
                </span>
              ) : null}
            </div>

            {isActive && (
              <CompareToggleButton
                listing={{
                  id: listing.id,
                  title: listing.title,
                  price: listing.price,
                  image: coverImage,
                  categoryName: listing.category.name,
                }}
                variant="card"
              />
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
