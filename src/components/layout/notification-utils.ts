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
  accentClass: string;
}

const NOTIFICATION_META_MAP: Record<NotificationType, NotificationVisualMeta> = {
  [NOTIFICATION_TYPE.PURCHASE_REQUEST_RECEIVED]: {
    accentClass: "bg-[#f5ece4] text-[#7c4a2d] dark:bg-[#36271f] dark:text-[#e3a77c]",
  },
  [NOTIFICATION_TYPE.PURCHASE_REQUEST_ACCEPTED]: {
    accentClass: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  [NOTIFICATION_TYPE.PURCHASE_REQUEST_REJECTED]: {
    accentClass: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
  },
  [NOTIFICATION_TYPE.PURCHASE_REQUEST_CANCELLED]: {
    accentClass: "bg-stone-100 text-stone-600 dark:bg-[#2d2420] dark:text-[#cbbdb2]",
  },
  [NOTIFICATION_TYPE.EXCHANGE_OFFER_RECEIVED]: {
    accentClass: "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300",
  },
  [NOTIFICATION_TYPE.EXCHANGE_OFFER_ACCEPTED]: {
    accentClass: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  [NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED]: {
    accentClass: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
  },
  [NOTIFICATION_TYPE.EXCHANGE_OFFER_CANCELLED]: {
    accentClass: "bg-stone-100 text-stone-600 dark:bg-[#2d2420] dark:text-[#cbbdb2]",
  },
  [NOTIFICATION_TYPE.TRANSACTION_CONFIRMED_BY_PARTNER]: {
    accentClass: "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
  },
  [NOTIFICATION_TYPE.TRANSACTION_COMPLETED]: {
    accentClass: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  [NOTIFICATION_TYPE.TRANSACTION_CANCELLED]: {
    accentClass: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
  },
  [NOTIFICATION_TYPE.LISTING_APPROVED]: {
    accentClass: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  [NOTIFICATION_TYPE.LISTING_REJECTED]: {
    accentClass: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
  },
  [NOTIFICATION_TYPE.REPORT_RESOLVED]: {
    accentClass: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
  },
  [NOTIFICATION_TYPE.ACCOUNT_STATUS_CHANGED]: {
    accentClass: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
  },
  [NOTIFICATION_TYPE.SHOP_VERIFICATION_CHANGED]: {
    accentClass: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  [NOTIFICATION_TYPE.NEW_CHAT_MESSAGE]: {
    accentClass: "bg-[#f5ece4] text-[#7c4a2d] dark:bg-[#36271f] dark:text-[#e3a77c]",
  },
  [NOTIFICATION_TYPE.REVIEW_RECEIVED]: {
    accentClass: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300",
  },
};

export function getNotificationVisualMeta(type: string): NotificationVisualMeta {
  if (isNotificationType(type)) {
    return NOTIFICATION_META_MAP[type];
  }
  return {
    accentClass: "bg-[#f5ece4] text-[#7c4a2d] dark:bg-[#36271f] dark:text-[#e3a77c]",
  };
}

export function resolveSafeNotificationLink(
  link: string | null | undefined,
): string {
  if (!link || typeof link !== "string") {
    return "/";
  }
  const trimmed = link.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    /[\u0000-\u001f\u007f]/.test(trimmed)
  ) {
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
