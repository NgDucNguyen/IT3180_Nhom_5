import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { randomBytes } from "node:crypto";

const repo = process.cwd().replaceAll("\\", "/");
const require = createRequire(repo + "/package.json");
const { PrismaClient } = require("@prisma/client");

const EVIDENCE_DATE = "ui-v2-20261221";
const UC_DIRS = {
  uc10: `${repo}/docs/03-kiemthu/use-cases/UC-10-kham-pha-tim-kiem-loc-tin/evidence/${EVIDENCE_DATE}`,
  uc11: `${repo}/docs/03-kiemthu/use-cases/UC-11-so-sanh-cau-hinh-thiet-bi/evidence/${EVIDENCE_DATE}`,
  uc12: `${repo}/docs/03-kiemthu/use-cases/UC-12-luu-tin-yeu-thich/evidence/${EVIDENCE_DATE}`,
  uc13: `${repo}/docs/03-kiemthu/use-cases/UC-13-tro-chuyen-truc-tiep/evidence/${EVIDENCE_DATE}`,
  uc14: `${repo}/docs/03-kiemthu/use-cases/UC-14-xem-ho-so-cong-khai-va-danh-gia/evidence/${EVIDENCE_DATE}`,
};

for (const dir of Object.values(UC_DIRS)) {
  fs.mkdirSync(dir, { recursive: true });
}

const sourceCommit = spawnSync("git", ["rev-parse", "HEAD"], {
  cwd: repo,
  encoding: "utf8",
  windowsHide: true,
}).stdout.trim();

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "tv4-ui-evidence-")).replaceAll("\\", "/");
const isolatedDb = `${tmpDir}/isolated-tv4-ui.db`;
const isolatedDbUrl = `file:${isolatedDb}?connection_limit=1&pool_timeout=10`;

// Khởi tạo CSDL SQLite cô lập theo schema V2 hiện hành, không đụng prisma/dev.db
const prismaCli = path.join(repo, "node_modules", "prisma", "build", "index.js");
const pushRes = spawnSync(
  process.execPath,
  [prismaCli, "db", "push", "--skip-generate", "--accept-data-loss"],
  {
    cwd: repo,
    env: { ...process.env, DATABASE_URL: isolatedDbUrl },
    encoding: "utf8",
    windowsHide: true,
  },
);
if (pushRes.status !== 0) {
  throw new Error(`prisma db push thất bại:\n${pushRes.stderr || pushRes.stdout}`);
}
const tsxCli = path.join(repo, "node_modules", "tsx", "dist", "cli.mjs");
const seedRes = spawnSync(process.execPath, [tsxCli, "prisma/seed.ts"], {
  cwd: repo,
  env: { ...process.env, DATABASE_URL: isolatedDbUrl },
  encoding: "utf8",
  windowsHide: true,
});
if (seedRes.status !== 0) {
  throw new Error(`prisma db seed thất bại:\n${seedRes.stderr || seedRes.stdout}`);
}

const prisma = new PrismaClient({
  datasources: { db: { url: isolatedDbUrl } },
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assert = (cond, msg) => {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
};

const getFreePort = () =>
  new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const p = srv.address().port;
      srv.close(() => resolve(p));
    });
  });

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("Không tìm thấy trình duyệt Chrome/Edge trên máy.");
}

class CDP {
  constructor(socket) {
    this.socket = socket;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    socket.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id) {
        const entry = this.pending.get(msg.id);
        if (!entry) return;
        this.pending.delete(msg.id);
        clearTimeout(entry.timer);
        if (msg.error) entry.reject(new Error(JSON.stringify(msg.error)));
        else entry.resolve(msg.result);
      } else {
        for (const fn of this.listeners.get(msg.method) ?? []) {
          Promise.resolve(fn(msg.params, msg.sessionId)).catch((err) =>
            console.error("CDP EVENT ERROR:", String(err)),
          );
        }
      }
    });
  }

  static async connect(wsUrl) {
    const ws = new WebSocket(wsUrl);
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

  async eval(sessionId, expression) {
    const r = await this.send(
      "Runtime.evaluate",
      { expression, awaitPromise: true, returnByValue: true },
      sessionId,
    );
    if (r.exceptionDetails) {
      throw new Error(
        r.exceptionDetails.exception?.description ??
          JSON.stringify(r.exceptionDetails),
      );
    }
    return r.result?.value;
  }

  async until(sessionId, expression, timeout = 20000, label = expression) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      try {
        if (await this.eval(sessionId, `Boolean(${expression})`)) return;
      } catch {
        // retry
      }
      await sleep(120);
    }
    let snippet = "";
    try {
      snippet = await this.eval(sessionId, "document.body?.innerText?.slice(0, 600) ?? ''");
    } catch {}
    throw new Error(`UI wait timeout (${label}). Body:\n${snippet}`);
  }
}

let serverProc = null;
let chromeProc = null;
let cdp = null;
let sessionId = null;
let baseUrl = "";
const results = [];

async function waitForHttp(url, timeoutMs = 45000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return;
    } catch {}
    await sleep(300);
  }
  throw new Error(`Server không sẵn sàng tại ${url}`);
}

async function setOffline(offline) {
  await cdp.send(
    "Network.emulateNetworkConditions",
    {
      offline,
      latency: 0,
      downloadThroughput: offline ? 0 : -1,
      uploadThroughput: offline ? 0 : -1,
    },
    sessionId,
  );
}

async function navigate(urlPath, waitReady = true) {
  const fullUrl = urlPath.startsWith("http") ? urlPath : `${baseUrl}${urlPath}`;
  await cdp.send("Page.navigate", { url: fullUrl }, sessionId);
  if (waitReady) {
    await sleep(350);
    await cdp.until(
      sessionId,
      `document.readyState === "complete"`,
      20000,
      `readyState complete for ${urlPath}`,
    );
    await sleep(350);
  }
}

async function setTheme(theme) {
  await cdp.eval(
    sessionId,
    `(() => {
      localStorage.setItem("elade_theme", ${JSON.stringify(theme)});
      const root = document.documentElement;
      if (${JSON.stringify(theme)} === "dark") {
        root.classList.add("dark");
        root.dataset.theme = "dark";
        root.style.colorScheme = "dark";
      } else {
        root.classList.remove("dark");
        root.dataset.theme = "light";
        root.style.colorScheme = "light";
      }
    })()`,
  );
  await sleep(180);
}

async function snap(ucKey, filename) {
  await cdp.eval(sessionId, "document.activeElement?.blur()");
  await sleep(120);
  const { data } = await cdp.send(
    "Page.captureScreenshot",
    { format: "png", captureBeyondViewport: false },
    sessionId,
  );
  const fullPath = `${UC_DIRS[ucKey]}/${filename}`;
  fs.writeFileSync(fullPath, Buffer.from(data, "base64"));
  return filename;
}

async function loginAs(email, password = "123456") {
  await setOffline(false);
  await navigate("/");
  const res = await cdp.eval(
    sessionId,
    `(async () => {
      await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
      const r = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: ${JSON.stringify(email)}, password: ${JSON.stringify(password)} })
      });
      return { status: r.status, body: await r.json() };
    })()`,
  );
  assert(res.status === 200, `Đăng nhập ${email} thất bại: ${JSON.stringify(res)}`);
  await cdp.eval(sessionId, `window.dispatchEvent(new Event("elade:auth-changed"))`);
  await sleep(350);
}

async function logout() {
  await setOffline(false);
  await cdp.eval(
    sessionId,
    `fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }).catch(() => null)`,
  );
  await sleep(200);
}

async function prepareFixtures() {
  const mua = await prisma.user.findUnique({ where: { email: "mua@nhom5.vn" } });
  const an = await prisma.user.findUnique({ where: { email: "an@nhom5.vn" } });
  assert(mua && an, "Thiếu tài khoản seed mua@nhom5.vn hoặc an@nhom5.vn");

  const cat = await prisma.category.findFirst({ where: { slug: "dien-thoai" } });
  const brand = await prisma.brand.findFirst({ where: { slug: "apple" } });
  assert(cat, "Thiếu danh mục dien-thoai");

  // Fixture 1: Tin HIDDEN cho TC-12.1.2-1 (Dọn tin đã đóng trong /saved)
  await prisma.listing.upsert({
    where: { id: "lst-tv4-hidden-saved" },
    update: { status: "HIDDEN" },
    create: {
      id: "lst-tv4-hidden-saved",
      sellerId: an.id,
      categoryId: cat.id,
      brandId: brand?.id ?? null,
      title: "iPhone 13 Pro kiểm thử tin đã ẩn TV4",
      description: "Tin đăng dùng riêng để kiểm chứng xóa tin không còn khả dụng trên /saved.",
      price: 12_500_000,
      condition: "GOOD",
      status: "HIDDEN",
      imagesJson: '["/images/placeholder-device.svg"]',
    },
  });

  // Fixture 2: User chưa có avatar/cover và chưa có đánh giá cho TC-14.1.2-1
  await prisma.user.upsert({
    where: { id: "usr-tv4-empty-profile" },
    update: { avatarUrl: null, coverUrl: null },
    create: {
      id: "usr-tv4-empty-profile",
      email: "tv4-empty-profile@nhom5.vn",
      fullName: "Nguyễn Minh Trống",
      passwordHash: an.passwordHash,
      city: "Hà Nội",
      role: "USER",
      status: "ACTIVE",
      avatarUrl: null,
      coverUrl: null,
    },
  });

  // Fixture 3: Giao dịch COMPLETED chưa có đánh giá cho TC-14.2.2-1 & TC-14.2.4-1
  await prisma.listing.upsert({
    where: { id: "lst-tv4-review-sold" },
    update: { status: "SOLD" },
    create: {
      id: "lst-tv4-review-sold",
      sellerId: an.id,
      categoryId: cat.id,
      brandId: brand?.id ?? null,
      title: "iPhone 14 Pro 256GB kiểm thử ReviewModal TV4",
      description: "Thiết bị đã hoàn tất giao dịch để kiểm chứng ReviewModal.",
      price: 16_900_000,
      condition: "LIKE_NEW",
      status: "SOLD",
      imagesJson: '["/images/placeholder-device.svg"]',
    },
  });

  await prisma.review.deleteMany({ where: { transactionId: "tx-tv4-review-ui" } });
  await prisma.transaction.upsert({
    where: { id: "tx-tv4-review-ui" },
    update: {
      status: "COMPLETED",
      buyerConfirmed: true,
      sellerConfirmed: true,
      completedAt: new Date(),
    },
    create: {
      id: "tx-tv4-review-ui",
      type: "PURCHASE",
      listingId: "lst-tv4-review-sold",
      buyerId: mua.id,
      sellerId: an.id,
      buyerConfirmed: true,
      sellerConfirmed: true,
      status: "COMPLETED",
      completedAt: new Date(),
    },
  });

  // Đảm bảo lst-tab-s9 đang ở PENDING cho TC-10.2.2-1
  const tabS9 = await prisma.listing.findUnique({
    where: { id: "lst-tab-s9" },
    select: { id: true, status: true, seller: { select: { email: true } } },
  });
  assert(tabS9 && tabS9.status === "PENDING", "lst-tab-s9 phải ở trạng thái PENDING");

  return { mua, an, tabS9OwnerEmail: tabS9.seller.email };
}

async function resetCartFixtureForTc12(muaId) {
  await prisma.cartItem.deleteMany({ where: { userId: muaId } });
  await prisma.cartItem.createMany({
    data: [
      { userId: muaId, listingId: "lst-iphone15pm" },
      { userId: muaId, listingId: "lst-tv4-hidden-saved" },
    ],
  });
}

async function runSuiteForTheme(theme, fixtures) {
  console.log(`\n========== CHẠY BỘ KIỂM CHỨNG TV4 (${theme.toUpperCase()}) ==========`);

  // ------------------------------------------------------------------
  // 1. TC-10.1.2-1: Chuyển view=list, tìm từ khóa rỗng, bấm Xóa bộ lọc
  // ------------------------------------------------------------------
  await logout();
  await navigate("/listings?category=dien-thoai&allowExchange=true");
  await setTheme(theme);
  await cdp.until(sessionId, `document.querySelectorAll("article").length > 0`, 15000, "listings grid loaded");

  // Bấm nút chuyển sang dạng Danh sách
  await cdp.eval(
    sessionId,
    `(() => {
      const btn = document.querySelector('button[title="Dạng danh sách"]');
      if (!btn) throw new Error("Không tìm thấy nút chuyển chế độ Danh sách");
      btn.click();
    })()`,
  );
  await cdp.until(sessionId, `location.search.includes("view=list")`, 15000, "URL view=list");
  await sleep(450);
  const listUrl = await cdp.eval(sessionId, "location.search");
  assert(
    listUrl.includes("view=list") &&
      listUrl.includes("category=dien-thoai") &&
      listUrl.includes("allowExchange=true"),
    `URL list bị mất bộ lọc: ${listUrl}`,
  );
  const s10_1_2_list = await snap("uc10", `tc-10-1-2-list-${theme}.png`);

  // Nhập từ khóa không khớp để xem màn hình rỗng
  await cdp.eval(
    sessionId,
    `(() => {
      const input = document.querySelector('main input[type="search"], main input[type="text"], main input[placeholder*="Tìm"]');
      if (!input) throw new Error("Không tìm thấy ô tìm kiếm trong /listings");
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      setter.call(input, "khongcotindangnaokhopxyz999");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.form.requestSubmit();
    })()`,
  );
  await cdp.until(
    sessionId,
    `document.body.innerText.includes("Không tìm thấy thiết bị phù hợp")`,
    15000,
    "empty state on /listings",
  );
  await sleep(350);
  const hasEmptySvg = await cdp.eval(
    sessionId,
    `Boolean(document.querySelector('main svg'))`,
  );
  assert(hasEmptySvg, "Không thấy minh họa trạng thái rỗng trên /listings");
  const s10_1_2_empty = await snap("uc10", `tc-10-1-2-empty-${theme}.png`);

  // Bấm nút Xóa bộ lọc (hoặc Xem tất cả thiết bị)
  await cdp.eval(
    sessionId,
    `(() => {
      const target = [...document.querySelectorAll("button, a")].find((el) => {
        const t = (el.innerText || "").trim();
        return t.includes("Xóa bộ lọc") || t.includes("Xem tất cả thiết bị");
      });
      if (!target) throw new Error("Không tìm thấy nút Xóa bộ lọc");
      target.click();
    })()`,
  );
  await cdp.until(
    sessionId,
    `location.pathname === "/listings" && !location.search.includes("khongcotindangnaokhopxyz999") && document.querySelectorAll("article").length > 0`,
    15000,
    "listings restored after clear filter",
  );
  await sleep(350);
  const restoredCount = await cdp.eval(sessionId, `document.querySelectorAll("article").length`);
  assert(restoredCount > 0, "Sau khi xóa bộ lọc không tải lại được tin ACTIVE");
  const s10_1_2_cleared = await snap("uc10", `tc-10-1-2-cleared-${theme}.png`);
  results.push({
    tc: "TC-10.1.2-1",
    theme,
    status: "Pass",
    checks: { listUrl, hasEmptySvg, restoredCount },
    screenshots: [s10_1_2_list, s10_1_2_empty, s10_1_2_cleared],
  });
  console.log("PASS TC-10.1.2-1", theme);

  // ------------------------------------------------------------------
  // 2. TC-10.1.4-1: Lỗi server khi truy cập /listings -> listings/error.tsx + Thử lại
  // ------------------------------------------------------------------
  await prisma.$executeRawUnsafe("ALTER TABLE listings RENAME TO listings_broken_tmp");
  try {
    await navigate("/listings");
    await setTheme(theme);
    await cdp.until(
      sessionId,
      `document.body.innerText.includes("Không thể tải danh sách thiết bị điện tử") && document.body.innerText.includes("Thử lại")`,
      15000,
      "listings/error.tsx boundary",
    );
    await sleep(300);
    const s10_1_4_err = await snap("uc10", `tc-10-1-4-error-${theme}.png`);

    // Phục hồi bảng listings và bấm Thử lại
    await prisma.$executeRawUnsafe("ALTER TABLE listings_broken_tmp RENAME TO listings");
    await cdp.eval(
      sessionId,
      `(() => {
        const btn = [...document.querySelectorAll("button")].find((b) => b.innerText.includes("Thử lại"));
        if (!btn) throw new Error("Không thấy nút Thử lại");
        btn.click();
      })()`,
    );
    await cdp.until(
      sessionId,
      `document.querySelectorAll("article").length > 0`,
      15000,
      "listings recovered after retry",
    );
    await sleep(350);
    const s10_1_4_rec = await snap("uc10", `tc-10-1-4-recovered-${theme}.png`);
    results.push({
      tc: "TC-10.1.4-1",
      theme,
      status: "Pass",
      checks: { boundaryRendered: true, recoveredListings: true },
      screenshots: [s10_1_4_err, s10_1_4_rec],
    });
    console.log("PASS TC-10.1.4-1", theme);
  } finally {
    // Bảo đảm luôn khôi phục tên bảng nếu có lỗi
    try {
      await prisma.$executeRawUnsafe("ALTER TABLE listings_broken_tmp RENAME TO listings");
    } catch {}
  }

  // ------------------------------------------------------------------
  // 3. TC-10.2.2-1: Chủ tin hoặc ADMIN mở /listings/lst-tab-s9 (PENDING)
  // ------------------------------------------------------------------
  await loginAs("admin@nhom5.vn");
  await navigate("/listings/lst-tab-s9");
  await setTheme(theme);
  await cdp.until(
    sessionId,
    `document.body.innerText.includes("Galaxy Tab S9") && document.body.innerText.includes("Chờ duyệt")`,
    15000,
    "admin sees PENDING listing",
  );
  await sleep(300);
  const s10_2_2_admin = await snap("uc10", `tc-10-2-2-admin-${theme}.png`);

  await loginAs(fixtures.tabS9OwnerEmail);
  await navigate("/listings/lst-tab-s9");
  await setTheme(theme);
  await cdp.until(
    sessionId,
    `document.body.innerText.includes("Galaxy Tab S9") && document.body.innerText.includes("Chờ duyệt")`,
    15000,
    "owner sees PENDING listing",
  );
  await sleep(300);
  const s10_2_2_owner = await snap("uc10", `tc-10-2-2-owner-${theme}.png`);
  results.push({
    tc: "TC-10.2.2-1",
    theme,
    status: "Pass",
    checks: { adminVisible: true, ownerVisible: true, statusBadge: "Chờ duyệt" },
    screenshots: [s10_2_2_admin, s10_2_2_owner],
  });
  console.log("PASS TC-10.2.2-1", theme);

  // ------------------------------------------------------------------
  // 4. TC-11.1.2-1: Mở /compare không ?ids= -> tự khôi phục từ localStorage & bật "Chỉ hiện thông số khác biệt"
  // ------------------------------------------------------------------
  await logout();
  await navigate("/");
  await setTheme(theme);
  await cdp.eval(
    sessionId,
    `localStorage.setItem("elade_compare_listings_v1", JSON.stringify([
      { id: "lst-iphone15pm", title: "iPhone 15 Pro Max", price: 25900000, image: "/images/placeholder-device.svg", categoryName: "Điện thoại" },
      { id: "lst-xiaomi14", title: "Xiaomi 14", price: 15500000, image: "/images/placeholder-device.svg", categoryName: "Điện thoại" }
    ]))`,
  );
  await navigate("/compare");
  await setTheme(theme);
  await cdp.until(
    sessionId,
    `location.search.includes("ids=") && document.querySelectorAll("table tbody tr").length > 5`,
    15000,
    "compare auto-redirect from localStorage",
  );
  await sleep(350);
  const compareUrl = await cdp.eval(sessionId, "location.search");
  const rowsBefore = await cdp.eval(sessionId, `document.querySelectorAll("table tbody tr").length`);

  // Bật checkbox "Chỉ hiện thông số khác biệt"
  await cdp.eval(
    sessionId,
    `(() => {
      const cb = document.querySelector('input[type="checkbox"]');
      if (!cb) throw new Error("Không tìm thấy checkbox Chỉ hiện thông số khác biệt");
      cb.click();
    })()`,
  );
  await sleep(300);
  const rowsAfter = await cdp.eval(sessionId, `document.querySelectorAll("table tbody tr").length`);
  const checkedState = await cdp.eval(
    sessionId,
    `Boolean(document.querySelector('input[type="checkbox"]')?.checked)`,
  );
  assert(checkedState && rowsAfter < rowsBefore, `Bộ lọc khác biệt không giảm dòng: before=${rowsBefore}, after=${rowsAfter}`);
  const s11_1_2 = await snap("uc11", `tc-11-1-2-diff-${theme}.png`);
  results.push({
    tc: "TC-11.1.2-1",
    theme,
    status: "Pass",
    checks: { compareUrl, rowsBefore, rowsAfter, checkedState },
    screenshots: [s11_1_2],
  });
  console.log("PASS TC-11.1.2-1", theme);

  // ------------------------------------------------------------------
  // 5. TC-11.1.4-1: Tải /compare?ids=... khi offline -> localStorage giữ nguyên -> tải lại khi online
  // ------------------------------------------------------------------
  await setOffline(true);
  await navigate(`/compare${compareUrl}`, false);
  await sleep(1000);
  const s11_1_4_off = await snap("uc11", `tc-11-1-4-offline-${theme}.png`);

  await setOffline(false);
  await navigate(`/compare${compareUrl}`);
  await setTheme(theme);
  await cdp.until(
    sessionId,
    `document.querySelectorAll("table tbody tr").length > 5`,
    15000,
    "compare recovered online",
  );
  const storedAfterReload = await cdp.eval(
    sessionId,
    `JSON.parse(localStorage.getItem("elade_compare_listings_v1") || "[]").map(x => x.id)`,
  );
  assert(
    storedAfterReload.length === 2,
    `localStorage compare bị mất sau offline/reload: ${JSON.stringify(storedAfterReload)}`,
  );
  const s11_1_4_rec = await snap("uc11", `tc-11-1-4-recovered-${theme}.png`);
  results.push({
    tc: "TC-11.1.4-1",
    theme,
    status: "Pass",
    checks: { storedAfterReload },
    screenshots: [s11_1_4_off, s11_1_4_rec],
  });
  console.log("PASS TC-11.1.4-1", theme);

  // ------------------------------------------------------------------
  // 6. TC-12.1.2-1: Trang /saved có 1 tin ACTIVE + 1 tin HIDDEN -> bấm "Dọn tin đã đóng"
  // ------------------------------------------------------------------
  await resetCartFixtureForTc12(fixtures.mua.id);
  await loginAs("mua@nhom5.vn");
  await navigate("/saved");
  await setTheme(theme);
  await cdp.until(
    sessionId,
    `document.body.innerText.includes("Dọn tin đã đóng") && document.body.innerText.includes("1 tin đang mở bán")`,
    15000,
    "/saved loaded with unavailable item",
  );
  await sleep(300);
  const s12_1_2_before = await snap("uc12", `tc-12-1-2-before-${theme}.png`);

  await cdp.eval(
    sessionId,
    `(() => {
      const btn = [...document.querySelectorAll("button")].find((b) => b.innerText.includes("Dọn tin đã đóng"));
      if (!btn) throw new Error("Không thấy nút Dọn tin đã đóng");
      btn.click();
    })()`,
  );
  await cdp.until(
    sessionId,
    `!document.body.innerText.includes("Dọn tin đã đóng") && !document.body.innerText.includes("iPhone 13 Pro kiểm thử tin đã ẩn TV4") && document.body.innerText.includes("1 tin đang mở bán")`,
    15000,
    "unavailable item cleaned on /saved",
  );
  await sleep(300);
  const remainingCartCount = await prisma.cartItem.count({ where: { userId: fixtures.mua.id } });
  assert(remainingCartCount === 1, `DB phải còn đúng 1 CartItem ACTIVE, hiện có ${remainingCartCount}`);
  const s12_1_2_after = await snap("uc12", `tc-12-1-2-after-${theme}.png`);
  results.push({
    tc: "TC-12.1.2-1",
    theme,
    status: "Pass",
    checks: { remainingCartCount },
    screenshots: [s12_1_2_before, s12_1_2_after],
  });
  console.log("PASS TC-12.1.2-1", theme);

  // ------------------------------------------------------------------
  // 7. TC-12.1.4-1: Bấm nút trái tim lưu tin khi mạng offline
  // ------------------------------------------------------------------
  await prisma.cartItem.deleteMany({ where: { userId: fixtures.mua.id } });
  await navigate("/listings");
  await setTheme(theme);
  await cdp.until(
    sessionId,
    `document.querySelector('button[aria-label="Lưu tin này"]') !== null`,
    15000,
    "heart save button visible on /listings",
  );
  await setOffline(true);
  await cdp.eval(
    sessionId,
    `(() => {
      const btn = document.querySelector('button[aria-label="Lưu tin này"]');
      btn.setAttribute("data-tv4-target", "1");
      btn.click();
    })()`,
  );
  await cdp.until(
    sessionId,
    `(() => {
      const btn = document.querySelector('button[data-tv4-target="1"]');
      const alert = document.querySelector('[role="alert"]');
      return btn && !btn.disabled && btn.getAttribute("aria-pressed") === "false" && alert && alert.innerText.includes("Không thể kết nối");
    })()`,
    15000,
    "heart button unlocked + offline alert shown",
  );
  const heartCheck = await cdp.eval(
    sessionId,
    `(() => {
      const btn = document.querySelector('button[data-tv4-target="1"]');
      const alert = document.querySelector('[role="alert"]');
      return {
        disabled: btn.disabled,
        ariaPressed: btn.getAttribute("aria-pressed"),
        alertText: alert?.innerText?.trim() ?? ""
      };
    })()`,
  );
  const s12_1_4 = await snap("uc12", `tc-12-1-4-offline-${theme}.png`);
  await setOffline(false);
  results.push({
    tc: "TC-12.1.4-1",
    theme,
    status: "Pass",
    checks: heartCheck,
    screenshots: [s12_1_4],
  });
  console.log("PASS TC-12.1.4-1", theme);

  // ------------------------------------------------------------------
  // 8. TC-13.1.4-1: Gửi tin nhắn trên FloatingChatWidget khi mạng offline
  // ------------------------------------------------------------------
  await navigate("/listings/lst-iphone15pm");
  await setTheme(theme);
  await cdp.until(
    sessionId,
    `[...document.querySelectorAll("button")].some(b => b.innerText.includes("Chat với người bán") || b.innerText.includes("Nhắn tin"))`,
    15000,
    "chat button on listing detail",
  );
  await cdp.eval(
    sessionId,
    `(() => {
      const btn = [...document.querySelectorAll("button")].find(
        b => b.innerText.includes("Chat với người bán") || b.innerText.includes("Nhắn tin")
      );
      if (!btn) throw new Error("Không tìm thấy nút Chat với người bán");
      btn.click();
    })()`,
  );
  await cdp.until(
    sessionId,
    `document.querySelector('aside input[placeholder="Nhập tin nhắn..."]') !== null`,
    15000,
    "FloatingChatWidget opened",
  );
  await sleep(450);

  const draftText = `Tin nhắn kiểm thử offline ${theme}`;
  await cdp.eval(
    sessionId,
    `(() => {
      const input = document.querySelector('aside input[placeholder="Nhập tin nhắn..."]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      setter.call(input, ${JSON.stringify(draftText)});
      input.dispatchEvent(new Event("input", { bubbles: true }));
    })()`,
  );
  await setOffline(true);
  await cdp.eval(
    sessionId,
    `document.querySelector('aside button[aria-label="Gửi tin nhắn"]').click()`,
  );
  await cdp.until(
    sessionId,
    `(() => {
      const input = document.querySelector('aside input[placeholder="Nhập tin nhắn..."]');
      const alert = document.querySelector('aside [role="alert"]');
      const sendBtn = document.querySelector('aside button[aria-label="Gửi tin nhắn"]');
      return input && input.value === ${JSON.stringify(draftText)} && alert && alert.innerText.includes("Không thể kết nối") && !sendBtn.disabled;
    })()`,
    15000,
    "FloatingChatWidget preserves draft and shows offline alert",
  );
  const chatCheck = await cdp.eval(
    sessionId,
    `({
      draftPreserved: document.querySelector('aside input[placeholder="Nhập tin nhắn..."]').value,
      alertText: document.querySelector('aside [role="alert"]').innerText.trim(),
      sendUnlocked: !document.querySelector('aside button[aria-label="Gửi tin nhắn"]').disabled
    })`,
  );
  const s13_1_4 = await snap("uc13", `tc-13-1-4-offline-${theme}.png`);
  await setOffline(false);
  results.push({
    tc: "TC-13.1.4-1",
    theme,
    status: "Pass",
    checks: chatCheck,
    screenshots: [s13_1_4],
  });
  console.log("PASS TC-13.1.4-1", theme);

  // ------------------------------------------------------------------
  // 9. TC-14.1.2-1: Hồ sơ công khai chưa có avatar/cover & chưa có đánh giá
  // ------------------------------------------------------------------
  await navigate("/users/usr-tv4-empty-profile");
  await setTheme(theme);
  await cdp.until(
    sessionId,
    `document.body.innerText.includes("Nguyễn Minh Trống") && document.body.innerText.includes("Đánh giá")`,
    15000,
    "empty profile loaded",
  );
  await sleep(300);
  const emptyProfileCheck = await cdp.eval(
    sessionId,
    `(() => {
      const text = document.body.innerText;
      const svgs = document.querySelectorAll("main svg").length;
      return {
        hasName: text.includes("Nguyễn Minh Trống"),
        hasEmptyReviews: text.includes("Chưa có đánh giá"),
        svgCount: svgs
      };
    })()`,
  );
  assert(
    emptyProfileCheck.hasName && emptyProfileCheck.hasEmptyReviews && emptyProfileCheck.svgCount >= 2,
    `Kiểm tra trang hồ sơ rỗng thất bại: ${JSON.stringify(emptyProfileCheck)}`,
  );
  const s14_1_2 = await snap("uc14", `tc-14-1-2-empty-profile-${theme}.png`);
  results.push({
    tc: "TC-14.1.2-1",
    theme,
    status: "Pass",
    checks: emptyProfileCheck,
    screenshots: [s14_1_2],
  });
  console.log("PASS TC-14.1.2-1", theme);

  // ------------------------------------------------------------------
  // 10. TC-14.1.3-1: GET /api/reviews thiếu userId -> 400 & /users/khong-ton-tai -> 404
  // ------------------------------------------------------------------
  const apiRes = await fetch(`${baseUrl}/api/reviews`);
  const apiJson = await apiRes.json();
  assert(
    apiRes.status === 400 && apiJson?.error?.code === "VALIDATION_ERROR",
    `GET /api/reviews phải trả 400 VALIDATION_ERROR, nhận ${apiRes.status} ${JSON.stringify(apiJson)}`,
  );
  const page404Res = await fetch(`${baseUrl}/users/khong-ton-tai`);
  assert(page404Res.status === 404, `/users/khong-ton-tai phải trả HTTP 404, nhận ${page404Res.status}`);

  await navigate("/users/khong-ton-tai");
  await setTheme(theme);
  await cdp.until(
    sessionId,
    `document.body.innerText.includes("404") || document.body.innerText.includes("Không tìm thấy")`,
    15000,
    "404 page on /users/khong-ton-tai",
  );
  await sleep(300);
  const s14_1_3 = await snap("uc14", `tc-14-1-3-notfound-${theme}.png`);
  results.push({
    tc: "TC-14.1.3-1",
    theme,
    status: "Pass",
    checks: { apiStatus: apiRes.status, apiErrorCode: apiJson.error.code, pageStatus: page404Res.status },
    screenshots: [s14_1_3],
  });
  console.log("PASS TC-14.1.3-1", theme);

  // ------------------------------------------------------------------
  // 11. TC-14.2.2-1: Mở ReviewModal trên /transactions, bấm Esc -> đóng modal, không gọi POST /api/reviews
  // ------------------------------------------------------------------
  await navigate("/transactions");
  await setTheme(theme);
  await cdp.until(
    sessionId,
    `[...document.querySelectorAll("button")].some(b => b.innerText.includes("Đánh giá"))`,
    15000,
    "Đánh giá button visible on /transactions",
  );
  // Theo dõi mọi lần gọi POST /api/reviews
  await cdp.eval(
    sessionId,
    `(() => {
      window.__tv4ReviewPostCount = 0;
      const origFetch = window.fetch.bind(window);
      window.__tv4OrigFetch = origFetch;
      window.fetch = (...args) => {
        const url = String(args[0] ?? "");
        const method = String(args[1]?.method ?? "GET").toUpperCase();
        if (url.includes("/api/reviews") && method === "POST") {
          window.__tv4ReviewPostCount += 1;
        }
        return origFetch(...args);
      };
    })()`,
  );

  // Mở ReviewModal
  await cdp.eval(
    sessionId,
    `(() => {
      const btn = [...document.querySelectorAll("button")].find(b => b.innerText.includes("Đánh giá"));
      btn.click();
    })()`,
  );
  await cdp.until(
    sessionId,
    `document.querySelector('[role="dialog"]') !== null && document.body.innerText.includes("Gửi đánh giá")`,
    15000,
    "ReviewModal opened",
  );
  await sleep(250);
  const s14_2_2_open = await snap("uc14", `tc-14-2-2-modal-open-${theme}.png`);

  // Bấm phím Escape
  await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }, sessionId);
  await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }, sessionId);
  await cdp.until(
    sessionId,
    `document.querySelector('[role="dialog"]') === null && [...document.querySelectorAll("button")].some(b => b.innerText.includes("Đánh giá"))`,
    15000,
    "ReviewModal closed via Escape",
  );
  const postCountAfterEsc = await cdp.eval(sessionId, "window.__tv4ReviewPostCount");
  assert(postCountAfterEsc === 0, `Không được gọi POST /api/reviews khi đóng modal, đếm=${postCountAfterEsc}`);
  const s14_2_2_closed = await snap("uc14", `tc-14-2-2-modal-closed-${theme}.png`);
  results.push({
    tc: "TC-14.2.2-1",
    theme,
    status: "Pass",
    checks: { postCountAfterEsc, reviewButtonStillVisible: true },
    screenshots: [s14_2_2_open, s14_2_2_closed],
  });
  console.log("PASS TC-14.2.2-1", theme);

  // ------------------------------------------------------------------
  // 12. TC-14.2.4-1: Gửi đánh giá trong ReviewModal khi mạng offline
  // ------------------------------------------------------------------
  await cdp.eval(
    sessionId,
    `(() => {
      const btn = [...document.querySelectorAll("button")].find(b => b.innerText.includes("Đánh giá"));
      btn.click();
    })()`,
  );
  await cdp.until(
    sessionId,
    `document.querySelector('[role="dialog"]') !== null`,
    15000,
    "ReviewModal reopened for offline test",
  );
  const commentText = `Kiểm thử đánh giá offline ${theme} - giữ nguyên nội dung`;
  await cdp.eval(
    sessionId,
    `(() => {
      const star4 = document.querySelector('[role="dialog"] button[aria-label="4 sao"]');
      if (star4) star4.click();
      const ta = document.querySelector('[role="dialog"] textarea');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
      setter.call(ta, ${JSON.stringify(commentText)});
      ta.dispatchEvent(new Event("input", { bubbles: true }));
    })()`,
  );
  await setOffline(true);
  await cdp.eval(
    sessionId,
    `(() => {
      const btn = [...document.querySelectorAll('[role="dialog"] button')].find(b => b.innerText.includes("Gửi đánh giá"));
      btn.click();
    })()`,
  );
  await cdp.until(
    sessionId,
    `(() => {
      const dialog = document.querySelector('[role="dialog"]');
      const alert = dialog?.querySelector('[role="alert"]');
      const submitBtn = [...(dialog?.querySelectorAll("button") ?? [])].find(b => b.innerText.includes("Gửi đánh giá"));
      const ta = dialog?.querySelector("textarea");
      return alert && alert.innerText.includes("Không thể kết nối") && submitBtn && !submitBtn.disabled && ta?.value === ${JSON.stringify(commentText)};
    })()`,
    15000,
    "ReviewModal offline error preserves form and unlocks submit",
  );
  const reviewOfflineCheck = await cdp.eval(
    sessionId,
    `(() => {
      const dialog = document.querySelector('[role="dialog"]');
      return {
        ratingLabel: dialog.innerText.includes("4/5 - Hài lòng"),
        commentPreserved: dialog.querySelector("textarea").value,
        alertText: dialog.querySelector('[role="alert"]').innerText.trim(),
        submitUnlocked: ![...dialog.querySelectorAll("button")].find(b => b.innerText.includes("Gửi đánh giá")).disabled
      };
    })()`,
  );
  assert(reviewOfflineCheck.ratingLabel, "Số sao 4/5 không được giữ nguyên sau lỗi mạng");
  const s14_2_4 = await snap("uc14", `tc-14-2-4-offline-${theme}.png`);
  await setOffline(false);
  results.push({
    tc: "TC-14.2.4-1",
    theme,
    status: "Pass",
    checks: reviewOfflineCheck,
    screenshots: [s14_2_4],
  });
  console.log("PASS TC-14.2.4-1", theme);
}

async function main() {
  const fixtures = await prepareFixtures();
  const appPort = await getFreePort();
  const cdpPort = await getFreePort();
  baseUrl = `http://127.0.0.1:${appPort}`;

  const nextBin = path.join(repo, "node_modules", "next", "dist", "bin", "next");
  serverProc = spawn(process.execPath, [nextBin, "start", "-H", "127.0.0.1", "-p", String(appPort)], {
    cwd: repo,
    env: {
      ...process.env,
      DATABASE_URL: `file:${isolatedDb}`,
      JWT_SECRET: randomBytes(32).toString("hex"),
      NODE_ENV: "production",
    },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });

  serverProc.stderr.on("data", (d) => {
    const s = String(d);
    if (!s.includes("no such table: listings")) process.stderr.write(`[next] ${s}`);
  });

  await waitForHttp(`${baseUrl}/api/categories`);
  console.log(`Next.js production server ready at ${baseUrl}`);

  const chromePath = findChrome();
  const chromeProfile = `${tmpDir}/chrome-profile`;
  chromeProc = spawn(
    chromePath,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--window-size=1366,900",
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${chromeProfile}`,
      "about:blank",
    ],
    { stdio: "ignore", windowsHide: true },
  );

  let wsUrl = "";
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${cdpPort}/json/version`);
      if (res.ok) {
        const info = await res.json();
        wsUrl = info.webSocketDebuggerUrl;
        break;
      }
    } catch {}
    await sleep(200);
  }
  assert(wsUrl, "Không kết nối được Chrome CDP");

  cdp = await CDP.connect(wsUrl);
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const attached = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  sessionId = attached.sessionId;
  await cdp.send("Page.enable", {}, sessionId);
  await cdp.send("Runtime.enable", {}, sessionId);
  await cdp.send("Network.enable", {}, sessionId);
  await cdp.send(
    "Emulation.setDeviceMetricsOverride",
    { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false },
    sessionId,
  );

  await runSuiteForTheme("light", fixtures);
  await runSuiteForTheme("dark", fixtures);

  const summary = {
    executedAt: new Date().toISOString(),
    sourceCommit,
    isolatedDatabaseUsed: true,
    totalRuns: results.length,
    passedRuns: results.filter((r) => r.status === "Pass").length,
    themes: ["light", "dark"],
    testCasesCovered: [...new Set(results.map((r) => r.tc))],
    results,
  };

  fs.writeFileSync(
    `${UC_DIRS.uc10}/result.json`,
    JSON.stringify(summary, null, 2) + "\n",
    "utf8",
  );
  console.log(`\nHOÀN TẤT: ${summary.passedRuns}/${summary.totalRuns} lượt Pass!`);
}

main()
  .catch((err) => {
    console.error("FAIL:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await prisma.$disconnect();
    } catch {}
    try {
      chromeProc?.kill("SIGKILL");
    } catch {}
    try {
      serverProc?.kill("SIGKILL");
    } catch {}
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {}
  });
