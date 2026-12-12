/**
 * Kịch bản kiểm thử E2E trình duyệt cho Sprint 3 (TV8 - UC-F08-06).
 * Chạy với driver ngoài (không thêm dependency vào package.json):
 *   BASE_URL=http://localhost:3000 node tests/e2e-sprint3.mjs
 * Có thể chỉ định đường dẫn driver qua biến môi trường PLAYWRIGHT_MODULE.
 */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const BASE_URL = (process.env.BASE_URL ?? "http://localhost:3000").replace(
  /\/+$/,
  "",
);
const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "admin@nhom5.vn";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "123456";
const BUYER_EMAIL = process.env.BUYER_EMAIL ?? "mua@nhom5.vn";
const BUYER_PASSWORD = process.env.BUYER_PASSWORD ?? "123456";

async function loadPlaywright() {
  const moduleName = process.env.PLAYWRIGHT_MODULE || "playwright-core";
  try {
    return await import(moduleName);
  } catch {
    return require(moduleName);
  }
}

function assertCondition(condition, message) {
  if (!condition) {
    throw new Error(`[E2E-FAIL] ${message}`);
  }
}

async function loginViaUi(page, email, password) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await Promise.all([
    page.waitForNavigation({ waitUntil: "networkidle" }),
    page.click('button[type="submit"]'),
  ]);
}

async function run() {
  const pw = await loadPlaywright();
  const browser = await pw.chromium.launch({ headless: true });

  try {
    // E2E-01 & E2E-04: Phân quyền khách/buyer bị chặn tại API thống kê & audit Admin
    const buyerContext = await browser.newContext();
    const buyerPage = await buyerContext.newPage();
    const guestStatsRes = await buyerPage.request.get(
      `${BASE_URL}/api/admin/stats`,
    );
    assertCondition(
      guestStatsRes.status() === 401,
      `Guest gọi /api/admin/stats phải trả 401, nhận ${guestStatsRes.status()}`,
    );

    await loginViaUi(buyerPage, BUYER_EMAIL, BUYER_PASSWORD);
    const buyerStatsRes = await buyerPage.request.get(
      `${BASE_URL}/api/admin/stats`,
    );
    assertCondition(
      buyerStatsRes.status() === 403,
      `Buyer gọi /api/admin/stats phải trả 403, nhận ${buyerStatsRes.status()}`,
    );
    const buyerAuditRes = await buyerPage.request.get(
      `${BASE_URL}/api/admin/audit-logs`,
    );
    assertCondition(
      buyerAuditRes.status() === 403,
      `Buyer gọi /api/admin/audit-logs phải trả 403, nhận ${buyerAuditRes.status()}`,
    );
    await buyerContext.close();

    // E2E-02, E2E-03 & E2E-04: Admin xem KPI thống kê, biểu đồ trạng thái & tab Nhật ký kiểm duyệt
    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    await loginViaUi(adminPage, ADMIN_EMAIL, ADMIN_PASSWORD);

    const statsRes = await adminPage.request.get(`${BASE_URL}/api/admin/stats`);
    assertCondition(
      statsRes.status() === 200,
      `Admin gọi /api/admin/stats phải trả 200, nhận ${statsRes.status()}`,
    );
    const statsJson = await statsRes.json();
    assertCondition(
      statsJson?.data?.listingsByStatus &&
        statsJson?.data?.transactionsByStatus &&
        statsJson?.data?.reportsByStatus &&
        statsJson?.data?.usersByStatus &&
        typeof statsJson?.data?.shops?.total === "number",
      "Cấu trúc JSON /api/admin/stats thiếu trường bắt buộc",
    );

    const auditRes = await adminPage.request.get(
      `${BASE_URL}/api/admin/audit-logs?page=1&limit=10`,
    );
    assertCondition(
      auditRes.status() === 200,
      `Admin gọi /api/admin/audit-logs phải trả 200, nhận ${auditRes.status()}`,
    );
    const auditJson = await auditRes.json();
    assertCondition(
      Array.isArray(auditJson?.data?.items),
      "Cấu trúc JSON /api/admin/audit-logs thiếu mảng items",
    );

    await adminPage.goto(`${BASE_URL}/admin`, { waitUntil: "networkidle" });
    await adminPage.getByRole("button", { name: "Nhật ký kiểm duyệt" }).click();
    await adminPage.waitForTimeout(400);
    await adminContext.close();

    process.stdout.write("[E2E-PASS] Đã kiểm tra xong E2E-01..E2E-04 Sprint 3.\n");
  } finally {
    await browser.close();
  }
}

run().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});