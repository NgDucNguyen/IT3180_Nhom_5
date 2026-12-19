import Link from "next/link";
import { redirect } from "next/navigation";
import { Container } from "@/components/layout";
import { Card, StatusBadge } from "@/components/ui";
import {
  LocationPinIcon,
  ShieldCheckIcon,
  StarIcon,
  UserProfileIcon,
} from "@/components/ui/Icons";
import { SecurityPanel } from "@/features/auth/components/SecurityPanel";
import { LogoutButton } from "@/features/auth/components/LogoutButton";
import { ProfileForm } from "@/features/auth/components/ProfileForm";
import { ProfileHeaderMedia } from "@/features/auth/components/ProfileHeaderMedia";
import { AuthError } from "@/features/auth/errors";
import { getProfileStats } from "@/features/auth/profile-stats";
import { getUserReviewSummary } from "@/features/review/service";
import { getCurrentUser } from "@/lib/auth";
import { ROLES, USER_STATUS } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const metadata = { title: "Hồ sơ và bảo mật | Elade", description: "Quản lý hồ sơ và bảo mật tài khoản Elade." };

export default async function ProfilePage() {
  let user;
  try {
    user = await getCurrentUser();
  } catch (error) {
    if (!(error instanceof AuthError) || error.status !== 403) throw error;
    return (
      <main className="py-12">
        <Container>
          <div className="mx-auto max-w-lg">
            <Card className="rounded-3xl p-6 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <h1 className="text-xl font-extrabold text-[#222222]">
                  Tài khoản đã bị khóa
                </h1>
                <StatusBadge
                  status={USER_STATUS.LOCKED}
                  entity="user"
                  size="md"
                />
              </div>
              <p className="mt-3 mb-5 text-sm leading-relaxed text-[#6b5e55]">
                Vui lòng liên hệ quản trị viên hoặc đăng xuất để sử dụng tài
                khoản khác.
              </p>
              <LogoutButton />
            </Card>
          </div>
        </Container>
      </main>
    );
  }

  if (!user) redirect("/login");

  const [stats, reviewSummary] = await Promise.all([
    getProfileStats(user.id),
    getUserReviewSummary(user.id),
  ]);

  const isAdmin = user.role === ROLES.ADMIN;

  return (
    <main className="py-8 sm:py-10">
      <Container>
        <div className="mx-auto max-w-5xl space-y-6">
          {/* Ảnh bìa + Ảnh đại diện có nút đổi ảnh trực tiếp */}
          <ProfileHeaderMedia
            gradientSeed={user.id}
            fullName={user.fullName}
            initialAvatarUrl={user.avatarUrl}
            initialCoverUrl={user.coverUrl}
            editable
            footer={
              <div className="flex flex-wrap items-center gap-2">
                {!isAdmin && (
                  <Link
                    href={`/users/${user.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd5cc] bg-[#faf7f4] px-3.5 py-2 text-xs font-bold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
                  >
                    <UserProfileIcon className="h-3.5 w-3.5 shrink-0" />
                    Xem trang cá nhân
                  </Link>
                )}
                {!isAdmin && (
                  <Link
                    href="/listings/create"
                    className="inline-flex items-center rounded-xl bg-[#7c4a2d] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#633922]"
                  >
                    + Đăng tin mới
                  </Link>
                )}
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#3e2723] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#7c4a2d]"
                  >
                    <ShieldCheckIcon className="h-3.5 w-3.5 shrink-0" />
                    Bảng điều khiển Quản trị
                  </Link>
                )}
                <LogoutButton />
              </div>
            }
          >
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold tracking-tight text-[#222222] sm:text-2xl">
                {user.fullName}
              </h1>
              <StatusBadge status={user.status} entity="user" size="sm" />
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-[#6b5e55]">
              <span>{user.email}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <LocationPinIcon className="h-3.5 w-3.5 shrink-0" />
                {user.city || "Hà Nội"}
              </span>
            </p>
            {!isAdmin && (
              <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                {reviewSummary.totalCount > 0 ? (
                  <>
                    <StarIcon filled className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                    <span>
                      {reviewSummary.averageRating.toFixed(1)} (
                      {reviewSummary.totalCount} đánh giá)
                    </span>
                  </>
                ) : (
                  "Chưa có đánh giá"
                )}
              </p>
            )}
          </ProfileHeaderMedia>

          {!isAdmin && (
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#e7dfd8] bg-white p-4 shadow-2xs">
                <dt className="text-xs font-medium text-[#6b5e55]">Tin đang bán</dt>
                <dd className="mt-1 text-2xl font-extrabold text-[#222222]">
                  {stats.activeListings}
                </dd>
              </div>
              <div className="rounded-2xl border border-[#e7dfd8] bg-white p-4 shadow-2xs">
                <dt className="text-xs font-medium text-[#6b5e55]">Mua hoàn tất</dt>
                <dd className="mt-1 text-2xl font-extrabold text-[#222222]">
                  {stats.completedPurchases}
                </dd>
              </div>
              <div className="rounded-2xl border border-[#e7dfd8] bg-white p-4 shadow-2xs">
                <dt className="text-xs font-medium text-[#6b5e55]">Trao đổi hoàn tất</dt>
                <dd className="mt-1 text-2xl font-extrabold text-[#222222]">
                  {stats.completedExchanges}
                </dd>
              </div>
              <div className="rounded-2xl border border-[#e7dfd8] bg-white p-4 shadow-2xs">
                <dt className="text-xs font-medium text-[#6b5e55]">Điểm đánh giá</dt>
                <dd className="mt-1 inline-flex items-center gap-1 text-2xl font-extrabold text-amber-600">
                  {reviewSummary.totalCount > 0 ? (
                    <>
                      <span>{reviewSummary.averageRating.toFixed(1)}</span>
                      <StarIcon filled className="h-5 w-5 shrink-0 text-amber-500" />
                    </>
                  ) : (
                    "-"
                  )}
                </dd>
              </div>
            </dl>
          )}

          {/* Bố cục 2 cột: Thông tin cá nhân + Đổi mật khẩu */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="rounded-3xl border-[#e7dfd8] p-6 shadow-2xs">
              <h2 className="text-lg font-extrabold text-[#222222]">
                Thông tin cá nhân
              </h2>
              <ProfileForm
                key={user.updatedAt.toISOString()}
                fullName={user.fullName}
                phone={user.phone}
                city={user.city || "Hà Nội"}
                avatarUrl={user.avatarUrl}
              />
            </Card>

            <Card className="rounded-3xl border-[#e7dfd8] p-6 shadow-2xs">
              <h2 className="text-lg font-extrabold text-[#222222]">
                Bảo mật tài khoản
              </h2>
              <SecurityPanel status={user.status} profileComplete={Boolean(user.fullName && user.phone && user.city)} />
            </Card>
          </div>
        </div>
      </Container>
    </main>
  );
}
