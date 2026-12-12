// Kiểm chứng 12 ca UI TV3; dùng driver ngoài dependencies và fixture tự dọn.
// Chạy: node --env-file=.env --import tsx src/features/listing/browser-check.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { prisma } from "../../lib/prisma.ts";
import { CONDITION, LISTING_STATUS } from "../../lib/constants.ts";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright-core");
const base = process.env.LISTING_BASE_URL || "http://127.0.0.1:3180";
const evidence = resolve(process.env.LISTING_EVIDENCE_DIR || "src/features/listing/evidence/final-report");
mkdirSync(evidence, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 960 } });
let page = await context.newPage();
const failures = [];
const results = [];
const runId = randomUUID().slice(0, 8);
const fullName = `Người bán TV3 ${runId}`;
const title = `Laptop kiểm thử TV3 ${runId}`;
let userId;
let listingId;
let categoryId;
let body;
function observePage(target) {
  target.setDefaultTimeout(30_000);
  target.setDefaultNavigationTimeout(60_000);
  target.on("pageerror", error => failures.push(error.message));
  target.on("console", message => {
    if (/hydration|hydrated/i.test(message.text())) failures.push(message.text());
  });
}
observePage(page);
async function check(id, name, action) {
  try { await action(); results.push({ id, name, status: "Pass" }); }
  catch (error) {
    results.push({ id, name, status: "Fail", message: String(error) });
    writeFileSync(resolve(evidence, "ui-failure-context.json"), JSON.stringify({
      url: page.url(), body: (await page.locator("body").innerText()).slice(0, 16000),
    }, null, 2));
    await page.screenshot({ path: resolve(evidence, "ui-failure.png"), fullPage: true });
    throw error;
  }
  process.stdout.write(`PASS ${id}: ${name}\n`);
}
async function mine() {
  const response = await context.request.get(base + "/api/listings?mine=true&limit=100");
  assert.equal(response.status(), 200);
  return (await response.json()).data;
}
async function current() {
  const row = (await mine()).items.find(item => item.id === listingId);
  assert.ok(row); return row;
}
async function visit(path = "/seller/listings") {
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.getByText(fullName, { exact: true }).first().waitFor({ state: "attached" });
}
async function state(status) {
  await prisma.listing.update({ where: { id: listingId }, data: { status }, select: { id: true } });
  await visit();
}
async function editor() {
  await page.getByRole("button", { name: "Sửa tin", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Danh mục", { exact: false }).selectOption(categoryId);
  return dialog;
}
async function save(dialog) {
  await dialog.getByRole("button", { name: "Lưu thay đổi", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
}
async function picture(name) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Không tràn ngang");
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: resolve(evidence, name), fullPage: true, caret: "initial" });
}
try {
  await check("UI-LST-01", "Guest được chuyển tới đăng nhập ở ba trang riêng", async () => {
    for (const path of ["/listings/create", "/seller/listings", "/my-listings"]) {
      await page.goto(base + path); await page.waitForURL(base + "/login");
    }
  });
  const registered = await context.request.post(base + "/api/auth/register", {
    data: { email: `tv3-ui-${randomUUID()}@example.test`, password: "BrowserListing123!", fullName },
  });
  assert.equal(registered.status(), 201);
  userId = (await registered.json()).data.id;
  const upgraded = await context.request.post(base + "/api/shop/upgrade", {
    data: { name: `Shop TV3 ${runId}`, slug: `tv3-ui-${runId}`, city: "Hà Nội" },
  });
  assert.equal(upgraded.status(), 201);
  // Tách trang Guest khỏi phiên fixture vừa tạo qua API, tránh giữ state đăng xuất.
  await page.close();
  page = await context.newPage();
  observePage(page);
  await check("UI-LST-02", "Tài khoản SELLER mới có Empty State và đường dẫn đăng tin", async () => {
    await visit();
    await page.getByRole("heading", { name: "Chưa có tin đăng", exact: true }).waitFor();
    await page.getByRole("link", { name: "Đăng tin đầu tiên", exact: true }).click();
    await page.getByRole("heading", { name: "Đăng tin thiết bị", exact: true }).waitFor();
  });
  await check("UI-LST-03", "Catalog thật, giá 0 bị native validation chặn", async () => {
    const categories = (await (await context.request.get(base + "/api/categories")).json()).data;
    categoryId = (categories.find(item => item.name === "Laptop") || categories[0]).id;
    await page.getByLabel("Danh mục", { exact: false }).selectOption(categoryId);
    await page.getByLabel("Tiêu đề tin đăng", { exact: false }).fill(title);
    await page.getByLabel("Mô tả thiết bị", { exact: false }).fill("Thiết bị hoạt động tốt, đầy đủ phụ kiện phục vụ kiểm chứng UI.");
    await page.getByLabel("Giá bán (VNĐ)", { exact: false }).fill("0");
    await page.getByLabel("RAM", { exact: true }).fill("16 GB");
    await page.getByRole("checkbox").check();
    await page.getByLabel("Thiết bị mong muốn trao đổi", { exact: true }).fill("Máy tính bảng");
    let posts = 0;
    const count = request => { if (request.method() === "POST" && new URL(request.url()).pathname === "/api/listings") posts++; };
    page.on("request", count);
    await page.getByRole("button", { name: "Gửi tin chờ duyệt", exact: true }).click();
    assert.equal(await page.getByLabel("Giá bán (VNĐ)", { exact: false }).evaluate(element => element.validity.valid), false);
    assert.equal(posts, 0); page.off("request", count);
    await page.getByLabel("Giá bán (VNĐ)", { exact: false }).fill("8500000");
    await picture("ui-create-desktop.png");
  });
  await check("UI-LST-04", "Lỗi API được hiển thị và form giữ dữ liệu để thử lại", async () => {
    await page.route("**/api/listings", route => route.fulfill({ status: 503, contentType: "application/json",
      body: JSON.stringify({ error: { code: "INTERNAL_ERROR", message: "Lỗi kết nối kiểm thử TV3" } }) }));
    await page.getByRole("button", { name: "Gửi tin chờ duyệt", exact: true }).click();
    await page.getByRole("alert").filter({ hasText: "Lỗi kết nối kiểm thử TV3" }).waitFor();
    assert.equal(await page.getByLabel("Tiêu đề tin đăng", { exact: false }).inputValue(), title);
    await page.unroute("**/api/listings");
  });
  await check("UI-LST-05", "Tạo tin PENDING thuộc phiên, giữ thông số và tùy chọn đổi", async () => {
    await page.getByRole("button", { name: "Gửi tin chờ duyệt", exact: true }).click();
    await page.waitForURL(base + "/seller/listings?created=1");
    const rows = await mine(); assert.equal(rows.total, 1);
    listingId = rows.items[0].id; body = rows.items[0];
    assert.equal(body.status, LISTING_STATUS.PENDING); assert.equal(body.sellerId, userId);
    assert.equal(body.allowExchange, true); assert.equal(body.exchangePreference, "Máy tính bảng");
    assert.equal(JSON.parse(body.specsJson).ram, "16 GB");
    assert.ok(!JSON.stringify(rows).includes("passwordHash"));
  });
  await check("UI-LST-06", "Sửa PENDING, giữ dữ liệu cũ và xóa ghi chú khi tắt đổi", async () => {
    const dialog = await editor();
    assert.equal(await dialog.getByLabel("RAM", { exact: true }).inputValue(), "16 GB");
    await dialog.getByLabel("Giá bán (VNĐ)", { exact: false }).fill("9000000");
    await dialog.getByRole("checkbox").uncheck(); await save(dialog);
    const row = await current(); assert.equal(row.price, 9000000);
    assert.equal(row.status, LISTING_STATUS.PENDING); assert.equal(row.exchangePreference, null);
  });
  await check("UI-LST-07", "Hủy xác nhận không ghi, Ẩn/Bỏ ẩn cập nhật đúng", async () => {
    // Chỉ giả lập duyệt cho listing của chính fixture, không sửa tin seed/người dùng.
    await state(LISTING_STATUS.ACTIVE);
    await page.getByRole("button", { name: "Ẩn tin", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Huỷ bỏ", exact: true }).click();
    assert.equal((await current()).status, LISTING_STATUS.ACTIVE);
    for (const [button, confirm, expected, label] of [
      ["Ẩn tin", "Ẩn tin", LISTING_STATUS.HIDDEN, "Đã ẩn"],
      ["Bỏ ẩn", "Bỏ ẩn tin", LISTING_STATUS.ACTIVE, "Đang bán"],
    ]) {
      await page.getByRole("button", { name: button, exact: true }).click();
      await page.getByRole("dialog").getByRole("button", { name: confirm, exact: true }).click();
      await page.getByRole("dialog").waitFor({ state: "hidden" });
      assert.equal((await current()).status, expected);
      await page.getByRole("article", { name: title, exact: true }).getByText(label, { exact: true }).waitFor();
    }
  });
  await check("UI-LST-08", "ACTIVE không đổi giữ trạng thái; sửa giá gửi duyệt lại", async () => {
    let dialog = await editor(); await save(dialog);
    assert.equal((await current()).status, LISTING_STATUS.ACTIVE);
    dialog = await editor();
    await dialog.getByLabel("Giá bán (VNĐ)", { exact: false }).fill("9100000"); await save(dialog);
    assert.equal((await current()).status, LISTING_STATUS.PENDING);
    await page.getByRole("status").filter({ hasText: "Chờ duyệt lại" }).waitFor();
  });
  await check("UI-LST-09", "HIDDEN không đổi giữ status/updatedAt; sửa giá thành PENDING và chặn bỏ ẩn", async () => {
    await state(LISTING_STATUS.HIDDEN);
    const before = await current();
    let dialog = await editor();
    await dialog.getByText("Thay đổi nội dung tin đã ẩn sẽ gửi tin về chờ duyệt lại.", { exact: false }).waitFor();
    await save(dialog); const unchanged = await current();
    assert.equal(unchanged.status, LISTING_STATUS.HIDDEN); assert.equal(unchanged.updatedAt, before.updatedAt);
    dialog = await editor();
    await dialog.getByLabel("Giá bán (VNĐ)", { exact: false }).fill("9200000");
    await picture("ui-hidden-warning.png"); await save(dialog);
    assert.equal((await current()).status, LISTING_STATUS.PENDING);
    await page.getByRole("status").filter({ hasText: "Chờ duyệt lại" }).waitFor();
    await page.getByRole("button", { name: "Bỏ ẩn", exact: true }).waitFor({ state: "hidden" });
    const bypass = await context.request.patch(`${base}/api/listings/${listingId}/hide`);
    assert.equal(bypass.status(), 409); await picture("ui-pending-review.png");
  });
  await check("UI-LST-10", "Bộ lọc và phân trang hoạt động, không lặp tin giữa hai trang", async () => {
    await prisma.listing.createMany({ data: Array.from({ length: 21 }, (_, i) => ({
      title: `Tin phân trang ${runId} ${i}`, description: "Dữ liệu riêng cho kiểm chứng phân trang TV3.",
      price: 1000000 + i, condition: CONDITION.GOOD, categoryId, sellerId: userId, status: LISTING_STATUS.PENDING,
    })) });
    await visit("/seller/listings?status=PENDING");
    const names = await page.getByRole("article").allTextContents(); assert.equal(names.length, 20);
    await page.getByRole("navigation", { name: "Phân trang danh sách", exact: true }).getByRole("link", { name: "2", exact: true }).click();
    await page.waitForURL(/page=2/);
    const second = await page.getByRole("article").allTextContents(); assert.equal(second.length, 2);
    assert.equal(second.some(text => names.includes(text)), false);
    await page.getByRole("navigation", { name: "Lọc trạng thái tin đăng", exact: true }).getByRole("link", { name: "Đang bán", exact: true }).click();
    await page.getByRole("heading", { name: "Chưa có tin ở trạng thái này", exact: true }).waitFor();
  });
  await check("UI-LST-11", "IN_TRANSACTION/SOLD/EXCHANGED không hiển thị thao tác sửa/ẩn", async () => {
    for (const status of [LISTING_STATUS.IN_TRANSACTION, LISTING_STATUS.SOLD, LISTING_STATUS.EXCHANGED]) {
      await state(status); await visit(`/seller/listings?status=${status}`);
      const article = page.getByRole("article", { name: title, exact: true }); await article.waitFor();
      assert.equal(await article.getByRole("button").count(), 0);
      await article.getByText("Tin đang giao dịch hoặc đã hoàn tất nên không thể sửa/ẩn.", { exact: true }).waitFor();
    }
  });
  await check("UI-LST-12", "Alias, modal và form tạo tin ở mobile 390px không tràn ngang", async () => {
    await state(LISTING_STATUS.PENDING);
    await page.setViewportSize({ width: 390, height: 844 });
    await visit("/my-listings?status=PENDING");
    await page.getByRole("heading", { name: "Tin đăng của tôi", exact: true }).waitFor();
    await picture("ui-seller-mobile.png");
    const dialog = await editor(); await picture("ui-modal-mobile.png");
    await dialog.getByRole("button", { name: "Hủy chỉnh sửa", exact: true }).click();
    await visit("/listings/create");
    await page.getByLabel("Danh mục", { exact: false }).selectOption(categoryId); await picture("ui-create-mobile.png");
    assert.deepEqual(failures, [], "Không có lỗi JavaScript hoặc hydration");
  });
} finally {
  writeFileSync(resolve(evidence, "ui-results.json"), JSON.stringify({
    finishedAt: new Date().toISOString(), baseUrl: base, browser: browser.version(),
    viewportDesktop: "1280x960", viewportMobile: "390x844", results, browserErrors: failures,
  }, null, 2));
  await context.close(); await browser.close();
  if (userId) {
    await prisma.listing.deleteMany({ where: { sellerId: userId } });
    await prisma.user.delete({ where: { id: userId }, select: { id: true } });
  }
  await prisma.$disconnect();
}
