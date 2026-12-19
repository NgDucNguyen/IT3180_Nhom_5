import { Prisma } from "@prisma/client";
import { AuthError } from "@/features/auth/errors";
import { fail, handleApiError, type ApiErrorCode } from "@/lib/api-response";
import {
  AUDIT_ACTION,
  AUDIT_TARGET_TYPE,
  EXCHANGE_OFFER_STATUS,
  LISTING_STATUS,
  NOTIFICATION_TYPE,
  PURCHASE_REQUEST_STATUS,
  TRANSACTION_RESOLUTION_TYPE,
  TRANSACTION_STATUS,
  TRANSACTION_TIMEOUT_MS,
  TRANSACTION_TYPE,
  USER_STATUS,
  type ListingStatus,
  type PurchaseRequestStatus,
  type TransactionStatus,
  type TransactionType,
} from "@/lib/constants";
import { PURCHASE_REQUEST_TTL_MS } from "@/features/purchase/policy";
import { recordAdminAudit } from "@/lib/audit-log";
import {
  createNotification,
  createNotifications,
} from "@/lib/notifications";
import {
  assertListingTransition,
  assertTransactionTransition,
} from "@/lib/listing-state";
import { prisma } from "@/lib/prisma";
import {
  applyConfirmation,
  checkAcceptPurchaseRequest,
  checkCanActOnTransaction,
  checkDisputeReason,
  checkRejectPurchaseRequest,
  evaluateTransactionDeadline,
  getListingStatusOnComplete,
  hasAlreadyConfirmed,
} from "./rules";

export class TransactionServiceError extends Error {
  constructor(
    public code: ApiErrorCode,
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export function transactionErrorResponse(error: unknown) {
  const response =
    error instanceof TransactionServiceError || error instanceof AuthError
      ? fail(error.code, error.message, error.status)
      : error instanceof Prisma.PrismaClientKnownRequestError &&
          ["P2034", "P1008", "P2028"].includes(error.code)
        ? fail("CONFLICT", "Giao dịch vừa được cập nhật. Vui lòng tải lại.", 409)
      : handleApiError(error);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

const TRANSACTION_SELECT = {
  id: true,
  type: true,
  listingId: true,
  secondaryListingId: true,
  buyerId: true,
  sellerId: true,
  purchaseRequestId: true,
  exchangeOfferId: true,
  buyerConfirmed: true,
  sellerConfirmed: true,
  firstConfirmedAt: true,
  lastRemindedAt: true,
  status: true,
  disputedAt: true,
  disputedById: true,
  disputeReason: true,
  resolutionType: true,
  resolutionReason: true,
  completedAt: true,
  createdAt: true,
  listing: {
    select: {
      id: true,
      title: true,
      price: true,
      status: true,
      imagesJson: true,
      seller: { select: { status: true } },
    },
  },
  secondaryListing: {
    select: {
      id: true,
      title: true,
      price: true,
      status: true,
      imagesJson: true,
      seller: { select: { status: true } },
    },
  },
  buyer: {
    select: { id: true, fullName: true, phone: true },
  },
  seller: {
    select: {
      id: true,
      fullName: true,
      phone: true,
      shop: { select: { name: true, slug: true, isVerified: true } },
    },
  },
  purchaseRequest: {
    select: { id: true, offeredPrice: true, message: true },
  },
  exchangeOffer: {
    select: { id: true, cashTopUp: true, message: true },
  },
  reviews: {
    select: { id: true, reviewerId: true, rating: true },
  },
} satisfies Prisma.TransactionSelect;

export type TransactionDTO = Prisma.TransactionGetPayload<{
  select: typeof TRANSACTION_SELECT;
}>;

/** Kiểm tra yêu cầu mua đã vượt quá thời hạn 7 ngày chờ phản hồi hay chưa. */
function isPurchaseRequestExpired(createdAt?: Date | null, nowMs: number = Date.now()): boolean {
  if (!createdAt) return false;
  return nowMs - createdAt.getTime() > PURCHASE_REQUEST_TTL_MS;
}

/** Người bán chấp nhận yêu cầu mua -> khóa tin & tạo Transaction IN_PROGRESS. */
export async function acceptPurchaseRequest(
  sellerUserId: string,
  requestId: string,
) {
  const result = await prisma.$transaction(async (tx) => {
    const req = await tx.purchaseRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        listingId: true,
        buyerId: true,
        status: true,
        createdAt: true,
        buyer: { select: { status: true } },
        listing: {
          select: { id: true, sellerId: true, status: true, title: true },
        },
        transaction: { select: { id: true } },
      },
    });

    if (!req) {
      throw new TransactionServiceError(
        "NOT_FOUND",
        "Không tìm thấy yêu cầu mua.",
        404,
      );
    }

    const check = checkAcceptPurchaseRequest({
      actorId: sellerUserId,
      listingSellerId: req.listing.sellerId,
      requestStatus: req.status as PurchaseRequestStatus,
      listingStatus: req.listing.status as ListingStatus,
    });

    if (!check.ok) {
      throw new TransactionServiceError(check.code, check.message, check.status);
    }
    if (req.buyer?.status && req.buyer.status !== USER_STATUS.ACTIVE) {
      throw new TransactionServiceError(
        "FORBIDDEN",
        "Người mua đã bị khóa tài khoản.",
        403,
      );
    }
    if (isPurchaseRequestExpired(req.createdAt)) {
      await tx.purchaseRequest.updateMany({
        where: { id: req.id, status: PURCHASE_REQUEST_STATUS.PENDING },
        data: { status: PURCHASE_REQUEST_STATUS.CANCELLED },
      });
      return { expired: true as const };
    }
    if (req.transaction) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Yêu cầu mua này đã phát sinh giao dịch.",
        409,
      );
    }

    const lockedListing = await tx.listing.updateMany({
      where: { id: req.listingId, status: LISTING_STATUS.ACTIVE },
      data: { status: LISTING_STATUS.IN_TRANSACTION },
    });
    if (lockedListing.count !== 1) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Sản phẩm vừa chuyển sang trạng thái khác. Vui lòng tải lại.",
        409,
      );
    }

    const acceptedRequest = await tx.purchaseRequest.updateMany({
      where: { id: req.id, status: PURCHASE_REQUEST_STATUS.PENDING },
      data: { status: PURCHASE_REQUEST_STATUS.ACCEPTED },
    });
    if (acceptedRequest.count !== 1) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Yêu cầu mua vừa được cập nhật. Vui lòng tải lại.",
        409,
      );
    }

    const competingRequests = await tx.purchaseRequest.findMany({
      where: {
        listingId: req.listingId,
        id: { not: req.id },
        status: PURCHASE_REQUEST_STATUS.PENDING,
      },
      select: { buyerId: true },
    });

    // Từ chối các yêu cầu PENDING khác trên cùng máy để tránh kẹt chờ vô hạn.
    await tx.purchaseRequest.updateMany({
      where: {
        listingId: req.listingId,
        id: { not: req.id },
        status: PURCHASE_REQUEST_STATUS.PENDING,
      },
      data: { status: PURCHASE_REQUEST_STATUS.REJECTED },
    });

    const competingExchangeOffers = await tx.exchangeOffer.findMany({
      where: {
        status: EXCHANGE_OFFER_STATUS.PENDING,
        OR: [
          { targetListingId: req.listingId },
          { offeredListingId: req.listingId },
        ],
      },
      select: {
        id: true,
        proposerId: true,
        receiverId: true,
        targetListingId: true,
        offeredListingId: true,
        targetListing: { select: { title: true } },
        offeredListing: { select: { title: true } },
      },
    });
    const rejectedExchangeOffers = await tx.exchangeOffer.updateMany({
      where: {
        id: { in: competingExchangeOffers.map(({ id }) => id) },
        status: EXCHANGE_OFFER_STATUS.PENDING,
      },
      data: { status: EXCHANGE_OFFER_STATUS.REJECTED },
    });
    if (rejectedExchangeOffers.count !== competingExchangeOffers.length) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Đề nghị trao đổi cạnh tranh vừa thay đổi. Vui lòng tải lại.",
        409,
      );
    }

    const transaction = await tx.transaction.create({
      data: {
        type: TRANSACTION_TYPE.PURCHASE,
        listingId: req.listingId,
        buyerId: req.buyerId,
        sellerId: req.listing.sellerId,
        purchaseRequestId: req.id,
        status: TRANSACTION_STATUS.IN_PROGRESS,
      },
      select: TRANSACTION_SELECT,
    });

    await createNotification(
      {
        userId: req.buyerId,
        type: NOTIFICATION_TYPE.PURCHASE_REQUEST_ACCEPTED,
        title: "Yêu cầu mua được chấp nhận",
        message: `Yêu cầu mua "${req.listing.title}" đã được chấp nhận. Theo dõi giao dịch của bạn.`,
        link: "/transactions",
      },
      tx,
    );
    await createNotifications(
      competingRequests.map(({ buyerId }) => ({
        userId: buyerId,
        type: NOTIFICATION_TYPE.PURCHASE_REQUEST_REJECTED,
        title: "Yêu cầu mua bị từ chối",
        message: `Yêu cầu mua "${req.listing.title}" đã bị từ chối vì người bán đã chọn yêu cầu khác.`,
        link: "/buyer/requests",
      })),
      tx,
    );
    await createNotifications(
      competingExchangeOffers
        .map((offer) => {
          // Thông báo đúng bên thứ 3 bị ảnh hưởng, tránh tự báo cho chính người bán vừa chấp nhận đơn mua
          const recipientId =
            offer.offeredListingId === req.listingId && offer.receiverId
              ? offer.receiverId
              : offer.proposerId;
          return {
            userId: recipientId,
            type: NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED,
            title: "Đề nghị trao đổi bị từ chối tự động",
            message: `Đề nghị đổi ${offer.offeredListing.title} lấy ${offer.targetListing.title} bị từ chối vì một thiết bị đã tham gia giao dịch mua khác.`,
            link: "/exchanges",
          };
        })
        .filter((item) => item.userId !== sellerUserId),
      tx,
    );

    return { expired: false as const, transaction };
  });

  if (result.expired) {
    throw new TransactionServiceError(
      "CONFLICT",
      "Yêu cầu mua đã quá hạn 7 ngày và đã tự động hủy.",
      409,
    );
  }
  return result.transaction;
}

/** Người bán từ chối yêu cầu mua đang PENDING. */
export async function rejectPurchaseRequest(
  sellerUserId: string,
  requestId: string,
) {
  const result = await prisma.$transaction(async (tx) => {
    const req = await tx.purchaseRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        buyerId: true,
        status: true,
        createdAt: true,
        listing: { select: { sellerId: true } },
      },
    });

    if (!req) {
      throw new TransactionServiceError(
        "NOT_FOUND",
        "Không tìm thấy yêu cầu mua.",
        404,
      );
    }

    const check = checkRejectPurchaseRequest({
      actorId: sellerUserId,
      listingSellerId: req.listing.sellerId,
      requestStatus: req.status as PurchaseRequestStatus,
    });
    if (!check.ok) {
      throw new TransactionServiceError(check.code, check.message, check.status);
    }
    if (isPurchaseRequestExpired(req.createdAt)) {
      await tx.purchaseRequest.updateMany({
        where: { id: req.id, status: PURCHASE_REQUEST_STATUS.PENDING },
        data: { status: PURCHASE_REQUEST_STATUS.CANCELLED },
      });
      return { expired: true as const };
    }

    const rejectedUpdate = await tx.purchaseRequest.updateMany({
      where: { id: req.id, status: PURCHASE_REQUEST_STATUS.PENDING },
      data: { status: PURCHASE_REQUEST_STATUS.REJECTED },
    });
    if (rejectedUpdate.count !== 1) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Yêu cầu mua vừa được cập nhật. Vui lòng tải lại.",
        409,
      );
    }
    const rejectedRequest = {
      id: req.id,
      status: PURCHASE_REQUEST_STATUS.REJECTED,
    };
    await createNotification(
      {
        userId: req.buyerId,
        type: NOTIFICATION_TYPE.PURCHASE_REQUEST_REJECTED,
        title: "Yêu cầu mua bị từ chối",
        message: "Người bán đã từ chối yêu cầu mua của bạn.",
        link: "/buyer/requests",
      },
      tx,
    );
    return { expired: false as const, rejectedRequest };
  });

  if (result.expired) {
    throw new TransactionServiceError(
      "CONFLICT",
      "Yêu cầu mua đã quá hạn 7 ngày và đã tự động hủy.",
      409,
    );
  }
  return result.rejectedRequest;
}

function buildUserTransactionWhere(
  userId: string,
  role: "all" | "buyer" | "seller" = "all",
  type?: TransactionType,
  status?: TransactionStatus,
): Prisma.TransactionWhereInput {
  const roleFilter: Prisma.TransactionWhereInput =
    role === "buyer"
      ? { buyerId: userId }
      : role === "seller"
        ? { sellerId: userId }
        : { OR: [{ buyerId: userId }, { sellerId: userId }] };
  return {
    ...roleFilter,
    ...(type ? { type } : {}),
    ...(status ? { status } : {}),
  };
}

/** Lịch sử & đơn giao dịch của user theo vai trò buyer, seller hoặc all. */
export async function listUserTransactions(
  userId: string,
  role: "all" | "buyer" | "seller" = "all",
  type?: TransactionType,
  status?: TransactionStatus,
  limit = 100,
) {
  // Chỉ đối soát giao dịch quá hạn của user hiện tại theo batch để tránh quét toàn DB
  await reconcileExpiredTransactions(new Date(), { userId, batchSize: 50 });

  const where = buildUserTransactionWhere(userId, role, type, status);

  return prisma.transaction.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: Math.max(1, Math.min(limit, 100)),
    select: TRANSACTION_SELECT,
  });
}

/** Phân trang lịch sử & đơn giao dịch của user theo chuẩn API V2. */
export async function listUserTransactionsPaginated(params: {
  userId: string;
  role?: "all" | "buyer" | "seller";
  type?: TransactionType;
  status?: TransactionStatus;
  page: number;
  limit: number;
  skip: number;
}) {
  await reconcileExpiredTransactions(new Date(), {
    userId: params.userId,
    batchSize: 50,
  });

  const where = buildUserTransactionWhere(
    params.userId,
    params.role ?? "all",
    params.type,
    params.status,
  );
  const [items, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: params.skip,
      take: params.limit,
      select: TRANSACTION_SELECT,
    }),
    prisma.transaction.count({ where }),
  ]);

  return { items, page: params.page, limit: params.limit, total };
}

function assertParticipantAndInProgress(
  actorId: string,
  txRow: {
    buyerId: string;
    sellerId: string;
    status: string;
    type: string;
  },
) {
  const check = checkCanActOnTransaction({
    actorId,
    buyerId: txRow.buyerId,
    sellerId: txRow.sellerId,
    status: txRow.status as TransactionStatus,
    type: txRow.type as TransactionType,
  });
  if (!check.ok) {
    throw new TransactionServiceError(check.code, check.message, check.status);
  }
}

/**
 * Xác định trạng thái mở lại của tin khi giao dịch bị hủy:
 * nếu chủ tin đang bị khóa (LOCKED), chuyển IN_TRANSACTION -> ACTIVE -> HIDDEN để tránh tin hiện lại công khai.
 */
function resolveReopenListingStatus(sellerStatus?: string | null): ListingStatus {
  assertListingTransition(LISTING_STATUS.IN_TRANSACTION, LISTING_STATUS.ACTIVE);
  if (sellerStatus === USER_STATUS.LOCKED) {
    assertListingTransition(LISTING_STATUS.ACTIVE, LISTING_STATUS.HIDDEN);
    return LISTING_STATUS.HIDDEN;
  }
  return LISTING_STATUS.ACTIVE;
}

type ReconcilableTransactionRow = {
  id: string;
  type: string;
  listingId: string;
  secondaryListingId: string | null;
  buyerId: string;
  sellerId: string;
  buyerConfirmed: boolean;
  sellerConfirmed: boolean;
  firstConfirmedAt: Date | null;
  status: string;
  createdAt: Date;
  listing: { title: string; status: string; seller?: { status?: string | null } | null };
  secondaryListing?: {
    title: string;
    status: string;
    seller?: { status?: string | null } | null;
  } | null;
};

type ExpiredReconcileOutcome = "AUTO_CANCELLED" | "AUTO_COMPLETED" | null;

/**
 * Đánh giá và xử lý tự động ngay bên trong transaction DB nếu giao dịch đã quá hạn.
 * Trả về hành động đã thực hiện để caller commit rồi ném 409 CONFLICT (tránh rollback).
 */
async function reconcileTransactionRowInTx(
  tx: Prisma.TransactionClient,
  row: ReconcilableTransactionRow,
  now: Date = new Date(),
): Promise<ExpiredReconcileOutcome> {
  if (!row.createdAt) return null;
  const decision = evaluateTransactionDeadline(row, now);

  if (decision.action === "AUTO_CANCEL") {
    const updated = await tx.transaction.updateMany({
      where: {
        id: row.id,
        status: TRANSACTION_STATUS.IN_PROGRESS,
        buyerConfirmed: false,
        sellerConfirmed: false,
      },
      data: {
        status: TRANSACTION_STATUS.CANCELLED,
        resolutionType: TRANSACTION_RESOLUTION_TYPE.AUTO_CANCELLED,
        resolutionReason:
          "Tự động hủy sau 7 ngày vì không bên nào xác nhận giao dịch.",
      },
    });
    if (updated.count !== 1) return null;

    const reopenMainStatus = resolveReopenListingStatus(row.listing.seller?.status);
    await tx.listing.updateMany({
      where: { id: row.listingId, status: LISTING_STATUS.IN_TRANSACTION },
      data: { status: reopenMainStatus },
    });
    if (row.type === TRANSACTION_TYPE.EXCHANGE && row.secondaryListingId) {
      const reopenSecondaryStatus = resolveReopenListingStatus(
        row.secondaryListing?.seller?.status,
      );
      await tx.listing.updateMany({
        where: {
          id: row.secondaryListingId,
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        data: { status: reopenSecondaryStatus },
      });
    }

    await createNotifications(
      [row.buyerId, row.sellerId].map((userId) => ({
        userId,
        type: NOTIFICATION_TYPE.TRANSACTION_CANCELLED,
        title: "Giao dịch tự động hủy do quá hạn",
        message: `Giao dịch "${row.listing.title}" đã tự động hủy sau 7 ngày chưa có bên nào xác nhận. Thiết bị đã được mở khóa.`,
        link: "/transactions",
      })),
      tx,
    );
    return "AUTO_CANCELLED";
  }

  if (decision.action === "AUTO_COMPLETE") {
    const nextListingStatus = getListingStatusOnComplete(
      row.type as TransactionType,
    );
    const updated = await tx.transaction.updateMany({
      where: {
        id: row.id,
        status: TRANSACTION_STATUS.IN_PROGRESS,
        OR: [
          { buyerConfirmed: true, sellerConfirmed: false },
          { buyerConfirmed: false, sellerConfirmed: true },
        ],
      },
      data: {
        buyerConfirmed: true,
        sellerConfirmed: true,
        status: TRANSACTION_STATUS.COMPLETED,
        completedAt: now,
        resolutionType: TRANSACTION_RESOLUTION_TYPE.AUTO_COMPLETED,
        resolutionReason:
          "Tự động hoàn tất sau 72 giờ vì đối tác không phản hồi xác nhận.",
      },
    });
    if (updated.count !== 1) return null;

    await tx.listing.updateMany({
      where: { id: row.listingId, status: LISTING_STATUS.IN_TRANSACTION },
      data: { status: nextListingStatus },
    });
    if (row.type === TRANSACTION_TYPE.EXCHANGE && row.secondaryListingId) {
      await tx.listing.updateMany({
        where: {
          id: row.secondaryListingId,
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        data: { status: nextListingStatus },
      });
    }

    await createNotifications(
      [row.buyerId, row.sellerId].map((userId) => ({
        userId,
        type: NOTIFICATION_TYPE.TRANSACTION_COMPLETED,
        title: "Giao dịch đã tự động hoàn tất",
        message: `Giao dịch "${row.listing.title}" đã tự động hoàn tất sau 72 giờ chờ đối tác xác nhận. Bạn có thể đánh giá đối tác ngay.`,
        link: "/transactions",
      })),
      tx,
    );
    return "AUTO_COMPLETED";
  }

  return null;
}

function throwExpiredTransactionError(outcome: Exclude<ExpiredReconcileOutcome, null>): never {
  throw new TransactionServiceError(
    "CONFLICT",
    outcome === "AUTO_CANCELLED"
      ? "Giao dịch đã quá hạn 7 ngày không có bên nào xác nhận nên đã tự động hủy."
      : "Giao dịch đã quá hạn 72 giờ chờ đối tác nên đã tự động hoàn tất.",
    409,
  );
}

/** Một bên xác nhận hoàn tất giao dịch; đủ 2 bên -> COMPLETED + SOLD/EXCHANGED. */
export async function confirmTransaction(actorId: string, transactionId: string) {
  const result = await prisma.$transaction(async (tx) => {
    const precheck = await tx.transaction.findUnique({
      where: { id: transactionId },
      select: TRANSACTION_SELECT,
    });
    if (precheck) {
      const expired = await reconcileTransactionRowInTx(tx, precheck, new Date());
      if (expired) {
        return { expired };
      }
    }

    const buyerConfirmation = await tx.transaction.updateMany({
      where: {
        id: transactionId,
        buyerId: actorId,
        status: TRANSACTION_STATUS.IN_PROGRESS,
        buyerConfirmed: false,
      },
      data: { buyerConfirmed: true },
    });
    const sellerConfirmation =
      buyerConfirmation.count === 0
        ? await tx.transaction.updateMany({
            where: {
              id: transactionId,
              sellerId: actorId,
              status: TRANSACTION_STATUS.IN_PROGRESS,
              sellerConfirmed: false,
            },
            data: { sellerConfirmed: true },
          })
        : { count: 0 };

    if (buyerConfirmation.count + sellerConfirmation.count !== 1) {
      const current = await tx.transaction.findUnique({
        where: { id: transactionId },
        select: TRANSACTION_SELECT,
      });
      if (!current) {
        throw new TransactionServiceError(
          "NOT_FOUND",
          "Không tìm thấy giao dịch.",
          404,
        );
      }

      assertParticipantAndInProgress(actorId, current);
      if (
        hasAlreadyConfirmed({
          actorId,
          buyerId: current.buyerId,
          buyerConfirmed: current.buyerConfirmed,
          sellerConfirmed: current.sellerConfirmed,
        })
      ) {
        return { expired: null, transaction: current };
      }

      throw new TransactionServiceError(
        "CONFLICT",
        "Giao dịch vừa được cập nhật. Vui lòng tải lại.",
        409,
      );
    }

    const row = await tx.transaction.findUnique({
      where: { id: transactionId },
      select: TRANSACTION_SELECT,
    });
    if (!row) {
      throw new TransactionServiceError(
        "NOT_FOUND",
        "Không tìm thấy giao dịch.",
        404,
      );
    }

    const next = applyConfirmation({
      actorId,
      buyerId: row.buyerId,
      sellerId: row.sellerId,
      buyerConfirmed: row.buyerConfirmed,
      sellerConfirmed: row.sellerConfirmed,
    });
    if (!next.isReady) {
      // Ghi nhận mốc thời gian bên đầu tiên xác nhận để tính đếm ngược 72 giờ tự hoàn tất
      const firstConfirmedAt = row.firstConfirmedAt ?? new Date();
      if (!row.firstConfirmedAt) {
        await tx.transaction.updateMany({
          where: {
            id: transactionId,
            firstConfirmedAt: null,
          },
          data: { firstConfirmedAt },
        });
      }

      const partnerId =
        actorId === row.buyerId ? row.sellerId : row.buyerId;
      const actorRole = actorId === row.buyerId ? "Người mua" : "Người bán";
      await createNotification(
        {
          userId: partnerId,
          type: NOTIFICATION_TYPE.TRANSACTION_CONFIRMED_BY_PARTNER,
          title: "Đối tác đã xác nhận giao dịch",
          message: `${actorRole} đã xác nhận giao dịch "${row.listing.title}".`,
          link: "/transactions",
        },
        tx,
      );
      return {
        expired: null,
        transaction: {
          ...row,
          firstConfirmedAt,
        },
      };
    }

    assertTransactionTransition(
      row.status as TransactionStatus,
      TRANSACTION_STATUS.COMPLETED,
    );
    const nextListingStatus = getListingStatusOnComplete(
      row.type as TransactionType,
    );
    assertListingTransition(
      row.listing.status as ListingStatus,
      nextListingStatus,
    );
    if (
      row.type === TRANSACTION_TYPE.EXCHANGE &&
      (!row.secondaryListingId || !row.secondaryListing)
    ) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Giao dịch trao đổi phải có đủ hai thiết bị.",
        409,
      );
    }

    const listingUpdate = await tx.listing.updateMany({
      where: {
        id: row.listingId,
        status: LISTING_STATUS.IN_TRANSACTION,
      },
      data: { status: nextListingStatus },
    });
    if (listingUpdate.count !== 1) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Tin đăng vừa chuyển sang trạng thái khác. Vui lòng tải lại.",
        409,
      );
    }

    if (
      row.type === TRANSACTION_TYPE.EXCHANGE &&
      row.secondaryListingId &&
      row.secondaryListing
    ) {
      assertListingTransition(
        row.secondaryListing.status as ListingStatus,
        nextListingStatus,
      );
      const secondaryListingUpdate = await tx.listing.updateMany({
        where: {
          id: row.secondaryListingId,
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        data: { status: nextListingStatus },
      });
      if (secondaryListingUpdate.count !== 1) {
        throw new TransactionServiceError(
          "CONFLICT",
          "Thiết bị trao đổi vừa chuyển sang trạng thái khác. Vui lòng tải lại.",
          409,
        );
      }
    }

    const completion = await tx.transaction.updateMany({
      where: {
        id: row.id,
        status: TRANSACTION_STATUS.IN_PROGRESS,
        buyerConfirmed: true,
        sellerConfirmed: true,
      },
      data: {
        status: TRANSACTION_STATUS.COMPLETED,
        completedAt: new Date(),
        resolutionType: TRANSACTION_RESOLUTION_TYPE.MUTUAL_CONFIRMED,
        resolutionReason: "Hai bên đã xác nhận hoàn tất giao dịch.",
      },
    });
    if (completion.count !== 1) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Giao dịch vừa được cập nhật. Vui lòng tải lại.",
        409,
      );
    }

    const completed = await tx.transaction.findUnique({
      where: { id: row.id },
      select: TRANSACTION_SELECT,
    });
    if (!completed) {
      throw new TransactionServiceError(
        "NOT_FOUND",
        "Không tìm thấy giao dịch.",
        404,
      );
    }
    await createNotifications(
      [completed.buyerId, completed.sellerId].map((userId) => ({
        userId,
        type: NOTIFICATION_TYPE.TRANSACTION_COMPLETED,
        title: "Giao dịch đã hoàn tất",
        message: `Giao dịch "${completed.listing.title}" đã được cả hai bên xác nhận hoàn tất.`,
        link: "/transactions",
      })),
      tx,
    );
    return { expired: null, transaction: completed };
  });

  if (result.expired) {
    throwExpiredTransactionError(result.expired);
  }
  return result.transaction;
}

/** Hủy giao dịch IN_PROGRESS và mở lại thiết bị về ACTIVE (hoặc HIDDEN nếu chủ tin bị khóa). */
export async function cancelTransaction(
  actorId: string,
  transactionId: string,
  reason?: string | null,
) {
  const result = await prisma.$transaction(async (tx) => {
    const current = await tx.transaction.findUnique({
      where: { id: transactionId },
      select: TRANSACTION_SELECT,
    });
    if (!current) {
      throw new TransactionServiceError(
        "NOT_FOUND",
        "Không tìm thấy giao dịch.",
        404,
      );
    }
    assertParticipantAndInProgress(actorId, current);
    const expired = await reconcileTransactionRowInTx(tx, current, new Date());
    if (expired) {
      return { expired };
    }
    const isBuyer = actorId === current.buyerId;
    const otherConfirmed = isBuyer
      ? current.sellerConfirmed
      : current.buyerConfirmed;
    const cleanReason = typeof reason === "string" ? reason.trim() : "";
    if (cleanReason.length > 500) {
      throw new TransactionServiceError(
        "VALIDATION_ERROR",
        "Lý do hủy tối đa 500 ký tự.",
        400,
      );
    }
    if (otherConfirmed && !cleanReason) {
      throw new TransactionServiceError(
        "VALIDATION_ERROR",
        "Vui lòng nhập lý do hủy vì đối tác đã xác nhận giao dịch.",
        400,
      );
    }

    const cancellation = await tx.transaction.updateMany({
      where: {
        id: transactionId,
        status: TRANSACTION_STATUS.IN_PROGRESS,
        buyerConfirmed: current.buyerConfirmed,
        sellerConfirmed: current.sellerConfirmed,
        OR: [{ buyerId: actorId }, { sellerId: actorId }],
      },
      data: {
        status: TRANSACTION_STATUS.CANCELLED,
        resolutionType: TRANSACTION_RESOLUTION_TYPE.USER_CANCELLED,
        resolutionReason: cleanReason || null,
      },
    });
    if (cancellation.count !== 1) {
      const current = await tx.transaction.findUnique({
        where: { id: transactionId },
        select: TRANSACTION_SELECT,
      });
      if (!current) {
        throw new TransactionServiceError(
          "NOT_FOUND",
          "Không tìm thấy giao dịch.",
          404,
        );
      }
      assertParticipantAndInProgress(actorId, current);
      throw new TransactionServiceError(
        "CONFLICT",
        "Giao dịch vừa được cập nhật. Vui lòng tải lại.",
        409,
      );
    }

    assertTransactionTransition(
      current.status as TransactionStatus,
      TRANSACTION_STATUS.CANCELLED,
    );

    if (
      current.type === TRANSACTION_TYPE.EXCHANGE &&
      (!current.secondaryListingId ||
        !current.secondaryListing ||
        current.listing.status !== LISTING_STATUS.IN_TRANSACTION ||
        current.secondaryListing.status !== LISTING_STATUS.IN_TRANSACTION)
    ) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Giao dịch trao đổi phải có đủ hai thiết bị đang được khóa.",
        409,
      );
    }

    if (current.listing.status === LISTING_STATUS.IN_TRANSACTION) {
      const nextMainStatus = resolveReopenListingStatus(
        current.listing.seller?.status,
      );
      const listingUpdate = await tx.listing.updateMany({
        where: {
          id: current.listingId,
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        data: { status: nextMainStatus },
      });
      if (listingUpdate.count !== 1) {
        throw new TransactionServiceError(
          "CONFLICT",
          "Tin đăng vừa chuyển sang trạng thái khác. Vui lòng tải lại.",
          409,
        );
      }
    }

    if (
      current.type === TRANSACTION_TYPE.EXCHANGE &&
      current.secondaryListingId &&
      current.secondaryListing?.status === LISTING_STATUS.IN_TRANSACTION
    ) {
      const nextSecondaryStatus = resolveReopenListingStatus(
        current.secondaryListing.seller?.status,
      );
      const secondaryListingUpdate = await tx.listing.updateMany({
        where: {
          id: current.secondaryListingId,
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        data: { status: nextSecondaryStatus },
      });
      if (secondaryListingUpdate.count !== 1) {
        throw new TransactionServiceError(
          "CONFLICT",
          "Thiết bị trao đổi vừa chuyển sang trạng thái khác. Vui lòng tải lại.",
          409,
        );
      }
    }

    const cancelled = await tx.transaction.findUnique({
      where: { id: current.id },
      select: TRANSACTION_SELECT,
    });
    if (!cancelled) {
      throw new TransactionServiceError(
        "NOT_FOUND",
        "Không tìm thấy giao dịch.",
        404,
      );
    }
    const partnerId = isBuyer ? cancelled.sellerId : cancelled.buyerId;
    await createNotification(
      {
        userId: partnerId,
        type: NOTIFICATION_TYPE.TRANSACTION_CANCELLED,
        title: "Giao dịch đã bị hủy",
        message: cleanReason
          ? `Giao dịch "${cancelled.listing.title}" đã bị hủy. Lý do: ${cleanReason}`
          : `Giao dịch "${cancelled.listing.title}" đã bị bên còn lại hủy.`,
        link: "/transactions",
      },
      tx,
    );
    return { expired: null, transaction: cancelled };
  });

  if (result.expired) {
    throwExpiredTransactionError(result.expired);
  }
  return result.transaction;
}

/** Thành viên báo tranh chấp để đóng băng mọi thao tác và bộ đếm tự động. */
export async function disputeTransaction(
  actorId: string,
  transactionId: string,
  reason: string,
) {
  const result = await prisma.$transaction(async (tx) => {
    const row = await tx.transaction.findUnique({
      where: { id: transactionId },
      select: TRANSACTION_SELECT,
    });
    if (!row) {
      throw new TransactionServiceError(
        "NOT_FOUND",
        "Không tìm thấy giao dịch.",
        404,
      );
    }
    assertParticipantAndInProgress(actorId, row);
    const expired = await reconcileTransactionRowInTx(tx, row, new Date());
    if (expired) {
      return { expired };
    }

    const reasonCheck = checkDisputeReason(reason);
    if (!reasonCheck.ok) {
      throw new TransactionServiceError(
        reasonCheck.code,
        reasonCheck.message,
        reasonCheck.status,
      );
    }

    const cleanReason = reason.trim();
    const now = new Date();
    const disputed = await tx.transaction.updateMany({
      where: {
        id: transactionId,
        status: TRANSACTION_STATUS.IN_PROGRESS,
        OR: [{ buyerId: actorId }, { sellerId: actorId }],
      },
      data: {
        status: TRANSACTION_STATUS.DISPUTED,
        disputedAt: now,
        disputedById: actorId,
        disputeReason: cleanReason,
      },
    });
    if (disputed.count !== 1) {
      const current = await tx.transaction.findUnique({
        where: { id: transactionId },
        select: TRANSACTION_SELECT,
      });
      if (!current) {
        throw new TransactionServiceError(
          "NOT_FOUND",
          "Không tìm thấy giao dịch.",
          404,
        );
      }
      assertParticipantAndInProgress(actorId, current);
      throw new TransactionServiceError(
        "CONFLICT",
        "Giao dịch vừa được cập nhật. Vui lòng tải lại.",
        409,
      );
    }

    const updated = await tx.transaction.findUnique({
      where: { id: transactionId },
      select: TRANSACTION_SELECT,
    });
    if (!updated) {
      throw new TransactionServiceError(
        "NOT_FOUND",
        "Không tìm thấy giao dịch.",
        404,
      );
    }
    const partnerId =
      actorId === updated.buyerId ? updated.sellerId : updated.buyerId;
    await createNotification(
      {
        userId: partnerId,
        type: NOTIFICATION_TYPE.TRANSACTION_CONFIRMED_BY_PARTNER,
        title: "Giao dịch đã được báo tranh chấp",
        message: `Đối tác đã báo tranh chấp giao dịch "${updated.listing.title}". Lý do: ${cleanReason}. Bộ đếm đã tạm dừng để Admin xử lý.`,
        link: "/transactions",
      },
      tx,
    );
    return { expired: null, transaction: updated };
  });

  if (result.expired) {
    throwExpiredTransactionError(result.expired);
  }
  return result.transaction;
}

export interface ReconcileOptions {
  /** Giới hạn phạm vi đối soát theo thành viên hiện tại để giảm tải truy vấn. */
  userId?: string;
  /** Giới hạn số giao dịch xử lý mỗi lượt (mặc định 50, tối đa 200). */
  batchSize?: number;
}

/**
 * Tự động xử lý các giao dịch IN_PROGRESS bị quá hạn xác nhận (Lazy Reconciliation):
 * - 0/2 bên xác nhận quá 7 ngày -> tự hủy (CANCELLED) & mở khóa tin về ACTIVE (hoặc HIDDEN nếu chủ bị khóa).
 * - 1/2 bên đã xác nhận quá 72 giờ mà bên kia không phản hồi -> tự hoàn tất (COMPLETED) & chốt SOLD/EXCHANGED.
 */
export async function reconcileExpiredTransactions(
  now: Date = new Date(),
  options: ReconcileOptions = {},
) {
  const threshold72h = new Date(
    now.getTime() - TRANSACTION_TIMEOUT_MS.SINGLE_CONFIRMED_AUTO_COMPLETE,
  );
  const take = Math.max(1, Math.min(options.batchSize ?? 50, 200));
  const candidates = await prisma.transaction.findMany({
    where: {
      status: TRANSACTION_STATUS.IN_PROGRESS,
      createdAt: { lte: threshold72h },
      ...(options.userId
        ? {
            OR: [{ buyerId: options.userId }, { sellerId: options.userId }],
          }
        : {}),
    },
    orderBy: { createdAt: "asc" },
    take,
    select: {
      id: true,
      type: true,
      listingId: true,
      secondaryListingId: true,
      buyerId: true,
      sellerId: true,
      buyerConfirmed: true,
      sellerConfirmed: true,
      firstConfirmedAt: true,
      status: true,
      createdAt: true,
      listing: {
        select: { title: true, status: true, seller: { select: { status: true } } },
      },
      secondaryListing: {
        select: { title: true, status: true, seller: { select: { status: true } } },
      },
    },
  });

  let autoCancelledCount = 0;
  let autoCompletedCount = 0;

  for (const row of candidates) {
    const decision = evaluateTransactionDeadline(row, now);
    if (decision.action === "AUTO_CANCEL" || decision.action === "AUTO_COMPLETE") {
      const outcome = await prisma.$transaction((tx) =>
        reconcileTransactionRowInTx(tx, row, now),
      );
      if (outcome === "AUTO_CANCELLED") autoCancelledCount += 1;
      if (outcome === "AUTO_COMPLETED") autoCompletedCount += 1;
    }
  }

  return { autoCancelledCount, autoCompletedCount };
}

/** Gửi thông báo nhắc đối tác vào xác nhận giao dịch đang IN_PROGRESS (giãn cách 12 giờ). */
export async function remindTransactionPartner(
  actorId: string,
  transactionId: string,
) {
  const result = await prisma.$transaction(async (tx) => {
    const current = await tx.transaction.findUnique({
      where: { id: transactionId },
      select: TRANSACTION_SELECT,
    });
    if (!current) {
      throw new TransactionServiceError(
        "NOT_FOUND",
        "Không tìm thấy giao dịch.",
        404,
      );
    }
    assertParticipantAndInProgress(actorId, current);
    const expired = await reconcileTransactionRowInTx(tx, current, new Date());
    if (expired) {
      return { expired };
    }

    const isBuyer = actorId === current.buyerId;
    const partnerConfirmed = isBuyer
      ? current.sellerConfirmed
      : current.buyerConfirmed;
    if (partnerConfirmed) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Đối tác đã xác nhận phần giao dịch của họ rồi.",
        409,
      );
    }

    const now = new Date();
    if (
      current.lastRemindedAt &&
      now.getTime() - current.lastRemindedAt.getTime() <
        TRANSACTION_TIMEOUT_MS.REMINDER_COOLDOWN
    ) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Bạn vừa gửi lời nhắc gần đây. Vui lòng đợi đối tác phản hồi.",
        409,
      );
    }

    const reminderCutoff = new Date(
      now.getTime() - TRANSACTION_TIMEOUT_MS.REMINDER_COOLDOWN,
    );
    const reminderUpdate = await tx.transaction.updateMany({
      where: {
        id: current.id,
        status: TRANSACTION_STATUS.IN_PROGRESS,
        OR: [
          { lastRemindedAt: null },
          { lastRemindedAt: { lt: reminderCutoff } },
        ],
      },
      data: { lastRemindedAt: now },
    });
    if (reminderUpdate.count !== 1) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Bạn vừa gửi lời nhắc gần đây. Vui lòng đợi đối tác phản hồi.",
        409,
      );
    }

    const updated = await tx.transaction.findUnique({
      where: { id: current.id },
      select: TRANSACTION_SELECT,
    });
    if (!updated) {
      throw new TransactionServiceError(
        "NOT_FOUND",
        "Không tìm thấy giao dịch.",
        404,
      );
    }

    const partnerId = isBuyer ? current.sellerId : current.buyerId;
    const actorName = isBuyer
      ? current.buyer.fullName
      : current.seller.fullName;

    await createNotification(
      {
        userId: partnerId,
        type: NOTIFICATION_TYPE.TRANSACTION_CONFIRMED_BY_PARTNER,
        title: "Lời nhắc xác nhận giao dịch",
        message: `${actorName} nhắc bạn xác nhận hoàn tất giao dịch "${current.listing.title}".`,
        link: "/transactions",
      },
      tx,
    );

    return { expired: null, transaction: updated };
  });

  if (result.expired) {
    throwExpiredTransactionError(result.expired);
  }
  return result.transaction;
}

/** Quản trị viên hủy giao dịch treo/tranh chấp -> CANCELLED, mở lại tin về ACTIVE và ghi nhật ký. */
export async function cancelTransactionByAdmin(
  adminId: string,
  transactionId: string,
  reason?: string | null,
) {
  const cleanReason =
    typeof reason === "string" && reason.trim()
      ? reason.trim().slice(0, 500)
      : "Quản trị viên hủy giao dịch treo để mở lại thiết bị.";

  return prisma.$transaction(async (tx) => {
    const row = await tx.transaction.findUnique({
      where: { id: transactionId },
      select: TRANSACTION_SELECT,
    });
    if (!row) {
      throw new TransactionServiceError(
        "NOT_FOUND",
        "Không tìm thấy giao dịch.",
        404,
      );
    }
    if (
      row.status !== TRANSACTION_STATUS.IN_PROGRESS &&
      row.status !== TRANSACTION_STATUS.DISPUTED
    ) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Chỉ có thể hủy giao dịch đang xử lý hoặc đang tranh chấp.",
        409,
      );
    }

    assertTransactionTransition(
      row.status as TransactionStatus,
      TRANSACTION_STATUS.CANCELLED,
    );
    const updatedCount = await tx.transaction.updateMany({
      where: {
        id: row.id,
        status: {
          in: [
            TRANSACTION_STATUS.IN_PROGRESS,
            TRANSACTION_STATUS.DISPUTED,
          ],
        },
      },
      data: {
        status: TRANSACTION_STATUS.CANCELLED,
        resolutionType: TRANSACTION_RESOLUTION_TYPE.ADMIN_CANCELLED,
        resolutionReason: cleanReason,
      },
    });
    if (updatedCount.count !== 1) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Giao dịch vừa được cập nhật. Vui lòng tải lại.",
        409,
      );
    }

    if (row.listing.status === LISTING_STATUS.IN_TRANSACTION) {
      const nextMainStatus = resolveReopenListingStatus(row.listing.seller?.status);
      await tx.listing.updateMany({
        where: { id: row.listingId, status: LISTING_STATUS.IN_TRANSACTION },
        data: { status: nextMainStatus },
      });
    }

    if (
      row.type === TRANSACTION_TYPE.EXCHANGE &&
      row.secondaryListingId &&
      row.secondaryListing?.status === LISTING_STATUS.IN_TRANSACTION
    ) {
      const nextSecondaryStatus = resolveReopenListingStatus(
        row.secondaryListing.seller?.status,
      );
      await tx.listing.updateMany({
        where: {
          id: row.secondaryListingId,
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        data: { status: nextSecondaryStatus },
      });
    }

    const cancelled = await tx.transaction.findUnique({
      where: { id: row.id },
      select: TRANSACTION_SELECT,
    });
    if (!cancelled) {
      throw new TransactionServiceError(
        "NOT_FOUND",
        "Không tìm thấy giao dịch.",
        404,
      );
    }

    await recordAdminAudit(
      {
        adminId,
        action: AUDIT_ACTION.CANCEL_TRANSACTION,
        targetType: AUDIT_TARGET_TYPE.TRANSACTION,
        targetId: row.id,
        reason: cleanReason,
        metadata: {
          listingId: row.listingId,
          secondaryListingId: row.secondaryListingId,
          type: row.type,
        },
      },
      tx,
    );

    await createNotifications(
      [row.buyerId, row.sellerId].map((userId) => ({
        userId,
        type: NOTIFICATION_TYPE.TRANSACTION_CANCELLED,
        title: "Giao dịch đã được Quản trị viên hủy",
        message: `Giao dịch "${row.listing.title}" đã bị hủy bởi Quản trị viên (${cleanReason}). Thiết bị đã được mở bán lại.`,
        link: "/transactions",
      })),
      tx,
    );

    return cancelled;
  });
}

/** Admin phân xử tranh chấp theo hướng hoàn tất và chốt thiết bị. */
export async function completeTransactionByAdmin(
  adminId: string,
  transactionId: string,
  reason: string,
) {
  const cleanReason = reason.trim();
  if (!cleanReason || cleanReason.length > 500) {
    throw new TransactionServiceError(
      "VALIDATION_ERROR",
      "Lý do phân xử bắt buộc và tối đa 500 ký tự.",
      400,
    );
  }

  return prisma.$transaction(async (tx) => {
    const row = await tx.transaction.findUnique({
      where: { id: transactionId },
      select: TRANSACTION_SELECT,
    });
    if (!row) {
      throw new TransactionServiceError(
        "NOT_FOUND",
        "Không tìm thấy giao dịch.",
        404,
      );
    }
    if (row.status !== TRANSACTION_STATUS.DISPUTED) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Chỉ có thể hoàn tất giao dịch đang tranh chấp.",
        409,
      );
    }

    assertTransactionTransition(
      TRANSACTION_STATUS.DISPUTED,
      TRANSACTION_STATUS.COMPLETED,
    );
    const completedAt = new Date();
    const completed = await tx.transaction.updateMany({
      where: {
        id: row.id,
        status: TRANSACTION_STATUS.DISPUTED,
      },
      data: {
        status: TRANSACTION_STATUS.COMPLETED,
        buyerConfirmed: true,
        sellerConfirmed: true,
        completedAt,
        resolutionType: TRANSACTION_RESOLUTION_TYPE.ADMIN_COMPLETED,
        resolutionReason: cleanReason,
      },
    });
    if (completed.count !== 1) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Giao dịch vừa được cập nhật. Vui lòng tải lại.",
        409,
      );
    }

    const listingStatus = getListingStatusOnComplete(
      row.type as TransactionType,
    );
    const listingUpdate = await tx.listing.updateMany({
      where: {
        id: row.listingId,
        status: LISTING_STATUS.IN_TRANSACTION,
      },
      data: { status: listingStatus },
    });
    if (listingUpdate.count !== 1) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Tin đăng chính không còn được khóa cho giao dịch này.",
        409,
      );
    }

    if (row.type === TRANSACTION_TYPE.EXCHANGE) {
      if (!row.secondaryListingId || !row.secondaryListing) {
        throw new TransactionServiceError(
          "CONFLICT",
          "Giao dịch trao đổi phải có đủ hai thiết bị.",
          409,
        );
      }
      const secondaryUpdate = await tx.listing.updateMany({
        where: {
          id: row.secondaryListingId,
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        data: { status: listingStatus },
      });
      if (secondaryUpdate.count !== 1) {
        throw new TransactionServiceError(
          "CONFLICT",
          "Thiết bị trao đổi không còn được khóa cho giao dịch này.",
          409,
        );
      }
    }

    const result = await tx.transaction.findUnique({
      where: { id: row.id },
      select: TRANSACTION_SELECT,
    });
    if (!result) {
      throw new TransactionServiceError(
        "NOT_FOUND",
        "Không tìm thấy giao dịch.",
        404,
      );
    }
    await recordAdminAudit(
      {
        adminId,
        action: AUDIT_ACTION.COMPLETE_TRANSACTION,
        targetType: AUDIT_TARGET_TYPE.TRANSACTION,
        targetId: row.id,
        reason: cleanReason,
        metadata: {
          listingId: row.listingId,
          secondaryListingId: row.secondaryListingId,
          type: row.type,
        },
      },
      tx,
    );
    await createNotifications(
      [row.buyerId, row.sellerId].map((userId) => ({
        userId,
        type: NOTIFICATION_TYPE.TRANSACTION_COMPLETED,
        title: "Giao dịch đã được Admin phân xử hoàn tất",
        message: `Giao dịch "${row.listing.title}" đã được Admin hoàn tất. Lý do: ${cleanReason}`,
        link: "/transactions",
      })),
      tx,
    );
    return result;
  });
}
