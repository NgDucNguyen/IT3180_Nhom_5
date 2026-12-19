import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/purchase-requests/route";
import { PATCH } from "@/app/api/purchase-requests/[id]/cancel/route";
import { AUTH_COOKIE_NAME, createSessionToken } from "@/lib/auth";
import {
  CONDITION, LISTING_STATUS, NOTIFICATION_TYPE, PURCHASE_REQUEST_STATUS, ROLES, USER_STATUS,
  type PurchaseRequestStatus,
} from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import * as notifications from "@/lib/notifications";
import { createPurchaseRequest, cancelPurchaseRequest, getBuyerPurchaseRequests, listPurchaseRequests } from "@/features/purchase/service";
import { isLowPurchaseOffer, PURCHASE_REQUEST_TTL_MS, PURCHASE_NOTIFICATION_WINDOW_MS } from "@/features/purchase/policy";
import { acceptPurchaseRequest } from "@/features/transaction/service";

const suffix = randomUUID();
const previousSecret = process.env.JWT_SECRET;
const userIds: string[] = [];
let buyerId: string;
let sellerId: string;
let otherBuyerId: string;
let lockedId: string;
let categoryId: string;
let listingId: string;
const listedPrice = 8_500_000;

function request(method: string, path = "", body?: unknown, userId: string | null = buyerId,
  headers: Record<string, string> = {}) {
  return new NextRequest(`http://localhost:3000/api/purchase-requests${path}`, {
    method,
    headers: {
      "Content-Type": "application/json", Origin: "http://localhost:3000",
      ...(userId ? { Cookie: `${AUTH_COOKIE_NAME}=${createSessionToken(userId)}` } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

function cancel(id: string, userId: string | null = buyerId, headers: Record<string, string> = {}) {
  return PATCH(request("PATCH", `/${id}/cancel`, undefined, userId, headers), {
    params: Promise.resolve({ id }),
  });
}

async function expectError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  expect(await response.json()).toMatchObject({ error: { code, message: expect.any(String) } });
  expect(response.headers.get("cache-control")).toBe("no-store");
}

async function fixture(status: PurchaseRequestStatus = PURCHASE_REQUEST_STATUS.PENDING,
  owner = buyerId, createdAt = new Date()) {
  return prisma.purchaseRequest.create({
    data: { listingId, buyerId: owner, offeredPrice: listedPrice, status, createdAt },
    select: { id: true, status: true },
  });
}

beforeAll(async () => {
  process.env.JWT_SECRET = randomUUID() + randomUUID();
  for (const label of ["buyer", "seller", "other", "locked"]) {
    const user = await prisma.user.create({
      data: {
        email: `tv5-s2-${label}-${suffix}@example.test`, fullName: `TV5 ${label}`,
        passwordHash: "fixture-not-for-login",
        role: label === "seller" ? ROLES.SELLER : ROLES.USER,
        status: label === "locked" ? USER_STATUS.LOCKED : USER_STATUS.ACTIVE,
      },
      select: { id: true },
    });
    userIds.push(user.id);
  }
  [buyerId, sellerId, otherBuyerId, lockedId] = userIds;
  categoryId = (await prisma.category.create({
    data: { name: "TV5 Sprint 2 fixture", slug: `tv5-s2-${suffix}` }, select: { id: true },
  })).id;
  listingId = (await prisma.listing.create({
    data: {
      sellerId, categoryId, title: "Thiết bị kiểm thử TV5", description: "Fixture riêng TV5",
      price: listedPrice, condition: CONDITION.GOOD, status: LISTING_STATUS.ACTIVE,
    },
    select: { id: true },
  })).id;
}, 20_000);

beforeEach(async () => {
  // Chỉ xóa yêu cầu trên listing fixture của TV5; không đụng dữ liệu seed.
  await prisma.transaction.deleteMany({ where: { listingId } });
  await prisma.purchaseRequest.deleteMany({ where: { listingId } });
  await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.listing.update({ where: { id: listingId }, data: { status: LISTING_STATUS.ACTIVE }, select: { id: true } });
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  try {
    if (listingId) {
      await prisma.transaction.deleteMany({ where: { listingId } });
      await prisma.purchaseRequest.deleteMany({ where: { listingId } });
      await prisma.listing.deleteMany({ where: { id: listingId } });
    }
    await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    if (categoryId) await prisma.category.deleteMany({ where: { id: categoryId } });
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});

describe.sequential("F05 — Thông báo yêu cầu mua Sprint 3", () => {
  it("TV5-04: received không lặp hoặc bỏ sót khi trùng createdAt, không nhận tin của người bán khác", async () => {
    const createdAt = new Date();
    const entries = await Promise.all([
      fixture(PURCHASE_REQUEST_STATUS.PENDING, buyerId, createdAt),
      fixture(PURCHASE_REQUEST_STATUS.PENDING, otherBuyerId, createdAt),
    ]);
    const foreignListing = await prisma.listing.create({ data: {
      sellerId: otherBuyerId, categoryId, title: "Tin ngoài hộp nhận", description: "Fixture phân quyền TV5",
      price: listedPrice, condition: CONDITION.GOOD, status: LISTING_STATUS.ACTIVE,
    }, select: { id: true } });
    try {
      const foreign = await prisma.purchaseRequest.create({ data: {
        listingId: foreignListing.id, buyerId, offeredPrice: listedPrice,
        status: PURCHASE_REQUEST_STATUS.PENDING, createdAt,
      }, select: { id: true } });
      const ids: string[] = [];
      for (const page of [1, 2]) {
        const response = await GET(request("GET", `?box=received&limit=1&page=${page}`, undefined, sellerId));
        expect(response.status).toBe(200);
        expect(response.headers.get("cache-control")).toBe("no-store");
        const { data } = await response.json();
        expect(Object.keys(data).sort()).toEqual(["items", "limit", "page", "total"]);
        expect(data).toMatchObject({ total: 2, page, limit: 1 });
        expect(data.items).toHaveLength(1);
        ids.push(data.items[0].id);
      }
      expect(ids).toEqual(entries.map(entry => entry.id).sort().reverse());
      expect(ids).not.toContain(foreign.id);
      await expectError(await GET(request("GET", "?box=unknown", undefined, sellerId)), 400, "VALIDATION_ERROR");
      await expectError(await GET(request("GET", "?box=received", undefined, lockedId)), 403, "FORBIDDEN");
    } finally {
      await prisma.purchaseRequest.deleteMany({ where: { listingId: foreignListing.id } });
      await prisma.listing.delete({ where: { id: foreignListing.id } });
    }
  });

  it("TV5-04: danh sách sent và Server Component cũng che phone của PENDING/REJECTED", async () => {
    const phone = "0907654321";
    await prisma.user.update({ where: { id: buyerId }, data: { phone } });
    try {
      await fixture(PURCHASE_REQUEST_STATUS.PENDING);
      await fixture(PURCHASE_REQUEST_STATUS.REJECTED);
      const response = await GET(request("GET", "?box=sent"));
      expect(response.status).toBe(200);
      const { data } = await response.json();
      expect(data.total).toBe(2);
      expect(data.items.every((item: { buyer: { phone: string | null } }) => item.buyer.phone === null)).toBe(true);
      expect(JSON.stringify(data)).not.toContain(phone);
      expect(JSON.stringify(data)).not.toContain("passwordHash");
      const server = await getBuyerPurchaseRequests(buyerId, { page: 1, limit: 20, skip: 0 });
      expect(server.total).toBe(2);
      expect(server.items.every(item => item.buyer.phone === null)).toBe(true);
    } finally {
      await prisma.user.update({ where: { id: buyerId }, data: { phone: null } });
    }
  });

  it("TV5-01: received lọc, phân trang ổn định và chỉ trả yêu cầu trên tin của người bán hiện tại", async () => {
    const oldest = await fixture(PURCHASE_REQUEST_STATUS.PENDING, buyerId, new Date(Date.now() - 2000));
    const newest = await fixture(PURCHASE_REQUEST_STATUS.PENDING, otherBuyerId);
    await fixture(PURCHASE_REQUEST_STATUS.REJECTED);
    const first = await (await GET(request("GET", "?box=received&status=PENDING&page=1&limit=1", undefined, sellerId))).json();
    expect(first.data).toMatchObject({ page: 1, limit: 1, total: 2 });
    expect(first.data.items).toHaveLength(1);
    expect(first.data.items[0].id).toBe(newest.id);
    const second = await (await GET(request("GET", "?box=received&status=PENDING&page=2&limit=1", undefined, sellerId))).json();
    expect(second.data.items[0].id).toBe(oldest.id);
    const empty = await (await GET(request("GET", "?box=received&page=3&limit=1&status=PENDING", undefined, sellerId))).json();
    expect(empty.data).toMatchObject({ items: [], total: 2, page: 3 });
    const outsider = await (await GET(request("GET", `?box=received&sellerId=${sellerId}`, undefined, otherBuyerId))).json();
    expect(outsider.data).toMatchObject({ items: [], total: 0 });
  });

  it("TV5-01: không lộ phone của yêu cầu PENDING/REJECTED qua API hoặc danh sách server", async () => {
    await prisma.user.update({ where: { id: buyerId }, data: { phone: "0901234567" } });
    try {
      const pending = await fixture();
      const rejected = await fixture(PURCHASE_REQUEST_STATUS.REJECTED);
      const accepted = await fixture(PURCHASE_REQUEST_STATUS.ACCEPTED);
      const response = await GET(request("GET", "?box=received", undefined, sellerId));
      const body = await response.json();
      for (const id of [pending.id, rejected.id]) {
        expect(body.data.items.find((item: { id: string }) => item.id === id).buyer.phone).toBeNull();
      }
      expect(body.data.items.find((item: { id: string }) => item.id === accepted.id).buyer.phone).toBe("0901234567");
      const serverItems = await listPurchaseRequests(sellerId, "received");
      expect(serverItems.find(item => item.id === pending.id)?.buyer.phone).toBeNull();
      await prisma.purchaseRequest.deleteMany({ where: { listingId } });
      const created = await POST(request("POST", "", { listingId, offeredPrice: 0 }));
      expect(created.status).toBe(201);
      expect(JSON.stringify(await created.json())).not.toContain("0901234567");
    } finally {
      await prisma.user.update({ where: { id: buyerId }, data: { phone: null } });
    }
  });

  it("TV5-01: chặn người bán LOCKED dù tin vẫn ACTIVE, không ghi yêu cầu hay thông báo", async () => {
    await prisma.user.update({ where: { id: sellerId }, data: { status: USER_STATUS.LOCKED } });
    try {
      await expectError(await POST(request("POST", "", { listingId, offeredPrice: 0 })), 409, "CONFLICT");
      expect(await prisma.purchaseRequest.count({ where: { listingId } })).toBe(0);
      expect(await prisma.notification.count({ where: { userId: sellerId } })).toBe(0);
    } finally {
      await prisma.user.update({ where: { id: sellerId }, data: { status: USER_STATUS.ACTIVE } });
    }
  });

  it("TC-F05-04-01-06-1 [AC-F05-04-01-06]: gửi thành công báo đúng chủ tin, gửi bị chặn không báo thêm", async () => {
    const input = { listingId, offeredPrice: 0 };
    await expectError(await POST(request("POST", "", input, sellerId)), 403, "FORBIDDEN");
    await expectError(await POST(request("POST", "", input, null)), 401, "UNAUTHENTICATED");
    await expectError(await POST(request("POST", "", { listingId, offeredPrice: -1 })), 400, "VALIDATION_ERROR");
    await prisma.listing.update({ where: { id: listingId }, data: { status: LISTING_STATUS.HIDDEN }, select: { id: true } });
    await expectError(await POST(request("POST", "", input)), 409, "CONFLICT");
    expect(await prisma.notification.count({ where: { userId: { in: userIds } } })).toBe(0);
    await prisma.listing.update({ where: { id: listingId }, data: { status: LISTING_STATUS.ACTIVE }, select: { id: true } });

    expect((await POST(request("POST", "", input))).status).toBe(201);
    await expectError(await POST(request("POST", "", input)), 409, "CONFLICT");
    const items = await prisma.notification.findMany({
      where: { userId: { in: userIds } },
      select: { userId: true, type: true, title: true, message: true, link: true, isRead: true },
    });
    expect(items).toEqual([{
      userId: sellerId, type: NOTIFICATION_TYPE.PURCHASE_REQUEST_RECEIVED,
      title: "Có yêu cầu mua mới", message: "TV5 buyer gửi yêu cầu mua Thiết bị kiểm thử TV5.",
      link: "/transactions", isRead: false,
    }]);
    expect(await prisma.purchaseRequest.count({ where: { listingId, buyerId } })).toBe(1);
  });

  it("TC-F05-04-01-07-1 [AC-F05-04-01-07]: hủy thành công báo đúng chủ tin, hủy lại không báo thêm", async () => {
    const item = await fixture();
    await expectError(await cancel(item.id, otherBuyerId), 403, "FORBIDDEN");
    expect(await prisma.notification.count({ where: { userId: { in: userIds } } })).toBe(0);
    expect((await cancel(item.id)).status).toBe(200);
    await expectError(await cancel(item.id), 409, "CONFLICT");
    const items = await prisma.notification.findMany({
      where: { userId: { in: userIds } },
      select: { userId: true, type: true, title: true, message: true, link: true, isRead: true },
    });
    expect(items).toEqual([{
      userId: sellerId, type: NOTIFICATION_TYPE.PURCHASE_REQUEST_CANCELLED,
      title: "Yêu cầu mua đã bị hủy", message: "TV5 buyer đã hủy yêu cầu mua Thiết bị kiểm thử TV5.",
      link: "/transactions", isRead: false,
    }]);
  });

  it("TC-F05-04-01-08-1 [AC-F05-04-01-08]: lỗi sau ghi thông báo hoàn tác cả yêu cầu mới và thông báo", async () => {
    const createNotification = notifications.createNotification;
    // Ghi thông báo thật rồi gây lỗi để kiểm chứng cả hai bản ghi bị rollback.
    const failure = vi.spyOn(notifications, "createNotification").mockImplementationOnce(async (input, tx) => {
      expect(tx).toBeDefined();
      await createNotification(input, tx);
      throw new Error("TV5 notification failure");
    });
    await expect(createPurchaseRequest(buyerId, { listingId, offeredPrice: 0, message: null }))
      .rejects.toThrow("TV5 notification failure");
    expect(failure).toHaveBeenCalledOnce();
    expect(await prisma.purchaseRequest.count({ where: { listingId } })).toBe(0);
    expect(await prisma.notification.count({ where: { userId: { in: userIds } } })).toBe(0);
    expect(await prisma.listing.findUnique({ where: { id: listingId }, select: { status: true } }))
      .toEqual({ status: LISTING_STATUS.ACTIVE });
  });

  it("TC-F05-04-01-08-2 [AC-F05-04-01-08]: lỗi sau ghi thông báo hoàn tác hủy về PENDING", async () => {
    const item = await fixture();
    const createNotification = notifications.createNotification;
    const failure = vi.spyOn(notifications, "createNotification").mockImplementationOnce(async (input, tx) => {
      expect(tx).toBeDefined();
      await createNotification(input, tx);
      throw new Error("TV5 notification failure");
    });
    await expect(cancelPurchaseRequest(buyerId, item.id)).rejects.toThrow("TV5 notification failure");
    expect(failure).toHaveBeenCalledOnce();
    expect(await prisma.purchaseRequest.findUnique({ where: { id: item.id }, select: { status: true } }))
      .toEqual({ status: PURCHASE_REQUEST_STATUS.PENDING });
    expect(await prisma.notification.count({ where: { userId: { in: userIds } } })).toBe(0);
    expect(await prisma.listing.findUnique({ where: { id: listingId }, select: { status: true } }))
      .toEqual({ status: LISTING_STATUS.ACTIVE });
  });
});

describe.sequential("F05 — API yêu cầu mua Sprint 2", () => {
  it("TC-F05-01-01-01-1 [AC-F05-01-01-01]: giá niêm yết/giá thương lượng, đúng buyer của phiên", async () => {
    for (const offeredPrice of [0, 7_000_000, 2_147_483_647]) {
      const response = await POST(request("POST", "", {
        listingId, offeredPrice, message: "  Muốn mua thiết bị  ",
        buyerId: otherBuyerId, status: PURCHASE_REQUEST_STATUS.ACCEPTED,
      }));
      expect(response.status).toBe(201);
      const body = await response.json();
      expect(body.data).toMatchObject({
        listingId, buyerId, status: PURCHASE_REQUEST_STATUS.PENDING,
        offeredPrice: offeredPrice === 0 ? listedPrice : offeredPrice,
        message: "Muốn mua thiết bị", transaction: null,
      });
      expect(JSON.stringify(body)).not.toContain("passwordHash");
      const stored = await prisma.purchaseRequest.findUnique({
        where: { id: body.data.id }, select: { buyerId: true, status: true, offeredPrice: true },
      });
      expect(stored).toMatchObject({ buyerId, status: PURCHASE_REQUEST_STATUS.PENDING });
      expect(await prisma.listing.findUnique({ where: { id: listingId }, select: { status: true } }))
        .toEqual({ status: LISTING_STATUS.ACTIVE });
      await prisma.purchaseRequest.deleteMany({ where: { listingId } });
    }
  });

  it("TC-F05-01-01-02-1 [AC-F05-01-01-02]: gửi lại sau CANCELLED/REJECTED, không mở lại yêu cầu cũ", async () => {
    for (const status of [PURCHASE_REQUEST_STATUS.CANCELLED, PURCHASE_REQUEST_STATUS.REJECTED]) {
      const old = await fixture(status);
      const response = await POST(request("POST", "", { listingId, offeredPrice: 0 }));
      expect(response.status).toBe(201);
      expect((await response.json()).data.id).not.toBe(old.id);
      expect(await prisma.purchaseRequest.findUnique({ where: { id: old.id }, select: { status: true } }))
        .toEqual({ status });
      await prisma.purchaseRequest.deleteMany({ where: { listingId } });
    }
  });

  it("TC-F05-01-01-02-2 [AC-F05-01-01-02]: chặn trùng PENDING và tin không ACTIVE", async () => {
    await fixture();
    await expectError(await POST(request("POST", "", { listingId, offeredPrice: 0 })), 409, "CONFLICT");
    expect(await prisma.purchaseRequest.count({ where: { listingId, buyerId } })).toBe(1);
    // Người mua khác vẫn được gửi trên cùng tin đang ACTIVE.
    expect((await POST(request("POST", "", { listingId, offeredPrice: 0 }, otherBuyerId))).status).toBe(201);
    await prisma.purchaseRequest.deleteMany({ where: { listingId } });
    for (const status of [LISTING_STATUS.IN_TRANSACTION, LISTING_STATUS.HIDDEN,
      LISTING_STATUS.PENDING, LISTING_STATUS.REJECTED, LISTING_STATUS.SOLD, LISTING_STATUS.EXCHANGED]) {
      await prisma.listing.update({ where: { id: listingId }, data: { status }, select: { id: true } });
      await expectError(await POST(request("POST", "", { listingId, offeredPrice: 0 })), 409, "CONFLICT");
    }
    expect(await prisma.purchaseRequest.count({ where: { listingId } })).toBe(0);
  });

  it("TC-F05-01-01-03-1 [AC-F05-01-01-03]: chặn tự mua, Guest, LOCKED và cross-origin", async () => {
    const input = { listingId, offeredPrice: 0 };
    await expectError(await POST(request("POST", "", input, sellerId)), 403, "FORBIDDEN");
    await expectError(await POST(request("POST", "", input, null)), 401, "UNAUTHENTICATED");
    await expectError(await POST(request("POST", "", input, lockedId)), 403, "FORBIDDEN");
    await expectError(await POST(request("POST", "", input, buyerId, { Origin: "https://other.example" })), 403, "FORBIDDEN");
    expect(await prisma.purchaseRequest.count({ where: { listingId } })).toBe(0);
  });

  it("TC-F05-01-01-03-2 [AC-F05-01-01-03]: giá/JSON/message sai trả 400, tin không tồn tại trả 404", async () => {
    for (const offeredPrice of [-1, 1.5, 2_147_483_648, "100", true, null, [], {}]) {
      await expectError(await POST(request("POST", "", { listingId, offeredPrice })), 400, "VALIDATION_ERROR");
    }
    for (const body of [null, [], {}, { listingId, offeredPrice: 0, message: 123 },
      { listingId, offeredPrice: 0, message: "a".repeat(501) }, { listingId: " ", offeredPrice: 0 }]) {
      await expectError(await POST(request("POST", "", body)), 400, "VALIDATION_ERROR");
    }
    const invalidJson = request("POST", "", {});
    const malformed = new NextRequest(invalidJson.url, { method: "POST", headers: invalidJson.headers, body: "{" });
    await expectError(await POST(malformed), 400, "VALIDATION_ERROR");
    await expectError(await POST(request("POST", "", { listingId: `missing-${suffix}`, offeredPrice: 0 })), 404, "NOT_FOUND");
    expect(await prisma.purchaseRequest.count({ where: { listingId } })).toBe(0);
    const boundary = await POST(request("POST", "", { listingId, offeredPrice: 0, message: "a".repeat(500) }));
    expect(boundary.status).toBe(201);
  });

  it("TC-F05-02-01-01-1 [AC-F05-02-01-01]: chỉ yêu cầu của phiên, lọc trạng thái, phân trang và select an toàn", async () => {
    const oldest = await fixture(PURCHASE_REQUEST_STATUS.PENDING, buyerId, new Date(Date.now() - 3000));
    const newest = await fixture(PURCHASE_REQUEST_STATUS.PENDING, buyerId, new Date(Date.now() - 1000));
    await fixture(PURCHASE_REQUEST_STATUS.CANCELLED, buyerId, new Date(Date.now() - 2000));
    await fixture(PURCHASE_REQUEST_STATUS.PENDING, otherBuyerId);
    const first = await GET(request("GET", `?status=PENDING&page=1&limit=1&buyerId=${otherBuyerId}`));
    expect(first.status).toBe(200);
    const body = await first.json();
    expect(body.data).toMatchObject({ page: 1, limit: 1, total: 2 });
    expect(body.data.items).toHaveLength(1);
    expect(body.data.items[0]).toMatchObject({ id: newest.id, buyerId, listing: { id: listingId, seller: { id: sellerId } } });
    expect(JSON.stringify(body)).not.toContain("passwordHash");
    const second = await (await GET(request("GET", "?status=PENDING&page=2&limit=1"))).json();
    expect(second.data.items[0].id).toBe(oldest.id);
    const all = await (await GET(request("GET"))).json();
    expect(all.data).toMatchObject({ total: 3, page: 1, limit: 20 });
    expect(all.data.items.map((item: { buyerId: string }) => item.buyerId)).toEqual([buyerId, buyerId, buyerId]);
    const empty = await (await GET(request("GET", "?status=ACCEPTED&page=2&limit=1"))).json();
    expect(empty.data).toMatchObject({ items: [], total: 0, page: 2, limit: 1 });
    const normalized = await (await GET(request("GET", "?page=0.5&limit=0.5"))).json();
    expect(normalized.data).toMatchObject({ total: 3, page: 1, limit: 20 });
    const received = await (await GET(request("GET", "?box=received", undefined, sellerId))).json();
    expect(received.data).toMatchObject({ total: 4, page: 1, limit: 20 });
    expect(received.data.items).toHaveLength(4);
  });

  it("TC-F05-02-01-02-1 [AC-F05-02-01-02]: Guest/LOCKED bị chặn và status lọc sai trả 400", async () => {
    await expectError(await GET(request("GET", "", undefined, null)), 401, "UNAUTHENTICATED");
    await expectError(await GET(request("GET", "", undefined, lockedId)), 403, "FORBIDDEN");
    await expectError(await GET(request("GET", "?status=INVALID")), 400, "VALIDATION_ERROR");
  });

  it("TC-F05-03-01-01-1 [AC-F05-03-01-01]: chủ yêu cầu hủy PENDING, không đổi listing", async () => {
    const pending = await fixture();
    const response = await cancel(pending.id);
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({ id: pending.id, status: PURCHASE_REQUEST_STATUS.CANCELLED });
    expect(await prisma.purchaseRequest.findUnique({ where: { id: pending.id }, select: { status: true } }))
      .toEqual({ status: PURCHASE_REQUEST_STATUS.CANCELLED });
    expect(await prisma.listing.findUnique({ where: { id: listingId }, select: { status: true } }))
      .toEqual({ status: LISTING_STATUS.ACTIVE });
  });

  it("TC-F05-03-01-02-1 [AC-F05-03-01-02]: chặn hủy trạng thái cuối, sai chủ, không tồn tại và cross-origin", async () => {
    for (const status of [PURCHASE_REQUEST_STATUS.ACCEPTED, PURCHASE_REQUEST_STATUS.REJECTED, PURCHASE_REQUEST_STATUS.CANCELLED]) {
      const item = await fixture(status);
      await expectError(await cancel(item.id), 409, "CONFLICT");
      expect(await prisma.purchaseRequest.findUnique({ where: { id: item.id }, select: { status: true } })).toEqual({ status });
    }
    const pending = await fixture();
    await expectError(await cancel(pending.id, otherBuyerId), 403, "FORBIDDEN");
    await expectError(await cancel(`missing-${suffix}`), 404, "NOT_FOUND");
    await expectError(await cancel(pending.id, null), 401, "UNAUTHENTICATED");
    await expectError(await cancel(pending.id, lockedId), 403, "FORBIDDEN");
    await expectError(await cancel(pending.id, buyerId, { Origin: "https://other.example" }), 403, "FORBIDDEN");
    expect(await prisma.purchaseRequest.findUnique({ where: { id: pending.id }, select: { status: true } }))
      .toEqual({ status: PURCHASE_REQUEST_STATUS.PENDING });
  });
});

describe.sequential("TV5 — củng cố nghiệp vụ UC-15/16", () => {
  async function expectFinalRequestUnchanged(status: PurchaseRequestStatus) {
    const item = await fixture(status, buyerId, new Date(Date.now() - PURCHASE_REQUEST_TTL_MS - 1000));
    const data = await getBuyerPurchaseRequests(buyerId, { page: 1, limit: 20, skip: 0 });
    expect(data.items.find((request) => request.id === item.id)?.status).toBe(status);
    expect(await prisma.purchaseRequest.findUnique({ where: { id: item.id }, select: { status: true } })).toEqual({ status });
    expect(await prisma.notification.count({ where: { userId: { in: userIds } } })).toBe(0);
  }

  it("TC-16.2.2-3 [AC-16.2.2]: ACCEPTED quá bảy ngày giữ nguyên sau đối soát thành công", async () => {
    await expectFinalRequestUnchanged(PURCHASE_REQUEST_STATUS.ACCEPTED);
  });
  it("TC-16.2.2-4 [AC-16.2.2]: REJECTED quá bảy ngày giữ nguyên sau đối soát thành công", async () => {
    await expectFinalRequestUnchanged(PURCHASE_REQUEST_STATUS.REJECTED);
  });
  it("TC-16.2.2-5 [AC-16.2.2]: CANCELLED quá bảy ngày không thông báo hết hạn lại", async () => {
    await expectFinalRequestUnchanged(PURCHASE_REQUEST_STATUS.CANCELLED);
  });

  it("TC-16.2.1-2 [AC-16.2.1]: biên bảy ngày chính xác từng mili giây với đồng hồ cố định", async () => {
    const now = new Date("2026-12-13T12:00:00.000Z");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(now);
    try {
      const fresh = await fixture(PURCHASE_REQUEST_STATUS.PENDING, buyerId, new Date(now.getTime() - PURCHASE_REQUEST_TTL_MS + 1));
      const exact = await fixture(PURCHASE_REQUEST_STATUS.PENDING, buyerId, new Date(now.getTime() - PURCHASE_REQUEST_TTL_MS));
      const old = await fixture(PURCHASE_REQUEST_STATUS.PENDING, buyerId, new Date(now.getTime() - PURCHASE_REQUEST_TTL_MS - 1));
      const data = await getBuyerPurchaseRequests(buyerId, { page: 1, limit: 20, skip: 0, status: PURCHASE_REQUEST_STATUS.PENDING });
      expect(data.items.map((request) => request.id)).toEqual([fresh.id]);
      const expired = await prisma.purchaseRequest.count({ where: { id: { in: [exact.id, old.id] }, status: PURCHASE_REQUEST_STATUS.CANCELLED } });
      expect(expired).toBe(2);
      expect(await prisma.notification.count({ where: { userId: { in: [buyerId, sellerId] } } })).toBe(4);
    } finally {
      vi.useRealTimers();
    }
  });

  it("TC-16.1.3-7 [AC-16.1.3]: page tràn số an toàn trả 400 trước truy vấn", async () => {
    await expectError(await GET(request("GET", "?page=1e30")), 400, "VALIDATION_ERROR");
  });

  it("TC-15.1.2-6 [AC-15.1.2]: API nhận giá 1 VND, cảnh báo không tự thành sàn giá", async () => {
    const response = await POST(request("POST", "", { listingId, offeredPrice: 1 }));
    expect(response.status).toBe(201);
    expect((await response.json()).data.offeredPrice).toBe(1);
    expect(isLowPurchaseOffer(1, listedPrice)).toBe(true);
  });

  it("TC-15.1.3-1 [AC-15.1.3]: ADMIN bị chặn ở cả API và service, không tạo thông báo", async () => {
    await prisma.user.update({ where: { id: otherBuyerId }, data: { role: ROLES.ADMIN }, select: { id: true } });
    try {
      await expectError(await POST(request("POST", "", { listingId, offeredPrice: 0 }, otherBuyerId)), 403, "FORBIDDEN");
      await expect(createPurchaseRequest(otherBuyerId, { listingId, offeredPrice: 0, message: null }))
        .rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
      expect(await prisma.purchaseRequest.count({ where: { listingId } })).toBe(0);
      expect(await prisma.notification.count({ where: { userId: sellerId } })).toBe(0);
    } finally {
      await prisma.user.update({ where: { id: otherBuyerId }, data: { role: ROLES.USER }, select: { id: true } });
    }
  });

  it("TC-15.1.5-1 [AC-15.1.5]: bấm đúp chỉ một PENDING và một thông báo, hàng đợi không kẹt sau lỗi", async () => {
    const responses = await Promise.all(Array.from({ length: 3 }, () => POST(request("POST", "", { listingId, offeredPrice: 0 }))));
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409, 409]);
    expect(await prisma.purchaseRequest.count({ where: { listingId, buyerId, status: PURCHASE_REQUEST_STATUS.PENDING } })).toBe(1);
    expect(await prisma.notification.count({ where: { userId: sellerId, type: NOTIFICATION_TYPE.PURCHASE_REQUEST_RECEIVED } })).toBe(1);
    expect((await POST(request("POST", "", { listingId, offeredPrice: 0 }, otherBuyerId))).status).toBe(201);
  });

  it("TC-15.1.2-1 [AC-15.1.2]: giá 0 theo niêm yết, cảnh báo dưới 10%, không tự áp mức sàn", () => {
    expect(isLowPurchaseOffer(0, listedPrice)).toBe(false);
    expect(isLowPurchaseOffer(1, listedPrice)).toBe(true);
    expect(isLowPurchaseOffer(listedPrice / 10 - 1, listedPrice)).toBe(true);
    expect(isLowPurchaseOffer(listedPrice / 10, listedPrice)).toBe(false);
    expect(isLowPurchaseOffer(listedPrice / 10 + 1, listedPrice)).toBe(false);
  });

  it("TC-16.2.1-1 [AC-16.2.1]: đúng mốc 7 ngày tự hủy, thông báo hai bên một lần, không đổi listing", async () => {
    const now = new Date();
    const boundary = await fixture(PURCHASE_REQUEST_STATUS.PENDING, buyerId, new Date(now.getTime() - PURCHASE_REQUEST_TTL_MS));
    const fresh = await fixture(PURCHASE_REQUEST_STATUS.PENDING, buyerId, new Date(now.getTime() - PURCHASE_REQUEST_TTL_MS + 60_000));
    const foreign = await fixture(PURCHASE_REQUEST_STATUS.PENDING, otherBuyerId, new Date(now.getTime() - PURCHASE_REQUEST_TTL_MS - 1000));
    const filters = { page: 1, limit: 20, skip: 0, status: PURCHASE_REQUEST_STATUS.PENDING };
    const data = await getBuyerPurchaseRequests(buyerId, filters);
    expect(data.items.map((item) => item.id)).toEqual([fresh.id]);
    expect(await prisma.purchaseRequest.findUnique({ where: { id: boundary.id }, select: { status: true } })).toEqual({ status: PURCHASE_REQUEST_STATUS.CANCELLED });
    expect(await prisma.purchaseRequest.findUnique({ where: { id: foreign.id }, select: { status: true } })).toEqual({ status: PURCHASE_REQUEST_STATUS.PENDING });
    await getBuyerPurchaseRequests(buyerId, filters);
    expect(await prisma.notification.count({ where: { userId: { in: [buyerId, sellerId] } } })).toBe(2);
    expect(await prisma.listing.findUnique({ where: { id: listingId }, select: { status: true } })).toEqual({ status: LISTING_STATUS.ACTIVE });
    await listPurchaseRequests(sellerId, "received");
    expect(await prisma.purchaseRequest.findUnique({ where: { id: foreign.id }, select: { status: true } })).toEqual({ status: PURCHASE_REQUEST_STATUS.CANCELLED });
  });

  it("TC-16.2.3-1 [AC-16.2.3]: lỗi thông báo hết hạn hoàn tác, yêu cầu ACCEPTED cũ không bị tự hủy", async () => {
    const old = new Date(Date.now() - PURCHASE_REQUEST_TTL_MS - 1000);
    const pending = await fixture(PURCHASE_REQUEST_STATUS.PENDING, buyerId, old);
    const accepted = await fixture(PURCHASE_REQUEST_STATUS.ACCEPTED, buyerId, old);
    vi.spyOn(notifications, "createNotification").mockRejectedValueOnce(new Error("notification unavailable"));
    await expect(getBuyerPurchaseRequests(buyerId, { page: 1, limit: 20, skip: 0 })).rejects.toThrow("notification unavailable");
    expect(await prisma.purchaseRequest.findUnique({ where: { id: pending.id }, select: { status: true } })).toEqual({ status: PURCHASE_REQUEST_STATUS.PENDING });
    expect(await prisma.purchaseRequest.findUnique({ where: { id: accepted.id }, select: { status: true } })).toEqual({ status: PURCHASE_REQUEST_STATUS.ACCEPTED });
    expect(await prisma.notification.count({ where: { userId: { in: userIds } } })).toBe(0);
  });

  it("TC-15.2.1-1 [AC-15.2.1]: gửi lại sau hết hạn tạo yêu cầu mới; spam gửi/hủy không nhân chuông", async () => {
    await fixture(PURCHASE_REQUEST_STATUS.PENDING, buyerId, new Date(Date.now() - PURCHASE_REQUEST_TTL_MS - 1000));
    for (let attempt = 0; attempt < 3; attempt++) {
      const result = await POST(request("POST", "", { listingId, offeredPrice: 0 }));
      expect(result.status).toBe(201);
      expect((await cancel((await result.json()).data.id)).status).toBe(200);
    }
    expect(await prisma.notification.count({ where: { userId: sellerId, type: NOTIFICATION_TYPE.PURCHASE_REQUEST_RECEIVED } })).toBe(1);
    // Một thông báo tự hết hạn và tối đa một thông báo hủy thủ công trong cửa sổ.
    expect(await prisma.notification.count({ where: { userId: sellerId, type: NOTIFICATION_TYPE.PURCHASE_REQUEST_CANCELLED } })).toBeLessThanOrEqual(2);
    expect(await prisma.purchaseRequest.count({ where: { listingId, status: PURCHASE_REQUEST_STATUS.PENDING } })).toBe(0);
    await prisma.purchaseRequest.updateMany({ where: { listingId }, data: {
      createdAt: new Date(Date.now() - PURCHASE_NOTIFICATION_WINDOW_MS - 1000),
      updatedAt: new Date(Date.now() - PURCHASE_NOTIFICATION_WINDOW_MS - 1000),
    } });
    expect((await POST(request("POST", "", { listingId, offeredPrice: 0 }))).status).toBe(201);
    expect(await prisma.notification.count({ where: { userId: sellerId, type: NOTIFICATION_TYPE.PURCHASE_REQUEST_RECEIVED } })).toBe(2);
  });

  it("TC-16.1.5-1 [AC-16.1.5]: hai lệnh hủy đồng thời chỉ một thành công và một thông báo", async () => {
    const pending = await fixture();
    const responses = await Promise.all([cancel(pending.id), cancel(pending.id)]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    expect(await prisma.notification.count({ where: { userId: sellerId } })).toBe(1);
  });

  it("TC-16.1.5-2 [AC-16.1.5]: người bán vừa chấp nhận, hủy từ UI cũ trả 409 và giữ giao dịch", async () => {
    const pending = await fixture();
    const transaction = await acceptPurchaseRequest(sellerId, pending.id);
    await expectError(await cancel(pending.id), 409, "CONFLICT");
    expect(await prisma.purchaseRequest.findUnique({ where: { id: pending.id }, select: { status: true } }))
      .toEqual({ status: PURCHASE_REQUEST_STATUS.ACCEPTED });
    expect(await prisma.transaction.count({ where: { id: transaction.id, purchaseRequestId: pending.id } })).toBe(1);
    expect(await prisma.listing.findUnique({ where: { id: listingId }, select: { status: true } }))
      .toEqual({ status: LISTING_STATUS.IN_TRANSACTION });
    expect(await prisma.notification.count({ where: { userId: sellerId, type: NOTIFICATION_TYPE.PURCHASE_REQUEST_CANCELLED } })).toBe(0);
  });
});
