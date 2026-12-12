import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PATCH as verifyShopByAdminRoute } from "@/app/api/admin/shops/[id]/verify/route";
import {
  GET as getMyShopRoute,
  PATCH as updateMyShopRoute,
} from "@/app/api/shop/me/route";
import { POST as upgradeShopRoute } from "@/app/api/shop/upgrade/route";
import { GET as getShopStorefrontRoute } from "@/app/api/shops/[slug]/route";
import { GET as listShopsRoute } from "@/app/api/shops/route";
import type {
  ShopDirectoryItemDTO,
  ShopProfileDTO,
  ShopStorefrontDTO,
} from "@/features/shop/types";
import { slugifyShopName } from "@/features/shop/validation";
import { AUTH_COOKIE_NAME, createSessionToken } from "@/lib/auth";
import {
  CONDITION,
  LISTING_STATUS,
  ROLES,
  SHOP_BANNER_THEMES,
  USER_STATUS,
} from "@/lib/constants";
import { prisma } from "@/lib/prisma";

/**
 * TEST SUITE CHO PHÂN HỆ CỬA HÀNG & KÊNH NGƯỜI BÁN (SHOP) — TV4
 * Bao phủ đầy đủ 5 Route Handlers:
 *  - POST  /api/shop/upgrade
 *  - GET   /api/shop/me
 *  - PATCH /api/shop/me
 *  - GET   /api/shops
 *  - GET   /api/shops/[slug]
 *  - PATCH /api/admin/shops/[id]/verify
 */

const suffix = randomUUID().slice(0, 8);
const previousSecret = process.env.JWT_SECRET;
const userIds: string[] = [];

let buyerToUpgradeId: string;
let secondBuyerId: string;
let plainBuyerId: string;
let lockedSellerId: string;
let adminId: string;
let categoryId: string;
let upgradedShopId: string;
let upgradedShopSlug: string;
let lockedShopSlug: string;

const TINY_PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

function sessionCookie(userId: string) {
  return `${AUTH_COOKIE_NAME}=${createSessionToken(userId)}`;
}

function makeRequest(
  urlPath: string,
  method = "GET",
  body?: unknown,
  cookie?: string,
  extraHeaders?: Record<string, string>,
) {
  return new NextRequest(`http://localhost:3000${urlPath}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { Cookie: cookie } : {}),
      ...extraHeaders,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

async function expectError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  const body = (await response.json()) as {
    error: { code: string; message: string };
  };
  expect(body.error.code).toBe(code);
  expect(body.error.message).toBeTruthy();
}

beforeAll(async () => {
  process.env.JWT_SECRET = randomUUID() + randomUUID();

  const createdBuyer1 = await prisma.user.create({
    data: {
      email: `shop-upgrade-1-${suffix}@example.test`,
      fullName: "Nguyễn Minh Hoàng",
      passwordHash: "fixture-hash-not-exposed",
      role: ROLES.USER,
      status: USER_STATUS.ACTIVE,
    },
    select: { id: true },
  });
  buyerToUpgradeId = createdBuyer1.id;
  userIds.push(buyerToUpgradeId);

  const createdBuyer2 = await prisma.user.create({
    data: {
      email: `shop-upgrade-2-${suffix}@example.test`,
      fullName: "Trần Quốc Bảo",
      passwordHash: "fixture-hash-not-exposed",
      role: ROLES.USER,
      status: USER_STATUS.ACTIVE,
    },
    select: { id: true },
  });
  secondBuyerId = createdBuyer2.id;
  userIds.push(secondBuyerId);

  const createdPlainBuyer = await prisma.user.create({
    data: {
      email: `shop-plain-buyer-${suffix}@example.test`,
      fullName: "Lê Thu Hà",
      passwordHash: "fixture-hash-not-exposed",
      role: ROLES.USER,
      status: USER_STATUS.ACTIVE,
    },
    select: { id: true },
  });
  plainBuyerId = createdPlainBuyer.id;
  userIds.push(plainBuyerId);

  const createdLockedSeller = await prisma.user.create({
    data: {
      email: `shop-locked-seller-${suffix}@example.test`,
      fullName: "Phạm Văn Khóa",
      passwordHash: "fixture-hash-not-exposed",
      role: ROLES.SELLER,
      status: USER_STATUS.LOCKED,
    },
    select: { id: true },
  });
  lockedSellerId = createdLockedSeller.id;
  userIds.push(lockedSellerId);

  lockedShopSlug = `locked-shop-${suffix}`;
  await prisma.shop.create({
    data: {
      ownerId: lockedSellerId,
      name: `Shop Đã Khóa ${suffix}`,
      slug: lockedShopSlug,
      city: "Đà Nẵng",
    },
    select: { id: true },
  });

  const createdAdmin = await prisma.user.create({
    data: {
      email: `shop-admin-${suffix}@example.test`,
      fullName: "Quản trị viên Kiểm thử Shop",
      passwordHash: "fixture-hash-not-exposed",
      role: ROLES.ADMIN,
      status: USER_STATUS.ACTIVE,
    },
    select: { id: true },
  });
  adminId = createdAdmin.id;
  userIds.push(adminId);

  categoryId = (
    await prisma.category.create({
      data: {
        name: `Danh mục Kiểm thử Shop ${suffix}`,
        slug: `shop-cat-${suffix}`,
      },
      select: { id: true },
    })
  ).id;
}, 20_000);

afterAll(async () => {
  try {
    // Dọn AdminAuditLog và Notification trước khi xóa User để không vướng ràng buộc khóa ngoại
    await prisma.adminAuditLog.deleteMany({
      where: { adminId: { in: userIds } },
    });
    await prisma.notification.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.listing.deleteMany({ where: { sellerId: { in: userIds } } });
    await prisma.shop.deleteMany({ where: { ownerId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    if (categoryId) {
      await prisma.category.deleteMany({
        where: { id: categoryId },
      });
    }
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});

describe("Shop Utils — slugifyShopName (TV4)", () => {
  it("chuyển tên Shop tiếng Việt có dấu thành slug URL chuẩn không dấu", () => {
    expect(slugifyShopName("  Đồ Điện Tử Ánh Dương 2026! ")).toBe(
      "do-dien-tu-anh-duong-2026",
    );
    expect(slugifyShopName("Táo Việt & MacBook Pro")).toBe(
      "tao-viet-macbook-pro",
    );
  });
});

describe("API Nâng cấp & Quản lý Cửa hàng (/api/shop/upgrade & /api/shop/me)", () => {
  it("chặn Guest chưa đăng nhập hoặc request khác Origin khi nâng cấp Shop (401 / 403)", async () => {
    await expectError(
      await upgradeShopRoute(
        makeRequest("/api/shop/upgrade", "POST", {
          name: "Shop Khách Vãng Lai",
        }),
      ),
      401,
      "UNAUTHENTICATED",
    );

    await expectError(
      await upgradeShopRoute(
        makeRequest(
          "/api/shop/upgrade",
          "POST",
          { name: "Shop Cross Origin" },
          sessionCookie(buyerToUpgradeId),
          { Origin: "https://attacker.example" },
        ),
      ),
      403,
      "FORBIDDEN",
    );
  });

  it("chặn tài khoản ADMIN hoặc dữ liệu đầu vào sai quy cách khi mở Shop (403 / 400)", async () => {
    await expectError(
      await upgradeShopRoute(
        makeRequest(
          "/api/shop/upgrade",
          "POST",
          { name: "Shop Của Admin" },
          sessionCookie(adminId),
        ),
      ),
      403,
      "FORBIDDEN",
    );

    // Tên quá ngắn (< 3 ký tự)
    await expectError(
      await upgradeShopRoute(
        makeRequest(
          "/api/shop/upgrade",
          "POST",
          { name: "AB" },
          sessionCookie(buyerToUpgradeId),
        ),
      ),
      400,
      "VALIDATION_ERROR",
    );

    // Màu chủ đề không hợp lệ
    await expectError(
      await upgradeShopRoute(
        makeRequest(
          "/api/shop/upgrade",
          "POST",
          { name: "Shop Màu Lạ", bannerTheme: "neon-pink" },
          sessionCookie(buyerToUpgradeId),
        ),
      ),
      400,
      "VALIDATION_ERROR",
    );
  });

  it("GET/PATCH /api/shop/me từ chối tài khoản USER chưa nâng cấp thành Shop (404 / 403)", async () => {
    await expectError(
      await getMyShopRoute(
        makeRequest("/api/shop/me", "GET", undefined, sessionCookie(plainBuyerId)),
      ),
      404,
      "NOT_FOUND",
    );

    await expectError(
      await updateMyShopRoute(
        makeRequest(
          "/api/shop/me",
          "PATCH",
          { name: "Cố tình sửa khi chưa mở Shop" },
          sessionCookie(plainBuyerId),
        ),
      ),
      403,
      "FORBIDDEN",
    );
  });

  it("nâng cấp USER -> SELLER thành công (201), tự sinh slug tiếng Việt và đồng bộ số điện thoại", async () => {
    const shopDisplayName = `Điện Tử Minh Hoàng ${suffix}`;
    const response = await upgradeShopRoute(
      makeRequest(
        "/api/shop/upgrade",
        "POST",
        {
          name: shopDisplayName,
          tagline: "Chuyên trao đổi Laptop & Smartphone chính hãng",
          city: "Hà Nội",
          address: "Số 1 Đại Cồ Việt, Hai Bà Trưng",
          contactPhone: "0912345678",
          bannerTheme: SHOP_BANNER_THEMES.EMERALD,
          avatarUrl: TINY_PNG_DATA_URL,
        },
        sessionCookie(buyerToUpgradeId),
      ),
    );

    expect(response.status).toBe(201);
    const body = (await response.json()) as {
      data: {
        shop: ShopProfileDTO;
        user: { id: string; role: string; phone: string | null };
      };
    };

    expect(body.data.user.id).toBe(buyerToUpgradeId);
    expect(body.data.user.role).toBe(ROLES.SELLER);
    expect(body.data.user.phone).toBe("0912345678");
    expect(body.data.shop.name).toBe(shopDisplayName);
    expect(body.data.shop.slug).toBe(slugifyShopName(shopDisplayName));
    expect(body.data.shop.bannerTheme).toBe(SHOP_BANNER_THEMES.EMERALD);
    expect(body.data.shop.isVerified).toBe(false);
    expect("passwordHash" in body.data.user).toBe(false);

    upgradedShopId = body.data.shop.id;
    upgradedShopSlug = body.data.shop.slug;
  });

  it("chặn nâng cấp trùng lần 2 cho cùng User và chặn đăng ký trùng slug tường minh (409 CONFLICT)", async () => {
    await expectError(
      await upgradeShopRoute(
        makeRequest(
          "/api/shop/upgrade",
          "POST",
          { name: "Mở Thêm Shop Thứ Hai" },
          sessionCookie(buyerToUpgradeId),
        ),
      ),
      409,
      "CONFLICT",
    );

    await expectError(
      await upgradeShopRoute(
        makeRequest(
          "/api/shop/upgrade",
          "POST",
          { name: "Shop Trùng Slug", slug: upgradedShopSlug },
          sessionCookie(secondBuyerId),
        ),
      ),
      409,
      "CONFLICT",
    );

    // Khi không truyền slug tường minh nhưng trùng tên -> tự động gắn hậu tố số để vẫn mở Shop thành công
    const autoSlugRes = await upgradeShopRoute(
      makeRequest(
        "/api/shop/upgrade",
        "POST",
        { name: `Điện Tử Minh Hoàng ${suffix}` },
        sessionCookie(secondBuyerId),
      ),
    );
    expect(autoSlugRes.status).toBe(201);
    const autoSlugBody = (await autoSlugRes.json()) as {
      data: { shop: ShopProfileDTO };
    };
    expect(autoSlugBody.data.shop.slug).not.toBe(upgradedShopSlug);
    expect(autoSlugBody.data.shop.slug.startsWith(upgradedShopSlug)).toBe(true);
  });

  it("cho phép Chủ Shop xem và cập nhật thông tin giao diện tại GET/PATCH /api/shop/me", async () => {
    const getRes = await getMyShopRoute(
      makeRequest(
        "/api/shop/me",
        "GET",
        undefined,
        sessionCookie(buyerToUpgradeId),
      ),
    );
    expect(getRes.status).toBe(200);
    const current = (await getRes.json()) as { data: ShopProfileDTO };
    expect(current.data.id).toBe(upgradedShopId);

    const nextSlug = `minh-hoang-store-${suffix}`;
    const patchRes = await updateMyShopRoute(
      makeRequest(
        "/api/shop/me",
        "PATCH",
        {
          name: `Minh Hoàng Tech ${suffix}`,
          slug: nextSlug,
          tagline: "Thu cũ đổi mới thiết bị Apple & Gaming",
          city: "TP. Hồ Chí Minh",
          bannerTheme: SHOP_BANNER_THEMES.ROSE,
          contactPhone: "0987654321",
        },
        sessionCookie(buyerToUpgradeId),
      ),
    );

    expect(patchRes.status).toBe(200);
    const updated = (await patchRes.json()) as { data: ShopProfileDTO };
    expect(updated.data.slug).toBe(nextSlug);
    expect(updated.data.city).toBe("TP. Hồ Chí Minh");
    expect(updated.data.bannerTheme).toBe(SHOP_BANNER_THEMES.ROSE);
    upgradedShopSlug = nextSlug;
  });
});

describe("API Gian hàng Công khai & Admin Xác minh Shop Uy Tín (/api/shops & /api/admin/shops/[id]/verify)", () => {
  beforeAll(async () => {
    // Tạo 1 tin ACTIVE (nhận trao đổi), 1 tin SOLD và 1 tin PENDING để kiểm chứng bộ lọc thống kê Storefront
    await prisma.listing.createMany({
      data: [
        {
          title: `iPhone 15 Pro Storefront ${suffix}`,
          description: "Máy nguyên bản đang bán.",
          price: 22_000_000,
          condition: CONDITION.LIKE_NEW,
          allowExchange: true,
          categoryId,
          sellerId: buyerToUpgradeId,
          status: LISTING_STATUS.ACTIVE,
        },
        {
          title: `iPad Pro Đã Bán ${suffix}`,
          description: "Máy đã hoàn tất giao dịch.",
          price: 18_500_000,
          condition: CONDITION.GOOD,
          allowExchange: false,
          categoryId,
          sellerId: buyerToUpgradeId,
          status: LISTING_STATUS.SOLD,
        },
        {
          title: `Tin Chờ Duyệt Ẩn Khỏi Storefront ${suffix}`,
          description: "Chưa được Admin duyệt.",
          price: 9_000_000,
          condition: CONDITION.GOOD,
          allowExchange: false,
          categoryId,
          sellerId: buyerToUpgradeId,
          status: LISTING_STATUS.PENDING,
        },
      ],
    });
  });

  it("PATCH /api/admin/shops/[id]/verify chặn USER/SELLER thường (403) và cho phép ADMIN gắn huy hiệu Shop Uy Tín (200)", async () => {
    await expectError(
      await verifyShopByAdminRoute(
        makeRequest(
          `/api/admin/shops/${upgradedShopId}/verify`,
          "PATCH",
          { isVerified: true },
          sessionCookie(buyerToUpgradeId),
        ),
        { params: Promise.resolve({ id: upgradedShopId }) },
      ),
      403,
      "FORBIDDEN",
    );

    await expectError(
      await verifyShopByAdminRoute(
        makeRequest(
          `/api/admin/shops/${upgradedShopId}/verify`,
          "PATCH",
          { isVerified: "yes" },
          sessionCookie(adminId),
        ),
        { params: Promise.resolve({ id: upgradedShopId }) },
      ),
      400,
      "VALIDATION_ERROR",
    );

    await expectError(
      await verifyShopByAdminRoute(
        makeRequest(
          "/api/admin/shops/non-existent-shop-id/verify",
          "PATCH",
          { isVerified: true },
          sessionCookie(adminId),
        ),
        { params: Promise.resolve({ id: "non-existent-shop-id" }) },
      ),
      404,
      "NOT_FOUND",
    );

    const verifyRes = await verifyShopByAdminRoute(
      makeRequest(
        `/api/admin/shops/${upgradedShopId}/verify`,
        "PATCH",
        { isVerified: true },
        sessionCookie(adminId),
      ),
      { params: Promise.resolve({ id: upgradedShopId }) },
    );

    expect(verifyRes.status).toBe(200);
    const verifiedBody = (await verifyRes.json()) as {
      data: { id: string; isVerified: boolean };
    };
    expect(verifiedBody.data.id).toBe(upgradedShopId);
    expect(verifiedBody.data.isVerified).toBe(true);
  });

  it("GET /api/shops tìm kiếm đúng theo từ khóa, tính đúng số lượng tin và ẩn Shop của tài khoản bị LOCKED", async () => {
    const listRes = await listShopsRoute(
      makeRequest(`/api/shops?q=${encodeURIComponent(suffix)}`),
    );
    expect(listRes.status).toBe(200);
    const body = (await listRes.json()) as { data: ShopDirectoryItemDTO[] };

    const slugs = body.data.map((s) => s.slug);
    expect(slugs).toContain(upgradedShopSlug);
    expect(slugs).not.toContain(lockedShopSlug);

    const target = body.data.find((s) => s.id === upgradedShopId);
    expect(target).toBeDefined();
    expect(target?.isVerified).toBe(true);
    expect(target?.activeCount).toBe(1);
    expect(target?.completedCount).toBe(1);
    expect(target?.exchangeCount).toBe(1);
  });

  it("GET /api/shops/[slug] trả đầy đủ Storefront công khai (ẩn tin PENDING, không lộ passwordHash) và trả 404 cho Shop khóa/không tồn tại", async () => {
    const storefrontRes = await getShopStorefrontRoute(
      makeRequest(`/api/shops/${upgradedShopSlug}`),
      { params: Promise.resolve({ slug: upgradedShopSlug }) },
    );
    expect(storefrontRes.status).toBe(200);
    const body = (await storefrontRes.json()) as { data: ShopStorefrontDTO };

    expect(body.data.shop.slug).toBe(upgradedShopSlug);
    expect(body.data.shop.isVerified).toBe(true);
    expect("passwordHash" in body.data.owner).toBe(false);
    expect(body.data.stats.activeCount).toBe(1);
    expect(body.data.stats.soldCount).toBe(1);
    expect(body.data.stats.exchangeAvailableCount).toBe(1);
    expect(body.data.activeListings).toHaveLength(1);
    expect(body.data.completedListings).toHaveLength(1);

    // Shop của chủ tài khoản bị LOCKED hoặc slug không tồn tại phải trả 404 NOT_FOUND
    await expectError(
      await getShopStorefrontRoute(
        makeRequest(`/api/shops/${lockedShopSlug}`),
        { params: Promise.resolve({ slug: lockedShopSlug }) },
      ),
      404,
      "NOT_FOUND",
    );

    await expectError(
      await getShopStorefrontRoute(
        makeRequest("/api/shops/khong-ton-tai-slug"),
        { params: Promise.resolve({ slug: "khong-ton-tai-slug" }) },
      ),
      404,
      "NOT_FOUND",
    );
  });
});
