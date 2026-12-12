"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  formatNotificationRelativeTime,
  formatUnreadBadge,
  getNotificationVisualMeta,
  resolveSafeNotificationLink,
  type NotificationItemDTO,
  type NotificationListResponseDTO,
} from "./notification-utils";

export interface NotificationBellProps {
  /** ID người dùng hiện tại — chỉ render khi đã đăng nhập */
  userId: string;
  /** Biến thể hiển thị trên Desktop hoặc Mobile */
  compact?: boolean;
}

function BellIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

/**
 * NotificationBell — Biểu tượng chuông thông báo trên Navbar cho người dùng đã đăng nhập.
 * Bám sát hợp đồng API Mục 4.3 (`SPRINT-3-ASSIGNMENT.md`):
 * - `GET /api/notifications?page=1&limit=8`
 * - `PATCH /api/notifications/[id]/read`
 * - `PATCH /api/notifications/read-all`
 *
 * Chủ sở hữu: TV4 (UI/UX Lead).
 */
export function NotificationBell({
  userId,
  compact = false,
}: NotificationBellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [items, setItems] = useState<NotificationItemDTO[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetch("/api/notifications?page=1&limit=8", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!response.ok) {
        // Nếu API chưa sẵn sàng hoặc phiên vừa hết hạn, giữ trạng thái rỗng an toàn
        if (response.status === 401 || response.status === 404) {
          setItems([]);
          setUnreadCount(0);
          return;
        }
        setErrorMessage("Không thể tải danh sách thông báo lúc này.");
        return;
      }

      const payload = (await response.json()) as {
        data?: Partial<NotificationListResponseDTO>;
      };
      const data = payload.data;
      if (data && Array.isArray(data.items)) {
        setItems(data.items);
        setUnreadCount(
          typeof data.unreadCount === "number" ? data.unreadCount : 0,
        );
      }
    } catch {
      setErrorMessage("Không thể kết nối tới dịch vụ thông báo.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Tải thông báo khi user đăng nhập hoặc chuyển trang
  useEffect(() => {
    void fetchNotifications();
  }, [userId, pathname, fetchNotifications]);

  // Đóng dropdown khi chuyển trang
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Đóng dropdown khi bấm ra ngoài hoặc nhấn phím Esc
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
        void fetchNotifications();
      }
      return next;
    });
  }

  async function handleSelectItem(item: NotificationItemDTO) {
    const targetLink = resolveSafeNotificationLink(item.link);
    setOpen(false);

    if (!item.isRead) {
      // Cập nhật giao diện tức thì rồi đồng bộ trạng thái đã đọc về server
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
        // Bỏ qua lỗi mạng nhẹ để không chặn điều hướng người dùng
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

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggleDropdown}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={
          badgeText
            ? `Thông báo (${badgeText} chưa đọc)`
            : "Thông báo của tôi"
        }
        className={`relative inline-flex items-center justify-center gap-1.5 rounded-lg border transition ${
          compact ? "p-2" : "px-2.5 py-1.5 text-xs font-semibold"
        } ${
          open
            ? "border-indigo-400 bg-indigo-500/20 text-indigo-200"
            : "border-slate-700 bg-slate-800/80 text-slate-200 hover:border-slate-600 hover:bg-slate-800 hover:text-white"
        }`}
      >
        <BellIcon />
        {!compact && <span className="hidden xl:inline">Thông báo</span>}
        {badgeText && (
          <span
            data-testid="notification-unread-badge"
            className={
              compact
                ? "absolute -right-1.5 -top-1.5 inline-flex min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 py-0.5 text-[10px] font-bold leading-none text-white"
                : "inline-flex min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white"
            }
          >
            {badgeText}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Danh sách thông báo"
          className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl ring-1 ring-black/25 sm:w-96"
        >
          {/* Header dropdown */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
                Thông báo
              </h3>
              {badgeText && (
                <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                  {badgeText} mới
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                disabled={markingAll}
                onClick={() => void handleMarkAllRead()}
                className="text-[11px] font-semibold text-indigo-300 transition hover:text-indigo-200 hover:underline disabled:opacity-50"
              >
                {markingAll ? "Đang xử lý..." : "Đánh dấu tất cả đã đọc"}
              </button>
            )}
          </div>

          {/* Nội dung danh sách */}
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-800/80">
            {loading && items.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-slate-400">
                Đang tải thông báo...
              </div>
            ) : errorMessage ? (
              <div className="px-4 py-6 text-center text-xs text-rose-300">
                <p>{errorMessage}</p>
                <button
                  type="button"
                  onClick={() => void fetchNotifications()}
                  className="mt-2 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
                >
                  Thử lại
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-lg" aria-hidden>
                  🔔
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-300">
                  Bạn chưa có thông báo nào
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Cập nhật đơn mua, trao đổi và kiểm duyệt sẽ hiển thị tại đây.
                </p>
              </div>
            ) : (
              items.map((item) => {
                const visual = getNotificationVisualMeta(item.type);
                const relTime = formatNotificationRelativeTime(item.createdAt);
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    onClick={() => void handleSelectItem(item)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-800/90 ${
                      item.isRead ? "bg-slate-900" : "bg-indigo-500/10"
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm ${visual.accentClass}`}
                    >
                      {visual.icon}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`line-clamp-1 text-xs ${
                            item.isRead
                              ? "font-semibold text-slate-200"
                              : "font-bold text-white"
                          }`}
                        >
                          {item.title}
                        </p>
                        {!item.isRead && (
                          <span
                            title="Chưa đọc"
                            className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-400"
                          />
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                        {item.message}
                      </p>
                      {relTime && (
                        <p className="mt-1 text-[10px] font-medium text-slate-500">
                          {relTime}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
