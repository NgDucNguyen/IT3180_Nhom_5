import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

// Công cụ Playwright ở thư mục tạm, không thêm dependency vào package.json của nhóm.
const root = process.cwd();
const base = process.env.TV5_E2E_URL ?? 'http://localhost:3016';
assert(process.env.DATABASE_URL?.includes('tv5-ui-'), 'Chỉ chạy trên DB snapshot UI riêng');
const modulePath = process.env.TV5_PLAYWRIGHT_MODULE ?? path.join(process.env.TEMP, 'it3180-tv5-browser-tools/node_modules/playwright/index.mjs');
const { chromium } = await import(pathToFileURL(modulePath).href);
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const results = [];
function fixture(mode) {
  const child = spawnSync(process.execPath, [path.join(root, 'node_modules/tsx/dist/cli.mjs'),
    path.join(root, 'src/features/purchase/testing/browser-fixtures.ts'), mode], { cwd: root, env: process.env, encoding: 'utf8' });
  assert.equal(child.status, 0, child.stderr);
  return JSON.parse(child.stdout.trim().split('\n').at(-1));
}
const data = fixture('setup');
async function api(context, method, url, body) {
  return context.request.fetch(base + url, { method, headers: { Origin: base }, ...(body ? { data: body } : {}) });
}
async function newSession(theme) {
  const context = await browser.newContext({ baseURL: base, viewport: { width: 1440, height: 1050 }, colorScheme: theme });
  await context.addInitScript((value) => localStorage.setItem('elade_theme', value), theme);
  const response = await api(context, 'POST', '/api/auth/login', { email: data.email, password: data.password });
  assert.equal(response.status(), 200, 'Đăng nhập fixture thất bại');
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  return { context, page };
}
async function createRequest(context, index = 0) {
  const response = await api(context, 'POST', '/api/purchase-requests', { listingId: data.listingIds[index], offeredPrice: 0 });
  assert.equal(response.status(), 201);
  return (await response.json()).data;
}
async function openForm(page) {
  await page.goto(`/listings/${data.listingIds[0]}`);
  const button = page.getByRole('button', { name: 'Gửi yêu cầu mua / Trả giá', exact: true });
  await button.waitFor({ state: 'visible' });
  await button.click();
  await page.getByRole('dialog').waitFor();
}
async function openCancel(page) {
  await page.goto('/buyer/requests');
  await page.getByRole('button', { name: 'Hủy yêu cầu', exact: true }).first().click();
  await page.getByRole('dialog').waitFor();
}
async function openBell(page) {
  await page.goto('/buyer/requests');
  await page.getByRole('button', { name: /^Thông báo/ }).click();
  await page.getByRole('menu', { name: 'Danh sách thông báo' }).waitFor();
}
async function waitText(page, text) { await page.getByText(text, { exact: false }).first().waitFor({ state: 'visible' }); }
function screenshotPath(id, theme) {
  const uc = id.startsWith('TC-15') ? 'UC-15-gui-yeu-cau-mua' : id.startsWith('TC-16') ? 'UC-16-xem-va-huy-yeu-cau-mua' : 'UC-17-quan-ly-thong-bao';
  const target = path.join(root, 'docs/03-kiemthu/use-cases', uc, 'evidence', `${id}-${theme}.png`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  return target;
}
async function run(id, theme, operation) {
  const selected = process.env.TV5_E2E_CASES?.split(',');
  if (selected && !selected.includes(id)) return;
  fixture('reset');
  const { context, page } = await newSession(theme);
  const responseCodes = [];
  page.on('response', (response) => {
    if (response.url().includes('/api/purchase-requests') || response.url().includes('/api/notifications')) {
      responseCodes.push({ method: response.request().method(), path: new URL(response.url()).pathname, status: response.status() });
    }
  });
  let result;
  try {
    await operation({ context, page });
    result = { id, theme, status: 'Pass', responseCodes };
  } catch (error) {
    result = { id, theme, status: 'Fail', error: error.message, responseCodes };
  }
  await context.setOffline(false).catch(() => {});
  const target = screenshotPath(id, theme);
  await page.screenshot({ path: target, fullPage: true }).catch(() => {});
  result.screenshot = path.relative(root, target).replaceAll('\\', '/');
  results.push(result);
  process.stdout.write(`${id} ${theme}: ${result.status}${result.error ? ' - ' + result.error.split('\n')[0] : ''}\n`);
  await context.close();
}
try {
  for (const theme of ['light', 'dark']) {
    await run('TC-15.1.1-5', theme, async ({ page, context }) => {
      await openForm(page);
      await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận gửi yêu cầu', exact: true }).click();
      await waitText(page, 'Đã gửi yêu cầu mua tới người bán thành công');
      await page.goto('/buyer/requests');
      await waitText(page, 'TV5 Browser Device 0');
      await waitText(page, 'TV5 Browser Seller');
      await waitText(page, 'Chờ người bán phản hồi');
      assert((await page.locator('main').getByText(/8\.500\.000/).count()) >= 2);
      const result = await (await api(context, 'GET', '/api/purchase-requests')).json();
      assert.equal(result.data.items.length, 1); assert.equal(result.data.items[0].offeredPrice, 8500000);
      assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
    });
    await run('TC-15.1.2-4', theme, async ({ page }) => {
      await openForm(page);
      await page.getByRole('dialog').getByRole('spinbutton').fill('1000');
      await waitText(page, 'Giá đề nghị dưới 10%');
    });
    await run('TC-16.1.1-6', theme, async ({ page, context }) => {
      await createRequest(context); await openCancel(page);
      await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận hủy', exact: true }).click();
      await waitText(page, 'Đã hủy yêu cầu mua.');
      await page.getByRole('button', { name: 'Hủy yêu cầu', exact: true }).waitFor({ state: 'hidden' });
      await waitText(page, 'TV5 Browser Device 0'); await waitText(page, 'TV5 Browser Seller');
      assert((await page.locator('main').getByText(/8\.500\.000/).count()) >= 2);
      assert.equal(await page.getByRole('button', { name: 'Hủy yêu cầu', exact: true }).count(), 0);
      const result = await (await api(context, 'GET', '/api/purchase-requests')).json();
      assert.equal(result.data.items[0].status, 'CANCELLED');
      assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
    });
    await run('TC-15.1.2-4-component', theme, async ({ page, context }) => {
      const request = await createRequest(context);
      assert.equal((await api(context, 'PATCH', `/api/purchase-requests/${request.id}/cancel`)).status(), 200);
      await page.goto('/buyer/requests');
      await page.getByRole('button', { name: 'Gửi lại yêu cầu', exact: true }).click();
      await page.getByLabel('Đề xuất giá thương lượng', { exact: true }).check();
      await page.getByRole('dialog').getByRole('spinbutton').fill('1000');
      await waitText(page, 'Giá đề nghị dưới 10%');
    });
    await run('TC-17.1.1-8', theme, async ({ page, context }) => {
      fixture('notify'); await openBell(page); await waitText(page, 'TV5 UI thông báo mới');
      await waitText(page, 'Thông báo fixture riêng của người mua TV5.'); await waitText(page, 'Vừa xong');
      assert.equal(await page.getByTestId('notification-unread-badge').textContent(), '1');
      const patch = page.waitForResponse((response) => response.url().endsWith('/read') && response.request().method() === 'PATCH');
      await page.getByRole('menuitem').filter({ hasText: 'TV5 UI thông báo mới' }).click();
      assert.equal((await patch).status(), 200);
      await page.waitForURL('**/transactions');
      const result = await (await api(context, 'GET', '/api/notifications')).json();
      assert.equal(result.data.unreadCount, 0); assert.equal(result.data.items[0].isRead, true);
      assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
    });
  }
  await run('TC-15.1.2-5', 'light', async ({ page, context }) => {
    await openForm(page); await page.getByRole('dialog').getByRole('button', { name: 'Đóng hộp thoại' }).click();
    const result = await (await api(context, 'GET', '/api/purchase-requests')).json(); assert.equal(result.data.total, 0);
    assert.equal(fixture('state').notifications.length, 0);
  });
  await run('TC-15.1.4-1', 'light', async ({ page, context }) => {
    await openForm(page); const field = page.getByRole('dialog').getByRole('textbox'); await field.fill('TV5 offline giữ lời nhắn');
    await page.getByRole('dialog').getByRole('spinbutton').fill('7000000');
    await context.setOffline(true); await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận gửi yêu cầu', exact: true }).click();
    await waitText(page, 'Không thể kết nối máy chủ'); assert.equal(await field.inputValue(), 'TV5 offline giữ lời nhắn');
    assert.equal(await page.getByRole('dialog').getByRole('spinbutton').inputValue(), '7000000');
    assert.equal(await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận gửi yêu cầu', exact: true }).isEnabled(), true);
    assert.equal(fixture('state').requests.length, 0);
  });
  await run('TC-15.1.4-2', 'light', async ({ page, context }) => {
    await openForm(page); await context.clearCookies();
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận gửi yêu cầu', exact: true }).click();
    await page.waitForURL('**/login'); assert.equal(fixture('state').requests.length, 0);
  });
  await run('TC-15.1.4-3', 'light', async ({ page, context }) => {
    await openForm(page);
    await page.route('**/api/purchase-requests', async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      const response = await route.fetch(); assert.equal(response.status(), 201); await route.abort('connectionreset');
    });
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận gửi yêu cầu', exact: true }).click();
    await waitText(page, 'Không thể kết nối máy chủ');
    const result = await (await api(context, 'GET', '/api/purchase-requests')).json(); assert.equal(result.data.total, 1);
    assert.equal((await api(context, 'POST', '/api/purchase-requests', { listingId: data.listingIds[0], offeredPrice: 0 })).status(), 409);
  });
  await run('TC-16.1.2-2', 'light', async ({ page, context }) => {
    const request = await createRequest(context); await openCancel(page);
    await page.getByRole('dialog').getByRole('button', { name: 'Hủy bỏ', exact: true }).click();
    assert.equal(fixture('state').requests.find((item) => item.id === request.id).status, 'PENDING');
  });
  await run('TC-16.1.2-3', 'light', async ({ page, context }) => {
    for (let index = 0; index < 6; index++) await createRequest(context, index);
    await page.goto('/buyer/requests?status=PENDING&limit=5&page=2');
    assert.equal(await page.getByRole('button', { name: 'Hủy yêu cầu', exact: true }).count(), 1);
    await page.getByRole('button', { name: 'Hủy yêu cầu', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận hủy', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/buyer/requests' && !url.searchParams.has('page'));
    assert.equal(new URL(page.url()).searchParams.get('status'), 'PENDING'); assert.equal(new URL(page.url()).searchParams.get('limit'), '5');
    assert.equal(await page.getByRole('button', { name: 'Hủy yêu cầu', exact: true }).count(), 5);
  });
  await run('TC-16.1.4-1', 'light', async ({ page, context }) => {
    const request = await createRequest(context); await openCancel(page); await context.setOffline(true);
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận hủy', exact: true }).click();
    await waitText(page, 'Không thể kết nối máy chủ');
    assert.equal(await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận hủy', exact: true }).isEnabled(), true);
    assert.equal(fixture('state').requests.find((item) => item.id === request.id).status, 'PENDING');
  });
  await run('TC-16.1.4-2', 'light', async ({ page, context }) => {
    await createRequest(context); await openCancel(page); await context.clearCookies();
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận hủy', exact: true }).click(); await page.waitForURL('**/login');
  });
  await run('TC-17.1.4-1', 'light', async ({ page, context }) => {
    fixture('notify'); await page.goto('/buyer/requests');
    await page.getByRole('button', { name: /^Thông báo/ }).waitFor({ state: 'visible' });
    await context.setOffline(true);
    await page.getByRole('button', { name: /^Thông báo/ }).click(); await waitText(page, 'Không thể kết nối tới dịch vụ thông báo');
    await context.setOffline(false); await page.getByRole('button', { name: 'Thử lại', exact: true }).click(); await waitText(page, 'TV5 UI thông báo mới');
  });
  await run('TC-17.1.4-2', 'light', async ({ page, context }) => {
    fixture('notify'); await openBell(page); await waitText(page, 'TV5 UI thông báo mới'); await context.setOffline(true);
    await page.getByRole('button', { name: 'Đánh dấu tất cả đã đọc', exact: true }).click(); await waitText(page, 'Không thể kết nối máy chủ.');
    assert.equal(await page.getByRole('button', { name: 'Đánh dấu tất cả đã đọc', exact: true }).isEnabled(), true);
    assert.equal(fixture('state').notifications[0].isRead, false);
  });
  await run('TC-17.1.4-3', 'light', async ({ page, context }) => {
    fixture('notify'); await openBell(page); await waitText(page, 'TV5 UI thông báo mới');
    await page.route('**/api/notifications/*/read', (route) => route.abort('failed'));
    await page.getByRole('menuitem').filter({ hasText: 'TV5 UI thông báo mới' }).click();
    await page.waitForURL('**/transactions');
    const result = await (await api(context, 'GET', '/api/notifications')).json();
    assert.equal(result.data.unreadCount, 1); assert.equal(result.data.items[0].isRead, false);
    assert.equal(new URL(page.url()).pathname, '/transactions');
  });
} finally {
  await browser.close();
  const report = path.join(root, 'docs/03-kiemthu/use-cases/UC-15-gui-yeu-cau-mua/evidence/browser-results.json');
  fs.mkdirSync(path.dirname(report), { recursive: true });
  const previous = fs.existsSync(report) ? JSON.parse(fs.readFileSync(report, 'utf8')) : { results: [] };
  const keys = new Set(results.map((result) => `${result.id}:${result.theme}`));
  const combined = [...previous.results.filter((result) => !keys.has(`${result.id}:${result.theme}`)), ...results];
  fs.writeFileSync(report, JSON.stringify({ executedAt: new Date().toISOString(), baseURL: base, browser: 'Chrome headless', results: combined }, null, 2));
}
process.exitCode = results.some((result) => result.status === 'Fail') ? 1 : 0;
