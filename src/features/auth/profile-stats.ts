import { LISTING_STATUS, TRANSACTION_STATUS, TRANSACTION_TYPE } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export async function getProfileStats(userId: string) {
  const [activeListings, completedPurchases, completedExchanges] = await prisma.$transaction([
    prisma.listing.count({ where: { sellerId: userId, status: LISTING_STATUS.ACTIVE } }),
    prisma.transaction.count({
      where: {
        buyerId: userId,
        type: TRANSACTION_TYPE.PURCHASE,
        status: TRANSACTION_STATUS.COMPLETED,
      },
    }),
    prisma.transaction.count({
      where: {
        OR: [{ buyerId: userId }, { sellerId: userId }],
        type: TRANSACTION_TYPE.EXCHANGE,
        status: TRANSACTION_STATUS.COMPLETED,
      },
    }),
  ]);

  return { activeListings, completedPurchases, completedExchanges };
}
