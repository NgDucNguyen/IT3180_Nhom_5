import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import { createRequire } from "node:module";
import { createHash, randomBytes, randomUUID } from "node:crypto";

const repo = process.cwd().replaceAll("\\", "/");
const outDir = path
  .resolve(
    process.env.TV6_UI_AUDIT_DIR ??
      path.join(
        repo,
        "docs/03-kiemthu/use-cases/UC-20-huy-giao-dich-va-xu-ly-treo/evidence/admin-dispute-exchange-20261221",
      ),
  )
  .replaceAll("\\", "/");
const workDir = fs
  .mkdtempSync(path.join(os.tmpdir(), "tv6-tc-20-2-6-2-"))
  .replaceAll("\\", "/");
const isolatedDbPath = `${workDir}/isolated-ui.db`;
const sourceTestDb = `${repo}/prisma/test.db`;

fs.mkdirSync(outDir, { recursive: true });
if (!fs.existsSync(sourceTestDb)) {
  throw new Error(`Missing source test DB: ${sourceTestDb}`);
}
fs.copyFileSync(sourceTestDb, isolatedDbPath);

const sourceCommit = spawnSync("git", ["rev-parse", "HEAD"], {
  cwd: repo,
  encoding: "utf8",
  windowsHide: true,
}).stdout.trim();

const require = createRequire(`${repo}/package.json`);
const { PrismaClient } = require("@prisma/client");
const { hash } = require("bcryptjs");
const prisma = new PrismaClient({
  datasources: { db: { url: `file:${isolatedDbPath}` } },
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assert = (value, message) => {
  if (!value) throw new Error(message);
};
const sha256 = (filePath) =>
  createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");

function getFreePort() {
  return new Promise((resolve) => {
    const s = net.createServer();
    s.listen(0, "127.0.0.1", () => {
      const p = s.address().port;
      s.close(() => resolve(p));
    });
  });
}

class CDP {
  constructor(socket) {
    this.socket = socket;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    socket.addEventListener("message", (e) => {
      const msg = JSON.parse(e.data);
      if (msg.id) {
        const cb = this.pending.get(msg.id);
        if (!cb) return;
        this.pending.delete(msg.id);
        clearTimeout(cb.timer);
        if (msg.error) cb.reject(new Error(JSON.stringify(msg.error)));
        else cb.resolve(msg.result);
      } else {
        for (const fn of this.listeners.get(msg.method) ?? []) {
          Promise.resolve(fn(msg.params, msg.sessionId)).catch(() => {});
        }
      }
    });
  }

  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", resolve, { once: true });
      ws.addEventListener("error", reject, { once: true });
    });
    return new CDP(ws);
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }

  send(method, params = {}, sessionId) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, 30000);
      this.pending.set(id, { resolve, reject, timer });
      this.socket.send(
        JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }),
      );
    });
  }

  async eval(session, expression) {
    const res = await this.send(
      "Runtime.evaluate",
      { expression, awaitPromise: true, returnByValue: true },
      session,
    );
    if (res.exceptionDetails) {
      throw new Error(
        res.exceptionDetails.exception?.description ??
          JSON.stringify(res.exceptionDetails),
      );
    }
    return res.result?.value;
  }

  async until(session, expression, timeout = 25000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      try {
        if (await this.eval(session, `Boolean(${expression})`)) return;
      } catch {
        // retry until ready
      }
      await sleep(120);
    }
    const text = await this.eval(session, "document.body.innerText").catch(
      () => "",
    );
    throw new Error(`UI wait failed: ${expression}\n${text.slice(0, 1000)}`);
  }

  close() {
    this.socket.close();
  }
}

async function clickPoint(cdp, session, point) {
  await cdp.send(
    "Input.dispatchMouseEvent",
    { type: "mousePressed", button: "left", clickCount: 1, ...point },
    session,
  );
  await cdp.send(
    "Input.dispatchMouseEvent",
    { type: "mouseReleased", button: "left", clickCount: 1, ...point },
    session,
  );
}

async function clickButtonByText(cdp, session, textIncludes, scope = "document") {
  const point = await cdp.eval(
    session,
    `(() => {
      const btns = [...${scope}.querySelectorAll('button')];
      const b = btns.find(el => !el.disabled && el.textContent.trim().includes(${JSON.stringify(textIncludes)}));
      if (!b) return null;
      b.scrollIntoView({ block: 'center', behavior: 'instant' });
      const r = b.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, label: b.textContent.trim() };
    })()`,
  );
  assert(point, `Cannot find enabled button containing: ${textIncludes}`);
  await clickPoint(cdp, session, point);
  return point.label;
}

async function capture(cdp, session, filename) {
  await cdp.eval(session, "document.activeElement?.blur()");
  await sleep(250);
  const img = await cdp.send(
    "Page.captureScreenshot",
    { format: "png", captureBeyondViewport: false },
    session,
  );
  const filePath = `${outDir}/${filename}`;
  fs.writeFileSync(filePath, Buffer.from(img.data, "base64"));
  return {
    file: filename,
    sha256: sha256(filePath),
    bytes: fs.statSync(filePath).size,
  };
}

let serverProc;
let chromeProc;
let cdp;

try {
  const appPort = await getFreePort();
  const chromePort = await getFreePort();
  const baseUrl = `http://127.0.0.1:${appPort}`;
  const jwtSecret = randomBytes(32).toString("hex");
  const password = `Tv6!${randomBytes(8).toString("hex")}`;
  const passwordHash = await hash(password, 10);

  const nextBin = `${repo}/node_modules/next/dist/bin/next`;
  serverProc = spawn(
    process.execPath,
    [nextBin, "start", "-H", "127.0.0.1", "-p", String(appPort)],
    {
      cwd: repo,
      env: {
        ...process.env,
        NODE_ENV: "production",
        DATABASE_URL: `file:${isolatedDbPath}`,
        JWT_SECRET: jwtSecret,
      },
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );

  let ready = false;
  for (let i = 0; i < 80; i++) {
    try {
      const res = await fetch(`${baseUrl}/login`);
      if (res.status < 500) {
        ready = true;
        break;
      }
    } catch {
      // wait for server
    }
    await sleep(200);
  }
  assert(ready, "Next.js production server did not start in time.");

  const chromePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";
  chromeProc = spawn(
    chromePath,
    [
      "--headless=new",
      "--no-first-run",
      "--disable-default-apps",
      "--disable-background-networking",
      "--disable-gpu",
      `--remote-debugging-port=${chromePort}`,
      `--user-data-dir=${workDir}/chrome-profile`,
      "about:blank",
    ],
    { windowsHide: true, stdio: "ignore" },
  );

  let version;
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${chromePort}/json/version`);
      if (res.ok) {
        version = await res.json();
        break;
      }
    } catch {
      // wait for chrome
    }
    await sleep(150);
  }
  assert(version?.webSocketDebuggerUrl, "Chrome CDP endpoint unavailable.");
  cdp = await CDP.connect(version.webSocketDebuggerUrl);

  const target = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", {
    targetId: target.targetId,
    flatten: true,
  });
  await cdp.send("Page.enable", {}, sessionId);
  await cdp.send("Runtime.enable", {}, sessionId);
  await cdp.send("Network.enable", {}, sessionId);
  await cdp.send(
    "Emulation.setDeviceMetricsOverride",
    { width: 1440, height: 1050, deviceScaleFactor: 1, mobile: false },
    sessionId,
  );

  const networkLog = [];
  cdp.on("Network.responseReceived", (params, sId) => {
    if (sId !== sessionId) return;
    if (params.response.url.includes("/api/admin/transactions/")) {
      networkLog.push({
        url: new URL(params.response.url).pathname,
        status: params.response.status,
      });
    }
  });

  const themeResults = [];
  const artifacts = [];
  const uiNotes = [];

  for (const theme of ["light", "dark"]) {
    const tag = `${theme}-${randomUUID().slice(0, 6)}`;
    const category = await prisma.category.create({
      data: { name: `Danh mục TV6 ${tag}`, slug: `tv6-cat-${tag}` },
    });
    const admin = await prisma.user.create({
      data: {
        email: `admin-${tag}@tv6.local`,
        passwordHash,
        fullName: `Admin TV6 (${theme})`,
        role: "ADMIN",
        status: "ACTIVE",
      },
    });
    const seller = await prisma.user.create({
      data: {
        email: `seller-${tag}@tv6.local`,
        passwordHash,
        fullName: "Nguyễn Văn An",
        role: "USER",
        status: "ACTIVE",
      },
    });
    const buyer = await prisma.user.create({
      data: {
        email: `buyer-${tag}@tv6.local`,
        passwordHash,
        fullName: "Trần Thị Bình",
        role: "USER",
        status: "ACTIVE",
      },
    });

    const mainTitle = `MacBook Pro M3 14 inch (${theme.toUpperCase()})`;
    const secondaryTitle = `iPad Pro M2 11 inch (${theme.toUpperCase()})`;
    const mainListing = await prisma.listing.create({
      data: {
        sellerId: seller.id,
        categoryId: category.id,
        title: mainTitle,
        description: "Thiết bị chính phục vụ kiểm thử TC-20.2.6-2.",
        price: 36000000,
        condition: "LIKE_NEW",
        status: "IN_TRANSACTION",
        allowExchange: true,
      },
    });
    const secondaryListing = await prisma.listing.create({
      data: {
        sellerId: buyer.id,
        categoryId: category.id,
        title: secondaryTitle,
        description: "Thiết bị đổi kèm phục vụ kiểm thử TC-20.2.6-2.",
        price: 19000000,
        condition: "GOOD",
        status: "IN_TRANSACTION",
        allowExchange: true,
      },
    });
    const disputeReason = "Hai bên đã đổi máy nhưng một bên chưa bấm xác nhận.";
    const tx = await prisma.transaction.create({
      data: {
        type: "EXCHANGE",
        listingId: mainListing.id,
        secondaryListingId: secondaryListing.id,
        buyerId: buyer.id,
        sellerId: seller.id,
        status: "DISPUTED",
        buyerConfirmed: true,
        sellerConfirmed: false,
        firstConfirmedAt: new Date(Date.now() - 2 * 3600_000),
        disputedAt: new Date(Date.now() - 3600_000),
        disputedById: buyer.id,
        disputeReason,
      },
    });

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: baseUrl },
      body: JSON.stringify({ email: admin.email, password }),
    });
    assert(loginRes.ok, `Admin login failed (${theme}): ${loginRes.status}`);
    const sessionCookie = loginRes.headers
      .getSetCookie()
      .find((c) => c.startsWith("electroswap_session="));
    assert(sessionCookie, "Missing electroswap_session cookie");
    const cookieValue = sessionCookie.split(";")[0].split("=").slice(1).join("=");

    await cdp.send(
      "Network.setCookie",
      {
        name: "electroswap_session",
        value: cookieValue,
        url: baseUrl,
        httpOnly: true,
        sameSite: "Lax",
      },
      sessionId,
    );

    const scriptObj = await cdp.send(
      "Page.addScriptToEvaluateOnNewDocument",
      {
        source: `localStorage.setItem('elade_theme', ${JSON.stringify(theme)}); document.documentElement.classList.toggle('dark', ${theme === "dark"});`,
      },
      sessionId,
    );

    await cdp.send("Page.navigate", { url: `${baseUrl}/admin` }, sessionId);
    await cdp.until(
      sessionId,
      "document.readyState === 'complete' && document.body.innerText.includes('Giao dịch đang xử lý')",
    );
    await sleep(400);

    await clickButtonByText(cdp, sessionId, "Giao dịch đang xử lý");
    await cdp.until(
      sessionId,
      `document.body.innerText.includes(${JSON.stringify(mainTitle)}) && document.body.innerText.includes(${JSON.stringify(secondaryTitle)})`,
    );
    await sleep(300);

    // 1. Screenshot initial DISPUTED EXCHANGE card
    artifacts.push(await capture(cdp, sessionId, `tc-20-2-6-2-disputed-${theme}.png`));

    // Scroll card into view for clear interaction
    const cardSelector = `(() => {
      const cards = [...document.querySelectorAll('div')];
      const match = cards.find(d => d.querySelector('a[href="/listings/${mainListing.id}"]') && d.querySelector('input[type="text"]'));
      return match;
    })()`;

    // 2. Test empty reason guard in UI
    await clickButtonByText(cdp, sessionId, "Chốt hoàn tất", cardSelector);
    await cdp.until(sessionId, "Boolean(document.querySelector('[role=\"dialog\"]'))");
    const confirmModalMeta = await cdp.eval(
      sessionId,
      `(() => {
        const d = document.querySelector('[role="dialog"]');
        const btns = [...d.querySelectorAll('button')].map(b => b.textContent.trim());
        return { text: d.innerText, buttons: btns };
      })()`,
    );
    if (theme === "light" && confirmModalMeta.text.includes("?")) {
      uiNotes.push(
        `Phát hiện lỗi encoding (dấu ?) trong ConfirmDialog do AdminDashboard.tsx (vùng TV8): "${confirmModalMeta.buttons.join(" | ")}".`,
      );
    }

    // Confirm without reason -> expect inline validation alert
    const confirmPointEmpty = await cdp.eval(
      sessionId,
      `(() => {
        const d = document.querySelector('[role="dialog"]');
        const btns = [...d.querySelectorAll('button')];
        const b = btns[btns.length - 1];
        const r = b.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      })()`,
    );
    await clickPoint(cdp, sessionId, confirmPointEmpty);
    await cdp.until(
      sessionId,
      "document.body.innerText.includes('Vui lòng nhập lý do phân xử')",
    );

    const txAfterEmpty = await prisma.transaction.findUnique({
      where: { id: tx.id },
      select: { status: true },
    });
    assert(
      txAfterEmpty?.status === "DISPUTED",
      "Transaction should remain DISPUTED when reason is empty",
    );

    // 3. Fill valid resolution reason and open confirm modal
    const resolutionReason =
      "Admin xác minh hai bên đã bàn giao đủ hai thiết bị trao đổi.";
    await cdp.eval(
      sessionId,
      `(() => {
        const card = ${cardSelector};
        const input = card.querySelector('input[type="text"]');
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, ${JSON.stringify(resolutionReason)});
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      })()`,
    );
    await clickButtonByText(cdp, sessionId, "Chốt hoàn tất", cardSelector);
    await cdp.until(sessionId, "Boolean(document.querySelector('[role=\"dialog\"]'))");
    await sleep(250);
    artifacts.push(await capture(cdp, sessionId, `tc-20-2-6-2-confirm-${theme}.png`));

    // 4. Confirm dispute completion
    const confirmPoint = await cdp.eval(
      sessionId,
      `(() => {
        const d = document.querySelector('[role="dialog"]');
        const btns = [...d.querySelectorAll('button')];
        const b = btns[btns.length - 1];
        const r = b.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      })()`,
    );
    await clickPoint(cdp, sessionId, confirmPoint);
    await cdp.until(
      sessionId,
      "document.body.innerText.includes('Đã phân xử chốt hoàn tất giao dịch tranh chấp.')",
    );
    await sleep(300);
    artifacts.push(await capture(cdp, sessionId, `tc-20-2-6-2-completed-${theme}.png`));

    // 5. Verify DB state
    const updatedTx = await prisma.transaction.findUnique({
      where: { id: tx.id },
      select: {
        status: true,
        buyerConfirmed: true,
        sellerConfirmed: true,
        completedAt: true,
        resolutionType: true,
        resolutionReason: true,
      },
    });
    assert(updatedTx?.status === "COMPLETED", `Expected COMPLETED, got ${updatedTx?.status}`);
    assert(
      updatedTx.buyerConfirmed && updatedTx.sellerConfirmed,
      "Both confirmation flags must be true",
    );
    assert(
      updatedTx.resolutionType === "ADMIN_COMPLETED",
      `Expected ADMIN_COMPLETED, got ${updatedTx.resolutionType}`,
    );
    assert(updatedTx.resolutionReason === resolutionReason, "resolutionReason mismatch");
    assert(Boolean(updatedTx.completedAt), "completedAt must be set");

    const [afterMain, afterSecondary] = await Promise.all([
      prisma.listing.findUnique({
        where: { id: mainListing.id },
        select: { status: true },
      }),
      prisma.listing.findUnique({
        where: { id: secondaryListing.id },
        select: { status: true },
      }),
    ]);
    assert(afterMain?.status === "EXCHANGED", `Main listing expected EXCHANGED, got ${afterMain?.status}`);
    assert(
      afterSecondary?.status === "EXCHANGED",
      `Secondary listing expected EXCHANGED, got ${afterSecondary?.status}`,
    );

    const auditRow = await prisma.adminAuditLog.findFirst({
      where: {
        adminId: admin.id,
        action: "COMPLETE_TRANSACTION",
        targetType: "TRANSACTION",
        targetId: tx.id,
      },
      select: { reason: true, metadataJson: true },
    });
    assert(auditRow, "Missing COMPLETE_TRANSACTION audit log");

    const [buyerNotifCount, sellerNotifCount] = await Promise.all([
      prisma.notification.count({
        where: { userId: buyer.id, type: "TRANSACTION_COMPLETED" },
      }),
      prisma.notification.count({
        where: { userId: seller.id, type: "TRANSACTION_COMPLETED" },
      }),
    ]);
    assert(buyerNotifCount === 1, `Expected 1 buyer notif, got ${buyerNotifCount}`);
    assert(sellerNotifCount === 1, `Expected 1 seller notif, got ${sellerNotifCount}`);

    // 6. Check Audit Log tab in UI
    await clickButtonByText(cdp, sessionId, "Nhật ký kiểm duyệt");
    await cdp.until(
      sessionId,
      `document.body.innerText.includes('Chốt hoàn tất tranh chấp') && document.body.innerText.includes(${JSON.stringify(tx.id)})`,
    );
    await sleep(300);
    artifacts.push(await capture(cdp, sessionId, `tc-20-2-6-2-audit-${theme}.png`));

    await cdp.send(
      "Page.removeScriptToEvaluateOnNewDocument",
      { identifier: scriptObj.identifier },
      sessionId,
    );

    themeResults.push({
      testCase: "TC-20.2.6-2",
      theme,
      status: "Pass",
      transactionId: tx.id,
      mainListing: { id: mainListing.id, status: afterMain.status },
      secondaryListing: { id: secondaryListing.id, status: afterSecondary.status },
      transaction: {
        status: updatedTx.status,
        buyerConfirmed: updatedTx.buyerConfirmed,
        sellerConfirmed: updatedTx.sellerConfirmed,
        resolutionType: updatedTx.resolutionType,
        resolutionReason: updatedTx.resolutionReason,
        completedAt: updatedTx.completedAt?.toISOString() ?? null,
      },
      auditLog: {
        action: "COMPLETE_TRANSACTION",
        reason: auditRow.reason,
        metadata: JSON.parse(auditRow.metadataJson ?? "{}"),
      },
      notifications: { buyer: buyerNotifCount, seller: sellerNotifCount },
      emptyReasonGuard: "Pass",
      confirmDialogButtons: confirmModalMeta.buttons,
    });
    console.log(`PASS TC-20.2.6-2 (${theme})`);
  }

  const resultJson = {
    executedAt: new Date().toISOString(),
    sourceCommit,
    browser: version.Browser,
    nodeVersion: process.version,
    viewport: { width: 1440, height: 1050 },
    isolatedDb: true,
    devDbTouched: false,
    networkRequests: networkLog,
    results: themeResults,
    uiNotes,
    artifacts,
  };
  fs.writeFileSync(`${outDir}/result.json`, JSON.stringify(resultJson, null, 2), "utf8");
  console.log(`Evidence written to ${outDir}`);
} finally {
  await prisma.$disconnect().catch(() => {});
  if (cdp) cdp.close();
  if (chromeProc) chromeProc.kill();
  if (serverProc) serverProc.kill();
  await sleep(300);
  fs.rmSync(workDir, { recursive: true, force: true });
}
