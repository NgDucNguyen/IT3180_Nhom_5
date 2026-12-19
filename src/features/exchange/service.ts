import { Prisma } from "@prisma/client";
import { AuthError } from "@/features/auth/errors";
import { fail, getPagination, handleApiError, type ApiErrorCode } from "@/lib/api-response";
import {
  EXCHANGE_OFFER_STATUS,
  LISTING_STATUS,
  NOTIFICATION_TYPE,
  PURCHASE_REQUEST_STATUS,
  ROLES,
  TRANSACTION_STATUS,
  TRANSACTION_TYPE,
  USER_STATUS,
  type ExchangeOfferStatus,
  type ListingStatus,
} from "@/lib/constants";
import {
  assertExchangeOfferTransition,
  assertListingTransition,
} from "@/lib/listing-state";
import { createNotification, createNotifications } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import {
  EXCHANGE_PENDING_TTL_MS,
  MAX_PENDING_OFFERS_PER_LISTING,
  validateCreateExchangeOffer,
  validateExchangeOfferChanges,
  type ExchangeOfferChanges,
} from "./validation";
import { runExchangeWrite } from "./write-queue";

export class ExchangeError extends Error {
  constructor(
    public code: ApiErrorCode,
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

/** Chỉ thành viên USER/SELLER tham gia trao đổi; ADMIN chỉ kiểm duyệt. */
export function assertExchangeMember(user: { role: string }) {
  if (user.role === ROLES.ADMIN) {
    throw new ExchangeError("FORBIDDEN", "Tài khoản Quản trị viên không tham gia trao đổi thiết bị.", 403);
  }
}

/**
 * Đối soát khi truy cập, không phải tác vụ nền. Dùng CANCELLED hiện có để
 * tránh thêm trạng thái/schema chung. Đổi trạng thái và thông báo cùng tx.
 */
export async function reconcileExpiredExchangeOffers(userId: string, now = new Date()) {
  return runExchangeWrite(() => prisma.$transaction(async (tx) => {
    const expiredWhere: Prisma.ExchangeOfferWhereInput = {
      status: EXCHANGE_OFFER_STATUS.PENDING,
      createdAt: { lte: new Date(now.getTime() - EXCHANGE_PENDING_TTL_MS) },
      OR: [{ proposerId: userId }, { receiverId: userId }],
    };
    const expired = await tx.exchangeOffer.findMany({
      where: expiredWhere,
      select: { id: true, proposerId: true, receiverId: true,
        targetListing: { select: { title: true } },
        offeredListing: { select: { title: true } } },
    });
    if (expired.length === 0) return 0;
    const transitioned: typeof expired = [];
    for (const offer of expired) {
      const cancelled = await tx.exchangeOffer.updateMany({
        where: { ...expiredWhere, id: offer.id },
        data: { status: EXCHANGE_OFFER_STATUS.CANCELLED },
      });
      // Tab khác hoặc luồng nghiệp vụ khác đã xử lý: bỏ qua, không báo lặp.
      if (cancelled.count === 1) transitioned.push(offer);
    }
    if (!transitioned.length) return 0;
    await createNotifications(transitioned.flatMap((offer) =>
      [offer.proposerId, offer.receiverId].map((userId) => ({
        userId,
        type: NOTIFICATION_TYPE.EXCHANGE_OFFER_CANCELLED,
        title: "Đề nghị trao đổi đã hết hạn",
        message: `Đề nghị đổi ${offer.offeredListing.title} lấy ${offer.targetListing.title} đã tự hủy sau 7 ngày chưa phản hồi.`,
        link: "/exchanges",
      }))), tx);
    return transitioned.length;
  }));
}

export function exchangeErrorResponse(error: unknown) {
  const response =
    error instanceof ExchangeError || error instanceof AuthError
      ? fail(error.code, error.message, error.status)
      : error instanceof Prisma.PrismaClientKnownRequestError &&
          ["P2034", "P1008", "P2028"].includes(error.code)
        ? fail("CONFLICT", "Dữ liệu vừa thay đổi. Vui lòng tải lại và thử lại.", 409)
      : handleApiError(error);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

const EXCHANGE_OFFER_SELECT = {
  id: true,
  targetListingId: true,
  offeredListingId: true,
  proposerId: true,
  receiverId: true,
  cashTopUp: true,
  message: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  targetListing: {
    select: {
      id: true,
      title: true,
      price: true,
      status: true,
      allowExchange: true,
      imagesJson: true,
      sellerId: true,
      condition: true,
      specsJson: true,
    },
  },
  offeredListing: {
    select: {
      id: true,
      title: true,
      price: true,
      status: true,
      allowExchange: true,
      imagesJson: true,
      sellerId: true,
      condition: true,
      specsJson: true,
    },
  },
  proposer: {
    select: {
      id: true,
      fullName: true,
    },
  },
  receiver: {
    select: {
      id: true,
      fullName: true,
    },
  },
  transaction: { select: { id: true, status: true } },
} satisfies Prisma.ExchangeOfferSelect;

export type ExchangeOfferDTO = Prisma.ExchangeOfferGetPayload<{
  select: typeof EXCHANGE_OFFER_SELECT;
}>;

/** Kiểm tra cả đối tác, kể cả khi người đó không trực tiếp gửi request hiện tại. */
async function assertActiveParticipants(tx: Prisma.TransactionClient, proposerId: string, receiverId: string) {
  const participants = await tx.user.findMany({
    where: { id: { in: [proposerId, receiverId] } },
    select: { id: true, status: true, role: true },
  });
  if (participants.length !== 2 || participants.some((user) => user.status !== USER_STATUS.ACTIVE || user.role === ROLES.ADMIN)) {
    throw new ExchangeError("FORBIDDEN", "Cả hai tài khoản phải đang hoạt động để trao đổi thiết bị.", 403);
  }
}

export async function parseExchangeOfferChanges(request: Request) {
  let body: unknown;
  try { body = await request.json(); }
  catch { throw new ExchangeError("VALIDATION_ERROR", "Nội dung JSON không hợp lệ.", 400); }
  const result = validateExchangeOfferChanges(body);
  if (!result.valid) throw new ExchangeError("VALIDATION_ERROR", result.message, 400);
  return result.data;
}

export async function parseExchangeOfferInput(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ExchangeError("VALIDATION_ERROR", "Nội dung JSON không hợp lệ.", 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ExchangeError("VALIDATION_ERROR", "Dữ liệu không hợp lệ.", 400);
  }
  const input = body as Record<string, unknown>;
  const targetListingId =
    typeof input.targetListingId === "string"
      ? input.targetListingId.trim()
      : "";
  const offeredListingId =
    typeof input.offeredListingId === "string"
      ? input.offeredListingId.trim()
      : "";

  if (!targetListingId || !offeredListingId) {
    throw new ExchangeError(
      "VALIDATION_ERROR",
      "Vui lòng chọn đủ thiết bị mục tiêu và thiết bị đem đi đổi.",
      400,
    );
  }

  if (input.cashTopUp !== undefined && typeof input.cashTopUp !== "number") {
    throw new ExchangeError("VALIDATION_ERROR", "Tiền bù phải là số nguyên VND.", 400);
  }
  const cashTopUp = input.cashTopUp === undefined ? 0 : input.cashTopUp;

  let message: string | null = null;
  if (input.message !== undefined && input.message !== null) {
    if (typeof input.message !== "string") {
      throw new ExchangeError("VALIDATION_ERROR", "Lời nhắn không hợp lệ.", 400);
    }
    const trimmed = input.message.trim();
    if (trimmed.length > 500) {
      throw new ExchangeError("VALIDATION_ERROR", "Lời nhắn tối đa 500 ký tự.", 400);
    }
    message = trimmed || null;
  }

  return { targetListingId, offeredListingId, cashTopUp, message };
}

/** Tạo đề nghị trao đổi mới (cần có sản phẩm ACTIVE của mình đem đổi). */
export async function createExchangeOffer(
  proposerId: string,
  input: {
    targetListingId: string;
    offeredListingId: string;
    cashTopUp: number;
    message: string | null;
  },
) {
  await reconcileExpiredExchangeOffers(proposerId);
  return runExchangeWrite(() => prisma.$transaction(async (tx) => {
    const [target, offered, existingPending, pendingCount] = await Promise.all([
      tx.listing.findUnique({
        where: { id: input.targetListingId },
        select: { id: true, title: true, sellerId: true, status: true, allowExchange: true },
      }),
      tx.listing.findUnique({
        where: { id: input.offeredListingId },
        select: { id: true, sellerId: true, status: true, allowExchange: true },
      }),
      tx.exchangeOffer.findFirst({
        where: {
          OR: [
            { targetListingId: input.targetListingId, offeredListingId: input.offeredListingId },
            { targetListingId: input.offeredListingId, offeredListingId: input.targetListingId },
          ],
          status: EXCHANGE_OFFER_STATUS.PENDING,
        },
        select: { id: true },
      }),
      tx.exchangeOffer.count({
        where: { offeredListingId: input.offeredListingId, status: EXCHANGE_OFFER_STATUS.PENDING },
      }),
    ]);

    if (!target || !offered) {
      throw new ExchangeError(
        "NOT_FOUND",
        "Không tìm thấy thiết bị mục tiêu hoặc thiết bị đem đổi.",
        404,
      );
    }

    const check = validateCreateExchangeOffer({
      proposerId,
      targetListing: {
        id: target.id,
        sellerId: target.sellerId,
        status: target.status as ListingStatus,
        allowExchange: target.allowExchange,
      },
      offeredListing: {
        id: offered.id,
        sellerId: offered.sellerId,
        status: offered.status as ListingStatus,
        allowExchange: offered.allowExchange,
      },
      cashTopUp: input.cashTopUp,
      hasPendingOffer: Boolean(existingPending),
    });

    if (!check.valid) {
      const status =
        check.code === "FORBIDDEN" ? 403 : check.code === "CONFLICT" ? 409 : 400;
      throw new ExchangeError(check.code, check.message, status);
    }

    await assertActiveParticipants(tx, proposerId, target.sellerId);

    if (pendingCount >= MAX_PENDING_OFFERS_PER_LISTING) {
      throw new ExchangeError("CONFLICT", "Mỗi thiết bị chỉ được có tối đa 5 đề nghị đang chờ. Hãy hủy hoặc chờ xử lý đề nghị cũ.", 409);
    }

    const offer = await tx.exchangeOffer.create({
      data: {
        targetListingId: target.id,
        offeredListingId: offered.id,
        proposerId,
        receiverId: target.sellerId,
        cashTopUp: input.cashTopUp,
        message: input.message,
        status: EXCHANGE_OFFER_STATUS.PENDING,
      },
      select: EXCHANGE_OFFER_SELECT,
    });

    await createNotification({
      userId: target.sellerId,
      type: NOTIFICATION_TYPE.EXCHANGE_OFFER_RECEIVED,
      title: "Có đề nghị trao đổi mới",
      message: `Bạn nhận được đề nghị trao đổi cho thiết bị ${target.title}.`,
      link: "/exchanges",
    }, tx);
    return offer;
  }));
}

/** Danh sách đề nghị trao đổi đã gửi (sent) hoặc đã nhận (received). */
export async function listExchangeOffers(
  userId: string,
  box: "sent" | "received" | "all" = "all",
) {
  await reconcileExpiredExchangeOffers(userId);
  const where: Prisma.ExchangeOfferWhereInput =
    box === "sent"
      ? { proposerId: userId }
      : box === "received"
        ? { receiverId: userId }
        : { OR: [{ proposerId: userId }, { receiverId: userId }] };

  return prisma.exchangeOffer.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: EXCHANGE_OFFER_SELECT,
  });
}

/** Phân trang riêng cho API; giữ hàm danh sách cũ để trang server tiếp tục dùng. */
export async function listExchangeOffersPage(userId: string, params: URLSearchParams) {
  const box = params.get("box") ?? "sent";
  if (box !== "sent" && box !== "received" && box !== "all") {
    throw new ExchangeError("VALIDATION_ERROR", "Hộp đề nghị không hợp lệ.", 400);
  }
  await reconcileExpiredExchangeOffers(userId);
  const where: Prisma.ExchangeOfferWhereInput = box === "all"
    ? { OR: [{ proposerId: userId }, { receiverId: userId }] }
    : box === "sent" ? { proposerId: userId } : { receiverId: userId };
  const { page, limit, skip } = getPagination(params);
  return prisma.$transaction(async (tx) => ({
    items: await tx.exchangeOffer.findMany({ where, skip, take: limit,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }], select: EXCHANGE_OFFER_SELECT }),
    page, limit, total: await tx.exchangeOffer.count({ where }),
  }));
}

/** Người nhận đồng ý trao đổi -> khóa đồng thời cả 2 thiết bị & sinh Transaction EXCHANGE. */
export async function acceptExchangeOffer(receiverId: string, offerId: string) {
  await reconcileExpiredExchangeOffers(receiverId);
  return runExchangeWrite(() => prisma.$transaction(async (tx) => {
    const offer = await tx.exchangeOffer.findUnique({
      where: { id: offerId },
      select: {
        id: true,
        proposerId: true,
        receiverId: true,
        status: true,
        createdAt: true,
        targetListingId: true,
        offeredListingId: true,
        targetListing: { select: { title: true, status: true, sellerId: true, allowExchange: true } },
        offeredListing: { select: { status: true, sellerId: true } },
        transaction: { select: { id: true } },
      },
    });

    if (!offer) {
      throw new ExchangeError("NOT_FOUND", "Không tìm thấy đề nghị trao đổi.", 404);
    }
    if (offer.receiverId !== receiverId || offer.targetListing.sellerId !== receiverId) {
      throw new ExchangeError(
        "FORBIDDEN",
        "Chỉ chủ thiết bị mục tiêu mới được chấp nhận đề nghị này.",
        403,
      );
    }
    if (offer.createdAt.getTime() <= Date.now() - EXCHANGE_PENDING_TTL_MS) {
      throw new ExchangeError("CONFLICT", "Đề nghị đã hết hạn sau 7 ngày. Vui lòng tải lại.", 409);
    }
    if (offer.transaction) {
      throw new ExchangeError("CONFLICT", "Đề nghị này đã tạo giao dịch.", 409);
    }
    if (offer.offeredListing.sellerId !== offer.proposerId ||
        offer.proposerId === receiverId || offer.targetListingId === offer.offeredListingId ||
        !offer.targetListing.allowExchange) {
      throw new ExchangeError("CONFLICT", "Thiết bị không còn đáp ứng điều kiện trao đổi.", 409);
    }

    await assertActiveParticipants(tx, offer.proposerId, offer.receiverId);

    try {
      assertExchangeOfferTransition(
        offer.status as ExchangeOfferStatus,
        EXCHANGE_OFFER_STATUS.ACCEPTED,
      );
      assertListingTransition(
        offer.targetListing.status as ListingStatus,
        LISTING_STATUS.IN_TRANSACTION,
      );
      assertListingTransition(
        offer.offeredListing.status as ListingStatus,
        LISTING_STATUS.IN_TRANSACTION,
      );
    } catch {
      throw new ExchangeError(
        "CONFLICT",
        "Đề nghị hoặc một trong hai thiết bị không còn ở trạng thái sẵn sàng.",
        409,
      );
    }

    const lockTarget = await tx.listing.updateMany({
      where: { id: offer.targetListingId, status: LISTING_STATUS.ACTIVE },
      data: { status: LISTING_STATUS.IN_TRANSACTION },
    });
    const lockOffered = await tx.listing.updateMany({
      where: { id: offer.offeredListingId, status: LISTING_STATUS.ACTIVE },
      data: { status: LISTING_STATUS.IN_TRANSACTION },
    });

    if (lockTarget.count !== 1 || lockOffered.count !== 1) {
      throw new ExchangeError(
        "CONFLICT",
        "Thiết bị vừa chuyển trạng thái. Không thể khóa giao dịch.",
        409,
      );
    }

    const accepted = await tx.exchangeOffer.updateMany({
      where: { id: offer.id, status: EXCHANGE_OFFER_STATUS.PENDING },
      data: { status: EXCHANGE_OFFER_STATUS.ACCEPTED },
    });
    if (accepted.count !== 1) {
      throw new ExchangeError("CONFLICT", "Đề nghị vừa được xử lý.", 409);
    }

    // Đọc chính xác người gửi các yêu cầu cạnh tranh trước khi đổi trạng thái.
    const competingOfferWhere: Prisma.ExchangeOfferWhereInput = {
      id: { not: offer.id },
      status: EXCHANGE_OFFER_STATUS.PENDING,
      OR: [
        { targetListingId: offer.targetListingId },
        { offeredListingId: offer.targetListingId },
        { targetListingId: offer.offeredListingId },
        { offeredListingId: offer.offeredListingId },
      ],
    };
    const competingPurchaseWhere: Prisma.PurchaseRequestWhereInput = {
      listingId: { in: [offer.targetListingId, offer.offeredListingId] },
      status: PURCHASE_REQUEST_STATUS.PENDING,
    };
    const competingOffers = await tx.exchangeOffer.findMany({
      where: competingOfferWhere,
      select: { id: true, proposerId: true, receiverId: true,
        targetListing: { select: { title: true } }, offeredListing: { select: { title: true } } },
    });
    const competingPurchases = await tx.purchaseRequest.findMany({
      where: competingPurchaseWhere,
      select: { id: true, buyerId: true, listing: { select: { title: true } } },
    });
    const rejectedOffers = await tx.exchangeOffer.updateMany({
      where: {
        id: { in: competingOffers.map((item) => item.id) },
        status: EXCHANGE_OFFER_STATUS.PENDING,
      },
      data: { status: EXCHANGE_OFFER_STATUS.REJECTED },
    });
    const rejectedPurchases = await tx.purchaseRequest.updateMany({
      where: {
        id: { in: competingPurchases.map((item) => item.id) },
        status: PURCHASE_REQUEST_STATUS.PENDING,
      },
      data: { status: PURCHASE_REQUEST_STATUS.REJECTED },
    });
    if (rejectedOffers.count !== competingOffers.length ||
        rejectedPurchases.count !== competingPurchases.length) {
      throw new ExchangeError("CONFLICT", "Yêu cầu cạnh tranh vừa thay đổi. Vui lòng tải lại.", 409);
    }

    const transaction = await tx.transaction.create({
      data: {
        type: TRANSACTION_TYPE.EXCHANGE,
        listingId: offer.targetListingId,
        secondaryListingId: offer.offeredListingId,
        buyerId: offer.proposerId,
        sellerId: offer.receiverId,
        exchangeOfferId: offer.id,
        status: TRANSACTION_STATUS.IN_PROGRESS,
      },
      select: { id: true, status: true, type: true, listingId: true, secondaryListingId: true,
        exchangeOfferId: true, buyerId: true, sellerId: true },
    });

    await createNotification({
      userId: offer.proposerId,
      type: NOTIFICATION_TYPE.EXCHANGE_OFFER_ACCEPTED,
      title: "Đề nghị trao đổi đã được chấp nhận",
      message: `Đề nghị trao đổi thiết bị ${offer.targetListing.title} đã tạo giao dịch.`,
      link: "/transactions",
    }, tx);
    // Báo đối tác bên ngoài giao dịch chính, tránh chỉ báo lại người đang đổi máy.
    const participants = new Set([offer.proposerId, offer.receiverId]);
    await createNotifications([
      ...competingOffers.map((item) => ({
        userId: participants.has(item.proposerId) && !participants.has(item.receiverId)
          ? item.receiverId : item.proposerId,
        type: NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED,
        title: "Đề nghị trao đổi bị từ chối tự động",
        message: `Đề nghị đổi ${item.offeredListing.title} lấy ${item.targetListing.title} bị từ chối vì một thiết bị đã tham gia giao dịch khác.`,
        link: "/exchanges",
      })),
      ...competingPurchases.map((item) => ({
        userId: item.buyerId,
        type: NOTIFICATION_TYPE.PURCHASE_REQUEST_REJECTED,
        title: "Yêu cầu mua bị từ chối tự động",
        message: `Yêu cầu mua ${item.listing.title} bị từ chối vì thiết bị đã tham gia giao dịch trao đổi.`,
        link: "/buyer/requests",
      })),
    ], tx);
    return transaction;
  }));
}

/** Người nhận từ chối hoặc người đề nghị hủy đề nghị trao đổi PENDING. */
export async function updateExchangeOfferStatus(
  actorId: string,
  offerId: string,
  action: "reject" | "cancel",
) {
  await reconcileExpiredExchangeOffers(actorId);
  return runExchangeWrite(() => prisma.$transaction(async (tx) => {
    const offer = await tx.exchangeOffer.findUnique({
      where: { id: offerId },
      select: { id: true, proposerId: true, receiverId: true, status: true, createdAt: true,
        targetListing: { select: { title: true } }, offeredListing: { select: { title: true } } },
    });
    if (!offer) {
      throw new ExchangeError("NOT_FOUND", "Không tìm thấy đề nghị trao đổi.", 404);
    }

    if (action === "reject" && offer.receiverId !== actorId) {
      throw new ExchangeError(
        "FORBIDDEN",
        "Chỉ người nhận đề nghị mới có quyền từ chối.",
        403,
      );
    }
    if (action === "cancel" && offer.proposerId !== actorId) {
      throw new ExchangeError(
        "FORBIDDEN",
        "Chỉ người gửi đề nghị mới có quyền hủy.",
        403,
      );
    }

    if (offer.createdAt.getTime() <= Date.now() - EXCHANGE_PENDING_TTL_MS) {
      throw new ExchangeError("CONFLICT", "Đề nghị đã hết hạn sau 7 ngày. Vui lòng tải lại.", 409);
    }

    const nextStatus =
      action === "reject"
        ? EXCHANGE_OFFER_STATUS.REJECTED
        : EXCHANGE_OFFER_STATUS.CANCELLED;

    try {
      assertExchangeOfferTransition(
        offer.status as ExchangeOfferStatus,
        nextStatus,
      );
    } catch {
      throw new ExchangeError(
        "CONFLICT",
        "Chỉ xử lý được đề nghị đang chờ phản hồi.",
        409,
      );
    }

    const updated = await tx.exchangeOffer.updateMany({
      where: { id: offer.id, status: EXCHANGE_OFFER_STATUS.PENDING },
      data: { status: nextStatus },
    });
    if (updated.count !== 1) throw new ExchangeError("CONFLICT", "Đề nghị vừa được xử lý.", 409);
    await createNotification({
      userId: action === "reject" ? offer.proposerId : offer.receiverId,
      type: action === "reject"
        ? NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED
        : NOTIFICATION_TYPE.EXCHANGE_OFFER_CANCELLED,
      title: action === "reject" ? "Đề nghị trao đổi đã bị từ chối" : "Đề nghị trao đổi đã bị hủy",
      message: action === "reject"
        ? `Người nhận đã từ chối đề nghị đổi ${offer.offeredListing.title} lấy ${offer.targetListing.title} của bạn.`
        : `Người gửi đã hủy đề nghị đổi ${offer.offeredListing.title} lấy ${offer.targetListing.title}.`,
      link: "/exchanges",
    }, tx);
    return tx.exchangeOffer.findUniqueOrThrow({ where: { id: offer.id }, select: EXCHANGE_OFFER_SELECT });
  }));
}

/** Chỉnh thỏa thuận còn hiệu lực; thời gian chỉnh sửa không gia hạn đề nghị. */
export async function editExchangeOffer(proposerId: string, offerId: string, changes: ExchangeOfferChanges) {
  const validated = validateExchangeOfferChanges(changes);
  if (!validated.valid) throw new ExchangeError("VALIDATION_ERROR", validated.message, 400);
  await reconcileExpiredExchangeOffers(proposerId);
  return runExchangeWrite(() => prisma.$transaction(async (tx) => {
    const offer = await tx.exchangeOffer.findUnique({ where: { id: offerId }, select: EXCHANGE_OFFER_SELECT });
    if (!offer) throw new ExchangeError("NOT_FOUND", "Không tìm thấy đề nghị trao đổi.", 404);
    if (offer.proposerId !== proposerId) {
      throw new ExchangeError("FORBIDDEN", "Chỉ người gửi được chỉnh sửa đề nghị trao đổi.", 403);
    }
    const cutoff = new Date(Date.now() - EXCHANGE_PENDING_TTL_MS);
    if (offer.status !== EXCHANGE_OFFER_STATUS.PENDING || offer.createdAt <= cutoff || offer.transaction) {
      throw new ExchangeError("CONFLICT", "Chỉ chỉnh sửa được đề nghị đang chờ và còn hiệu lực. Vui lòng tải lại.", 409);
    }
    await assertActiveParticipants(tx, offer.proposerId, offer.receiverId);
    if (offer.targetListing.sellerId !== offer.receiverId || offer.offeredListing.sellerId !== proposerId
      || offer.targetListing.status !== LISTING_STATUS.ACTIVE || offer.offeredListing.status !== LISTING_STATUS.ACTIVE
      || !offer.targetListing.allowExchange) {
      throw new ExchangeError("CONFLICT", "Một thiết bị không còn đáp ứng điều kiện trao đổi.", 409);
    }
    const next = validated.data;
    if ((next.cashTopUp === undefined || next.cashTopUp === offer.cashTopUp)
      && (next.message === undefined || next.message === offer.message)) return offer;
    const updated = await tx.exchangeOffer.updateMany({
      where: { id: offer.id, proposerId, status: EXCHANGE_OFFER_STATUS.PENDING,
        createdAt: { gt: cutoff }, updatedAt: offer.updatedAt },
      data: next,
    });
    if (updated.count !== 1) throw new ExchangeError("CONFLICT", "Đề nghị vừa thay đổi. Vui lòng tải lại trước khi chỉnh sửa.", 409);
    await createNotification({
      userId: offer.receiverId,
      type: NOTIFICATION_TYPE.EXCHANGE_OFFER_RECEIVED,
      title: "Đề nghị trao đổi đã được chỉnh sửa",
      message: `Người gửi đã cập nhật thỏa thuận đổi ${offer.offeredListing.title} lấy ${offer.targetListing.title}. Vui lòng xem lại tiền bù và lời nhắn trước khi quyết định.`,
      link: "/exchanges",
    }, tx);
    return tx.exchangeOffer.findUniqueOrThrow({ where: { id: offer.id }, select: EXCHANGE_OFFER_SELECT });
  }));
}

/** Lấy danh sách thiết bị ACTIVE của user để chọn làm máy đem đi đổi. */
export async function listMyExchangeableListings(userId: string) {
  return prisma.listing.findMany({
    where: { sellerId: userId, seller: { status: USER_STATUS.ACTIVE }, status: LISTING_STATUS.ACTIVE },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, price: true, condition: true },
  });
}

/** Bộ chọn X trên trang trao đổi; chỉ gợi ý tin đang nhận trao đổi của người khác. */
export async function listExchangeTargets(userId: string) {
  return prisma.listing.findMany({
    where: { sellerId: { not: userId }, seller: { status: USER_STATUS.ACTIVE }, status: LISTING_STATUS.ACTIVE, allowExchange: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 50,
    select: { id: true, title: true },
  });
}
