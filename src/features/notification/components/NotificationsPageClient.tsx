"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, EmptyState, NotificationTypeIcon } from "@/components/ui";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

export function NotificationsPageClient({ items, unreadCount, total }: {
  items: NotificationItem[]; unreadCount: number; total: number;
}) {
  const router = useRouter();
  const busy = useRef(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshing, startTransition] = useTransition();

  async function markRead(item?: NotificationItem) {
    if (busy.current || refreshing) return;
    if (item?.isRead) { router.push(item.link); return; }
    busy.current = true;
    setBusyId(item?.id ?? "all");
    setError("");
    setNotice("");
    try {
      const response = await fetch(item ? `/api/notifications/${encodeURIComponent(item.id)}/read`
        : "/api/notifications/read-all", { method: "PATCH" });
      if (response.status === 401) { router.push("/login?next=/notifications"); return; }
      if (!response.ok) {
        const body: { error?: { message?: string } } = await response.json();
        throw new Error(body.error?.message ?? "Không thể đánh dấu đã đọc. Vui lòng thử lại.");
      }
      // Chỉ báo thành công sau khi API xác nhận, không làm mất thông báo khi ghi thất bại.
      setNotice(item ? "Đã đánh dấu thông báo đã đọc." : "Đã đánh dấu tất cả thông báo đã đọc.");
      startTransition(() => {
        if (item) router.push(item.link);
        router.refresh();
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể kết nối. Vui lòng thử lại.");
    } finally {
      busy.current = false;
      setBusyId(null);
    }
  }

  const disabled = busyId !== null || refreshing;
  return <section aria-label="Danh sách thông báo" aria-busy={disabled}>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-[#6b5e55] dark:text-stone-300">{total} thông báo phù hợp · {unreadCount} chưa đọc</p>
      <Button variant="outline" disabled={disabled || unreadCount === 0} onClick={() => void markRead()}>
        {busyId === "all" ? "Đang cập nhật..." : "Đánh dấu tất cả đã đọc"}
      </Button>
    </div>
    {error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-200">{error}</p>}
    {notice && <p role="status" className="mb-4 text-sm text-emerald-700 dark:text-emerald-300">{notice}</p>}
    {items.length === 0 ? <EmptyState title="Không có thông báo phù hợp"
      description="Bạn có thể xóa bộ lọc để xem các thông báo khác." actionHref="/notifications" actionLabel="Xem tất cả" /> : (
      <ul className="space-y-3">{items.map(item => <li key={item.id}>
        <button type="button" disabled={disabled} onClick={() => void markRead(item)}
          className={`flex w-full gap-4 rounded-2xl border p-4 text-left transition hover:border-[#7c4a2d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7c4a2d] disabled:opacity-60 sm:p-5 ${item.isRead
            ? "border-[#dfd5cc] bg-white dark:border-stone-700 dark:bg-stone-900"
            : "border-[#c9ad96] bg-[#faf3eb] dark:border-stone-500 dark:bg-stone-800"}`}>
          <NotificationTypeIcon type={item.type} className="mt-1 h-6 w-6 shrink-0 text-[#7c4a2d] dark:text-orange-200" />
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-[#222222] dark:text-stone-100">{item.title}</span>
            <span className="mt-1 block whitespace-pre-line break-words text-sm text-[#57493f] dark:text-stone-300">{item.message}</span>
            <span className="mt-2 block text-xs text-[#6b5e55] dark:text-stone-400">
              <time dateTime={item.createdAt}>{new Intl.DateTimeFormat("vi-VN", {
                dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh",
              }).format(new Date(item.createdAt))}</time> · {item.isRead ? "Đã đọc" : "Chưa đọc"}
            </span>
          </span>
        </button>
      </li>)}</ul>
    )}
  </section>;
}
