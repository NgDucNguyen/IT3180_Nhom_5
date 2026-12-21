import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = "http://127.0.0.1:3000";
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9229;
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "tv8-cdp-"));

const DIRS = {
  uc23: "docs/03-kiemthu/use-cases/UC-23-bao-cao-tin-dang-vi-pham/evidence",
  uc24: "docs/03-kiemthu/use-cases/UC-24-kiem-duyet-tin-va-xu-ly-bao-cao/evidence",
  uc25: "docs/03-kiemthu/use-cases/UC-25-quan-ly-tai-khoan-va-giao-dich-treo/evidence",
  uc26: "docs/03-kiemthu/use-cases/UC-26-xem-thong-ke-va-nhat-ky-kiem-duyet/evidence",
};
Object.values(DIRS).forEach((d) => fs.mkdirSync(d, { recursive: true }));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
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
    return res?.result?.value;
  }
  async goto(url, waitMs = 1500) {
    await this.send("Page.navigate", { url });
    await sleep(waitMs);
  }
  async shot(filePath) {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(filePath, Buffer.from(data, "base64"));
    console.log("  [PNG] " + filePath);
  }
  async offline(isOffline) {
    await this.send("Network.emulateNetworkConditions", {
      offline: isOffline,
      latency: 0,
      downloadThroughput: isOffline ? 0 : -1,
      uploadThroughput: isOffline ? 0 : -1,
    });
  }
  async clickText(regexStr) {
    return this.eval(`(() => {
      const re = new RegExp(${JSON.stringify(regexStr)}, "i");
      const btns = Array.from(document.querySelectorAll("button, a"));
      const target = btns.find((el) => re.test((el.innerText || "").trim()) && el.offsetParent !== null);
      if (!target) return null;
      target.click();
      return (target.innerText || "").trim();
    })()`);
  }
}

async function checkServer() {
  try {
    const r = await fetch(BASE);
    return r.status < 500;
  } catch {
    return false;
  }
}

async function main() {
  if (!(await checkServer())) {
    console.error("Server chua chay tai " + BASE + ". Hay chay npm.cmd run start o tab PowerShell khac truoc.");
    process.exit(1);
  }

  const chrome = spawn(CHROME, [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--window-size=1440,900",
    "--remote-debugging-port=" + PORT,
    "--user-data-dir=" + path.join(workDir, "profile"),
    "about:blank",
  ], { stdio: "ignore" });

  let wsUrl;
  for (let i = 0; i < 40; i++) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = targets.find((t) => t.type === "page");
      if (page?.webSocketDebuggerUrl) { wsUrl = page.webSocketDebuggerUrl; break; }
    } catch {}
    await sleep(250);
  }
  if (!wsUrl) throw new Error("Khong ket noi duoc Chrome CDP");

  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const cdp = new CDP(ws);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Network.enable");

  try {
    // --- UC-23: User thuong bao cao tin ---
    console.log("==> UC-23 (User thuong)");
    await cdp.goto(BASE + "/listings/lst-rog-g14", 1500);
    const email = `tv8qa_${Date.now()}@example.com`;
    await cdp.eval(`fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "TV8 QA", email: ${JSON.stringify(email)}, password: "Password123!" })
    }).then(r => r.status)`);
    await cdp.goto(BASE + "/listings/lst-rog-g14", 1800);

    const open23 = await cdp.clickText("báo cáo");
    console.log("  open report:", open23);
    await sleep(400);
    await cdp.clickText("^hủy$|^đóng$");
    await sleep(400);
    await cdp.shot(`${DIRS.uc23}/tc-23-1-2.png`);

    await cdp.clickText("báo cáo");
    await sleep(400);
    await cdp.eval(`(() => {
      const ta = document.querySelector("textarea");
      if (ta) { ta.value = "Kiem thu mang offline UC-23"; ta.dispatchEvent(new Event("input", { bubbles: true })); }
    })()`);
    await cdp.offline(true);
    await cdp.clickText("gửi báo cáo|^gửi$");
    await sleep(900);
    await cdp.shot(`${DIRS.uc23}/tc-23-1-4.png`);
    await cdp.offline(false);

    // --- Dang nhap Admin ---
    console.log("==> Dang nhap Admin");
    await cdp.eval(`fetch("/api/auth/logout", { method: "POST" }).catch(() => {})`);
    const loginStatus = await cdp.eval(`fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@nhom5.vn", password: "123456" })
    }).then(r => r.status)`);
    console.log("  admin login status:", loginStatus);

    // --- UC-24: Kiem duyet tin & bao cao ---
    console.log("==> UC-24 (Admin listings/reports)");
    await cdp.goto(BASE + "/admin", 2000);
    await cdp.clickText("báo cáo");
    await sleep(800);
    await cdp.shot(`${DIRS.uc24}/tc-24-1-2.png`);
    await cdp.offline(true);
    await cdp.clickText("tải lại|làm mới|duyệt|từ chối|báo cáo");
    await sleep(800);
    await cdp.shot(`${DIRS.uc24}/tc-24-1-4.png`);
    await cdp.offline(false);

    // --- UC-25: Tai khoan & giao dich treo ---
    console.log("==> UC-25 (Admin users/transactions)");
    await cdp.goto(BASE + "/admin", 1800);
    await cdp.clickText("người dùng|tài khoản");
    await sleep(800);
    await cdp.shot(`${DIRS.uc25}/tc-25-1-2.png`);
    await cdp.clickText("giao dịch");
    await sleep(800);
    await cdp.offline(true);
    await cdp.clickText("hủy|hoàn tất|làm mới|tải lại");
    await sleep(800);
    await cdp.shot(`${DIRS.uc25}/tc-25-1-4.png`);
    await cdp.offline(false);

    // --- UC-26: Thong ke & nhat ky ---
    console.log("==> UC-26 (Admin audit log)");
    await cdp.goto(BASE + "/admin", 1800);
    await cdp.clickText("nhật ký|thống kê|audit");
    await sleep(900);
    await cdp.shot(`${DIRS.uc26}/tc-26-1-2.png`);
    await cdp.offline(true);
    await cdp.clickText("tải lại|làm mới|lọc|nhật ký");
    await sleep(900);
    await cdp.shot(`${DIRS.uc26}/tc-26-1-4.png`);
    await cdp.offline(false);

    console.log("XONG: Da chup du 8 anh PNG cho UC-23..26!");
  } finally {
    ws.close();
    chrome.kill();
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
