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
    icon: "🛍️",
    accentClass: "bg-[#f5ece4] text-[#7c4a2d]",
  },
  [NOTIFICATION_TYPE.PURCHASE_REQUEST_ACCEPTED]: {
    icon: "✅",
    accentClass: "bg-emerald-50 text-emerald-700",
  },
  [NOTIFICATION_TYPE.PURCHASE_REQUEST_REJECTED]: {
    icon: "❌",
    accentClass: "bg-rose-50 text-rose-700",
  },
  [NOTIFICATION_TYPE.PURCHASE_REQUEST_CANCELLED]: {
    icon: "🚫",
    accentClass: "bg-stone-100 text-stone-600",
  },
  [NOTIFICATION_TYPE.EXCHANGE_OFFER_RECEIVED]: {
    icon: "🔄",
    accentClass: "bg-violet-50 text-violet-700",
  },
  [NOTIFICATION_TYPE.EXCHANGE_OFFER_ACCEPTED]: {
    icon: "🤝",
    accentClass: "bg-emerald-50 text-emerald-700",
  },
  [NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED]: {
    icon: "❌",
    accentClass: "bg-rose-50 text-rose-700",
  },
  [NOTIFICATION_TYPE.EXCHANGE_OFFER_CANCELLED]: {
    icon: "🚫",
    accentClass: "bg-stone-100 text-stone-600",
  },
  [NOTIFICATION_TYPE.TRANSACTION_CONFIRMED_BY_PARTNER]: {
    icon: "📝",
    accentClass: "bg-sky-50 text-sky-700",
  },
  [NOTIFICATION_TYPE.TRANSACTION_COMPLETED]: {
    icon: "🎉",
    accentClass: "bg-emerald-50 text-emerald-700",
  },
  [NOTIFICATION_TYPE.TRANSACTION_CANCELLED]: {
    icon: "⚠️",
    accentClass: "bg-amber-50 text-amber-700",
  },
  [NOTIFICATION_TYPE.LISTING_APPROVED]: {
    icon: "✅",
    accentClass: "bg-emerald-50 text-emerald-700",
  },
  [NOTIFICATION_TYPE.LISTING_REJECTED]: {
    icon: "⛔",
    accentClass: "bg-rose-50 text-rose-700",
  },
  [NOTIFICATION_TYPE.REPORT_RESOLVED]: {
    icon: "🛡️",
    accentClass: "bg-amber-50 text-amber-700",
  },
  [NOTIFICATION_TYPE.ACCOUNT_STATUS_CHANGED]: {
    icon: "🔐",
    accentClass: "bg-amber-50 text-amber-700",
  },
  [NOTIFICATION_TYPE.SHOP_VERIFICATION_CHANGED]: {
    icon: "✓",
    accentClass: "bg-emerald-50 text-emerald-700",
  },
  [NOTIFICATION_TYPE.NEW_CHAT_MESSAGE]: {
    icon: "💬",
    accentClass: "bg-[#f5ece4] text-[#7c4a2d]",
  },
  [NOTIFICATION_TYPE.REVIEW_RECEIVED]: {
    icon: "⭐",
    accentClass: "bg-amber-50 text-amber-600",
  },
};

export function getNotificationVisualMeta(type: string): NotificationVisualMeta {
  if (isNotificationType(type)) {
    return NOTIFICATION_META_MAP[type];
  }
  return {
    icon: "🔔",
    accentClass: "bg-[#f5ece4] text-[#7c4a2d]",
  };
}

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
