import type { Prisma } from "@prisma/client";
import {
  NOTIFICATION_TYPE,
  PURCHASE_REQUEST_STATUS,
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

/** Tạo yêu cầu mua mới cho 1 sản phẩm đang ACTIVE. */
export async function createPurchaseRequest(
  buyerId: string,
  rawInput: CreatePurchaseRequestInput,
) {
  const input = validateCreatePurchaseRequestInput(rawInput);
  return prisma.$transaction(async (tx) => {
    const listing = await tx.listing.findUnique({
      where: { id: input.listingId },
      select: { id: true, sellerId: true, status: true, price: true },
    });

    if (!listing) {
      throw new PurchaseError("NOT_FOUND", "Sản phẩm không tồn tại.", 404);
    }
    if (listing.sellerId === buyerId) {
      throw new PurchaseError(
        "FORBIDDEN",
        "Bạn không thể tự gửi yêu cầu mua sản phẩm của Shop mình.",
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
    await createNotification({
      userId: listing.sellerId,
      type: NOTIFICATION_TYPE.PURCHASE_REQUEST_RECEIVED,
      title: "Có yêu cầu mua mới",
      message: `${request.buyer.fullName} gửi yêu cầu mua ${request.listing.title}.`,
      link: "/transactions",
    }, tx);
    return request;
  });
}

/** Danh sách người mua có phân trang; cả count và items dùng cùng điều kiện lọc. */
export async function getBuyerPurchaseRequests(buyerId: string, filters: PurchaseRequestFilters) {
  const where = { buyerId, ...(filters.status ? { status: filters.status } : {}) };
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
  return { items, page: filters.page, limit: filters.limit, total };
}

/** Danh sách yêu cầu mua: sent (người mua đã gửi) hoặc received (Shop nhận được). */
export async function listPurchaseRequests(
  userId: string,
  box: "sent" | "received" = "sent",
) {
  return prisma.purchaseRequest.findMany({
    where:
      box === "received"
        ? { listing: { sellerId: userId } }
        : { buyerId: userId },
    orderBy: { createdAt: "desc" },
    select: PURCHASE_REQUEST_SELECT,
  });
}

/** Người mua hủy yêu cầu mua đang ở trạng thái PENDING. */
export async function cancelPurchaseRequest(buyerId: string, requestId: string) {
  return prisma.$transaction(async (tx) => {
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
    await createNotification({
      userId: request.listing.sellerId,
      type: NOTIFICATION_TYPE.PURCHASE_REQUEST_CANCELLED,
      title: "Yêu cầu mua đã bị hủy",
      message: `${request.buyer.fullName} đã hủy yêu cầu mua ${request.listing.title}.`,
      link: "/transactions",
    }, tx);
    return request;
  });
}
