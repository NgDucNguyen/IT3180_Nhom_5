import {
  NOTIFICATION_TYPE,
  isNotificationType,
  type NotificationType,
} from "@/lib/constants";

export interface NotificationItemDTO {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationListResponseDTO {
  items: NotificationItemDTO[];
  unreadCount: number;
  page: number;
  limit: number;
  total: number;
}

export interface NotificationVisualMeta {
  icon: string;
  accentClass: string;
}

const NOTIFICATION_META_MAP: Record<NotificationType, NotificationVisualMeta> = {
  [NOTIFICATION_TYPE.PURCHASE_REQUEST_RECEIVED]: {
    icon: "🛒",
    accentClass: "bg-indigo-500/20 text-indigo-300",
  },
  [NOTIFICATION_TYPE.PURCHASE_REQUEST_ACCEPTED]: {
    icon: "✅",
    accentClass: "bg-emerald-500/20 text-emerald-300",
  },
  [NOTIFICATION_TYPE.PURCHASE_REQUEST_REJECTED]: {
    icon: "❌",
    accentClass: "bg-rose-500/20 text-rose-300",
  },
  [NOTIFICATION_TYPE.PURCHASE_REQUEST_CANCELLED]: {
    icon: "🚫",
    accentClass: "bg-slate-600/40 text-slate-300",
  },
  [NOTIFICATION_TYPE.EXCHANGE_OFFER_RECEIVED]: {
    icon: "🔄",
    accentClass: "bg-violet-500/20 text-violet-300",
  },
  [NOTIFICATION_TYPE.EXCHANGE_OFFER_ACCEPTED]: {
    icon: "🤝",
    accentClass: "bg-emerald-500/20 text-emerald-300",
  },
  [NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED]: {
    icon: "❌",
    accentClass: "bg-rose-500/20 text-rose-300",
  },
  [NOTIFICATION_TYPE.EXCHANGE_OFFER_CANCELLED]: {
    icon: "🚫",
    accentClass: "bg-slate-600/40 text-slate-300",
  },
  [NOTIFICATION_TYPE.TRANSACTION_CONFIRMED_BY_PARTNER]: {
    icon: "📝",
    accentClass: "bg-sky-500/20 text-sky-300",
  },
  [NOTIFICATION_TYPE.TRANSACTION_COMPLETED]: {
    icon: "🎉",
    accentClass: "bg-emerald-500/20 text-emerald-300",
  },
  [NOTIFICATION_TYPE.TRANSACTION_CANCELLED]: {
    icon: "⚠️",
    accentClass: "bg-amber-500/20 text-amber-300",
  },
  [NOTIFICATION_TYPE.LISTING_APPROVED]: {
    icon: "✅",
    accentClass: "bg-emerald-500/20 text-emerald-300",
  },
  [NOTIFICATION_TYPE.LISTING_REJECTED]: {
    icon: "⛔",
    accentClass: "bg-rose-500/20 text-rose-300",
  },
  [NOTIFICATION_TYPE.REPORT_RESOLVED]: {
    icon: "🛡️",
    accentClass: "bg-amber-500/20 text-amber-300",
  },
  [NOTIFICATION_TYPE.ACCOUNT_STATUS_CHANGED]: {
    icon: "🔐",
    accentClass: "bg-amber-500/20 text-amber-300",
  },
  [NOTIFICATION_TYPE.SHOP_VERIFICATION_CHANGED]: {
    icon: "🏪",
    accentClass: "bg-emerald-500/20 text-emerald-300",
  },
};

/**
 * Trả về biểu tượng & màu nhấn theo loại thông báo `NOTIFICATION_TYPE`.
 */
export function getNotificationVisualMeta(type: string): NotificationVisualMeta {
  if (isNotificationType(type)) {
    return NOTIFICATION_META_MAP[type];
  }
  return {
    icon: "🔔",
    accentClass: "bg-indigo-500/20 text-indigo-300",
  };
}

/**
 * Chuẩn hoá đường dẫn điều hướng của thông báo:
 * Chỉ cho phép đường dẫn nội bộ bắt đầu bằng `/` và chặn protocol-relative `//` hoặc URL ngoài.
 */
export function resolveSafeNotificationLink(
  link: string | null | undefined,
): string {
  if (!link || typeof link !== "string") {
    return "/";
  }
  const trimmed = link.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/";
  }
  return trimmed;
}

/**
 * Định dạng nhãn số lượng thông báo chưa đọc trên biểu tượng chuông.
 * Trả `null` khi <= 0, `"99+"` khi > 99.
 */
export function formatUnreadBadge(count: number): string | null {
  if (!Number.isFinite(count) || count <= 0) {
    return null;
  }
  const safe = Math.floor(count);
  if (safe > 99) {
    return "99+";
  }
  return String(safe);
}

/**
 * Định dạng thời gian tương đối ngắn gọn bằng tiếng Việt cho từng thông báo.
 */
export function formatNotificationRelativeTime(isoDate: string): string {
  const timestamp = Date.parse(isoDate);
  if (!Number.isFinite(timestamp)) {
    return "";
  }
  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 60) {
    return "Vừa xong";
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes} phút trước`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} giờ trước`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) {
    return `${diffDays} ngày trước`;
  }
  return new Date(timestamp).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
