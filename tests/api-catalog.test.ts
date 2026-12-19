import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GET as getBrands, POST as postBrands } from "@/app/api/brands/route";
import { DELETE as deleteBrand, PATCH as patchBrand } from "@/app/api/brands/[id]/route";
import { POST as mergeBrand } from "@/app/api/brands/[id]/merge/route";
import {
  GET as getCategories,
  POST as postCategories,
} from "@/app/api/categories/route";
import {
  DELETE as deleteCategory,
  PATCH as patchCategory,
} from "@/app/api/categories/[id]/route";
import { POST as mergeCategory } from "@/app/api/categories/[id]/merge/route";
import {
  findOrCreateCatalogBrand,
  findOrCreateCatalogCategory,
  getBrandBySlug,
  getCategoryBySlug,
  slugifyCatalogName,
} from "@/features/catalog";
import { Prisma } from "@prisma/client";
import { AuthError } from "@/features/auth/errors";
import {
  validateCreateBrand,
  validateCreateCategory,
} from "@/features/catalog/validation";
import {
  getPagination,
  handleApiError,
  parseSafePagination,
} from "@/lib/api-response";
import { MAX_AUDIT_METADATA_BYTES, recordAdminAudit } from "@/lib/audit-log";
import { AUTH_COOKIE_NAME, createSessionToken } from "@/lib/auth";
import {
  AUDIT_ACTION,
  AUDIT_TARGET_TYPE,
  LISTING_STATUS,
  LISTING_UPLOAD_CONFIG,
  NOTIFICATION_TYPE,
  ROLES,
  USER_STATUS,
  isAuditAction,
  isAuditTargetType,
  isNotificationType,
} from "@/lib/constants";
import {
  createNotification,
  createNotifications,
  sanitizeNotificationLink,
} from "@/lib/notifications";
import { prisma } from "@/lib/prisma";

/**
 * TEST TÍCH HỢP cho API danh mục, thương hiệu và quản trị Catalog (TV2).
 *
 * Yêu cầu: đã chạy `npx prisma db push` + `npx prisma db seed`.
 * Tự dọn toàn bộ dữ liệu test tạo ra trong afterAll.
 * Owner: TV2
 */
const previousSecret = process.env.JWT_SECRET;
const createdCategoryIds: string[] = [];
const createdBrandIds: string[] = [];
const createdUserIds: string[] = [];
const createdListingIds: string[] = [];

let adminCookie = "";
let lockedAdminCookie = "";
let userCookie = "";
let adminUserId = "";
let normalUserId = "";

function buildJsonRequest(
  url: string,
  method: "POST" | "PATCH" | "DELETE",
  body: unknown,
  cookie?: string,
  extraHeaders?: Record<string, string>,
): NextRequest {
  return new NextRequest(url, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...(extraHeaders ?? {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

beforeAll(async () => {
  if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32) {
    process.env.JWT_SECRET = randomUUID() + randomUUID();
  }

  const adminUser = await prisma.user.create({
    data: {
      email: `tv2-admin-${randomUUID()}@example.test`,
      passwordHash: "test-hash-not-used",
      fullName: "TV2 Admin Test",
      role: ROLES.ADMIN,
      status: USER_STATUS.ACTIVE,
    },
    select: { id: true },
  });
  createdUserIds.push(adminUser.id);
  adminUserId = adminUser.id;
  adminCookie = `${AUTH_COOKIE_NAME}=${createSessionToken(adminUser.id)}`;

  const lockedAdmin = await prisma.user.create({
    data: {
      email: `tv2-locked-admin-${randomUUID()}@example.test`,
      passwordHash: "test-hash-not-used",
      fullName: "TV2 Locked Admin Test",
      role: ROLES.ADMIN,
      status: USER_STATUS.LOCKED,
    },
    select: { id: true },
  });
  createdUserIds.push(lockedAdmin.id);
  lockedAdminCookie = `${AUTH_COOKIE_NAME}=${createSessionToken(lockedAdmin.id)}`;

  const normalUser = await prisma.user.create({
    data: {
      email: `tv2-user-${randomUUID()}@example.test`,
      passwordHash: "test-hash-not-used",
      fullName: "TV2 Normal User Test",
      role: ROLES.USER,
      status: USER_STATUS.ACTIVE,
    },
    select: { id: true },
  });
  createdUserIds.push(normalUser.id);
  normalUserId = normalUser.id;
  userCookie = `${AUTH_COOKIE_NAME}=${createSessionToken(normalUser.id)}`;
});

afterAll(async () => {
  if (createdListingIds.length > 0) {
    await prisma.listing.deleteMany({
      where: { id: { in: createdListingIds } },
    });
  }
  if (createdUserIds.length > 0) {
    await prisma.adminAuditLog.deleteMany({
      where: { adminId: { in: createdUserIds } },
    });
    await prisma.notification.deleteMany({
      where: { userId: { in: createdUserIds } },
    });
  }
  if (createdCategoryIds.length > 0) {
    await prisma.category.deleteMany({
      where: { id: { in: createdCategoryIds } },
    });
  }
  if (createdBrandIds.length > 0) {
    await prisma.brand.deleteMany({
      where: { id: { in: createdBrandIds } },
    });
  }
  if (createdUserIds.length > 0) {
    await prisma.user.deleteMany({
      where: { id: { in: createdUserIds } },
    });
  }
  if (previousSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = previousSecret;
  }
});

describe("F02 / UC-F02-01 / US-F02-01-01 — GET /api/categories", () => {
  it("TC-F02-01-01-01-1 [AC-F02-01-01-01]: trả 200, đúng format { data }, sort tiếng Việt và có listingCount", async () => {
    const response = await getCategories();
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body).toHaveProperty("data");
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.error).toBeUndefined();

    const names = body.data.map((c: { name: string }) => c.name);
    expect(names.length).toBeGreaterThanOrEqual(5);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "vi")));

    for (const category of body.data) {
      expect(typeof category.listingCount).toBe("number");
      expect(category.listingCount).toBeGreaterThanOrEqual(0);
      expect(category).not.toHaveProperty("_count");
    }
  });

  it("TC-F02-01-01-02-1 [AC-F02-01-01-02]: Guest hoặc User thường gọi POST /api/categories bị chặn 401/403", async () => {
    const guestRes = await postCategories(
      buildJsonRequest("http://localhost:3000/api/categories", "POST", {
        name: "Danh mục lạ",
        slug: "danh-muc-la",
      }),
    );
    expect(guestRes.status).toBe(401);
    expect((await guestRes.json()).error?.code).toBe("UNAUTHENTICATED");

    const userRes = await postCategories(
      buildJsonRequest(
        "http://localhost:3000/api/categories",
        "POST",
        { name: "Danh mục lạ", slug: "danh-muc-la" },
        userCookie,
      ),
    );
    expect(userRes.status).toBe(403);
    expect((await userRes.json()).error?.code).toBe("FORBIDDEN");
  });
});

describe("F02 / UC-F02-02 / US-F02-02-01 — GET /api/brands & slug queries", () => {
  it("TC-F02-02-01-01-1 [AC-F02-02-01-01]: trả 200, đúng format, đủ thương hiệu seed và sort tiếng Việt", async () => {
    const response = await getBrands();
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.data.length).toBeGreaterThanOrEqual(6);

    const names = body.data.map((b: { name: string }) => b.name);
    expect(names).toContain("Apple");
    expect(names).toContain("Samsung");
    expect(names).toContain("Sony");
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "vi")));
  });

  it("TC-F02-02-01-02-1 [AC-F02-02-01-02]: Guest hoặc User thường gọi POST /api/brands bị chặn 401/403", async () => {
    const guestRes = await postBrands(
      buildJsonRequest("http://localhost:3000/api/brands", "POST", {
        name: "Hãng lạ",
        slug: "hang-la",
      }),
    );
    expect(guestRes.status).toBe(401);
    expect((await guestRes.json()).error?.code).toBe("UNAUTHENTICATED");

    const userRes = await postBrands(
      buildJsonRequest(
        "http://localhost:3000/api/brands",
        "POST",
        { name: "Hãng lạ", slug: "hang-la" },
        userCookie,
      ),
    );
    expect(userRes.status).toBe(403);
    expect((await userRes.json()).error?.code).toBe("FORBIDDEN");
  });

  it("TC-F02-02-01-03-1 [AC-F02-02-01-03]: lấy đúng danh mục/thương hiệu theo slug và trả null khi không tồn tại", async () => {
    const cat = await getCategoryBySlug("dien-thoai");
    expect(cat).not.toBeNull();
    expect(cat?.slug).toBe("dien-thoai");
    expect(typeof cat?.activeListingCount).toBe("number");
    expect(await getCategoryBySlug("khong-ton-tai")).toBeNull();

    const brand = await getBrandBySlug("apple");
    expect(brand).not.toBeNull();
    expect(brand?.name).toBe("Apple");
    expect(await getBrandBySlug("khong-ton-tai")).toBeNull();
  });
});

describe("F02 / UC-F02-04 / US-F02-04-01 — Admin quản trị danh mục & thương hiệu", () => {
  it("TC-F02-04-01-01-1 [AC-F02-04-01-01]: Admin tạo mới và cập nhật danh mục & thương hiệu hợp lệ", async () => {
    const suffix = randomUUID().slice(0, 8);
    const catSlug = `may-anh-test-${suffix}`;
    const createCatRes = await postCategories(
      buildJsonRequest(
        "http://localhost:3000/api/categories",
        "POST",
        {
          name: `Máy ảnh ${suffix}`,
          slug: catSlug,
          description: "Máy ảnh kỹ thuật số",
          icon: "camera",
        },
        adminCookie,
      ),
    );
    expect(createCatRes.status).toBe(201);
    const createdCat = (await createCatRes.json()).data;
    createdCategoryIds.push(createdCat.id);
    expect(createdCat.slug).toBe(catSlug);
    expect(createdCat.listingCount).toBe(0);

    const updateCatRes = await patchCategory(
      buildJsonRequest(
        `http://localhost:3000/api/categories/${createdCat.id}`,
        "PATCH",
        { name: `Máy ảnh chuyên nghiệp ${suffix}` },
        adminCookie,
      ),
      { params: Promise.resolve({ id: createdCat.id }) },
    );
    expect(updateCatRes.status).toBe(200);
    expect((await updateCatRes.json()).data.name).toBe(
      `Máy ảnh chuyên nghiệp ${suffix}`,
    );

    const brandSlug = `canon-test-${suffix}`;
    const createBrandRes = await postBrands(
      buildJsonRequest(
        "http://localhost:3000/api/brands",
        "POST",
        {
          name: `Canon ${suffix}`,
          slug: brandSlug,
          logoUrl: "/images/placeholder-device.svg",
        },
        adminCookie,
      ),
    );
    expect(createBrandRes.status).toBe(201);
    const createdBrand = (await createBrandRes.json()).data;
    createdBrandIds.push(createdBrand.id);
    expect(createdBrand.slug).toBe(brandSlug);

    const updateBrandRes = await patchBrand(
      buildJsonRequest(
        `http://localhost:3000/api/brands/${createdBrand.id}`,
        "PATCH",
        { name: `Canon Pro ${suffix}` },
        adminCookie,
      ),
      { params: Promise.resolve({ id: createdBrand.id }) },
    );
    expect(updateBrandRes.status).toBe(200);
    expect((await updateBrandRes.json()).data.name).toBe(`Canon Pro ${suffix}`);

    const auditActions = await prisma.adminAuditLog.findMany({
      where: {
        adminId: adminUserId,
        targetId: { in: [createdCat.id, createdBrand.id] },
      },
      select: { action: true, targetType: true, targetId: true },
    });
    expect(auditActions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          action: AUDIT_ACTION.CREATE_CATEGORY,
          targetType: AUDIT_TARGET_TYPE.CATEGORY,
          targetId: createdCat.id,
        }),
        expect.objectContaining({
          action: AUDIT_ACTION.UPDATE_CATEGORY,
          targetType: AUDIT_TARGET_TYPE.CATEGORY,
          targetId: createdCat.id,
        }),
        expect.objectContaining({
          action: AUDIT_ACTION.CREATE_BRAND,
          targetType: AUDIT_TARGET_TYPE.BRAND,
          targetId: createdBrand.id,
        }),
        expect.objectContaining({
          action: AUDIT_ACTION.UPDATE_BRAND,
          targetType: AUDIT_TARGET_TYPE.BRAND,
          targetId: createdBrand.id,
        }),
      ]),
    );
  });

  it("TC-F02-04-01-02-1 [AC-F02-04-01-02]: chặn User thường (403), trùng slug (409) và dữ liệu sai (400)", async () => {
    const dupCatRes = await postCategories(
      buildJsonRequest(
        "http://localhost:3000/api/categories",
        "POST",
        { name: "Trùng điện thoại", slug: "dien-thoai" },
        adminCookie,
      ),
    );
    expect(dupCatRes.status).toBe(409);
    expect((await dupCatRes.json()).error?.code).toBe("CONFLICT");

    const invalidCatRes = await postCategories(
      buildJsonRequest(
        "http://localhost:3000/api/categories",
        "POST",
        { name: "A", slug: "khong hop le!" },
        adminCookie,
      ),
    );
    expect(invalidCatRes.status).toBe(400);
    expect((await invalidCatRes.json()).error?.code).toBe("VALIDATION_ERROR");

    const userPatchBrandRes = await patchBrand(
      buildJsonRequest(
        "http://localhost:3000/api/brands/non-existent",
        "PATCH",
        { name: "Hack" },
        userCookie,
      ),
      { params: Promise.resolve({ id: "non-existent" }) },
    );
    expect(userPatchBrandRes.status).toBe(403);
    expect((await userPatchBrandRes.json()).error?.code).toBe("FORBIDDEN");

    const dupBrandRes = await postBrands(
      buildJsonRequest(
        "http://localhost:3000/api/brands",
        "POST",
        { name: "Trùng Apple", slug: "apple" },
        adminCookie,
      ),
    );
    expect(dupBrandRes.status).toBe(409);
    expect((await dupBrandRes.json()).error?.code).toBe("CONFLICT");
  });

  it("TC-F02-04-01-02-1 [AC-F02-04-01-02]: edge cases — 404 không tìm thấy, 400 JSON hỏng/patch rỗng/logoUrl sai, 403 Admin LOCKED & cross-site", async () => {
    // 404 khi PATCH ID không tồn tại
    const notFoundCat = await patchCategory(
      buildJsonRequest(
        "http://localhost:3000/api/categories/cat-khong-ton-tai",
        "PATCH",
        { name: "Tên mới" },
        adminCookie,
      ),
      { params: Promise.resolve({ id: "cat-khong-ton-tai" }) },
    );
    expect(notFoundCat.status).toBe(404);
    expect((await notFoundCat.json()).error?.code).toBe("NOT_FOUND");

    const notFoundBrand = await patchBrand(
      buildJsonRequest(
        "http://localhost:3000/api/brands/brand-khong-ton-tai",
        "PATCH",
        { name: "Hãng mới" },
        adminCookie,
      ),
      { params: Promise.resolve({ id: "brand-khong-ton-tai" }) },
    );
    expect(notFoundBrand.status).toBe(404);
    expect((await notFoundBrand.json()).error?.code).toBe("NOT_FOUND");

    // 400 khi body patch rỗng {} hoặc JSON hỏng hoặc logoUrl không hợp lệ
    const emptyPatch = await patchCategory(
      buildJsonRequest(
        "http://localhost:3000/api/categories/cat-any",
        "PATCH",
        {},
        adminCookie,
      ),
      { params: Promise.resolve({ id: "cat-any" }) },
    );
    expect(emptyPatch.status).toBe(400);
    expect((await emptyPatch.json()).error?.code).toBe("VALIDATION_ERROR");

    const badJsonReq = new NextRequest("http://localhost:3000/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: "{bad-json",
    });
    const badJsonRes = await postCategories(badJsonReq);
    expect(badJsonRes.status).toBe(400);
    expect((await badJsonRes.json()).error?.code).toBe("VALIDATION_ERROR");

    const badLogoRes = await postBrands(
      buildJsonRequest(
        "http://localhost:3000/api/brands",
        "POST",
        {
          name: "Logo Xấu",
          slug: `logo-xau-${randomUUID().slice(0, 6)}`,
          logoUrl: "javascript:alert(1)",
        },
        adminCookie,
      ),
    );
    expect(badLogoRes.status).toBe(400);
    expect((await badLogoRes.json()).error?.code).toBe("VALIDATION_ERROR");

    // 403 khi tài khoản Admin đang LOCKED
    const lockedRes = await postCategories(
      buildJsonRequest(
        "http://localhost:3000/api/categories",
        "POST",
        { name: "Admin khóa", slug: `admin-khoa-${randomUUID().slice(0, 6)}` },
        lockedAdminCookie,
      ),
    );
    expect(lockedRes.status).toBe(403);
    expect((await lockedRes.json()).error?.code).toBe("FORBIDDEN");

    // 403 khi cross-site Origin (chống CSRF)
    const csrfRes = await postCategories(
      buildJsonRequest(
        "http://localhost:3000/api/categories",
        "POST",
        { name: "CSRF Test", slug: `csrf-${randomUUID().slice(0, 6)}` },
        adminCookie,
        { Origin: "https://evil.example.com" },
      ),
    );
    expect(csrfRes.status).toBe(403);
    expect((await csrfRes.json()).error?.code).toBe("FORBIDDEN");

    // Kiểm tra Cache-Control: no-store khi tạo thành công
    const suffix = randomUUID().slice(0, 6);
    const okRes = await postBrands(
      buildJsonRequest(
        "http://localhost:3000/api/brands",
        "POST",
        { name: `Brand Cache ${suffix}`, slug: `brand-cache-${suffix}` },
        adminCookie,
      ),
    );
    expect(okRes.status).toBe(201);
    expect(okRes.headers.get("Cache-Control")).toBe("no-store");
    const okBody = await okRes.json();
    if (okBody.data?.id) createdBrandIds.push(okBody.data.id);
  });
});

describe("F02 / UC-F02-05 — Nền tảng Notification, AdminAuditLog & Tối ưu Catalog (Sprint 3)", () => {
  it("TC-F02-05-01-01-1 [AC-F02-05-01-01]: createNotification, createNotifications trong $transaction và recordAdminAudit lưu đúng DB", async () => {
    await createNotification({
      userId: normalUserId,
      type: NOTIFICATION_TYPE.LISTING_APPROVED,
      title: "  Tin đã được duyệt  ",
      message: "  Tin test của bạn đã hiển thị công khai.  ",
      link: "https://evil.example.com/phish",
    });

    const singleNotif = await prisma.notification.findFirst({
      where: { userId: normalUserId, title: "Tin đã được duyệt" },
      select: { id: true, type: true, link: true, isRead: true, message: true },
    });
    expect(singleNotif).not.toBeNull();
    expect(singleNotif?.type).toBe(NOTIFICATION_TYPE.LISTING_APPROVED);
    expect(singleNotif?.link).toBe("/");
    expect(singleNotif?.isRead).toBe(false);
    expect(singleNotif?.message).toBe("Tin test của bạn đã hiển thị công khai.");

    await prisma.$transaction(async (tx) => {
      await createNotifications(
        [
          {
            userId: normalUserId,
            type: NOTIFICATION_TYPE.PURCHASE_REQUEST_ACCEPTED,
            title: "Yêu cầu mua được chấp nhận",
            message: "Vui lòng xác nhận hoàn tất giao dịch.",
            link: "/transactions",
          },
          {
            userId: adminUserId,
            type: NOTIFICATION_TYPE.REPORT_RESOLVED,
            title: "Đã xử lý báo cáo",
            message: "Báo cáo mẫu đã được giải quyết.",
            link: "/admin",
          },
        ],
        tx,
      );

      await recordAdminAudit(
        {
          adminId: adminUserId,
          action: AUDIT_ACTION.APPROVE_LISTING,
          targetType: AUDIT_TARGET_TYPE.LISTING,
          targetId: "lst-iphone15pm",
          reason: "  Thông tin hợp lệ  ",
          metadata: { previousStatus: LISTING_STATUS.PENDING },
        },
        tx,
      );
    });

    const batchNotif = await prisma.notification.findFirst({
      where: { userId: normalUserId, type: NOTIFICATION_TYPE.PURCHASE_REQUEST_ACCEPTED },
      select: { link: true },
    });
    expect(batchNotif?.link).toBe("/transactions");

    const auditLog = await prisma.adminAuditLog.findFirst({
      where: { adminId: adminUserId, targetId: "lst-iphone15pm" },
      select: { action: true, targetType: true, reason: true, metadataJson: true },
    });
    expect(auditLog).not.toBeNull();
    expect(auditLog?.action).toBe(AUDIT_ACTION.APPROVE_LISTING);
    expect(auditLog?.targetType).toBe(AUDIT_TARGET_TYPE.LISTING);
    expect(auditLog?.reason).toBe("Thông tin hợp lệ");
    expect(auditLog?.metadataJson).toBe(
      JSON.stringify({ previousStatus: LISTING_STATUS.PENDING }),
    );
  });

  it("TC-F02-05-01-02-1 [AC-F02-05-01-02]: type guard, LISTING_UPLOAD_CONFIG, sanitizeNotificationLink và createNotifications([]) hoạt động đúng", async () => {
    expect(isNotificationType(NOTIFICATION_TYPE.EXCHANGE_OFFER_RECEIVED)).toBe(true);
    expect(isNotificationType("INVALID_TYPE")).toBe(false);
    expect(isAuditAction(AUDIT_ACTION.VERIFY_SHOP)).toBe(true);
    expect(isAuditAction("DROP_DATABASE")).toBe(false);
    expect(isAuditTargetType(AUDIT_TARGET_TYPE.SHOP)).toBe(true);
    expect(isAuditTargetType("UNKNOWN")).toBe(false);

    expect(LISTING_UPLOAD_CONFIG.MAX_FILES).toBe(5);
    expect(LISTING_UPLOAD_CONFIG.MAX_FILE_SIZE_BYTES).toBe(5 * 1024 * 1024);
    expect(LISTING_UPLOAD_CONFIG.ALLOWED_IMAGE_MIMES).toContain("image/webp");

    expect(sanitizeNotificationLink("//evil.com")).toBe("/");
    expect(sanitizeNotificationLink("   ")).toBe("/");
    expect(sanitizeNotificationLink("/exchanges\nLocation: evil")).toBe("/");
    expect(sanitizeNotificationLink("  /buyer/requests?status=PENDING  ")).toBe(
      "/buyer/requests?status=PENDING",
    );

    const beforeCount = await prisma.notification.count({
      where: { userId: adminUserId },
    });
    await createNotifications([]);
    const afterCount = await prisma.notification.count({
      where: { userId: adminUserId },
    });
    expect(afterCount).toBe(beforeCount);
  });

  it("TC-F02-05-02-01-1 [AC-F02-05-02-01]: getCategoryBySlug và getBrandBySlug đếm chính xác và phản hồi dưới 200ms", async () => {
    const start = performance.now();
    const [category, brand] = await Promise.all([
      getCategoryBySlug("dien-thoai"),
      getBrandBySlug("apple"),
    ]);
    const elapsedMs = performance.now() - start;

    expect(category).not.toBeNull();
    expect(brand).not.toBeNull();
    expect(elapsedMs).toBeLessThan(200);

    if (category) {
      const [expectedTotal, expectedActive] = await Promise.all([
        prisma.listing.count({ where: { categoryId: category.id } }),
        prisma.listing.count({
          where: { categoryId: category.id, status: LISTING_STATUS.ACTIVE },
        }),
      ]);
      expect(category.listingCount).toBe(expectedTotal);
      expect(category.activeListingCount).toBe(expectedActive);
    }

    if (brand) {
      const [expectedTotal, expectedActive] = await Promise.all([
        prisma.listing.count({ where: { brandId: brand.id } }),
        prisma.listing.count({
          where: { brandId: brand.id, status: LISTING_STATUS.ACTIVE },
        }),
      ]);
      expect(brand.listingCount).toBe(expectedTotal);
      expect(brand.activeListingCount).toBe(expectedActive);
    }
  });
});

describe("UC-05 & UC-06 mở rộng — Validation SVG icon, Xóa/Gộp Catalog & Helper dùng chung (TV2)", () => {
  it("TC-05.2.3-1: chặn emoji thô trong icon/name và chặn slug toàn số hoặc từ khóa dành riêng", async () => {
    const emojiIconRes = await postCategories(
      buildJsonRequest(
        "http://localhost:3000/api/categories",
        "POST",
        { name: "Phụ kiện test", slug: `phu-kien-${randomUUID().slice(0, 6)}`, icon: "📦" },
        adminCookie,
      ),
    );
    expect(emojiIconRes.status).toBe(400);
    expect((await emojiIconRes.json()).error?.code).toBe("VALIDATION_ERROR");

    const emojiNameRes = await postBrands(
      buildJsonRequest(
        "http://localhost:3000/api/brands",
        "POST",
        { name: "Apple 🔥", slug: `apple-${randomUUID().slice(0, 6)}` },
        adminCookie,
      ),
    );
    expect(emojiNameRes.status).toBe(400);

    const numericSlugRes = await postCategories(
      buildJsonRequest(
        "http://localhost:3000/api/categories",
        "POST",
        { name: "Danh mục số", slug: "12345" },
        adminCookie,
      ),
    );
    expect(numericSlugRes.status).toBe(400);

    const reservedSlugRes = await postBrands(
      buildJsonRequest(
        "http://localhost:3000/api/brands",
        "POST",
        { name: "Hãng Admin", slug: "admin" },
        adminCookie,
      ),
    );
    expect(reservedSlugRes.status).toBe(400);
  });

  it("TC-05.2.1-2 & TC-05.2.5-1: DELETE & MERGE danh mục kèm kiểm tra 409 khi còn tin và AdminAuditLog", async () => {
    const suffix = randomUUID().slice(0, 6);
    const sourceRes = await postCategories(
      buildJsonRequest(
        "http://localhost:3000/api/categories",
        "POST",
        { name: `Danh mục rác ${suffix}`, slug: `danh-muc-rac-${suffix}`, icon: "cpu" },
        adminCookie,
      ),
    );
    expect(sourceRes.status).toBe(201);
    const sourceCat = (await sourceRes.json()).data;
    createdCategoryIds.push(sourceCat.id);

    const targetRes = await postCategories(
      buildJsonRequest(
        "http://localhost:3000/api/categories",
        "POST",
        { name: `Danh mục chuẩn ${suffix}`, slug: `danh-muc-chuan-${suffix}`, icon: "laptop" },
        adminCookie,
      ),
    );
    expect(targetRes.status).toBe(201);
    const targetCat = (await targetRes.json()).data;
    createdCategoryIds.push(targetCat.id);

    const emptyCatRes = await postCategories(
      buildJsonRequest(
        "http://localhost:3000/api/categories",
        "POST",
        { name: `Danh mục rỗng ${suffix}`, slug: `danh-muc-rong-${suffix}` },
        adminCookie,
      ),
    );
    const emptyCat = (await emptyCatRes.json()).data;
    createdCategoryIds.push(emptyCat.id);

    // Tạo 1 tin đăng gắn vào sourceCat
    const listing = await prisma.listing.create({
      data: {
        sellerId: normalUserId,
        categoryId: sourceCat.id,
        title: `Thiết bị test merge ${suffix}`,
        description: "Mô tả thiết bị để kiểm thử gộp danh mục và thương hiệu an toàn.",
        price: 2_500_000,
        status: LISTING_STATUS.ACTIVE,
      },
      select: { id: true },
    });
    createdListingIds.push(listing.id);

    // Chặn xóa danh mục đang có tin đăng (409 CONFLICT)
    const blockedDelete = await deleteCategory(
      buildJsonRequest(
        `http://localhost:3000/api/categories/${sourceCat.id}`,
        "DELETE",
        undefined,
        adminCookie,
      ),
      { params: Promise.resolve({ id: sourceCat.id }) },
    );
    expect(blockedDelete.status).toBe(409);
    expect((await blockedDelete.json()).error?.code).toBe("CONFLICT");

    // Xóa thành công danh mục rỗng (200 OK)
    const okDelete = await deleteCategory(
      buildJsonRequest(
        `http://localhost:3000/api/categories/${emptyCat.id}`,
        "DELETE",
        undefined,
        adminCookie,
      ),
      { params: Promise.resolve({ id: emptyCat.id }) },
    );
    expect(okDelete.status).toBe(200);
    expect((await okDelete.json()).data.deleted).toBe(true);

    // Chặn gộp trùng vào chính nó (400)
    const selfMerge = await mergeCategory(
      buildJsonRequest(
        `http://localhost:3000/api/categories/${sourceCat.id}/merge`,
        "POST",
        { targetId: sourceCat.id },
        adminCookie,
      ),
      { params: Promise.resolve({ id: sourceCat.id }) },
    );
    expect(selfMerge.status).toBe(400);

    // Gộp danh mục nguồn sang danh mục đích (200 OK)
    const mergeRes = await mergeCategory(
      buildJsonRequest(
        `http://localhost:3000/api/categories/${sourceCat.id}/merge`,
        "POST",
        { targetId: targetCat.id },
        adminCookie,
      ),
      { params: Promise.resolve({ id: sourceCat.id }) },
    );
    expect(mergeRes.status).toBe(200);
    const mergedData = (await mergeRes.json()).data;
    expect(mergedData.id).toBe(targetCat.id);
    expect(mergedData.listingCount).toBe(1);

    const movedListing = await prisma.listing.findUniqueOrThrow({
      where: { id: listing.id },
      select: { categoryId: true },
    });
    expect(movedListing.categoryId).toBe(targetCat.id);
    expect(await prisma.category.findUnique({ where: { id: sourceCat.id } })).toBeNull();

    const auditEntries = await prisma.adminAuditLog.findMany({
      where: {
        adminId: adminUserId,
        targetId: { in: [emptyCat.id, targetCat.id] },
      },
      select: { action: true, targetId: true },
    });
    expect(auditEntries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ action: AUDIT_ACTION.DELETE_CATEGORY, targetId: emptyCat.id }),
        expect.objectContaining({ action: AUDIT_ACTION.MERGE_CATEGORY, targetId: targetCat.id }),
      ]),
    );
  });

  it("TC-06.2.1-2 & TC-06.2.5-1: DELETE & MERGE thương hiệu kèm AdminAuditLog", async () => {
    const suffix = randomUUID().slice(0, 6);
    const sourceBrandRes = await postBrands(
      buildJsonRequest(
        "http://localhost:3000/api/brands",
        "POST",
        { name: `Hãng Rác ${suffix}`, slug: `hang-rac-${suffix}` },
        adminCookie,
      ),
    );
    const sourceBrand = (await sourceBrandRes.json()).data;
    createdBrandIds.push(sourceBrand.id);

    const targetBrandRes = await postBrands(
      buildJsonRequest(
        "http://localhost:3000/api/brands",
        "POST",
        { name: `Hãng Chuẩn ${suffix}`, slug: `hang-chuan-${suffix}` },
        adminCookie,
      ),
    );
    const targetBrand = (await targetBrandRes.json()).data;
    createdBrandIds.push(targetBrand.id);

    const emptyBrandRes = await postBrands(
      buildJsonRequest(
        "http://localhost:3000/api/brands",
        "POST",
        { name: `Hãng Rỗng ${suffix}`, slug: `hang-rong-${suffix}` },
        adminCookie,
      ),
    );
    const emptyBrand = (await emptyBrandRes.json()).data;
    createdBrandIds.push(emptyBrand.id);

    const cat = await prisma.category.findFirstOrThrow({ select: { id: true } });
    const listing = await prisma.listing.create({
      data: {
        sellerId: normalUserId,
        categoryId: cat.id,
        brandId: sourceBrand.id,
        title: `Máy test gộp hãng ${suffix}`,
        description: "Mô tả máy dùng để kiểm thử gộp thương hiệu trong TV2.",
        price: 3_000_000,
        status: LISTING_STATUS.ACTIVE,
      },
      select: { id: true },
    });
    createdListingIds.push(listing.id);

    // Chặn xóa thương hiệu còn tin (409)
    const blockedDelete = await deleteBrand(
      buildJsonRequest(
        `http://localhost:3000/api/brands/${sourceBrand.id}`,
        "DELETE",
        undefined,
        adminCookie,
      ),
      { params: Promise.resolve({ id: sourceBrand.id }) },
    );
    expect(blockedDelete.status).toBe(409);

    // Xóa thương hiệu rỗng (200)
    const okDelete = await deleteBrand(
      buildJsonRequest(
        `http://localhost:3000/api/brands/${emptyBrand.id}`,
        "DELETE",
        undefined,
        adminCookie,
      ),
      { params: Promise.resolve({ id: emptyBrand.id }) },
    );
    expect(okDelete.status).toBe(200);

    // Gộp thương hiệu nguồn sang đích (200)
    const mergeRes = await mergeBrand(
      buildJsonRequest(
        `http://localhost:3000/api/brands/${sourceBrand.id}/merge`,
        "POST",
        { targetId: targetBrand.id },
        adminCookie,
      ),
      { params: Promise.resolve({ id: sourceBrand.id }) },
    );
    expect(mergeRes.status).toBe(200);
    expect((await mergeRes.json()).data.listingCount).toBe(1);

    const movedListing = await prisma.listing.findUniqueOrThrow({
      where: { id: listing.id },
      select: { brandId: true },
    });
    expect(movedListing.brandId).toBe(targetBrand.id);
    expect(await prisma.brand.findUnique({ where: { id: sourceBrand.id } })).toBeNull();
  });

  it("Helper findOrCreateCatalogCategory & findOrCreateCatalogBrand chuẩn hóa slug tiếng Việt và không gán emoji", async () => {
    const suffix = randomUUID().slice(0, 6);
    expect(slugifyCatalogName("Đồng hồ thông minh Đẹp")).toBe("dong-ho-thong-minh-dep");

    const { cat1, cat2, brand1 } = await prisma.$transaction(async (tx) => {
      const c1 = await findOrCreateCatalogCategory(tx, `Màn Hình Gaming ${suffix}`);
      const c2 = await findOrCreateCatalogCategory(tx, `Man hinh gaming ${suffix}`);
      const b1 = await findOrCreateCatalogBrand(tx, `Logitech Custom ${suffix}`);
      return { cat1: c1, cat2: c2, brand1: b1 };
    });

    createdCategoryIds.push(cat1.id);
    createdBrandIds.push(brand1.id);

    expect(cat1.id).toBe(cat2.id);
    expect(cat1.slug).toBe(`man-hinh-gaming-${suffix}`);

    const savedCat = await prisma.category.findUniqueOrThrow({
      where: { id: cat1.id },
      select: { icon: true },
    });
    expect(savedCat.icon).toBeNull();
  });

  it("V2 Core: getPagination chặn skip âm/INT32, handleApiError map P2034/P2028/AuthError và sanitizeNotificationLink chặn open-redirect", async () => {
    expect(getPagination(new URLSearchParams("page=0.5&limit=20"))).toEqual({
      page: 1,
      limit: 20,
      skip: 0,
    });
    expect(() => getPagination(new URLSearchParams("page=1e30"))).toThrow();
    expect(parseSafePagination(new URLSearchParams("page=0.5&limit=0.5"))).toEqual({
      page: 1,
      limit: 1,
      skip: 0,
    });

    const authRes = handleApiError(new AuthError("FORBIDDEN", "Tài khoản đã bị khóa.", 403));
    expect(authRes.status).toBe(403);
    expect((await authRes.json()).error.code).toBe("FORBIDDEN");

    const p2034Res = handleApiError(
      new Prisma.PrismaClientKnownRequestError("conflict", {
        code: "P2034",
        clientVersion: "6.19.3",
      }),
    );
    expect(p2034Res.status).toBe(409);

    const p2028Res = handleApiError(
      new Prisma.PrismaClientKnownRequestError("timeout", {
        code: "P2028",
        clientVersion: "6.19.3",
      }),
    );
    expect(p2028Res.status).toBe(503);

    expect(sanitizeNotificationLink("/\\evil.com/phish")).toBe("/");
    expect(sanitizeNotificationLink("/listings\u0000/abc")).toBe("/");
    expect(sanitizeNotificationLink("/notifications")).toBe("/notifications");
  });

  it("V2 Catalog & AuditLog: chặn open-redirect, traversal, ký tự ẩn, trùng tên hiển thị và cắt gọn metadata quá cỡ", async () => {
    const suffix = randomUUID().slice(0, 6);

    expect(
      validateCreateBrand({
        name: "Brand Test",
        slug: `brand-test-${suffix}`,
        logoUrl: "/\\evil.com/logo.png",
      }).valid,
    ).toBe(false);
    expect(
      validateCreateCategory({
        name: "Cat Test",
        slug: `cat-test-${suffix}`,
        icon: "/images/../../uploads/evil.svg",
      }).valid,
    ).toBe(false);
    expect(
      validateCreateCategory({
        name: `Cat\u200BHidden ${suffix}`,
        slug: `cat-hidden-${suffix}`,
      }).valid,
    ).toBe(false);

    // Chặn tạo 2 danh mục trùng tên hiển thị (khác slug, khác hoa/thường)
    const first = await postCategories(
      buildJsonRequest(
        "http://localhost:3000/api/categories",
        "POST",
        { name: `Phụ kiện V2 ${suffix}`, slug: `phu-kien-v2-a-${suffix}` },
        adminCookie,
      ),
    );
    expect(first.status).toBe(201);
    createdCategoryIds.push((await first.json()).data.id);

    const dupName = await postCategories(
      buildJsonRequest(
        "http://localhost:3000/api/categories",
        "POST",
        { name: `phụ kiện v2 ${suffix}`, slug: `phu-kien-v2-b-${suffix}` },
        adminCookie,
      ),
    );
    expect(dupName.status).toBe(409);

    // Metadata quá lớn (> 8 KiB) & tham chiếu vòng không làm lỗi ghi audit log
    const circular: Record<string, unknown> = { big: "x".repeat(MAX_AUDIT_METADATA_BYTES + 100) };
    circular.self = circular;
    await recordAdminAudit({
      adminId: adminUserId,
      action: AUDIT_ACTION.UPDATE_CATEGORY,
      targetType: AUDIT_TARGET_TYPE.CATEGORY,
      targetId: `audit-cap-${suffix}`,
      metadata: circular,
    });
    const savedAudit = await prisma.adminAuditLog.findFirstOrThrow({
      where: { targetId: `audit-cap-${suffix}` },
      select: { id: true, metadataJson: true },
    });
    const parsedMeta = JSON.parse(savedAudit.metadataJson ?? "{}");
    expect(parsedMeta.truncated).toBe(true);
    await prisma.adminAuditLog.delete({ where: { id: savedAudit.id } });
  });
});
