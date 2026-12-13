import { Prisma } from "@prisma/client";
import { AuthError } from "@/features/auth/errors";
import { fail, handleApiError, type ApiErrorCode } from "@/lib/api-response";
import {
  AUDIT_ACTION,
  AUDIT_TARGET_TYPE,
  LISTING_STATUS,
  NOTIFICATION_TYPE,
  PURCHASE_REQUEST_STATUS,
  TRANSACTION_STATUS,
  TRANSACTION_TIMEOUT_MS,
  TRANSACTION_TYPE,
  type ListingStatus,
  type PurchaseRequestStatus,
  type TransactionStatus,
  type TransactionType,
} from "@/lib/constants";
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
  completedAt: true,
  createdAt: true,
  listing: {
    select: {
      id: true,
      title: true,
      price: true,
      status: true,
      imagesJson: true,
    },
  },
  secondaryListing: {
    select: {
      id: true,
      title: true,
      price: true,
      status: true,
      imagesJson: true,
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

/** Người bán chấp nhận yêu cầu mua -> khóa tin & tạo Transaction IN_PROGRESS. */
export async function acceptPurchaseRequest(
  sellerUserId: string,
  requestId: string,
) {
  return prisma.$transaction(async (tx) => {
    const req = await tx.purchaseRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        listingId: true,
        buyerId: true,
        status: true,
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

    await tx.purchaseRequest.update({
      where: { id: req.id },
      data: { status: PURCHASE_REQUEST_STATUS.ACCEPTED },
    });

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

    return transaction;
  });
}

/** Người bán từ chối yêu cầu mua đang PENDING. */
export async function rejectPurchaseRequest(
  sellerUserId: string,
  requestId: string,
) {
  return prisma.$transaction(async (tx) => {
    const req = await tx.purchaseRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        buyerId: true,
        status: true,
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

    const rejectedRequest = await tx.purchaseRequest.update({
      where: { id: req.id },
      data: { status: PURCHASE_REQUEST_STATUS.REJECTED },
      select: { id: true, status: true },
    });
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
    return rejectedRequest;
  });
}

/** Lịch sử & đơn giao dịch của user theo vai trò buyer, seller hoặc all. */
export async function listUserTransactions(
  userId: string,
  role: "all" | "buyer" | "seller" = "all",
  type?: TransactionType,
  status?: TransactionStatus,
) {
  // Tự động đối soát các giao dịch quá hạn (0/2 sau 7 ngày -> hủy; 1/2 sau 72h -> hoàn tất)
  await reconcileExpiredTransactions();

  const roleFilter: Prisma.TransactionWhereInput =
    role === "buyer"
      ? { buyerId: userId }
      : role === "seller"
        ? { sellerId: userId }
        : { OR: [{ buyerId: userId }, { sellerId: userId }] };
  const where: Prisma.TransactionWhereInput = {
    ...roleFilter,
    ...(type ? { type } : {}),
    ...(status ? { status } : {}),
  };

  return prisma.transaction.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: TRANSACTION_SELECT,
  });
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
  if (txRow.type === TRANSACTION_TYPE.PURCHASE) {
    const check = checkCanActOnTransaction({
      actorId,
      buyerId: txRow.buyerId,
      sellerId: txRow.sellerId,
      status: txRow.status as TransactionStatus,
      type: TRANSACTION_TYPE.PURCHASE,
    });
    if (!check.ok) {
      throw new TransactionServiceError(check.code, check.message, check.status);
    }
    return;
  }

  if (actorId !== txRow.buyerId && actorId !== txRow.sellerId) {
    throw new TransactionServiceError(
      "FORBIDDEN",
      "Bạn không thuộc giao dịch này.",
      403,
    );
  }
  if (txRow.status !== TRANSACTION_STATUS.IN_PROGRESS) {
    throw new TransactionServiceError(
      "CONFLICT",
      "Giao dịch không còn ở trạng thái đang thực hiện.",
      409,
    );
  }
}

/** Một bên xác nhận hoàn tất giao dịch; đủ 2 bên -> COMPLETED + SOLD/EXCHANGED. */
export async function confirmTransaction(actorId: string, transactionId: string) {
  return prisma.$transaction(async (tx) => {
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
        return current;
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
        ...row,
        firstConfirmedAt,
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
    return completed;
  });
}

/** Hủy giao dịch đang IN_PROGRESS -> CANCELLED và mở lại thiết bị về ACTIVE. */
export async function cancelTransaction(actorId: string, transactionId: string) {
  return prisma.$transaction(async (tx) => {
    const cancellation = await tx.transaction.updateMany({
      where: {
        id: transactionId,
        status: TRANSACTION_STATUS.IN_PROGRESS,
        OR: [{ buyerId: actorId }, { sellerId: actorId }],
      },
      data: { status: TRANSACTION_STATUS.CANCELLED },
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

    // Ghi nhận mốc thời gian bên đầu tiên xác nhận để tính đếm ngược 72 giờ tự hoàn tất
    await tx.transaction.updateMany({
      where: {
        id: transactionId,
        firstConfirmedAt: null,
      },
      data: { firstConfirmedAt: new Date() },
    });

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
    assertTransactionTransition(
      TRANSACTION_STATUS.IN_PROGRESS,
      TRANSACTION_STATUS.CANCELLED,
    );

    if (
      row.type === TRANSACTION_TYPE.EXCHANGE &&
      (!row.secondaryListingId ||
        !row.secondaryListing ||
        row.listing.status !== LISTING_STATUS.IN_TRANSACTION ||
        row.secondaryListing.status !== LISTING_STATUS.IN_TRANSACTION)
    ) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Giao dịch trao đổi phải có đủ hai thiết bị đang được khóa.",
        409,
      );
    }

    if (row.listing.status === LISTING_STATUS.IN_TRANSACTION) {
      assertListingTransition(
        row.listing.status as ListingStatus,
        LISTING_STATUS.ACTIVE,
      );
      const listingUpdate = await tx.listing.updateMany({
        where: {
          id: row.listingId,
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        data: { status: LISTING_STATUS.ACTIVE },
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
      row.type === TRANSACTION_TYPE.EXCHANGE &&
      row.secondaryListingId &&
      row.secondaryListing?.status === LISTING_STATUS.IN_TRANSACTION
    ) {
      assertListingTransition(
        row.secondaryListing.status as ListingStatus,
        LISTING_STATUS.ACTIVE,
      );
      const secondaryListingUpdate = await tx.listing.updateMany({
        where: {
          id: row.secondaryListingId,
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        data: { status: LISTING_STATUS.ACTIVE },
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
    const partnerId =
      actorId === cancelled.buyerId ? cancelled.sellerId : cancelled.buyerId;
    await createNotification(
      {
        userId: partnerId,
        type: NOTIFICATION_TYPE.TRANSACTION_CANCELLED,
        title: "Giao dịch đã bị hủy",
        message: `Giao dịch "${cancelled.listing.title}" đã bị bên còn lại hủy.`,
        link: "/transactions",
      },
      tx,
    );
    return cancelled;
  });
}

/**
 * Tự động xử lý các giao dịch IN_PROGRESS bị quá hạn xác nhận (Lazy Reconciliation):
 * - 0/2 bên xác nhận quá 7 ngày -> tự hủy (CANCELLED) & mở khóa tin về ACTIVE.
 * - 1/2 bên đã xác nhận quá 72 giờ mà bên kia không phản hồi -> tự hoàn tất (COMPLETED) & chốt SOLD/EXCHANGED.
 */
export async function reconcileExpiredTransactions(now: Date = new Date()) {
  const threshold72h = new Date(
    now.getTime() - TRANSACTION_TIMEOUT_MS.SINGLE_CONFIRMED_AUTO_COMPLETE,
  );
  const candidates = await prisma.transaction.findMany({
    where: {
      status: TRANSACTION_STATUS.IN_PROGRESS,
      createdAt: { lte: threshold72h },
    },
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
      listing: { select: { title: true, status: true } },
      secondaryListing: { select: { title: true, status: true } },
    },
  });

  let autoCancelledCount = 0;
  let autoCompletedCount = 0;

  for (const row of candidates) {
    const decision = evaluateTransactionDeadline(row, now);
    if (decision.action === "AUTO_CANCEL") {
      const done = await prisma.$transaction(async (tx) => {
        const updated = await tx.transaction.updateMany({
          where: {
            id: row.id,
            status: TRANSACTION_STATUS.IN_PROGRESS,
            buyerConfirmed: false,
            sellerConfirmed: false,
          },
          data: { status: TRANSACTION_STATUS.CANCELLED },
        });
        if (updated.count !== 1) return false;

        await tx.listing.updateMany({
          where: { id: row.listingId, status: LISTING_STATUS.IN_TRANSACTION },
          data: { status: LISTING_STATUS.ACTIVE },
        });
        if (row.type === TRANSACTION_TYPE.EXCHANGE && row.secondaryListingId) {
          await tx.listing.updateMany({
            where: {
              id: row.secondaryListingId,
              status: LISTING_STATUS.IN_TRANSACTION,
            },
            data: { status: LISTING_STATUS.ACTIVE },
          });
        }

        await createNotifications(
          [row.buyerId, row.sellerId].map((userId) => ({
            userId,
            type: NOTIFICATION_TYPE.TRANSACTION_CANCELLED,
            title: "Giao dịch tự động hủy do quá hạn",
            message: `Giao dịch "${row.listing.title}" đã tự động hủy sau 7 ngày chưa có bên nào xác nhận. Thiết bị đã được mở bán trở lại.`,
            link: "/transactions",
          })),
          tx,
        );
        return true;
      });
      if (done) autoCancelledCount += 1;
    } else if (decision.action === "AUTO_COMPLETE") {
      const nextListingStatus = getListingStatusOnComplete(
        row.type as TransactionType,
      );
      const done = await prisma.$transaction(async (tx) => {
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
          },
        });
        if (updated.count !== 1) return false;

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
        return true;
      });
      if (done) autoCompletedCount += 1;
    }
  }

  return { autoCancelledCount, autoCompletedCount };
}

/** Gửi thông báo nhắc đối tác vào xác nhận giao dịch đang IN_PROGRESS (giãn cách 12 giờ). */
export async function remindTransactionPartner(
  actorId: string,
  transactionId: string,
) {
  return prisma.$transaction(async (tx) => {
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

    const updated = await tx.transaction.update({
      where: { id: current.id },
      data: { lastRemindedAt: now },
      select: TRANSACTION_SELECT,
    });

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

    return updated;
  });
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
    if (row.status !== TRANSACTION_STATUS.IN_PROGRESS) {
      throw new TransactionServiceError(
        "CONFLICT",
        "Chỉ có thể hủy giao dịch đang ở trạng thái đang xử lý.",
        409,
      );
    }

    const updated = await tx.transaction.update({
      where: { id: row.id },
      data: { status: TRANSACTION_STATUS.CANCELLED },
      select: TRANSACTION_SELECT,
    });

    if (row.listing.status === LISTING_STATUS.IN_TRANSACTION) {
      await tx.listing.updateMany({
        where: { id: row.listingId, status: LISTING_STATUS.IN_TRANSACTION },
        data: { status: LISTING_STATUS.ACTIVE },
      });
    }
    if (
      row.type === TRANSACTION_TYPE.EXCHANGE &&
      row.secondaryListingId &&
      row.secondaryListing?.status === LISTING_STATUS.IN_TRANSACTION
    ) {
      await tx.listing.updateMany({
        where: {
          id: row.secondaryListingId,
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        data: { status: LISTING_STATUS.ACTIVE },
      });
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

    return updated;
  });
}
