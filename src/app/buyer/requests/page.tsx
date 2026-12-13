import Link from "next/link";
import { redirect } from "next/navigation";
import { Container } from "@/components/layout";
import { Card, ErrorState, Pagination, getStatusBadgeMeta } from "@/components/ui";
import { HeartIcon } from "@/components/ui/Icons";
import { AuthError } from "@/features/auth/errors";
import { BuyerRequestsView } from "@/features/purchase/components/BuyerRequestsView";
import { getBuyerPurchaseRequests } from "@/features/purchase/service";
import { PurchaseError } from "@/features/purchase/errors";
import { parsePurchaseRequestFilters } from "@/features/purchase/validation";
import { getCurrentUser } from "@/lib/auth";
import { PURCHASE_REQUEST_STATUS_VALUES, ROLES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function BuyerRequestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  let user;
  try {
    user = await getCurrentUser();
  } catch (error) {
    if (error instanceof AuthError) redirect("/login");
    throw error;
  }

  if (!user) redirect("/login");

  if (user.role === ROLES.ADMIN) {
    return (
      <main className="py-10">
        <Container>
          <Card className="mx-auto max-w-lg rounded-2xl p-6 text-center">
            <h1 className="text-lg font-bold text-[#222222]">
              Tài khoản Quản trị viên không gửi yêu cầu mua
            </h1>
            <Link
              href="/admin"
              className="mt-4 inline-flex rounded-xl bg-[#7c4a2d] px-4 py-2 text-xs font-bold text-white"
            >
              Về trang Quản trị →
            </Link>
          </Card>
        </Container>
      </main>
    );
  }

  const query = await searchParams;
  const params = new URLSearchParams();
  for (const name of ["status", "page", "limit"]) {
    const value = query[name];
    const first = Array.isArray(value) ? value[0] : value;
    if (first) params.set(name, first);
  }
  let filters;
  try {
    filters = parsePurchaseRequestFilters(params);
  } catch (error) {
    if (!(error instanceof PurchaseError)) throw error;
    return (
      <main className="py-10">
        <Container>
          <ErrorState
            title="Bộ lọc yêu cầu mua không hợp lệ"
            message={error.message}
            backHref="/buyer/requests"
            backLabel="Xóa bộ lọc"
          />
        </Container>
      </main>
    );
  }
  const requests = await getBuyerPurchaseRequests(user.id, filters);
  const totalPages = Math.max(1, Math.ceil(requests.total / requests.limit));
  if (requests.page > totalPages) {
    const target = new URLSearchParams({ limit: String(requests.limit) });
    if (filters.status) target.set("status", filters.status);
    if (totalPages > 1) target.set("page", String(totalPages));
    redirect(`/buyer/requests?${target}`);
  }

  return (
    <main className="py-8 sm:py-10">
      <Container>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#222222]">
            Yêu cầu mua
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/saved"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd5cc] bg-white px-3.5 py-2 text-xs font-bold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
            >
              <HeartIcon className="h-3.5 w-3.5 shrink-0 text-rose-500" />
              Tin đã lưu
            </Link>
            <Link
              href="/transactions"
              className="inline-flex items-center rounded-xl bg-[#7c4a2d] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#633922]"
            >
              Đơn bán &amp; Giao dịch →
            </Link>
          </div>
        </div>

        {/* Thanh pill lọc trạng thái 1 chạm */}
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <Link
            href="/buyer/requests"
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              !filters.status
                ? "bg-[#7c4a2d] text-white"
                : "bg-white text-[#57493f] ring-1 ring-[#e7dfd8] hover:bg-[#faf7f4]"
            }`}
          >
            Tất cả
          </Link>
          {PURCHASE_REQUEST_STATUS_VALUES.map((status) => {
            const active = filters.status === status;
            return (
              <Link
                key={status}
                href={`/buyer/requests?status=${status}`}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-[#7c4a2d] text-white"
                    : "bg-white text-[#57493f] ring-1 ring-[#e7dfd8] hover:bg-[#faf7f4]"
                }`}
              >
                {getStatusBadgeMeta(status, "purchaseRequest").label}
              </Link>
            );
          })}
        </div>

        <p className="mb-4 text-xs text-[#6b5e55]" role="status">
          {requests.total > 0
            ? `Hiển thị ${(requests.page - 1) * requests.limit + 1}–${Math.min(requests.page * requests.limit, requests.total)} trong ${requests.total} yêu cầu`
            : "Không có yêu cầu mua phù hợp"}
        </p>

        <BuyerRequestsView
          requests={requests.items}
          filtered={Boolean(filters.status)}
        />
        <Pagination
          currentPage={requests.page}
          totalPages={totalPages}
          basePath="/buyer/requests"
          searchParams={{ status: filters.status, limit: String(requests.limit) }}
        />
      </Container>
    </main>
  );
}
