import Link from "next/link";
import { redirect } from "next/navigation";
import { Container } from "@/components/layout";
import { Button, Card, ErrorState, Pagination, Select } from "@/components/ui";
import { AuthError } from "@/features/auth/errors";
import { NotificationError } from "@/features/notification/errors";
import { NotificationsPageClient } from "@/features/notification/components/NotificationsPageClient";
import { listNotifications, parseNotificationFilters } from "@/features/notification/service";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Thông báo | Elade" };
export const dynamic = "force-dynamic";

export default async function NotificationsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  let user;
  try { user = await getCurrentUser(); }
  catch (error) {
    if (error instanceof AuthError) redirect("/login?next=/notifications");
    throw error;
  }
  if (!user) redirect("/login?next=/notifications");

  const query = await searchParams;
  const params = new URLSearchParams();
  for (const name of ["group", "unreadOnly", "page", "limit"]) {
    const value = query[name];
    const first = Array.isArray(value) ? value[0] : value;
    if (first) params.set(name, first);
  }
  // Form dùng giá trị all để URL có thể được gửi bằng GET thuần.
  if (params.get("group") === "all") params.delete("group");
  let filters;
  try { filters = parseNotificationFilters(params); }
  catch (error) {
    if (!(error instanceof NotificationError)) throw error;
    return <main className="py-10"><Container><ErrorState title="Bộ lọc không hợp lệ"
      message={error.message} backHref="/notifications" backLabel="Xóa bộ lọc" /></Container></main>;
  }
  const data = await listNotifications(user.id, filters);
  const totalPages = Math.max(1, Math.ceil(data.total / data.limit));
  if (data.page > totalPages) {
    params.set("page", String(totalPages));
    redirect(`/notifications?${params}`);
  }
  return (
    <main className="py-8 sm:py-10"><Container>
      <h1 className="text-2xl font-extrabold text-[#222222] dark:text-stone-100">Thông báo</h1>
      <p className="mt-2 text-sm text-[#6b5e55] dark:text-stone-300">Theo dõi yêu cầu mua, giao dịch, tin nhắn và kết quả kiểm duyệt.</p>
      <Card className="my-6 p-4 sm:p-5">
        <form action="/notifications" className="flex flex-wrap items-end gap-4">
          <Select name="group" label="Nhóm thông báo" defaultValue={params.get("group") ?? "all"}
            containerClassName="sm:max-w-xs" options={[
              { value: "all", label: "Tất cả" }, { value: "transaction", label: "Giao dịch (mua và trao đổi)" },
              { value: "chat", label: "Chat" }, { value: "moderation", label: "Kiểm duyệt" },
              { value: "purchase", label: "Mua hàng" }, { value: "exchange", label: "Trao đổi" },
            ]} />
          <Select name="limit" label="Số thông báo mỗi trang" defaultValue={String(data.limit)}
            containerClassName="sm:max-w-44" options={Array.from(new Set([5, 10, 20, 50, data.limit]))
              .sort((a, b) => a - b).map(value => ({ value: String(value), label: String(value) }))} />
          <label className="flex min-h-10 items-center gap-2 text-sm text-[#57493f] dark:text-stone-200">
            <input type="checkbox" name="unreadOnly" value="true" defaultChecked={filters.unreadOnly} />Chưa đọc
          </label>
          <Button type="submit">Áp dụng bộ lọc</Button>
          <Link href="/notifications" className="py-2 text-sm text-[#7c4a2d] underline dark:text-orange-200">Xóa bộ lọc</Link>
        </form>
      </Card>
      <NotificationsPageClient items={data.items.map(item => ({ ...item, createdAt: item.createdAt.toISOString() }))}
        unreadCount={data.unreadCount} total={data.total} />
      <Pagination currentPage={data.page} totalPages={totalPages} basePath="/notifications"
        searchParams={{ group: params.get("group") ?? undefined,
          unreadOnly: filters.unreadOnly ? "true" : undefined, limit: String(data.limit) }} />
    </Container></main>
  );
}
