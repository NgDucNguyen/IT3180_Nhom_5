import { randomUUID } from "node:crypto";
import { readFile, readdir, unlink } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { AUTH_COOKIE_NAME, createSessionToken } from "@/lib/auth";
import { CONDITION, LISTING_STATUS, LISTING_STATUS_VALUES, LISTING_UPLOAD_CONFIG, ROLES, USER_STATUS, type ListingStatus } from "@/lib/constants";
import { POST as create, GET as list } from "@/app/api/listings/route";
import { PATCH as edit } from "@/app/api/listings/[id]/route";
import { PATCH as hide } from "@/app/api/listings/[id]/hide/route";
import { POST as upload } from "@/app/api/listings/upload/route";
import type { ListingInput, SellerListing, SellerListingsResult } from "@/features/listing/types";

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
  await Promise.all(uploadPaths.map((path) => unlink(path)));
  // Chỉ dọn fixture TV3; không đụng dữ liệu seed hoặc dữ liệu thành viên khác.
  await prisma.listing.deleteMany({ where: { sellerId: { in: userIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  if (catalogId) await prisma.category.delete({ where: { id: catalogId }, select: { id: true } });
  if (brandId) await prisma.brand.delete({ where: { id: brandId }, select: { id: true } });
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
  it("TC-F03-05-01-01-1 [AC-F03-05-01-01]: lưu JPEG, PNG, WebP bằng UUID theo thứ tự multipart", async () => {
    const urls = await uploadSamples();
    expect(urls).toHaveLength(imageSamples.length);
    for (const [index, { bytes, extension }] of imageSamples.entries()) {
      expect(urls[index]).toMatch(new RegExp(`\\.${extension}$`));
      expect(new Uint8Array(await readFile(join(process.cwd(), "public", urls[index].slice(1))))).toEqual(bytes);
    }
  });

  it("TC-F03-05-01-02-1 [AC-F03-05-01-02]: chặn multipart sai hoặc ảnh giả mà không ghi cả lô", async () => {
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

  it("TC-F03-05-01-02-2 [AC-F03-05-01-02]: chặn vượt giới hạn số ảnh hoặc kích thước", async () => {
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

  it("TC-F03-05-01-03-1 [AC-F03-05-01-03]: chặn khách, ADMIN và nguồn khác", async () => {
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
  ].map((images) => [images]))("TC-F03-05-01-04-1 [AC-F03-05-01-04]: từ chối gallery sai khi POST/PATCH %j", async (images) => {
    const listing = await fixture();
    const imagesJson = JSON.stringify(images);
    await expectError(await create(request("", "POST", { ...input, imagesJson }, cookie(ownerId))), 400, "VALIDATION_ERROR");
    await expectError(await edit(request(`/${listing.id}`, "PATCH", { imagesJson }, cookie(ownerId)), context(listing.id)),
      400, "VALIDATION_ERROR");
  });

  it("TC-F03-05-01-04-2 [AC-F03-05-01-04]: vẫn sửa được nội dung tin cũ với ảnh ngoài giữ nguyên", async () => {
    const listing = await fixture();
    const imagesJson = '["https://example.test/legacy.jpg"]';
    await prisma.listing.update({ where: { id: listing.id }, data: { imagesJson }, select: { id: true } });
    const title = "Tiêu đề mới cho tin cũ";
    const result = await edit(request(`/${listing.id}`, "PATCH", { title, imagesJson }, cookie(ownerId)), context(listing.id));
    expect(result.status).toBe(200);
    expect((await result.json()).data).toMatchObject({ title, imagesJson });
  });

  it.each([LISTING_STATUS.ACTIVE, LISTING_STATUS.HIDDEN])(
    "TC-F03-05-01-05-1 [AC-F03-05-01-05]: tạo tin nhiều ảnh, đổi ảnh bìa và gỡ ảnh của tin %s",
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
  it("TC-F03-01-01-01-1 [AC-F03-01-01-01]: tạo tin hợp lệ trả 201/PENDING, trim dữ liệu và không lộ mật khẩu", async () => {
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

  it("TC-F03-01-01-01-2 [AC-F03-01-01-01]: không nhận sellerId/status do client tự gán", async () => {
    const response = await create(request("", "POST", { ...input, sellerId: otherId, status: LISTING_STATUS.ACTIVE }, cookie(ownerId)));
    expect(response.status).toBe(201);
    expect((await response.json()).data).toMatchObject({ sellerId: ownerId, status: LISTING_STATUS.PENDING });
  });

  it("TC-F03-01-01-01-3 [AC-F03-01-01-01]: hỗ trợ trường tùy chọn bỏ trống và xóa ghi chú khi không nhận trao đổi", async () => {
    const { brandId: _brand, specsJson: _specs, imagesJson: _images, ...required } = input;
    const response = await create(request("", "POST", { ...required, allowExchange: false }, cookie(ownerId)));
    expect(response.status).toBe(201);
    expect((await response.json()).data).toMatchObject({ brandId: null, specsJson: null, imagesJson: null,
      allowExchange: false, exchangePreference: null });
  });

  it.each([0, -1, 0.5, 2_147_483_648, "8500000", null])("TC-F03-01-01-02-1 [AC-F03-01-01-02]: giá không hợp lệ %j trả 400", async (price) => {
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
  ])("TC-F03-01-01-02-2 [AC-F03-01-01-02]: chặn dữ liệu sai và tham chiếu catalog sai: %j", async (changes) => {
    const before = await prisma.listing.count({ where: { sellerId: ownerId } });
    await expectError(await create(request("", "POST", { ...input, ...changes }, cookie(ownerId))), 400, "VALIDATION_ERROR");
    expect(await prisma.listing.count({ where: { sellerId: ownerId } })).toBe(before);
  });

  it.each([null, [], "payload"])("TC-F03-01-01-02-3 [AC-F03-01-01-02]: chặn body không phải object: %j", async (body) => {
    await expectError(await create(request("", "POST", body, cookie(ownerId))), 400, "VALIDATION_ERROR");
  });

  it("TC-F03-01-01-02-4 [AC-F03-01-01-02]: JSON hỏng trả 400", async () => {
    const bad = new NextRequest("http://localhost:3000/api/listings", {
      method: "POST", headers: { Cookie: cookie(ownerId), "Content-Type": "application/json" }, body: "{",
    });
    await expectError(await create(bad), 400, "VALIDATION_ERROR");
  });
});

describe.sequential("F03 — Phiên và quyền sở hữu", () => {
  it("TC-F03-02-01-02-1 [AC-F03-02-01-02]: guest hoặc phiên hỏng không được tạo/xem/sửa/ẩn tin", async () => {
    const row = await fixture();
    for (const session of [undefined, `${AUTH_COOKIE_NAME}=invalid-token`]) {
      await expectError(await create(request("", "POST", input, session)), 401, "UNAUTHENTICATED");
      await expectError(await list(request("?mine=true", "GET", undefined, session)), 401, "UNAUTHENTICATED");
      await expectError(await edit(request(`/${row.id}`, "PATCH", { price: 1 }, session), context(row.id)), 401, "UNAUTHENTICATED");
      await expectError(await hide(request(`/${row.id}/hide`, "PATCH", undefined, session), context(row.id)), 401, "UNAUTHENTICATED");
    }
  });

  it("TC-F03-02-01-02-2 [AC-F03-02-01-02]: sellerId trên query không thể đọc tin riêng của người khác", async () => {
    await expectError(await list(request(`?mine=true&sellerId=${otherId}`, "GET", undefined, cookie(ownerId))), 403, "FORBIDDEN");
  });

  it.each([LISTING_STATUS.ACTIVE, LISTING_STATUS.HIDDEN])("TC-F03-03-01-02-2 [AC-F03-03-01-02]: người khác không thể sửa tin %s", async (status) => {
    const row = await fixture(status);
    await expectError(await edit(request(`/${row.id}`, "PATCH", { price: 1 }, cookie(otherId)), context(row.id)), 403, "FORBIDDEN");
    expect(await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { price: true, status: true } }))
      .toEqual({ price: input.price, status });
  });

  it.each([LISTING_STATUS.ACTIVE, LISTING_STATUS.HIDDEN])("TC-F03-04-01-02-2 [AC-F03-04-01-02]: người khác không thể ẩn tin %s", async (status) => {
    const row = await fixture(status);
    await expectError(await hide(request(`/${row.id}/hide`, "PATCH", undefined, cookie(otherId)), context(row.id)), 403, "FORBIDDEN");
    expect(await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { price: true, status: true } }))
      .toEqual({ price: input.price, status });
  });

  it("TC-F03-02-01-02-3 [AC-F03-02-01-02]: phiên đã cấp của tài khoản bị khóa bị chặn", async () => {
    const session = cookie(otherId);
    await prisma.user.update({ where: { id: otherId }, data: { status: USER_STATUS.LOCKED }, select: { id: true } });
    try {
      await expectError(await create(request("", "POST", input, session)), 403, "FORBIDDEN");
      await expectError(await list(request("?mine=true", "GET", undefined, session)), 403, "FORBIDDEN");
    } finally {
      await prisma.user.update({ where: { id: otherId }, data: { status: USER_STATUS.ACTIVE }, select: { id: true } });
    }
  });

  it("TC-F03-01-01-03-1 [AC-F03-01-01-03]: chặn request ghi từ origin khác", async () => {
    const row = await fixture();
    const headers = { Origin: "https://foreign.example", "sec-fetch-site": "cross-site" };
    await expectError(await create(request("", "POST", input, cookie(ownerId), headers)), 403, "FORBIDDEN");
    await expectError(await edit(request(`/${row.id}`, "PATCH", { price: 1 }, cookie(ownerId), headers), context(row.id)), 403, "FORBIDDEN");
    await expectError(await hide(request(`/${row.id}/hide`, "PATCH", undefined, cookie(ownerId), headers), context(row.id)), 403, "FORBIDDEN");
  });

  it("TC-F03-03-01-04-2 [AC-F03-03-01-04]: tin không tồn tại trả 404", async () => {
    const id = `missing-${suffix}`;
    await expectError(await edit(request(`/${id}`, "PATCH", { price: 1 }, cookie(ownerId)), context(id)), 404, "NOT_FOUND");
    await expectError(await hide(request(`/${id}/hide`, "PATCH", undefined, cookie(ownerId)), context(id)), 404, "NOT_FOUND");
  });
});

describe.sequential("F03 / UC-F03-02 — Danh sách tin của tôi", () => {
  it("TC-F03-02-01-01-1 [AC-F03-02-01-01]: trả đủ bảy trạng thái, chỉ tin của phiên, mới nhất trước", async () => {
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

  it("TC-F03-02-01-01-2 [AC-F03-02-01-01]: phân trang không trùng kết quả và lọc đúng trạng thái", async () => {
    const page1: { data: SellerListingsResult } = await (await list(request("?mine=true&limit=2", "GET", undefined, cookie(listOwnerId)))).json();
    const page2: { data: SellerListingsResult } = await (await list(request("?mine=true&limit=2&page=2", "GET", undefined, cookie(listOwnerId)))).json();
    expect(page1.data.items).toHaveLength(2);
    expect(page2.data).toMatchObject({ page: 2, limit: 2, total: 7 });
    expect(page2.data.items.every((item) => !page1.data.items.some((first) => first.id === item.id))).toBe(true);
    const filtered = await list(request(`?mine=true&status=${LISTING_STATUS.PENDING}`, "GET", undefined, cookie(listOwnerId)));
    expect((await filtered.json()).data).toMatchObject({ total: 1, items: [{ status: LISTING_STATUS.PENDING }] });
  });

  it("TC-F03-02-01-03-1 [AC-F03-02-01-03]: chuẩn hóa phân trang sai và giới hạn limit 100", async () => {
    const response = await list(request("?mine=true&page=-1&limit=1000", "GET", undefined, cookie(listOwnerId)));
    expect((await response.json()).data).toMatchObject({ page: 1, limit: 100 });
    const fractional = await list(request("?mine=true&page=0.5&limit=0.5", "GET", undefined, cookie(listOwnerId)));
    expect((await fractional.json()).data).toMatchObject({ page: 1, limit: 1 });
  });

  it.each(["", "?mine=false", "?mine=true&status=INVALID", "?mine=true&page=1e30"])("TC-F03-02-01-03-2 [AC-F03-02-01-03]: query sai trả 400: %s", async (query) => {
    await expectError(await list(request(query, "GET", undefined, cookie(ownerId))), 400, "VALIDATION_ERROR");
  });

  it("TC-F03-02-01-01-3 [AC-F03-02-01-01]: user chưa có tin trả danh sách rỗng", async () => {
    const response = await list(request("?mine=true", "GET", undefined, cookie(otherId)));
    expect((await response.json()).data).toMatchObject({ items: [], total: 0, page: 1, limit: 20 });
  });
});

describe.sequential("F03 / UC-F03-03 — Sửa tin và trạng thái duyệt", () => {
  it.each([LISTING_STATUS.ACTIVE, LISTING_STATUS.REJECTED])("TC-F03-03-01-01-1 [AC-F03-03-01-01]: sửa nội dung %s đưa về PENDING", async (status) => {
    const row = await fixture(status);
    const response = await edit(request(`/${row.id}`, "PATCH", { title: "Tiêu đề đã cập nhật" }, cookie(ownerId)), context(row.id));
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({ title: "Tiêu đề đã cập nhật", price: input.price,
      sellerId: ownerId, status: LISTING_STATUS.PENDING });
    expect((await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { status: true } })).status).toBe(LISTING_STATUS.PENDING);
  });

  it.each([{ title: "Tiêu đề tin ẩn đã sửa" }, { price: 9_000_000 }])(
    "TC-F03-03-01-01-2 [AC-F03-03-01-01]: sửa nội dung HIDDEN chuyển về PENDING: %j", async (changes) => {
      const row = await fixture(LISTING_STATUS.HIDDEN);
      const response = await edit(request(`/${row.id}`, "PATCH", changes, cookie(ownerId)), context(row.id));
      expect(response.status).toBe(200);
      expect((await response.json()).data).toMatchObject({ ...changes, sellerId: ownerId, status: LISTING_STATUS.PENDING });
      expect(await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { status: true, title: true, price: true } }))
        .toMatchObject({ ...changes, status: LISTING_STATUS.PENDING });
    },
  );

  it("TC-F03-03-01-01-3 [AC-F03-03-01-01]: chặn lách duyệt qua ẩn, sửa rồi bỏ ẩn", async () => {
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

  it("TC-F03-03-01-03-1 [AC-F03-03-01-03]: sửa từng phần tin PENDING giữ trạng thái và các trường không gửi", async () => {
    const row = await fixture(LISTING_STATUS.PENDING);
    const response = await edit(request(`/${row.id}`, "PATCH", { price: 9_000_000, brandId: null }, cookie(ownerId)), context(row.id));
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({ price: 9_000_000, brandId: null, title: input.title, status: LISTING_STATUS.PENDING });
  });

  it("TC-F03-03-01-03-2 [AC-F03-03-01-03]: tắt nhận trao đổi xóa ghi chú, không tự đổi sellerId/status", async () => {
    const row = await fixture(LISTING_STATUS.PENDING);
    const response = await edit(request(`/${row.id}`, "PATCH", { allowExchange: false, sellerId: otherId,
      status: LISTING_STATUS.ACTIVE }, cookie(ownerId)), context(row.id));
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({ allowExchange: false, exchangePreference: null,
      sellerId: ownerId, status: LISTING_STATUS.PENDING });
  });

  it.each([LISTING_STATUS.ACTIVE, LISTING_STATUS.HIDDEN])("TC-F03-03-01-03-3 [AC-F03-03-01-03]: lưu không đổi nội dung %s không gửi duyệt lại", async (status) => {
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

  it.each([LISTING_STATUS.IN_TRANSACTION, LISTING_STATUS.SOLD, LISTING_STATUS.EXCHANGED])("TC-F03-03-01-02-1 [AC-F03-03-01-02]: chặn sửa trạng thái %s", async (status) => {
    const row = await fixture(status);
    await expectError(await edit(request(`/${row.id}`, "PATCH", { price: 1 }, cookie(ownerId)), context(row.id)), 409, "CONFLICT");
    expect(await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { price: true, status: true } }))
      .toEqual({ price: input.price, status });
  });

  it.each([{}, { status: LISTING_STATUS.ACTIVE }, { price: 0 }, { categoryId: "missing" }, { imagesJson: "{" }]
    .flatMap((body) => [LISTING_STATUS.ACTIVE, LISTING_STATUS.HIDDEN].map((status) => ({ body, status }))))(
    "TC-F03-03-01-04-1 [AC-F03-03-01-04]: patch sai không ghi thay đổi $status: $body", async ({ body, status }) => {
      const row = await fixture(status);
      await expectError(await edit(request(`/${row.id}`, "PATCH", body, cookie(ownerId)), context(row.id)), 400, "VALIDATION_ERROR");
      expect(await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { status: true, title: true, price: true } }))
        .toEqual({ status, title: input.title, price: input.price });
    },
  );
});

describe.sequential("F03 / UC-F03-04 — Ẩn/Bỏ ẩn tin", () => {
  it("TC-F03-04-01-01-1 [AC-F03-04-01-01]: ẩn ACTIVE thành HIDDEN và bỏ ẩn thành ACTIVE", async () => {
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
    "TC-F03-04-01-02-1 [AC-F03-04-01-02]: chặn ẩn tin %s bằng lỗi chuyển trạng thái 409", async (status) => {
      const row = await fixture(status);
      await expectError(await hide(request(`/${row.id}/hide`, "PATCH", undefined, cookie(ownerId)), context(row.id)), 409, "CONFLICT");
      expect((await prisma.listing.findUniqueOrThrow({ where: { id: row.id }, select: { status: true } })).status).toBe(status);
    },
  );
});
