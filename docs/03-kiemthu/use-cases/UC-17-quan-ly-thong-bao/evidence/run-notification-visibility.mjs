import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';

// CDP thuần: không ép focus/visibility của Playwright, không sửa document.hidden.
const dir = path.dirname(fileURLToPath(import.meta.url));
const base = process.env.TV5_E2E_URL ?? 'http://localhost:3021';
assert(process.env.DATABASE_URL?.includes('tv5-ui-notification-'));
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(check, timeout = 22000) {
  const start = Date.now();
  while (Date.now() - start < timeout) { if (await check()) return; await pause(250); }
  throw Error('Timeout khi đợi trạng thái trình duyệt');
}
function fixture(mode) {
  const res = spawnSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', path.join(dir, 'notification-ui-fixtures.ts'), mode], { env: process.env, encoding: 'utf8' });
  assert.equal(res.status, 0, res.stderr); return JSON.parse(res.stdout.trim().split('\n').at(-1));
}
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'tv5-notification-cdp-'));
const portReservation = net.createServer();
await new Promise(resolve => portReservation.listen(0, '127.0.0.1', resolve));
const debugPort = portReservation.address().port;
await new Promise(resolve => portReservation.close(resolve));
const chrome = spawn(process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', 'about:blank',
], { windowsHide: true, stdio: 'ignore' });
const records = []; let socket, nextId = 0; const pending = new Map(); const requests = [];
function send(method, params = {}, sessionId) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pending.delete(id); reject(Error(`CDP timeout ${method}`)); }, 20000);
    pending.set(id, { resolve, reject, timer }); socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
}
async function evaluate(sessionId, expression) {
  const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
  if (response.exceptionDetails) throw Error(JSON.stringify(response.exceptionDetails));
  return response.result.value;
}
async function login(email, password) {
  const response = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base }, body: JSON.stringify({ email, password }) });
  assert.equal(response.status, 200); return response.headers.get('set-cookie').split(';')[0];
}
try {
  let endpoint;
  await until(async () => { try { endpoint = (await (await fetch(`http://127.0.0.1:${debugPort}/json/version`)).json()).webSocketDebuggerUrl; return !!endpoint; } catch { return false; } });
  socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const entry = pending.get(message.id); if (!entry) return; clearTimeout(entry.timer); pending.delete(message.id);
      if (message.error) entry.reject(Error(message.error.message)); else entry.resolve(message.result);
    } else if (message.method === 'Network.requestWillBeSent' && new URL(message.params.request.url).pathname === '/api/notifications') {
      requests.push({ sessionId: message.sessionId, time: Date.now(), url: message.params.request.url });
    }
  });
  const data = fixture('setup');
  for (const theme of ['light', 'dark']) {
    fixture('reset');
    const sellerCookie = await login(data.sellerEmail, data.password);
    const buyerCookie = await login(data.buyerEmail, data.password);
    assert.equal((await fetch(base + '/api/notifications/read-all', { method: 'PATCH', headers: { Cookie: sellerCookie, Origin: base } })).status, 200);
    const { browserContextId } = await send('Target.createBrowserContext');
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId, newWindow: true });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    await send('Page.enable', {}, sessionId); await send('Runtime.enable', {}, sessionId); await send('Network.enable', {}, sessionId);
    const equals = sellerCookie.indexOf('=');
    await send('Network.setCookie', { name: sellerCookie.slice(0, equals), value: sellerCookie.slice(equals + 1), url: base, httpOnly: true, sameSite: 'Lax' }, sessionId);
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1050, deviceScaleFactor: 1, mobile: false }, sessionId);
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('elade_theme',${JSON.stringify(theme)})` }, sessionId);
    await send('Page.navigate', { url: base + '/transactions' }, sessionId);
    await until(() => evaluate(sessionId, `!!document.querySelector('button[title="Thông báo"]')`));
    await until(() => Promise.resolve(requests.some(req => req.sessionId === sessionId)));
    const notificationBefore = fixture('state').unread; assert.equal(notificationBefore, 0);
    async function purchase(index) {
      const response = await fetch(base + '/api/purchase-requests', { method: 'POST', headers: { Cookie: buyerCookie, Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify({ listingId: data.listingIds[index], offeredPrice: 0 }) });
      assert.equal(response.status, 201);
    }
    await purchase(theme === 'light' ? 2 : 4);
    await until(() => evaluate(sessionId, `document.querySelector('[data-testid="notification-unread-badge"]')?.textContent==='1'`));
    const count = () => requests.filter(req => req.sessionId === sessionId).length;
    const { targetId: otherTarget } = await send('Target.createTarget', { url: 'about:blank', browserContextId, newWindow: false, background: false });
    await send('Target.activateTarget', { targetId: otherTarget });
    await until(() => evaluate(sessionId, 'document.hidden===true'), 5000);
    const hidden = await evaluate(sessionId, 'document.visibilityState');
    const before = count();
    await purchase(theme === 'light' ? 3 : 5);
    await pause(18000);
    assert.equal(await evaluate(sessionId, 'document.hidden'), true);
    const after = count(); assert.equal(after, before, 'Tab ẩn vẫn phát GET notifications');
    await send('Target.activateTarget', { targetId });
    await until(() => evaluate(sessionId, 'document.hidden===false'), 5000);
    const resumedAt = Date.now();
    await until(() => evaluate(sessionId, `document.querySelector('[data-testid="notification-unread-badge"]')?.textContent==='2'`), 5000);
    const screenshot = `V2-NOTIFY-08-${theme}.png`;
    const capture = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }, sessionId);
    fs.writeFileSync(path.join(dir, screenshot), Buffer.from(capture.data, 'base64'));
    records.push({ id: 'V2-NOTIFY-08', theme, status: 'Pass', hidden, hiddenDurationMs: 18000,
      notificationGetCountBefore: before, notificationGetCountAfter: after, resumeDelayMs: Date.now() - resumedAt,
      badgeBefore: 1, badgeAfter: 2, screenshot, mechanism: 'Native Chromium target activation, no document.hidden override or synthetic visibilitychange' });
    process.stdout.write(`V2-NOTIFY-08 ${theme}: Pass\n`);
    await send('Target.disposeBrowserContext', { browserContextId });
  }
} catch (error) {
  records.push({ status: 'Fail', error: error.message }); process.exitCode = 1;
  process.stderr.write(error.stack + '\n');
} finally {
  fs.writeFileSync(path.join(dir, 'notification-visibility-results.json'), JSON.stringify({ date: '2026-12-21',
    sourceCommit: spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim(), results: records }, null, 2) + '\n');
  fixture('cleanup');
  if (socket?.readyState === WebSocket.OPEN) { await send('Browser.close').catch(() => {}); socket.close(); }
  chrome.kill();
}
assert.equal(records.filter(record => record.status === 'Pass').length, 2);
