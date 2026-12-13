import type { Prisma } from "@prisma/client";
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
import { ListingError } from "./errors";
import { getSellerListingFilters, validateListingImages } from "./validation";
import type { ListingInput, SellerListing, SellerListingsResult } from "./types";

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

function slugifyCatalogName(name: string): string {
  const normalized = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return normalized || `muc-${Date.now()}`;
}

async function resolveAndAssertCatalogReferences(
  tx: Prisma.TransactionClient,
  input: Partial<ListingInput>,
): Promise<Omit<Partial<ListingInput>, "customCategoryName" | "customBrandName">> {
  const { customCategoryName, customBrandName, ...rest } = input;
  const resolved: Omit<Partial<ListingInput>, "customCategoryName" | "customBrandName"> = { ...rest };

  if (customCategoryName) {
    const slug = slugifyCatalogName(customCategoryName);
    const category = await tx.category.upsert({
      where: { slug },
      update: {},
      create: {
        name: customCategoryName,
        slug,
        icon: "📦",
      },
      select: { id: true },
    });
    resolved.categoryId = category.id;
  } else if (resolved.categoryId) {
    const category = await tx.category.findUnique({ where: { id: resolved.categoryId }, select: { id: true } });
    if (!category) throw new ListingError("VALIDATION_ERROR", "Danh mục không tồn tại.", 400);
  }

  if (customBrandName) {
    const slug = slugifyCatalogName(customBrandName);
    const brand = await tx.brand.upsert({
      where: { slug },
      update: {},
      create: {
        name: customBrandName,
        slug,
      },
      select: { id: true },
    });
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
    const resolved = await resolveAndAssertCatalogReferences(tx, input);
    const resolvedCategoryId = resolved.categoryId ?? input.categoryId;

    // Lớp 1: Kiểm duyệt tự động theo điểm rủi ro (tin sạch từ thành viên uy tín -> ACTIVE ngay; tin rủi ro -> PENDING)
    const moderation = await evaluateListingAutoModeration(tx, {
      sellerId,
      categoryId: resolvedCategoryId,
      title: input.title,
      description: input.description,
      price: input.price,
      imagesJson,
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

export async function editListing(sellerId: string, id: string, input: Partial<ListingInput>): Promise<SellerListing> {
  return prisma.$transaction(async (tx) => {
    const row = await getOwnedListing(tx, id, sellerId);
    const status = row.status as ListingStatus;
    if (!isListingEditable(status)) throw new ListingError("CONFLICT", "Không thể sửa tin đang giao dịch, đã bán hoặc đã trao đổi.", 409);
    const resolved = await resolveAndAssertCatalogReferences(tx, input);
    const updates = { ...resolved };
    // Giữ dữ liệu ảnh cũ khi người bán chỉ sửa thông tin khác của tin.
    if (updates.imagesJson !== undefined && updates.imagesJson !== row.imagesJson) {
      updates.imagesJson = validateListingImages(updates.imagesJson);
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
    if (!changed && nextStatus === status) return serializeListing(row);
    return updateOwnedListing(tx, row, { ...updates, status: nextStatus });
  });
}

export async function toggleListingVisibility(sellerId: string, id: string): Promise<SellerListing> {
  return prisma.$transaction(async (tx) => {
    const row = await getOwnedListing(tx, id, sellerId);
    const status = row.status as ListingStatus;
    const nextStatus = status === LISTING_STATUS.HIDDEN ? LISTING_STATUS.ACTIVE : LISTING_STATUS.HIDDEN;
    try {
      assertListingTransition(status, nextStatus);
    } catch {
      throw new ListingError("CONFLICT", "Chỉ có thể ẩn tin đang bán hoặc bỏ ẩn tin đã ẩn.", 409);
    }
    return updateOwnedListing(tx, row, { status: nextStatus });
  });
}
