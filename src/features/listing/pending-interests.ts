import type { Prisma } from "@prisma/client";
import { EXCHANGE_OFFER_STATUS, NOTIFICATION_TYPE, PURCHASE_REQUEST_STATUS } from "@/lib/constants";
import { assertExchangeOfferTransition, assertPurchaseRequestTransition } from "@/lib/listing-state";
import { createNotifications, type CreateNotificationInput } from "@/lib/notifications";

/** Tin không còn khả dụng: đóng yêu cầu chờ cùng transaction sửa/ẩn tin. */
export async function rejectPendingListingInterests(
  tx: Prisma.TransactionClient,
  listing: { id: string; title: string },
  reason: "edited" | "hidden",
): Promise<void> {
  const [requests, offers] = await Promise.all([
    tx.purchaseRequest.findMany({ where: { listingId: listing.id, status: PURCHASE_REQUEST_STATUS.PENDING },
      select: { id: true, buyerId: true } }),
    tx.exchangeOffer.findMany({ where: { status: EXCHANGE_OFFER_STATUS.PENDING,
      OR: [{ targetListingId: listing.id }, { offeredListingId: listing.id }] },
      select: { id: true, proposerId: true, receiverId: true } }),
  ]);
  const cause = reason === "edited" ? "đã thay đổi nội dung và cần duyệt lại" : "đã được người bán ẩn";
  const notifications: CreateNotificationInput[] = [];
  if (requests.length) {
    assertPurchaseRequestTransition(PURCHASE_REQUEST_STATUS.PENDING, PURCHASE_REQUEST_STATUS.REJECTED);
    await tx.purchaseRequest.updateMany({ where: { id: { in: requests.map((row) => row.id) },
      status: PURCHASE_REQUEST_STATUS.PENDING }, data: { status: PURCHASE_REQUEST_STATUS.REJECTED } });
    for (const row of requests) notifications.push({ userId: row.buyerId,
      type: NOTIFICATION_TYPE.PURCHASE_REQUEST_REJECTED, title: "Yêu cầu mua không còn hiệu lực",
      message: `Tin "${listing.title}" ${cause}. Yêu cầu mua đã được từ chối tự động.`, link: "/buyer/requests" });
  }
  if (offers.length) {
    assertExchangeOfferTransition(EXCHANGE_OFFER_STATUS.PENDING, EXCHANGE_OFFER_STATUS.REJECTED);
    await tx.exchangeOffer.updateMany({ where: { id: { in: offers.map((row) => row.id) },
      status: EXCHANGE_OFFER_STATUS.PENDING }, data: { status: EXCHANGE_OFFER_STATUS.REJECTED } });
    for (const row of offers) {
      for (const userId of new Set([row.proposerId, row.receiverId])) notifications.push({ userId,
        type: NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED, title: "Đề nghị trao đổi không còn hiệu lực",
        message: `Tin "${listing.title}" ${cause}. Đề nghị trao đổi đã được từ chối tự động.`, link: "/exchanges" });
    }
  }
  await createNotifications(notifications, tx);
}
