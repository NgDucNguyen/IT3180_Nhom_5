import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

// Chạy bằng node --import tsx, trên snapshot riêng; không thêm dependency của nhóm.
process.loadEnvFile(".env");
assert(process.env.DATABASE_URL?.includes("tv3-ui-"), "Cần DATABASE_URL của snapshot tv3-ui- riêng");
const base = process.env.TV3_E2E_URL ?? "http://localhost:3180";
assert(["localhost", "127.0.0.1"].includes(new URL(base).hostname), "Chỉ chạy local");
const modulePath = process.env.TV3_PLAYWRIGHT_MODULE;
assert(modulePath, "Cần TV3_PLAYWRIGHT_MODULE trỏ tới Playwright có sẵn ngoài repo");
const { chromium } = await import(pathToFileURL(modulePath).href);
const { prisma } = await import("../../lib/prisma.ts");
const { LISTING_STATUS, CONDITION, PURCHASE_REQUEST_STATUS } = await import("../../lib/constants.ts");
const output = path.resolve("src/features/listing/evidence/final-report/rebuild-docs");
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true, ...(process.env.TV3_BROWSER_PATH
  ? { executablePath: process.env.TV3_BROWSER_PATH } : {}) });
const results = [];
const errors = [];
const layoutNotes = [];
const users = [];
const uploads = new Set();
const customCatalog = { categories: [], brands: [] };
let context;
let buyer;
let page;
let screenshotIndex = 0;
const stamp = Date.now();
const title = `TV3 UI ${stamp}`;
const networkMessage = "Không thể kết nối máy chủ. Vui lòng thử lại.";

async function run(id, operation) {
  try {
    await operation();
    results.push({ id, status: "Pass" });
    process.stdout.write(`PASS ${id}\n`);
  } catch (error) {
    results.push({ id, status: "Fail", message: error.message });
    throw error;
  }
}
async function api(session, method, url, data) {
  const response = await session.request.fetch(base + url, { method, headers: { Origin: base },
    ...(data !== undefined ? { data } : {}) });
  const body = await response.json();
  assert(response.ok(), `${method} ${url}: ${response.status()} ${JSON.stringify(body)}`);
  return body.data;
}
async function newAccount(label) {
  const session = await browser.newContext({ baseURL: base, viewport: { width: 1280, height: 900 } });
  const account = await api(session, "POST", "/api/auth/register", {
    email: `tv3-ui-${label}-${stamp}@example.test`, password: "Tv3Browser123!", fullName: `TV3 UI ${label}`,
  });
  users.push(account.id);
  return session;
}
async function shown(locator) { await locator.waitFor({ state: "visible" }); }
async function article(name = title) { return page.getByRole("article", { name, exact: true }); }
async function openEdit(name = title) {
  await (await article(name)).getByRole("button", { name: "Sửa tin", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Chỉnh sửa tin đăng" });
  await shown(dialog);
  await page.locator('select[name="categoryId"]:not([disabled]):visible').waitFor();
  return dialog;
}
async function openConfirm(action, name = title) {
  await (await article(name)).getByRole("button", { name: action, exact: true }).click();
  const dialog = page.getByRole("dialog");
  await shown(dialog);
  return dialog;
}
async function abortOnce(method, pathname, operation) {
  const handler = async (route) => {
    if (route.request().method() === method) await route.abort("failed");
    else await route.continue();
  };
  const pattern = (url) => url.pathname === pathname;
  await page.route(pattern, handler);
  try { await operation(); } finally { await page.unroute(pattern, handler); }
}
async function screenshot(label) {
  screenshotIndex += 1;
  await page.screenshot({ path: path.join(output, `ui-${String(screenshotIndex).padStart(2, "0")}-${label}.png`), fullPage: true });
}
async function theme(mode) {
  await page.evaluate((value) => {
    localStorage.setItem("elade_theme", value);
    dispatchEvent(new StorageEvent("storage", { key: "elade_theme", newValue: value }));
  }, mode);
  await page.waitForFunction((value) => document.documentElement.dataset.theme === value, mode);
}
async function fileExists(url) {
  try { await fs.access(path.join(process.cwd(), "public", url)); return true; }
  catch (error) { if (error.code === "ENOENT") return false; throw error; }
}
async function listing(id) {
  return prisma.listing.findUnique({ where: { id }, select: { id: true, price: true, title: true, status: true,
    condition: true, specsJson: true, imagesJson: true, categoryId: true, brandId: true, updatedAt: true } });
}
async function waitListing(id, expected) {
  await page.waitForFunction(async ({ id, expected }) => {
    const data = (await (await fetch("/api/listings?mine=true&limit=100")).json()).data;
    return data.items.some((row) => row.id === id && row.status === expected);
  }, { id, expected });
}
async function cancelEdit() {
  await page.getByRole("dialog").getByRole("button", { name: "Hủy chỉnh sửa", exact: true }).click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
}

try {
  context = await newAccount("owner");
  buyer = await newAccount("buyer");
  page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", async (response) => {
    if (new URL(response.url()).pathname !== "/api/listings/upload" || !response.ok()) return;
    const data = await response.json().catch(() => null);
    for (const url of data?.data?.urls ?? []) uploads.add(url);
  });
  await page.goto("/listings/create");
  await shown(page.getByRole("heading", { name: "Đăng tin thiết bị", exact: true }));
  await page.locator('select[name="categoryId"]:not([disabled]):visible').waitFor();
  await run("TC-07.1.4-1", async () => {
    await page.locator('[name="title"]:visible').fill(title);
    await page.locator('[name="price"]:visible').fill("1500000");
    await page.locator('[name="spec-ram"]:visible').fill("16 GB");
    await page.locator('textarea[name="description"]:visible').fill("Thiết bị kiểm thử giao diện, mô tả rõ tình trạng và phụ kiện kèm theo.");
    await page.locator('[name="categoryId"]:visible').selectOption("__custom__");
    await page.locator('[name="customCategoryName"]:visible').fill(`Máy kiểm thử ${stamp}`);
    await page.locator('[name="brandId"]:visible').selectOption("__custom__");
    await page.locator('[name="customBrandName"]:visible').fill(`Nhãn thử ${stamp}`);
    assert.equal(await page.locator('[name="customCategoryName"]:visible').inputValue(), `Máy kiểm thử ${stamp}`);
  });
  await run("TC-07.1.5-2", async () => {
    await page.locator('[name="condition"]:visible').selectOption(CONDITION.LIKE_NEW);
    await page.locator('[name="condition"]:visible').selectOption("__custom__");
    assert.equal(await page.locator('[name="customConditionGroup"]:visible').inputValue(), CONDITION.LIKE_NEW);
    await page.locator('[name="customConditionText"]:visible').fill("Máy đẹp, xước nhẹ viền");
  });
  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas"); canvas.width = 30; canvas.height = 20;
    const drawing = canvas.getContext("2d"); drawing.fillStyle = "#7c4a2d"; drawing.fillRect(0, 0, 30, 20);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  const files = [1, 2, 3].map((n) => ({ name: `tv3-${n}.png`, mimeType: "image/png", buffer: Buffer.from(png, "base64") }));
  let gallery;
  await run("TC-07.2.1-1", async () => {
    await page.locator('#listing-image-files:visible').setInputFiles(files);
    gallery = page.getByRole("list", { name: "Ảnh thiết bị" });
    await gallery.locator("li").nth(2).waitFor();
    assert.equal(await gallery.locator("img").count(), 3);
    await gallery.locator("img").evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
    assert(await gallery.locator("img").evaluateAll((images) => images.every((image) => image.complete && image.naturalWidth > 0)));
  });
  await run("TC-07.2.5-1", async () => {
    const before = await gallery.locator("img").nth(2).getAttribute("src");
    await gallery.getByRole("button", { name: "Đặt ảnh 3 làm ảnh bìa", exact: true }).click();
    assert.equal(await gallery.locator("img").first().getAttribute("src"), before);
    await gallery.getByRole("button", { name: "Gỡ ảnh 3", exact: true }).click();
    assert.equal(await gallery.locator("li").count(), 2);
  });
  await run("TC-07.2.6-1", async () => {
    await abortOnce("POST", "/api/listings/upload", async () => {
      await page.locator('#listing-image-files:visible').setInputFiles(files[0]);
      await shown(page.getByText(networkMessage, { exact: true }));
      assert.equal(await gallery.locator("li").count(), 2);
      assert(await page.locator('#listing-image-files:visible').isEnabled());
    });
    await page.locator('#listing-image-files:visible').setInputFiles(files[0]);
    await gallery.locator("li").nth(2).waitFor();
    await gallery.getByRole("button", { name: "Gỡ ảnh 3", exact: true }).click();
    assert.equal(await gallery.locator("li").count(), 2);
  });
  await run("TC-07.1.7-1", async () => {
    await abortOnce("POST", "/api/listings", async () => {
      await page.getByRole("button", { name: "Gửi tin chờ duyệt", exact: true }).click();
      await shown(page.getByRole("alert").filter({ hasText: networkMessage }));
      assert.equal(await page.locator('[name="title"]:visible').inputValue(), title);
      assert(await page.getByRole("button", { name: "Gửi tin chờ duyệt", exact: true }).isEnabled());
    });
  });
  await screenshot("create-light-desktop");
  await page.getByRole("button", { name: "Gửi tin chờ duyệt", exact: true }).click();
  await page.waitForURL(/\/seller\/listings/);
  await shown(await article());
  const created = await prisma.listing.findFirst({ where: { sellerId: users[0], title }, select: { id: true, categoryId: true, brandId: true } });
  assert(created);
  customCatalog.categories.push(created.categoryId);
  customCatalog.brands.push(created.brandId);
  const id = created.id;
  const createdRow = await listing(id);
  assert.equal(createdRow.condition, CONDITION.LIKE_NEW);
  assert.equal(JSON.parse(createdRow.specsJson).conditionDetail, "Máy đẹp, xước nhẹ viền");
  assert.equal((await prisma.category.findUnique({ where: { id: created.categoryId }, select: { icon: true } })).icon, null);

  await prisma.listing.update({ where: { id }, data: { status: LISTING_STATUS.ACTIVE }, select: { id: true } });
  await page.goto("/seller/listings");
  await run("TC-08.1.7-1", async () => {
    await openEdit();
    assert.equal(await page.locator('[name="condition"]:visible').inputValue(), "__custom__");
    assert.equal(await page.locator('[name="customConditionGroup"]:visible').inputValue(), CONDITION.LIKE_NEW);
    assert.equal(await page.locator('[name="customConditionText"]:visible').inputValue(), "Máy đẹp, xước nhẹ viền");
  });
  await run("TC-08.1.8-1", async () => {
    await page.locator('[name="price"]:visible').fill("1600000");
    await abortOnce("PATCH", `/api/listings/${id}`, async () => {
      await page.getByRole("button", { name: "Lưu thay đổi", exact: true }).click();
      await shown(page.getByRole("alert").filter({ hasText: networkMessage }));
      assert.equal(await page.locator('[name="price"]:visible').inputValue(), "1600000");
      assert.equal((await listing(id)).price, 1500000);
      assert(await page.getByRole("button", { name: "Lưu thay đổi", exact: true }).isEnabled());
    });
  });
  const oldImage = JSON.parse(createdRow.imagesJson)[1];
  await run("TC-08.1.6-1", async () => {
    assert(await fileExists(oldImage));
    await page.getByRole("button", { name: "Gỡ ảnh 2", exact: true }).click();
    await page.getByRole("button", { name: "Lưu thay đổi", exact: true }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await waitListing(id, LISTING_STATUS.PENDING);
    assert.equal(await fileExists(oldImage), false);
  });
  await run("TC-08.1.1-1", async () => {
    assert.equal((await listing(id)).status, LISTING_STATUS.PENDING);
    assert.equal((await listing(id)).price, 1600000);
    await shown(page.getByRole("status").filter({ hasText: "Tin đã chuyển về Chờ duyệt lại" }));
  });

  await prisma.listing.update({ where: { id }, data: { status: LISTING_STATUS.ACTIVE }, select: { id: true } });
  const request = await api(buyer, "POST", "/api/purchase-requests", { listingId: id, offeredPrice: 0 });
  await page.goto("/seller/listings");
  await run("TC-08.1.3-4", async () => {
    const before = await listing(id);
    const reordered = JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(before.specsJson)).reverse()));
    assert.notEqual(reordered, before.specsJson, "Fixture phải có nhiều khóa JSON để kiểm tra đổi thứ tự");
    const saved = await api(context, "PATCH", `/api/listings/${id}`, {
      specsJson: reordered, expectedUpdatedAt: before.updatedAt.toISOString(),
    });
    assert.equal(saved.status, LISTING_STATUS.ACTIVE);
    assert.equal(saved.updatedAt, before.updatedAt.toISOString());
    // Mở và lưu dữ liệu legacy có khoảng trắng, không thay đổi ô nhập nào.
    const legacy = await prisma.listing.update({ where: { id },
      data: { specsJson: JSON.stringify(JSON.parse(before.specsJson), null, 2) }, select: { specsJson: true, updatedAt: true } });
    await page.goto("/seller/listings");
    await openEdit();
    await page.getByRole("dialog").getByRole("button", { name: "Lưu thay đổi", exact: true }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    const after = await listing(id);
    assert.equal(after.status, LISTING_STATUS.ACTIVE);
    assert.equal(after.updatedAt.toISOString(), legacy.updatedAt.toISOString());
    assert.equal(after.specsJson, legacy.specsJson);
    assert.equal((await prisma.purchaseRequest.findUnique({ where: { id: request.id }, select: { status: true } })).status,
      PURCHASE_REQUEST_STATUS.PENDING);
  });
  await run("TC-09.2.5-1", async () => {
    const dialog = await openConfirm("Ẩn tin");
    await shown(dialog.getByText(/từ chối tự động/));
    await abortOnce("PATCH", `/api/listings/${id}/hide`, async () => {
      await dialog.getByRole("button", { name: "Ẩn tin", exact: true }).click();
      await shown(page.getByRole("alert").filter({ hasText: networkMessage }));
      assert.equal((await listing(id)).status, LISTING_STATUS.ACTIVE);
    });
  });
  await run("TC-09.2.3-1", async () => {
    const dialog = await openConfirm("Ẩn tin");
    await dialog.getByRole("button", { name: "Ẩn tin", exact: true }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await waitListing(id, LISTING_STATUS.HIDDEN);
    assert.equal((await prisma.purchaseRequest.findUnique({ where: { id: request.id }, select: { status: true } })).status,
      PURCHASE_REQUEST_STATUS.REJECTED);
    assert.equal(await prisma.notification.count({ where: { userId: users[1], message: { contains: title } } }) >= 1, true);
    const unhide = await openConfirm("Bỏ ẩn");
    await unhide.getByRole("button", { name: "Bỏ ẩn tin", exact: true }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await waitListing(id, LISTING_STATUS.ACTIVE);
    assert.equal((await prisma.purchaseRequest.findUnique({ where: { id: request.id }, select: { status: true } })).status,
      PURCHASE_REQUEST_STATUS.REJECTED);
  });

  for (const mode of ["light", "dark"]) {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await theme(mode);
      await screenshot(`list-${mode}-${width}`);
      await openEdit();
      await shown(page.getByRole("button", { name: "Lưu thay đổi", exact: true }));
      const layout = await page.evaluate(() => {
        const form = document.querySelector('[role="dialog"] form');
        const rect = form.getBoundingClientRect();
        return { viewport: innerWidth, documentWidth: document.documentElement.scrollWidth,
          formWidth: form.clientWidth, formContentWidth: form.scrollWidth, left: rect.left, right: rect.right,
          overflowing: [...document.querySelectorAll('header, header *')].filter((node) => node.getBoundingClientRect().right > innerWidth + 1)
            .slice(0, 4).map((node) => ({ element: node.tagName, right: node.getBoundingClientRect().right })) };
      });
      assert(layout.left >= 0 && layout.right <= width + 1 && layout.formContentWidth <= layout.formWidth + 1,
        "Form TV3 bị tràn ngang");
      if (layout.documentWidth > width + 1) layoutNotes.push({ theme: mode, ...layout,
        owner: "TV4", note: "Thanh điều hướng dùng chung tràn ở 390px; form TV3 vẫn nằm trong viewport" });
      await screenshot(`edit-${mode}-${width}`);
      await cancelEdit();
    }
  }
  // Trang hai chỉ còn một bản ghi: xóa phải quay về trang một, giữ status filter.
  await prisma.purchaseRequest.deleteMany({ where: { listingId: id, buyerId: users[1] } });
  await prisma.listing.delete({ where: { id }, select: { id: true } });
  const ids = [];
  for (let n = 0; n < 21; n += 1) {
    const row = await prisma.listing.create({ data: { sellerId: users[0], categoryId: created.categoryId,
      title: `${title} page ${n}`, description: "Thiết bị kiểm thử phân trang và xóa tin.", price: 1000000,
      condition: CONDITION.GOOD, status: LISTING_STATUS.PENDING }, select: { id: true } });
    ids.push(row.id);
  }
  await run("TC-09.1.1-2", async () => {
    await page.goto("/seller/listings?status=PENDING");
    assert.equal(await page.getByRole("article").count(), 20);
    await page.getByRole("navigation", { name: "Phân trang danh sách" }).getByRole("link", { name: "2", exact: true }).click();
    await page.waitForURL(/page=2/);
    assert.equal(await page.getByRole("article").count(), 1);
    assert.equal(new URL(page.url()).searchParams.get("status"), LISTING_STATUS.PENDING);
  });
  const remainingName = await page.getByRole("article").getAttribute("aria-label");
  const remainingId = (await prisma.listing.findFirst({ where: { sellerId: users[0], title: remainingName }, select: { id: true } })).id;
  await run("TC-08.2.7-1", async () => {
    const dialog = await openConfirm("Xóa tin", remainingName);
    await abortOnce("DELETE", `/api/listings/${remainingId}`, async () => {
      await dialog.getByRole("button", { name: "Xóa tin", exact: true }).click();
      await shown(page.getByRole("alert").filter({ hasText: networkMessage }));
      assert(await listing(remainingId));
    });
  });
  await run("TC-08.2.1-1", async () => {
    let dialog = await openConfirm("Xóa tin", remainingName);
    await dialog.getByRole("button", { name: "Hủy bỏ", exact: true }).click();
    assert(await listing(remainingId));
    dialog = await openConfirm("Xóa tin", remainingName);
    await screenshot("delete-dark-mobile");
    await dialog.getByRole("button", { name: "Xóa tin", exact: true }).click();
    await page.waitForURL((url) => url.pathname === "/seller/listings" && url.searchParams.get("page") !== "2");
    assert.equal(new URL(page.url()).searchParams.get("status"), LISTING_STATUS.PENDING);
    assert.equal(await listing(remainingId), null);
    assert.equal(await page.getByRole("article").count(), 20);
    await page.getByRole("navigation", { name: "Lọc trạng thái tin đăng" }).getByRole("link", { name: "Đã bán", exact: true }).click();
    await shown(page.getByText("Chưa có tin ở trạng thái này", { exact: true }));
  });
  await run("TC-09.1.5-1", async () => {
    await prisma.listing.create({ data: { sellerId: users[0], categoryId: created.categoryId,
      title: `${title} extra page`, description: "Thiết bị kiểm thử trang sau sửa, ẩn và bỏ ẩn.",
      price: 1000000, condition: CONDITION.GOOD, status: LISTING_STATUS.ACTIVE }, select: { id: true } });
    for (const view of [{ mode: "light", width: 1280 }, { mode: "dark", width: 390 }]) {
      await page.setViewportSize({ width: view.width, height: 900 });
      await theme(view.mode);
      for (const action of ["hide", "edit", "unhide"]) {
        const status = action === "unhide" ? LISTING_STATUS.HIDDEN : LISTING_STATUS.ACTIVE;
        await prisma.listing.updateMany({ where: { sellerId: users[0] }, data: { status } });
        await page.goto(`/seller/listings?status=${status}&page=2`);
        await page.getByRole("article").waitFor();
        assert.equal(await page.getByRole("article").count(), 1);
        const name = await page.getByRole("article").getAttribute("aria-label");
        if (action === "edit") {
          await openEdit(name);
          const price = page.locator('input[name="price"]:visible');
          await price.fill(String(Number(await price.inputValue()) + 1));
          await page.getByRole("dialog").getByRole("button", { name: "Lưu thay đổi", exact: true }).click();
        } else {
          const dialog = await openConfirm(action === "hide" ? "Ẩn tin" : "Bỏ ẩn", name);
          await dialog.getByRole("button", { name: action === "hide" ? "Ẩn tin" : "Bỏ ẩn tin", exact: true }).click();
        }
        await page.waitForURL((url) => url.pathname === "/seller/listings"
          && url.searchParams.get("status") === status && url.searchParams.get("page") !== "2");
        assert.equal(await page.getByRole("article").count(), 20);
        assert.equal(await page.getByText("Chưa có tin ở trạng thái này", { exact: true }).count(), 0);
        await screenshot(`${action}-last-page-${view.mode}-${view.width}`);
      }
    }
  });
  assert.deepEqual(errors, [], "Có lỗi JavaScript trên giao diện");
} catch (error) {
  if (page) await screenshot("failure").catch(() => {});
  process.stderr.write(`${error.stack}\n`);
  process.exitCode = 1;
} finally {
  // Chỉ xóa fixture của lần chạy trên snapshot, không reset hoặc seed DB người dùng.
  if (users.length) {
    await prisma.purchaseRequest.deleteMany({ where: { buyerId: { in: users } } });
    await prisma.listing.deleteMany({ where: { sellerId: { in: users } } });
    await prisma.user.deleteMany({ where: { id: { in: users } } });
    await prisma.category.deleteMany({ where: { id: { in: customCatalog.categories }, listings: { none: {} } } });
    await prisma.brand.deleteMany({ where: { id: { in: customCatalog.brands }, listings: { none: {} } } });
  }
  for (const url of uploads) {
    assert(/^\/uploads\/listings\/[0-9a-f-]{36}\.(png|jpg|webp)$/.test(url));
    await fs.unlink(path.join(process.cwd(), "public", url)).catch((error) => { if (error.code !== "ENOENT") throw error; });
  }
  await fs.writeFile(path.join(output, "browser-results.json"), JSON.stringify({ base, results, pageErrors: errors, layoutNotes,
    screenshots: screenshotIndex, viewports: [1280, 390], themes: ["light", "dark"] }, null, 2));
  await context?.close(); await buyer?.close(); await browser.close(); await prisma.$disconnect();
}
