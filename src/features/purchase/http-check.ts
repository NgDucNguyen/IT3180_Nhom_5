/** Smoke test giao diện server-render và API; chỉ chạy trên DB kiểm thử TV5 riêng. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { AUTH_COOKIE_NAME, createSessionToken } from "@/lib/auth";
import { CONDITION, LISTING_STATUS, PURCHASE_REQUEST_STATUS, ROLES, USER_STATUS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

try { process.loadEnvFile(".env"); } catch { /* Có thể nhận env từ terminal. */ }
if (!/^file:\.\/tv5-sprint2-check-[a-f0-9]{8}\.db$/.test(process.env.DATABASE_URL ?? "")) {
  throw new Error("Smoke test chỉ chạy trên DB tv5-sprint2-check-<8 hex>.db, không dùng dev.db.");
}
const base = process.env.PURCHASE_BASE_URL ?? "http://127.0.0.1:3185";
const suffix = randomUUID();
const userIds: string[] = [];
const listingIds: string[] = [];
const requestIds: string[] = [];

async function main() {
  const category = await prisma.category.findFirst({ select: { id: true } });
  assert.ok(category, "Cần seed DB kiểm thử trước khi chạy.");
  for (const role of [ROLES.USER, ROLES.SELLER]) {
    const user = await prisma.user.create({
      data: {
        email: `tv5-http-${role}-${suffix}@example.test`, fullName: `TV5 HTTP ${role}`,
        passwordHash: "fixture-not-for-login", role, status: USER_STATUS.ACTIVE,
      }, select: { id: true },
    });
    userIds.push(user.id);
  }
  const [buyerId, sellerId] = userIds;
  for (let index = 0; index < 8; index++) {
    const listing = await prisma.listing.create({
      data: {
        title: `TV5 HTTP ${suffix} #${index}`, description: "Fixture smoke test TV5",
        sellerId, categoryId: category.id, condition: CONDITION.GOOD,
        status: LISTING_STATUS.ACTIVE, price: 5_000_000,
      }, select: { id: true },
    });
    listingIds.push(listing.id);
    const request = await prisma.purchaseRequest.create({
      data: {
        listingId: listing.id, buyerId, offeredPrice: 5_000_000,
        status: index < 6 ? PURCHASE_REQUEST_STATUS.PENDING
          : index === 6 ? PURCHASE_REQUEST_STATUS.CANCELLED : PURCHASE_REQUEST_STATUS.REJECTED,
        createdAt: new Date(Date.UTC(2026, 0, index + 1)),
      }, select: { id: true },
    });
    requestIds.push(request.id);
  }
  const headers = { Cookie: `${AUTH_COOKIE_NAME}=${createSessionToken(buyerId)}` };
  const guest = await fetch(`${base}/buyer/requests`, { redirect: "manual" });
  assert.equal(guest.status, 307);
  assert.ok(guest.headers.get("location")?.includes("/login"));

  const first = await fetch(`${base}/buyer/requests?status=PENDING&limit=5`, { headers });
  assert.equal(first.status, 200);
  const firstHtml = await first.text();
  assert.ok(firstHtml.includes("Hiển thị 1–5 trong 6 yêu cầu"));
  assert.ok(firstHtml.includes("Trạng thái yêu cầu"));
  assert.ok(firstHtml.includes("Phân trang danh sách"));
  assert.ok(firstHtml.includes("Hủy yêu cầu"));
  assert.ok(!firstHtml.includes("fixture-not-for-login"));

  const secondHtml = await (await fetch(`${base}/buyer/requests?status=PENDING&limit=5&page=2`, { headers })).text();
  assert.ok(secondHtml.includes("Hiển thị 6–6 trong 6 yêu cầu"));
  assert.ok(secondHtml.includes(`TV5 HTTP ${suffix} #0`));
  const aliasHtml = await (await fetch(`${base}/my-requests?status=PENDING&limit=5&page=2`, { headers })).text();
  assert.ok(aliasHtml.includes("Hiển thị 6–6 trong 6 yêu cầu"));

  const invalidHtml = await (await fetch(`${base}/buyer/requests?status=INVALID`, { headers })).text();
  assert.ok(invalidHtml.includes("Bộ lọc yêu cầu mua không hợp lệ"));
  const allHtml = await (await fetch(`${base}/buyer/requests`, { headers })).text();
  assert.ok(allHtml.includes("Gửi lại yêu cầu"));
  const emptyHtml = await (await fetch(`${base}/buyer/requests?status=ACCEPTED`, { headers })).text();
  assert.ok(emptyHtml.includes("Chưa có yêu cầu ở trạng thái này"));

  const cancelled = await fetch(`${base}/api/purchase-requests/${requestIds[0]}/cancel`, {
    method: "PATCH", headers: { ...headers, Origin: base },
  });
  assert.equal(cancelled.status, 200);
  const afterHtml = await (await fetch(`${base}/buyer/requests?status=PENDING&limit=5`, { headers })).text();
  assert.ok(afterHtml.includes("Hiển thị 1–5 trong 5 yêu cầu"));
  const lastPage = await fetch(`${base}/buyer/requests?status=PENDING&limit=5&page=2`, { headers, redirect: "manual" });
  if (lastPage.status === 307) {
    assert.equal(lastPage.headers.get("location"), "/buyer/requests?limit=5&status=PENDING");
  } else {
    assert.ok((await lastPage.text()).includes("NEXT_REDIRECT"), "Trang hết dữ liệu phải chuyển về trang hợp lệ.");
  }
  process.stdout.write("PASS TV5 HTTP: guest redirect, filter, pagination, alias, invalid/empty state, resend entry, cancellation and last-page redirect.\n");
}

async function run() {
  try {
    await main();
  } finally {
    // Dọn đúng fixture vừa tạo; không xóa dữ liệu seed hoặc yêu cầu của người khác.
    await prisma.purchaseRequest.deleteMany({ where: { buyerId: { in: userIds } } });
    await prisma.listing.deleteMany({ where: { id: { in: listingIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.$disconnect();
  }
}

run().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
  process.exitCode = 1;
});
