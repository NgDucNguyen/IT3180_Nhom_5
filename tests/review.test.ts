import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { AUTH_COOKIE_NAME, createSessionToken } from "@/lib/auth";
import {
  CONDITION,
  LISTING_STATUS,
  ROLES,
  TRANSACTION_STATUS,
  TRANSACTION_TYPE,
  USER_STATUS,
} from "@/lib/constants";
import { GET as getReviewsRoute, POST as createReviewRoute } from "@/app/api/reviews/route";

const suffix = randomUUID();
const previousSecret = process.env.JWT_SECRET;
const userIds: string[] = [];
let buyerId: string;
let sellerId: string;
let outsiderId: string;
let categoryId: string;
let listingId: string;
let completedTxId: string;
let completedExchangeTxId: string;
let inProgressTxId: string;

function sessionCookie(userId: string) {
  return `${AUTH_COOKIE_NAME}=${createSessionToken(userId)}`;
}

function makeRequest(path: string, method = "GET", body?: unknown, cookie?: string) {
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
        email: `review-${label}-${suffix}@example.test`,
        fullName: `Review ${label}`,
        passwordHash: "fixture-hash",
        role: ROLES.USER,
        status: USER_STATUS.ACTIVE,
      },
      select: { id: true },
    });
    userIds.push(user.id);
  }
  [buyerId, sellerId, outsiderId] = userIds;

  categoryId = (
    await prisma.category.create({
      data: {
        name: "Danh mục kiểm thử Review",
        slug: `review-cat-${suffix}`,
      },
      select: { id: true },
    })
  ).id;

  listingId = (
    await prisma.listing.create({
      data: {
        sellerId,
        categoryId,
        title: "MacBook Pro M2 kiểm thử Review",
        description: "Mô tả kiểm thử cho tính năng đánh giá sao.",
        price: 29_000_000,
        condition: CONDITION.LIKE_NEW,
        status: LISTING_STATUS.SOLD,
      },
      select: { id: true },
    })
  ).id;

  completedTxId = (
    await prisma.transaction.create({
      data: {
        type: TRANSACTION_TYPE.PURCHASE,
        listingId,
        buyerId,
        sellerId,
        buyerConfirmed: true,
        sellerConfirmed: true,
        status: TRANSACTION_STATUS.COMPLETED,
        completedAt: new Date(),
      },
      select: { id: true },
    })
  ).id;

  completedExchangeTxId = (
    await prisma.transaction.create({
      data: {
        type: TRANSACTION_TYPE.EXCHANGE,
        listingId,
        buyerId,
        sellerId,
        buyerConfirmed: true,
        sellerConfirmed: true,
        status: TRANSACTION_STATUS.COMPLETED,
        completedAt: new Date(),
      },
      select: { id: true },
    })
  ).id;

  inProgressTxId = (
    await prisma.transaction.create({
      data: {
        type: TRANSACTION_TYPE.PURCHASE,
        listingId,
        buyerId,
        sellerId,
        status: TRANSACTION_STATUS.IN_PROGRESS,
      },
      select: { id: true },
    })
  ).id;
});

afterAll(async () => {
  await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.review.deleteMany({
    where: { transactionId: { in: [completedTxId, completedExchangeTxId, inProgressTxId] } },
  });
  await prisma.transaction.deleteMany({
    where: { id: { in: [completedTxId, completedExchangeTxId, inProgressTxId] } },
  });
  await prisma.listing.deleteMany({ where: { id: listingId } });
  await prisma.category.deleteMany({ where: { id: categoryId } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  process.env.JWT_SECRET = previousSecret;
});

describe("Review API (/api/reviews)", () => {
  it("từ chối đánh giá giao dịch chưa hoàn tất", async () => {
    const res = await createReviewRoute(
      makeRequest(
        "/api/reviews",
        "POST",
        { transactionId: inProgressTxId, rating: 5, tags: ["Đúng mô tả"] },
        sessionCookie(buyerId),
      ),
    );
    expect(res.status).toBe(409);
  });

  it("từ chối người ngoài giao dịch gửi đánh giá", async () => {
    const res = await createReviewRoute(
      makeRequest(
        "/api/reviews",
        "POST",
        { transactionId: completedTxId, rating: 5 },
        sessionCookie(outsiderId),
      ),
    );
    expect(res.status).toBe(403);
  });

  it("từ chối số sao ngoài khoảng 1..5", async () => {
    const res = await createReviewRoute(
      makeRequest(
        "/api/reviews",
        "POST",
        { transactionId: completedTxId, rating: 6 },
        sessionCookie(buyerId),
      ),
    );
    expect(res.status).toBe(400);
  });

  it("người mua đánh giá thành công, chặn gửi trùng, và GET trả đúng thống kê", async () => {
    const createRes = await createReviewRoute(
      makeRequest(
        "/api/reviews",
        "POST",
        {
          transactionId: completedTxId,
          rating: 5,
          tags: ["Đúng mô tả", "Giao tiếp thân thiện"],
          comment: "Giao dịch suôn sẻ, máy đẹp.",
        },
        sessionCookie(buyerId),
      ),
    );
    expect(createRes.status).toBe(201);

    const dupRes = await createReviewRoute(
      makeRequest(
        "/api/reviews",
        "POST",
        { transactionId: completedTxId, rating: 4 },
        sessionCookie(buyerId),
      ),
    );
    expect(dupRes.status).toBe(409);

    const listRes = await getReviewsRoute(
      makeRequest(`/api/reviews?userId=${sellerId}`),
    );
    expect(listRes.status).toBe(200);
    const body = (await listRes.json()) as {
      data: {
        averageRating: number;
        totalCount: number;
        items: Array<{ rating: number; tags: string[] }>;
      };
    };
    expect(body.data.averageRating).toBe(5);
    expect(body.data.totalCount).toBe(1);
    expect(body.data.items[0].tags).toContain("Đúng mô tả");
  });

  it("gắn đúng transactionType = EXCHANGE và tính điểm trung bình chuẩn qua aggregate", async () => {
    const createRes = await createReviewRoute(
      makeRequest(
        "/api/reviews",
        "POST",
        {
          transactionId: completedExchangeTxId,
          rating: 3,
          tags: ["Đúng hẹn"],
          comment: "Trao đổi ổn, hẹn hơi muộn một chút.",
        },
        sessionCookie(buyerId),
      ),
    );
    expect(createRes.status).toBe(201);

    const listRes = await getReviewsRoute(
      makeRequest(`/api/reviews?userId=${sellerId}`),
    );
    expect(listRes.status).toBe(200);
    const body = (await listRes.json()) as {
      data: {
        averageRating: number;
        totalCount: number;
        items: Array<{ rating: number; transactionType: string }>;
      };
    };
    expect(body.data.totalCount).toBe(2);
    expect(body.data.averageRating).toBe(4);
    expect(body.data.items.some((item) => item.transactionType === "EXCHANGE")).toBe(true);
  });
});
