import type { Prisma } from "@prisma/client";
import {
  EXCHANGE_OFFER_STATUS,
  LISTING_STATUS,
  PURCHASE_REQUEST_STATUS,
  ROLES,
  USER_STATUS,
  type Condition,
  type ListingStatus,
} from "@/lib/constants";
import {
  isListingAvailableForDeal,
  isListingPubliclyVisible,
} from "@/lib/listing-state";
import { prisma } from "@/lib/prisma";
import { getUsersReviewStatsMap, type UserReviewStats } from "@/features/review/service";
import type {
  DiscoveryCatalogSummary,
  DiscoveryFilterParams,
  DiscoveryListingDetail,
  DiscoveryListingItem,
  DiscoverySearchResult,
} from "./types";
import {
  matchesVietnameseKeyword,
  normalizeDiscoverySearchParams,
  parseImagesJson,
  parseSpecsJson,
} from "./utils";
import { MAX_COMPARE_ITEMS, normalizeCompareIds } from "./compare";

const LISTING_CARD_SELECT = {
  id: true,
  title: true,
  description: true,
  price: true,
  condition: true,
  specsJson: true,
  imagesJson: true,
  allowExchange: true,
  exchangePreference: true,
  status: true,
  createdAt: true,
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
      icon: true,
    },
  },
  brand: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
  seller: {
    select: {
      id: true,
      fullName: true,
      city: true,
      avatarUrl: true,
      shop: {
        select: {
          id: true,
          name: true,
          slug: true,
          avatarUrl: true,
          city: true,
          bannerTheme: true,
          isVerified: true,
        },
      },
    },
  },
} satisfies Prisma.ListingSelect;

type RawListingCardRow = Prisma.ListingGetPayload<{
  select: typeof LISTING_CARD_SELECT;
}>;

function mapRowToDiscoveryItem(
  row: RawListingCardRow,
  reviewStatsMap?: Map<string, UserReviewStats>,
): DiscoveryListingItem {
  const stats = reviewStatsMap?.get(row.seller.id);
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    price: row.price,
    condition: row.condition as Condition,
    specs: parseSpecsJson(row.specsJson),
    specsJson: row.specsJson,
    images: parseImagesJson(row.imagesJson),
    allowExchange: row.allowExchange,
    exchangePreference: row.exchangePreference,
    status: row.status as ListingStatus,
    createdAt: row.createdAt,
    category: row.category,
    brand: row.brand,
    seller: {
      id: row.seller.id,
      fullName: row.seller.fullName,
      city: row.seller.city || row.seller.shop?.city || "Hà Nội",
      avatarUrl: row.seller.avatarUrl,
      averageRating: stats?.averageRating ?? 0,
      reviewCount: stats?.reviewCount ?? 0,
      shop: row.seller.shop,
    },
  };
}

function buildActiveListingWhere(
  filters: DiscoveryFilterParams,
  options?: { omitCategory?: boolean; omitBrand?: boolean },
): Prisma.ListingWhereInput {
  const andConditions: Prisma.ListingWhereInput[] = [
    { status: LISTING_STATUS.ACTIVE },
    { seller: { status: USER_STATUS.ACTIVE } },
  ];

  if (!options?.omitCategory && filters.category) {
    andConditions.push({
      OR: [
        { category: { slug: filters.category } },
        { categoryId: filters.category },
      ],
    });
  }

  if (!options?.omitBrand && filters.brand) {
    andConditions.push({
      OR: [{ brand: { slug: filters.brand } }, { brandId: filters.brand }],
    });
  }

  if (filters.city) {
    andConditions.push({
      OR: [
        { seller: { city: filters.city } },
        { seller: { shop: { city: filters.city } } },
      ],
    });
  }

  if (filters.condition) {
    andConditions.push({ condition: filters.condition });
  }

  if (filters.minPrice !== undefined) {
    andConditions.push({ price: { gte: filters.minPrice } });
  }
  if (filters.maxPrice !== undefined) {
    andConditions.push({ price: { lte: filters.maxPrice } });
  }

  if (filters.allowExchange === true) {
    andConditions.push({ allowExchange: true });
  }

  return { AND: andConditions };
}

function hasFacetFilters(filters?: DiscoveryFilterParams): filters is DiscoveryFilterParams {
  if (!filters) return false;
  return Boolean(
    filters.q ||
      filters.category ||
      filters.brand ||
      filters.city ||
      filters.condition ||
      filters.minPrice !== undefined ||
      filters.maxPrice !== undefined ||
      filters.allowExchange,
  );
}

export async function getDiscoveryCatalog(
  filters?: DiscoveryFilterParams,
  options?: { includeBrands?: boolean },
): Promise<DiscoveryCatalogSummary> {
  const includeBrands = options?.includeBrands ?? true;

  if (!hasFacetFilters(filters)) {
    const [categories, brands, totalActiveListings, totalExchangeListings] =
      await Promise.all([
        prisma.category.findMany({
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            icon: true,
            _count: {
              select: {
                listings: {
                  where: {
                    status: LISTING_STATUS.ACTIVE,
                    seller: { status: USER_STATUS.ACTIVE },
                  },
                },
              },
            },
          },
        }),
        includeBrands
          ? prisma.brand.findMany({
              orderBy: { name: "asc" },
              select: {
                id: true,
                name: true,
                slug: true,
                logoUrl: true,
                _count: {
                  select: {
                    listings: {
                      where: {
                        status: LISTING_STATUS.ACTIVE,
                        seller: { status: USER_STATUS.ACTIVE },
                      },
                    },
                  },
                },
              },
            })
          : Promise.resolve([]),
        prisma.listing.count({
          where: {
            status: LISTING_STATUS.ACTIVE,
            seller: { status: USER_STATUS.ACTIVE },
          },
        }),
        prisma.listing.count({
          where: {
            status: LISTING_STATUS.ACTIVE,
            allowExchange: true,
            seller: { status: USER_STATUS.ACTIVE },
          },
        }),
      ]);

    return {
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        icon: c.icon,
        activeCount: c._count.listings,
      })),
      brands: brands.map((b) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        logoUrl: b.logoUrl,
        activeCount: b._count.listings,
      })),
      totalActiveListings,
      totalExchangeListings,
    };
  }

  // Đếm động theo bộ lọc đang áp dụng (faceted counts):
  // - Số lượng từng danh mục áp dụng mọi bộ lọc trừ chính `category`.
  // - Số lượng từng thương hiệu áp dụng mọi bộ lọc trừ chính `brand`.
  const whereForCategories = buildActiveListingWhere(filters, { omitCategory: true });
  const whereForBrands = buildActiveListingWhere(filters, { omitBrand: true });

  const [categories, brands, totalActiveListings, totalExchangeListings] =
    await Promise.all([
      prisma.category.findMany({
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          icon: true,
        },
      }),
      includeBrands
        ? prisma.brand.findMany({
            orderBy: { name: "asc" },
            select: {
              id: true,
              name: true,
              slug: true,
              logoUrl: true,
            },
          })
        : Promise.resolve([]),
      prisma.listing.count({
        where: {
          status: LISTING_STATUS.ACTIVE,
          seller: { status: USER_STATUS.ACTIVE },
        },
      }),
      prisma.listing.count({
        where: {
          status: LISTING_STATUS.ACTIVE,
          allowExchange: true,
          seller: { status: USER_STATUS.ACTIVE },
        },
      }),
    ]);

  const categoryCountMap = new Map<string, number>();
  const brandCountMap = new Map<string, number>();

  if (filters.q) {
    // Gộp 1 lượt quét duy nhất (bỏ cả category & brand) rồi phân tách đếm trong bộ nhớ
    const keyword = filters.q;
    const whereShared = buildActiveListingWhere(filters, {
      omitCategory: true,
      omitBrand: true,
    });
    const candidates = await prisma.listing.findMany({
      where: whereShared,
      select: {
        title: true,
        description: true,
        exchangePreference: true,
        categoryId: true,
        brandId: true,
        category: { select: { name: true, slug: true } },
        brand: { select: { name: true, slug: true } },
        seller: { select: { city: true } },
      },
    });

    for (const row of candidates) {
      const searchable = [
        row.title,
        row.description,
        row.exchangePreference ?? "",
        row.brand?.name ?? "",
        row.category.name,
        row.seller.city ?? "",
      ].join(" ");
      if (!matchesVietnameseKeyword(searchable, keyword)) continue;

      const matchesBrand =
        !filters.brand ||
        row.brandId === filters.brand ||
        row.brand?.slug === filters.brand;
      const matchesCategory =
        !filters.category ||
        row.categoryId === filters.category ||
        row.category.slug === filters.category;

      if (matchesBrand) {
        categoryCountMap.set(
          row.categoryId,
          (categoryCountMap.get(row.categoryId) ?? 0) + 1,
        );
      }
      if (matchesCategory && row.brandId) {
        brandCountMap.set(
          row.brandId,
          (brandCountMap.get(row.brandId) ?? 0) + 1,
        );
      }
    }
  } else {
    const [catGroups, brandGroups] = await Promise.all([
      prisma.listing.groupBy({
        by: ["categoryId"],
        where: whereForCategories,
        _count: { _all: true },
      }),
      includeBrands
        ? prisma.listing.groupBy({
            by: ["brandId"],
            where: whereForBrands,
            _count: { _all: true },
          })
        : Promise.resolve([]),
    ]);

    for (const group of catGroups) {
      categoryCountMap.set(group.categoryId, group._count._all);
    }
    for (const group of brandGroups) {
      if (group.brandId) {
        brandCountMap.set(group.brandId, group._count._all);
      }
    }
  }

  return {
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      icon: c.icon,
      activeCount: categoryCountMap.get(c.id) ?? 0,
    })),
    brands: brands.map((b) => ({
      id: b.id,
      name: b.name,
      slug: b.slug,
      logoUrl: b.logoUrl,
      activeCount: brandCountMap.get(b.id) ?? 0,
    })),
    totalActiveListings,
    totalExchangeListings,
  };
}

export async function getHomeFeaturedData(): Promise<{
  catalog: DiscoveryCatalogSummary;
  exchangeListings: DiscoveryListingItem[];
  latestListings: DiscoveryListingItem[];
}> {
  const [catalog, rawExchange, rawLatest] = await Promise.all([
    getDiscoveryCatalog(undefined, { includeBrands: false }),
    prisma.listing.findMany({
      where: {
        status: LISTING_STATUS.ACTIVE,
        allowExchange: true,
        seller: { status: USER_STATUS.ACTIVE },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: LISTING_CARD_SELECT,
    }),
    prisma.listing.findMany({
      where: {
        status: LISTING_STATUS.ACTIVE,
        seller: { status: USER_STATUS.ACTIVE },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: LISTING_CARD_SELECT,
    }),
  ]);

  const sellerIds = [
    ...rawExchange.map((r) => r.seller.id),
    ...rawLatest.map((r) => r.seller.id),
  ];
  const statsMap = await getUsersReviewStatsMap(sellerIds);

  return {
    catalog,
    exchangeListings: rawExchange.map((row) => mapRowToDiscoveryItem(row, statsMap)),
    latestListings: rawLatest.map((row) => mapRowToDiscoveryItem(row, statsMap)),
  };
}

export async function searchActiveListings(
  rawParams:
    | DiscoveryFilterParams
    | Record<string, string | string[] | undefined>,
): Promise<DiscoverySearchResult> {
  const filters: DiscoveryFilterParams =
    "sort" in rawParams &&
    "page" in rawParams &&
    "limit" in rawParams &&
    typeof rawParams.page === "number"
      ? (rawParams as DiscoveryFilterParams)
      : normalizeDiscoverySearchParams(
          rawParams as Record<string, string | string[] | undefined>,
        );

  const where = buildActiveListingWhere(filters);

  const orderBy: Prisma.ListingOrderByWithRelationInput =
    filters.sort === "price_asc"
      ? { price: "asc" }
      : filters.sort === "price_desc"
        ? { price: "desc" }
        : { createdAt: "desc" };

  let total: number;
  let totalPages: number;
  let safePage: number;
  let rows: RawListingCardRow[];

  if (filters.q) {
    // Hỗ trợ tìm kiếm tiếng Việt không dấu chính xác trên SQLite (kết hợp lọc chỉ mục có sẵn).
    const candidates = await prisma.listing.findMany({
      where,
      orderBy,
      select: LISTING_CARD_SELECT,
    });
    const matched = candidates.filter((row) => {
      const searchable = [
        row.title,
        row.description,
        row.exchangePreference ?? "",
        row.brand?.name ?? "",
        row.category.name,
        row.seller.city ?? "",
      ].join(" ");
      return matchesVietnameseKeyword(searchable, filters.q!);
    });
    total = matched.length;
    totalPages = Math.max(1, Math.ceil(total / filters.limit));
    safePage = Math.min(Math.max(1, filters.page), totalPages);
    const skip = (safePage - 1) * filters.limit;
    rows = matched.slice(skip, skip + filters.limit);
  } else {
    total = await prisma.listing.count({ where });
    totalPages = Math.max(1, Math.ceil(total / filters.limit));
    safePage = Math.min(Math.max(1, filters.page), totalPages);
    const skip = (safePage - 1) * filters.limit;
    rows =
      total === 0
        ? []
        : await prisma.listing.findMany({
            where,
            orderBy,
            skip,
            take: filters.limit,
            select: LISTING_CARD_SELECT,
          });
  }

  const statsMap = await getUsersReviewStatsMap(rows.map((r) => r.seller.id));
  const appliedFilters: DiscoveryFilterParams = {
    ...filters,
    page: safePage,
  };

  return {
    items: rows.map((row) => mapRowToDiscoveryItem(row, statsMap)),
    total,
    page: safePage,
    limit: filters.limit,
    totalPages,
    appliedFilters,
  };
}

/**
 * Truy vấn chi tiết một tin đăng theo ID kèm khoảng giá tham khảo thị trường và tin liên quan.
 * Tin PENDING/HIDDEN/REJECTED chỉ hiển thị cho chính chủ tin hoặc Admin kiểm duyệt.
 */
export async function getListingDetailById(
  id: string,
  options?: { viewer?: { id: string; role: string } | null },
): Promise<{
  listing: DiscoveryListingDetail | null;
  relatedListings: DiscoveryListingItem[];
}> {
  if (!id || id.trim().length === 0) {
    return { listing: null, relatedListings: [] };
  }

  const row = await prisma.listing.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      description: true,
      price: true,
      condition: true,
      specsJson: true,
      imagesJson: true,
      allowExchange: true,
      exchangePreference: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
          icon: true,
        },
      },
      brand: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      seller: {
        select: {
          id: true,
          fullName: true,
          phone: true,
          city: true,
          avatarUrl: true,
          status: true,
          createdAt: true,
          shop: {
            select: {
              id: true,
              name: true,
              slug: true,
              avatarUrl: true,
              city: true,
              bannerTheme: true,
              isVerified: true,
              tagline: true,
            },
          },
          _count: {
            select: {
              listings: {
                where: { status: LISTING_STATUS.ACTIVE },
              },
            },
          },
        },
      },
      _count: {
        select: {
          purchaseRequests: {
            where: { status: PURCHASE_REQUEST_STATUS.PENDING },
          },
          offersAsTarget: {
            where: { status: EXCHANGE_OFFER_STATUS.PENDING },
          },
        },
      },
    },
  });

  if (!row) {
    return { listing: null, relatedListings: [] };
  }

  const status = row.status as ListingStatus;
  const viewer = options?.viewer ?? null;
  const isOwnerOrAdmin = Boolean(
    viewer && (viewer.role === ROLES.ADMIN || viewer.id === row.seller.id),
  );

  const sellerActive = row.seller.status === USER_STATUS.ACTIVE;
  const canViewDetail =
    isOwnerOrAdmin ||
    (sellerActive &&
      (isListingPubliclyVisible(status) ||
        status === LISTING_STATUS.IN_TRANSACTION ||
        status === LISTING_STATUS.SOLD ||
        status === LISTING_STATUS.EXCHANGED));

  if (!canViewDetail) {
    return { listing: null, relatedListings: [] };
  }

  const [relatedRows, soldCount] = await Promise.all([
    prisma.listing.findMany({
      where: {
        categoryId: row.category.id,
        status: LISTING_STATUS.ACTIVE,
        seller: { status: USER_STATUS.ACTIVE },
        id: { not: row.id },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: LISTING_CARD_SELECT,
    }),
    prisma.listing.count({
      where: {
        sellerId: row.seller.id,
        status: { in: [LISTING_STATUS.SOLD, LISTING_STATUS.EXCHANGED] },
      },
    }),
  ]);

  // Gộp 1 lượt gọi duy nhất thống kê sao cho cả chủ tin và các tin tương tự
  const combinedStatsMap = await getUsersReviewStatsMap([
    row.seller.id,
    ...relatedRows.map((r) => r.seller.id),
  ]);
  const sellerStats = combinedStatsMap.get(row.seller.id);

  const detail: DiscoveryListingDetail = {
    id: row.id,
    title: row.title,
    description: row.description,
    price: row.price,
    condition: row.condition as Condition,
    specs: parseSpecsJson(row.specsJson),
    specsJson: row.specsJson,
    images: parseImagesJson(row.imagesJson),
    allowExchange: row.allowExchange,
    exchangePreference: row.exchangePreference,
    status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    category: row.category,
    brand: row.brand,
    seller: {
      id: row.seller.id,
      fullName: row.seller.fullName,
      phone: row.seller.phone,
      city: row.seller.city || row.seller.shop?.city || "Hà Nội",
      avatarUrl: row.seller.avatarUrl,
      createdAt: row.seller.createdAt,
      averageRating: sellerStats?.averageRating ?? 0,
      reviewCount: sellerStats?.reviewCount ?? 0,
      shop: row.seller.shop,
      activeListingCount: sellerActive ? row.seller._count.listings : 0,
      soldListingCount: soldCount,
    },
    isAvailableForDeal: isListingAvailableForDeal(status) && sellerActive,
    pendingPurchaseRequestCount: row._count.purchaseRequests,
    pendingExchangeOfferCount: row._count.offersAsTarget,
  };

  return {
    listing: detail,
    relatedListings: relatedRows.map((r) => mapRowToDiscoveryItem(r, combinedStatsMap)),
  };
}

export async function getListingsForComparison(
  rawIds: string | string[] | null | undefined,
): Promise<DiscoveryListingItem[]> {
  const ids = normalizeCompareIds(rawIds, MAX_COMPARE_ITEMS);
  if (ids.length === 0) {
    return [];
  }

  const rows = await prisma.listing.findMany({
    where: {
      id: { in: ids },
      status: LISTING_STATUS.ACTIVE,
      seller: { status: USER_STATUS.ACTIVE },
    },
    select: LISTING_CARD_SELECT,
  });

  const statsMap = await getUsersReviewStatsMap(rows.map((r) => r.seller.id));
  const rowById = new Map<string, RawListingCardRow>();
  for (const row of rows) {
    rowById.set(row.id, row);
  }

  const ordered: DiscoveryListingItem[] = [];
  for (const id of ids) {
    const matched = rowById.get(id);
    if (matched) {
      ordered.push(mapRowToDiscoveryItem(matched, statsMap));
    }
  }

  return ordered;
}

/** Truy vấn gọn tối đa `take` tin đang mở bán để gợi ý cho trang /compare. */
export async function getSuggestedCompareListings(
  excludeIds: string[] = [],
  take = 5,
): Promise<DiscoveryListingItem[]> {
  const rows = await prisma.listing.findMany({
    where: {
      status: LISTING_STATUS.ACTIVE,
      seller: { status: USER_STATUS.ACTIVE },
      ...(excludeIds.length > 0 ? { id: { notIn: excludeIds } } : {}),
    },
    orderBy: { createdAt: "desc" },
    take,
    select: LISTING_CARD_SELECT,
  });
  const statsMap = await getUsersReviewStatsMap(rows.map((r) => r.seller.id));
  return rows.map((row) => mapRowToDiscoveryItem(row, statsMap));
}
