import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Container } from "@/components/layout";
import {
  InboxTrayIcon,
  LocationPinIcon,
  UserProfileIcon,
} from "@/components/ui/Icons";
import { getCatalogBrands, getCatalogCategories } from "@/features/catalog";
import { SellerListings } from "@/features/listing/components/SellerListings";
import { requireListingPageUser } from "@/features/listing/page-auth";
import { getSellerListings } from "@/features/listing/service";
import { isListingStatus } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tin đăng của tôi | Elade",
  description: "Quản lý, chỉnh sửa, ẩn/hiện, đẩy tin và đăng lại thiết bị trên Elade.",
};

export default async function SellerListingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireListingPageUser();
  const rawParams = await searchParams;
  const params = new URLSearchParams();
  for (const key of ["page", "status"] as const) {
    const value = rawParams[key];
    if (typeof value === "string") params.set(key, value);
  }
  const statusValue = params.get("status");
  const status = statusValue && isListingStatus(statusValue) ? statusValue : undefined;
  if (!status) params.delete("status");
  const [result, categories, brands] = await Promise.all([
    getSellerListings(user.id, params),
    getCatalogCategories(),
    getCatalogBrands(),
  ]);
  // Sửa/ẩn/bỏ ẩn có thể làm trang cuối của bộ lọc biến mất sau khi tải lại.
  const lastPage = Math.max(1, Math.ceil(result.total / result.limit));
  if (result.page > lastPage) {
    if (lastPage === 1) params.delete("page");
    else params.set("page", String(lastPage));
    const query = params.toString();
    redirect(query ? `/seller/listings?${query}` : "/seller/listings");
  }

  return (
    <main className="py-8 sm:py-10">
      <Container>
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e7dfd8] bg-white px-5 py-4 shadow-2xs">
            <div>
              <h1 className="text-lg font-extrabold text-[#222222]">
                Tin đăng của tôi
              </h1>
              <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#6b5e55]">
                <span>{user.fullName}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <LocationPinIcon className="h-3.5 w-3.5 shrink-0" />
                  {user.city || "Hà Nội"}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/users/${user.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd5cc] bg-[#faf7f4] px-3.5 py-2 text-xs font-bold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
              >
                <UserProfileIcon className="h-3.5 w-3.5 shrink-0" />
                Trang cá nhân
              </Link>
              <Link
                href="/transactions"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd5cc] bg-white px-3.5 py-2 text-xs font-bold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
              >
                <InboxTrayIcon className="h-3.5 w-3.5 shrink-0" />
                Đơn nhận được
              </Link>
              <Link
                href="/listings/create"
                className="rounded-xl bg-[#7c4a2d] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#633922]"
              >
                + Đăng tin mới
              </Link>
            </div>
          </div>

          <SellerListings
            result={result}
            status={status}
            initialCategories={categories.map(({ id, name }) => ({ id, name }))}
            initialBrands={brands.map(({ id, name }) => ({ id, name }))}
            createdMode={
              rawParams.created === "auto"
                ? "auto"
                : rawParams.created === "1"
                  ? "pending"
                  : undefined
            }
          />
        </div>
      </Container>
    </main>
  );
}
