import type { Prisma } from "@prisma/client";
import {
  LISTING_STATUS,
  REPORT_STATUS,
  TRANSACTION_STATUS,
} from "@/lib/constants";

/**
 * Ngưỡng cấu hình cho cơ chế kiểm duyệt lai (Hybrid Auto-Moderation):
 * - Tin có điểm rủi ro <= 29 (an toàn) từ thành viên uy tín -> tự động duyệt ACTIVE.
 * - Tin có điểm rủi ro >= 30 -> giữ ở PENDING kèm lý do cảnh báo để Admin duyệt tay.
 * - Tin ACTIVE nhận >= 3 báo cáo PENDING độc lập -> tự động chuyển về PENDING để Admin hậu kiểm.
 */
export const AUTO_MODERATION_THRESHOLDS = {
  AUTO_APPROVE_MAX_RISK: 29,
  COMMUNITY_REPORT_HOLD_COUNT: 3,
  MIN_TRUSTED_ACCOUNT_AGE_MS: 60 * 60 * 1000, // 1 giờ
  MIN_SAFE_PRICE_VND: 50_000,
  MIN_DESCRIPTION_LENGTH: 30,
  MAX_RECENT_LISTINGS_10M: 5,
  MIN_CATEGORY_PRICE_SAMPLES: 2,
  PRICE_MIN_RATIO: 0.15,
  PRICE_MAX_RATIO: 5,
  HETEROGENEOUS_SPREAD_THRESHOLD: 10,
} as const;

/** Các danh mục có biên độ giá quá rộng (VD: cáp sạc 150k tới GPU/màn hình 25tr) nên không gắn cờ lệch giá theo trung bình cộng. */
export const WIDE_PRICE_SPREAD_CATEGORY_SLUGS = [
  "linh-kien-phu-kien",
  "phu-kien",
  "linh-kien",
] as const;

const RASTER_PRODUCT_IMAGE_REGEX =
  /^\/(?:uploads\/listings|images)\/(?:[a-z0-9._-]+\/)*[a-z0-9._-]+\.(?:jpe?g|png|webp)$/i;
const UNSAFE_IMAGE_CHARS_REGEX = /[\\\u0000-\u001f\u007f\s]/;
const INLINE_SEPARATOR_REGEX = /[.\-_*•·,;:!?'"`~|\\/\u200B-\u200F\u202A-\u202E\u2060\uFEFF]+/g;

/** Các cụm từ khóa rủi ro cao (lừa đảo, đặt cọc trước, dẫn dụ ngoài sàn, nội dung cấm). */
const HIGH_RISK_KEYWORDS = [
  "chuyển khoản trước",
  "chuyen khoan truoc",
  "cọc trước",
  "coc truoc",
  "đặt cọc trước",
  "dat coc truoc",
  "lừa đảo",
  "lua dao",
  "cá độ",
  "ca do",
  "số đề",
  "so de",
  "cho vay",
  "tuyển cộng tác viên",
  "tuyen cong tac vien",
  "bán tài khoản",
  "ban tai khoan",
  "hack",
] as const;

/** Mẫu liên kết ngoài sàn thường dùng cho spam/lừa đảo. */
const EXTERNAL_LINK_PATTERN = /(https?:\/\/|www\.|zalo\.me|t\.me\/|bit\.ly\/|tinyurl\.com)/i;

/** Lặp cùng một ký tự quá nhiều lần (dấu hiệu spam). */
const REPEATED_CHAR_PATTERN = /(.)\1{5,}/;

export type AutoModerationDecision = "AUTO_APPROVED" | "MANUAL_REVIEW";

export interface AutoModerationResult {
  decision: AutoModerationDecision;
  riskScore: number;
  reasons: string[];
}

export interface ListingContentCheckInput {
  title: string;
  description: string;
  price: number;
  imagesJson: string | null;
  exchangePreference?: string | null;
  specsJson?: string | null;
  categorySlug?: string | null;
  categoryAvgPrice?: number | null;
  categorySampleCount?: number;
  categoryMinPrice?: number | null;
  categoryMaxPrice?: number | null;
}

/** Chuẩn hóa text để phát hiện từ khóa lách luật bằng dấu chấm, gạch nối hoặc ký tự ẩn. */
function normalizeForKeywordScan(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(INLINE_SEPARATOR_REGEX, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Trích xuất toàn bộ giá trị chuỗi từ specsJson để quét từ khóa/link cấm. */
function extractSpecsText(specsJson?: string | null): string {
  if (!specsJson) return "";
  try {
    const parsed: unknown = JSON.parse(specsJson);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return "";
    const parts: string[] = [];
    for (const key of Object.keys(parsed)) {
      if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
      const val = (parsed as Record<string, unknown>)[key];
      if (typeof val === "string" || typeof val === "number" || typeof val === "boolean") {
        parts.push(String(val));
      }
    }
    return parts.join(" ");
  } catch {
    return "";
  }
}

function extractImageUrls(imagesJson: string | null): string[] {
  if (!imagesJson) return [];
  try {
    const parsed: unknown = JSON.parse(imagesJson);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        .map((item) => item.trim());
    }
  } catch {
    return [];
  }
  return [];
}

function hasRealProductImage(imagesJson: string | null): boolean {
  const urls = extractImageUrls(imagesJson);
  return urls.some(
    (url) =>
      !UNSAFE_IMAGE_CHARS_REGEX.test(url) &&
      !url.includes("..") &&
      RASTER_PRODUCT_IMAGE_REGEX.test(url),
  );
}

function isShoutingAllCaps(text: string): boolean {
  const letters = text.replace(/[^a-zA-ZÀ-ỹ]/g, "");
  return letters.length >= 12 && letters === letters.toUpperCase();
}

/**
 * Đánh giá rủi ro thuần trên nội dung tin đăng (không cần truy vấn DB).
 */
export function evaluateListingContentRisk(input: ListingContentCheckInput): {
  riskScore: number;
  reasons: string[];
} {
  let score = 0;
  const reasons: string[] = [];
  const specsText = extractSpecsText(input.specsJson);
  const combinedRaw = [
    input.title,
    input.description,
    input.exchangePreference ?? "",
    specsText,
  ].join(" ");
  const combined = combinedRaw.toLowerCase();
  const combinedNormalized = normalizeForKeywordScan(combinedRaw);

  // 1. Từ khóa rủi ro cao / liên kết dẫn dụ ngoài sàn (quét cả title, description, exchangePreference, specsJson)
  const matchedKeyword = HIGH_RISK_KEYWORDS.find((kw) => {
    const normalizedKw = normalizeForKeywordScan(kw);
    return combined.includes(kw) || combinedNormalized.includes(normalizedKw);
  });
  if (matchedKeyword || EXTERNAL_LINK_PATTERN.test(combined)) {
    score += 75;
    reasons.push(
      matchedKeyword
        ? `Chứa từ khóa rủi ro ("${matchedKeyword}")`
        : "Chứa đường dẫn ngoài sàn trong nội dung",
    );
  }

  // 2. Giá bán bất thường (quá thấp hoặc lệch mạnh so với mặt bằng danh mục có dải giá đồng nhất)
  const normalizedSlug = input.categorySlug?.trim().toLowerCase() ?? "";
  const isWideSpreadCategory =
    normalizedSlug.length > 0 &&
    (WIDE_PRICE_SPREAD_CATEGORY_SLUGS as readonly string[]).includes(normalizedSlug);
  const hasWideObservedPriceSpread =
    typeof input.categoryMinPrice === "number" &&
    typeof input.categoryMaxPrice === "number" &&
    input.categoryMinPrice > 0 &&
    input.categoryMaxPrice / input.categoryMinPrice >=
      AUTO_MODERATION_THRESHOLDS.HETEROGENEOUS_SPREAD_THRESHOLD;

  if (input.price < AUTO_MODERATION_THRESHOLDS.MIN_SAFE_PRICE_VND) {
    score += 35;
    reasons.push("Giá bán dưới 50.000đ (nghi giá ảo)");
  } else if (
    !isWideSpreadCategory &&
    !hasWideObservedPriceSpread &&
    input.categoryAvgPrice &&
    (input.categorySampleCount ?? 0) >= AUTO_MODERATION_THRESHOLDS.MIN_CATEGORY_PRICE_SAMPLES &&
    (input.price < input.categoryAvgPrice * AUTO_MODERATION_THRESHOLDS.PRICE_MIN_RATIO ||
      input.price > input.categoryAvgPrice * AUTO_MODERATION_THRESHOLDS.PRICE_MAX_RATIO)
  ) {
    score += 35;
    reasons.push("Giá chênh lệch bất thường so với mặt bằng danh mục");
  }

  // 3. Ảnh thiết bị thực tế
  if (!hasRealProductImage(input.imagesJson)) {
    score += 30;
    reasons.push("Chưa có hình ảnh thật của thiết bị");
  }

  // 4. Chất lượng tiêu đề & mô tả
  if (input.description.trim().length < AUTO_MODERATION_THRESHOLDS.MIN_DESCRIPTION_LENGTH) {
    score += 20;
    reasons.push("Mô tả quá ngắn, cần bổ sung chi tiết máy");
  }
  if (isShoutingAllCaps(input.title) || REPEATED_CHAR_PATTERN.test(combined)) {
    score += 20;
    reasons.push("Tiêu đề hoặc mô tả có dấu hiệu viết spam");
  }

  return { riskScore: Math.min(100, score), reasons };
}

export interface EvaluateNewListingModerationInput {
  sellerId: string;
  categoryId: string;
  title: string;
  description: string;
  price: number;
  imagesJson: string | null;
  exchangePreference?: string | null;
  specsJson?: string | null;
  excludeListingId?: string;
}

/**
 * Đánh giá tự động toàn diện (Nội dung + Mặt bằng giá + Độ uy tín tài khoản + Chống spam)
 * để quyết định tự duyệt ngay (`AUTO_APPROVED` -> ACTIVE) hay đẩy vào hàng chờ Admin (`MANUAL_REVIEW` -> PENDING).
 */
export async function evaluateListingAutoModeration(
  db: Prisma.TransactionClient,
  input: EvaluateNewListingModerationInput,
): Promise<AutoModerationResult> {
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    category,
    categoryPriceStats,
    trustedListingCount,
    completedDealCount,
    reviewStats,
    recentRejectedCount,
    pendingSellerReports,
    recentPostsCount,
    duplicateListings,
  ] = await Promise.all([
    db.category.findUnique({
      where: { id: input.categoryId },
      select: { slug: true },
    }),
    db.listing.aggregate({
      where: {
        categoryId: input.categoryId,
        status: { in: [LISTING_STATUS.ACTIVE, LISTING_STATUS.SOLD, LISTING_STATUS.EXCHANGED] },
        ...(input.excludeListingId ? { id: { not: input.excludeListingId } } : {}),
      },
      _avg: { price: true },
      _min: { price: true },
      _max: { price: true },
      _count: { id: true },
    }),
    db.listing.count({
      where: {
        sellerId: input.sellerId,
        status: { in: [LISTING_STATUS.ACTIVE, LISTING_STATUS.SOLD, LISTING_STATUS.EXCHANGED] },
        ...(input.excludeListingId ? { id: { not: input.excludeListingId } } : {}),
      },
    }),
    db.transaction.count({
      where: {
        status: TRANSACTION_STATUS.COMPLETED,
        OR: [{ buyerId: input.sellerId }, { sellerId: input.sellerId }],
      },
    }),
    db.review.aggregate({
      where: { revieweeId: input.sellerId },
      _avg: { rating: true },
      _count: { id: true },
    }),
    db.listing.count({
      where: {
        sellerId: input.sellerId,
        status: LISTING_STATUS.REJECTED,
        updatedAt: { gte: thirtyDaysAgo },
        ...(input.excludeListingId ? { id: { not: input.excludeListingId } } : {}),
      },
    }),
    db.report.count({
      where: {
        status: REPORT_STATUS.PENDING,
        listing: { sellerId: input.sellerId },
      },
    }),
    db.listing.count({
      where: {
        sellerId: input.sellerId,
        createdAt: { gte: tenMinutesAgo },
        ...(input.excludeListingId ? { id: { not: input.excludeListingId } } : {}),
      },
    }),
    db.listing.findMany({
      where: {
        sellerId: input.sellerId,
        status: { in: [LISTING_STATUS.ACTIVE, LISTING_STATUS.PENDING] },
        ...(input.excludeListingId ? { id: { not: input.excludeListingId } } : {}),
      },
      orderBy: { createdAt: "desc" },
      select: { title: true },
      take: 500,
    }),
  ]);

  const contentCheck = evaluateListingContentRisk({
    title: input.title,
    description: input.description,
    price: input.price,
    imagesJson: input.imagesJson,
    exchangePreference: input.exchangePreference,
    specsJson: input.specsJson,
    categorySlug: category?.slug ?? null,
    categoryAvgPrice: categoryPriceStats._avg.price,
    categorySampleCount: categoryPriceStats._count.id,
    categoryMinPrice: categoryPriceStats._min.price,
    categoryMaxPrice: categoryPriceStats._max.price,
  });

  let score = contentCheck.riskScore;
  const reasons = [...contentCheck.reasons];

  // 5. Lịch sử vi phạm / báo cáo chưa xử lý
  if (recentRejectedCount > 0 || pendingSellerReports > 0) {
    score += 40;
    reasons.push("Tài khoản có tin từng bị từ chối hoặc báo cáo chưa xử lý");
  }

  // 6. Độ tin cậy tài khoản: bất kỳ tài khoản nào chưa có lịch sử duyệt/giao dịch/đánh giá
  // đều bắt buộc duyệt thủ công lần đầu (chặn lách bằng cách chờ quá 1 giờ).
  const hasTrustHistory =
    trustedListingCount > 0 ||
    completedDealCount > 0 ||
    reviewStats._count.id > 0;
  const isNewUntrustedAccount = !hasTrustHistory;

  if (isNewUntrustedAccount) {
    score += 35;
    reasons.push("Tài khoản mới chưa có lịch sử hoạt động (duyệt thủ công lần đầu)");
  }

  // 7. Chống đăng trùng lặp / đăng spam quá nhanh
  const normalizedTitle = input.title.trim().toLowerCase();
  const hasDuplicateTitle = duplicateListings.some(
    (item) => item.title.trim().toLowerCase() === normalizedTitle,
  );
  if (hasDuplicateTitle) {
    score += 40;
    reasons.push("Trùng tiêu đề với tin đăng khác đang hoạt động");
  } else if (recentPostsCount >= AUTO_MODERATION_THRESHOLDS.MAX_RECENT_LISTINGS_10M) {
    score += 40;
    reasons.push("Tần suất đăng tin bất thường trong 10 phút gần đây");
  }

  // 8. Điểm thưởng uy tín (chỉ giảm nhẹ khi không dính lỗi từ khóa/spam nặng)
  const avgRating = reviewStats._avg.rating ?? 0;
  const isTrustedMember =
    (trustedListingCount > 0 || completedDealCount > 0 || (reviewStats._count.id > 0 && avgRating >= 4)) &&
    recentRejectedCount === 0 &&
    pendingSellerReports === 0 &&
    contentCheck.riskScore < 30;

  if (isTrustedMember) {
    score = Math.max(0, score - 10);
  }

  const boundedScore = Math.min(100, Math.max(0, score));
  const decision: AutoModerationDecision =
    boundedScore <= AUTO_MODERATION_THRESHOLDS.AUTO_APPROVE_MAX_RISK
      ? "AUTO_APPROVED"
      : "MANUAL_REVIEW";

  return {
    decision,
    riskScore: boundedScore,
    reasons,
  };
}
