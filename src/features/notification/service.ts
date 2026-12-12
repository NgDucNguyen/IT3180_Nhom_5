import { getPagination } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { NotificationError } from "./errors";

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
  return { page, limit, skip, unreadOnly: unreadOnly === "true" };
}

export async function listNotifications(userId: string, filters: ReturnType<typeof parseNotificationFilters>) {
  const where = { userId, ...(filters.unreadOnly ? { isRead: false } : {}) };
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
  return { items, unreadCount, page: filters.page, limit: filters.limit, total };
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
