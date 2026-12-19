import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { AUTH_COOKIE_NAME, createSessionToken } from "@/lib/auth";
import { CONDITION, LISTING_STATUS, ROLES, USER_STATUS } from "@/lib/constants";
import {
  GET as listConversationsRoute,
  POST as createConversationRoute,
} from "@/app/api/conversations/route";
import {
  GET as getMessagesRoute,
  POST as sendMessageRoute,
} from "@/app/api/conversations/[id]/messages/route";
import { PATCH as markReadRoute } from "@/app/api/conversations/[id]/read/route";

const suffix = randomUUID();
const previousSecret = process.env.JWT_SECRET;
const userIds: string[] = [];
let buyerId: string;
let sellerId: string;
let outsiderId: string;
let adminId: string;
let lockedSellerId: string;
let categoryId: string;
let listingId: string;
let secondListingId: string;
let pendingListingId: string;
let lockedSellerListingId: string;
let outsiderListingId: string;
let conversationId: string;

function sessionCookie(userId: string) {
  return `${AUTH_COOKIE_NAME}=${createSessionToken(userId)}`;
}

function makeRequest(
  path: string,
  method = "GET",
  body?: unknown,
  cookie?: string,
) {
  return new NextRequest(`http://localhost:3000${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Origin: "http://localhost:3000",
      ...(cookie ? { Cookie: cookie } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

beforeAll(async () => {
  process.env.JWT_SECRET = randomUUID() + randomUUID();

  for (const label of ["buyer", "seller", "outsider"]) {
    const user = await prisma.user.create({
      data: {
        email: `chat-${label}-${suffix}@example.test`,
        fullName: `Chat ${label}`,
        passwordHash: "fixture-hash",
        role: ROLES.USER,
        status: USER_STATUS.ACTIVE,
        city: "Hà Nội",
      },
      select: { id: true },
    });
    userIds.push(user.id);
  }
  [buyerId, sellerId, outsiderId] = userIds;

  adminId = (
    await prisma.user.create({
      data: {
        email: `chat-admin-${suffix}@example.test`,
        fullName: "Chat Admin",
        passwordHash: "fixture-hash",
        role: ROLES.ADMIN,
        status: USER_STATUS.ACTIVE,
      },
      select: { id: true },
    })
  ).id;
  userIds.push(adminId);

  lockedSellerId = (
    await prisma.user.create({
      data: {
        email: `chat-locked-${suffix}@example.test`,
        fullName: "Chat Locked Seller",
        passwordHash: "fixture-hash",
        role: ROLES.USER,
        status: USER_STATUS.LOCKED,
      },
      select: { id: true },
    })
  ).id;
  userIds.push(lockedSellerId);

  categoryId = (
    await prisma.category.create({
      data: {
        name: "Danh mục kiểm thử Chat",
        slug: `chat-cat-${suffix}`,
      },
      select: { id: true },
    })
  ).id;

  listingId = (
    await prisma.listing.create({
      data: {
        sellerId,
        categoryId,
        title: "iPhone 14 Pro kiểm thử Chat",
        description: "Mô tả kiểm thử cho tính năng nhắn tin trực tiếp.",
        price: 15_000_000,
        condition: CONDITION.LIKE_NEW,
        status: LISTING_STATUS.ACTIVE,
      },
      select: { id: true },
    })
  ).id;

  secondListingId = (
    await prisma.listing.create({
      data: {
        sellerId,
        categoryId,
        title: "iPad Air M2 kiểm thử Chat gộp hội thoại",
        description: "Sản phẩm thứ 2 của cùng người bán để kiểm thử gộp 1 hội thoại duy nhất.",
        price: 13_500_000,
        condition: CONDITION.LIKE_NEW,
        status: LISTING_STATUS.ACTIVE,
      },
      select: { id: true },
    })
  ).id;

  pendingListingId = (
    await prisma.listing.create({
      data: {
        sellerId,
        categoryId,
        title: "Tin chờ duyệt kiểm thử Chat",
        description: "Tin chưa mở bán.",
        price: 9_000_000,
        condition: CONDITION.GOOD,
        status: LISTING_STATUS.PENDING,
      },
      select: { id: true },
    })
  ).id;

  lockedSellerListingId = (
    await prisma.listing.create({
      data: {
        sellerId: lockedSellerId,
        categoryId,
        title: "Tin của tài khoản bị khóa",
        description: "Kiểm thử chặn nhắn tin tới tài khoản bị khóa.",
        price: 8_000_000,
        condition: CONDITION.GOOD,
        status: LISTING_STATUS.ACTIVE,
      },
      select: { id: true },
    })
  ).id;

  outsiderListingId = (
    await prisma.listing.create({
      data: {
        sellerId: outsiderId,
        categoryId,
        title: "Tin của bên thứ 3 kiểm thử chống IDOR attachment",
        description: "Không thuộc người mua hay người bán trong hội thoại.",
        price: 12_000_000,
        condition: CONDITION.LIKE_NEW,
        status: LISTING_STATUS.ACTIVE,
      },
      select: { id: true },
    })
  ).id;
});

afterAll(async () => {
  await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.conversation.deleteMany({
    where: { OR: [{ buyerId: { in: userIds } }, { sellerId: { in: userIds } }] },
  });
  await prisma.listing.deleteMany({
    where: {
      id: {
        in: [
          listingId,
          secondListingId,
          pendingListingId,
          lockedSellerListingId,
          outsiderListingId,
        ],
      },
    },
  });
  await prisma.category.deleteMany({ where: { id: categoryId } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  process.env.JWT_SECRET = previousSecret;
});

describe("Chat 1-1 API (/api/conversations)", () => {
  it("từ chối khi chưa đăng nhập", async () => {
    const res = await listConversationsRoute(makeRequest("/api/conversations"));
    expect(res.status).toBe(401);
  });

  it("không cho phép tự nhắn tin với tin đăng của chính mình", async () => {
    const res = await createConversationRoute(
      makeRequest(
        "/api/conversations",
        "POST",
        { listingId, initialMessage: "Tự hỏi máy" },
        sessionCookie(sellerId),
      ),
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("gộp duy nhất 1 hội thoại giữa 2 người dùng dù hỏi 2 sản phẩm khác nhau và đính kèm sản phẩm trên tin nhắn", async () => {
    const res1 = await createConversationRoute(
      makeRequest(
        "/api/conversations",
        "POST",
        { listingId, initialMessage: "Máy iPhone này còn không bạn?" },
        sessionCookie(buyerId),
      ),
    );
    expect(res1.status).toBe(201);
    const body1 = (await res1.json()) as {
      data: {
        conversation: { id: string; listing: { id: string } };
        messages: Array<{ content: string; listing: { id: string } | null }>;
      };
    };
    conversationId = body1.data.conversation.id;
    expect(body1.data.conversation.listing.id).toBe(listingId);
    expect(body1.data.messages).toHaveLength(1);
    expect(body1.data.messages[0].listing?.id).toBe(listingId);

    // Mở chat ở sản phẩm thứ 2 của cùng người bán -> vẫn là CÙNG conversationId duy nhất!
    const res2 = await createConversationRoute(
      makeRequest(
        "/api/conversations",
        "POST",
        { listingId: secondListingId },
        sessionCookie(buyerId),
      ),
    );
    expect(res2.status).toBe(200);
    const body2 = (await res2.json()) as {
      data: { conversation: { id: string; listing: { id: string } } };
    };
    expect(body2.data.conversation.id).toBe(conversationId);
    expect(body2.data.conversation.listing.id).toBe(secondListingId);

    // Gửi tin nhắn có đính kèm sản phẩm thứ 2
    const msgRes = await sendMessageRoute(
      makeRequest(
        `/api/conversations/${conversationId}/messages`,
        "POST",
        { content: "Cho mình hỏi thêm máy iPad này nhé", listingId: secondListingId },
        sessionCookie(buyerId),
      ),
      { params: Promise.resolve({ id: conversationId }) },
    );
    expect(msgRes.status).toBe(201);
    const msgBody = (await msgRes.json()) as {
      data: { listing: { id: string } | null };
    };
    expect(msgBody.data.listing?.id).toBe(secondListingId);

    const sellerInbox = await listConversationsRoute(
      makeRequest("/api/conversations", "GET", undefined, sessionCookie(sellerId)),
    );
    expect(sellerInbox.status).toBe(200);
    const inboxBody = (await sellerInbox.json()) as {
      data: { totalUnread: number; items: Array<{ id: string; unreadCount: number }> };
    };
    // Chỉ có đúng 1 dòng hội thoại duy nhất với người mua!
    expect(inboxBody.data.items).toHaveLength(1);
    expect(inboxBody.data.totalUnread).toBe(2);
    expect(inboxBody.data.items[0].id).toBe(conversationId);
  });

  it("chặn người ngoài đọc hoặc gửi tin nhắn vào hội thoại", async () => {
    const getRes = await getMessagesRoute(
      makeRequest(
        `/api/conversations/${conversationId}/messages`,
        "GET",
        undefined,
        sessionCookie(outsiderId),
      ),
      { params: Promise.resolve({ id: conversationId }) },
    );
    expect(getRes.status).toBe(403);

    const postRes = await sendMessageRoute(
      makeRequest(
        `/api/conversations/${conversationId}/messages`,
        "POST",
        { content: "Xen ngang" },
        sessionCookie(outsiderId),
      ),
      { params: Promise.resolve({ id: conversationId }) },
    );
    expect(postRes.status).toBe(403);
  });

  it("người bán phản hồi và đánh dấu đã đọc thành công", async () => {
    const replyRes = await sendMessageRoute(
      makeRequest(
        `/api/conversations/${conversationId}/messages`,
        "POST",
        { content: "Cả 2 máy đều còn, bạn qua xem trực tiếp nhé." },
        sessionCookie(sellerId),
      ),
      { params: Promise.resolve({ id: conversationId }) },
    );
    expect(replyRes.status).toBe(201);

    const readRes = await markReadRoute(
      makeRequest(
        `/api/conversations/${conversationId}/read`,
        "PATCH",
        {},
        sessionCookie(buyerId),
      ),
      { params: Promise.resolve({ id: conversationId }) },
    );
    expect(readRes.status).toBe(200);
    const readBody = (await readRes.json()) as { data: { updatedCount: number } };
    expect(readBody.data.updatedCount).toBe(1);

    const summaryRes = await listConversationsRoute(
      makeRequest("/api/conversations?summary=1", "GET", undefined, sessionCookie(buyerId)),
    );
    expect(summaryRes.status).toBe(200);
    const summaryBody = (await summaryRes.json()) as { data: { totalUnread: number } };
    expect(summaryBody.data.totalUnread).toBe(0);

    // Thông báo NEW_CHAT_MESSAGE của hội thoại cũng được đồng bộ đã đọc
    const unreadChatNotifs = await prisma.notification.count({
      where: {
        userId: buyerId,
        link: `/chat?id=${conversationId}`,
        isRead: false,
      },
    });
    expect(unreadChatNotifs).toBe(0);
  });

  it("chặn ADMIN mở chat, chặn tin chưa ACTIVE (409) và chặn chủ tin bị LOCKED (403)", async () => {
    const adminRes = await createConversationRoute(
      makeRequest(
        "/api/conversations",
        "POST",
        { listingId, initialMessage: "Admin hỏi mua" },
        sessionCookie(adminId),
      ),
    );
    expect(adminRes.status).toBe(403);

    const pendingRes = await createConversationRoute(
      makeRequest(
        "/api/conversations",
        "POST",
        { listingId: pendingListingId },
        sessionCookie(buyerId),
      ),
    );
    expect(pendingRes.status).toBe(409);

    const lockedRes = await createConversationRoute(
      makeRequest(
        "/api/conversations",
        "POST",
        { listingId: lockedSellerListingId },
        sessionCookie(buyerId),
      ),
    );
    expect(lockedRes.status).toBe(403);
  });

  it("trả đúng 150 tin nhắn MỚI NHẤT theo thứ tự thời gian tăng dần khi hội thoại dài hơn 150 tin", async () => {
    const baseTime = Date.now() + 60_000;
    await prisma.message.createMany({
      data: Array.from({ length: 155 }, (_, i) => ({
        conversationId,
        senderId: i % 2 === 0 ? buyerId : sellerId,
        content: `Tin dài số ${i + 1}`,
        createdAt: new Date(baseTime + i * 1000),
      })),
    });

    const getRes = await getMessagesRoute(
      makeRequest(
        `/api/conversations/${conversationId}/messages`,
        "GET",
        undefined,
        sessionCookie(buyerId),
      ),
      { params: Promise.resolve({ id: conversationId }) },
    );
    expect(getRes.status).toBe(200);
    const body = (await getRes.json()) as {
      data: { messages: Array<{ content: string }> };
    };
    expect(body.data.messages).toHaveLength(150);
    expect(body.data.messages[0].content).toBe("Tin dài số 6");
    expect(body.data.messages[149].content).toBe("Tin dài số 155");
  });

  it("chặn IDOR đính kèm tin của bên thứ 3 (403) và tin chưa ACTIVE (409) khi gửi tin nhắn", async () => {
    const outsiderRes = await sendMessageRoute(
      makeRequest(
        `/api/conversations/${conversationId}/messages`,
        "POST",
        { content: "Đính kèm tin người lạ", listingId: outsiderListingId },
        sessionCookie(buyerId),
      ),
      { params: Promise.resolve({ id: conversationId }) },
    );
    expect(outsiderRes.status).toBe(403);

    const pendingRes = await sendMessageRoute(
      makeRequest(
        `/api/conversations/${conversationId}/messages`,
        "POST",
        { content: "Đính kèm tin chờ duyệt", listingId: pendingListingId },
        sessionCookie(buyerId),
      ),
      { params: Promise.resolve({ id: conversationId }) },
    );
    expect(pendingRes.status).toBe(409);
  });

  it("hỗ trợ phân trang cursor ?before=<id>&limit=50 để tải lịch sử cũ hơn 150 tin", async () => {
    const page1Res = await getMessagesRoute(
      makeRequest(
        `/api/conversations/${conversationId}/messages?limit=50`,
        "GET",
        undefined,
        sessionCookie(buyerId),
      ),
      { params: Promise.resolve({ id: conversationId }) },
    );
    expect(page1Res.status).toBe(200);
    const page1Body = (await page1Res.json()) as {
      data: {
        messages: Array<{ id: string; content: string }>;
        hasMore: boolean;
        nextCursor: string | null;
      };
    };
    expect(page1Body.data.messages).toHaveLength(50);
    expect(page1Body.data.hasMore).toBe(true);
    expect(page1Body.data.nextCursor).toBe(page1Body.data.messages[0].id);

    const page2Res = await getMessagesRoute(
      makeRequest(
        `/api/conversations/${conversationId}/messages?before=${page1Body.data.nextCursor}&limit=50`,
        "GET",
        undefined,
        sessionCookie(buyerId),
      ),
      { params: Promise.resolve({ id: conversationId }) },
    );
    expect(page2Res.status).toBe(200);
    const page2Body = (await page2Res.json()) as {
      data: {
        messages: Array<{ id: string; content: string }>;
        hasMore: boolean;
        nextCursor: string | null;
      };
    };
    expect(page2Body.data.messages).toHaveLength(50);
    expect(page2Body.data.hasMore).toBe(true);
    // Không trùng lặp giữa trang 1 và trang 2
    const page1Ids = new Set(page1Body.data.messages.map((m) => m.id));
    for (const msg of page2Body.data.messages) {
      expect(page1Ids.has(msg.id)).toBe(false);
    }
  });
});
