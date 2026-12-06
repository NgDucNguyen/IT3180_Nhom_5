import Link from "next/link";
import { redirect } from "next/navigation";
import { Container } from "@/components/layout";
import { Button, Card, ErrorState, Pagination, Select, getStatusBadgeMeta } from "@/components/ui";
import { AuthError } from "@/features/auth/errors";
import { BuyerRequestsView } from "@/features/purchase/components/BuyerRequestsView";
import { getBuyerPurchaseRequests } from "@/features/purchase/service";
import { PurchaseError } from "@/features/purchase/errors";
import { parsePurchaseRequestFilters } from "@/features/purchase/validation";
import { getCurrentUser } from "@/lib/auth";
import { PURCHASE_REQUEST_STATUS_VALUES, ROLES } from "@/lib/constants";

export const dynamic = "force-dynamic";

/**
 * Trang Yêu cầu mua hàng đã gửi (Phía người mua — USER hoặc SELLER đi mua hàng).
 */
export default async function BuyerRequestsPage({ searchParams }: {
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
            <h1 className="text-lg font-bold text-slate-900">
              Tài khoản Quản trị viên không gửi yêu cầu mua
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Bạn đang đăng nhập bằng tài khoản Quản trị viên (ADMIN).
            </p>
            <Link
              href="/admin"
              className="mt-4 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
            >
              Về trang Admin →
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
    return <main className="py-10"><Container><ErrorState
      title="Bộ lọc yêu cầu mua không hợp lệ" message={error.message}
      backHref="/buyer/requests" backLabel="Xóa bộ lọc"
    /></Container></main>;
  }
  const requests = await getBuyerPurchaseRequests(user.id, filters);
  const totalPages = Math.max(1, Math.ceil(requests.total / requests.limit));
  // Khi hủy mục cuối của trang, quay về trang còn dữ liệu và giữ bộ lọc hiện tại.
  if (requests.page > totalPages) {
    const target = new URLSearchParams({ limit: String(requests.limit) });
    if (filters.status) target.set("status", filters.status);
    if (totalPages > 1) target.set("page", String(totalPages));
    redirect(`/buyer/requests?${target}`);
  }

  return (
    <main className="py-8 sm:py-10">
      <Container>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Hoạt động Mua hàng
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
              Yêu cầu mua hàng đã gửi
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Theo dõi trạng thái các yêu cầu đặt mua bạn đã gửi tới các Shop.
              {user.role === ROLES.SELLER &&
                " (Chủ Shop vẫn giữ toàn bộ quyền mua hàng từ Shop khác.)"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/cart"
              className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              🛒 Giỏ hàng
            </Link>
            <Link
              href="/transactions"
              className="inline-flex items-center rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-indigo-500"
            >
              Đơn &amp; Giao dịch của tôi →
            </Link>
          </div>
        </div>

        <Card className="mb-5 rounded-2xl p-4 sm:p-5">
          <form action="/buyer/requests" method="get" className="flex flex-wrap items-end gap-3">
            <Select
              id="purchase-status" name="status" label="Trạng thái yêu cầu"
              defaultValue={filters.status ?? ""} containerClassName="sm:max-w-xs"
              options={[
                { value: "", label: "Tất cả trạng thái" },
                ...PURCHASE_REQUEST_STATUS_VALUES.map((status) => ({
                  value: status, label: getStatusBadgeMeta(status, "purchaseRequest").label,
                })),
              ]}
            />
            <Select
              id="purchase-limit" name="limit" label="Số yêu cầu mỗi trang"
              defaultValue={String(requests.limit)} containerClassName="sm:max-w-44"
              options={Array.from(new Set([5, 10, 20, 50, 100, requests.limit])).sort((a, b) => a - b)
                .map((limit) => ({ value: String(limit), label: `${limit} yêu cầu` }))}
            />
            <Button type="submit">Áp dụng bộ lọc</Button>
            <Link href="/buyer/requests" className="px-2 py-2 text-sm text-indigo-700 hover:underline">Xóa bộ lọc</Link>
          </form>
        </Card>
        <p className="mb-4 text-sm text-slate-600" role="status">
          {requests.total > 0
            ? `Hiển thị ${(requests.page - 1) * requests.limit + 1}–${Math.min(requests.page * requests.limit, requests.total)} trong ${requests.total} yêu cầu`
            : "Không có yêu cầu mua phù hợp"}
        </p>
        <BuyerRequestsView requests={requests.items} filtered={Boolean(filters.status)} />
        <Pagination
          currentPage={requests.page} totalPages={totalPages} basePath="/buyer/requests"
          searchParams={{ status: filters.status, limit: String(requests.limit) }}
        />
      </Container>
    </main>
  );
}
