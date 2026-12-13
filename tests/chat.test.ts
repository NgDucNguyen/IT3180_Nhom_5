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
let categoryId: string;
let listingId: string;
let secondListingId: string;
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
});

afterAll(async () => {
  await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.conversation.deleteMany({
    where: { OR: [{ buyerId: { in: userIds } }, { sellerId: { in: userIds } }] },
  });
  await prisma.listing.deleteMany({ where: { id: { in: [listingId, secondListingId] } } });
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
    expect(res2.status).toBe(201);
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
  });
});
