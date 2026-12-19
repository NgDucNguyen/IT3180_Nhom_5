import { prisma } from "@/lib/prisma";
import {
  NOTIFICATION_TYPE,
  TRANSACTION_STATUS,
  TRANSACTION_TYPE,
} from "@/lib/constants";
import { createNotification } from "@/lib/notifications";
import { ReviewError } from "@/features/review/errors";
import type { CreateReviewInput } from "@/features/review/validation";

export interface ReviewItem {
  id: string;
  transactionId: string;
  transactionType: "PURCHASE" | "EXCHANGE";
  rating: number;
  tags: string[];
  comment: string | null;
  createdAt: string;
  reviewerRole: "BUYER" | "SELLER";
  reviewer: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  };
  listing: {
    id: string;
    title: string;
  };
}

export interface UserReviewSummary {
  averageRating: number;
  totalCount: number;
  buyerCount: number;
  sellerCount: number;
  page: number;
  limit: number;
  totalPages: number;
  tagCounts: Array<{ tag: string; count: number }>;
  items: ReviewItem[];
}

export interface GetUserReviewSummaryOptions {
  page?: number;
  limit?: number;
}

export interface UserReviewStats {
  averageRating: number;
  reviewCount: number;
}

function parseTagsJson(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
    }
  } catch {
    // Bỏ qua nếu JSON lỗi định dạng
  }
  return [];
}

/** Tạo đánh giá sau khi giao dịch COMPLETED. Mỗi bên chỉ đánh giá đối tác 1 lần. */
export async function createReview(reviewerId: string, input: CreateReviewInput): Promise<ReviewItem> {
  const transaction = await prisma.transaction.findUnique({
    where: { id: input.transactionId },
    select: {
      id: true,
      status: true,
      buyerId: true,
      sellerId: true,
      listing: { select: { id: true, title: true } },
    },
  });

  if (!transaction) {
    throw new ReviewError("NOT_FOUND", "Không tìm thấy giao dịch cần đánh giá.", 404);
  }
  if (transaction.buyerId !== reviewerId && transaction.sellerId !== reviewerId) {
    throw new ReviewError("FORBIDDEN", "Bạn không phải thành viên của giao dịch này.", 403);
  }
  if (transaction.status !== TRANSACTION_STATUS.COMPLETED) {
    throw new ReviewError(
      "CONFLICT",
      "Chỉ có thể gửi đánh giá sau khi giao dịch đã hoàn tất.",
      409,
    );
  }

  const revieweeId =
    transaction.buyerId === reviewerId ? transaction.sellerId : transaction.buyerId;

  const existing = await prisma.review.findUnique({
    where: {
      transactionId_reviewerId: {
        transactionId: transaction.id,
        reviewerId,
      },
    },
    select: { id: true },
  });
  if (existing) {
    throw new ReviewError("CONFLICT", "Bạn đã đánh giá đối tác cho giao dịch này rồi.", 409);
  }

  const created = await prisma.$transaction(async (tx) => {
    const review = await tx.review.create({
      data: {
        transactionId: transaction.id,
        reviewerId,
        revieweeId,
        rating: input.rating,
        tagsJson: input.tags.length > 0 ? JSON.stringify(input.tags) : null,
        comment: input.comment,
      },
      select: {
        id: true,
        transactionId: true,
        rating: true,
        tagsJson: true,
        comment: true,
        createdAt: true,
        reviewer: {
          select: { id: true, fullName: true, avatarUrl: true },
        },
        transaction: {
          select: {
            buyerId: true,
            type: true,
            listing: { select: { id: true, title: true } },
          },
        },
      },
    });

    await createNotification(
      {
        userId: revieweeId,
        type: NOTIFICATION_TYPE.REVIEW_RECEIVED,
        title: `Bạn nhận được đánh giá ${input.rating} sao`,
        message: `${review.reviewer.fullName} đã đánh giá giao dịch "${transaction.listing.title}".`,
        link: `/users/${revieweeId}`,
      },
      tx,
    );

    return review;
  });

  return {
    id: created.id,
    transactionId: created.transactionId,
    transactionType:
      created.transaction.type === TRANSACTION_TYPE.EXCHANGE
        ? "EXCHANGE"
        : "PURCHASE",
    rating: created.rating,
    tags: parseTagsJson(created.tagsJson),
    comment: created.comment,
    createdAt: created.createdAt.toISOString(),
    reviewerRole: created.transaction.buyerId === created.reviewer.id ? "BUYER" : "SELLER",
    reviewer: created.reviewer,
    listing: created.transaction.listing,
  };
}

/** Tổng hợp điểm sao chính xác trên toàn bộ dữ liệu (aggregate), thống kê thẻ nhận xét nhanh, đếm đúng từ người mua/bán và phân trang đánh giá. */
export async function getUserReviewSummary(
  userId: string,
  options?: GetUserReviewSummaryOptions,
): Promise<UserReviewSummary> {
  const safeLimit =
    typeof options?.limit === "number" && Number.isFinite(options.limit) && options.limit >= 1
      ? Math.min(Math.floor(options.limit), 50)
      : 50;
  const requestedPage =
    typeof options?.page === "number" && Number.isFinite(options.page) && options.page >= 1
      ? Math.min(Math.floor(options.page), 10_000)
      : 1;

  const [aggregate, allMetaRows] = await Promise.all([
    prisma.review.aggregate({
      where: { revieweeId: userId },
      _avg: { rating: true },
      _count: { id: true },
    }),
    prisma.review.findMany({
      where: { revieweeId: userId },
      select: {
        tagsJson: true,
        reviewerId: true,
        transaction: { select: { buyerId: true } },
      },
    }),
  ]);

  const totalCount = aggregate._count.id;
  const totalPages = Math.max(1, Math.ceil(totalCount / safeLimit));
  const safePage = Math.min(requestedPage, totalPages);
  const skip = (safePage - 1) * safeLimit;

  const rows =
    totalCount === 0
      ? []
      : await prisma.review.findMany({
          where: { revieweeId: userId },
          orderBy: { createdAt: "desc" },
          skip,
          take: safeLimit,
          select: {
            id: true,
            transactionId: true,
            rating: true,
            tagsJson: true,
            comment: true,
            createdAt: true,
            reviewer: {
              select: { id: true, fullName: true, avatarUrl: true },
            },
            transaction: {
              select: {
                buyerId: true,
                type: true,
                listing: { select: { id: true, title: true } },
              },
            },
          },
        });

  const averageRating =
    totalCount > 0 && aggregate._avg.rating !== null
      ? Math.round(aggregate._avg.rating * 10) / 10
      : 0;

  const tagMap = new Map<string, number>();
  let buyerCount = 0;
  let sellerCount = 0;
  for (const metaRow of allMetaRows) {
    if (metaRow.transaction.buyerId === metaRow.reviewerId) {
      buyerCount += 1;
    } else {
      sellerCount += 1;
    }
    if (metaRow.tagsJson) {
      for (const tag of parseTagsJson(metaRow.tagsJson)) {
        tagMap.set(tag, (tagMap.get(tag) ?? 0) + 1);
      }
    }
  }

  const items: ReviewItem[] = rows.map((row) => ({
    id: row.id,
    transactionId: row.transactionId,
    transactionType:
      row.transaction.type === TRANSACTION_TYPE.EXCHANGE
        ? "EXCHANGE"
        : "PURCHASE",
    rating: row.rating,
    tags: parseTagsJson(row.tagsJson),
    comment: row.comment,
    createdAt: row.createdAt.toISOString(),
    reviewerRole: row.transaction.buyerId === row.reviewer.id ? "BUYER" : "SELLER",
    reviewer: row.reviewer,
    listing: row.transaction.listing,
  }));

  const tagCounts = [...tagMap.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);

  return {
    averageRating,
    totalCount,
    buyerCount,
    sellerCount,
    page: safePage,
    limit: safeLimit,
    totalPages,
    tagCounts,
    items,
  };
}

/** Lấy thống kê sao hàng loạt theo danh sách userId để hiển thị trên thẻ tin đăng (tránh N+1). */
export async function getUsersReviewStatsMap(
  userIds: string[],
): Promise<Map<string, UserReviewStats>> {
  const uniqueIds = [...new Set(userIds.filter(Boolean))];
  const map = new Map<string, UserReviewStats>();
  if (uniqueIds.length === 0) return map;

  const grouped = await prisma.review.groupBy({
    by: ["revieweeId"],
    where: { revieweeId: { in: uniqueIds } },
    _avg: { rating: true },
    _count: { id: true },
  });

  for (const row of grouped) {
    const avg = row._avg.rating ?? 0;
    map.set(row.revieweeId, {
      averageRating: Math.round(avg * 10) / 10,
      reviewCount: row._count.id,
    });
  }

  return map;
}
