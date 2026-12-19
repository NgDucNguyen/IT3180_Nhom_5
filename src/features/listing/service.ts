import { Prisma } from "@prisma/client";
import { isDeepStrictEqual } from "node:util";
import { prisma } from "@/lib/prisma";
import { evaluateListingAutoModeration } from "@/lib/auto-moderation";
import {
  LISTING_STATUS,
  NOTIFICATION_TYPE,
  isCondition,
  isListingStatus,
  type ListingStatus,
} from "@/lib/constants";
import { assertListingTransition, isListingEditable } from "@/lib/listing-state";
import { createNotification } from "@/lib/notifications";
import {
  findOrCreateCatalogBrand,
  findOrCreateCatalogCategory,
  slugifyCatalogName,
} from "@/features/catalog";
import { ListingError } from "./errors";
import { cleanupListingImages, listingImageUrls } from "./image-cleanup";
import { assertListingImagesOwnership } from "./upload-registry";
import { rejectPendingListingInterests } from "./pending-interests";
import { isListingDeletable } from "./rules";
import { getSellerListingFilters, validateListingImages } from "./validation";
import type { DeleteListingResult, ListingInput, SellerListing, SellerListingsResult } from "./types";

const SELLER_LISTING_SELECT = {
  id: true, sellerId: true, categoryId: true, brandId: true,
  title: true, description: true, price: true, condition: true,
  specsJson: true, imagesJson: true, allowExchange: true, exchangePreference: true,
  status: true, createdAt: true, updatedAt: true,
  category: { select: { id: true, name: true } },
  brand: { select: { id: true, name: true } },
} satisfies Prisma.ListingSelect;

type ListingRow = Prisma.ListingGetPayload<{ select: typeof SELLER_LISTING_SELECT }>;

function serializeListing(row: ListingRow): SellerListing {
  if (!isListingStatus(row.status) || !isCondition(row.condition)) {
    throw new ListingError("INTERNAL_ERROR", "Dữ liệu trạng thái hoặc tình trạng tin đăng không hợp lệ.", 500);
  }
  return { ...row, status: row.status, condition: row.condition,
    createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() };
}

const CUSTOM_CATALOG_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_CUSTOM_CATALOG_PER_DAY = 5;
const globalForListingQuota = globalThis as unknown as {
  customCatalogHistory?: Map<string, number[]>;
};

function getCustomCatalogHistory(): Map<string, number[]> {
  if (!globalForListingQuota.customCatalogHistory) {
    globalForListingQuota.customCatalogHistory = new Map();
  }
  return globalForListingQuota.customCatalogHistory;
}

export function resetCustomCatalogQuotaForTests(): void {
  globalForListingQuota.customCatalogHistory?.clear();
}

function assertCustomCatalogQuota(sellerId: string): void {
  const history = getCustomCatalogHistory();
  const now = Date.now();
  const recent = (history.get(sellerId) ?? []).filter((ts) => now - ts < CUSTOM_CATALOG_WINDOW_MS);
  if (recent.length >= MAX_CUSTOM_CATALOG_PER_DAY) {
    history.set(sellerId, recent);
    throw new ListingError(
      "RATE_LIMITED",
      `Bạn chỉ được tự tạo tối đa ${MAX_CUSTOM_CATALOG_PER_DAY} danh mục hoặc thương hiệu mới mỗi 24 giờ.`,
      429,
    );
  }
}

function recordCustomCatalogCreated(sellerId: string): void {
  const history = getCustomCatalogHistory();
  const now = Date.now();
  const recent = (history.get(sellerId) ?? []).filter((ts) => now - ts < CUSTOM_CATALOG_WINDOW_MS);
  recent.push(now);
  history.set(sellerId, recent);
}

async function resolveAndAssertCatalogReferences(
  tx: Prisma.TransactionClient,
  sellerId: string,
  input: Partial<ListingInput>,
): Promise<Omit<Partial<ListingInput>, "customCategoryName" | "customBrandName">> {
  const { customCategoryName, customBrandName, ...rest } = input;
  const resolved: Omit<Partial<ListingInput>, "customCategoryName" | "customBrandName"> = { ...rest };

  if (customCategoryName) {
    const slug = slugifyCatalogName(customCategoryName);
    let existing = await tx.category.findUnique({ where: { slug }, select: { id: true } });
    if (!existing) {
      const allCategories = await tx.category.findMany({ select: { id: true, name: true } });
      existing = allCategories.find((row) => slugifyCatalogName(row.name.normalize("NFKC")) === slug) ?? null;
    }
    if (!existing) assertCustomCatalogQuota(sellerId);
    const category = existing ?? await findOrCreateCatalogCategory(tx, customCategoryName);
    if (!existing) recordCustomCatalogCreated(sellerId);
    resolved.categoryId = category.id;
  } else if (resolved.categoryId) {
    const category = await tx.category.findUnique({ where: { id: resolved.categoryId }, select: { id: true } });
    if (!category) throw new ListingError("VALIDATION_ERROR", "Danh mục không tồn tại.", 400);
  }

  if (customBrandName) {
    const slug = slugifyCatalogName(customBrandName);
    let existing = await tx.brand.findUnique({ where: { slug }, select: { id: true } });
    if (!existing) {
      const allBrands = await tx.brand.findMany({ select: { id: true, name: true } });
      existing = allBrands.find((row) => slugifyCatalogName(row.name.normalize("NFKC")) === slug) ?? null;
    }
    if (!existing) assertCustomCatalogQuota(sellerId);
    const brand = existing ?? await findOrCreateCatalogBrand(tx, customBrandName);
    if (!existing) recordCustomCatalogCreated(sellerId);
    resolved.brandId = brand.id;
  } else if (resolved.brandId) {
    const brand = await tx.brand.findUnique({ where: { id: resolved.brandId }, select: { id: true } });
    if (!brand) throw new ListingError("VALIDATION_ERROR", "Thương hiệu không tồn tại.", 400);
  }

  return resolved;
}

async function getOwnedListing(tx: Prisma.TransactionClient, id: string, sellerId: string) {
  const row = await tx.listing.findUnique({ where: { id }, select: SELLER_LISTING_SELECT });
  if (!row) throw new ListingError("NOT_FOUND", "Không tìm thấy tin đăng.", 404);
  if (row.sellerId !== sellerId) throw new ListingError("FORBIDDEN", "Bạn không phải chủ tin đăng.", 403);
  if (!isListingStatus(row.status)) throw new ListingError("CONFLICT", "Trạng thái tin đăng không hợp lệ.", 409);
  return row;
}

export async function createListing(sellerId: string, input: ListingInput): Promise<SellerListing> {
  const imagesJson = validateListingImages(input.imagesJson);
  return prisma.$transaction(async (tx) => {
    await assertListingImagesOwnership(tx, sellerId, listingImageUrls(imagesJson), []);
    const resolved = await resolveAndAssertCatalogReferences(tx, sellerId, input);
    const resolvedCategoryId = resolved.categoryId ?? input.categoryId;

    // Lớp 1: Kiểm duyệt tự động theo điểm rủi ro (tin sạch từ thành viên uy tín -> ACTIVE ngay; tin rủi ro -> PENDING)
    const moderation = await evaluateListingAutoModeration(tx, {
      sellerId,
      categoryId: resolvedCategoryId,
      title: input.title,
      description: input.description,
      price: input.price,
      imagesJson,
      exchangePreference: input.exchangePreference,
      specsJson: input.specsJson,
    });

    const initialStatus =
      moderation.decision === "AUTO_APPROVED"
        ? LISTING_STATUS.ACTIVE
        : LISTING_STATUS.PENDING;

    const row = await tx.listing.create({
      data: {
        title: input.title,
        description: input.description,
        price: input.price,
        condition: input.condition,
        categoryId: resolvedCategoryId,
        brandId: resolved.brandId ?? null,
        specsJson: input.specsJson,
        imagesJson,
        allowExchange: input.allowExchange,
        exchangePreference: input.exchangePreference,
        sellerId,
        status: initialStatus,
      },
      select: SELLER_LISTING_SELECT,
    });

    if (initialStatus === LISTING_STATUS.ACTIVE) {
      await createNotification(
        {
          userId: sellerId,
          type: NOTIFICATION_TYPE.LISTING_APPROVED,
          title: "Tin đăng đã được duyệt tự động",
          message: `Tin "${row.title}" đạt tiêu chuẩn an toàn và đã hiển thị công khai ngay trên Elade.`,
          link: `/listings/${row.id}`,
        },
        tx,
      );
    }

    return {
      ...serializeListing(row),
      moderation,
    };
  });
}

export async function getSellerListings(sellerId: string, params: URLSearchParams): Promise<SellerListingsResult> {
  const { page, limit, skip, status } = getSellerListingFilters(params);
  const where = { sellerId, ...(status ? { status } : {}) };
  const [rows, total] = await prisma.$transaction([
    prisma.listing.findMany({ where, select: SELLER_LISTING_SELECT, skip, take: limit,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
    prisma.listing.count({ where }),
  ]);
  return { items: rows.map(serializeListing), page, limit, total };
}

async function updateOwnedListing(tx: Prisma.TransactionClient, row: ListingRow, data: Prisma.ListingUpdateManyMutationInput) {
  // Không ghi đè trạng thái nếu giao dịch/kiểm duyệt đã thay đổi tin sau khi đọc.
  const result = await tx.listing.updateMany({
    where: { id: row.id, sellerId: row.sellerId, status: row.status, updatedAt: row.updatedAt },
    data,
  });
  if (result.count !== 1) throw new ListingError("CONFLICT", "Tin đăng vừa thay đổi. Vui lòng tải lại.", 409);
  return serializeListing(await tx.listing.findUniqueOrThrow({ where: { id: row.id }, select: SELLER_LISTING_SELECT }));
}

function assertListingVersion(row: ListingRow, expectedUpdatedAt?: string): void {
  if (expectedUpdatedAt !== undefined && row.updatedAt.toISOString() !== expectedUpdatedAt) {
    throw new ListingError("CONFLICT", "Tin đăng đã thay đổi. Vui lòng tải lại trước khi thao tác.", 409);
  }
}

function sameSpecsJson(left: string | null, right: string | null): boolean {
  if (left === right) return true;
  if (left === null || right === null) return false;
  try {
    const leftValue: unknown = JSON.parse(left);
    const rightValue: unknown = JSON.parse(right);
    return isDeepStrictEqual(leftValue, rightValue);
  } catch { return false; }
}

export async function editListing(sellerId: string, id: string, input: Partial<ListingInput>, expectedUpdatedAt?: string): Promise<SellerListing> {
  const result = await prisma.$transaction(async (tx) => {
    const row = await getOwnedListing(tx, id, sellerId);
    assertListingVersion(row, expectedUpdatedAt);
    const status = row.status as ListingStatus;
    if (!isListingEditable(status)) throw new ListingError("CONFLICT", "Không thể sửa tin đang giao dịch, đã bán hoặc đã trao đổi.", 409);
    const resolved = await resolveAndAssertCatalogReferences(tx, sellerId, input);
    const updates = { ...resolved };
    // Giữ dữ liệu ảnh cũ khi người bán chỉ sửa thông tin khác của tin.
    if (updates.imagesJson !== undefined && updates.imagesJson !== row.imagesJson) {
      updates.imagesJson = validateListingImages(updates.imagesJson);
      await assertListingImagesOwnership(
        tx,
        sellerId,
        listingImageUrls(updates.imagesJson),
        listingImageUrls(row.imagesJson),
      );
    }
    // Khác định dạng/thứ tự khóa JSON không làm đổi nội dung, giữ dữ liệu gốc.
    if (updates.specsJson !== undefined && sameSpecsJson(updates.specsJson, row.specsJson)) {
      updates.specsJson = row.specsJson;
    }
    if (!(input.allowExchange ?? row.allowExchange)) updates.exchangePreference = null;
    const changed = (
      Object.keys(updates) as (keyof Omit<ListingInput, "customCategoryName" | "customBrandName">)[]
    ).some((key) => updates[key] !== row[key]);
    let nextStatus = status;
    // Tin đã duyệt có nội dung mới phải duyệt lại, kể cả khi đang ẩn.
    const needsReview = status === LISTING_STATUS.REJECTED
      || (changed && (status === LISTING_STATUS.ACTIVE || status === LISTING_STATUS.HIDDEN));
    if (needsReview) {
      assertListingTransition(status, LISTING_STATUS.PENDING);
      nextStatus = LISTING_STATUS.PENDING;
    }
    if (!changed && nextStatus === status) return { listing: serializeListing(row), removedImages: [] as string[] };
    const listing = await updateOwnedListing(tx, row, { ...updates, status: nextStatus });
    if (needsReview || (changed && status === LISTING_STATUS.PENDING)) {
      await rejectPendingListingInterests(tx, row, "edited");
    }
    const currentImages = new Set(listingImageUrls(listing.imagesJson));
    return { listing, removedImages: listingImageUrls(row.imagesJson).filter((url) => !currentImages.has(url)) };
  });
  const imageCleanupPending = await cleanupListingImages(result.removedImages);
  return { ...result.listing, ...(imageCleanupPending ? { imageCleanupPending: true } : {}) };
}

export async function toggleListingVisibility(sellerId: string, id: string, expectedUpdatedAt?: string): Promise<SellerListing> {
  return prisma.$transaction(async (tx) => {
    const row = await getOwnedListing(tx, id, sellerId);
    assertListingVersion(row, expectedUpdatedAt);
    const status = row.status as ListingStatus;
    const nextStatus = status === LISTING_STATUS.HIDDEN ? LISTING_STATUS.ACTIVE : LISTING_STATUS.HIDDEN;
    try {
      assertListingTransition(status, nextStatus);
    } catch {
      throw new ListingError("CONFLICT", "Chỉ có thể ẩn tin đang bán hoặc bỏ ẩn tin đã ẩn.", 409);
    }
    const listing = await updateOwnedListing(tx, row, { status: nextStatus });
    if (nextStatus === LISTING_STATUS.HIDDEN) await rejectPendingListingInterests(tx, row, "hidden");
    return listing;
  });
}

export async function deleteListing(sellerId: string, id: string, expectedUpdatedAt?: string): Promise<DeleteListingResult> {
  let images: string[];
  try {
    images = await prisma.$transaction(async (tx) => {
      const row = await getOwnedListing(tx, id, sellerId);
      assertListingVersion(row, expectedUpdatedAt);
      if (!isListingDeletable(row.status as ListingStatus)) {
        throw new ListingError("CONFLICT", "Chỉ được xóa tin chờ duyệt, bị từ chối hoặc đã ẩn.", 409);
      }
      const history = await tx.transaction.findFirst({ where: { OR: [{ listingId: id }, { secondaryListingId: id }] }, select: { id: true } });
      if (history) throw new ListingError("CONFLICT", "Tin đã có lịch sử giao dịch nên không thể xóa.", 409);
      // Không xóa dây chuyền hồ sơ/yêu cầu hoặc cả hội thoại thuộc thành viên khác.
      const linked = await Promise.all([
        tx.purchaseRequest.findFirst({ where: { listingId: id }, select: { id: true } }),
        tx.exchangeOffer.findFirst({ where: { OR: [{ targetListingId: id }, { offeredListingId: id }] }, select: { id: true } }),
        tx.report.findFirst({ where: { listingId: id }, select: { id: true } }),
        tx.conversation.findFirst({ where: { listingId: id }, select: { id: true } }),
        tx.message.findFirst({ where: { listingId: id }, select: { id: true } }),
      ]);
      if (linked.some(Boolean)) throw new ListingError("CONFLICT", "Tin đã có hoạt động cần giữ lại lịch sử. Bạn có thể giữ tin ở chế độ ẩn.", 409);
      const deleted = await tx.listing.deleteMany({ where: { id, sellerId, status: row.status, updatedAt: row.updatedAt } });
      if (deleted.count !== 1) throw new ListingError("CONFLICT", "Tin đăng vừa thay đổi. Vui lòng tải lại.", 409);
      return listingImageUrls(row.imagesJson);
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2003", "P2034"].includes(error.code)) {
      throw new ListingError("CONFLICT", "Tin vừa thay đổi hoặc có hoạt động liên quan. Vui lòng tải lại.", 409);
    }
    throw error;
  }
  const imageCleanupPending = await cleanupListingImages(images);
  return { id, ...(imageCleanupPending ? { imageCleanupPending: true } : {}) };
}

export const BUMP_COOLDOWN_MS = 24 * 60 * 60 * 1000;

/**
 * Nhân bản một tin đã bán, đã trao đổi hoặc bị từ chối thành tin đăng mới
 * (bắt buộc chạy lại qua kiểm duyệt tự động Lớp 1).
 */
export async function relistListing(
  sellerId: string,
  id: string,
): Promise<SellerListing> {
  return prisma.$transaction(async (tx) => {
    const row = await getOwnedListing(tx, id, sellerId);
    const status = row.status as ListingStatus;
    if (
      status !== LISTING_STATUS.SOLD &&
      status !== LISTING_STATUS.EXCHANGED &&
      status !== LISTING_STATUS.REJECTED
    ) {
      throw new ListingError(
        "CONFLICT",
        "Chỉ có thể đăng lại từ tin đã bán, đã trao đổi hoặc bị từ chối.",
        409,
      );
    }

    const moderation = await evaluateListingAutoModeration(tx, {
      sellerId,
      categoryId: row.categoryId,
      title: row.title,
      description: row.description,
      price: row.price,
      imagesJson: row.imagesJson,
      exchangePreference: row.exchangePreference,
      specsJson: row.specsJson,
      excludeListingId: row.id,
    });

    const initialStatus =
      moderation.decision === "AUTO_APPROVED"
        ? LISTING_STATUS.ACTIVE
        : LISTING_STATUS.PENDING;

    const cloned = await tx.listing.create({
      data: {
        sellerId,
        categoryId: row.categoryId,
        brandId: row.brandId,
        title: row.title,
        description: row.description,
        price: row.price,
        condition: row.condition,
        specsJson: row.specsJson,
        imagesJson: row.imagesJson,
        allowExchange: row.allowExchange,
        exchangePreference: row.exchangePreference,
        status: initialStatus,
      },
      select: SELLER_LISTING_SELECT,
    });

    if (initialStatus === LISTING_STATUS.ACTIVE) {
      await createNotification(
        {
          userId: sellerId,
          type: NOTIFICATION_TYPE.LISTING_APPROVED,
          title: "Tin đăng lại đã được duyệt tự động",
          message: `Tin "${cloned.title}" đạt tiêu chuẩn an toàn và đã hiển thị công khai trên Elade.`,
          link: `/listings/${cloned.id}`,
        },
        tx,
      );
    }

    return {
      ...serializeListing(cloned),
      moderation,
    };
  });
}

/**
 * Đẩy tin đăng ACTIVE lên mới nhất, áp dụng cooldown 24 giờ để chống spam.
 */
export async function bumpListing(
  sellerId: string,
  id: string,
): Promise<SellerListing> {
  return prisma.$transaction(async (tx) => {
    const row = await getOwnedListing(tx, id, sellerId);
    if (row.status !== LISTING_STATUS.ACTIVE) {
      throw new ListingError(
        "CONFLICT",
        "Chỉ có thể đẩy tin đang hiển thị công khai (ACTIVE).",
        409,
      );
    }
    const elapsedMs = Date.now() - row.updatedAt.getTime();
    if (elapsedMs < BUMP_COOLDOWN_MS) {
      const remainingHours = Math.max(
        1,
        Math.ceil((BUMP_COOLDOWN_MS - elapsedMs) / (60 * 60 * 1000)),
      );
      throw new ListingError(
        "RATE_LIMITED",
        `Tin đăng vừa được cập nhật/đẩy gần đây. Vui lòng thử lại sau khoảng ${remainingHours} giờ.`,
        429,
      );
    }
    return updateOwnedListing(tx, row, { updatedAt: new Date() });
  });
}
