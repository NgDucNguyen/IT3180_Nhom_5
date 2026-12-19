import type { Prisma } from "@prisma/client";
import {
  NOTIFICATION_TYPE,
  PURCHASE_REQUEST_STATUS,
  ROLES,
  USER_STATUS,
  isListingStatus,
  type PurchaseRequestStatus,
} from "@/lib/constants";
import {
  assertPurchaseRequestTransition,
  isListingAvailableForDeal,
} from "@/lib/listing-state";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";
import { PurchaseError } from "./errors";
import { runPurchaseWrite } from "./write";
import { PURCHASE_REQUEST_TTL_MS, PURCHASE_NOTIFICATION_WINDOW_MS } from "./policy";
import {
  validateCreatePurchaseRequestInput,
  type CreatePurchaseRequestInput,
  type PurchaseRequestFilters,
} from "./validation";

// Giữ export cũ để các nơi đang import parser từ service tiếp tục hoạt động.
export { parseCreatePurchaseRequestInput } from "./validation";

const PURCHASE_REQUEST_SELECT = {
  id: true,
  listingId: true,
  buyerId: true,
  offeredPrice: true,
  message: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  listing: {
    select: {
      id: true,
      title: true,
      price: true,
      condition: true,
      status: true,
      imagesJson: true,
      sellerId: true,
      seller: {
        select: {
          id: true,
          fullName: true,
          shop: { select: { name: true, slug: true, isVerified: true } },
        },
      },
    },
  },
  buyer: {
    select: {
      id: true,
      fullName: true,
      phone: true,
    },
  },
  transaction: {
    select: { id: true, status: true },
  },
} satisfies Prisma.PurchaseRequestSelect;

export type PurchaseRequestDTO = Prisma.PurchaseRequestGetPayload<{
  select: typeof PURCHASE_REQUEST_SELECT;
}>;

/** Không tiết lộ số điện thoại người mua khi yêu cầu chưa được chấp nhận hoặc bị từ chối. */
function protectBuyerPhone(request: PurchaseRequestDTO): PurchaseRequestDTO {
  if (request.status === PURCHASE_REQUEST_STATUS.PENDING || request.status === PURCHASE_REQUEST_STATUS.REJECTED) {
    return { ...request, buyer: { ...request.buyer, phone: null } };
  }
  return request;
}

/** Đối soát có phạm vi, không đổi listing và không ghi đè yêu cầu vừa được TV6 xử lý. */
async function expirePurchaseRequests(tx: Prisma.TransactionClient, scope: Prisma.PurchaseRequestWhereInput, now: Date) {
  const cutoff = new Date(now.getTime() - PURCHASE_REQUEST_TTL_MS);
  const expired = await tx.purchaseRequest.findMany({
    where: { AND: [scope, { status: PURCHASE_REQUEST_STATUS.PENDING, createdAt: { lte: cutoff } }] },
    select: { id: true, buyerId: true, listing: { select: { title: true, sellerId: true } } },
  });
  for (const item of expired) {
    const changed = await tx.purchaseRequest.updateMany({
      where: { id: item.id, status: PURCHASE_REQUEST_STATUS.PENDING, createdAt: { lte: cutoff } },
      data: { status: PURCHASE_REQUEST_STATUS.CANCELLED },
    });
    if (changed.count !== 1) continue;
    for (const userId of [item.buyerId, item.listing.sellerId]) {
      await createNotification({
        userId, type: NOTIFICATION_TYPE.PURCHASE_REQUEST_CANCELLED,
        title: "Yêu cầu mua đã hết hạn",
        message: `Yêu cầu mua ${item.listing.title} tự hủy sau 7 ngày không được phản hồi.`,
        link: userId === item.buyerId ? "/buyer/requests" : "/transactions",
      }, tx);
    }
  }
}

/** Tạo yêu cầu mua mới cho 1 sản phẩm đang ACTIVE. */
export async function createPurchaseRequest(
  buyerId: string,
  rawInput: CreatePurchaseRequestInput,
) {
  const input = validateCreatePurchaseRequestInput(rawInput);
  return runPurchaseWrite(async (tx) => {
    const buyer = await tx.user.findUnique({ where: { id: buyerId }, select: { role: true, status: true } });
    if (!buyer || buyer.role === ROLES.ADMIN || buyer.status !== USER_STATUS.ACTIVE) {
      throw new PurchaseError("FORBIDDEN", "Chỉ thành viên đang hoạt động được gửi yêu cầu mua.", 403);
    }
    const listing = await tx.listing.findUnique({
      where: { id: input.listingId },
      select: { id: true, sellerId: true, status: true, price: true, seller: { select: { status: true } } },
    });

    if (!listing) {
      throw new PurchaseError("NOT_FOUND", "Sản phẩm không tồn tại.", 404);
    }
    if (listing.seller.status !== USER_STATUS.ACTIVE) {
      throw new PurchaseError("CONFLICT", "Người bán hiện không thể nhận yêu cầu mua.", 409);
    }
    if (listing.sellerId === buyerId) {
      throw new PurchaseError(
        "FORBIDDEN",
        "Bạn không thể tự gửi yêu cầu mua thiết bị của chính mình.",
        403,
      );
    }
    if (
      !isListingStatus(listing.status) || !isListingAvailableForDeal(listing.status)
    ) {
      throw new PurchaseError(
        "CONFLICT",
        "Sản phẩm này hiện không ở trạng thái mở bán.",
        409,
      );
    }

    const now = new Date();
    await expirePurchaseRequests(tx, { buyerId, listingId: input.listingId }, now);
    const existingPending = await tx.purchaseRequest.findFirst({
      where: {
        listingId: input.listingId,
        buyerId,
        status: PURCHASE_REQUEST_STATUS.PENDING,
      },
      select: { id: true },
    });

    if (existingPending) {
      throw new PurchaseError(
        "CONFLICT",
        "Bạn đã gửi yêu cầu mua đang chờ phản hồi cho sản phẩm này.",
        409,
      );
    }

    const resolvedPrice =
      input.offeredPrice > 0 ? input.offeredPrice : listing.price;

    // Vẫn cho thương lượng lại; chỉ gộp thông báo lặp của cùng cặp người mua/tin trong 60 giây.
    const recentRequest = await tx.purchaseRequest.findFirst({
      where: { buyerId, listingId: input.listingId, createdAt: { gt: new Date(now.getTime() - PURCHASE_NOTIFICATION_WINDOW_MS) } },
      select: { id: true },
    });

    const request = await tx.purchaseRequest.create({
      data: {
        listingId: input.listingId,
        buyerId,
        offeredPrice: resolvedPrice,
        message: input.message,
        status: PURCHASE_REQUEST_STATUS.PENDING,
      },
      select: PURCHASE_REQUEST_SELECT,
    });
    // Thông báo và yêu cầu mua cùng commit hoặc cùng được hoàn tác.
    if (!recentRequest) await createNotification({
      userId: listing.sellerId,
      type: NOTIFICATION_TYPE.PURCHASE_REQUEST_RECEIVED,
      title: "Có yêu cầu mua mới",
      message: `${request.buyer.fullName} gửi yêu cầu mua ${request.listing.title}.`,
      link: "/transactions",
    }, tx);
    return protectBuyerPhone(request);
  });
}

/** Danh sách người mua có phân trang; cả count và items dùng cùng điều kiện lọc. */
export async function getBuyerPurchaseRequests(buyerId: string, filters: PurchaseRequestFilters) {
  return getPurchaseRequestPage(buyerId, "sent", filters);
}

/** Hai hộp dùng chung phạm vi quyền sở hữu, bộ lọc và phân trang ổn định. */
export async function getPurchaseRequestPage(userId: string, box: "sent" | "received", filters: PurchaseRequestFilters) {
  const scope = box === "received" ? { listing: { sellerId: userId } } : { buyerId: userId };
  await runPurchaseWrite((tx) => expirePurchaseRequests(tx, scope, new Date()));
  const where = { ...scope, ...(filters.status ? { status: filters.status } : {}) };
  const [total, items] = await prisma.$transaction([
    prisma.purchaseRequest.count({ where }),
    prisma.purchaseRequest.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: filters.skip,
      take: filters.limit,
      select: PURCHASE_REQUEST_SELECT,
    }),
  ]);
  return { items: items.map(protectBuyerPhone), page: filters.page, limit: filters.limit, total };
}

/** Danh sách yêu cầu mua: sent (người mua đã gửi) hoặc received (người bán nhận được). */
export async function listPurchaseRequests(
  userId: string,
  box: "sent" | "received" = "sent",
) {
  await runPurchaseWrite((tx) => expirePurchaseRequests(tx,
    box === "received" ? { listing: { sellerId: userId } } : { buyerId: userId }, new Date()));
  const items = await prisma.purchaseRequest.findMany({
    where:
      box === "received"
        ? { listing: { sellerId: userId } }
        : { buyerId: userId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: PURCHASE_REQUEST_SELECT,
  });
  return items.map(protectBuyerPhone);
}

/** Người mua hủy yêu cầu mua đang ở trạng thái PENDING. */
export async function cancelPurchaseRequest(buyerId: string, requestId: string) {
  return runPurchaseWrite(async (tx) => {
    const existing = await tx.purchaseRequest.findUnique({
      where: { id: requestId },
      select: { id: true, buyerId: true, status: true },
    });

    if (!existing) {
      throw new PurchaseError("NOT_FOUND", "Không tìm thấy yêu cầu mua.", 404);
    }
    if (existing.buyerId !== buyerId) {
      throw new PurchaseError(
        "FORBIDDEN",
        "Bạn không có quyền hủy yêu cầu mua của người khác.",
        403,
      );
    }

    try {
      assertPurchaseRequestTransition(
        existing.status as PurchaseRequestStatus,
        PURCHASE_REQUEST_STATUS.CANCELLED,
      );
    } catch {
      throw new PurchaseError(
        "CONFLICT",
        "Chỉ có thể hủy yêu cầu đang ở trạng thái chờ phản hồi.",
        409,
      );
    }

    // Cập nhật có điều kiện để không ghi đè nếu người bán vừa phản hồi yêu cầu.
    const changed = await tx.purchaseRequest.updateMany({
      where: { id: existing.id, buyerId, status: PURCHASE_REQUEST_STATUS.PENDING },
      data: { status: PURCHASE_REQUEST_STATUS.CANCELLED },
    });
    if (changed.count !== 1) {
      throw new PurchaseError("CONFLICT", "Yêu cầu mua đã được xử lý, không thể hủy.", 409);
    }
    const request = await tx.purchaseRequest.findUniqueOrThrow({
      where: { id: existing.id },
      select: PURCHASE_REQUEST_SELECT,
    });
    // Chỉ phát thông báo sau khi cập nhật có điều kiện thành công.
    const recentCancellation = await tx.purchaseRequest.findFirst({
      where: {
        id: { not: existing.id }, buyerId, listingId: request.listingId,
        status: PURCHASE_REQUEST_STATUS.CANCELLED,
        updatedAt: { gt: new Date(Date.now() - PURCHASE_NOTIFICATION_WINDOW_MS) },
      }, select: { id: true },
    });
    if (!recentCancellation) await createNotification({
      userId: request.listing.sellerId,
      type: NOTIFICATION_TYPE.PURCHASE_REQUEST_CANCELLED,
      title: "Yêu cầu mua đã bị hủy",
      message: `${request.buyer.fullName} đã hủy yêu cầu mua ${request.listing.title}.`,
      link: "/transactions",
    }, tx);
    return request;
  });
}
