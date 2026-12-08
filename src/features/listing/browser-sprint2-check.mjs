// Kiểm thử UI Sprint 2 bằng driver trình duyệt có sẵn ngoài dependencies dự án.
// Chạy: node --import tsx src/features/listing/browser-sprint2-check.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { prisma } from "../../lib/prisma.ts";
import { CONDITION, LISTING_STATUS } from "../../lib/constants.ts";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright-core");
const base = process.env.LISTING_BASE_URL || "http://127.0.0.1:3180";
const evidence = resolve(process.env.LISTING_EVIDENCE_DIR || "src/features/listing/evidence/sprint-2");
mkdirSync(evidence, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 960 } });
const page = await context.newPage();
page.setDefaultNavigationTimeout(60_000);
const errors = [];
let userId;
let listingId;
const title = "Laptop kiểm thử duyệt lại TV3 Sprint 2";
const fullName = "Người bán TV3 Sprint 2";
const warning = "Thay đổi nội dung tin đã ẩn sẽ gửi tin về chờ duyệt lại. Tin chỉ có thể hiển thị công khai sau khi quản trị viên duyệt.";
const notice = "Đã lưu thay đổi. Tin đã chuyển về Chờ duyệt lại.";
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (/hydration|hydrated/i.test(message.text())) errors.push(message.text());
});

async function currentListing() {
  const response = await context.request.get(base + "/api/listings?mine=true");
  assert.equal(response.status(), 200);
  const result = (await response.json()).data.items.find((item) => item.id === listingId);
  assert.ok(result, "Tin kiểm thử có trong danh sách của chủ tin");
  return result;
}

async function confirmVisibility(buttonName, confirmName, expectedStatus) {
  await page.getByRole("button", { name: buttonName, exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: confirmName, exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  assert.equal((await currentListing()).status, expectedStatus);
  // Đợi router.refresh cập nhật thẻ tin trước khi mở form sửa tiếp theo.
  const label = expectedStatus === LISTING_STATUS.HIDDEN ? "Đã ẩn" : "Đang bán";
  await page.getByRole("article", { name: title, exact: true }).getByText(label, { exact: true }).waitFor();
}

async function openHiddenEditor(categoryId) {
  await page.getByRole("button", { name: "Sửa tin", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText(warning, { exact: true }).waitFor();
  // Chờ danh mục tải xong; chọn lại đúng giá trị hiện tại không đổi nội dung.
  await dialog.getByLabel("Danh mục", { exact: false }).selectOption(categoryId);
  return dialog;
}

async function screenshot(name) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "Trang không tràn ngang");
  await page.screenshot({ path: resolve(evidence, name), fullPage: true, caret: "initial" });
}

try {
  const registered = await context.request.post(base + "/api/auth/register", {
    data: { email: `tv3-sprint2-${randomUUID()}@example.test`, password: "BrowserListing123!", fullName },
  });
  assert.equal(registered.status(), 201);
  userId = (await registered.json()).data.id;
  const upgraded = await context.request.post(base + "/api/shop/upgrade", {
    data: { name: "Shop kiểm thử TV3 Sprint 2", slug: `tv3-sprint2-${userId}`, city: "Hà Nội" },
  });
  assert.equal(upgraded.status(), 201);
  const categoriesResponse = await context.request.get(base + "/api/categories");
  assert.equal(categoriesResponse.status(), 200);
  const categories = (await categoriesResponse.json()).data;
  const category = categories.find((item) => item.name === "Laptop") || categories[0];
  assert.ok(category, "Có danh mục để tạo fixture");
  const created = await context.request.post(base + "/api/listings", {
    data: { title, description: "Thiết bị kiểm thử có thông tin đầy đủ, hoạt động tốt.",
      price: 8_500_000, categoryId: category.id, condition: CONDITION.GOOD },
  });
  assert.equal(created.status(), 201);
  listingId = (await created.json()).data.id;

  for (const viewport of [
    { name: "desktop", width: 1280, height: 960, price: "9000000" },
    { name: "mobile", width: 390, height: 844, price: "9500000" },
  ]) {
    // Chỉ giả lập việc duyệt fixture của chính script để tập trung kiểm tra TV3.
    await prisma.listing.update({ where: { id: listingId }, data: { status: LISTING_STATUS.ACTIVE }, select: { id: true } });
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto(base + (viewport.name === "mobile" ? "/my-listings" : "/seller/listings"));
    await page.getByRole("heading", { name: "Tin đăng của tôi", exact: true }).waitFor();
    // Navbar chỉ có tên user sau khi Client Component hydrate và nạp phiên xong.
    await page.getByText(fullName, { exact: true }).first().waitFor({ state: "attached" });
    await confirmVisibility("Ẩn tin", "Ẩn tin", LISTING_STATUS.HIDDEN);

    if (viewport.name === "desktop") {
      const unchanged = await openHiddenEditor(category.id);
      await unchanged.getByRole("button", { name: "Lưu thay đổi", exact: true }).click();
      await unchanged.waitFor({ state: "hidden" });
      assert.equal((await currentListing()).status, LISTING_STATUS.HIDDEN, "Lưu không đổi nội dung giữ HIDDEN");
      await confirmVisibility("Bỏ ẩn", "Bỏ ẩn tin", LISTING_STATUS.ACTIVE);
      await confirmVisibility("Ẩn tin", "Ẩn tin", LISTING_STATUS.HIDDEN);
    }

    const editor = await openHiddenEditor(category.id);
    await editor.getByLabel("Giá bán (VNĐ)", { exact: false }).fill(viewport.price);
    await screenshot(`hidden-warning-${viewport.name}.png`);
    await editor.getByRole("button", { name: "Lưu thay đổi", exact: true }).click();
    await editor.waitFor({ state: "hidden" });
    await page.getByRole("status").filter({ hasText: notice }).waitFor();
    await page.getByRole("button", { name: "Bỏ ẩn", exact: true }).waitFor({ state: "hidden" });
    const updated = await currentListing();
    assert.equal(updated.status, LISTING_STATUS.PENDING);
    assert.equal(updated.price, Number(viewport.price));
    const bypass = await context.request.patch(`${base}/api/listings/${listingId}/hide`);
    assert.equal(bypass.status(), 409, "Không thể bỏ ẩn tin đang chờ duyệt lại");
    assert.equal((await bypass.json()).error.code, "CONFLICT");
    const article = page.getByRole("article", { name: title, exact: true });
    await article.getByText("Chờ duyệt", { exact: true }).waitFor();
    assert.equal(await article.getByRole("link", { name: "Xem tin", exact: true }).count(), 0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await screenshot(`pending-review-${viewport.name}.png`);
  }

  assert.deepEqual(errors, [], "Không có lỗi JavaScript hoặc hydration");
  process.stdout.write("PASS TV3 Sprint 2: hidden warning, unchanged save, edit to PENDING, review notice, blocked unhide, alias, desktop/mobile and four screenshots.\n");
} catch (failure) {
  if (errors.length) process.stderr.write("Browser errors: " + JSON.stringify(errors) + "\n");
  throw failure;
} finally {
  await context.close();
  await browser.close();
  if (userId) {
    await prisma.listing.deleteMany({ where: { sellerId: userId } });
    await prisma.user.delete({ where: { id: userId }, select: { id: true } });
  }
  await prisma.$disconnect();
}
