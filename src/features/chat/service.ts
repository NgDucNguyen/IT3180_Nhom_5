import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  LISTING_STATUS,
  NOTIFICATION_TYPE,
  ROLES,
  USER_STATUS,
} from "@/lib/constants";
import { createNotification } from "@/lib/notifications";
import { ChatError } from "@/features/chat/errors";

const CHAT_USER_SELECT = {
  id: true,
  fullName: true,
  avatarUrl: true,
  city: true,
  phone: true,
} as const;

const CHAT_LISTING_SELECT = {
  id: true,
  title: true,
  price: true,
  imagesJson: true,
  status: true,
  sellerId: true,
} as const;

const MESSAGE_SELECT = {
  id: true,
  conversationId: true,
  senderId: true,
  content: true,
  isRead: true,
  createdAt: true,
  listing: {
    select: {
      id: true,
      title: true,
      price: true,
      imagesJson: true,
    },
  },
} as const;

export interface ChatUserSummary {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  city: string;
  phone: string | null;
}

export interface ChatListingSummary {
  id: string;
  title: string;
  price: number;
  thumbnail: string;
  status: string;
  sellerId: string;
}

export interface ChatAttachedListing {
  id: string;
  title: string;
  price: number;
  thumbnail: string;
}

export interface ChatMessageItem {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  isRead: boolean;
  createdAt: string;
  listing: ChatAttachedListing | null;
}

export interface ChatConversationSummary {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  lastMessageAt: string;
  createdAt: string;
  listing: ChatListingSummary;
  otherUser: ChatUserSummary;
  lastMessage: ChatMessageItem | null;
  unreadCount: number;
}

/** Tạo khóa chuẩn hóa duy nhất cho cặp 2 người dùng (không phụ thuộc thứ tự hay sản phẩm). */
export function buildParticipantKey(userA: string, userB: string): string {
  return [userA, userB].sort().join(":");
}

function extractFirstImage(imagesJson: string | null): string {
  if (!imagesJson) return "/images/placeholder-device.svg";
  try {
    const parsed: unknown = JSON.parse(imagesJson);
    if (Array.isArray(parsed) && typeof parsed[0] === "string" && parsed[0].trim()) {
      return parsed[0].trim();
    }
  } catch {
    // Fallback ảnh mặc định nếu JSON không hợp lệ
  }
  return "/images/placeholder-device.svg";
}

function serializeMessage(m: {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  isRead: boolean;
  createdAt: Date;
  listing: {
    id: string;
    title: string;
    price: number;
    imagesJson: string | null;
  } | null;
}): ChatMessageItem {
  return {
    id: m.id,
    conversationId: m.conversationId,
    senderId: m.senderId,
    content: m.content,
    isRead: m.isRead,
    createdAt: m.createdAt.toISOString(),
    listing: m.listing
      ? {
          id: m.listing.id,
          title: m.listing.title,
          price: m.listing.price,
          thumbnail: extractFirstImage(m.listing.imagesJson),
        }
      : null,
  };
}

/** Đếm tổng số tin nhắn chưa đọc của người dùng để hiển thị badge trên thanh điều hướng. */
export async function getUnreadChatCount(userId: string): Promise<number> {
  return prisma.message.count({
    where: {
      isRead: false,
      senderId: { not: userId },
      conversation: {
        OR: [{ buyerId: userId }, { sellerId: userId }],
      },
    },
  });
}

/** Lấy danh sách hội thoại (mỗi cặp người dùng duy nhất 1 dòng), sắp xếp theo tin mới nhất. */
export async function listUserConversations(
  userId: string,
  includeConversationId?: string,
): Promise<{
  items: ChatConversationSummary[];
  totalUnread: number;
}> {
  const convSelect = {
    id: true,
    listingId: true,
    buyerId: true,
    sellerId: true,
    lastMessageAt: true,
    createdAt: true,
    listing: { select: CHAT_LISTING_SELECT },
    buyer: { select: CHAT_USER_SELECT },
    seller: { select: CHAT_USER_SELECT },
    messages: {
      orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }],
      take: 1,
      select: MESSAGE_SELECT,
    },
  };

  const [conversations, totalUnread] = await Promise.all([
    prisma.conversation.findMany({
      where: {
        OR: [{ buyerId: userId }, { sellerId: userId }],
      },
      orderBy: { lastMessageAt: "desc" },
      take: 50,
      select: convSelect,
    }),
    getUnreadChatCount(userId),
  ]);

  // Nếu người dùng mở trực tiếp ?id=<convId> mà hội thoại nằm ngoài top 50, tải bổ sung riêng
  if (
    includeConversationId &&
    !conversations.some((c) => c.id === includeConversationId)
  ) {
    const extraConv = await prisma.conversation.findFirst({
      where: {
        id: includeConversationId,
        OR: [{ buyerId: userId }, { sellerId: userId }],
      },
      select: convSelect,
    });
    if (extraConv) {
      conversations.unshift(extraConv);
    }
  }

  if (conversations.length === 0) {
    return { items: [], totalUnread };
  }

  const conversationIds = conversations.map((c) => c.id);
  const unreadGroups = await prisma.message.groupBy({
    by: ["conversationId"],
    where: {
      conversationId: { in: conversationIds },
      senderId: { not: userId },
      isRead: false,
    },
    _count: { id: true },
  });

  const unreadByConv = new Map<string, number>();
  for (const row of unreadGroups) {
    unreadByConv.set(row.conversationId, row._count.id);
  }

  const items: ChatConversationSummary[] = conversations.map((conv) => {
    const other = conv.buyerId === userId ? conv.seller : conv.buyer;
    const latest = conv.messages[0] ?? null;
    return {
      id: conv.id,
      listingId: conv.listingId,
      buyerId: conv.buyerId,
      sellerId: conv.sellerId,
      lastMessageAt: conv.lastMessageAt.toISOString(),
      createdAt: conv.createdAt.toISOString(),
      listing: {
        id: conv.listing.id,
        title: conv.listing.title,
        price: conv.listing.price,
        thumbnail: extractFirstImage(conv.listing.imagesJson),
        status: conv.listing.status,
        sellerId: conv.listing.sellerId,
      },
      otherUser: {
        id: other.id,
        fullName: other.fullName,
        avatarUrl: other.avatarUrl,
        city: other.city,
        phone: other.phone,
      },
      lastMessage: latest ? serializeMessage(latest) : null,
      unreadCount: unreadByConv.get(conv.id) ?? 0,
    };
  });

  return { items, totalUnread };
}

/**
 * Mở lại hoặc tạo hội thoại DUY NHẤT giữa người dùng hiện tại và chủ tin đăng.
 * Cập nhật sản phẩm ngữ cảnh mới nhất về `listingId` mà không tách thêm hội thoại thứ 2.
 */
export async function getOrCreateConversation(
  userId: string,
  listingId: string,
  initialMessage?: string,
) {
  const sender = await prisma.user.findUnique({
    where: { id: userId },
    select: { fullName: true, role: true, status: true },
  });
  if (!sender || sender.status !== USER_STATUS.ACTIVE) {
    throw new ChatError("FORBIDDEN", "Tài khoản không ở trạng thái hoạt động.", 403);
  }
  if (sender.role === ROLES.ADMIN) {
    throw new ChatError(
      "FORBIDDEN",
      "Tài khoản Quản trị viên không tham gia trò chuyện mua bán.",
      403,
    );
  }

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: {
      id: true,
      title: true,
      sellerId: true,
      status: true,
      seller: {
        select: { status: true, role: true },
      },
    },
  });

  if (!listing) {
    throw new ChatError("NOT_FOUND", "Không tìm thấy tin đăng này.", 404);
  }
  if (listing.sellerId === userId) {
    throw new ChatError(
      "VALIDATION_ERROR",
      "Bạn không thể nhắn tin với chính tin đăng của mình.",
      400,
    );
  }
  if (listing.status !== LISTING_STATUS.ACTIVE) {
    throw new ChatError(
      "CONFLICT",
      "Chỉ có thể bắt đầu trò chuyện cho tin đăng đang mở bán.",
      409,
    );
  }
  if (listing.seller.role === ROLES.ADMIN) {
    throw new ChatError(
      "FORBIDDEN",
      "Không thể tạo cuộc trò chuyện với tài khoản Quản trị viên.",
      403,
    );
  }
  if (listing.seller.status !== USER_STATUS.ACTIVE) {
    throw new ChatError(
      "FORBIDDEN",
      "Tài khoản người bán hiện đang bị khóa, không thể trò chuyện.",
      403,
    );
  }

  const participantKey = buildParticipantKey(userId, listing.sellerId);

  const runUpsert = async (): Promise<{ id: string; created: boolean }> =>
    prisma.$transaction(async (tx) => {
      const now = new Date();
      const existing = await tx.conversation.findUnique({
        where: { participantKey },
        select: { id: true },
      });

      let conv: { id: string };
      let created = false;
      if (existing) {
        conv = await tx.conversation.update({
          where: { id: existing.id },
          data: {
            listingId: listing.id,
            ...(initialMessage ? { lastMessageAt: now } : {}),
          },
          select: { id: true },
        });
      } else {
        conv = await tx.conversation.create({
          data: {
            participantKey,
            listingId: listing.id,
            buyerId: userId,
            sellerId: listing.sellerId,
            lastMessageAt: now,
          },
          select: { id: true },
        });
        created = true;
      }

      if (initialMessage) {
        await tx.message.create({
          data: {
            conversationId: conv.id,
            senderId: userId,
            listingId: listing.id,
            content: initialMessage,
          },
          select: { id: true },
        });

        const chatLink = `/chat?id=${conv.id}`;
        const existingUnread = await tx.notification.findFirst({
          where: {
            userId: listing.sellerId,
            type: NOTIFICATION_TYPE.NEW_CHAT_MESSAGE,
            link: chatLink,
            isRead: false,
          },
          select: { id: true },
        });

        const previewMessage = `${sender.fullName} nhắn về "${listing.title}": ${initialMessage.slice(0, 80)}`;
        if (existingUnread) {
          await tx.notification.update({
            where: { id: existingUnread.id },
            data: {
              message: previewMessage,
              createdAt: now,
            },
            select: { id: true },
          });
        } else {
          await createNotification(
            {
              userId: listing.sellerId,
              type: NOTIFICATION_TYPE.NEW_CHAT_MESSAGE,
              title: "Tin nhắn mới từ người quan tâm",
              message: previewMessage,
              link: chatLink,
            },
            tx,
          );
        }
      }

      return { id: conv.id, created };
    });

  let conversation: { id: string; created: boolean };
  try {
    conversation = await runUpsert();
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      // Hai request mở chat đồng thời giữa cùng cặp người dùng -> thử lại để cập nhật hội thoại vừa tạo
      conversation = await runUpsert();
    } else {
      throw error;
    }
  }

  const detail = await getConversationMessages(userId, conversation.id);
  return { ...detail, created: conversation.created };
}

export interface GetConversationMessagesOptions {
  before?: string;
  limit?: number;
}

/** Lấy chi tiết hội thoại và danh sách tin nhắn có hỗ trợ phân trang cursor (`?before=<id>&limit=50`). */
export async function getConversationMessages(
  userId: string,
  conversationId: string,
  options?: GetConversationMessagesOptions,
) {
  const conv = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: {
      id: true,
      listingId: true,
      buyerId: true,
      sellerId: true,
      lastMessageAt: true,
      createdAt: true,
      listing: { select: CHAT_LISTING_SELECT },
      buyer: { select: CHAT_USER_SELECT },
      seller: { select: CHAT_USER_SELECT },
    },
  });

  if (!conv) {
    throw new ChatError("NOT_FOUND", "Không tìm thấy cuộc trò chuyện.", 404);
  }
  if (conv.buyerId !== userId && conv.sellerId !== userId) {
    throw new ChatError("FORBIDDEN", "Bạn không có quyền truy cập cuộc trò chuyện này.", 403);
  }

  const beforeId = options?.before?.trim() || undefined;
  const defaultLimit = beforeId ? 50 : 150;
  const requestedLimit =
    typeof options?.limit === "number" && Number.isFinite(options.limit) && options.limit >= 1
      ? Math.min(Math.floor(options.limit), 150)
      : defaultLimit;

  let rawMessages: Array<{
    id: string;
    conversationId: string;
    senderId: string;
    content: string;
    isRead: boolean;
    createdAt: Date;
    listing: {
      id: string;
      title: string;
      price: number;
      imagesJson: string | null;
    } | null;
  }> = [];

  if (beforeId) {
    // Kiểm tra cursor thuộc đúng hội thoại trước khi phân trang để tránh lỗi P2025
    const cursorMsg = await prisma.message.findFirst({
      where: { id: beforeId, conversationId: conv.id },
      select: { id: true },
    });
    if (cursorMsg) {
      rawMessages = await prisma.message.findMany({
        where: { conversationId: conv.id },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        cursor: { id: cursorMsg.id },
        skip: 1,
        take: requestedLimit + 1,
        select: MESSAGE_SELECT,
      });
    }
  } else {
    rawMessages = await prisma.message.findMany({
      where: { conversationId: conv.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: requestedLimit + 1,
      select: MESSAGE_SELECT,
    });
  }

  const hasMore = rawMessages.length > requestedLimit;
  const sliced = hasMore ? rawMessages.slice(0, requestedLimit) : rawMessages;
  const messages: ChatMessageItem[] = [...sliced].reverse().map(serializeMessage);
  const nextCursor = hasMore && messages.length > 0 ? messages[0].id : null;

  const other = conv.buyerId === userId ? conv.seller : conv.buyer;

  return {
    conversation: {
      id: conv.id,
      listingId: conv.listingId,
      buyerId: conv.buyerId,
      sellerId: conv.sellerId,
      lastMessageAt: conv.lastMessageAt.toISOString(),
      createdAt: conv.createdAt.toISOString(),
      listing: {
        id: conv.listing.id,
        title: conv.listing.title,
        price: conv.listing.price,
        thumbnail: extractFirstImage(conv.listing.imagesJson),
        status: conv.listing.status,
        sellerId: conv.listing.sellerId,
      },
      otherUser: {
        id: other.id,
        fullName: other.fullName,
        avatarUrl: other.avatarUrl,
        city: other.city,
        phone: other.phone,
      },
    },
    messages,
    hasMore,
    nextCursor,
  };
}

/** Gửi tin nhắn mới (có thể đính kèm thẻ sản phẩm đang tư vấn `attachedListingId`). */
export async function sendMessage(
  userId: string,
  conversationId: string,
  content: string,
  attachedListingId?: string,
): Promise<ChatMessageItem> {
  const conv = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: {
      id: true,
      buyerId: true,
      sellerId: true,
      listing: { select: { title: true } },
    },
  });

  if (!conv) {
    throw new ChatError("NOT_FOUND", "Không tìm thấy cuộc trò chuyện.", 404);
  }
  if (conv.buyerId !== userId && conv.sellerId !== userId) {
    throw new ChatError("FORBIDDEN", "Bạn không có quyền gửi tin nhắn trong hội thoại này.", 403);
  }

  let validAttachedListing: { id: string; title: string } | null = null;
  if (attachedListingId) {
    const found = await prisma.listing.findUnique({
      where: { id: attachedListingId },
      select: { id: true, title: true, status: true, sellerId: true },
    });
    if (!found) {
      throw new ChatError("NOT_FOUND", "Tin đăng đính kèm không tồn tại.", 404);
    }
    if (found.sellerId !== conv.buyerId && found.sellerId !== conv.sellerId) {
      throw new ChatError(
        "FORBIDDEN",
        "Tin đăng đính kèm phải thuộc một trong hai thành viên cuộc trò chuyện.",
        403,
      );
    }
    if (found.status !== LISTING_STATUS.ACTIVE) {
      throw new ChatError(
        "CONFLICT",
        "Chỉ có thể đính kèm tin đăng đang ở trạng thái mở bán.",
        409,
      );
    }
    validAttachedListing = { id: found.id, title: found.title };
  }

  const recipientId = conv.buyerId === userId ? conv.sellerId : conv.buyerId;
  const [sender, recipient] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { fullName: true, role: true, status: true },
    }),
    prisma.user.findUnique({
      where: { id: recipientId },
      select: { status: true, role: true },
    }),
  ]);

  if (!sender || sender.status !== USER_STATUS.ACTIVE) {
    throw new ChatError("FORBIDDEN", "Tài khoản không ở trạng thái hoạt động.", 403);
  }
  if (sender.role === ROLES.ADMIN) {
    throw new ChatError(
      "FORBIDDEN",
      "Tài khoản Quản trị viên không tham gia trò chuyện mua bán.",
      403,
    );
  }
  if (
    !recipient ||
    recipient.status !== USER_STATUS.ACTIVE ||
    recipient.role === ROLES.ADMIN
  ) {
    throw new ChatError(
      "FORBIDDEN",
      "Tài khoản đối tác hiện không khả dụng để nhận tin nhắn.",
      403,
    );
  }

  const created = await prisma.$transaction(async (tx) => {
    const now = new Date();
    const message = await tx.message.create({
      data: {
        conversationId: conv.id,
        senderId: userId,
        listingId: validAttachedListing?.id ?? null,
        content,
      },
      select: MESSAGE_SELECT,
    });

    await tx.conversation.update({
      where: { id: conv.id },
      data: {
        lastMessageAt: now,
        ...(validAttachedListing ? { listingId: validAttachedListing.id } : {}),
      },
      select: { id: true },
    });

    // Đánh dấu các tin nhắn cũ từ đối tác và thông báo chat của bản thân là đã đọc khi phản hồi
    await tx.message.updateMany({
      where: {
        conversationId: conv.id,
        senderId: { not: userId },
        isRead: false,
      },
      data: { isRead: true },
    });

    const chatLink = `/chat?id=${conv.id}`;
    await tx.notification.updateMany({
      where: {
        userId,
        type: NOTIFICATION_TYPE.NEW_CHAT_MESSAGE,
        link: chatLink,
        isRead: false,
      },
      data: { isRead: true },
    });
    const existingUnread = await tx.notification.findFirst({
      where: {
        userId: recipientId,
        type: NOTIFICATION_TYPE.NEW_CHAT_MESSAGE,
        link: chatLink,
        isRead: false,
      },
      select: { id: true },
    });

    const contextTitle = validAttachedListing?.title ?? conv.listing.title;
    const notifTitle = `Tin nhắn mới từ ${sender?.fullName ?? "đối tác"}`;
    const notifMessage = `"${contextTitle}": ${content.slice(0, 80)}`;
    if (existingUnread) {
      await tx.notification.update({
        where: { id: existingUnread.id },
        data: {
          title: notifTitle,
          message: notifMessage,
          createdAt: now,
        },
        select: { id: true },
      });
    } else {
      await createNotification(
        {
          userId: recipientId,
          type: NOTIFICATION_TYPE.NEW_CHAT_MESSAGE,
          title: notifTitle,
          message: notifMessage,
          link: chatLink,
        },
        tx,
      );
    }

    return message;
  });

  return serializeMessage(created);
}

/** Đánh dấu tất cả tin nhắn từ đối tác trong cuộc trò chuyện (và thông báo chat tương ứng) là đã đọc. */
export async function markConversationRead(userId: string, conversationId: string) {
  const conv = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: { id: true, buyerId: true, sellerId: true },
  });

  if (!conv) {
    throw new ChatError("NOT_FOUND", "Không tìm thấy cuộc trò chuyện.", 404);
  }
  if (conv.buyerId !== userId && conv.sellerId !== userId) {
    throw new ChatError("FORBIDDEN", "Bạn không có quyền cập nhật hội thoại này.", 403);
  }

  const chatLink = `/chat?id=${conv.id}`;
  const [updated] = await prisma.$transaction([
    prisma.message.updateMany({
      where: {
        conversationId: conv.id,
        senderId: { not: userId },
        isRead: false,
      },
      data: { isRead: true },
    }),
    prisma.notification.updateMany({
      where: {
        userId,
        type: NOTIFICATION_TYPE.NEW_CHAT_MESSAGE,
        link: chatLink,
        isRead: false,
      },
      data: { isRead: true },
    }),
  ]);

  return { updatedCount: updated.count };
}
