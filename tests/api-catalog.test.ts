import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GET as getBrands, POST as postBrands } from "@/app/api/brands/route";
import { PATCH as patchBrand } from "@/app/api/brands/[id]/route";
import {
  GET as getCategories,
  POST as postCategories,
} from "@/app/api/categories/route";
import { PATCH as patchCategory } from "@/app/api/categories/[id]/route";
import { getBrandBySlug, getCategoryBySlug } from "@/features/catalog";
import { AUTH_COOKIE_NAME, createSessionToken } from "@/lib/auth";
import { ROLES, USER_STATUS } from "@/lib/constants";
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

let adminCookie = "";
let lockedAdminCookie = "";
let userCookie = "";

function buildJsonRequest(
  url: string,
  method: "POST" | "PATCH",
  body: unknown,
  cookie?: string,
  extraHeaders?: Record<string, string>,
): NextRequest {
  return new NextRequest(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { Cookie: cookie } : {}),
      ...(extraHeaders ?? {}),
    },
    body: JSON.stringify(body),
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
  userCookie = `${AUTH_COOKIE_NAME}=${createSessionToken(normalUser.id)}`;
});

afterAll(async () => {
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
