import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout";
import type { ListingCardItem } from "@/components/ui";
import {
  AlertTriangleIcon,
  CheckIcon,
  ClipboardIcon,
  LocationPinIcon,
  SettingsGearIcon,
  StarIcon,
} from "@/components/ui/Icons";
import {
  ProfileHeaderMedia,
  ProfileShareButton,
} from "@/features/auth/components/ProfileHeaderMedia";
import { parseImagesJson } from "@/features/discovery/utils";
import { UserProfileTabs } from "@/features/review/components/UserProfileTabs";
import { getUserReviewSummary } from "@/features/review/service";
import { getCurrentUser } from "@/lib/auth";
import { LISTING_STATUS, ROLES, USER_STATUS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

interface PublicUserPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: PublicUserPageProps): Promise<Metadata> {
  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { fullName: true, city: true, role: true },
  });
  if (!user || user.role === ROLES.ADMIN) {
    return {
      title: "Không tìm thấy thành viên | Elade",
      description: "Trang hồ sơ thành viên không tồn tại.",
    };
  }
  return {
    title: `${user.fullName} | Trang cá nhân Elade`,
    description: `Xem tin đăng thiết bị điện tử và đánh giá uy tín của ${user.fullName}${user.city ? ` tại ${user.city}` : ""} trên Elade.`,
  };
}

function formatJoinedDuration(createdAt: Date): string {
  const diffDays = Math.max(
    1,
    Math.floor((Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24)),
  );
  if (diffDays < 30) return `${diffDays} ngày`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} tháng`;
  return `${Math.floor(diffDays / 365)} năm`;
}

/**
 * Trang cá nhân công khai (/users/[id]):
 * 1. Khối ảnh bìa + ảnh đại diện + thông tin & nút chỉnh sửa/chia sẻ
 * 2. Khối Tất cả tin đăng (Tin đang hoạt động / Đã bán)
 * 3. Khối Đánh giá (Tất cả / Từ người mua / Từ người bán).
 */
export default async function PublicUserProfilePage({
  params,
}: PublicUserPageProps) {
  const { id } = await params;

  const [user, viewer] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        fullName: true,
        city: true,
        avatarUrl: true,
        coverUrl: true,
        role: true,
        status: true,
        createdAt: true,
        shop: {
          select: {
            name: true,
            slug: true,
            city: true,
            tagline: true,
            isVerified: true,
          },
        },
      },
    }),
    getCurrentUser().catch(() => null),
  ]);

  if (!user || user.role === ROLES.ADMIN) {
    notFound();
  }

  const isLocked = user.status !== USER_STATUS.ACTIVE;
  const isOwner = Boolean(viewer && viewer.id === user.id);

  const allowedStatuses = isLocked
    ? [LISTING_STATUS.SOLD, LISTING_STATUS.EXCHANGED]
    : [LISTING_STATUS.ACTIVE, LISTING_STATUS.SOLD, LISTING_STATUS.EXCHANGED];

  const [rawListings, reviewSummary] = await Promise.all([
    prisma.listing.findMany({
      where: {
        sellerId: user.id,
        status: {
          in: allowedStatuses,
        },
      },
      orderBy: { createdAt: "desc" },
      take: 60,
      select: {
        id: true,
        title: true,
        price: true,
        condition: true,
        allowExchange: true,
        exchangePreference: true,
        status: true,
        imagesJson: true,
        specsJson: true,
        createdAt: true,
        category: { select: { id: true, name: true, slug: true, icon: true } },
        brand: { select: { id: true, name: true, slug: true } },
      },
    }),
    getUserReviewSummary(user.id),
  ]);

  const userCity = user.city || user.shop?.city || "Chưa cung cấp";

  const mapListing = (row: (typeof rawListings)[number]): ListingCardItem => ({
    id: row.id,
    title: row.title,
    price: row.price,
    condition: row.condition,
    allowExchange: row.allowExchange,
    exchangePreference: row.exchangePreference,
    status: row.status,
    images: parseImagesJson(row.imagesJson),
    specsJson: row.specsJson,
    createdAt: row.createdAt,
    category: row.category,
    brand: row.brand,
    seller: {
      id: user.id,
      fullName: user.fullName,
      city: userCity,
      averageRating: reviewSummary.averageRating,
      reviewCount: reviewSummary.totalCount,
    },
  });

  const activeListings = rawListings
    .filter((r) => r.status === LISTING_STATUS.ACTIVE)
    .map(mapListing);
  const soldListings = rawListings
    .filter(
      (r) =>
        r.status === LISTING_STATUS.SOLD ||
        r.status === LISTING_STATUS.EXCHANGED,
    )
    .map(mapListing);

  const joinedDuration = formatJoinedDuration(user.createdAt);

  return (
    <main className="py-6 pb-14 sm:py-8">
      <Container>
        <div className="mx-auto max-w-5xl space-y-5">
          {/* Card 1: Ảnh bìa + Ảnh đại diện + Thông tin cơ bản */}
          <ProfileHeaderMedia
            gradientSeed={user.id}
            fullName={user.fullName}
            initialAvatarUrl={user.avatarUrl}
            initialCoverUrl={user.coverUrl}
            editable={isOwner}
          >
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-extrabold text-[#222222] sm:text-xl">
                {user.fullName}
              </h1>
              {user.shop?.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                  <CheckIcon className="h-3 w-3 shrink-0" />
                  Đã xác minh
                </span>
              )}
              {reviewSummary.totalCount > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                  <StarIcon filled className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <span>{reviewSummary.averageRating.toFixed(1)}</span>
                  <span className="font-normal text-[#8c7a6b]">
                    ({reviewSummary.totalCount})
                  </span>
                </span>
              )}
            </div>

            <p className="flex items-center gap-1.5 text-xs text-[#6b5e55]">
              <ClipboardIcon className="h-3.5 w-3.5 shrink-0 text-[#8c7a6b]" />
              <span>Đã tham gia: {joinedDuration}</span>
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1 text-xs text-[#6b5e55]">
                <LocationPinIcon className="h-3.5 w-3.5 shrink-0 text-[#8c7a6b]" />
                <span>{userCity}</span>
              </span>

              {isOwner && (
                <Link
                  href="/profile"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd5cc] bg-[#faf7f4] px-3 py-1 text-xs font-semibold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
                >
                  <SettingsGearIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>Chỉnh sửa trang</span>
                </Link>
              )}

              <ProfileShareButton />
            </div>
          </ProfileHeaderMedia>

          {/* Cảnh báo tài khoản bị khóa */}
          {isLocked && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900"
            >
              <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div>
                <p className="font-bold">Tài khoản này hiện đang bị tạm khóa.</p>
                <p className="mt-0.5 text-rose-800/90">
                  Các tin đăng đang mở bán của tài khoản này đã được ẩn khỏi trang công khai và không thể giao dịch.
                </p>
              </div>
            </div>
          )}

          {/* Card 2: Tất cả tin đăng + Card 3: Đánh giá */}
          <UserProfileTabs
            activeListings={activeListings}
            soldListings={soldListings}
            reviewSummary={reviewSummary}
            isOwner={isOwner}
          />
        </div>
      </Container>
    </main>
  );
}
