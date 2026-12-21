import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PATCH as adminCompleteTransactionRoute } from "@/app/api/admin/transactions/[id]/complete/route";
import { POST as acceptPurchaseRoute } from "@/app/api/purchase-requests/[id]/accept/route";
import { POST as rejectPurchaseRoute } from "@/app/api/purchase-requests/[id]/reject/route";
import { GET as getTransactionsRoute } from "@/app/api/transactions/route";
import { PATCH as cancelTransactionRoute } from "@/app/api/transactions/[id]/cancel/route";
import { PATCH as confirmTransactionRoute } from "@/app/api/transactions/[id]/confirm/route";
import { POST as disputeTransactionRoute } from "@/app/api/transactions/[id]/dispute/route";
import { POST as remindTransactionRoute } from "@/app/api/transactions/[id]/remind/route";
import { PURCHASE_REQUEST_TTL_MS } from "@/features/purchase/policy";
import {
  cancelTransactionByAdmin,
  reconcileExpiredTransactions,
} from "@/features/transaction/service";
import { AUTH_COOKIE_NAME, createSessionToken } from "@/lib/auth";
import {
  AUDIT_ACTION,
  AUDIT_TARGET_TYPE,
  CONDITION,
  EXCHANGE_OFFER_STATUS,
  LISTING_STATUS,
  NOTIFICATION_TYPE,
  PURCHASE_REQUEST_STATUS,
  ROLES,
  TRANSACTION_RESOLUTION_TYPE,
  TRANSACTION_STATUS,
  TRANSACTION_TIMEOUT_MS,
  TRANSACTION_TYPE,
  USER_STATUS,
} from "@/lib/constants";
import { prisma } from "@/lib/prisma";

const runTag = `tx-routes-${randomUUID().slice(0, 8)}`;
const previousSecret = process.env.JWT_SECRET;

let sellerId = "";
let buyerId = "";
let otherUserId = "";
let lockedBuyerId = "";
let lockedSellerId = "";
let adminId = "";
let categoryId = "";
let brandId = "";

const createdUserIds: string[] = [];
const createdListingIds: string[] = [];
const createdRequestIds: string[] = [];
const createdOfferIds: string[] = [];
const createdTransactionIds: string[] = [];

function buildRequest(
  path: string,
  method: string,
  options?: {
    userId?: string;
    origin?: string;
    rawBody?: string;
    body?: unknown;
  },
) {
  const headers = new Headers();
  headers.set("origin", options?.origin ?? "http://localhost");
  if (options?.userId) {
    headers.set(
      "cookie",
      `${AUTH_COOKIE_NAME}=${createSessionToken(options.userId)}`,
    );
  }
  let body: string | undefined;
  if (options?.rawBody !== undefined) {
    body = options.rawBody;
    headers.set("content-type", "application/json");
  } else if (options?.body !== undefined) {
    body = JSON.stringify(options.body);
    headers.set("content-type", "application/json");
  }
  return new NextRequest(`http://localhost${path}`, {
    method,
    headers,
    body,
  });
}

async function createListingFixture(ownerId: string, status: string = LISTING_STATUS.ACTIVE) {
  const listing = await prisma.listing.create({
    data: {
      sellerId: ownerId,
      categoryId,
      brandId,
      title: `Thiết bị kiểm thử ${runTag} ${randomUUID().slice(0, 6)}`,
      description: "Mô tả thiết bị phục vụ kiểm thử route handler trên SQLite thật.",
      price: 12000000,
      condition: CONDITION.LIKE_NEW,
      status,
    },
    select: { id: true },
  });
  createdListingIds.push(listing.id);
  return listing.id;
}

async function createRequestFixture(params: {
  listingId: string;
  reqBuyerId: string;
  status?: string;
  createdAt?: Date;
}) {
  const request = await prisma.purchaseRequest.create({
    data: {
      listingId: params.listingId,
      buyerId: params.reqBuyerId,
      offeredPrice: 11500000,
      message: "Kiểm thử giao dịch SQLite",
      status: params.status ?? PURCHASE_REQUEST_STATUS.PENDING,
      ...(params.createdAt ? { createdAt: params.createdAt } : {}),
    },
    select: { id: true },
  });
  createdRequestIds.push(request.id);
  return request.id;
}

async function createTransactionFixture(params: {
  listingId: string;
  txBuyerId: string;
  txSellerId: string;
  status?: string;
  buyerConfirmed?: boolean;
  sellerConfirmed?: boolean;
  createdAt?: Date;
  firstConfirmedAt?: Date | null;
}) {
  const tx = await prisma.transaction.create({
    data: {
      type: TRANSACTION_TYPE.PURCHASE,
      listingId: params.listingId,
      buyerId: params.txBuyerId,
      sellerId: params.txSellerId,
      status: params.status ?? TRANSACTION_STATUS.IN_PROGRESS,
      buyerConfirmed: params.buyerConfirmed ?? false,
      sellerConfirmed: params.sellerConfirmed ?? false,
      ...(params.createdAt ? { createdAt: params.createdAt } : {}),
      ...(params.firstConfirmedAt !== undefined
        ? { firstConfirmedAt: params.firstConfirmedAt }
        : {}),
    },
    select: { id: true },
  });
  createdTransactionIds.push(tx.id);
  return tx.id;
}

beforeAll(async () => {
  process.env.JWT_SECRET =
    process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32
      ? process.env.JWT_SECRET
      : "test-jwt-secret-for-transaction-routes-32-chars";

  const category = await prisma.category.findFirst({ select: { id: true } });
  const brand = await prisma.brand.findFirst({ select: { id: true } });
  if (!category || !brand) {
    throw new Error("Thiếu dữ liệu category/brand mẫu trong prisma/test.db");
  }
  categoryId = category.id;
  brandId = brand.id;

  const users = await Promise.all([
    prisma.user.create({
      data: {
        email: `${runTag}-seller@test.local`,
        passwordHash: "not-used-in-token-test",
        fullName: "Người bán TV6",
        role: ROLES.USER,
        status: USER_STATUS.ACTIVE,
      },
      select: { id: true },
    }),
    prisma.user.create({
      data: {
        email: `${runTag}-buyer@test.local`,
        passwordHash: "not-used-in-token-test",
        fullName: "Người mua TV6",
        role: ROLES.USER,
        status: USER_STATUS.ACTIVE,
      },
      select: { id: true },
    }),
    prisma.user.create({
      data: {
        email: `${runTag}-other@test.local`,
        passwordHash: "not-used-in-token-test",
        fullName: "Bên thứ ba TV6",
        role: ROLES.USER,
        status: USER_STATUS.ACTIVE,
      },
      select: { id: true },
    }),
    prisma.user.create({
      data: {
        email: `${runTag}-locked-buyer@test.local`,
        passwordHash: "not-used-in-token-test",
        fullName: "Người mua bị khóa",
        role: ROLES.USER,
        status: USER_STATUS.LOCKED,
      },
      select: { id: true },
    }),
    prisma.user.create({
      data: {
        email: `${runTag}-locked-seller@test.local`,
        passwordHash: "not-used-in-token-test",
        fullName: "Người bán bị khóa",
        role: ROLES.USER,
        status: USER_STATUS.LOCKED,
      },
      select: { id: true },
    }),
    prisma.user.create({
      data: {
        email: `${runTag}-admin@test.local`,
        passwordHash: "not-used-in-token-test",
        fullName: "Quản trị viên TV6",
        role: ROLES.ADMIN,
        status: USER_STATUS.ACTIVE,
      },
      select: { id: true },
    }),
  ]);

  [sellerId, buyerId, otherUserId, lockedBuyerId, lockedSellerId, adminId] =
    users.map((u) => u.id);
  createdUserIds.push(...users.map((u) => u.id));
});

afterAll(async () => {
  await prisma.adminAuditLog.deleteMany({
    where: { adminId: { in: createdUserIds } },
  });
  await prisma.notification.deleteMany({
    where: { userId: { in: createdUserIds } },
  });
  await prisma.transaction.deleteMany({
    where: {
      OR: [
        { id: { in: createdTransactionIds } },
        { buyerId: { in: createdUserIds } },
        { sellerId: { in: createdUserIds } },
      ],
    },
  });
  await prisma.exchangeOffer.deleteMany({
    where: {
      OR: [
        { id: { in: createdOfferIds } },
        { proposerId: { in: createdUserIds } },
        { receiverId: { in: createdUserIds } },
      ],
    },
  });
  await prisma.purchaseRequest.deleteMany({
    where: {
      OR: [
        { id: { in: createdRequestIds } },
        { buyerId: { in: createdUserIds } },
      ],
    },
  });
  await prisma.listing.deleteMany({
    where: { id: { in: createdListingIds } },
  });
  await prisma.user.deleteMany({
    where: { id: { in: createdUserIds } },
  });
  if (previousSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = previousSecret;
  }
});

describe("Route handler SQLite thật: reject / accept (TV6-08)", () => {
  it("reject từ chối 401 khi chưa đăng nhập và 403 khi sai Origin (CSRF)", async () => {
    const res401 = await rejectPurchaseRoute(
      buildRequest("/api/purchase-requests/fake/reject", "POST"),
      { params: Promise.resolve({ id: "fake" }) },
    );
    expect(res401.status).toBe(401);

    const resCsrf = await rejectPurchaseRoute(
      buildRequest("/api/purchase-requests/fake/reject", "POST", {
        userId: sellerId,
        origin: "https://evil.example",
      }),
      { params: Promise.resolve({ id: "fake" }) },
    );
    expect(resCsrf.status).toBe(403);
  });

  it("reject trả 404 khi không tìm thấy và 403 khi không phải chủ tin", async () => {
    const res404 = await rejectPurchaseRoute(
      buildRequest("/api/purchase-requests/not-found/reject", "POST", {
        userId: sellerId,
      }),
      { params: Promise.resolve({ id: "not-found" }) },
    );
    expect(res404.status).toBe(404);

    const listingId = await createListingFixture(sellerId);
    const requestId = await createRequestFixture({ listingId, reqBuyerId: buyerId });

    const res403 = await rejectPurchaseRoute(
      buildRequest(`/api/purchase-requests/${requestId}/reject`, "POST", {
        userId: otherUserId,
      }),
      { params: Promise.resolve({ id: requestId }) },
    );
    expect(res403.status).toBe(403);
  });

  it("reject thành công, gửi thông báo cho buyer và race song song chỉ 1 bên 200", async () => {
    const listingId = await createListingFixture(sellerId);
    const requestId = await createRequestFixture({ listingId, reqBuyerId: buyerId });

    const [r1, r2] = await Promise.all([
      rejectPurchaseRoute(
        buildRequest(`/api/purchase-requests/${requestId}/reject`, "POST", {
          userId: sellerId,
        }),
        { params: Promise.resolve({ id: requestId }) },
      ),
      rejectPurchaseRoute(
        buildRequest(`/api/purchase-requests/${requestId}/reject`, "POST", {
          userId: sellerId,
        }),
        { params: Promise.resolve({ id: requestId }) },
      ),
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const updated = await prisma.purchaseRequest.findUnique({
      where: { id: requestId },
      select: { status: true },
    });
    expect(updated?.status).toBe(PURCHASE_REQUEST_STATUS.REJECTED);

    const notifCount = await prisma.notification.count({
      where: {
        userId: buyerId,
        type: NOTIFICATION_TYPE.PURCHASE_REQUEST_REJECTED,
      },
    });
    expect(notifCount).toBeGreaterThanOrEqual(1);
  });

  it("reject yêu cầu quá hạn TTL 7 ngày trả 409 và lưu CANCELLED (không bị rollback)", async () => {
    const listingId = await createListingFixture(sellerId);
    const expiredAt = new Date(Date.now() - PURCHASE_REQUEST_TTL_MS - 60_000);
    const requestId = await createRequestFixture({
      listingId,
      reqBuyerId: buyerId,
      createdAt: expiredAt,
    });

    const res = await rejectPurchaseRoute(
      buildRequest(`/api/purchase-requests/${requestId}/reject`, "POST", {
        userId: sellerId,
      }),
      { params: Promise.resolve({ id: requestId }) },
    );
    expect(res.status).toBe(409);

    const updated = await prisma.purchaseRequest.findUnique({
      where: { id: requestId },
      select: { status: true },
    });
    expect(updated?.status).toBe(PURCHASE_REQUEST_STATUS.CANCELLED);
  });

  it("accept chặn người mua LOCKED (403) và báo đúng bên thứ 3 khi từ chối ExchangeOffer cạnh tranh", async () => {
    const listingLocked = await createListingFixture(sellerId);
    const lockedReqId = await createRequestFixture({
      listingId: listingLocked,
      reqBuyerId: lockedBuyerId,
    });
    const resLocked = await acceptPurchaseRoute(
      buildRequest(`/api/purchase-requests/${lockedReqId}/accept`, "POST", {
        userId: sellerId,
      }),
      { params: Promise.resolve({ id: lockedReqId }) },
    );
    expect(resLocked.status).toBe(403);

    // Tin của seller đem đi đề nghị đổi với otherUser -> receiverId là bên thứ 3
    const sellerListingId = await createListingFixture(sellerId);
    const otherListingId = await createListingFixture(otherUserId);
    const offer = await prisma.exchangeOffer.create({
      data: {
        proposerId: sellerId,
        receiverId: otherUserId,
        offeredListingId: sellerListingId,
        targetListingId: otherListingId,
        cashTopUp: 0,
        status: EXCHANGE_OFFER_STATUS.PENDING,
      },
      select: { id: true },
    });
    createdOfferIds.push(offer.id);

    const beforeNotifs = await prisma.notification.count({
      where: { userId: otherUserId, type: NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED },
    });
    const sellerNotifsBefore = await prisma.notification.count({
      where: { userId: sellerId, type: NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED },
    });

    const buyReqId = await createRequestFixture({
      listingId: sellerListingId,
      reqBuyerId: buyerId,
    });
    const resAccept = await acceptPurchaseRoute(
      buildRequest(`/api/purchase-requests/${buyReqId}/accept`, "POST", {
        userId: sellerId,
      }),
      { params: Promise.resolve({ id: buyReqId }) },
    );
    expect(resAccept.status).toBe(201);

    const body = (await resAccept.json()) as { data: { id: string } };
    createdTransactionIds.push(body.data.id);

    const afterNotifs = await prisma.notification.count({
      where: { userId: otherUserId, type: NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED },
    });
    const sellerNotifsAfter = await prisma.notification.count({
      where: { userId: sellerId, type: NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED },
    });
    expect(afterNotifs).toBe(beforeNotifs + 1);
    expect(sellerNotifsAfter).toBe(sellerNotifsBefore);
  });
});

describe("Route handler SQLite thật: cancel (TV6-08)", () => {
  it("cancel trả 401 chưa đăng nhập, 403 sai Origin và 403 người ngoài giao dịch", async () => {
    const res401 = await cancelTransactionRoute(
      buildRequest("/api/transactions/fake/cancel", "PATCH"),
      { params: Promise.resolve({ id: "fake" }) },
    );
    expect(res401.status).toBe(401);

    const resCsrf = await cancelTransactionRoute(
      buildRequest("/api/transactions/fake/cancel", "PATCH", {
        userId: buyerId,
        origin: "https://evil.example",
      }),
      { params: Promise.resolve({ id: "fake" }) },
    );
    expect(resCsrf.status).toBe(403);

    const listingId = await createListingFixture(sellerId, LISTING_STATUS.IN_TRANSACTION);
    const txId = await createTransactionFixture({
      listingId,
      txBuyerId: buyerId,
      txSellerId: sellerId,
    });

    const res403 = await cancelTransactionRoute(
      buildRequest(`/api/transactions/${txId}/cancel`, "PATCH", {
        userId: otherUserId,
      }),
      { params: Promise.resolve({ id: txId }) },
    );
    expect(res403.status).toBe(403);
  });

  it("cancel từ chối JSON hỏng/sai kiểu với 400 và không hủy giao dịch", async () => {
    const listingId = await createListingFixture(sellerId, LISTING_STATUS.IN_TRANSACTION);
    const txId = await createTransactionFixture({
      listingId,
      txBuyerId: buyerId,
      txSellerId: sellerId,
    });

    const resBadJson = await cancelTransactionRoute(
      buildRequest(`/api/transactions/${txId}/cancel`, "PATCH", {
        userId: buyerId,
        rawBody: "{invalid-json",
      }),
      { params: Promise.resolve({ id: txId }) },
    );
    expect(resBadJson.status).toBe(400);

    const resBadField = await cancelTransactionRoute(
      buildRequest(`/api/transactions/${txId}/cancel`, "PATCH", {
        userId: buyerId,
        body: { reason: 12345 },
      }),
      { params: Promise.resolve({ id: txId }) },
    );
    expect(resBadField.status).toBe(400);

    const stillOpen = await prisma.transaction.findUnique({
      where: { id: txId },
      select: { status: true },
    });
    expect(stillOpen?.status).toBe(TRANSACTION_STATUS.IN_PROGRESS);
  });

  it("cancel chấp nhận body rỗng 0-byte, mở lại tin về ACTIVE và race song song chỉ 1 bên 200", async () => {
    const listingId = await createListingFixture(sellerId, LISTING_STATUS.IN_TRANSACTION);
    const txId = await createTransactionFixture({
      listingId,
      txBuyerId: buyerId,
      txSellerId: sellerId,
    });

    const [r1, r2] = await Promise.all([
      cancelTransactionRoute(
        buildRequest(`/api/transactions/${txId}/cancel`, "PATCH", {
          userId: buyerId,
        }),
        { params: Promise.resolve({ id: txId }) },
      ),
      cancelTransactionRoute(
        buildRequest(`/api/transactions/${txId}/cancel`, "PATCH", {
          userId: sellerId,
        }),
        { params: Promise.resolve({ id: txId }) },
      ),
    ]);

    expect([r1.status, r2.status].sort((a, b) => a - b)).toEqual([200, 409]);

    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      select: { status: true },
    });
    expect(listing?.status).toBe(LISTING_STATUS.ACTIVE);
  });

  it("cancel giao dịch của seller LOCKED đưa tin về HIDDEN thay vì ACTIVE", async () => {
    const listingId = await createListingFixture(
      lockedSellerId,
      LISTING_STATUS.IN_TRANSACTION,
    );
    const txId = await createTransactionFixture({
      listingId,
      txBuyerId: buyerId,
      txSellerId: lockedSellerId,
    });

    const res = await cancelTransactionRoute(
      buildRequest(`/api/transactions/${txId}/cancel`, "PATCH", {
        userId: buyerId,
        body: { reason: "Không liên hệ được người bán" },
      }),
      { params: Promise.resolve({ id: txId }) },
    );
    expect(res.status).toBe(200);

    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      select: { status: true },
    });
    expect(listing?.status).toBe(LISTING_STATUS.HIDDEN);
  });

  it("cancel trên giao dịch 1/2 quá 72h trả 409 và tự chốt AUTO_COMPLETED", async () => {
    const listingId = await createListingFixture(sellerId, LISTING_STATUS.IN_TRANSACTION);
    const oldConfirmedAt = new Date(
      Date.now() - TRANSACTION_TIMEOUT_MS.SINGLE_CONFIRMED_AUTO_COMPLETE - 60_000,
    );
    const txId = await createTransactionFixture({
      listingId,
      txBuyerId: buyerId,
      txSellerId: sellerId,
      buyerConfirmed: true,
      sellerConfirmed: false,
      createdAt: oldConfirmedAt,
      firstConfirmedAt: oldConfirmedAt,
    });

    const res = await cancelTransactionRoute(
      buildRequest(`/api/transactions/${txId}/cancel`, "PATCH", {
        userId: sellerId,
        body: { reason: "Muốn hủy muộn" },
      }),
      { params: Promise.resolve({ id: txId }) },
    );
    expect(res.status).toBe(409);

    const tx = await prisma.transaction.findUnique({
      where: { id: txId },
      select: { status: true, resolutionType: true },
    });
    expect(tx).toEqual({
      status: TRANSACTION_STATUS.COMPLETED,
      resolutionType: TRANSACTION_RESOLUTION_TYPE.AUTO_COMPLETED,
    });

    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      select: { status: true },
    });
    expect(listing?.status).toBe(LISTING_STATUS.SOLD);
  });
});

describe("Route handler SQLite thật: dispute và remind (TV6-09)", () => {
  it("dispute trả 401 chưa đăng nhập, 403 sai Origin và 403 người ngoài", async () => {
    const res401 = await disputeTransactionRoute(
      buildRequest("/api/transactions/fake/dispute", "POST", {
        body: { reason: "Kiểm thử" },
      }),
      { params: Promise.resolve({ id: "fake" }) },
    );
    expect(res401.status).toBe(401);

    const resCsrf = await disputeTransactionRoute(
      buildRequest("/api/transactions/fake/dispute", "POST", {
        userId: buyerId,
        origin: "https://evil.example",
        body: { reason: "Kiểm thử" },
      }),
      { params: Promise.resolve({ id: "fake" }) },
    );
    expect(resCsrf.status).toBe(403);

    const listingId = await createListingFixture(sellerId, LISTING_STATUS.IN_TRANSACTION);
    const txId = await createTransactionFixture({
      listingId,
      txBuyerId: buyerId,
      txSellerId: sellerId,
    });

    const res403 = await disputeTransactionRoute(
      buildRequest(`/api/transactions/${txId}/dispute`, "POST", {
        userId: otherUserId,
        body: { reason: "Không phải thành viên giao dịch" },
      }),
      { params: Promise.resolve({ id: txId }) },
    );
    expect(res403.status).toBe(403);
  });

  it("dispute từ chối lý do rỗng hoặc vượt 500 ký tự với 400", async () => {
    const listingId = await createListingFixture(sellerId, LISTING_STATUS.IN_TRANSACTION);
    const txId = await createTransactionFixture({
      listingId,
      txBuyerId: buyerId,
      txSellerId: sellerId,
    });

    const resEmpty = await disputeTransactionRoute(
      buildRequest(`/api/transactions/${txId}/dispute`, "POST", {
        userId: buyerId,
        body: { reason: "   " },
      }),
      { params: Promise.resolve({ id: txId }) },
    );
    expect(resEmpty.status).toBe(400);

    const resLong = await disputeTransactionRoute(
      buildRequest(`/api/transactions/${txId}/dispute`, "POST", {
        userId: buyerId,
        body: { reason: "x".repeat(501) },
      }),
      { params: Promise.resolve({ id: txId }) },
    );
    expect(resLong.status).toBe(400);
  });

  it("dispute đóng băng timer, chặn confirm/cancel/remind/dispute lặp và vẫn cho Admin hủy mở lại listing", async () => {
    const listingId = await createListingFixture(sellerId, LISTING_STATUS.IN_TRANSACTION);
    const oldCreatedAt = new Date(
      Date.now() - TRANSACTION_TIMEOUT_MS.UNCONFIRMED_AUTO_CANCEL - 60_000,
    );
    const txId = await createTransactionFixture({
      listingId,
      txBuyerId: buyerId,
      txSellerId: sellerId,
      createdAt: new Date(Date.now() - 60_000),
    });

    const beforeNotif = await prisma.notification.count({
      where: { userId: sellerId },
    });

    const resDispute = await disputeTransactionRoute(
      buildRequest(`/api/transactions/${txId}/dispute`, "POST", {
        userId: buyerId,
        body: { reason: "Màn hình có điểm chết không đúng mô tả." },
      }),
      { params: Promise.resolve({ id: txId }) },
    );
    expect(resDispute.status).toBe(200);

    const disputedRow = await prisma.transaction.findUnique({
      where: { id: txId },
      select: {
        status: true,
        disputedById: true,
        disputeReason: true,
        disputedAt: true,
      },
    });
    expect(disputedRow?.status).toBe(TRANSACTION_STATUS.DISPUTED);
    expect(disputedRow?.disputedById).toBe(buyerId);
    expect(disputedRow?.disputedAt).toBeTruthy();

    const afterNotif = await prisma.notification.count({
      where: { userId: sellerId },
    });
    expect(afterNotif).toBeGreaterThan(beforeNotif);

    // Đẩy createdAt về quá 7 ngày nhưng reconcile không được đụng tới đơn DISPUTED
    await prisma.transaction.update({
      where: { id: txId },
      data: { createdAt: oldCreatedAt },
    });
    await reconcileExpiredTransactions(new Date(), { userId: buyerId });

    const stillDisputed = await prisma.transaction.findUnique({
      where: { id: txId },
      select: { status: true },
    });
    expect(stillDisputed?.status).toBe(TRANSACTION_STATUS.DISPUTED);

    // Mọi thao tác của buyer/seller đều bị chặn 409
    const [resConfirm, resCancel, resRemind, resDisputeAgain] = await Promise.all([
      confirmTransactionRoute(
        buildRequest(`/api/transactions/${txId}/confirm`, "PATCH", { userId: sellerId }),
        { params: Promise.resolve({ id: txId }) },
      ),
      cancelTransactionRoute(
        buildRequest(`/api/transactions/${txId}/cancel`, "PATCH", {
          userId: sellerId,
          body: { reason: "Muốn hủy" },
        }),
        { params: Promise.resolve({ id: txId }) },
      ),
      remindTransactionRoute(
        buildRequest(`/api/transactions/${txId}/remind`, "POST", { userId: buyerId }),
        { params: Promise.resolve({ id: txId }) },
      ),
      disputeTransactionRoute(
        buildRequest(`/api/transactions/${txId}/dispute`, "POST", {
          userId: sellerId,
          body: { reason: "Báo tranh chấp lặp" },
        }),
        { params: Promise.resolve({ id: txId }) },
      ),
    ]);
    expect(resConfirm.status).toBe(409);
    expect(resCancel.status).toBe(409);
    expect(resRemind.status).toBe(409);
    expect(resDisputeAgain.status).toBe(409);

    // Admin hủy giao dịch DISPUTED -> kết quả trả về phản ánh đúng listing.status = ACTIVE
    const adminCancelled = await cancelTransactionByAdmin(
      otherUserId,
      txId,
      "Admin xác minh và hủy giao dịch tranh chấp.",
    );
    expect(adminCancelled.status).toBe(TRANSACTION_STATUS.CANCELLED);
    expect(adminCancelled.listing.status).toBe(LISTING_STATUS.ACTIVE);
  });

  it("dispute trên đơn 1/2 quá 72h trả 409 và tự chốt AUTO_COMPLETED", async () => {
    const listingId = await createListingFixture(sellerId, LISTING_STATUS.IN_TRANSACTION);
    const oldConfirmedAt = new Date(
      Date.now() - TRANSACTION_TIMEOUT_MS.SINGLE_CONFIRMED_AUTO_COMPLETE - 60_000,
    );
    const txId = await createTransactionFixture({
      listingId,
      txBuyerId: buyerId,
      txSellerId: sellerId,
      buyerConfirmed: true,
      sellerConfirmed: false,
      createdAt: oldConfirmedAt,
      firstConfirmedAt: oldConfirmedAt,
    });

    const res = await disputeTransactionRoute(
      buildRequest(`/api/transactions/${txId}/dispute`, "POST", {
        userId: sellerId,
        body: { reason: "Báo tranh chấp sau hạn 72 giờ" },
      }),
      { params: Promise.resolve({ id: txId }) },
    );
    expect(res.status).toBe(409);

    const row = await prisma.transaction.findUnique({
      where: { id: txId },
      select: { status: true, resolutionType: true },
    });
    expect(row).toEqual({
      status: TRANSACTION_STATUS.COMPLETED,
      resolutionType: TRANSACTION_RESOLUTION_TYPE.AUTO_COMPLETED,
    });
  });

  it("remind trả 401/403/404 chuẩn, gửi thông báo và chặn cooldown 12h khi gọi song song", async () => {
    const res401 = await remindTransactionRoute(
      buildRequest("/api/transactions/fake/remind", "POST"),
      { params: Promise.resolve({ id: "fake" }) },
    );
    expect(res401.status).toBe(401);

    const resCsrf = await remindTransactionRoute(
      buildRequest("/api/transactions/fake/remind", "POST", {
        userId: buyerId,
        origin: "https://evil.example",
      }),
      { params: Promise.resolve({ id: "fake" }) },
    );
    expect(resCsrf.status).toBe(403);

    const res404 = await remindTransactionRoute(
      buildRequest("/api/transactions/not-found/remind", "POST", { userId: buyerId }),
      { params: Promise.resolve({ id: "not-found" }) },
    );
    expect(res404.status).toBe(404);

    const listingId = await createListingFixture(sellerId, LISTING_STATUS.IN_TRANSACTION);
    const txId = await createTransactionFixture({
      listingId,
      txBuyerId: buyerId,
      txSellerId: sellerId,
      buyerConfirmed: true,
      sellerConfirmed: false,
      firstConfirmedAt: new Date(),
    });

    const [r1, r2] = await Promise.all([
      remindTransactionRoute(
        buildRequest(`/api/transactions/${txId}/remind`, "POST", { userId: buyerId }),
        { params: Promise.resolve({ id: txId }) },
      ),
      remindTransactionRoute(
        buildRequest(`/api/transactions/${txId}/remind`, "POST", { userId: buyerId }),
        { params: Promise.resolve({ id: txId }) },
      ),
    ]);
    expect([r1.status, r2.status].sort((a, b) => a - b)).toEqual([200, 409]);

    const resPartnerConfirmed = await remindTransactionRoute(
      buildRequest(`/api/transactions/${txId}/remind`, "POST", { userId: sellerId }),
      { params: Promise.resolve({ id: txId }) },
    );
    expect(resPartnerConfirmed.status).toBe(409);
  });

  it("remind trên đơn 0/2 quá 7 ngày trả 409 và tự hủy AUTO_CANCELLED", async () => {
    const listingId = await createListingFixture(sellerId, LISTING_STATUS.IN_TRANSACTION);
    const oldCreatedAt = new Date(
      Date.now() - TRANSACTION_TIMEOUT_MS.UNCONFIRMED_AUTO_CANCEL - 60_000,
    );
    const txId = await createTransactionFixture({
      listingId,
      txBuyerId: buyerId,
      txSellerId: sellerId,
      createdAt: oldCreatedAt,
    });

    const res = await remindTransactionRoute(
      buildRequest(`/api/transactions/${txId}/remind`, "POST", { userId: buyerId }),
      { params: Promise.resolve({ id: txId }) },
    );
    expect(res.status).toBe(409);

    const tx = await prisma.transaction.findUnique({
      where: { id: txId },
      select: { status: true, resolutionType: true },
    });
    expect(tx).toEqual({
      status: TRANSACTION_STATUS.CANCELLED,
      resolutionType: TRANSACTION_RESOLUTION_TYPE.AUTO_CANCELLED,
    });
  });

  it("GET /api/transactions phân trang chuẩn và chịu được tham số page/limit biên", async () => {
    const resPaged = await getTransactionsRoute(
      buildRequest("/api/transactions?page=1&limit=2", "GET", { userId: buyerId }),
    );
    expect(resPaged.status).toBe(200);
    const body = (await resPaged.json()) as {
      data: { items: unknown[]; page: number; limit: number; total: number };
    };
    expect(body.data.page).toBe(1);
    expect(body.data.limit).toBe(2);
    expect(body.data.items.length).toBeLessThanOrEqual(2);
    expect(body.data.total).toBeGreaterThanOrEqual(body.data.items.length);

    const resDecimal = await getTransactionsRoute(
      buildRequest("/api/transactions?page=0.5&limit=0.5", "GET", { userId: buyerId }),
    );
    expect([200, 400]).toContain(resDecimal.status);

    const resHuge = await getTransactionsRoute(
      buildRequest("/api/transactions?page=1e20&limit=500", "GET", { userId: buyerId }),
    );
    expect(resHuge.status).toBe(400);
  });
});

describe("Route handler SQLite thật: Admin phân xử hoàn tất tranh chấp EXCHANGE (TC-20.2.6-2)", () => {
  it("chặn 401 chưa đăng nhập, 403 thành viên thường/sai Origin, 400 thiếu lý do và 409 khi không DISPUTED", async () => {
    const res401 = await adminCompleteTransactionRoute(
      buildRequest("/api/admin/transactions/fake/complete", "PATCH", {
        body: { reason: "Phân xử hợp lệ" },
      }),
      { params: Promise.resolve({ id: "fake" }) },
    );
    expect(res401.status).toBe(401);

    const resCsrf = await adminCompleteTransactionRoute(
      buildRequest("/api/admin/transactions/fake/complete", "PATCH", {
        userId: adminId,
        origin: "https://evil.example",
        body: { reason: "Phân xử hợp lệ" },
      }),
      { params: Promise.resolve({ id: "fake" }) },
    );
    expect(resCsrf.status).toBe(403);

    const resNonAdmin = await adminCompleteTransactionRoute(
      buildRequest("/api/admin/transactions/fake/complete", "PATCH", {
        userId: buyerId,
        body: { reason: "Phân xử hợp lệ" },
      }),
      { params: Promise.resolve({ id: "fake" }) },
    );
    expect(resNonAdmin.status).toBe(403);

    const listingId = await createListingFixture(sellerId, LISTING_STATUS.IN_TRANSACTION);
    const txId = await createTransactionFixture({
      listingId,
      txBuyerId: buyerId,
      txSellerId: sellerId,
      status: TRANSACTION_STATUS.IN_PROGRESS,
    });

    const resEmptyReason = await adminCompleteTransactionRoute(
      buildRequest(`/api/admin/transactions/${txId}/complete`, "PATCH", {
        userId: adminId,
        body: { reason: "   " },
      }),
      { params: Promise.resolve({ id: txId }) },
    );
    expect(resEmptyReason.status).toBe(400);

    const resWrongStatus = await adminCompleteTransactionRoute(
      buildRequest(`/api/admin/transactions/${txId}/complete`, "PATCH", {
        userId: adminId,
        body: { reason: "Chốt khi chưa có tranh chấp" },
      }),
      { params: Promise.resolve({ id: txId }) },
    );
    expect(resWrongStatus.status).toBe(409);
  });

  it("Admin hoàn tất tranh chấp EXCHANGE -> cả hai listing EXCHANGED, ghi audit và gửi thông báo hai bên", async () => {
    const mainListingId = await createListingFixture(
      sellerId,
      LISTING_STATUS.IN_TRANSACTION,
    );
    const secondaryListingId = await createListingFixture(
      buyerId,
      LISTING_STATUS.IN_TRANSACTION,
    );
    const tx = await prisma.transaction.create({
      data: {
        type: TRANSACTION_TYPE.EXCHANGE,
        listingId: mainListingId,
        secondaryListingId,
        buyerId,
        sellerId,
        status: TRANSACTION_STATUS.DISPUTED,
        buyerConfirmed: true,
        sellerConfirmed: false,
        firstConfirmedAt: new Date(Date.now() - 3600_000),
        disputedAt: new Date(),
        disputedById: buyerId,
        disputeReason: "Cần Admin xác nhận hai bên đã đổi máy xong.",
      },
      select: { id: true },
    });
    createdTransactionIds.push(tx.id);

    const beforeBuyerNotifs = await prisma.notification.count({
      where: { userId: buyerId, type: NOTIFICATION_TYPE.TRANSACTION_COMPLETED },
    });
    const beforeSellerNotifs = await prisma.notification.count({
      where: { userId: sellerId, type: NOTIFICATION_TYPE.TRANSACTION_COMPLETED },
    });

    const resolutionReason =
      "Admin xác minh hai bên đã bàn giao đủ hai thiết bị trao đổi.";
    const res = await adminCompleteTransactionRoute(
      buildRequest(`/api/admin/transactions/${tx.id}/complete`, "PATCH", {
        userId: adminId,
        body: { reason: resolutionReason },
      }),
      { params: Promise.resolve({ id: tx.id }) },
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");

    const updatedTx = await prisma.transaction.findUnique({
      where: { id: tx.id },
      select: {
        status: true,
        buyerConfirmed: true,
        sellerConfirmed: true,
        completedAt: true,
        resolutionType: true,
        resolutionReason: true,
      },
    });
    expect(updatedTx).toMatchObject({
      status: TRANSACTION_STATUS.COMPLETED,
      buyerConfirmed: true,
      sellerConfirmed: true,
      resolutionType: TRANSACTION_RESOLUTION_TYPE.ADMIN_COMPLETED,
      resolutionReason,
    });
    expect(updatedTx?.completedAt).toBeTruthy();

    const [mainListing, secondaryListing] = await Promise.all([
      prisma.listing.findUnique({
        where: { id: mainListingId },
        select: { status: true },
      }),
      prisma.listing.findUnique({
        where: { id: secondaryListingId },
        select: { status: true },
      }),
    ]);
    expect(mainListing?.status).toBe(LISTING_STATUS.EXCHANGED);
    expect(secondaryListing?.status).toBe(LISTING_STATUS.EXCHANGED);

    const audit = await prisma.adminAuditLog.findFirst({
      where: {
        adminId,
        action: AUDIT_ACTION.COMPLETE_TRANSACTION,
        targetType: AUDIT_TARGET_TYPE.TRANSACTION,
        targetId: tx.id,
      },
      select: { reason: true, metadataJson: true },
    });
    expect(audit?.reason).toBe(resolutionReason);
    expect(audit?.metadataJson).toBeTruthy();
    const metadata = JSON.parse(audit!.metadataJson!) as {
      listingId: string;
      secondaryListingId: string;
      type: string;
    };
    expect(metadata).toMatchObject({
      listingId: mainListingId,
      secondaryListingId,
      type: TRANSACTION_TYPE.EXCHANGE,
    });

    const [afterBuyerNotifs, afterSellerNotifs] = await Promise.all([
      prisma.notification.count({
        where: { userId: buyerId, type: NOTIFICATION_TYPE.TRANSACTION_COMPLETED },
      }),
      prisma.notification.count({
        where: { userId: sellerId, type: NOTIFICATION_TYPE.TRANSACTION_COMPLETED },
      }),
    ]);
    expect(afterBuyerNotifs).toBe(beforeBuyerNotifs + 1);
    expect(afterSellerNotifs).toBe(beforeSellerNotifs + 1);
  });
});
