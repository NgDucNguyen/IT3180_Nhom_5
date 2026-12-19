"use client";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNotificationPolling } from "@/features/notification/hooks/use-notification-polling";
import { BellIcon, NotificationTypeIcon } from "@/components/ui/Icons";
import { EmptyUfoIllustration } from "@/components/ui/EmptyUfoIllustration";
import {
  formatNotificationRelativeTime,
  formatUnreadBadge,
  getNotificationVisualMeta,
  resolveSafeNotificationLink,
  type NotificationItemDTO,
  type NotificationListResponseDTO,
} from "./notification-utils";

export interface NotificationBellProps {
  userId: string;
  overlay?: boolean;
}

/**
 * NotificationBell — Biểu tượng chuông thông báo trên Header tông Nâu Ấm.
 * Hỗ trợ chế độ `overlay` khi nằm nổi trên Hero Banner trang chủ.
 */
export function NotificationBell({ userId, overlay = false }: NotificationBellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const pageRef = useRef(1);

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [items, setItems] = useState<NotificationItemDTO[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchNotifications = useCallback(async (targetPage = 1, append = false, signal?: AbortSignal, silent = false) => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    const abort = () => controller.abort();
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) controller.abort();
    if (!silent && append) {
      setLoadingMore(true);
    } else if (!silent) {
      setLoading(true);
    }
    if (!silent) setErrorMessage(null);
    try {
      const response = await fetch(`/api/notifications?page=${targetPage}&limit=8`, {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (!response.ok) {
        if (response.status === 401 || response.status === 403 || response.status === 404) {
          setItems([]);
          setUnreadCount(0);
          setTotalCount(0);
          return;
        }
        if (!silent) setErrorMessage("Không thể tải danh sách thông báo lúc này.");
        return;
      }

      const payload = (await response.json()) as {
        data?: Partial<NotificationListResponseDTO>;
      };
      const data = payload.data;
      if (controller.signal.aborted) return;
      if (data && Array.isArray(data.items)) {
        // Không thu gọn danh sách người dùng đã bấm Xem thêm khi cập nhật badge nền.
        if (!silent || pageRef.current === 1) {
          const incoming = data.items;
          setItems((prev) => (append ? Array.from(new Map([...prev, ...incoming].map(item => [item.id, item])).values()) : incoming));
          setPage(targetPage);
          pageRef.current = targetPage;
        }
        setUnreadCount(
          typeof data.unreadCount === "number" ? data.unreadCount : 0,
        );
        setTotalCount(typeof data.total === "number" ? data.total : data.items.length);
      }
    } catch {
      if (!controller.signal.aborted && !silent) setErrorMessage("Không thể kết nối tới dịch vụ thông báo.");
    } finally {
      signal?.removeEventListener("abort", abort);
      if (requestRef.current === controller) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    setItems([]);
    setUnreadCount(0);
    setTotalCount(0);
    setPage(1);
    pageRef.current = 1;
    return () => requestRef.current?.abort();
  }, [userId]);

  const refreshInBackground = useCallback((signal: AbortSignal) =>
    fetchNotifications(1, false, signal, true), [fetchNotifications]);
  useNotificationPolling(refreshInBackground, `${userId}:${pathname}`);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function handleToggleDropdown() {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        void fetchNotifications(1, false);
      }
      return next;
    });
  }

  async function handleSelectItem(item: NotificationItemDTO) {
    const targetLink = resolveSafeNotificationLink(item.link);
    setOpen(false);

    if (!item.isRead) {
      setItems((prev) =>
        prev.map((entry) =>
          entry.id === item.id ? { ...entry, isRead: true } : entry,
        ),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      try {
        await fetch(`/api/notifications/${encodeURIComponent(item.id)}/read`, {
          method: "PATCH",
          credentials: "same-origin",
        });
      } catch {
        // Bỏ qua lỗi mạng nhẹ
      }
    }

    router.push(targetLink);
  }

  async function handleMarkAllRead() {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    setErrorMessage(null);
    try {
      const response = await fetch("/api/notifications/read-all", {
        method: "PATCH",
        credentials: "same-origin",
      });
      if (response.ok) {
        setItems((prev) => prev.map((entry) => ({ ...entry, isRead: true })));
        setUnreadCount(0);
      } else {
        setErrorMessage("Chưa thể đánh dấu tất cả đã đọc.");
      }
    } catch {
      setErrorMessage("Không thể kết nối máy chủ.");
    } finally {
      setMarkingAll(false);
    }
  }

  const badgeText = formatUnreadBadge(unreadCount);
  const hasMore = items.length < totalCount;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggleDropdown}
        aria-expanded={open}
        aria-haspopup="menu"
        title="Thông báo"
        aria-label={
          badgeText ? `Thông báo (${badgeText} chưa đọc)` : "Thông báo của tôi"
        }
        className={`relative inline-flex h-9 w-9 items-center justify-center rounded-full transition ${
          overlay
            ? open
              ? "bg-[#1c1512] text-amber-300 ring-1 ring-amber-300/30"
              : "bg-[#1c1512]/80 text-white hover:bg-[#1c1512]"
            : open
              ? "bg-[#f5ece4] text-[#7c4a2d]"
              : "text-[#4a3e36] hover:bg-[#f6f4f2] hover:text-[#7c4a2d]"
        }`}
      >
        <BellIcon className="h-5 w-5 shrink-0" />
        {badgeText && (
          <span
            data-testid="notification-unread-badge"
            className={`absolute -right-0.5 -top-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-[#d0021b] px-1 py-0.5 text-[10px] font-bold leading-none text-white ring-2 ${
              overlay ? "ring-[#5d3721]" : "ring-white"
            }`}
          >
            {badgeText}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Danh sách thông báo"
          className="animate-elade-scale-in fixed left-3 right-3 top-16 z-50 overflow-hidden rounded-2xl border border-[#e7dfd8] bg-white shadow-2xl ring-1 ring-black/5 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#efeae6] px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#3e2723]">
                Thông báo
              </h3>
              {badgeText && (
                <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-[#d0021b]">
                  {badgeText} mới
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                disabled={markingAll}
                onClick={() => void handleMarkAllRead()}
                className="text-[11px] font-semibold text-[#7c4a2d] transition hover:text-[#633922] hover:underline disabled:opacity-50"
              >
                {markingAll ? "Đang xử lý..." : "Đánh dấu tất cả đã đọc"}
              </button>
            )}
          </div>

          <div className="max-h-96 divide-y divide-[#f2ece7] overflow-y-auto">
            {loading && items.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-[#6b5e55]">
                Đang tải thông báo...
              </div>
            ) : errorMessage ? (
              <div className="px-4 py-6 text-center text-xs text-rose-600">
                <p>{errorMessage}</p>
                <button
                  type="button"
                  onClick={() => void fetchNotifications(1, false)}
                  className="mt-2 rounded-lg border border-[#e7dfd8] bg-[#f6f4f2] px-3 py-1 text-[11px] font-semibold text-[#3e2723] hover:bg-[#efeae6]"
                >
                  Thử lại
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center px-4 py-7 text-center">
                <EmptyUfoIllustration size="sm" />
                <p className="mt-3 text-xs font-bold text-[#3e2723]">
                  Không tìm thấy thông báo nào
                </p>
                <p className="mt-0.5 text-[11px] text-[#8c7a6b]">
                  Cập nhật đơn mua, trao đổi, tin nhắn và đánh giá sẽ hiển thị tại đây.
                </p>
              </div>
            ) : (
              <>
                {items.map((item) => {
                  const visual = getNotificationVisualMeta(item.type);
                  const relTime = formatNotificationRelativeTime(item.createdAt);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      onClick={() => void handleSelectItem(item)}
                      className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-[#faf7f4] ${
                        item.isRead ? "bg-white" : "bg-[#fdf6f0]"
                      }`}
                    >
                      <span
                        aria-hidden
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm ${visual.accentClass}`}
                      >
                        <NotificationTypeIcon type={item.type} className="h-4 w-4" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={`line-clamp-1 text-xs ${
                              item.isRead
                                ? "font-medium text-[#57493f]"
                                : "font-bold text-[#222222]"
                            }`}
                          >
                            {item.title}
                          </p>
                          {!item.isRead && (
                            <span
                              title="Chưa đọc"
                              className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#7c4a2d]"
                            />
                          )}
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#6b5e55]">
                          {item.message}
                        </p>
                        {relTime && (
                          <p className="mt-1 text-[10px] font-medium text-[#9a897c]">
                            {relTime}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}

                {hasMore && (
                  <div className="p-2.5 text-center">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={() => void fetchNotifications(page + 1, true)}
                      className="w-full rounded-xl bg-[#f6f4f2] py-2 text-xs font-semibold text-[#7c4a2d] transition hover:bg-[#efeae6] disabled:opacity-50"
                    >
                      {loadingMore ? "Đang tải thêm..." : "Xem thêm thông báo"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
          <Link href="/notifications" onClick={() => setOpen(false)}
            className="block border-t border-[#efeae6] px-4 py-3 text-center text-xs font-semibold text-[#7c4a2d] hover:underline">
            Xem tất cả thông báo
          </Link>
        </div>
      )}
    </div>
  );
}
