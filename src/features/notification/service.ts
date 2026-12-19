import { getPagination } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { NOTIFICATION_TYPE, type NotificationType } from "@/lib/constants";
import { NotificationError } from "./errors";

// Phân loại đủ các loại dùng chung; không định nghĩa lại giá trị trạng thái/type.
export const NOTIFICATION_GROUPS = {
  purchase: [NOTIFICATION_TYPE.PURCHASE_REQUEST_RECEIVED, NOTIFICATION_TYPE.PURCHASE_REQUEST_ACCEPTED,
    NOTIFICATION_TYPE.PURCHASE_REQUEST_REJECTED, NOTIFICATION_TYPE.PURCHASE_REQUEST_CANCELLED,
    NOTIFICATION_TYPE.TRANSACTION_CONFIRMED_BY_PARTNER, NOTIFICATION_TYPE.TRANSACTION_COMPLETED,
    NOTIFICATION_TYPE.TRANSACTION_CANCELLED, NOTIFICATION_TYPE.REVIEW_RECEIVED],
  exchange: [NOTIFICATION_TYPE.EXCHANGE_OFFER_RECEIVED, NOTIFICATION_TYPE.EXCHANGE_OFFER_ACCEPTED,
    NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED, NOTIFICATION_TYPE.EXCHANGE_OFFER_CANCELLED],
  chat: [NOTIFICATION_TYPE.NEW_CHAT_MESSAGE],
  moderation: [NOTIFICATION_TYPE.LISTING_APPROVED, NOTIFICATION_TYPE.LISTING_REJECTED,
    NOTIFICATION_TYPE.REPORT_RESOLVED, NOTIFICATION_TYPE.ACCOUNT_STATUS_CHANGED,
    NOTIFICATION_TYPE.SHOP_VERIFICATION_CHANGED],
} satisfies Record<string, NotificationType[]>;

// Gộp mua và trao đổi trên trang thông báo, giữ tương thích các nhóm API cũ.
const TRANSACTION_NOTIFICATION_TYPES = [...NOTIFICATION_GROUPS.purchase, ...NOTIFICATION_GROUPS.exchange];

/** Link chỉ dùng cùng origin; đường dẫn ngoài hợp đồng về trang tổng quan an toàn. */
export function safeNotificationLink(link: string): string {
  if (!link.startsWith("/") || link.startsWith("//") || /[\\\s\u0000-\u001f]/.test(link)) return "/";
  try {
    const decoded = decodeURIComponent(link);
    if (decoded.startsWith("//") || /[\\\u0000-\u001f]/.test(decoded)) return "/";
    const url = new URL(link, "http://localhost");
    if (url.origin !== "http://localhost") return "/";
    if (/^\/(?:transactions|exchanges|buyer\/requests|seller\/listings|chat|profile|admin)(?:\/|$)/.test(url.pathname)
      || /^\/(?:listings|users)(?:\/|$)/.test(url.pathname) || url.pathname === "/"
      || url.pathname === "/notifications") return link;
    return "/";
  } catch { return "/"; }
}

const NOTIFICATION_SELECT = {
  id: true,
  type: true,
  title: true,
  message: true,
  link: true,
  isRead: true,
  createdAt: true,
} as const;

export function parseNotificationFilters(params: URLSearchParams) {
  const group = params.get("group");
  if (group !== null && group !== "transaction" && !Object.hasOwn(NOTIFICATION_GROUPS, group)) {
    throw new NotificationError("VALIDATION_ERROR", "Nhóm thông báo không hợp lệ.", 400);
  }
  const types = group === null ? undefined : group === "transaction" ? TRANSACTION_NOTIFICATION_TYPES
    : NOTIFICATION_GROUPS[group as keyof typeof NOTIFICATION_GROUPS];
  const unreadOnly = params.get("unreadOnly") ?? "false";
  if (unreadOnly !== "true" && unreadOnly !== "false") {
    throw new NotificationError("VALIDATION_ERROR", "Bộ lọc chưa đọc không hợp lệ.", 400);
  }
  const query = new URLSearchParams(params);
  // Hợp đồng thông báo dùng mặc định 10, helper chung mặc định 20.
  if (!query.has("limit")) query.set("limit", "10");
  const pagination = getPagination(query);
  const page = Math.max(1, pagination.page);
  const limit = pagination.limit > 0 ? pagination.limit : 10;
  const skip = (page - 1) * limit;
  if (!Number.isSafeInteger(page) || !Number.isSafeInteger(skip)) {
    throw new NotificationError("VALIDATION_ERROR", "Số trang không hợp lệ.", 400);
  }
  return { page, limit, skip, unreadOnly: unreadOnly === "true", types };
}

export async function listNotifications(userId: string, filters: ReturnType<typeof parseNotificationFilters>) {
  const where = { userId, ...(filters.unreadOnly ? { isRead: false } : {}),
    ...(filters.types ? { type: { in: filters.types } } : {}) };
  const [items, total, unreadCount] = await prisma.$transaction([
    prisma.notification.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: filters.skip,
      take: filters.limit,
      select: NOTIFICATION_SELECT,
    }),
    prisma.notification.count({ where }),
    // Badge luôn đếm toàn bộ thông báo chưa đọc của phiên, độc lập với trang.
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);
  // Một truy vấn cho mọi link tin đăng trên trang, tránh N+1 khi tin đã bị xóa.
  const listingIds = items.flatMap((item) => {
    const match = /^\/listings\/([^/?#]+)(?:[?#]|$)/.exec(safeNotificationLink(item.link));
    return match ? [match[1]] : [];
  });
  const listings = listingIds.length ? await prisma.listing.findMany({
    where: { id: { in: listingIds } }, select: { id: true },
  }) : [];
  const existingIds = new Set(listings.map((listing) => listing.id));
  const safeItems = items.map((item) => {
    const link = safeNotificationLink(item.link);
    const match = /^\/listings\/([^/?#]+)(?:[?#]|$)/.exec(link);
    return { ...item, link: match && !existingIds.has(match[1]) ? "/listings" : link };
  });
  return { items: safeItems, unreadCount, page: filters.page, limit: filters.limit, total };
}

export async function markNotificationRead(userId: string, id: string) {
  return prisma.$transaction(async (tx) => {
    const notification = await tx.notification.findUnique({
      where: { id }, select: { id: true, userId: true },
    });
    if (!notification) {
      throw new NotificationError("NOT_FOUND", "Không tìm thấy thông báo.", 404);
    }
    if (notification.userId !== userId) {
      throw new NotificationError("FORBIDDEN", "Bạn không có quyền đọc thông báo của người khác.", 403);
    }
    // Ghi kèm chủ sở hữu và cho phép gọi lại với thông báo đã đọc.
    const changed = await tx.notification.updateMany({
      where: { id, userId }, data: { isRead: true },
    });
    if (changed.count !== 1) {
      throw new NotificationError("NOT_FOUND", "Không tìm thấy thông báo.", 404);
    }
    return { id, isRead: true };
  });
}

export async function markAllNotificationsRead(userId: string) {
  const result = await prisma.notification.updateMany({
    where: { userId, isRead: false }, data: { isRead: true },
  });
  return { updatedCount: result.count };
}
