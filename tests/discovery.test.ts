import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  formatUnreadBadge,
  resolveSafeNotificationLink,
} from "@/components/layout/notification-utils";
import {
  formatPriceVnd,
  getStatusBadgeMeta,
  resolveListingImages,
} from "@/components/ui";
import {
  MAX_COMPARE_ITEMS,
  buildCompareHref,
  buildComparisonMatrix,
  formatSpecLabel,
  getDiscoveryCatalog,
  getHomeFeaturedData,
  getListingDetailById,
  getListingsForComparison,
  getNextGalleryIndex,
  normalizeCompareIds,
  normalizeDiscoverySearchParams,
  parseImagesJson,
  parseSpecsJson,
  searchActiveListings,
  serializeDiscoverySearchParams,
} from "@/features/discovery";
import {
  matchesVietnameseKeyword,
  normalizeVietnameseSearchText,
} from "@/features/discovery/utils";
import {
  CONDITION,
  EXCHANGE_OFFER_STATUS,
  LISTING_STATUS,
  PURCHASE_REQUEST_STATUS,
  REPORT_STATUS,
  ROLES,
  TRANSACTION_STATUS,
  USER_STATUS,
} from "@/lib/constants";

/**
 * TEST SUITE CHO MODULE UI KIT & DISCOVERY — TV4 (UI/UX Lead)
 */
describe("Shared UI Helpers — StatusBadge & PriceText (TV4)", () => {
  it("getStatusBadgeMeta trả đúng nhãn tiếng Việt và màu sắc cho Listing, PurchaseRequest, ExchangeOffer, Transaction, Report", () => {
    expect(getStatusBadgeMeta(LISTING_STATUS.ACTIVE, "listing")).toMatchObject({
      label: "Đang bán",
      tone: "success",
    });
    expect(
      getStatusBadgeMeta(LISTING_STATUS.EXCHANGED, "listing"),
    ).toMatchObject({
      label: "Đã trao đổi",
      tone: "exchange",
    });
    expect(
      getStatusBadgeMeta(PURCHASE_REQUEST_STATUS.PENDING, "purchaseRequest"),
    ).toMatchObject({
      label: "Chờ người bán phản hồi",
      tone: "warning",
    });
    expect(
      getStatusBadgeMeta(EXCHANGE_OFFER_STATUS.ACCEPTED, "exchangeOffer"),
    ).toMatchObject({
      label: "Đồng ý trao đổi",
      tone: "exchange",
    });
    expect(
      getStatusBadgeMeta(TRANSACTION_STATUS.COMPLETED, "transaction"),
    ).toMatchObject({
      label: "Giao dịch hoàn tất",
      tone: "success",
    });
    expect(getStatusBadgeMeta(REPORT_STATUS.PENDING, "report")).toMatchObject({
      label: "Chờ xử lý báo cáo",
      tone: "warning",
    });
    expect(getStatusBadgeMeta(CONDITION.LIKE_NEW, "condition")).toMatchObject({
      label: "Như mới",
      tone: "info",
    });
  });

  it("formatPriceVnd định dạng đúng tiền tệ VNĐ và xử lý số âm an toàn", () => {
    expect(formatPriceVnd(25900000)).toBe("25.900.000 ₫");
    expect(formatPriceVnd(0)).toBe("0 ₫");
    expect(formatPriceVnd(-5000)).toBe("0 ₫");
  });

  it("resolveListingImages giải mã JSON ảnh hợp lệ và fallback khi JSON lỗi", () => {
    expect(resolveListingImages(undefined, '["/images/test.svg"]')).toEqual([
      "/images/test.svg",
    ]);
    expect(resolveListingImages(undefined, "{invalid-json")).toEqual([
      "/images/placeholder-device.svg",
    ]);
  });
});

describe("Discovery Utils — Chuẩn hoá bộ lọc & Thông số kỹ thuật (TV4)", () => {
  it("TC-F04-03-01-03-1 [AC-F04-03-01-03]: parseSpecsJson và parseImagesJson xử lý JSON lỗi cú pháp an toàn không crash", () => {
    const specs = parseSpecsJson('{"screen":"6.7 inch","battery":"98%"}');
    expect(specs).toEqual({ screen: "6.7 inch", battery: "98%" });
    expect(formatSpecLabel("screen")).toBe("Màn hình");
    expect(parseSpecsJson("bad-json")).toEqual({});
    expect(parseImagesJson("{bad-json")).toEqual([
      "/images/placeholder-device.svg",
    ]);
  });

  it("TC-F04-02-01-02-1 [AC-F04-02-01-02]: normalizeDiscoverySearchParams tự hoán đổi minPrice > maxPrice và đưa sort/condition sai về mặc định", () => {
    const normalized = normalizeDiscoverySearchParams({
      q: "  MacBook  ",
      condition: "INVALID_CONDITION",
      minPrice: "30000000",
      maxPrice: "10000000",
      allowExchange: "true",
      sort: "invalid",
      page: "-3",
    });

    expect(normalized.q).toBe("MacBook");
    expect(normalized.condition).toBeUndefined();
    expect(normalized.minPrice).toBe(10000000);
    expect(normalized.maxPrice).toBe(30000000);
    expect(normalized.allowExchange).toBe(true);
    expect(normalized.sort).toBe("newest");
    expect(normalized.page).toBe(1);
  });

  it("serializeDiscoverySearchParams tạo đúng đối tượng query từ bộ lọc", () => {
    const serialized = serializeDiscoverySearchParams({
      q: "iPhone",
      category: "dien-thoai",
      allowExchange: true,
      sort: "price_asc",
    });
    expect(serialized).toMatchObject({
      q: "iPhone",
      category: "dien-thoai",
      allowExchange: "true",
      sort: "price_asc",
    });
  });
});

describe("Discovery Prisma Queries — Tìm kiếm, Lọc & Xem chi tiết (TV4)", () => {
  it("getDiscoveryCatalog trả đủ danh mục, thương hiệu và số tin đang ACTIVE", async () => {
    const catalog = await getDiscoveryCatalog();
    expect(catalog.categories.length).toBeGreaterThanOrEqual(5);
    expect(catalog.categories.map((c) => c.slug)).toEqual(
      expect.arrayContaining([
        "dien-thoai",
        "laptop",
        "may-tinh-bang",
        "tai-nghe-dong-ho",
        "linh-kien-phu-kien",
      ]),
    );
    expect(catalog.brands.length).toBeGreaterThanOrEqual(6);
    expect(catalog.totalActiveListings).toBeGreaterThanOrEqual(9);
    expect(catalog.totalExchangeListings).toBeGreaterThanOrEqual(6);
  });

  it("TC-F04-01-01-01-1 [AC-F04-01-01-01]: getHomeFeaturedData chỉ trả tin ACTIVE và khu vực trao đổi đều có allowExchange = true", async () => {
    const homeData = await getHomeFeaturedData();
    expect(homeData.exchangeListings.length).toBeGreaterThan(0);
    expect(homeData.latestListings.length).toBeGreaterThan(0);
    for (const item of homeData.latestListings) {
      expect(item.status).toBe(LISTING_STATUS.ACTIVE);
    }
    for (const item of homeData.exchangeListings) {
      expect(item.allowExchange).toBe(true);
      expect(item.status).toBe(LISTING_STATUS.ACTIVE);
    }
  });

  it("TC-F04-02-01-01-1 [AC-F04-02-01-01]: searchActiveListings chỉ trả tin ACTIVE và lọc chính xác theo danh mục + allowExchange", async () => {
    const phoneResult = await searchActiveListings({
      category: "dien-thoai",
      allowExchange: "true",
    });

    expect(phoneResult.items.length).toBeGreaterThan(0);
    for (const item of phoneResult.items) {
      expect(item.status).toBe(LISTING_STATUS.ACTIVE);
      expect(item.category.slug).toBe("dien-thoai");
      expect(item.allowExchange).toBe(true);
    }

    const laptopResult = await searchActiveListings({
      category: "laptop",
      allowExchange: "true",
    });

    expect(laptopResult.items.length).toBeGreaterThan(0);
    for (const item of laptopResult.items) {
      expect(item.status).toBe(LISTING_STATUS.ACTIVE);
      expect(item.category.slug).toBe("laptop");
      expect(item.allowExchange).toBe(true);
    }
  });

  it("searchActiveListings hỗ trợ sắp xếp theo giá tăng dần (price_asc) và khoảng giá", async () => {
    const result = await searchActiveListings({
      minPrice: "5000000",
      maxPrice: "40000000",
      sort: "price_asc",
    });

    expect(result.items.length).toBeGreaterThan(1);
    for (let i = 1; i < result.items.length; i++) {
      expect(result.items[i].price).toBeGreaterThanOrEqual(
        result.items[i - 1].price,
      );
      expect(result.items[i].price).toBeGreaterThanOrEqual(5000000);
      expect(result.items[i].price).toBeLessThanOrEqual(40000000);
    }
  });

  it("TC-F04-03-01-01-1 [AC-F04-03-01-01]: getListingDetailById trả chi tiết đầy đủ cho tin ACTIVE và không lộ passwordHash", async () => {
    const { listing, relatedListings } =
      await getListingDetailById("lst-iphone15pm");

    expect(listing).not.toBeNull();
    expect(listing?.title).toContain("iPhone 15 Pro Max");
    expect(listing?.specs).toHaveProperty("screen");
    expect(listing?.seller).not.toHaveProperty("passwordHash");
    expect(relatedListings.length).toBeGreaterThan(0);
  });

  it("TC-F04-03-01-02-1 [AC-F04-03-01-02]: getListingDetailById trả null đối với tin PENDING hoặc ID không tồn tại", async () => {
    const pendingRes = await getListingDetailById("lst-tab-s9");
    expect(pendingRes.listing).toBeNull();

    const notFoundRes = await getListingDetailById("id-khong-ton-tai-999");
    expect(notFoundRes.listing).toBeNull();
  });
});

describe("Sprint 3 — So sánh cấu hình specsJson, NotificationBell & Lightbox (TV4)", () => {
  it("TC-F04-05-01-01-1 [AC-F04-05-01-01]: getListingsForComparison & buildComparisonMatrix so sánh 2-3 tin ACTIVE, đánh dấu khác biệt đúng và không lộ passwordHash", async () => {
    const compared = await getListingsForComparison(
      "lst-iphone15pm,lst-xiaomi14,lst-s24ultra",
    );

    expect(compared).toHaveLength(3);
    expect(compared.map((item) => item.id)).toEqual([
      "lst-iphone15pm",
      "lst-xiaomi14",
      "lst-s24ultra",
    ]);
    for (const item of compared) {
      expect(item.status).toBe(LISTING_STATUS.ACTIVE);
      expect(item.seller).not.toHaveProperty("passwordHash");
    }

    // So sánh 2 tin cùng storage (256GB) nhưng khác chip & screen
    const twoItemMatrix = buildComparisonMatrix(compared.slice(0, 2));
    const storageRow = twoItemMatrix.find((r) => r.key === "storage");
    const chipRow = twoItemMatrix.find((r) => r.key === "chip");
    expect(storageRow).toMatchObject({
      label: "Dung lượng lưu trữ",
      values: ["256GB", "256GB"],
      hasDifference: false,
    });
    expect(chipRow).toMatchObject({
      label: "Vi xử lý (Chip)",
      values: ["Apple A17 Pro", "Snapdragon 8 Gen 3"],
      hasDifference: true,
    });

    // So sánh đủ 3 tin -> storage giờ khác nhau (256GB vs 256GB vs 512GB)
    const threeItemMatrix = buildComparisonMatrix(compared);
    const threeStorageRow = threeItemMatrix.find((r) => r.key === "storage");
    expect(threeStorageRow?.hasDifference).toBe(true);
    expect(threeStorageRow?.values).toEqual(["256GB", "256GB", "512GB"]);
  });

  it("TC-F04-05-01-02-1 [AC-F04-05-01-02]: normalizeCompareIds giới hạn tối đa 3 ID, khử trùng và getListingsForComparison bỏ qua tin không ACTIVE / ID giả", async () => {
    const normalized = normalizeCompareIds([
      " lst-iphone15pm , lst-s24ultra ",
      "lst-iphone15pm",
      "lst-xiaomi14",
      "lst-mba-m3",
    ]);
    expect(normalized).toHaveLength(MAX_COMPARE_ITEMS);
    expect(normalized).toEqual([
      "lst-iphone15pm",
      "lst-s24ultra",
      "lst-xiaomi14",
    ]);
    expect(buildCompareHref(normalized)).toBe(
      "/compare?ids=lst-iphone15pm%2Clst-s24ultra%2Clst-xiaomi14",
    );

    // Truyền kèm 1 tin PENDING (lst-tab-s9) và 1 ID không tồn tại -> chỉ giữ tin ACTIVE
    const filtered = await getListingsForComparison(
      "lst-iphone15pm,lst-tab-s9,id-khong-ton-tai",
    );
    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.id).toBe("lst-iphone15pm");
    expect(filtered[0]?.status).toBe(LISTING_STATUS.ACTIVE);
  });

  it("TC-F04-05-01-03-1 [AC-F04-05-01-03]: buildComparisonMatrix chịu lỗi an toàn khi specsJson là null hoặc hỏng cú pháp JSON", () => {
    const matrix = buildComparisonMatrix([
      { id: "a", specsJson: '{"ram":"16GB","storage":"512GB"}' },
      { id: "b", specsJson: "{invalid-json-syntax" },
      { id: "c", specsJson: null },
    ]);

    expect(matrix).toHaveLength(2);
    const ramRow = matrix.find((r) => r.key === "ram");
    expect(ramRow).toMatchObject({
      label: "Bộ nhớ RAM",
      values: ["16GB", null, null],
      hasDifference: true,
    });
    expect(buildComparisonMatrix([])).toEqual([]);
  });

  it("TC-F04-06-01-01-1 [AC-F04-06-01-01]: resolveSafeNotificationLink và formatUnreadBadge chặn URL ngoài độc hại và định dạng badge chuẩn", () => {
    expect(resolveSafeNotificationLink("/transactions")).toBe("/transactions");
    expect(resolveSafeNotificationLink(" /buyer/requests?tab=pending ")).toBe(
      "/buyer/requests?tab=pending",
    );
    expect(resolveSafeNotificationLink("https://evil.example/phish")).toBe("/");
    expect(resolveSafeNotificationLink("//evil.example/phish")).toBe("/");
    expect(resolveSafeNotificationLink("")).toBe("/");
    expect(resolveSafeNotificationLink(null)).toBe("/");

    expect(formatUnreadBadge(0)).toBeNull();
    expect(formatUnreadBadge(-3)).toBeNull();
    expect(formatUnreadBadge(5)).toBe("5");
    expect(formatUnreadBadge(99)).toBe("99");
    expect(formatUnreadBadge(120)).toBe("99+");
  });

  it("TC-F04-06-01-02-1 [AC-F04-06-01-02]: getNextGalleryIndex tính chỉ số vòng tròn tiến/lùi cho Gallery và Lightbox", () => {
    // Mảng 3 ảnh: chuyển tiến/lùi vòng tròn
    expect(getNextGalleryIndex(0, 3, 1)).toBe(1);
    expect(getNextGalleryIndex(2, 3, 1)).toBe(0);
    expect(getNextGalleryIndex(0, 3, -1)).toBe(2);
    expect(getNextGalleryIndex(1, 3, -1)).toBe(0);

    // Mảng 1 ảnh hoặc 0 ảnh -> luôn giữ 0 an toàn
    expect(getNextGalleryIndex(0, 1, 1)).toBe(0);
    expect(getNextGalleryIndex(0, 1, -1)).toBe(0);
    expect(getNextGalleryIndex(0, 0, 1)).toBe(0);
  });

  it("tìm kiếm từ khóa tiếng Việt không dấu khớp chính xác tin đăng có dấu", async () => {
    expect(normalizeVietnameseSearchText("Điện thoại Đà Nẵng")).toBe(
      "dien thoai da nang",
    );
    expect(
      matchesVietnameseKeyword("Tai nghe Sony WH-1000XM5 Đà Nẵng", "tai nghe da nang"),
    ).toBe(true);
    expect(
      matchesVietnameseKeyword("MacBook Air M3", "dien thoai"),
    ).toBe(false);

    const res = await searchActiveListings({ q: "dien thoai" });
    expect(res.items.length).toBeGreaterThan(0);
    expect(res.total).toBeGreaterThan(0);
  });

  it("getDiscoveryCatalog cập nhật số lượng động (faceted counts) theo bộ lọc danh mục và thương hiệu", async () => {
    const filters = normalizeDiscoverySearchParams({
      category: "dien-thoai",
      brand: "apple",
    });
    const [globalCatalog, filteredCatalog, searchResult] = await Promise.all([
      getDiscoveryCatalog(),
      getDiscoveryCatalog(filters),
      searchActiveListings(filters),
    ]);

    const appleGlobal = globalCatalog.brands.find((b) => b.slug === "apple");
    const appleFiltered = filteredCatalog.brands.find((b) => b.slug === "apple");
    const phoneFiltered = filteredCatalog.categories.find(
      (c) => c.slug === "dien-thoai",
    );

    expect(appleGlobal).toBeDefined();
    expect(appleFiltered).toBeDefined();
    expect(phoneFiltered).toBeDefined();
    expect(appleFiltered!.activeCount).toBe(searchResult.total);
    expect(phoneFiltered!.activeCount).toBe(searchResult.total);
    expect(appleFiltered!.activeCount).toBeLessThanOrEqual(
      appleGlobal!.activeCount,
    );
  });
});

describe("V2 Security, Boundary & UX Regressions (TV4)", () => {
  const v2Suffix = randomUUID();
  let lockedSellerId = "";
  let lockedListingId = "";
  let v2CategoryId = "";

  beforeAll(async () => {
    v2CategoryId = (
      await prisma.category.create({
        data: {
          name: `Danh mục V2 ${v2Suffix}`,
          slug: `v2-cat-${v2Suffix}`,
        },
        select: { id: true },
      })
    ).id;

    lockedSellerId = (
      await prisma.user.create({
        data: {
          email: `locked-v2-${v2Suffix}@example.test`,
          fullName: "Locked Seller V2",
          passwordHash: "fixture-hash",
          role: ROLES.USER,
          status: USER_STATUS.LOCKED,
          phone: "0909888777",
        },
        select: { id: true },
      })
    ).id;

    lockedListingId = (
      await prisma.listing.create({
        data: {
          sellerId: lockedSellerId,
          categoryId: v2CategoryId,
          title: `Thiết bị ẩn người bán bị khóa ${v2Suffix}`,
          description: "Tin đăng của tài khoản LOCKED không được xuất hiện công khai.",
          price: 10_000_000,
          condition: CONDITION.LIKE_NEW,
          status: LISTING_STATUS.ACTIVE,
        },
        select: { id: true },
      })
    ).id;
  });

  afterAll(async () => {
    if (lockedListingId) {
      await prisma.listing.deleteMany({ where: { id: lockedListingId } });
    }
    if (v2CategoryId) {
      await prisma.category.deleteMany({ where: { id: v2CategoryId } });
    }
    if (lockedSellerId) {
      await prisma.user.deleteMany({ where: { id: lockedSellerId } });
    }
  });

  it("chặn INT32 overflow, guard prototype key trong formatSpecLabel/parseSpecsJson và ẩn conditionDetail trong compare", () => {
    const params = normalizeDiscoverySearchParams({
      page: "999999999999",
      minPrice: "9000000000000",
      maxPrice: "9500000000000",
    });
    expect(params.page).toBeLessThanOrEqual(10_000);
    expect(params.minPrice).toBeLessThanOrEqual(2_147_483_647);
    expect(params.maxPrice).toBeLessThanOrEqual(2_147_483_647);

    expect(formatSpecLabel("constructor")).toBe("Constructor");
    expect(formatSpecLabel("__proto__")).toBe("__proto__");
    expect(
      parseSpecsJson('{"constructor":"evil","__proto__":"x","ram":"16GB"}'),
    ).toEqual({ ram: "16GB" });

    const matrix = buildComparisonMatrix([
      { id: "x1", specsJson: '{"conditionDetail":"Pin 99%","ram":"8GB"}' },
      { id: "x2", specsJson: '{"conditionDetail":"Pin 95%","ram":"16GB"}' },
    ]);
    expect(matrix.some((row) => row.key.toLowerCase() === "conditiondetail")).toBe(
      false,
    );
    expect(matrix.some((row) => row.key === "ram")).toBe(true);
  });

  it("clamp page <= totalPages khi truy vấn ?page=999 và ẩn hoàn toàn tin của seller LOCKED", async () => {
    const highPage = await searchActiveListings({ page: "999", limit: "15" });
    expect(highPage.page).toBe(highPage.totalPages);
    expect(highPage.items.length).toBeGreaterThan(0);

    const lockedSearch = await searchActiveListings({ q: v2Suffix });
    expect(lockedSearch.items.some((item) => item.id === lockedListingId)).toBe(
      false,
    );

    const lockedDetail = await getListingDetailById(lockedListingId);
    expect(lockedDetail.listing).toBeNull();

    const lockedCompare = await getListingsForComparison(lockedListingId);
    expect(lockedCompare).toHaveLength(0);
  });

  it("StatusBadge hỗ trợ DISPUTED và resolveSafeNotificationLink chặn backslash open-redirect", () => {
    expect(
      getStatusBadgeMeta(TRANSACTION_STATUS.DISPUTED, "transaction"),
    ).toMatchObject({
      label: "Đang tranh chấp",
      tone: "danger",
    });
    expect(resolveSafeNotificationLink("/\\evil.com")).toBe("/");
  });

  it("TC-10.2.2-1 [AC-10.2.2]: chủ tin hoặc ADMIN xem được chi tiết tin PENDING qua getListingDetailById", async () => {
    const pendingRow = await prisma.listing.findUnique({
      where: { id: "lst-tab-s9" },
      select: { id: true, sellerId: true, status: true },
    });
    expect(pendingRow?.status).toBe(LISTING_STATUS.PENDING);

    const ownerResult = await getListingDetailById("lst-tab-s9", {
      viewer: { id: pendingRow!.sellerId, role: ROLES.USER },
    });
    expect(ownerResult.listing?.id).toBe("lst-tab-s9");
    expect(ownerResult.listing?.status).toBe(LISTING_STATUS.PENDING);
    expect("passwordHash" in (ownerResult.listing?.seller ?? {})).toBe(false);

    const adminResult = await getListingDetailById("lst-tab-s9", {
      viewer: { id: "admin-viewer-check", role: ROLES.ADMIN },
    });
    expect(adminResult.listing?.id).toBe("lst-tab-s9");
    expect(adminResult.listing?.status).toBe(LISTING_STATUS.PENDING);

    const strangerResult = await getListingDetailById("lst-tab-s9", {
      viewer: { id: "stranger-viewer-check", role: ROLES.USER },
    });
    expect(strangerResult.listing).toBeNull();
  });
});
