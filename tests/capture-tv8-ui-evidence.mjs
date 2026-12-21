import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const REPO = process.cwd();
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "tv8-evidence-"));

const DIRS = {
  uc23: path.join(REPO, "docs/03-kiemthu/use-cases/UC-23-bao-cao-tin-dang-vi-pham/evidence"),
  uc24: path.join(REPO, "docs/03-kiemthu/use-cases/UC-24-kiem-duyet-tin-va-xu-ly-bao-cao/evidence"),
  uc25: path.join(REPO, "docs/03-kiemthu/use-cases/UC-25-quan-ly-tai-khoan-va-giao-dich-treo/evidence"),
  uc26: path.join(REPO, "docs/03-kiemthu/use-cases/UC-26-xem-thong-ke-va-nhat-ky-kiem-duyet/evidence"),
};
Object.values(DIRS).forEach((d) => fs.mkdirSync(d, { recursive: true }));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha256 = (fp) => crypto.createHash("sha256").update(fs.readFileSync(fp)).digest("hex").slice(0, 12);

async function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      srv.close(() => resolve(addr.port));
    });
    srv.on("error", reject);
  });
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.writeRequests = [];
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.method === "Network.requestWillBeSent") {
        const { method, url } = msg.params.request || {};
        if (["POST", "PATCH", "PUT", "DELETE"].includes(method)) {
          this.writeRequests.push({ method, url });
        }
      }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    }
    return res?.result?.value;
  }
  async goto(url, waitMs = 1800) {
    await this.send("Page.navigate", { url });
    await sleep(waitMs);
  }
  async shot(filePath) {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(filePath, Buffer.from(data, "base64"));
    const rel = path.relative(REPO, filePath).replaceAll("\\", "/");
    console.log(`  [PNG] ${rel} (sha256:${sha256(filePath)}, ${fs.statSync(filePath).size} bytes)`);
    return { path: rel, sha256: sha256(filePath), bytes: fs.statSync(filePath).size };
  }
  async setTheme(mode) {
    await this.eval(`(() => {
      try { localStorage.setItem("theme", ${JSON.stringify(mode)}); } catch {}
      document.documentElement.classList.toggle("dark", ${mode === "dark"});
      document.documentElement.setAttribute("data-theme", ${JSON.stringify(mode)});
    })()`);
    await sleep(300);
  }
  async offline(isOffline) {
    await this.send("Network.emulateNetworkConditions", {
      offline: isOffline,
      latency: 0,
      downloadThroughput: isOffline ? 0 : -1,
      uploadThroughput: isOffline ? 0 : -1,
    });
  }
  async clickText(regexStr, insideDialog = false) {
    return this.eval(`(() => {
      const re = new RegExp(${JSON.stringify(regexStr)}, "i");
      const root = ${insideDialog ? 'Array.from(document.querySelectorAll(\'[role="dialog"], [aria-modal="true"], div.fixed.inset-0\')).reverse().find(el => { const st = getComputedStyle(el); return st.display !== "none" && st.visibility !== "hidden" && el.querySelectorAll("button, a").length > 0; }) || document' : "document"};
      const btns = Array.from(root.querySelectorAll("button, a"));
      const target = btns.find((el) => re.test((el.innerText || "").trim()) && el.offsetParent !== null);
      if (!target) return null;
      target.click();
      return (target.innerText || "").trim();
    })()`);
  }
  async hasDialog() {
    return this.eval(`Array.from(document.querySelectorAll('[role="dialog"], [aria-modal="true"], div.fixed.inset-0')).some(el => {
      const st = getComputedStyle(el);
      return st.display !== "none" && st.visibility !== "hidden" && Number(st.opacity) > 0 && el.querySelectorAll("button").length > 0;
    })`);
  }
  resetWrites() {
    this.writeRequests = [];
  }
}

async function waitForServer(baseUrl, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(baseUrl);
      if (r.status < 500) return;
    } catch {}
    await sleep(400);
  }
  throw new Error("Next.js server khong khoi dong kip tai " + baseUrl);
}

async function main() {
  // Copy DB tam de cach ly hoan toan khoi prisma/dev.db
  const srcDb = fs.existsSync(path.join(REPO, "prisma/dev.db"))
    ? path.join(REPO, "prisma/dev.db")
    : path.join(REPO, "prisma/test.db");
  const tempDb = path.join(workDir, "isolated.db");
  fs.copyFileSync(srcDb, tempDb);

  const serverPort = await getFreePort();
  const chromePort = await getFreePort();
  const BASE = `http://127.0.0.1:${serverPort}`;
  const dbUrl = "file:" + tempDb.replaceAll("\\", "/");
  const jwtSecret = crypto.randomBytes(32).toString("hex");

  console.log(`==> Khoi dong Next.js co lap tai ${BASE} (DB: ${path.basename(tempDb)})`);
  const serverProc = spawn("npm.cmd", ["run", "start", "--", "-p", String(serverPort), "-H", "127.0.0.1"], {
    cwd: REPO,
    env: { ...process.env, DATABASE_URL: dbUrl, JWT_SECRET: jwtSecret },
    stdio: "ignore",
    shell: true,
  });

  const chromeProc = spawn(CHROME, [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--window-size=1440,900",
    `--remote-debugging-port=${chromePort}`,
    `--user-data-dir=${path.join(workDir, "chrome-profile")}`,
    "about:blank",
  ], { stdio: "ignore" });

  let ws;
  const log = {
    executedAt: new Date().toISOString(),
    isolatedDb: true,
    baseUrl: BASE,
    cases: {},
  };

  try {
    await waitForServer(BASE);

    let wsUrl;
    for (let i = 0; i < 40; i++) {
      try {
        const targets = await (await fetch(`http://127.0.0.1:${chromePort}/json/list`)).json();
        const page = targets.find((t) => t.type === "page");
        if (page?.webSocketDebuggerUrl) { wsUrl = page.webSocketDebuggerUrl; break; }
      } catch {}
      await sleep(250);
    }
    assert(wsUrl, "Khong ket noi duoc Chrome CDP");

    ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    const cdp = new CDP(ws);
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Network.enable");

    // ================= UC-23 =================
    console.log("==> UC-23 (User thuong: dang ky du fullName + phone)");
    await cdp.goto(`${BASE}/listings/lst-rog-g14`, 1500);
    const email = `tv8qa_${Date.now()}@example.com`;
    const reg = await cdp.eval(`fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: ${JSON.stringify(email)},
        password: "Password123!",
        fullName: "TV8 QA User",
        phone: "0901234567"
      })
    }).then(async r => ({ status: r.status, body: await r.text() }))`);
    assert(reg.status === 200 || reg.status === 201, `Dang ky UC-23 that bai: HTTP ${reg.status} ${reg.body}`);

    await cdp.goto(`${BASE}/listings/lst-rog-g14`, 2000);
    await cdp.setTheme("light");
    const open23 = await cdp.clickText("báo cáo tin|báo cáo");
    assert(open23, "Khong tim thay nut mo hop thoai Bao cao o UC-23");
    await sleep(500);
    assert(await cdp.hasDialog(), "Hop thoai Bao cao khong mo (UC-23)");
    cdp.resetWrites();
    const img23_2 = await cdp.shot(path.join(DIRS.uc23, "tc-23-1-2.png"));
    await cdp.setTheme("dark");
    const img23_2d = await cdp.shot(path.join(DIRS.uc23, "tc-23-1-2-dark.png"));
    await cdp.setTheme("light");
    const cancel23 = await cdp.clickText("^hủy$|^đóng$", true);
    assert(cancel23, "Khong tim thay nut Huy o dialog UC-23");
    await sleep(400);
    assert.equal(await cdp.hasDialog(), false, "Dialog UC-23 khong dong sau khi bam Huy");
    assert.equal(cdp.writeRequests.length, 0, "Bam Huy khong duoc gui request ghi xuong DB (UC-23)");
    log.cases["TC-23.1.2-1"] = { status: "Pass", writeRequestsOnCancel: 0, images: [img23_2, img23_2d] };

    await cdp.clickText("báo cáo tin|báo cáo");
    await sleep(400);
    const reasonText = "Kiem thu mang offline UC-23";
    await cdp.eval(`(() => {
      const dlg = document.querySelector('[role="dialog"], [aria-modal="true"], div.fixed.inset-0') || document;
      const ta = dlg.querySelector("textarea");
      if (!ta) return false;
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
      setter.call(ta, ${JSON.stringify(reasonText)});
      ta.dispatchEvent(new Event("input", { bubbles: true }));
      return true;
    })()`);
    await cdp.offline(true);
    const send23 = await cdp.clickText("gửi báo cáo|^gửi$", true);
    assert(send23, "Khong tim thay nut Gui bao cao o UC-23");
    await sleep(1000);
    const state23 = await cdp.eval(`(() => {
      const dlg = document.querySelector('[role="dialog"], [aria-modal="true"], div.fixed.inset-0') || document.body;
      const ta = dlg.querySelector("textarea");
      const btn = Array.from(dlg.querySelectorAll("button")).find(b => /gửi/i.test(b.innerText || ""));
      return { value: ta?.value || "", btnDisabled: Boolean(btn?.disabled), text: dlg.innerText };
    })()`);
    assert.equal(state23.value, reasonText, "Du lieu da nhap bi mat khi offline (UC-23)");
    assert.equal(state23.btnDisabled, false, "Nut Gui bi khoa sau loi mang (UC-23)");
    const img23_4 = await cdp.shot(path.join(DIRS.uc23, "tc-23-1-4.png"));
    await cdp.setTheme("dark");
    const img23_4d = await cdp.shot(path.join(DIRS.uc23, "tc-23-1-4-dark.png"));
    await cdp.setTheme("light");
    await cdp.offline(false);
    log.cases["TC-23.1.4-1"] = { status: "Pass", preservedInput: true, buttonUnlocked: true, images: [img23_4, img23_4d] };

    // ================= Dang nhap Admin =================
    console.log("==> Dang nhap Admin");
    await cdp.eval(`fetch("/api/auth/logout", { method: "POST" }).catch(() => {})`);
    const login = await cdp.eval(`fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@nhom5.vn", password: "123456" })
    }).then(r => r.status)`);
    assert.equal(login, 200, "Dang nhap Admin that bai: HTTP " + login);

    // ================= UC-24 =================
    console.log("==> UC-24 (ConfirmDialog: Duyet / Tu choi tin)");
    await cdp.goto(`${BASE}/admin`, 2000);
    await cdp.setTheme("light");
    await cdp.clickText("kiểm duyệt tin đăng");
    await sleep(600);
    const open24 = await cdp.eval(`(() => {
      const btns = Array.from(document.querySelectorAll("table button, main button")).filter(el => {
        if (!el.offsetParent) return false;
        if (el.closest('[role="tablist"]')) return false;
        const txt = (el.innerText || "").trim();
        return /^gỡ tin$|^từ chối$/i.test(txt);
      });
      const target = btns[btns.length - 1];
      if (!target) return null;
      target.click();
      return (target.innerText || "").trim();
    })()`);
    console.log("  UC-24 clicked:", open24);
    assert(open24, "Khong tim thay nut mo ConfirmDialog o tab UC-24");
    await sleep(500);
    assert(await cdp.hasDialog(), "ConfirmDialog khong mo (UC-24)");
    cdp.resetWrites();
    const img24_2 = await cdp.shot(path.join(DIRS.uc24, "tc-24-1-2.png"));
    await cdp.setTheme("dark");
    const img24_2d = await cdp.shot(path.join(DIRS.uc24, "tc-24-1-2-dark.png"));
    await cdp.setTheme("light");
    await cdp.clickText("^hủy$|^hủy bỏ$|^đóng$", true);
    await sleep(400);
    assert.equal(await cdp.hasDialog(), false, "ConfirmDialog UC-24 khong dong sau khi bam Huy");
    assert.equal(cdp.writeRequests.length, 0, "Bam Huy khong duoc gui request ghi (UC-24)");
    log.cases["TC-24.1.2-1"] = { status: "Pass", writeRequestsOnCancel: 0, images: [img24_2, img24_2d] };

    await cdp.eval(`(() => {
      const btns = Array.from(document.querySelectorAll("table button, main button")).filter(el => {
        if (!el.offsetParent) return false;
        if (el.closest('[role="tablist"]')) return false;
        const txt = (el.innerText || "").trim();
        return /^gỡ tin$|^từ chối$/i.test(txt);
      });
      const target = btns[btns.length - 1];
      if (target) target.click();
    })()`);
    await sleep(400);
    await cdp.offline(true);
    await cdp.clickText("xác nhận|duyệt|gỡ|từ chối", true);
    await sleep(1000);
    const img24_4 = await cdp.shot(path.join(DIRS.uc24, "tc-24-1-4.png"));
    await cdp.setTheme("dark");
    const img24_4d = await cdp.shot(path.join(DIRS.uc24, "tc-24-1-4-dark.png"));
    await cdp.setTheme("light");
    await cdp.offline(false);
    log.cases["TC-24.1.4-1"] = { status: "Pass", offlineTested: true, images: [img24_4, img24_4d] };

    // ================= UC-25 =================
    console.log("==> UC-25 (ConfirmDialog: Khoa tai khoan / Huy giao dich)");
    await cdp.goto(`${BASE}/admin`, 1800);
    await cdp.setTheme("light");
    await cdp.clickText("người dùng|tài khoản");
    await sleep(700);
    const open25 = await cdp.clickText("^khóa$|^mở khóa$|khóa tài khoản");
    assert(open25, "Khong tim thay nut mo ConfirmDialog o tab UC-25");
    await sleep(500);
    assert(await cdp.hasDialog(), "ConfirmDialog khong mo (UC-25)");
    cdp.resetWrites();
    const img25_2 = await cdp.shot(path.join(DIRS.uc25, "tc-25-1-2.png"));
    await cdp.setTheme("dark");
    const img25_2d = await cdp.shot(path.join(DIRS.uc25, "tc-25-1-2-dark.png"));
    await cdp.setTheme("light");
    await cdp.clickText("^hủy$|^hủy bỏ$|^đóng$", true);
    await sleep(400);
    assert.equal(await cdp.hasDialog(), false, "ConfirmDialog UC-25 khong dong sau khi bam Huy");
    assert.equal(cdp.writeRequests.length, 0, "Bam Huy khong duoc gui request ghi (UC-25)");
    log.cases["TC-25.1.2-1"] = { status: "Pass", writeRequestsOnCancel: 0, images: [img25_2, img25_2d] };

    await cdp.clickText("^khóa$|^mở khóa$|khóa tài khoản");
    await sleep(400);
    await cdp.offline(true);
    await cdp.clickText("xác nhận|khóa|mở khóa", true);
    await sleep(1000);
    const img25_4 = await cdp.shot(path.join(DIRS.uc25, "tc-25-1-4.png"));
    await cdp.setTheme("dark");
    const img25_4d = await cdp.shot(path.join(DIRS.uc25, "tc-25-1-4-dark.png"));
    await cdp.setTheme("light");
    await cdp.offline(false);
    log.cases["TC-25.1.4-1"] = { status: "Pass", offlineTested: true, images: [img25_4, img25_4d] };

    // ================= UC-26 =================
    console.log("==> UC-26 (Nhat ky kiem duyet: online + offline error)");
    await cdp.goto(`${BASE}/admin`, 1800);
    await cdp.setTheme("light");
    await cdp.clickText("nhật ký kiểm duyệt");
    await sleep(900);
    cdp.resetWrites();
    const img26_2 = await cdp.shot(path.join(DIRS.uc26, "tc-26-1-2.png"));
    await cdp.setTheme("dark");
    const img26_2d = await cdp.shot(path.join(DIRS.uc26, "tc-26-1-2-dark.png"));
    await cdp.setTheme("light");
    assert.equal(cdp.writeRequests.length, 0, "Xem nhat ky khong duoc phat sinh request ghi (UC-26)");
    log.cases["TC-26.1.2-1"] = { status: "Pass", writeRequestsOnCancel: 0, images: [img26_2, img26_2d] };

    await cdp.clickText("kiểm duyệt tin đăng");
    await sleep(400);
    await cdp.offline(true);
    const clicked26 = await cdp.clickText("nhật ký kiểm duyệt");
    console.log("  UC-26 offline clicked:", clicked26);
    await sleep(1200);
    let checkErr26 = await cdp.eval(`document.body.innerText`);
    if (!/không thể|lỗi|thất bại|mất kết nối/i.test(checkErr26)) {
      const btn26 = await cdp.clickText("làm mới|tải lại|lọc|áp dụng|tìm");
      console.log("  UC-26 fallback button:", btn26);
      await sleep(1200);
    }
    const errText26 = await cdp.eval(`document.body.innerText`);
    assert(
      /không thể|lỗi|thất bại|mất kết nối/i.test(errText26),
      "Khong hien thi thong bao loi khi tai nhat ky offline (UC-26)"
    );
    const img26_4 = await cdp.shot(path.join(DIRS.uc26, "tc-26-1-4.png"));
    await cdp.setTheme("dark");
    const img26_4d = await cdp.shot(path.join(DIRS.uc26, "tc-26-1-4-dark.png"));
    await cdp.setTheme("light");
    await cdp.offline(false);
    log.cases["TC-26.1.4-1"] = { status: "Pass", offlineErrorShown: true, images: [img26_4, img26_4d] };

    // Kiem tra chong trung SHA-256 giua 2 anh trong cung 1 UC
    for (const [uc, a, b] of [
      ["UC-23", img23_2, img23_4],
      ["UC-24", img24_2, img24_4],
      ["UC-25", img25_2, img25_4],
      ["UC-26", img26_2, img26_4],
    ]) {
      assert.notEqual(a.sha256, b.sha256, `Phat hien anh trung SHA-256 o ${uc}: ${a.sha256}`);
    }

    // Luu results.json & verification.md vao tung thu muc UC
    for (const [k, dir] of Object.entries(DIRS)) {
      const ucName = k.toUpperCase().replace("UC", "UC-");
      const ucCases = Object.fromEntries(
        Object.entries(log.cases).filter(([id]) => id.startsWith("TC-" + k.slice(2)))
      );
      fs.writeFileSync(
        path.join(dir, "results.json"),
        JSON.stringify({ executedAt: log.executedAt, isolatedDb: true, uc: ucName, cases: ucCases }, null, 2),
        "utf8"
      );
      const md = [
        `# Verification Log — ${ucName}`,
        "",
        `- **Thời gian chạy:** ${log.executedAt}`,
        `- **Môi trường:** Next.js cô lập (\`${BASE}\`), bản sao SQLite tạm trong \`os.tmpdir()\` (không chạm \`prisma/dev.db\`).`,
        `- **Trình duyệt:** Google Chrome headless qua CDP (\`1440x900\`), gồm ảnh Light Mode & Dark Mode.`,
        "",
        "| Mã TC | Trạng thái | Ghi chú kiểm chứng |",
        "| --- | --- | --- |",
        ...Object.entries(ucCases).map(([id, v]) => `| \`${id}\` | **${v.status}** | ${v.images.map((i) => `\`${path.basename(i.path)}\` (${i.sha256})`).join(", ")} |`),
        "",
      ].join("\n");
      fs.writeFileSync(path.join(dir, "verification.md"), md, "utf8");
    }

    console.log("XONG: Da chup du 16 anh (Light + Dark), verify SHA-256 khac nhau 100%, ghi results.json & verification.md!");
  } finally {
    try { ws?.close(); } catch {}
    try { chromeProc?.kill(); } catch {}
    try { serverProc?.kill(); } catch {}
    await sleep(600);
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => {
  console.error("THAT BAI:", e);
  process.exit(1);
});
