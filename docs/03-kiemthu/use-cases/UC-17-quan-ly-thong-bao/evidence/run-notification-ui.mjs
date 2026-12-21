import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const dir = path.dirname(fileURLToPath(import.meta.url));
const base = process.env.TV5_E2E_URL ?? 'http://localhost:3021';
assert(process.env.DATABASE_URL?.includes('tv5-ui-notification-'), 'Chỉ dùng DB UI riêng');
const modulePath = process.env.TV5_PLAYWRIGHT_MODULE ?? path.join(process.env.TEMP, 'it3180-tv5-browser-tools/node_modules/playwright/index.mjs');
const { chromium } = await import(pathToFileURL(modulePath).href);
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const results = [], runtimeErrors = [];
function fixture(mode) {
  const result = spawnSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', path.join(dir, 'notification-ui-fixtures.ts'), mode], { encoding: 'utf8', env: process.env });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout.trim().split('\n').at(-1));
}
const data = fixture('setup');
async function session(theme, buyer = false) {
  const context = await browser.newContext({ baseURL: base, viewport: { width: 1440, height: 1050 }, colorScheme: theme });
  await context.addInitScript(value => localStorage.setItem('elade_theme', value), theme);
  const res = await context.request.post(base + '/api/auth/login', { headers: { Origin: base }, data: {
    email: buyer ? data.buyerEmail : data.sellerEmail, password: data.password,
  } });
  assert.equal(res.status(), 200, 'Login fixture');
  const page = await context.newPage(); page.setDefaultTimeout(15000);
  page.on('pageerror', error => runtimeErrors.push({ theme, message: error.message }));
  return { context, page };
}
async function record(id, theme, page, action) {
  const item = { id, theme, status: 'Pass', assertions: [] };
  try { await action(item); } catch (error) { item.status = 'Fail'; item.error = error.message; }
  item.screenshot = `${id}-${theme}.png`;
  await page.screenshot({ path: path.join(dir, item.screenshot), fullPage: true });
  results.push(item); process.stdout.write(`${id} ${theme}: ${item.status}${item.error ? ' '+item.error.slice(0,180) : ''}\n`);
  if (item.status === 'Fail') throw Error(item.error);
}
async function waitText(page, text) { await page.getByText(text, { exact: false }).first().waitFor(); }
async function ready(page) { await page.getByRole('button', { name: /^Thông báo/ }).waitFor(); }
const section = page => page.getByRole('region', { name: 'Danh sách thông báo' });
try {
  for (const theme of ['light', 'dark']) {
    fixture('reset');
    const { context, page } = await session(theme);
    await record('V2-NOTIFY-01', theme, page, async item => {
      await page.goto('/transactions'); await ready(page);
      await page.getByRole('button', { name: /^Thông báo/ }).click();
      await page.getByRole('link', { name: 'Xem tất cả thông báo' }).click();
      await page.waitForURL('**/notifications'); await waitText(page, '24 thông báo phù hợp');
      assert.equal(await section(page).locator('li').count(), 10);
      assert.equal(await page.locator('html').evaluate(el => el.classList.contains('dark')), theme === 'dark');
      item.assertions.push('Bell -> /notifications; 24 total, 10/page mặc định; đúng theme');
    });
    await record('V2-NOTIFY-02', theme, page, async item => {
      await page.getByLabel('Nhóm thông báo').selectOption('transaction');
      await page.getByLabel('Số thông báo mỗi trang').selectOption('5');
      await page.getByRole('checkbox', { name: 'Chưa đọc', exact: true }).check();
      await page.getByRole('button', { name: 'Áp dụng bộ lọc' }).click();
      await page.waitForURL(url => url.searchParams.get('group') === 'transaction' && url.searchParams.get('unreadOnly') === 'true');
      await waitText(page, '8 thông báo phù hợp');
      const titles = await section(page).locator('li button > span > span:first-child').allTextContents();
      assert.equal(titles.length, 5);
      await page.getByRole('link', { name: 'Sau →', exact: true }).click();
      await page.waitForURL(url => url.searchParams.get('page') === '2');
      await waitText(page, '8 thông báo phù hợp');
      assert.equal(await section(page).locator('li').count(), 3);
      const nextTitles = await section(page).locator('li button > span > span:first-child').allTextContents();
      assert(!titles.some(title => nextTitles.includes(title)));
      item.assertions.push('transaction+unread: 8; trang 1 có5, trang2 có3, không lặp, giữ lọc');
    });
    await record('V2-NOTIFY-03', theme, page, async item => {
      await page.goto('/notifications?group=chat'); await waitText(page, '6 thông báo phù hợp');
      await page.goto('/notifications?group=moderation'); await waitText(page, '6 thông báo phù hợp');
      await page.getByRole('link', { name: 'Xóa bộ lọc', exact: true }).click();
      await waitText(page, '24 thông báo phù hợp');
      const button = section(page).locator('li button').filter({ hasText: 'TV5 thông báo 01' });
      const patch = page.waitForResponse(res => res.request().method() === 'PATCH' && res.url().includes('/read'));
      await button.click(); assert.equal((await patch).status(), 200);
      await page.waitForURL('**/transactions');
      assert.equal(fixture('state').unread, 15);
      await page.goto('/notifications?unreadOnly=true'); await waitText(page, '15 thông báo phù hợp');
      assert.equal(await section(page).getByText('TV5 thông báo 01', { exact: true }).count(), 0);
      item.assertions.push('chat/moderation mỗi nhóm6; đọc một PATCH200, điều hướng, DB unread16->15 và lọc loại đúng');
    });
    await record('V2-NOTIFY-04', theme, page, async item => {
      let release; const gate = new Promise(resolve => { release = resolve; });
      const handler = async route => { await gate; await route.continue(); };
      await page.route('**/api/notifications/read-all', handler);
      const completed = page.waitForResponse(res => res.request().method() === 'PATCH' && res.url().endsWith('/read-all'));
      await page.getByRole('button', { name: 'Đánh dấu tất cả đã đọc', exact: true }).click();
      const busy = page.getByRole('button', { name: 'Đang cập nhật...', exact: true });
      await busy.waitFor(); assert(await busy.isDisabled());
      item.assertions.push('Loading thật khi PATCH chờ: nút bị khóa, aria-busy=true');
      assert.equal(await section(page).getAttribute('aria-busy'), 'true');
      item.loadingScreenshot = `V2-NOTIFY-loading-${theme}.png`;
      await page.screenshot({ path: path.join(dir, item.loadingScreenshot), fullPage: true });
      release(); assert.equal((await completed).status(), 200);
      await page.unroute('**/api/notifications/read-all', handler);
      await waitText(page, '0 chưa đọc');
      assert.equal(fixture('state').unread, 0);
      assert(await page.getByRole('button', { name: 'Đánh dấu tất cả đã đọc', exact: true }).isDisabled());
      await waitText(page, 'Không có thông báo phù hợp');
      item.assertions.push('Đọc tất cả PATCH200, DB0, empty unread và nút vô hiệu khi0');
    });
    fixture('reset');
    await record('V2-NOTIFY-05', theme, page, async item => {
      await page.goto('/notifications'); await waitText(page, '24 thông báo phù hợp');
      const handler = route => route.abort('internetdisconnected');
      await page.route('**/api/notifications/read-all', handler);
      await page.getByRole('button', { name: 'Đánh dấu tất cả đã đọc', exact: true }).click();
      await section(page).getByRole('alert').waitFor();
      assert.equal(fixture('state').unread, 16);
      assert(await page.getByRole('button', { name: 'Đánh dấu tất cả đã đọc', exact: true }).isEnabled());
      item.assertions.push('Abort PATCH: lỗi rõ, nút mở lại, DB unread giữ16');
    });
    await page.unroute('**/api/notifications/read-all');
    await record('V2-NOTIFY-06', theme, page, async item => {
      await page.getByRole('button', { name: 'Đánh dấu tất cả đã đọc', exact: true }).click();
      await waitText(page, '0 chưa đọc'); assert.equal(fixture('state').unread, 0);
      item.assertions.push('Kết nối lại: thử lại thành công, chưa đọc=0');
    });
    await record('V2-NOTIFY-07', theme, page, async item => {
      await page.goto('/transactions'); await ready(page);
      await page.getByTestId('notification-unread-badge').waitFor({ state: 'hidden' });
      const buyer = await session(theme, true);
      const response = await buyer.context.request.post(base + '/api/purchase-requests', {
        headers: { Origin: base }, data: { listingId: data.listingIds[theme === 'light' ? 0 : 1], offeredPrice: 0 },
      });
      assert.equal(response.status(), 201);
      await page.getByRole('button', { name: 'Thông báo (1 chưa đọc)', exact: true }).waitFor({ timeout: 22000 });
      assert.equal(await page.getByTestId('notification-unread-badge').textContent(), '1');
      assert(new URL(page.url()).pathname === '/transactions');
      item.assertions.push('Tài khoản mua khác POST201 thật; tab /transactions đứng yên tự đổi badge0->1 trong22s');
      await buyer.context.close();
    });
    await context.close();
  }
} finally {
  fs.writeFileSync(path.join(dir, 'notification-ui-results.json'), JSON.stringify({ date: '2026-12-21',
    sourceCommit: spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim(), base,
    isolatedDatabase: 'tv5-ui-notification-20261221.db', viewport: '1440x1050', results, runtimeErrors }, null, 2) + '\n');
  fixture('cleanup'); await browser.close();
}
assert(results.length === 14 && results.every(item => item.status === 'Pass'));
