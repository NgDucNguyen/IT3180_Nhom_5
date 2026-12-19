import { randomUUID } from "node:crypto";
import { readFile, readdir, stat, unlink, utimes, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AUTH_COOKIE_NAME, createSessionToken, PUBLIC_USER_SELECT } from "@/lib/auth";
import { CONDITION, EXCHANGE_OFFER_STATUS, LISTING_STATUS, LISTING_STATUS_VALUES, LISTING_UPLOAD_CONFIG, NOTIFICATION_TYPE, PURCHASE_REQUEST_STATUS, REPORT_STATUS, ROLES, TRANSACTION_STATUS, TRANSACTION_TYPE, USER_STATUS, type ListingStatus } from "@/lib/constants";
import * as notifications from "@/lib/notifications";
import * as moderation from "@/lib/auto-moderation";
import { listingApi } from "@/features/listing/api";
import * as listingPageAuth from "@/features/listing/page-auth";
import SellerListingsPage from "@/app/seller/listings/page";
import { POST as create, GET as list } from "@/app/api/listings/route";
import { DELETE as remove, PATCH as edit } from "@/app/api/listings/[id]/route";
import { PATCH as hide } from "@/app/api/listings/[id]/hide/route";
import { POST as upload } from "@/app/api/listings/upload/route";
import { POST as relist } from "@/app/api/listings/[id]/relist/route";
import { POST as bump } from "@/app/api/listings/[id]/bump/route";
import { cleanupOrphanListingImages } from "@/features/listing/upload";
import { BUMP_COOLDOWN_MS } from "@/features/listing/service";
import type { ListingInput, SellerListing, SellerListingsResult } from "@/features/listing/types";

vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs/promises")>();
  return { ...actual, unlink: vi.fn(actual.unlink) };
});

vi.mock("next/navigation", async (importOriginal) => ({
  ...await importOriginal<typeof import("next/navigation")>(),
  redirect: vi.fn((url: string): never => { throw new Error(`TV3_REDIRECT:${url}`); }),
}));

const suffix = randomUUID();
const previousSecret = process.env.JWT_SECRET;
const userIds: string[] = [];
let ownerId: string;
let otherId: string;
let catalogId: string;
let brandId: string;
let listOwnerId: string;
let buyerId: string;
let adminId: string;
let input: ListingInput;
const uploadPaths: string[] = [];
const extraCategoryIds: string[] = [];
const extraBrandIds: string[] = [];
const uploadDirectory = join(process.cwd(), LISTING_UPLOAD_CONFIG.PUBLIC_DIR_RELATIVE);

function cookie(userId: string) {
  return `${AUTH_COOKIE_NAME}=${createSessionToken(userId)}`;
}

function request(path = "", method = "GET", body?: unknown, session?: string, extraHeaders?: Record<string, string>) {
  return new NextRequest(`http://localhost:3000/api/listings${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(session ? { Cookie: session } : {}), ...extraHeaders },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

function context(id: string) {
  return { params: Promise.resolve({ id }) };
}

async function fixture(status: ListingStatus = LISTING_STATUS.ACTIVE) {
  return prisma.listing.create({
    data: { ...input, sellerId: ownerId, status },
    select: { id: true, title: true, status: true, updatedAt: true },
  });
}

async function expectError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  const body: { error: { code: string; message: string } } = await response.json();
  expect(body.error.code).toBe(code);
  expect(body.error.message).toBeTruthy();
  expect(response.headers.get("cache-control")).toBe("no-store");
}

beforeAll(async () => {
  process.env.JWT_SECRET = randomUUID() + randomUUID();
  for (const label of ["owner", "other", "list-owner", "buyer", "admin"]) {
    const user = await prisma.user.create({
      data: { email: `tv3-${label}-${suffix}@example.test`, fullName: `TV3 ${label}`,
        passwordHash: "fixture-not-used-for-login",
        role: label === "admin" ? ROLES.ADMIN : label === "buyer" ? ROLES.USER : ROLES.SELLER,
        status: USER_STATUS.ACTIVE },
      select: { id: true },
    });
    userIds.push(user.id);
  }
  [ownerId, otherId, listOwnerId, buyerId, adminId] = userIds;
  catalogId = (await prisma.category.create({
    data: { name: "Danh mục kiểm thử TV3", slug: `tv3-category-${suffix}` }, select: { id: true },
  })).id;
  brandId = (await prisma.brand.create({
    data: { name: "Thương hiệu kiểm thử TV3", slug: `tv3-brand-${suffix}` }, select: { id: true },
  })).id;
  input = {
    title: "Laptop kiểm thử TV3", description: "Thiết bị hoạt động tốt, đầy đủ phụ kiện.",
    price: 8_500_000, condition: CONDITION.GOOD, categoryId: catalogId, brandId,
    specsJson: JSON.stringify({ cpu: "Intel i5", ram: "16 GB", warranty: "6 tháng" }),
    imagesJson: JSON.stringify(["/images/placeholder-device.svg", "/images/other-device.jpg"]),
    allowExchange: true, exchangePreference: "Muốn đổi máy tính bảng",
  };
  for (const [index, status] of LISTING_STATUS_VALUES.entries()) {
    await prisma.listing.create({
      data: { ...input, title: `Tin riêng ${status}`, sellerId: listOwnerId, status,
        createdAt: new Date(Date.UTC(2026, 0, index + 1)) }, select: { id: true },
    });
  }
}, 20_000);

afterAll(async () => {
  await Promise.all(uploadPaths.map(async (path) => {
    try { await unlink(path); } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }));
  // Chỉ dọn fixture TV3; không đụng dữ liệu seed hoặc dữ liệu thành viên khác.
  await prisma.transaction.deleteMany({ where: { OR: [{ buyerId: { in: userIds } }, { sellerId: { in: userIds } }] } });
  await prisma.purchaseRequest.deleteMany({ where: { buyerId: { in: userIds } } });
  await prisma.exchangeOffer.deleteMany({ where: { proposerId: { in: userIds } } });
  await prisma.report.deleteMany({ where: { reporterId: { in: userIds } } });
  await prisma.conversation.deleteMany({ where: { buyerId: { in: userIds } } });
  await prisma.listing.deleteMany({ where: { sellerId: { in: userIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  if (catalogId) await prisma.category.delete({ where: { id: catalogId }, select: { id: true } });
  if (brandId) await prisma.brand.delete({ where: { id: brandId }, select: { id: true } });
  await prisma.category.deleteMany({ where: { id: { in: extraCategoryIds } } });
  await prisma.brand.deleteMany({ where: { id: { in: extraBrandIds } } });
  if (previousSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = previousSecret;
});

const imageSamples = [
  { mime: "image/jpeg", extension: "jpg", bytes: Uint8Array.of(0xff, 0xd8, 0xff, 0xd9) },
  { mime: "image/png", extension: "png", bytes: Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a) },
  { mime: "image/webp", extension: "webp", bytes: new TextEncoder().encode("RIFF\x04\x00\x00\x00WEBP") },
];

function uploadRequest(
  files: { mime: string; bytes: Uint8Array<ArrayBuffer> }[],
  userId?: string,
  headers?: Record<string, string>,
) {
  const form = new FormData();
  files.forEach(({ mime, bytes }, index) => form.append(index ? "files" : "file",
    new Blob([bytes], { type: mime }), "local-name.bin"));
  return new NextRequest("http://localhost:3000/api/listings/upload", {
    method: "POST",
    body: form,
    headers: { ...(userId ? { Cookie: cookie(userId) } : {}), ...headers },
  });
}

async function uploadSamples() {
  const response = await upload(uploadRequest(imageSamples, ownerId));
  expect(response.status).toBe(201);
  const { data }: { data: { urls: string[] } } = await response.json();
  for (const url of data.urls) {
    expect(url).toMatch(/^\/uploads\/listings\/[\da-f-]{36}\.(jpg|png|webp)$/);
    uploadPaths.push(join(process.cwd(), "public", url.slice(1)));
  }
  return data.urls;
}

describe.sequential("F03 / UC-F03-05 — Upload ảnh và gallery", () => {
  it("TC-F03-05-01-01-1 [AC-F03-05-01-01] TC-07.2.1-1 [AC-07.2.1]: lưu JPEG, PNG, WebP bằng UUID theo thứ tự multipart", async () => {
    const urls = await uploadSamples();
    expect(urls).toHaveLength(imageSamples.length);
    for (const [index, { bytes, extension }] of imageSamples.entries()) {
      expect(urls[index]).toMatch(new RegExp(`\\.${extension}$`));
      expect(new Uint8Array(await readFile(join(process.cwd(), "public", urls[index].slice(1))))).toEqual(bytes);
    }
  });

  it("TC-F03-05-01-02-1 [AC-F03-05-01-02] TC-07.2.2-1 [AC-07.2.2]: chặn multipart sai hoặc ảnh giả mà không ghi cả lô", async () => {
    const before = await readdir(uploadDirectory);
    const [jpeg, png] = imageSamples;
    for (const files of [[], [jpeg, { ...png, bytes: jpeg.bytes }], [{ ...png, mime: "text/plain" }],
      [{ ...png, bytes: png.bytes.slice(0, 4) }]]) {
      await expectError(await upload(uploadRequest(files, ownerId)), 400, "VALIDATION_ERROR");
    }
    const broken = new NextRequest("http://localhost:3000/api/listings/upload", {
      method: "POST", headers: { Cookie: cookie(ownerId), "Content-Type": "multipart/form-data" }, body: "broken",
    });
    await expectError(await upload(broken), 400, "VALIDATION_ERROR");
    expect((await readdir(uploadDirectory)).sort()).toEqual(before.sort());
  });

  it("TC-F03-05-01-02-2 [AC-F03-05-01-02] TC-07.2.2-2 [AC-07.2.2]: chặn vượt giới hạn số ảnh hoặc kích thước", async () => {
    const before = await readdir(uploadDirectory);
    const [jpeg] = imageSamples;
    const oversized = new Uint8Array(LISTING_UPLOAD_CONFIG.MAX_FILE_SIZE_BYTES + 1);
    oversized.set(jpeg.bytes);
    await expectError(await upload(uploadRequest([{ ...jpeg, bytes: oversized }], ownerId)), 400, "VALIDATION_ERROR");
    await expectError(await upload(uploadRequest(Array.from(
      { length: LISTING_UPLOAD_CONFIG.MAX_FILES + 1 }, () => jpeg,
    ), ownerId)), 400, "VALIDATION_ERROR");
    expect((await readdir(uploadDirectory)).sort()).toEqual(before.sort());
  });

  it("TC-F03-05-01-03-1 [AC-F03-05-01-03] TC-07.2.3-1 [AC-07.2.3]: chặn khách, ADMIN và nguồn khác", async () => {
    await expectError(await upload(uploadRequest(imageSamples)), 401, "UNAUTHENTICATED");
    await expectError(await upload(uploadRequest(imageSamples, adminId)), 403, "FORBIDDEN");
    await expectError(await upload(uploadRequest(imageSamples, ownerId, { Origin: "https://other.test" })), 403, "FORBIDDEN");
  });

  it.each([
    ["https://example.test/device.jpg"],
    ["/api/auth/me"],
    ["/images/../device.jpg"],
    ["/images/%2e%2e/device.jpg"],
    ["/uploads/listings/../device.jpg"],
    ["/images/photo.jpg?ref=1"],
    ["/uploads/listings/chosen-name.jpg"],
    Array.from({ length: LISTING_UPLOAD_CONFIG.MAX_FILES + 1 }, (_, index) => `/images/device-${index}.png`),
  ].map((images) => [images]))("TC-F03-05-01-04-1 [AC-F03-05-01-04] TC-07.2.4-1 [AC-07.2.4]: từ chối gallery sai khi POST/PATCH %j", async (images) => {
    const listing = await fixture();
    const imagesJson = JSON.stringify(images);
    await expectError(await create(request("", "POST", { ...input, imagesJson }, cookie(ownerId))), 400, "VALIDATION_ERROR");
    await expectError(await edit(request(`/${listing.id}`, "PATCH", { imagesJson }, cookie(ownerId)), context(listing.id)),
      400, "VALIDATION_ERROR");
  });

  it("TC-F03-05-01-04-2 [AC-F03-05-01-04] TC-07.2.4-2 [AC-07.2.4]: vẫn sửa được nội dung tin cũ với ảnh ngoài giữ nguyên", async () => {
    const listing = await fixture();
    const imagesJson = '["https://example.test/legacy.jpg"]';
    await prisma.listing.update({ where: { id: listing.id }, data: { imagesJson }, select: { id: true } });
    const title = "Tiêu đề mới cho tin cũ";
    const result = await edit(request(`/${listing.id}`, "PATCH", { title, imagesJson }, cookie(ownerId)), context(listing.id));
    expect(result.status).toBe(200);
    expect((await result.json()).data).toMatchObject({ title, imagesJson });
  });

  it.each([LISTING_STATUS.ACTIVE, LISTING_STATUS.HIDDEN])(
    "TC-F03-05-01-05-1 [AC-F03-05-01-05] TC-07.2.5-1 [AC-07.2.5]: tạo tin nhiều ảnh, đổi ảnh bìa và gỡ ảnh của tin %s",
    async (status) => {
      const urls = await uploadSamples();
      const created = await create(request("", "POST", { ...input, imagesJson: JSON.stringify(urls) }, cookie(ownerId)));
      expect(created.status).toBe(201);
      const { data }: { data: SellerListing } = await created.json();
      expect(JSON.parse(data.imagesJson ?? "null")).toEqual(urls);
      await prisma.listing.update({ where: { id: data.id }, data: { status }, select: { id: true } });

      const imagesJson = JSON.stringify([urls[2], urls[0]]);
      const updated = await edit(request(`/${data.id}`, "PATCH", { imagesJson }, cookie(ownerId)), context(data.id));
      expect(updated.status).toBe(200);
      const stored = await prisma.listing.findUniqueOrThrow({
        where: { id: data.id }, select: { imagesJson: true, status: true },
      });
      expect(stored).toEqual({ imagesJson, status: LISTING_STATUS.PENDING });
    },
  );
});

describe.sequential("F03 / UC-F03-01 — Tạo tin đăng", () => {
  it("TC-F03-01-01-01-1 [AC-F03-01-01-01] TC-07.1.1-1 [AC-07.1.1]: tạo tin hợp lệ trả 201/PENDING, trim dữ liệu và không lộ mật khẩu", async () => {
    const response = await create(request("", "POST", { ...input, title: `  ${input.title}  ` }, cookie(ownerId)));
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body: { data: SellerListing } = await response.json();
    expect(body.data).toMatchObject({ ...input, sellerId: ownerId, status: LISTING_STATUS.PENDING });
    expect(body.data.category).toEqual({ id: catalogId, name: "Danh mục kiểm thử TV3" });
    expect(body.data.brand?.id).toBe(brandId);
    expect(body.data).not.toHaveProperty("seller");
    expect(JSON.stringify(body)).not.toContain("passwordHash");
    const stored = await prisma.listing.findUniqueOrThrow({ where: { id: body.data.id }, select: { status: true, sellerId: true } });
    expect(stored).toEqual({ status: LISTING_STATUS.PENDING, sellerId: ownerId });
  });

  it("TC-F03-01-01-01-2 [AC-F03-01-01-01] TC-07.1.1-2 [AC-07.1.1]: không nhận sellerId/status do client tự gán", async () => {
    const response = await create(request("", "POST", { ...input, sellerId: otherId, status: LISTING_STATUS.ACTIVE }, cookie(ownerId)));
    expect(response.status).toBe(201);
    expect((await response.json()).data).toMatchObject({ sellerId: ownerId, status: LISTING_STATUS.PENDING });
  });

  it("TC-F03-01-01-01-3 [AC-F03-01-01-01] TC-07.1.1-3 [AC-07.1.1]: hỗ trợ trường tùy chọn bỏ trống và xóa ghi chú khi không nhận trao đổi", async () => {
    const { brandId: _brand, specsJson: _specs, imagesJson: _images, ...required } = input;
    const response = await create(request("", "POST", { ...required, allowExchange: false }, cookie(ownerId)));
    expect(response.status).toBe(201);
    expect((await response.json()).data).toMatchObject({ brandId: null, specsJson: null, imagesJson: null,
      allowExchange: false, exchangePreference: null });
  });

  it.each([0, -1, 0.5, 2_147_483_648, "8500000", null])("TC-F03-01-01-02-1 [AC-F03-01-01-02] TC-07.1.2-1 [AC-07.1.2]: giá không hợp lệ %j trả 400", async (price) => {
    await expectError(await create(request("", "POST", { ...input, price }, cookie(ownerId))), 400, "VALIDATION_ERROR");
  });

  it.each([
    { title: "abcd" }, { title: "a".repeat(121) }, { title: 12345 },
    { description: "quá ngắn" }, { description: null }, { condition: "BROKEN" },
    { categoryId: "" }, { categoryId: "khong-ton-tai" }, { brandId: "khong-ton-tai" },
    { brandId: 123 }, { specsJson: "{" }, { specsJson: "[]" }, { specsJson: "null" },
    { specsJson: '{"nested":{}}' }, { specsJson: { ram: "8 GB" } },
    { imagesJson: "{}" }, { imagesJson: '["javascript:alert(1)"]' },
    { imagesJson: '["//example.test/device.jpg"]' }, { imagesJson: "[123]" },
    { imagesJson: '["https://example.test/\\nimage.jpg"]' },
    { allowExchange: "true" }, { allowExchange: null }, { exchangePreference: 123 },
  ])("TC-F03-01-01-02-2 [AC-F03-01-01-02] TC-07.1.2-2 [AC-07.1.2]: chặn dữ liệu sai và tham chiếu catalog sai: %j", async (changes) => {
    const before = await prisma.listing.count({ where: { sellerId: ownerId } });
    await expectError(await create(request("", "POST", { ...input, ...changes }, cookie(ownerId))), 400, "VALIDATION_ERROR");
    expect(await prisma.listing.count({ where: { sellerId: ownerId } })).toBe(before);
  });

  it.each([null, [], "payload"])("TC-F03-01-01-02-3 [AC-F03-01-01-02] TC-07.1.2-3 [AC-07.1.2]: chặn body không phải object: %j", async (body) => {
    await expectError(await create(request("", "POST", body, cookie(ownerId))), 400, "VALIDATION_ERROR");
  });

  it("TC-F03-01-01-02-4 [AC-F03-01-01-02] TC-07.1.2-4 [AC-07.1.2]: JSON hỏng trả 400", async () => {
    const bad = new NextRequest("http://localhost:3000/api/listings", {
      method: "POST", headers: { Cookie: cookie(ownerId), "Content-Type": "application/json" }, body: "{",
    });
    await expectError(await create(bad), 400, "VALIDATION_ERROR");
  });
});

describe.sequential("F03 — Phiên và quyền sở hữu", () => {
  it("TC-F03-02-01-02-1 [AC-F03-02-01-02] TC-09.1.2-1 [AC-09.1.2]: guest hoặc phiên hỏng không được tạo/xem/sửa/ẩn tin", async () => {
    const row = await fixture();
    for (const session of [undefined, `${AUTH_COOKIE_NAME}=invalid-token`]) {
      await expectError(await create(request("", "POST", input, session)), 401, "UNAUTHENTICATED");
      await expectError(await list(request("?mine=true", "GET", undefined, session)), 401, "UNAUTHENTICATED");
      await expectError(await edit(request(`/${row.id}`, "PATCH", { price: 1 }, session), context(row.id)), 401, "UNAUTHENTICATED");
      await expectError(await hide(request(`/${row.id}/hide`, "PATCH", undefined, session), context(row.id)), 401, "UNAUTHENTICATED");
    }
  });

  it("TC-F03-02-01-02-2 [AC-F03-02-01-02] TC-09.1.2-2 [AC-09.1.2]: sellerId trên query không thể đọc tin riêng của người khác", async () => {
    await expectError(await list(request(`?mine=true&sellerId=${otherId}`, "GET", undefined, cookie(ownerId))), 403, "FORBIDDEN");
  });

  it.each([LISTING_STATUS.ACTIVE, LISTING_STATUS.HIDDEN])("TC-F03-03-01-02-2 [AC-F03-03-01-02] TC-08.1.2-2 [AC-08.1.2]: người khác không thể sửa tin %s", async (status) => {
    const row = await fixture(status);
    await expectError(await edit(request(`/${row.id}`, "PATCH", { price: 1 }, cookie(otherId)), context(row.id)), 403, "FORBIDDEN");
    expect(await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { price: true, status: true } }))
      .toEqual({ price: input.price, status });
  });

  it.each([LISTING_STATUS.ACTIVE, LISTING_STATUS.HIDDEN])("TC-F03-04-01-02-2 [AC-F03-04-01-02] TC-09.2.2-2 [AC-09.2.2]: người khác không thể ẩn tin %s", async (status) => {
    const row = await fixture(status);
    await expectError(await hide(request(`/${row.id}/hide`, "PATCH", undefined, cookie(otherId)), context(row.id)), 403, "FORBIDDEN");
    expect(await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { price: true, status: true } }))
      .toEqual({ price: input.price, status });
  });

  it("TC-F03-02-01-02-3 [AC-F03-02-01-02] TC-09.1.2-3 [AC-09.1.2]: phiên đã cấp của tài khoản bị khóa bị chặn", async () => {
    const session = cookie(otherId);
    await prisma.user.update({ where: { id: otherId }, data: { status: USER_STATUS.LOCKED }, select: { id: true } });
    try {
      await expectError(await create(request("", "POST", input, session)), 403, "FORBIDDEN");
      await expectError(await list(request("?mine=true", "GET", undefined, session)), 403, "FORBIDDEN");
    } finally {
      await prisma.user.update({ where: { id: otherId }, data: { status: USER_STATUS.ACTIVE }, select: { id: true } });
    }
  });

  it("TC-F03-01-01-03-1 [AC-F03-01-01-03] TC-07.1.3-1 [AC-07.1.3]: chặn request ghi từ origin khác", async () => {
    const row = await fixture();
    const headers = { Origin: "https://foreign.example", "sec-fetch-site": "cross-site" };
    await expectError(await create(request("", "POST", input, cookie(ownerId), headers)), 403, "FORBIDDEN");
    await expectError(await edit(request(`/${row.id}`, "PATCH", { price: 1 }, cookie(ownerId), headers), context(row.id)), 403, "FORBIDDEN");
    await expectError(await hide(request(`/${row.id}/hide`, "PATCH", undefined, cookie(ownerId), headers), context(row.id)), 403, "FORBIDDEN");
  });

  it("TC-F03-03-01-04-2 [AC-F03-03-01-04] TC-08.1.4-2 [AC-08.1.4]: tin không tồn tại trả 404", async () => {
    const id = `missing-${suffix}`;
    await expectError(await edit(request(`/${id}`, "PATCH", { price: 1 }, cookie(ownerId)), context(id)), 404, "NOT_FOUND");
    await expectError(await hide(request(`/${id}/hide`, "PATCH", undefined, cookie(ownerId)), context(id)), 404, "NOT_FOUND");
  });
});

describe.sequential("F03 / UC-F03-02 — Danh sách tin của tôi", () => {
  it("TC-F03-02-01-01-1 [AC-F03-02-01-01] TC-09.1.1-1 [AC-09.1.1]: trả đủ bảy trạng thái, chỉ tin của phiên, mới nhất trước", async () => {
    const response = await list(request(`?mine=true&sellerId=${listOwnerId}`, "GET", undefined, cookie(listOwnerId)));
    expect(response.status).toBe(200);
    const { data }: { data: SellerListingsResult } = await response.json();
    expect(data).toMatchObject({ total: LISTING_STATUS_VALUES.length, page: 1, limit: 20 });
    expect(data.items.every((item) => item.sellerId === listOwnerId)).toBe(true);
    expect(data.items.map((item) => item.status).sort()).toEqual([...LISTING_STATUS_VALUES].sort());
    expect(data.items.map((item) => item.createdAt)).toEqual(data.items.map((item) => item.createdAt).sort().reverse());
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(JSON.stringify(data)).not.toContain("passwordHash");
  });

  it("TC-F03-02-01-01-2 [AC-F03-02-01-01] TC-09.1.1-2 [AC-09.1.1]: phân trang không trùng kết quả và lọc đúng trạng thái", async () => {
    const page1: { data: SellerListingsResult } = await (await list(request("?mine=true&limit=2", "GET", undefined, cookie(listOwnerId)))).json();
    const page2: { data: SellerListingsResult } = await (await list(request("?mine=true&limit=2&page=2", "GET", undefined, cookie(listOwnerId)))).json();
    expect(page1.data.items).toHaveLength(2);
    expect(page2.data).toMatchObject({ page: 2, limit: 2, total: 7 });
    expect(page2.data.items.every((item) => !page1.data.items.some((first) => first.id === item.id))).toBe(true);
    const filtered = await list(request(`?mine=true&status=${LISTING_STATUS.PENDING}`, "GET", undefined, cookie(listOwnerId)));
    expect((await filtered.json()).data).toMatchObject({ total: 1, items: [{ status: LISTING_STATUS.PENDING }] });
  });

  it("TC-F03-02-01-03-1 [AC-F03-02-01-03] TC-09.1.3-1 [AC-09.1.3]: chuẩn hóa phân trang sai và giới hạn limit 100", async () => {
    const response = await list(request("?mine=true&page=-1&limit=1000", "GET", undefined, cookie(listOwnerId)));
    expect((await response.json()).data).toMatchObject({ page: 1, limit: 100 });
    const fractional = await list(request("?mine=true&page=0.5&limit=0.5", "GET", undefined, cookie(listOwnerId)));
    expect((await fractional.json()).data).toMatchObject({ page: 1, limit: 1 });
  });

  it.each(["", "?mine=false", "?mine=true&status=INVALID", "?mine=true&page=1e30"])("TC-F03-02-01-03-2 [AC-F03-02-01-03] TC-09.1.3-2 [AC-09.1.3]: query sai trả 400: %s", async (query) => {
    await expectError(await list(request(query, "GET", undefined, cookie(ownerId))), 400, "VALIDATION_ERROR");
  });

  it("TC-F03-02-01-01-3 [AC-F03-02-01-01] TC-09.1.1-3 [AC-09.1.1]: user chưa có tin trả danh sách rỗng", async () => {
    const response = await list(request("?mine=true", "GET", undefined, cookie(otherId)));
    expect((await response.json()).data).toMatchObject({ items: [], total: 0, page: 1, limit: 20 });
  });
});

describe.sequential("F03 / UC-F03-03 — Sửa tin và trạng thái duyệt", () => {
  it.each([LISTING_STATUS.ACTIVE, LISTING_STATUS.REJECTED])("TC-F03-03-01-01-1 [AC-F03-03-01-01] TC-08.1.1-1 [AC-08.1.1]: sửa nội dung %s đưa về PENDING", async (status) => {
    const row = await fixture(status);
    const response = await edit(request(`/${row.id}`, "PATCH", { title: "Tiêu đề đã cập nhật" }, cookie(ownerId)), context(row.id));
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({ title: "Tiêu đề đã cập nhật", price: input.price,
      sellerId: ownerId, status: LISTING_STATUS.PENDING });
    expect((await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { status: true } })).status).toBe(LISTING_STATUS.PENDING);
  });

  it.each([{ title: "Tiêu đề tin ẩn đã sửa" }, { price: 9_000_000 }])(
    "TC-F03-03-01-01-2 [AC-F03-03-01-01] TC-08.1.1-2 [AC-08.1.1]: sửa nội dung HIDDEN chuyển về PENDING: %j", async (changes) => {
      const row = await fixture(LISTING_STATUS.HIDDEN);
      const response = await edit(request(`/${row.id}`, "PATCH", changes, cookie(ownerId)), context(row.id));
      expect(response.status).toBe(200);
      expect((await response.json()).data).toMatchObject({ ...changes, sellerId: ownerId, status: LISTING_STATUS.PENDING });
      expect(await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { status: true, title: true, price: true } }))
        .toMatchObject({ ...changes, status: LISTING_STATUS.PENDING });
    },
  );

  it("TC-F03-03-01-01-3 [AC-F03-03-01-01] TC-08.1.1-3 [AC-08.1.1]: chặn lách duyệt qua ẩn, sửa rồi bỏ ẩn", async () => {
    const row = await fixture();
    const hidden = await hide(request(`/${row.id}/hide`, "PATCH", undefined, cookie(ownerId)), context(row.id));
    expect(hidden.status).toBe(200);
    expect((await hidden.json()).data.status).toBe(LISTING_STATUS.HIDDEN);

    const edited = await edit(request(`/${row.id}`, "PATCH", { title: "Nội dung mới cần duyệt lại" }, cookie(ownerId)), context(row.id));
    expect(edited.status).toBe(200);
    expect((await edited.json()).data.status).toBe(LISTING_STATUS.PENDING);
    await expectError(await hide(request(`/${row.id}/hide`, "PATCH", undefined, cookie(ownerId)), context(row.id)), 409, "CONFLICT");
    expect(await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { title: true, status: true } }))
      .toEqual({ title: "Nội dung mới cần duyệt lại", status: LISTING_STATUS.PENDING });
  });

  it("TC-F03-03-01-03-1 [AC-F03-03-01-03] TC-08.1.3-1 [AC-08.1.3]: sửa từng phần tin PENDING giữ trạng thái và các trường không gửi", async () => {
    const row = await fixture(LISTING_STATUS.PENDING);
    const response = await edit(request(`/${row.id}`, "PATCH", { price: 9_000_000, brandId: null }, cookie(ownerId)), context(row.id));
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({ price: 9_000_000, brandId: null, title: input.title, status: LISTING_STATUS.PENDING });
  });

  it("TC-F03-03-01-03-2 [AC-F03-03-01-03] TC-08.1.3-2 [AC-08.1.3]: tắt nhận trao đổi xóa ghi chú, không tự đổi sellerId/status", async () => {
    const row = await fixture(LISTING_STATUS.PENDING);
    const response = await edit(request(`/${row.id}`, "PATCH", { allowExchange: false, sellerId: otherId,
      status: LISTING_STATUS.ACTIVE }, cookie(ownerId)), context(row.id));
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({ allowExchange: false, exchangePreference: null,
      sellerId: ownerId, status: LISTING_STATUS.PENDING });
  });

  it.each([LISTING_STATUS.ACTIVE, LISTING_STATUS.HIDDEN])("TC-F03-03-01-03-3 [AC-F03-03-01-03] TC-08.1.3-3 [AC-08.1.3]: lưu không đổi nội dung %s không gửi duyệt lại", async (status) => {
    const row = await fixture(status);
    const response = await edit(request(`/${row.id}`, "PATCH", { title: `  ${input.title}  ` }, cookie(ownerId)), context(row.id));
    expect(response.status).toBe(200);
    expect((await response.json()).data.status).toBe(status);
    expect(await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { status: true, updatedAt: true } }))
      .toEqual({ status, updatedAt: row.updatedAt });
    if (status === LISTING_STATUS.HIDDEN) {
      const shown = await hide(request(`/${row.id}/hide`, "PATCH", undefined, cookie(ownerId)), context(row.id));
      expect(shown.status).toBe(200);
      expect((await shown.json()).data.status).toBe(LISTING_STATUS.ACTIVE);
    }
  });

  it.each([LISTING_STATUS.IN_TRANSACTION, LISTING_STATUS.SOLD, LISTING_STATUS.EXCHANGED])("TC-F03-03-01-02-1 [AC-F03-03-01-02] TC-08.1.2-1 [AC-08.1.2]: chặn sửa trạng thái %s", async (status) => {
    const row = await fixture(status);
    await expectError(await edit(request(`/${row.id}`, "PATCH", { price: 1 }, cookie(ownerId)), context(row.id)), 409, "CONFLICT");
    expect(await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { price: true, status: true } }))
      .toEqual({ price: input.price, status });
  });

  it.each([{}, { status: LISTING_STATUS.ACTIVE }, { price: 0 }, { categoryId: "missing" }, { imagesJson: "{" }]
    .flatMap((body) => [LISTING_STATUS.ACTIVE, LISTING_STATUS.HIDDEN].map((status) => ({ body, status }))))(
    "TC-F03-03-01-04-1 [AC-F03-03-01-04] TC-08.1.4-1 [AC-08.1.4]: patch sai không ghi thay đổi $status: $body", async ({ body, status }) => {
      const row = await fixture(status);
      await expectError(await edit(request(`/${row.id}`, "PATCH", body, cookie(ownerId)), context(row.id)), 400, "VALIDATION_ERROR");
      expect(await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { status: true, title: true, price: true } }))
        .toEqual({ status, title: input.title, price: input.price });
    },
  );
});

describe.sequential("F03 / UC-F03-04 — Ẩn/Bỏ ẩn tin", () => {
  it("TC-F03-04-01-01-1 [AC-F03-04-01-01] TC-09.2.1-1 [AC-09.2.1]: ẩn ACTIVE thành HIDDEN và bỏ ẩn thành ACTIVE", async () => {
    const row = await fixture();
    const hidden = await hide(request(`/${row.id}/hide`, "PATCH", undefined, cookie(ownerId)), context(row.id));
    expect(hidden.status).toBe(200);
    expect((await hidden.json()).data.status).toBe(LISTING_STATUS.HIDDEN);
    const shown = await hide(request(`/${row.id}/hide`, "PATCH", undefined, cookie(ownerId)), context(row.id));
    expect(shown.status).toBe(200);
    expect((await shown.json()).data.status).toBe(LISTING_STATUS.ACTIVE);
    expect((await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { status: true } })).status).toBe(LISTING_STATUS.ACTIVE);
  });

  it.each([LISTING_STATUS.PENDING, LISTING_STATUS.REJECTED, LISTING_STATUS.IN_TRANSACTION, LISTING_STATUS.SOLD, LISTING_STATUS.EXCHANGED])(
    "TC-F03-04-01-02-1 [AC-F03-04-01-02] TC-09.2.2-1 [AC-09.2.2]: chặn ẩn tin %s bằng lỗi chuyển trạng thái 409", async (status) => {
      const row = await fixture(status);
      await expectError(await hide(request(`/${row.id}/hide`, "PATCH", undefined, cookie(ownerId)), context(row.id)), 409, "CONFLICT");
      expect((await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { status: true } })).status).toBe(status);
    },
  );
});

async function pendingInterests() {
  const original = await fixture();
  const listing = await prisma.listing.update({ where: { id: original.id }, data: { title: `TV3 ${original.id}` },
    select: { id: true, title: true, updatedAt: true } });
  const offered = await prisma.listing.create({ data: { ...input, sellerId: otherId, status: LISTING_STATUS.ACTIVE },
    select: { id: true, status: true } });
  const purchase = await prisma.purchaseRequest.create({ data: { listingId: listing.id, buyerId,
    offeredPrice: 0, status: PURCHASE_REQUEST_STATUS.PENDING }, select: { id: true } });
  const terminal = await prisma.purchaseRequest.create({ data: { listingId: listing.id, buyerId: otherId,
    offeredPrice: 0, status: PURCHASE_REQUEST_STATUS.CANCELLED }, select: { id: true } });
  const offers = await Promise.all([
    prisma.exchangeOffer.create({ data: { targetListingId: listing.id, offeredListingId: offered.id,
      proposerId: otherId, receiverId: ownerId, cashTopUp: 0, status: EXCHANGE_OFFER_STATUS.PENDING }, select: { id: true } }),
    prisma.exchangeOffer.create({ data: { targetListingId: offered.id, offeredListingId: listing.id,
      proposerId: ownerId, receiverId: otherId, cashTopUp: 0, status: EXCHANGE_OFFER_STATUS.PENDING }, select: { id: true } }),
  ]);
  return { listing, offered, purchase, terminal, offers };
}

async function assertInterestsClosed(action: "edit" | "hide") {
  const rows = await pendingInterests();
  const response = action === "edit"
    ? await edit(request(`/${rows.listing.id}`, "PATCH", { price: input.price + 1 }, cookie(ownerId)), context(rows.listing.id))
    : await hide(request(`/${rows.listing.id}/hide`, "PATCH", undefined, cookie(ownerId)), context(rows.listing.id));
  expect(response.status).toBe(200);
  expect((await response.json()).data.status).toBe(action === "edit" ? LISTING_STATUS.PENDING : LISTING_STATUS.HIDDEN);
  expect(await prisma.purchaseRequest.findUniqueOrThrow({ where: { id: rows.purchase.id }, select: { status: true } }))
    .toEqual({ status: PURCHASE_REQUEST_STATUS.REJECTED });
  expect(await prisma.purchaseRequest.findUniqueOrThrow({ where: { id: rows.terminal.id }, select: { status: true } }))
    .toEqual({ status: PURCHASE_REQUEST_STATUS.CANCELLED });
  const offers = await prisma.exchangeOffer.findMany({ where: { id: { in: rows.offers.map((row) => row.id) } },
    select: { status: true } });
  expect(offers).toHaveLength(2);
  expect(offers.every((row) => row.status === EXCHANGE_OFFER_STATUS.REJECTED)).toBe(true);
  expect(await prisma.listing.findUniqueOrThrow({ where: { id: rows.offered.id }, select: { status: true } }))
    .toEqual({ status: LISTING_STATUS.ACTIVE });
  const notices = await prisma.notification.findMany({ where: { message: { contains: rows.listing.id } },
    select: { userId: true, type: true, link: true } });
  expect(notices).toHaveLength(5);
  expect(notices).toContainEqual({ userId: buyerId, type: NOTIFICATION_TYPE.PURCHASE_REQUEST_REJECTED, link: "/buyer/requests" });
  expect(notices.filter((row) => row.type === NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED)).toHaveLength(4);
  if (action === "hide") {
    expect((await hide(request(`/${rows.listing.id}/hide`, "PATCH", undefined, cookie(ownerId)), context(rows.listing.id))).status).toBe(200);
    expect(await prisma.notification.count({ where: { message: { contains: rows.listing.id } } })).toBe(5);
    expect((await prisma.purchaseRequest.findUniqueOrThrow({ where: { id: rows.purchase.id }, select: { status: true } })).status)
      .toBe(PURCHASE_REQUEST_STATUS.REJECTED);
  }
}

async function assertInterestRollback(action: "edit" | "hide") {
  const rows = await pendingInterests();
  const noticeSpy = vi.spyOn(notifications, "createNotifications").mockRejectedValueOnce(new Error("TV3 notification failure"));
  try {
    const response = action === "edit"
      ? await edit(request(`/${rows.listing.id}`, "PATCH", { price: input.price + 1 }, cookie(ownerId)), context(rows.listing.id))
      : await hide(request(`/${rows.listing.id}/hide`, "PATCH", undefined, cookie(ownerId)), context(rows.listing.id));
    await expectError(response, 500, "INTERNAL_ERROR");
    expect(await prisma.listing.findUniqueOrThrow({ where: { id: rows.listing.id }, select: { status: true, price: true } }))
      .toEqual({ status: LISTING_STATUS.ACTIVE, price: input.price });
    expect((await prisma.purchaseRequest.findUniqueOrThrow({ where: { id: rows.purchase.id }, select: { status: true } })).status)
      .toBe(PURCHASE_REQUEST_STATUS.PENDING);
    expect(await prisma.notification.count({ where: { message: { contains: rows.listing.id } } })).toBe(0);
  } finally { noticeSpy.mockRestore(); }
}

describe.sequential("F03 / UC-07..09 — Các hồi quy nghiệp vụ mới", () => {
  it("TC-F03-03-01-05-1 [AC-F03-03-01-05] TC-08.1.5-1 [AC-08.1.5]: sửa tin đóng yêu cầu và offer ở cả hai vai trò", async () => {
    await assertInterestsClosed("edit");
  });
  it("TC-F03-04-01-03-1 [AC-F03-04-01-03] TC-09.2.3-1 [AC-09.2.3]: ẩn tin đóng yêu cầu chờ, bỏ ẩn không hồi sinh", async () => {
    await assertInterestsClosed("hide");
  });
  it("TC-F03-03-01-05-2 [AC-F03-03-01-05] TC-08.1.5-2 [AC-08.1.5]: lỗi thông báo rollback cả sửa tin và yêu cầu", async () => {
    await assertInterestRollback("edit");
  });
  it("TC-F03-04-01-03-2 [AC-F03-04-01-03] TC-09.2.3-2 [AC-09.2.3]: lỗi thông báo rollback cả ẩn tin và yêu cầu", async () => {
    await assertInterestRollback("hide");
  });
  it("TC-F03-03-01-05-3 [AC-F03-03-01-05] TC-08.1.5-3 [AC-08.1.5]: lưu không đổi không từ chối yêu cầu đang chờ", async () => {
    const rows = await pendingInterests();
    const response = await edit(request(`/${rows.listing.id}`, "PATCH", { title: ` ${rows.listing.title} ` }, cookie(ownerId)), context(rows.listing.id));
    expect(response.status).toBe(200);
    expect((await response.json()).data.status).toBe(LISTING_STATUS.ACTIVE);
    expect((await prisma.purchaseRequest.findUniqueOrThrow({ where: { id: rows.purchase.id }, select: { status: true } })).status)
      .toBe(PURCHASE_REQUEST_STATUS.PENDING);
    expect(await prisma.notification.count({ where: { message: { contains: rows.listing.id } } })).toBe(0);
  });
  it("TC-F03-01-01-04-1 [AC-F03-01-01-04] TC-07.1.4-1 [AC-07.1.4]: tái dùng tên catalog tương đương và không tạo icon emoji", async () => {
    const token = suffix.replaceAll("-", "");
    const category = await prisma.category.create({ data: { name: `Điện tử ${token}`, slug: `tv3-old-${token}` }, select: { id: true } });
    extraCategoryIds.push(category.id);
    const response = await create(request("", "POST", { ...input,
      customCategoryName: `  DIEN   TU ${token} `, customBrandName: `Hãng ${token}` }, cookie(ownerId)));
    expect(response.status).toBe(201);
    const { data }: { data: SellerListing } = await response.json();
    if (data.categoryId !== category.id) extraCategoryIds.push(data.categoryId);
    if (data.brandId) extraBrandIds.push(data.brandId);
    expect(data.categoryId).toBe(category.id);
    expect(await prisma.brand.findUniqueOrThrow({ where: { id: data.brandId ?? "" }, select: { name: true } }))
      .toEqual({ name: `Hãng ${token}` });
    const fresh = await create(request("", "POST", { ...input, customCategoryName: `Máy ${token}` }, cookie(ownerId)));
    const freshBody: { data: SellerListing } = await fresh.json();
    extraCategoryIds.push(freshBody.data.categoryId);
    expect(await prisma.category.findUniqueOrThrow({ where: { id: freshBody.data.categoryId }, select: { icon: true } }))
      .toEqual({ icon: null });
  });
  it.each(["📦 📦", "---", "https://catalog.test", "ab\u200bcd", "x".repeat(61), "admin"])(
    "TC-F03-01-01-04-2 [AC-F03-01-01-04] TC-07.1.4-2 [AC-07.1.4]: tên catalog rác trả 400: %s", async (name) => {
      const beforeCategories = await prisma.category.count();
      const beforeBrands = await prisma.brand.count();
      await expectError(await create(request("", "POST", { ...input, customCategoryName: name }, cookie(ownerId))), 400, "VALIDATION_ERROR");
      const listing = await fixture(LISTING_STATUS.PENDING);
      await expectError(await edit(request(`/${listing.id}`, "PATCH", { customBrandName: name }, cookie(ownerId)), context(listing.id)), 400, "VALIDATION_ERROR");
      expect(await prisma.category.count()).toBe(beforeCategories);
      expect(await prisma.brand.count()).toBe(beforeBrands);
    },
  );
  it.each([1, true, "x", "x".repeat(61)])("TC-F03-01-01-05-1 [AC-F03-01-01-05] TC-07.1.5-1 [AC-07.1.5]: tình trạng chi tiết sai trả 400: %j", async (detail) => {
    await expectError(await create(request("", "POST", { ...input, specsJson: JSON.stringify({ conditionDetail: detail }) }, cookie(ownerId))),
      400, "VALIDATION_ERROR");
  });
  it("TC-F03-01-01-05-2 [AC-F03-01-01-05] TC-07.1.5-2 [AC-07.1.5]: chuẩn hóa chi tiết và giữ nhóm tình trạng chuẩn", async () => {
    const response = await create(request("", "POST", { ...input, condition: CONDITION.LIKE_NEW,
      specsJson: JSON.stringify({ conditionDetail: "  Mới 99%   đủ hộp  ", ram: "16 GB" }) }, cookie(ownerId)));
    expect(response.status).toBe(201);
    const { data }: { data: SellerListing } = await response.json();
    expect(data.condition).toBe(CONDITION.LIKE_NEW);
    expect(JSON.parse(data.specsJson ?? "null")).toEqual({ conditionDetail: "Mới 99% đủ hộp", ram: "16 GB" });
  });
});

describe.sequential("F03 / UC-07..09 — Xóa tin, ảnh và phiên bản thao tác", () => {
  it.each([LISTING_STATUS.PENDING, LISTING_STATUS.HIDDEN, LISTING_STATUS.REJECTED])(
    "TC-F03-03-02-01-1 [AC-F03-03-02-01] TC-08.2.1-1 [AC-08.2.1]: xóa tin %s và bookmark, giữ tin khác", async (status) => {
      const row = await fixture(status);
      const other = await fixture(LISTING_STATUS.PENDING);
      await prisma.cartItem.create({ data: { listingId: row.id, userId: buyerId }, select: { id: true } });
      const response = await remove(request(`/${row.id}`, "DELETE", undefined, cookie(ownerId)), context(row.id));
      expect(response.status).toBe(200);
      expect((await response.json()).data).toEqual({ id: row.id });
      expect(await prisma.listing.findUnique({ where: { id: row.id }, select: { id: true } })).toBeNull();
      expect(await prisma.cartItem.count({ where: { listingId: row.id } })).toBe(0);
      expect(await prisma.listing.findUnique({ where: { id: other.id }, select: { id: true } })).not.toBeNull();
    },
  );
  it.each([LISTING_STATUS.ACTIVE, LISTING_STATUS.IN_TRANSACTION, LISTING_STATUS.SOLD, LISTING_STATUS.EXCHANGED])(
    "TC-F03-03-02-02-1 [AC-F03-03-02-02] TC-08.2.2-1 [AC-08.2.2]: không xóa trạng thái %s", async (status) => {
      const row = await fixture(status);
      await expectError(await remove(request(`/${row.id}`, "DELETE", undefined, cookie(ownerId)), context(row.id)), 409, "CONFLICT");
      expect(await prisma.listing.findUnique({ where: { id: row.id }, select: { status: true } })).toEqual({ status });
    },
  );
  it.each(Object.values(TRANSACTION_STATUS).flatMap((status) => [false, true].map((secondary) => ({ status, secondary })) ))(
    "TC-F03-03-02-02-2 [AC-F03-03-02-02] TC-08.2.2-2 [AC-08.2.2]: giữ lịch sử $status, secondary=$secondary", async ({ status, secondary }) => {
      const row = await fixture(LISTING_STATUS.HIDDEN);
      const other = await fixture();
      const deal = await prisma.transaction.create({ data: { type: secondary ? TRANSACTION_TYPE.EXCHANGE : TRANSACTION_TYPE.PURCHASE,
        listingId: secondary ? other.id : row.id, secondaryListingId: secondary ? row.id : null,
        buyerId, sellerId: ownerId, status }, select: { id: true } });
      await expectError(await remove(request(`/${row.id}`, "DELETE", undefined, cookie(ownerId)), context(row.id)), 409, "CONFLICT");
      expect(await prisma.transaction.findUnique({ where: { id: deal.id }, select: { status: true } })).toEqual({ status });
      expect(await prisma.listing.findUnique({ where: { id: row.id }, select: { id: true } })).not.toBeNull();
    },
  );
  it.each(["purchase", "offer-target", "offer-offered", "report", "conversation", "message"])(
    "TC-F03-03-02-03-1 [AC-F03-03-02-03] TC-08.2.3-1 [AC-08.2.3]: không xóa hồ sơ module khác: %s", async (kind) => {
      const row = await fixture(LISTING_STATUS.HIDDEN);
      const other = await fixture();
      let linkedCount: () => Promise<number>;
      if (kind === "purchase") {
        await prisma.purchaseRequest.create({ data: { listingId: row.id, buyerId, offeredPrice: 0,
          status: PURCHASE_REQUEST_STATUS.REJECTED }, select: { id: true } });
        linkedCount = () => prisma.purchaseRequest.count({ where: { listingId: row.id } });
      } else if (kind.startsWith("offer")) {
        await prisma.exchangeOffer.create({ data: { targetListingId: kind === "offer-target" ? row.id : other.id,
          offeredListingId: kind === "offer-target" ? other.id : row.id, proposerId: otherId, receiverId: ownerId,
          cashTopUp: 0, status: EXCHANGE_OFFER_STATUS.REJECTED }, select: { id: true } });
        linkedCount = () => prisma.exchangeOffer.count({ where: { OR: [{ targetListingId: row.id }, { offeredListingId: row.id }] } });
      } else if (kind === "report") {
        await prisma.report.create({ data: { listingId: row.id, reporterId: buyerId, reason: "Kiểm thử giữ lịch sử TV3",
          status: REPORT_STATUS.PENDING }, select: { id: true } });
        linkedCount = () => prisma.report.count({ where: { listingId: row.id } });
      } else {
        const conversation = await prisma.conversation.upsert({ where: { participantKey: [buyerId, ownerId].sort().join(":") },
          update: {}, create: { participantKey: [buyerId, ownerId].sort().join(":"), listingId: kind === "conversation" ? row.id : other.id,
            buyerId, sellerId: ownerId }, select: { id: true } });
        if (kind === "message") await prisma.message.create({ data: { conversationId: conversation.id,
          senderId: buyerId, listingId: row.id, content: "Tin nhắn cần giữ khi tin bị ẩn" }, select: { id: true } });
        linkedCount = kind === "conversation"
          ? () => prisma.conversation.count({ where: { listingId: row.id } })
          : () => prisma.message.count({ where: { listingId: row.id } });
      }
      await expectError(await remove(request(`/${row.id}`, "DELETE", undefined, cookie(ownerId)), context(row.id)), 409, "CONFLICT");
      expect(await linkedCount()).toBe(1);
      expect(await prisma.listing.findUnique({ where: { id: row.id }, select: { id: true } })).not.toBeNull();
    },
  );
  it("TC-F03-03-02-04-1 [AC-F03-03-02-04] TC-08.2.4-1 [AC-08.2.4]: xóa bảo vệ phiên, role, ownership, origin và id", async () => {
    const row = await fixture(LISTING_STATUS.PENDING);
    await expectError(await remove(request(`/${row.id}`, "DELETE"), context(row.id)), 401, "UNAUTHENTICATED");
    for (const userId of [adminId, otherId]) await expectError(await remove(request(`/${row.id}`, "DELETE", undefined, cookie(userId)), context(row.id)), 403, "FORBIDDEN");
    await expectError(await remove(request(`/${row.id}`, "DELETE", undefined, cookie(ownerId), { Origin: "https://other.test" }), context(row.id)), 403, "FORBIDDEN");
    await expectError(await remove(request("/missing-delete", "DELETE", undefined, cookie(ownerId)), context("missing-delete")), 404, "NOT_FOUND");
    await prisma.user.update({ where: { id: ownerId }, data: { status: USER_STATUS.LOCKED }, select: { id: true } });
    try { await expectError(await remove(request(`/${row.id}`, "DELETE", undefined, cookie(ownerId)), context(row.id)), 403, "FORBIDDEN"); }
    finally { await prisma.user.update({ where: { id: ownerId }, data: { status: USER_STATUS.ACTIVE }, select: { id: true } }); }
    expect(await prisma.listing.findUnique({ where: { id: row.id }, select: { id: true } })).not.toBeNull();
  });
  it("TC-F03-03-02-05-1 [AC-F03-03-02-05] TC-08.2.5-1 [AC-08.2.5]: xóa chỉ dọn ảnh upload không dùng chung", async () => {
    const urls = await uploadSamples();
    const row = await prisma.listing.create({ data: { ...input, sellerId: ownerId, status: LISTING_STATUS.HIDDEN,
      imagesJson: JSON.stringify([urls[0], urls[1], "/images/keep.svg", "https://example.test/keep.jpg", "/uploads/listings/../keep.jpg"]) }, select: { id: true } });
    await prisma.listing.create({ data: { ...input, sellerId: ownerId, status: LISTING_STATUS.PENDING,
      imagesJson: JSON.stringify([urls[0]]) }, select: { id: true } });
    vi.mocked(unlink).mockClear();
    await prisma.listing.create({ data: { ...input, sellerId: ownerId, status: LISTING_STATUS.PENDING,
      imagesJson: JSON.stringify([`https://example.test/${urls[1].split("/").at(-1)}`]) }, select: { id: true } });
    expect((await remove(request(`/${row.id}`, "DELETE", undefined, cookie(ownerId)), context(row.id))).status).toBe(200);
    expect(vi.mocked(unlink)).toHaveBeenCalledExactlyOnceWith(join(process.cwd(), "public", urls[1].slice(1)));
    await expect(stat(join(process.cwd(), "public", urls[1].slice(1)))).rejects.toMatchObject({ code: "ENOENT" });
    expect((await stat(join(process.cwd(), "public", urls[0].slice(1)))).isFile()).toBe(true);
  });
  it("TC-F03-03-01-06-1 [AC-F03-03-01-06] TC-08.1.6-1 [AC-08.1.6]: gỡ ảnh dọn file riêng, giữ ảnh đang dùng chung", async () => {
    const urls = await uploadSamples();
    const row = await prisma.listing.create({ data: { ...input, sellerId: ownerId, status: LISTING_STATUS.ACTIVE,
      imagesJson: JSON.stringify(urls.slice(0, 2)) }, select: { id: true } });
    await prisma.listing.create({ data: { ...input, sellerId: ownerId, status: LISTING_STATUS.PENDING,
      imagesJson: JSON.stringify([urls[0]]) }, select: { id: true } });
    const response = await edit(request(`/${row.id}`, "PATCH", { imagesJson: null }, cookie(ownerId)), context(row.id));
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({ status: LISTING_STATUS.PENDING, imagesJson: null });
    await expect(stat(join(process.cwd(), "public", urls[1].slice(1)))).rejects.toMatchObject({ code: "ENOENT" });
    expect((await stat(join(process.cwd(), "public", urls[0].slice(1)))).isFile()).toBe(true);
  });
  it("TC-F03-03-01-06-2 [AC-F03-03-01-06] TC-08.1.6-2 [AC-08.1.6]: lỗi đĩa trả cờ dọn ảnh chờ, DB đã lưu đúng", async () => {
    const urls = await uploadSamples();
    const row = await prisma.listing.create({ data: { ...input, sellerId: ownerId, status: LISTING_STATUS.PENDING,
      imagesJson: JSON.stringify([urls[0]]) }, select: { id: true } });
    vi.mocked(unlink).mockRejectedValueOnce(Object.assign(new Error("TV3 I/O failure"), { code: "EACCES" }));
    const response = await edit(request(`/${row.id}`, "PATCH", { imagesJson: null }, cookie(ownerId)), context(row.id));
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({ imagesJson: null, imageCleanupPending: true });
    expect((await stat(join(process.cwd(), "public", urls[0].slice(1)))).isFile()).toBe(true);
    expect((await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { imagesJson: true } })).imagesJson).toBeNull();
  });
  it("TC-F03-03-01-04-3 [AC-F03-03-01-04] TC-08.1.4-3 [AC-08.1.4]: form cũ nhận 409, phiên bản đúng được sửa", async () => {
    const row = await fixture(LISTING_STATUS.PENDING);
    const newer = new Date(row.updatedAt.getTime() + 1000);
    await prisma.listing.update({ where: { id: row.id }, data: { price: input.price + 1, updatedAt: newer }, select: { id: true } });
    await expectError(await edit(request(`/${row.id}`, "PATCH", { price: input.price + 2,
      expectedUpdatedAt: row.updatedAt.toISOString() }, cookie(ownerId)), context(row.id)), 409, "CONFLICT");
    await expectError(await edit(request(`/${row.id}`, "PATCH", { price: input.price + 2,
      expectedUpdatedAt: "bad-date" }, cookie(ownerId)), context(row.id)), 400, "VALIDATION_ERROR");
    expect((await edit(request(`/${row.id}`, "PATCH", { price: input.price + 2,
      expectedUpdatedAt: newer.toISOString() }, cookie(ownerId)), context(row.id))).status).toBe(200);
  });
  it("TC-F03-04-01-04-1 [AC-F03-04-01-04] TC-09.2.4-1 [AC-09.2.4]: trạng thái hiển thị từ form cũ không bị đảo nhầm", async () => {
    const row = await fixture();
    const newer = new Date(row.updatedAt.getTime() + 1000);
    await prisma.listing.update({ where: { id: row.id }, data: { updatedAt: newer }, select: { id: true } });
    await expectError(await hide(request(`/${row.id}/hide`, "PATCH", { expectedUpdatedAt: row.updatedAt.toISOString() }, cookie(ownerId)), context(row.id)), 409, "CONFLICT");
    expect((await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { status: true } })).status).toBe(LISTING_STATUS.ACTIVE);
    expect((await hide(request(`/${row.id}/hide`, "PATCH", { expectedUpdatedAt: newer.toISOString() }, cookie(ownerId)), context(row.id))).status).toBe(200);
  });
  it("TC-F03-03-02-06-1 [AC-F03-03-02-06] TC-08.2.6-1 [AC-08.2.6]: xóa chặn phiên bản cũ và chấp nhận phiên bản khớp", async () => {
    const row = await fixture(LISTING_STATUS.PENDING);
    const newer = new Date(row.updatedAt.getTime() + 1000);
    await prisma.listing.update({ where: { id: row.id }, data: { updatedAt: newer }, select: { id: true } });
    await expectError(await remove(request(`/${row.id}`, "DELETE", { expectedUpdatedAt: row.updatedAt.toISOString() }, cookie(ownerId)), context(row.id)), 409, "CONFLICT");
    expect((await remove(request(`/${row.id}`, "DELETE", { expectedUpdatedAt: newer.toISOString() }, cookie(ownerId)), context(row.id))).status).toBe(200);
  });
  it("TC-F03-03-01-07-1 [AC-F03-03-01-07] TC-08.1.7-1 [AC-08.1.7]: sửa chi tiết không làm mất nhóm tình trạng", async () => {
    const row = await fixture(LISTING_STATUS.PENDING);
    const response = await edit(request(`/${row.id}`, "PATCH", { condition: CONDITION.GOOD,
      specsJson: JSON.stringify({ conditionDetail: "  Trầy nhẹ   viền  " }) }, cookie(ownerId)), context(row.id));
    expect((await response.json()).data).toMatchObject({ condition: CONDITION.GOOD,
      specsJson: JSON.stringify({ conditionDetail: "Trầy nhẹ viền" }) });
  });
  it.each([{ riskScore: 29, decision: "AUTO_APPROVED", status: LISTING_STATUS.ACTIVE },
    { riskScore: 30, decision: "MANUAL_REVIEW", status: LISTING_STATUS.PENDING }] as const)(
    "TC-F03-01-01-06-1 [AC-F03-01-01-06] TC-07.1.6-1 [AC-07.1.6]: quyết định Lớp 1 $riskScore / $decision", async ({ riskScore, decision, status }) => {
      const spy = vi.spyOn(moderation, "evaluateListingAutoModeration").mockResolvedValueOnce({ riskScore, decision, reasons: [] });
      try {
        const response = await create(request("", "POST", input, cookie(ownerId)));
        expect(response.status).toBe(201);
        const { data }: { data: SellerListing } = await response.json();
        expect(data).toMatchObject({ status, moderation: { riskScore, decision } });
        expect(await prisma.notification.count({ where: { userId: ownerId, link: `/listings/${data.id}`,
          type: NOTIFICATION_TYPE.LISTING_APPROVED } })).toBe(status === LISTING_STATUS.ACTIVE ? 1 : 0);
        const changed = await edit(request(`/${data.id}`, "PATCH", { price: input.price + 3 }, cookie(ownerId)), context(data.id));
        expect((await changed.json()).data.status).toBe(LISTING_STATUS.PENDING);
        expect(spy).toHaveBeenCalledTimes(1);
      } finally { spy.mockRestore(); }
    },
  );
  it("TC-F03-05-01-01-2 [AC-F03-05-01-01] TC-07.2.1-2 [AC-07.2.1]: đúng 5 ảnh và một ảnh đúng 5MB vẫn hợp lệ", async () => {
    const bytes = new Uint8Array(LISTING_UPLOAD_CONFIG.MAX_FILE_SIZE_BYTES);
    bytes.set(imageSamples[0].bytes);
    const response = await upload(uploadRequest([{ mime: "image/jpeg", bytes }, ...imageSamples, imageSamples[0]], ownerId));
    expect(response.status).toBe(201);
    const { data }: { data: { urls: string[] } } = await response.json();
    for (const url of data.urls) uploadPaths.push(join(process.cwd(), "public", url.slice(1)));
    expect(data.urls).toHaveLength(5);
    expect((await stat(join(process.cwd(), "public", data.urls[0].slice(1)))).size).toBe(LISTING_UPLOAD_CONFIG.MAX_FILE_SIZE_BYTES);
  });
});

async function expectNetworkFailure(path: string, method: string) {
  const fetchMock = vi.fn().mockRejectedValueOnce(new TypeError("Failed to fetch"));
  vi.stubGlobal("fetch", fetchMock);
  try {
    await expect(listingApi(path, { method })).rejects.toThrow("Không thể kết nối máy chủ. Vui lòng thử lại.");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  } finally { vi.unstubAllGlobals(); }
}

describe.sequential("F03 / UC-07..09 — Lỗi mạng và quyền quản trị", () => {
  it("TC-F03-01-01-07-1 [AC-F03-01-01-07] TC-07.1.7-1 [AC-07.1.7]: lỗi mạng tạo tin được báo rõ, không tự gửi lại", async () => {
    await expectNetworkFailure("/api/listings", "POST");
  });
  it("TC-F03-05-01-06-1 [AC-F03-05-01-06] TC-07.2.6-1 [AC-07.2.6]: upload lỗi mạng không tự gửi lại lô ảnh", async () => {
    await expectNetworkFailure("/api/listings/upload", "POST");
  });
  it("TC-F03-03-01-08-1 [AC-F03-03-01-08] TC-08.1.8-1 [AC-08.1.8]: sửa tin lỗi mạng được chuyển cho form xử lý", async () => {
    await expectNetworkFailure("/api/listings/fixture", "PATCH");
  });
  it("TC-F03-03-02-07-1 [AC-F03-03-02-07] TC-08.2.7-1 [AC-08.2.7]: xóa lỗi mạng không khẳng định đã xóa hoặc tự retry", async () => {
    await expectNetworkFailure("/api/listings/fixture", "DELETE");
  });
  it("TC-F03-04-01-05-1 [AC-F03-04-01-05] TC-09.2.5-1 [AC-09.2.5]: ẩn lỗi mạng không tự đảo trạng thái lần hai", async () => {
    await expectNetworkFailure("/api/listings/fixture/hide", "PATCH");
  });
  it("TC-F03-02-01-04-1 [AC-F03-02-01-04] TC-09.1.4-1 [AC-09.1.4]: truy vấn lỗi trả 500 an toàn, không lộ dữ liệu", async () => {
    const originalTransaction = prisma.$transaction;
    const spy = vi.spyOn(prisma, "$transaction").mockRejectedValueOnce(new Error("TV3 query timeout"));
    try { await expectError(await list(request("?mine=true", "GET", undefined, cookie(ownerId))), 500, "INTERNAL_ERROR"); }
    finally {
      spy.mockRestore();
      // Prisma dùng proxy, khôi phục hàm gốc để các test sau không phụ thuộc thứ tự.
      prisma.$transaction = originalTransaction;
    }
  });
  it("TC-F03-03-01-04-4 [AC-F03-03-01-04] TC-08.1.4-4 [AC-08.1.4]: ADMIN không sửa tin kể cả dữ liệu sở hữu cũ", async () => {
    const row = await prisma.listing.create({ data: { ...input, sellerId: adminId, status: LISTING_STATUS.PENDING }, select: { id: true } });
    await expectError(await edit(request(`/${row.id}`, "PATCH", { price: 1 }, cookie(adminId)), context(row.id)), 403, "FORBIDDEN");
  });
  it("TC-F03-04-01-02-3 [AC-F03-04-01-02] TC-09.2.2-3 [AC-09.2.2]: ADMIN không ẩn tin kể cả dữ liệu sở hữu cũ", async () => {
    const row = await prisma.listing.create({ data: { ...input, sellerId: adminId, status: LISTING_STATUS.ACTIVE }, select: { id: true } });
    await expectError(await hide(request(`/${row.id}/hide`, "PATCH", undefined, cookie(adminId)), context(row.id)), 403, "FORBIDDEN");
  });
});

describe.sequential("F03 / UC-08..09 — Hồi quy JSON và trang cuối", () => {
  const sameSpecs = [
    { label: "đảo thứ tự khóa", stored: '{"cpu":"i5","ram":"16 GB"}', incoming: '{"ram":"16 GB","cpu":"i5"}' },
    { label: "khoảng trắng JSON", stored: '{"cpu":"i5","ram":"16 GB"}', incoming: '{\n  "cpu": "i5",\n  "ram": "16 GB"\n}' },
    { label: "dữ liệu legacy có định dạng", stored: '{\n  "cpu": "i5",\n  "ram": "16 GB"\n}', incoming: '{"cpu":"i5","ram":"16 GB"}' },
  ];
  it.each([LISTING_STATUS.ACTIVE, LISTING_STATUS.HIDDEN].flatMap((status) => sameSpecs.map((variant) => ({ status, ...variant }))))(
    "TC-F03-03-01-03-4 [AC-F03-03-01-03] TC-08.1.3-4 [AC-08.1.3]: no-op $status với $label", async ({ status, stored, incoming }) => {
      const rows = await pendingInterests();
      const before = await prisma.listing.update({ where: { id: rows.listing.id }, data: { status, specsJson: stored },
        select: { status: true, specsJson: true, updatedAt: true } });
      const response = await edit(request(`/${rows.listing.id}`, "PATCH", {
        specsJson: incoming, expectedUpdatedAt: before.updatedAt.toISOString(),
      }, cookie(ownerId)), context(rows.listing.id));
      expect(response.status).toBe(200);
      const { data }: { data: SellerListing } = await response.json();
      expect(data).toMatchObject({ status, specsJson: stored, updatedAt: before.updatedAt.toISOString() });
      expect(await prisma.listing.findUniqueOrThrow({ where: { id: rows.listing.id },
        select: { status: true, specsJson: true, updatedAt: true } })).toEqual(before);
      expect((await prisma.purchaseRequest.findUniqueOrThrow({ where: { id: rows.purchase.id }, select: { status: true } })).status)
        .toBe(PURCHASE_REQUEST_STATUS.PENDING);
      expect((await prisma.exchangeOffer.findMany({ where: { id: { in: rows.offers.map((row) => row.id) } }, select: { status: true } }))
        .every((row) => row.status === EXCHANGE_OFFER_STATUS.PENDING)).toBe(true);
      expect(await prisma.notification.count({ where: { message: { contains: rows.listing.id } } })).toBe(0);
    },
  );

  const changedSpecs = [
    { label: "giá trị", stored: '{"ram":"16 GB"}', incoming: '{"ram":"32 GB"}' },
    { label: "kiểu dữ liệu", stored: '{"ram":16}', incoming: '{"ram":"16"}' },
    { label: "xóa trường", stored: '{"cpu":"i5","ram":"16 GB"}', incoming: '{"cpu":"i5"}' },
  ];
  it.each([LISTING_STATUS.ACTIVE, LISTING_STATUS.HIDDEN].flatMap((status) => changedSpecs.map((variant) => ({ status, ...variant }))))(
    "TC-F03-03-01-03-5 [AC-F03-03-01-03] TC-08.1.3-5 [AC-08.1.3]: $status thay đổi $label vẫn duyệt lại", async ({ status, stored, incoming }) => {
      const rows = await pendingInterests();
      await prisma.listing.update({ where: { id: rows.listing.id }, data: { status, specsJson: stored }, select: { id: true } });
      const response = await edit(request(`/${rows.listing.id}`, "PATCH", { specsJson: incoming }, cookie(ownerId)), context(rows.listing.id));
      expect(response.status).toBe(200);
      expect((await response.json()).data).toMatchObject({ status: LISTING_STATUS.PENDING, specsJson: incoming });
      expect((await prisma.purchaseRequest.findUniqueOrThrow({ where: { id: rows.purchase.id }, select: { status: true } })).status)
        .toBe(PURCHASE_REQUEST_STATUS.REJECTED);
      expect((await prisma.exchangeOffer.findMany({ where: { id: { in: rows.offers.map((row) => row.id) } }, select: { status: true } }))
        .every((row) => row.status === EXCHANGE_OFFER_STATUS.REJECTED)).toBe(true);
      expect(await prisma.notification.count({ where: { message: { contains: rows.listing.id } } })).toBe(5);
    },
  );

  it("TC-F03-03-01-03-6 [AC-F03-03-01-03] TC-08.1.3-6 [AC-08.1.3]: REJECTED lưu JSON tương đương vẫn gửi lại PENDING", async () => {
    const row = await fixture(LISTING_STATUS.REJECTED);
    await prisma.listing.update({ where: { id: row.id }, data: { specsJson: sameSpecs[2].stored }, select: { id: true } });
    const response = await edit(request(`/${row.id}`, "PATCH", { specsJson: sameSpecs[2].incoming }, cookie(ownerId)), context(row.id));
    expect(response.status).toBe(200);
    expect((await response.json()).data.status).toBe(LISTING_STATUS.PENDING);
  });

  async function pagedFixture(status: ListingStatus, count: number) {
    const user = await prisma.user.create({ data: { email: `tv3-page-${randomUUID()}@example.test`, fullName: "TV3 phân trang",
      passwordHash: "fixture-not-used-for-login", role: ROLES.SELLER, status: USER_STATUS.ACTIVE }, select: PUBLIC_USER_SELECT });
    userIds.push(user.id);
    if (count) await prisma.listing.createMany({ data: Array.from({ length: count }, (_, n) => ({
      ...input, title: `TV3 trang ${n}`, sellerId: user.id, status, createdAt: new Date(Date.UTC(2026, 0, n + 1)),
    })) });
    return user;
  }

  it.each([
    { action: "ẩn", status: LISTING_STATUS.ACTIVE },
    { action: "sửa", status: LISTING_STATUS.ACTIVE },
    { action: "bỏ ẩn", status: LISTING_STATUS.HIDDEN },
  ])("TC-F03-02-01-05-1 [AC-F03-02-01-05] TC-09.1.5-1 [AC-09.1.5]: $action tin cuối trang hai giữ bộ lọc", async ({ action, status }) => {
    const user = await pagedFixture(status, 21);
    const query = `?mine=true&status=${status}&page=2`;
    const { data: before }: { data: SellerListingsResult } = await (await list(request(query, "GET", undefined, cookie(user.id)))).json();
    expect(before.items).toHaveLength(1);
    const row = before.items[0];
    const response = action === "sửa"
      ? await edit(request(`/${row.id}`, "PATCH", { price: row.price + 1, expectedUpdatedAt: row.updatedAt }, cookie(user.id)), context(row.id))
      : await hide(request(`/${row.id}/hide`, "PATCH", { expectedUpdatedAt: row.updatedAt }, cookie(user.id)), context(row.id));
    expect(response.status).toBe(200);
    const { data: first }: { data: SellerListingsResult } = await (await list(request(`?mine=true&status=${status}`, "GET", undefined, cookie(user.id)))).json();
    expect(first.items).toHaveLength(20);
    expect(first.total).toBe(20);
    const guard = vi.spyOn(listingPageAuth, "requireListingPageUser").mockResolvedValue(user);
    vi.mocked(redirect).mockClear();
    try {
      await expect(SellerListingsPage({ searchParams: Promise.resolve({ status, page: "2" }) }))
        .rejects.toThrow(`TV3_REDIRECT:/seller/listings?status=${status}`);
      expect(redirect).toHaveBeenCalledExactlyOnceWith(`/seller/listings?status=${status}`);
    } finally { guard.mockRestore(); }
  });

  it.each([{ count: 0, page: "1" }, { count: 21, page: "2" }])(
    "TC-F03-02-01-05-2 [AC-F03-02-01-05] TC-09.1.5-2 [AC-09.1.5]: $count tin, trang $page hợp lệ không redirect", async ({ count, page }) => {
      const user = await pagedFixture(LISTING_STATUS.ACTIVE, count);
      const guard = vi.spyOn(listingPageAuth, "requireListingPageUser").mockResolvedValue(user);
      vi.mocked(redirect).mockClear();
      try {
        expect(await SellerListingsPage({ searchParams: Promise.resolve({ status: LISTING_STATUS.ACTIVE, page }) })).toBeTruthy();
        expect(redirect).not.toHaveBeenCalled();
      } finally { guard.mockRestore(); }
    },
  );
});

describe("V2 Listing Hardening (TV2 takeover TV3)", () => {
  it("chặn prototype key trong specsJson, > 25 keys, > 4096 bytes, mô tả > 5000, exchangePreference > 500 và Unicode ẩn", async () => {
    const tooManySpecs: Record<string, string> = {};
    for (let i = 0; i < 26; i++) tooManySpecs[`k${i}`] = "v";

    const invalidCases: Array<Record<string, unknown>> = [
      { ...input, specsJson: '{"constructor":"evil"}' },
      { ...input, specsJson: '{"__proto__":"evil"}' },
      { ...input, specsJson: JSON.stringify(tooManySpecs) },
      { ...input, specsJson: JSON.stringify({ big: "a".repeat(4100) }) },
      { ...input, description: "a".repeat(5001) },
      { ...input, allowExchange: true, exchangePreference: "a".repeat(501) },
      { ...input, title: "iPhone\u200B15 Pro Max" },
    ];
    for (const payload of invalidCases) {
      await expectError(await create(request("", "POST", payload, cookie(ownerId))), 400, "VALIDATION_ERROR");
    }
  });

  it("DELETE và PATCH /hide chấp nhận body 0-byte ReadableStream và chặn tràn INT32 page", async () => {
    await expectError(
      await list(request("?mine=true&page=100000000000&limit=20", "GET", undefined, cookie(ownerId))),
      400,
      "VALIDATION_ERROR",
    );

    const activeRow = await fixture(LISTING_STATUS.ACTIVE);
    const emptyHideReq = new NextRequest(`http://localhost:3000/api/listings/${activeRow.id}/hide`, {
      method: "PATCH",
      headers: { origin: "http://localhost:3000", cookie: cookie(ownerId), "content-type": "application/json" },
      body: new ReadableStream({ start(controller) { controller.close(); } }),
    });
    const hideRes = await hide(emptyHideReq, context(activeRow.id));
    expect(hideRes.status).toBe(200);

    const emptyDelReq = new NextRequest(`http://localhost:3000/api/listings/${activeRow.id}`, {
      method: "DELETE",
      headers: { origin: "http://localhost:3000", cookie: cookie(ownerId), "content-type": "application/json" },
      body: new ReadableStream({ start(controller) { controller.close(); } }),
    });
    const delRes = await remove(emptyDelReq, context(activeRow.id));
    expect(delRes.status).toBe(200);
  });

  it("vá bait-and-switch: sửa tin đang PENDING cũng từ chối PurchaseRequest và ExchangeOffer đang chờ", async () => {
    const pendingListing = await fixture(LISTING_STATUS.PENDING);
    const offeredListing = await prisma.listing.create({
      data: {
        ...input,
        title: `Tin doi V2 ${randomUUID().slice(0, 8)}`,
        sellerId: otherId,
        status: LISTING_STATUS.ACTIVE,
      },
      select: { id: true },
    });
    const pr = await prisma.purchaseRequest.create({
      data: { listingId: pendingListing.id, buyerId: otherId, offeredPrice: 100000, status: PURCHASE_REQUEST_STATUS.PENDING },
      select: { id: true },
    });
    const eo = await prisma.exchangeOffer.create({
      data: {
        targetListingId: pendingListing.id,
        offeredListingId: offeredListing.id,
        proposerId: otherId,
        receiverId: ownerId,
        cashTopUp: 0,
        status: EXCHANGE_OFFER_STATUS.PENDING,
      },
      select: { id: true },
    });
    const res = await edit(
      request(`/${pendingListing.id}`, "PATCH", { title: "Đã thay đổi sang máy khác hoàn toàn" }, cookie(ownerId)),
      context(pendingListing.id),
    );
    expect(res.status).toBe(200);
    expect((await prisma.purchaseRequest.findUniqueOrThrow({ where: { id: pr.id }, select: { status: true } })).status)
      .toBe(PURCHASE_REQUEST_STATUS.REJECTED);
    expect((await prisma.exchangeOffer.findUniqueOrThrow({ where: { id: eo.id }, select: { status: true } })).status)
      .toBe(EXCHANGE_OFFER_STATUS.REJECTED);
  });

  it("chống IDOR chiếm ảnh upload của người bán khác và dọn ảnh mồ côi quá hạn", async () => {
    const upRes = await upload(uploadRequest([imageSamples[0]], ownerId));
    expect(upRes.status).toBe(201);
    const { data: upData }: { data: { urls: string[] } } = await upRes.json();
    const victimUrl = upData.urls[0];
    uploadPaths.push(join(process.cwd(), "public", victimUrl.slice(1)));

    const hijackRes = await create(
      request("", "POST", { ...input, imagesJson: JSON.stringify([victimUrl]) }, cookie(otherId)),
    );
    await expectError(hijackRes, 403, "FORBIDDEN");

    const orphanName = `${randomUUID()}.jpg`;
    const orphanPath = join(process.cwd(), LISTING_UPLOAD_CONFIG.PUBLIC_DIR_RELATIVE, orphanName);
    await writeFile(orphanPath, imageSamples[0].bytes);
    const oldTime = new Date(Date.now() - 48 * 60 * 60 * 1000);
    await utimes(orphanPath, oldTime, oldTime);

    const removedCount = await cleanupOrphanListingImages(24 * 60 * 60 * 1000);
    expect(removedCount).toBeGreaterThanOrEqual(1);
    await expect(stat(orphanPath)).rejects.toThrow();
  });

  it("API relist (SOLD/REJECTED) và bump (cooldown 24h) hoạt động đúng quy tắc trạng thái", async () => {
    const activeRow = await fixture(LISTING_STATUS.ACTIVE);
    const soldRow = await fixture(LISTING_STATUS.SOLD);
    const rejectedRow = await fixture(LISTING_STATUS.REJECTED);

    // Không cho relist tin đang ACTIVE
    await expectError(
      await relist(request(`/${activeRow.id}/relist`, "POST", undefined, cookie(ownerId)), context(activeRow.id)),
      409,
      "CONFLICT",
    );

    // Relist từ SOLD và REJECTED thành công
    const relistSold = await relist(request(`/${soldRow.id}/relist`, "POST", undefined, cookie(ownerId)), context(soldRow.id));
    expect(relistSold.status).toBe(201);
    const relistRejected = await relist(request(`/${rejectedRow.id}/relist`, "POST", undefined, cookie(ownerId)), context(rejectedRow.id));
    expect(relistRejected.status).toBe(201);

    // Không cho bump tin không ACTIVE
    await expectError(
      await bump(request(`/${soldRow.id}/bump`, "POST", undefined, cookie(ownerId)), context(soldRow.id)),
      409,
      "CONFLICT",
    );

    // Trong vòng 24h -> chặn 429 RATE_LIMITED
    await expectError(
      await bump(request(`/${activeRow.id}/bump`, "POST", undefined, cookie(ownerId)), context(activeRow.id)),
      429,
      "RATE_LIMITED",
    );

    // Quá 24h -> đẩy tin thành công
    const pastTime = new Date(Date.now() - BUMP_COOLDOWN_MS - 60_000);
    await prisma.listing.update({ where: { id: activeRow.id }, data: { updatedAt: pastTime } });
    const bumpOk = await bump(request(`/${activeRow.id}/bump`, "POST", undefined, cookie(ownerId)), context(activeRow.id));
    expect(bumpOk.status).toBe(200);
    const bumpedBody: { data: SellerListing } = await bumpOk.json();
    expect(new Date(bumpedBody.data.updatedAt).getTime()).toBeGreaterThan(pastTime.getTime());
  });
});
