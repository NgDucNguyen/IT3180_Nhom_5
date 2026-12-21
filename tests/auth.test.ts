import { randomUUID, createHmac } from "node:crypto";
import { access, readdir, unlink } from "node:fs/promises";
import { join } from "node:path";
import { Prisma } from "@prisma/client";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthRateLimiter, authRateLimiter } from "@/features/auth/rate-limit";
import * as bcrypt from "bcryptjs";
import { compare, hash } from "bcryptjs";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { POST as logoutAll } from "@/app/api/auth/logout-all/route";
import { POST as uploadMedia } from "@/app/api/auth/me/media/route";
import { GET as serveMedia } from "@/app/api/auth/media/[filename]/route";
import { PATCH as changePassword } from "@/app/api/auth/password/route";
import { GET as me, PATCH as updateProfile } from "@/app/api/auth/me/route";
import { AUTH_COOKIE_NAME, createSessionToken, verifySessionToken, requireAdmin, assertAuthConfigured } from "@/lib/auth";
import { CONDITION, LISTING_STATUS, ROLES, TRANSACTION_STATUS, TRANSACTION_TYPE, USER_STATUS } from "@/lib/constants";
import { getProfileStats } from "@/features/auth/profile-stats";
import { readAuthInput, assertSameOrigin } from "@/features/auth/validation";
import { readProfileUpdate } from "@/features/auth/profile-validation";
import { resolveAuthRedirect } from "@/features/auth/redirect";

vi.mock("bcryptjs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("bcryptjs")>();
  return { ...actual, compare: vi.fn(actual.compare) };
});

const email = `tv1-${randomUUID()}@example.test`;
const password = "MatKhau123!";
const previousSecret = process.env.JWT_SECRET;
const createdIds: string[] = [];
let userId: string;
let cookie: string;

function request(path: string, body?: unknown, session?: string) {
  return new NextRequest(`http://localhost:3000/api/auth/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json", ...(session ? { Cookie: session } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

beforeAll(() => { process.env.JWT_SECRET = randomUUID() + randomUUID(); });
beforeEach(() => { authRateLimiter.clear(); vi.clearAllMocks(); });

describe("TV1-10 - upload hồ sơ trên SQLite thật", () => {
  const directory = join(process.cwd(), "public", "uploads", "profiles");
  const uploaded = new Set<string>();
  const png = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==", "base64"));
  async function account() {
    const user = await prisma.user.create({ data: { email: `media-${randomUUID()}@example.test`, fullName: "Kiểm thử ảnh", passwordHash: "fixture" }, select: { id: true } });
    createdIds.push(user.id);
    return user.id;
  }
  function upload(id: string | null, bytes = png, type = "image/png", kind = "avatar", origin = "http://localhost:3000") {
    const form = new FormData();
    form.set("kind", kind);
    form.set("file", new File([bytes], "fixture.png", { type }));
    return uploadMedia(new NextRequest("http://localhost:3000/api/auth/me/media", { method: "POST", body: form,
      headers: { Origin: origin, ...(id ? { Cookie: `${AUTH_COOKIE_NAME}=${createSessionToken(id)}` } : {}) } }));
  }
  async function track(response: Response) {
    expect(response.status).toBe(201);
    const { data } = await response.json();
    uploaded.add(data.url);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(data.url).toMatch(/^\/api\/auth\/media\/(?:avatar|cover)-/);
    expect(data.user).not.toHaveProperty("passwordHash");
    expect(data.user).not.toHaveProperty("tokenVersion");
    return data as { url: string; user: { avatarUrl: string | null; coverUrl: string | null } };
  }
  afterAll(async () => {
    for (const url of uploaded) await unlink(join(directory, url.split("/").pop()!)).catch(() => {});
  });

  it("TC-03-V2-01: upload PNG/JPEG/WebP, thay ảnh dọn file cũ và giữ ảnh khác còn được tham chiếu", async () => {
    const id = await account();
    const first = await track(await upload(id));
    await expect(access(join(directory, first.url.split("/").pop()!))).resolves.toBeUndefined();
    const second = await track(await upload(id));
    await expect(access(join(directory, first.url.split("/").pop()!))).rejects.toThrow();
    expect(second.user.avatarUrl).toBe(second.url);
    const other = await account();
    await prisma.user.update({ where: { id: other }, data: { avatarUrl: second.url } });
    await track(await upload(id, new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), "image/jpeg"));
    await expect(access(join(directory, second.url.split("/").pop()!))).resolves.toBeUndefined();
    const cover = await track(await upload(id, Uint8Array.from(Buffer.from("RIFF0000WEBP0000")), "image/webp", "cover"));
    expect(cover.user.coverUrl).toBe(cover.url);
    expect(cover.user.avatarUrl).not.toBeNull();
  });

  function getMedia(filename: string) {
    return serveMedia(new Request("http://localhost:3000/api/auth/media/" + encodeURIComponent(filename)), {
      params: Promise.resolve({ filename }),
    });
  }

  it("TV1 media GET: trả đúng bytes, MIME và security headers cho ảnh vừa upload", async () => {
    const id = await account();
    for (const [kind, bytes, mime] of [
      ["cover", png, "image/png"],
      ["avatar", new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), "image/jpeg"],
      ["cover", Uint8Array.from(Buffer.from("RIFF0000WEBP0000")), "image/webp"],
    ] as const) {
      const { url } = await track(await upload(id, bytes, mime, kind));
      const response = await getMedia(url.split("/").pop()!);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe(mime);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(response.headers.get("x-content-type-options")).toBe("nosniff");
      expect(response.headers.get("content-security-policy")).toContain("sandbox");
      expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
    }
  });

  it("TV1 media GET: tương thích ảnh cũ và dọn file theo cả hai dạng URL", async () => {
    const id = await account();
    const other = await account();
    const first = await track(await upload(id));
    const filename = first.url.split("/").pop()!;
    const legacyUrl = `/uploads/profiles/${filename}`;
    // Mô phỏng dữ liệu được lưu bởi phiên bản V2 trước bản sửa lỗi.
    await prisma.user.update({ where: { id }, data: { avatarUrl: legacyUrl } });
    await prisma.user.update({ where: { id: other }, data: { coverUrl: first.url } });
    expect((await getMedia(filename)).status).toBe(200);
    await track(await upload(id));
    await expect(access(join(directory, filename))).resolves.toBeUndefined();
    await track(await upload(other, png, "image/png", "cover"));
    expect((await getMedia(filename)).status).toBe(404);
  });

  it("TV1 media GET: 404 cho tên sai, file không tồn tại và ảnh cũ đã dọn", async () => {
    const id = await account();
    const first = await track(await upload(id));
    await track(await upload(id));
    for (const filename of [
      first.url.split("/").pop()!, `cover-${randomUUID()}.png`,
      "../.env", "avatar-test.svg", `avatar-${randomUUID()}.html`,
      `../profiles/avatar-${randomUUID()}.png`,
    ]) {
      const response = await getMedia(filename);
      expect(response.status).toBe(404);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect((await response.json()).error.code).toBe("NOT_FOUND");
    }
  });

  it("TC-03-V2-02: chặn Guest, CSRF, LOCKED, sai MIME/magic/kind, file rỗng và quá 5 MB", async () => {
    const id = await account();
    expect((await upload(null)).status).toBe(401);
    expect((await upload(id, png, "image/png", "avatar", "https://other.example")).status).toBe(403);
    for (const [bytes, type, kind] of [
      [new Uint8Array(), "image/png", "avatar"], [new Uint8Array([1, 2, 3]), "image/png", "avatar"],
      [png, "image/jpeg", "avatar"], [png, "image/png", "invalid"],
      [new Uint8Array(5 * 1024 * 1024 + 1), "image/png", "avatar"],
      [new Uint8Array(6 * 1024 * 1024), "image/png", "avatar"],
    ] as const) {
      const response = await upload(id, bytes, type, kind);
      expect(response.status).toBe(400);
      expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
    }
    await prisma.user.update({ where: { id }, data: { status: USER_STATUS.LOCKED } });
    expect((await upload(id)).status).toBe(403);
    expect((await prisma.user.findUniqueOrThrow({ where: { id }, select: { avatarUrl: true } })).avatarUrl).toBeNull();
  });

  it("TC-03-V2-03: lỗi DB và P2025 dọn file mới, giữ ảnh đã lưu trước đó", async () => {
    const id = await account();
    const first = await track(await upload(id));
    const before = (await readdir(directory)).sort();
    for (const failure of [new Error("TV1 upload DB failure"), new Prisma.PrismaClientKnownRequestError("Locked", { code: "P2025", clientVersion: "test" })]) {
      const originalUpdate = prisma.user.update;
      prisma.user.update = vi.fn().mockRejectedValueOnce(failure);
      try { expect((await upload(id)).status).toBe(failure instanceof Prisma.PrismaClientKnownRequestError ? 403 : 500); }
      finally { prisma.user.update = originalUpdate; }
      expect((await readdir(directory)).sort()).toEqual(before);
      expect((await prisma.user.findUniqueOrThrow({ where: { id }, select: { avatarUrl: true } })).avatarUrl).toBe(first.url);
    }
  });
});

describe("TV1 V2 - thu hồi phiên", () => {
  it("TC-02-V2-04: login thành công reset hạn mức, register lần thứ sáu trả 429", async () => {
    const account = await prisma.user.create({ data: { email: `security-${randomUUID()}@example.test`, fullName: "Kiểm thử hạn mức", passwordHash: await hash(password, 10) }, select: { id: true, email: true } });
    createdIds.push(account.id);
    for (let i = 0; i < 9; i++) expect((await login(request("login", { email: account.email, password: "wrong" }))).status).toBe(401);
    expect((await login(request("login", { email: account.email, password }))).status).toBe(200);
    for (let i = 0; i < 9; i++) expect((await login(request("login", { email: account.email, password: "wrong" }))).status).toBe(401);
    for (let i = 0; i < 5; i++) {
      const response = await register(request("register", { email: `quota-${randomUUID()}@example.test`, password, fullName: "Kiểm thử đăng ký" }));
      expect(response.status).toBe(201);
      createdIds.push((await response.json()).data.id);
    }
    const blocked = await register(request("register", { email: `blocked-${randomUUID()}@example.test`, password, fullName: "Bị giới hạn" }));
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error.code).toBe("RATE_LIMITED");
  });

  it("TC-02-V2-05: logout-all chỉ tăng phiên bản của chủ phiên, chặn LOCKED và JWT cũ", async () => {
    const rows = await Promise.all(["owner", "other"].map(name => prisma.user.create({ data: {
      email: `isolation-${name}-${randomUUID()}@example.test`, fullName: name, passwordHash: "fixture",
    }, select: { id: true } })));
    createdIds.push(...rows.map(row => row.id));
    const [owner, other] = rows;
    const oldCookie = `${AUTH_COOKIE_NAME}=${createSessionToken(owner.id)}`;
    expect((await logoutAll(new NextRequest("http://localhost:3000/api/auth/logout-all", { method: "POST", headers: { Cookie: oldCookie } }))).status).toBe(200);
    expect((await me(request("me", undefined, oldCookie))).status).toBe(401);
    expect((await me(request("me", undefined, `${AUTH_COOKIE_NAME}=${createSessionToken(other.id)}`))).status).toBe(200);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: other.id }, select: { tokenVersion: true } })).tokenVersion).toBe(0);
    await prisma.user.update({ where: { id: other.id }, data: { status: USER_STATUS.LOCKED } });
    expect((await logoutAll(new NextRequest("http://localhost:3000/api/auth/logout-all", { method: "POST", headers: { Cookie: `${AUTH_COOKIE_NAME}=${createSessionToken(other.id)}` } }))).status).toBe(403);
  });

  it("TC-01-V2-03: 8 điểm mã Unicode hợp lệ; đăng ký qua Referer lạ bị chặn trước khi ghi", async () => {
    await expect(readAuthInput(request("register", { email, password: "😀".repeat(8), fullName: "Hợp lệ" }), true)).resolves.toMatchObject({ password: "😀".repeat(8) });
    const response = await register(new Request("http://localhost:3000/api/auth/register", {
      method: "POST", headers: { Referer: "https://other.example/register" },
      body: JSON.stringify({ email: `csrf-${randomUUID()}@example.test`, password, fullName: "Hợp lệ" }),
    }));
    expect(response.status).toBe(403);
    expect((await response.json()).error.code).toBe("FORBIDDEN");
  });
  it("TV1-08: logout-all thu hồi mọi phiên, giữ tài khoản khác và chặn Guest/CSRF", async () => {
    const account = await prisma.user.create({ data: { email: `logout-all-${randomUUID()}@example.test`, fullName: "Đăng xuất tất cả", passwordHash: "fixture" }, select: { id: true } });
    createdIds.push(account.id);
    const session = `${AUTH_COOKIE_NAME}=${createSessionToken(account.id)}`;
    const forbidden = await logoutAll(new NextRequest("http://localhost:3000/api/auth/logout-all", { method: "POST", headers: { Cookie: session, Origin: "https://other.example" } }));
    expect(forbidden.status).toBe(403);
    const response = await logoutAll(new NextRequest("http://localhost:3000/api/auth/logout-all", { method: "POST", headers: { Cookie: session } }));
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect((await me(request("me", undefined, session))).status).toBe(401);
    expect((await logoutAll(request("logout-all"))).status).toBe(401);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: account.id }, select: { tokenVersion: true } })).tokenVersion).toBe(1);
  });
  it("TV1-07: next nội bộ giữ bộ lọc, ADMIN về admin, link ngoài hoặc mã hóa độc hại về khám phá", () => {
    expect(resolveAuthRedirect("/notifications?unreadOnly=true")).toBe("/notifications?unreadOnly=true");
    expect(resolveAuthRedirect("/profile", ROLES.ADMIN)).toBe("/admin");
    for (const next of [null, "https://other.example", "//other.example", "/\\other.example", "/%5cother.example", "/%2f%2fother.example", "/login", "/a/..//other.example"]) {
      expect(resolveAuthRedirect(next)).toBe("/listings");
    }
  });
  it("TV1-04: chặn Unicode vô hình, mật khẩu 4 emoji, Referer lạ và same-site thiếu Origin", async () => {
    for (const char of ["\u200b", "\u202e", "\0"]) {
      await expect(readAuthInput(request("register", { email, password, fullName: `Tên${char}` }), true)).rejects.toThrow();
      for (const key of ["fullName", "city"]) {
        await expect(readProfileUpdate(request("me", { [key]: `Tên${char}` }))).rejects.toThrow();
      }
    }
    await expect(readAuthInput(request("register", { email, password: "😀😀😀😀", fullName: "Hợp lệ" }), true)).rejects.toThrow();
    await expect(readAuthInput(request("register", { email, password, fullName: "Hợp lệ", phone: null }), true)).resolves.toMatchObject({ phone: null });
    const badHeaders: Record<string, string>[] = [{ Referer: "https://other.example/page" }, { "Sec-Fetch-Site": "same-site" }, { Referer: "invalid" }];
    for (const headers of badHeaders) {
      expect(() => assertSameOrigin(new Request("http://localhost:3000/api/auth/login", { headers }))).toThrow();
    }
    expect(() => assertSameOrigin(new Request("http://localhost:3000/api/auth/login", {
      headers: { Referer: "http://localhost:3000/login", "Sec-Fetch-Site": "same-origin" },
    }))).not.toThrow();
  });
  it("TV1-03: sliding window chặn theo IP hoặc email, hết cửa sổ và reset cho phép lại", async () => {
    const limiter = new AuthRateLimiter();
    for (let i = 0; i < 10; i++) limiter.check("login", "ip-a", "a@test.vn", i);
    expect(() => limiter.check("login", "ip-b", "a@test.vn", 10)).toThrow("Quá nhiều");
    expect(() => limiter.check("login", "ip-a", "b@test.vn", 10)).toThrow("Quá nhiều");
    expect(() => limiter.check("login", "ip-a", "a@test.vn", 300_010)).not.toThrow();
    const reset = limiter.check("register", "ip-a", "b@test.vn", 0);
    reset();
    for (let i = 0; i < 5; i++) limiter.check("register", "ip-a", "b@test.vn", i);
    expect(() => limiter.check("register", "ip-a", "b@test.vn", 6)).toThrow("Quá nhiều");
    const missing = `rate-${randomUUID()}@example.test`;
    for (let i = 0; i < 10; i++) expect((await login(request("login", { email: missing, password }))).status).toBe(401);
    const blocked = await login(request("login", { email: missing, password }));
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error.code).toBe("RATE_LIMITED");
  });
  it("TV1-02: chặn secret mẫu ngoài test và chạy bcrypt khi email không tồn tại", async () => {
    const original = process.env.JWT_SECRET;
    try {
      vi.stubEnv("NODE_ENV", "production");
      process.env.JWT_SECRET = "change-me-local-dev-secret-at-least-32-bytes";
      expect(() => assertAuthConfigured()).toThrow("giá trị mẫu");
    } finally { vi.unstubAllEnvs(); process.env.JWT_SECRET = original; }
    const spy = vi.spyOn(bcrypt, "compare");
    try {
      const response = await login(request("login", { email: `missing-${randomUUID()}@example.test`, password }));
      expect(response.status).toBe(401);
      expect(spy).toHaveBeenCalledWith(password, expect.stringMatching(/^\$2[aby]\$10\$/));
    } finally { spy.mockRestore(); }
  });
  it("TV1-01: đổi mật khẩu thu hồi phiên khác và đăng nhập lại dùng phiên bản mới", async () => {
    const account = await prisma.user.create({ data: {
      email: `revoke-${randomUUID()}@example.test`, fullName: "Thu hồi phiên",
      passwordHash: await hash(password, 10),
    }, select: { id: true, email: true } });
    createdIds.push(account.id);
    const oldCookie = `${AUTH_COOKIE_NAME}=${createSessionToken(account.id)}`;
    const response = await changePassword(new NextRequest("http://localhost:3000/api/auth/password", {
      method: "PATCH", headers: { Cookie: oldCookie, Origin: "http://localhost:3000" },
      body: JSON.stringify({ currentPassword: password, newPassword: "NewPassword123!", confirmPassword: "NewPassword123!" }),
    }));
    expect(response.status).toBe(200);
    expect((await me(request("me", undefined, oldCookie))).status).toBe(401);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: account.id }, select: { tokenVersion: true } })).tokenVersion).toBe(1);
    const fresh = await login(request("login", { email: account.email, password: "NewPassword123!" }));
    expect(fresh.status).toBe(200);
    expect((await fresh.clone().json()).data).not.toHaveProperty("tokenVersion");
    const freshCookie = fresh.headers.get("set-cookie")!.split(";")[0];
    expect((await me(request("me", undefined, freshCookie))).status).toBe(200);
  });
});
afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: { in: createdIds } } });
  if (previousSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = previousSecret;
});

describe("Thống kê hồ sơ cá nhân", () => {
  it("đếm tin đang bán và giao dịch đã hoàn tất của đúng tài khoản", async () => {
    const suffix = randomUUID();
    const [owner, other] = await Promise.all(["owner", "other"].map((name) =>
      prisma.user.create({
        data: { email: `${name}-${suffix}@example.test`, fullName: name, passwordHash: "fixture-hash" },
        select: { id: true },
      }),
    ));
    createdIds.push(owner.id, other.id);
    const category = await prisma.category.create({
      data: { name: "Thiết bị kiểm thử", slug: suffix },
      select: { id: true },
    });

    try {
      const listingData = {
        categoryId: category.id, title: "Thiết bị kiểm thử", description: "Thống kê hồ sơ",
        price: 1000, condition: CONDITION.GOOD,
      };
      const [ownerListing, otherListing] = await prisma.$transaction([
        prisma.listing.create({
          data: { ...listingData, sellerId: owner.id, status: LISTING_STATUS.ACTIVE },
          select: { id: true },
        }),
        prisma.listing.create({
          data: { ...listingData, sellerId: other.id, status: LISTING_STATUS.ACTIVE },
          select: { id: true },
        }),
        prisma.listing.create({
          data: { ...listingData, sellerId: owner.id, status: LISTING_STATUS.HIDDEN },
          select: { id: true },
        }),
      ]);
      await prisma.transaction.createMany({
        data: [
          { listingId: otherListing.id, buyerId: owner.id, sellerId: other.id,
            type: TRANSACTION_TYPE.PURCHASE, status: TRANSACTION_STATUS.COMPLETED },
          { listingId: ownerListing.id, buyerId: other.id, sellerId: owner.id,
            type: TRANSACTION_TYPE.PURCHASE, status: TRANSACTION_STATUS.COMPLETED },
          { listingId: ownerListing.id, buyerId: other.id, sellerId: owner.id,
            type: TRANSACTION_TYPE.PURCHASE, status: TRANSACTION_STATUS.COMPLETED },
          { listingId: otherListing.id, buyerId: owner.id, sellerId: other.id,
            type: TRANSACTION_TYPE.PURCHASE, status: TRANSACTION_STATUS.IN_PROGRESS },
          { listingId: otherListing.id, buyerId: owner.id, sellerId: other.id,
            type: TRANSACTION_TYPE.PURCHASE, status: TRANSACTION_STATUS.CANCELLED },
          { listingId: ownerListing.id, secondaryListingId: otherListing.id,
            buyerId: other.id, sellerId: owner.id,
            type: TRANSACTION_TYPE.EXCHANGE, status: TRANSACTION_STATUS.COMPLETED },
        ],
      });
      await expect(getProfileStats(owner.id)).resolves.toEqual({
        activeListings: 1, completedPurchases: 1, completedExchanges: 1,
      });
      await expect(getProfileStats(other.id)).resolves.toEqual({
        activeListings: 1, completedPurchases: 2, completedExchanges: 1,
      });
    } finally {
      await prisma.transaction.deleteMany({ where: { listing: { categoryId: category.id } } });
      await prisma.listing.deleteMany({ where: { categoryId: category.id } });
      await prisma.category.delete({ where: { id: category.id } });
    }
  });

  it("trả về số 0 khi tài khoản chưa có hoạt động", async () => {
    const account = await prisma.user.create({
      data: { email: `empty-${randomUUID()}@example.test`, fullName: "Tài khoản mới", passwordHash: "fixture-hash" },
      select: { id: true },
    });
    createdIds.push(account.id);
    await expect(getProfileStats(account.id)).resolves.toEqual({
      activeListings: 0, completedPurchases: 0, completedExchanges: 0,
    });
  });
});

describe.sequential("PATCH /api/auth/me — Hồ sơ cá nhân", () => {
  let profileId: string;
  let otherId: string;
  function patch(body: unknown, id: string | null = profileId, origin = "http://localhost:3000") {
    return new NextRequest("http://localhost:3000/api/auth/me", {
      method: "PATCH", headers: {
        "Content-Type": "application/json", Origin: origin,
        ...(id ? { Cookie: `${AUTH_COOKIE_NAME}=${createSessionToken(id)}` } : {}),
      }, body: JSON.stringify(body),
    });
  }
  beforeAll(async () => {
    for (const name of ["profile", "other"]) {
      const user = await prisma.user.create({
        data: { email: `${name}-${randomUUID()}@example.test`, fullName: name,
          passwordHash: "fixture-hash", role: ROLES.USER, status: USER_STATUS.ACTIVE },
        select: { id: true },
      });
      createdIds.push(user.id);
      if (name === "profile") profileId = user.id;
      else otherId = user.id;
    }
  });

  it("TC-F01-04-02-01-1 [AC-F01-04-02-01]: cập nhật họ tên, phone, avatar của đúng user trong phiên", async () => {
    const account = await prisma.user.findUniqueOrThrow({
      where: { id: profileId },
      select: { email: true, role: true, status: true },
    });
    const response = await updateProfile(patch({ fullName: " Họ tên mới ", phone: " +84 912 345 678 ", avatarUrl: " https://example.test/avatar.png " }));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json();
    expect(body.data).toMatchObject({ id: profileId, fullName: "Họ tên mới", phone: "+84 912 345 678", avatarUrl: "https://example.test/avatar.png", role: ROLES.USER });
    expect(body.data).not.toHaveProperty("passwordHash");
    expect(body.data).not.toHaveProperty("token");
    const persisted = await (await me(request("me", undefined, `${AUTH_COOKIE_NAME}=${createSessionToken(profileId)}`))).json();
    expect(persisted.data).toMatchObject({
      ...account,
      fullName: "Họ tên mới",
      phone: "+84 912 345 678",
      avatarUrl: "https://example.test/avatar.png",
    });
    expect((await prisma.user.findUniqueOrThrow({ where: { id: otherId }, select: { fullName: true } })).fullName).toBe("other");
  });

  it("TC-F01-04-02-01-1 [AC-F01-04-02-01]: PATCH một trường giữ nguyên các trường khác", async () => {
    const response = await updateProfile(patch({ fullName: "Tên lần hai" }));
    expect((await response.json()).data).toMatchObject({ fullName: "Tên lần hai", phone: "+84 912 345 678", avatarUrl: "https://example.test/avatar.png" });
  });

  it("TC-F01-04-02-01-1 [AC-F01-04-02-01]: lưu đường dẫn ảnh nội bộ", async () => {
    const avatarUrl = "/images/placeholder-device.svg";
    const response = await updateProfile(patch({ avatarUrl }));
    expect(response.status).toBe(200);
    expect((await response.json()).data.avatarUrl).toBe(avatarUrl);
    const stored = await prisma.user.findUniqueOrThrow({
      where: { id: profileId },
      select: { avatarUrl: true },
    });
    expect(stored.avatarUrl).toBe(avatarUrl);
  });

  it.each(["", null])("TC-F01-04-02-01-1 [AC-F01-04-02-01]: xóa phone/avatar bằng %j", async (value) => {
    const response = await updateProfile(patch({ phone: value, avatarUrl: value }));
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({ phone: null, avatarUrl: null });
  });

  it.each([
    {}, null, [], { fullName: " " }, { fullName: "A" }, { fullName: "a".repeat(101) },
    { phone: "--------" }, { phone: 123 }, { avatarUrl: 123 },
    { avatarUrl: "javascript:alert(1)" }, { avatarUrl: "data:image/svg+xml,<svg/>" },
    { avatarUrl: "//other.example/image.png" }, { avatarUrl: "https://user:pass@example.test/a.png" },
    { avatarUrl: "/\\other.example/image.png" }, { avatarUrl: "/\t/other.example/image.png" },
    { avatarUrl: `https://example.test/${"a".repeat(2048)}` },
    { id: "another-user", fullName: "Tên hợp lệ" }, { userId: "another-user" },
    { email: "other@example.test" }, { role: ROLES.ADMIN }, { status: USER_STATUS.LOCKED },
    { passwordHash: "fake" }, { shop: { name: "Shop khác" } },
  ])("TC-F01-04-02-02-1 [AC-F01-04-02-02]: từ chối dữ liệu hoặc trường ngoài quyền %j, không ghi thay đổi", async (body) => {
    const before = await prisma.user.findUniqueOrThrow({ where: { id: profileId } });
    const response = await updateProfile(patch(body));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
    expect(await prisma.user.findUniqueOrThrow({ where: { id: profileId } })).toEqual(before);
  });

  it("TC-F01-04-02-02-1 [AC-F01-04-02-02]: JSON hỏng trả 400", async () => {
    const req = patch({});
    const response = await updateProfile(new NextRequest(req.url, { method: "PATCH", headers: req.headers, body: "{" }));
    expect(response.status).toBe(400);
  });

  it("TC-F01-04-02-02-1 [AC-F01-04-02-02]: chưa đăng nhập hoặc phiên giả trả 401", async () => {
    expect((await updateProfile(patch({ fullName: "Tên mới" }, null))).status).toBe(401);
    const req = patch({ fullName: "Tên mới" });
    req.cookies.set(AUTH_COOKIE_NAME, "forged");
    expect((await updateProfile(req)).status).toBe(401);
  });

  it("TC-F01-04-02-02-1 [AC-F01-04-02-02]: khóa tài khoản chặn cập nhật và giữ dữ liệu cũ", async () => {
    const before = await prisma.user.findUniqueOrThrow({ where: { id: profileId }, select: { fullName: true } });
    await prisma.user.update({ where: { id: profileId }, data: { status: USER_STATUS.LOCKED } });
    try {
      expect((await updateProfile(patch({ fullName: "Không được ghi" }))).status).toBe(403);
      expect((await prisma.user.findUniqueOrThrow({ where: { id: profileId }, select: { fullName: true } })).fullName).toBe(before.fullName);
    } finally {
      await prisma.user.update({ where: { id: profileId }, data: { status: USER_STATUS.ACTIVE } });
    }
  });

  it("TC-F01-04-02-02-1 [AC-F01-04-02-02]: chặn ghi nếu tài khoản bị khóa sau khi đọc phiên", async () => {
    const where = { id: profileId };
    const select = { fullName: true };
    const before = await prisma.user.findUniqueOrThrow({ where, select });
    const request = patch({ fullName: "Không được ghi" });
    const readBody = request.json.bind(request);
    request.json = async () => {
      await prisma.user.update({ where, data: { status: USER_STATUS.LOCKED }, select });
      return readBody();
    };
    try {
      expect((await updateProfile(request)).status).toBe(403);
      expect(await prisma.user.findUniqueOrThrow({ where, select })).toEqual(before);
    } finally {
      await prisma.user.update({ where, data: { status: USER_STATUS.ACTIVE }, select });
    }
  });

  it("TC-F01-04-02-02-1 [AC-F01-04-02-02]: khác origin trả 403", async () => {
    expect((await updateProfile(patch({ fullName: "Không được ghi" }, profileId, "https://other.example"))).status).toBe(403);
  });

  it.each([ROLES.SELLER, ROLES.ADMIN])("TC-F01-04-02-01-1 [AC-F01-04-02-01]: %s được sửa hồ sơ riêng và giữ quyền cũ", async (role) => {
    await prisma.user.update({ where: { id: profileId }, data: { role } });
    const response = await updateProfile(patch({ fullName: "Tên theo vai trò" }));
    expect(response.status).toBe(200);
    expect((await response.json()).data.role).toBe(role);
  });
});

describe.sequential("Auth API tích hợp SQLite", () => {
  it("TC-F01-01-01-01-1 [AC-F01-01-01-01]: đăng ký chuẩn hóa email, hash mật khẩu và cấp cookie an toàn", async () => {
    const response = await register(request("register", {
      email: ` ${email.toUpperCase()} `, password, fullName: " Thành viên Một ",
      phone: " +84 912 345 678 ",
    }));
    const body = await response.json();
    if (body.data?.id) createdIds.push(body.data.id);
    expect(response.status).toBe(201);
    expect(body.data).toMatchObject({ email, fullName: "Thành viên Một", role: ROLES.USER, status: USER_STATUS.ACTIVE, phone: "+84 912 345 678" });
    expect(body.data).not.toHaveProperty("passwordHash");
    expect(body.data).not.toHaveProperty("token");
    userId = body.data.id;
    const stored = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { passwordHash: true } });
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$10\$/);
    expect(await compare(password, stored.passwordHash)).toBe(true);
    const setCookie = response.headers.get("set-cookie")!;
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=lax");
    expect(setCookie).toContain("Path=/");
    expect(setCookie).toContain("Max-Age=604800");
    expect(response.headers.get("cache-control")).toBe("no-store");
    cookie = setCookie.split(";")[0];
  });

  it("TC-F01-01-01-03-2 [AC-F01-01-01-03]: đăng ký bỏ qua role và status từ client", async () => {
    const response = await register(request("register", {
      email: "role-" + email,
      password,
      fullName: "Thành viên mới",
      role: ROLES.ADMIN,
      status: USER_STATUS.LOCKED,
    }));
    const { data } = await response.json();
    if (data?.id) createdIds.push(data.id);
    expect(response.status).toBe(201);
    const stored = await prisma.user.findUniqueOrThrow({
      where: { id: data.id },
      select: { role: true, status: true },
    });
    expect(stored).toEqual({ role: ROLES.USER, status: USER_STATUS.ACTIVE });
  });

  it("TC-F01-01-01-02-1 [AC-F01-01-01-02]: email trùng trả 409 và không cấp cookie", async () => {
    const response = await register(request("register", { email, password, fullName: "Tên khác" }));
    expect(response.status).toBe(409);
    expect((await response.json()).error.code).toBe("CONFLICT");
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it.each([
    { email: "sai-email", password, fullName: "Tên hợp lệ" },
    { email, password: "123456", fullName: "Tên hợp lệ" },
    { email, password: "á".repeat(37), fullName: "Tên hợp lệ" },
    { email, password, fullName: " " },
    { email, password, fullName: "Tên hợp lệ", phone: 123 },
    { email, password, fullName: "Tên hợp lệ", phone: "abc" },
    null,
  ])("TC-F01-01-01-03-1 [AC-F01-01-01-03]: đầu vào đăng ký sai trả 400: %j", async (input) => {
    expect((await register(request("register", input))).status).toBe(400);
  });

  it("TC-F01-01-01-03-1 [AC-F01-01-01-03]: JSON hỏng trả 400", async () => {
    const response = await register(new Request("http://localhost:3000/api/auth/register", { method: "POST", body: "{" }));
    expect(response.status).toBe(400);
  });

  it.each(["--------", "() () ()", "12-34-56", "1234567890123456", "+84abc12345678", "++84912345678"])(
    "TC-F01-01-01-03-1 [AC-F01-01-01-03]: chặn số điện thoại không hợp lệ %s tại API", async (phone) => {
      const response = await register(request("register", { email, password, fullName: "Tên hợp lệ", phone }));
      expect(response.status).toBe(400);
      expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
      expect(response.headers.get("set-cookie")).toBeNull();
    },
  );

  it.each(["12345678", "123456789012345", "+84 912 345 678", "(024) 1234-5678"])(
    "TC-F01-01-01-01-1 [AC-F01-01-01-01]: chấp nhận số điện thoại hợp lệ %s", async (phone) => {
      const parsed = await readAuthInput(request("register", { email, password, fullName: "Tên hợp lệ", phone }), true);
      expect(parsed.phone).toBe(phone);
    },
  );

  it.each([undefined, "", "   "])("TC-F01-01-01-01-1 [AC-F01-01-01-01]: phone tùy chọn %j được lưu thành null", async (phone) => {
    const parsed = await readAuthInput(request("register", { email, password, fullName: "Tên hợp lệ", phone }), true);
    expect(parsed.phone).toBeNull();
  });

  it("TC-F01-02-01-01-1 [AC-F01-02-01-01]: đăng nhập đúng trả user và cookie", async () => {
    const response = await login(request("login", { email, password }));
    expect(response.status).toBe(200);
    expect((await response.json()).data).not.toHaveProperty("passwordHash");
    expect(response.cookies.get(AUTH_COOKIE_NAME)?.value).toBeTruthy();
  });

  it.each(["sai-mat-khau", "123456"])("TC-F01-02-01-02-1 [AC-F01-02-01-02]: đăng nhập sai trả 401", async (wrong) => {
    const response = await login(request("login", { email, password: wrong }));
    expect(response.status).toBe(401);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("TC-F01-02-01-02-1 [AC-F01-02-01-02]: email chưa đăng ký trả cùng lỗi 401", async () => {
    const response = await login(request("login", { email: `missing-${email}`, password }));
    expect(response.status).toBe(401);
    expect((await response.json()).error.message).toBe("Email hoặc mật khẩu không đúng.");
  });

  it("TC-F01-04-01-01-1 [AC-F01-04-01-01]: me đọc phiên và trả thông tin an toàn", async () => {
    const response = await me(request("me", undefined, cookie));
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({ id: userId, email });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("TC-F01-04-01-02-1 [AC-F01-04-01-02]: me thiếu cookie hoặc cookie giả trả 401", async () => {
    expect((await me(request("me"))).status).toBe(401);
    expect((await me(request("me", undefined, `${AUTH_COOKIE_NAME}=invalid`))).status).toBe(401);
  });

  it("TC-F01-04-01-02-1 [AC-F01-04-01-02]: JWT sai chữ ký, hết hạn, sai algorithm/audience đều bị từ chối", () => {
    const token = createSessionToken(userId);
    expect(verifySessionToken(token)).toBe(userId);
    expect(verifySessionToken(`${token}x`)).toBeNull();
    const now = Math.floor(Date.now() / 1000);
    const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
    for (const [alg, aud, exp] of [["HS256", "electroswap-web", now - 1], ["none", "electroswap-web", now + 20], ["HS256", "other", now + 20]] as const) {
      const value = `${encode({ alg, typ: "JWT" })}.${encode({ sub: userId, iss: "electroswap", aud, iat: now - 10, exp })}`;
      const signature = createHmac("sha256", process.env.JWT_SECRET!).update(value).digest("base64url");
      expect(verifySessionToken(`${value}.${signature}`)).toBeNull();
    }
  });

  it("TC-F01-04-01-03-1 [AC-F01-04-01-03]: guard admin đọc role hiện tại từ DB", async () => {
    await expect(requireAdmin(request("me", undefined, cookie))).rejects.toMatchObject({ status: 403 });
    await prisma.user.update({ where: { id: userId }, data: { role: ROLES.ADMIN }, select: { id: true } });
    expect((await requireAdmin(request("me", undefined, cookie))).id).toBe(userId);
    await prisma.user.update({ where: { id: userId }, data: { role: ROLES.USER }, select: { id: true } });
  });

  it("TC-F01-02-01-03-1 [AC-F01-02-01-03]: khóa tài khoản chặn đăng nhập", async () => {
    await prisma.user.update({ where: { id: userId }, data: { status: USER_STATUS.LOCKED }, select: { id: true } });
    try {
      const response = await login(request("login", { email, password }));
      expect(response.status).toBe(403);
      expect(response.headers.get("set-cookie")).toBeNull();
    } finally {
      await prisma.user.update({ where: { id: userId }, data: { status: USER_STATUS.ACTIVE }, select: { id: true } });
    }
  });

  it("TC-F01-04-01-03-1 [AC-F01-04-01-03]: khóa tài khoản từ chối phiên đã cấp", async () => {
    await prisma.user.update({ where: { id: userId }, data: { status: USER_STATUS.LOCKED }, select: { id: true } });
    try {
      expect((await me(request("me", undefined, cookie))).status).toBe(403);
    } finally {
      await prisma.user.update({ where: { id: userId }, data: { status: USER_STATUS.ACTIVE }, select: { id: true } });
    }
  });

  it("TC-F01-03-01-02-1 [AC-F01-03-01-02]: POST từ origin khác bị chặn", async () => {
    for (const handler of [register, login, logout]) {
      const response = await handler(new Request("http://localhost:3000/api/auth/login", {
        method: "POST", headers: { Origin: "https://other.example" }, body: JSON.stringify({ email, password }),
      }));
      expect(response.status).toBe(403);
    }
  });

  it("TC-F01-02-01-01-1 [AC-F01-02-01-01]: origin dùng Host thực khi Next.js chuẩn hóa URL nội bộ", async () => {
    const response = await login(new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { Host: "127.0.0.1:3180", Origin: "http://127.0.0.1:3180", "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }));
    expect(response.status).toBe(200);
  });

  it("TC-F01-03-01-02-1 [AC-F01-03-01-02]: Sec-Fetch-Site cross-site bị chặn kể cả khi không có Origin", async () => {
    const response = await logout(new Request("http://localhost:3000/api/auth/logout", {
      method: "POST", headers: { "Sec-Fetch-Site": "cross-site" },
    }));
    expect(response.status).toBe(403);
  });

  it("TC-F01-03-01-01-1 [AC-F01-03-01-01]: logout hết hạn cookie, có thể gọi lại khi chưa đăng nhập", async () => {
    const response = await logout(request("logout", {}, cookie));
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(response.cookies.get(AUTH_COOKIE_NAME)?.value).toBe("");
    expect((await me(request("me", undefined, `${AUTH_COOKIE_NAME}=`))).status).toBe(401);
    expect((await logout(request("logout", {}))).status).toBe(200);
  });

  it("TC-F01-04-01-02-1 [AC-F01-04-01-02]: phiên của user đã xóa trả 401", async () => {
    expect((await me(request("me", undefined, `${AUTH_COOKIE_NAME}=${createSessionToken("deleted-user")}`))).status).toBe(401);
  });
});

describe("PATCH /api/auth/password — Đổi mật khẩu", () => {
  const nextPassword = "MatKhauMoi123!";
  const input = { currentPassword: password, newPassword: nextPassword, confirmPassword: nextPassword };
  let initialHash: string;

  beforeAll(async () => {
    initialHash = await hash(password, 10);
  });

  async function createAccount(status: string = USER_STATUS.ACTIVE) {
    const account = await prisma.user.create({
      data: {
        email: `password-${randomUUID()}@example.test`,
        fullName: "Tài khoản kiểm thử đổi mật khẩu",
        passwordHash: initialHash,
        status,
      },
      select: { id: true, email: true },
    });
    createdIds.push(account.id);
    return { ...account, cookie: `${AUTH_COOKIE_NAME}=${createSessionToken(account.id)}` };
  }

  function patch(body: unknown, session?: string, origin = "http://localhost:3000") {
    return new NextRequest("http://localhost:3000/api/auth/password", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Origin: origin,
        ...(session ? { Cookie: session } : {}),
      },
      body: JSON.stringify(body),
    });
  }

  async function storedHash(id: string) {
    const account = await prisma.user.findUniqueOrThrow({ where: { id }, select: { passwordHash: true } });
    return account.passwordHash;
  }

  it("TC-F01-05-01-01-1 [AC-F01-05-01-01]: đổi mật khẩu, xóa cookie và đăng nhập lại", async () => {
    const account = await createAccount();
    const loginBefore = await login(request("login", { email: account.email, password }));
    expect(loginBefore.status).toBe(200);
    const cookie = loginBefore.headers.get("set-cookie")?.split(";")[0];
    expect(cookie).toBeDefined();

    const response = await changePassword(patch(input, cookie));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: { reloginRequired: true } });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("set-cookie")).toContain(`${AUTH_COOKIE_NAME}=;`);
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(response.headers.get("set-cookie")).toContain("HttpOnly");

    const updatedHash = await storedHash(account.id);
    expect(updatedHash).toMatch(/^\$2[aby]\$10\$/);
    expect(await compare(nextPassword, updatedHash)).toBe(true);
    expect((await me(request("me"))).status).toBe(401);
    expect((await login(request("login", { email: account.email, password }))).status).toBe(401);
    const loginAfter = await login(request("login", { email: account.email, password: nextPassword }));
    expect(loginAfter.status).toBe(200);
    expect((await loginAfter.json()).data).not.toHaveProperty("passwordHash");
  });

  it("TC-F01-05-01-02-1 [AC-F01-05-01-02]: guest và mật khẩu hiện tại sai trả 401", async () => {
    const account = await createAccount();
    const guest = await changePassword(patch(input));
    const wrongPassword = await changePassword(patch({ ...input, currentPassword: "MatKhauSai!" }, account.cookie));
    for (const response of [guest, wrongPassword]) {
      expect(response.status).toBe(401);
      expect((await response.json()).error.code).toBe("UNAUTHENTICATED");
      expect(response.headers.get("set-cookie")).toBeNull();
    }
    expect(await storedHash(account.id)).toBe(initialHash);
  });

  it.each([
    null,
    [],
    { ...input, currentPassword: 123456 },
    { ...input, newPassword: "ngan", confirmPassword: "ngan" },
    { ...input, newPassword: "á".repeat(37), confirmPassword: "á".repeat(37) },
    { ...input, newPassword: password, confirmPassword: password },
    { ...input, confirmPassword: "NhapKhongKhop!" },
  ])("TC-F01-05-01-03-1 [AC-F01-05-01-03]: dữ liệu sai trả 400 (%j)", async (body) => {
    const account = await createAccount();
    const response = await changePassword(patch(body, account.cookie));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(await storedHash(account.id)).toBe(initialHash);
  });

  it("TC-F01-05-01-03-1 [AC-F01-05-01-03]: JSON hỏng trả 400", async () => {
    const account = await createAccount();
    const response = await changePassword(new NextRequest("http://localhost:3000/api/auth/password", {
      method: "PATCH",
      headers: { Cookie: account.cookie, "Content-Type": "application/json" },
      body: "{",
    }));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
    expect(await storedHash(account.id)).toBe(initialHash);
  });

  it("TC-F01-05-01-04-1 [AC-F01-05-01-04]: yêu cầu khác origin và tài khoản khóa trả 403", async () => {
    const account = await createAccount();
    const locked = await createAccount(USER_STATUS.LOCKED);
    const crossOrigin = await changePassword(patch(input, account.cookie, "https://other.example"));
    const lockedResponse = await changePassword(patch(input, locked.cookie));
    for (const response of [crossOrigin, lockedResponse]) {
      expect(response.status).toBe(403);
      expect((await response.json()).error.code).toBe("FORBIDDEN");
      expect(response.headers.get("set-cookie")).toBeNull();
    }
    expect(await storedHash(account.id)).toBe(initialHash);
    expect(await storedHash(locked.id)).toBe(initialHash);
  });

  it("TC-F01-05-01-05-1 [AC-F01-05-01-05]: chỉ một lần đổi mật khẩu đồng thời thành công", async () => {
    const account = await createAccount();
    const competingPasswords = [nextPassword, "MatKhauKhac123!"];
    const responses = await Promise.all(competingPasswords.map((newPassword) =>
      changePassword(patch({ ...input, newPassword, confirmPassword: newPassword }, account.cookie)),
    ));
    const succeeded = responses.map((response) => response.status).filter((status) => status === 200);
    expect(succeeded).toHaveLength(1);
    const rejected = responses.find((response) => response.status !== 200);
    expect([401, 409]).toContain(rejected?.status);
    expect(rejected?.headers.get("set-cookie")).toBeNull();

    const updatedHash = await storedHash(account.id);
    for (const [index, candidate] of competingPasswords.entries()) {
      expect(await compare(candidate, updatedHash)).toBe(responses[index].status === 200);
    }
  });
});
