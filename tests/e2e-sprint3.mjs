/**
 * Kịch bản kiểm thử E2E trình duyệt cho Sprint 3 (TV8 - UC-F08-06).
 * Bao phủ kiểm chứng giao diện & phân quyền cho E2E-01..E2E-04
 * (TC-F08-06-01-01-1..TC-F08-06-01-01-4) mà không ghi rác vào DB.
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
  await page.click('button[type="submit"]');
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), {
    timeout: 15_000,
  });
  await page.waitForLoadState("networkidle");
}

async function run() {
  const pw = await loadPlaywright();
  const browser = await pw.chromium.launch({ headless: true });

  try {
    // E2E-01 & E2E-04: Khách chưa đăng nhập và Buyer bị chặn tại API thống kê & audit Admin
    const buyerContext = await browser.newContext();
    try {
      const buyerPage = await buyerContext.newPage();

      const guestStatsRes = await buyerPage.request.get(
        `${BASE_URL}/api/admin/stats`,
      );
      assertCondition(
        guestStatsRes.status() === 401,
        `Guest gọi /api/admin/stats phải trả 401, nhận ${guestStatsRes.status()}`,
      );
      assertCondition(
        guestStatsRes.headers()["cache-control"] === "no-store",
        "Guest gọi /api/admin/stats phải trả Cache-Control: no-store",
      );

      const guestAuditRes = await buyerPage.request.get(
        `${BASE_URL}/api/admin/audit-logs`,
      );
      assertCondition(
        guestAuditRes.status() === 401,
        `Guest gọi /api/admin/audit-logs phải trả 401, nhận ${guestAuditRes.status()}`,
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
    } finally {
      await buyerContext.close();
    }

    // E2E-02, E2E-03 & E2E-04: Admin xem KPI thống kê, biểu đồ trạng thái & tab Nhật ký kiểm duyệt
    const adminContext = await browser.newContext();
    try {
      const adminPage = await adminContext.newPage();
      await loginViaUi(adminPage, ADMIN_EMAIL, ADMIN_PASSWORD);

      const statsRes = await adminPage.request.get(
        `${BASE_URL}/api/admin/stats`,
      );
      assertCondition(
        statsRes.status() === 200,
        `Admin gọi /api/admin/stats phải trả 200, nhận ${statsRes.status()}`,
      );
      const statsJson = await statsRes.json();
      const statsData = statsJson?.data;
      assertCondition(
        statsData?.listingsByStatus &&
          statsData?.transactionsByStatus &&
          statsData?.reportsByStatus &&
          statsData?.usersByStatus &&
          typeof statsData?.shops?.total === "number" &&
          typeof statsData?.shops?.verified === "number",
        "Cấu trúc JSON /api/admin/stats thiếu trường bắt buộc",
      );
      assertCondition(
        typeof statsData.listingsByStatus.HIDDEN === "number" &&
          typeof statsData.listingsByStatus.IN_TRANSACTION === "number",
        "listingsByStatus phải có đủ HIDDEN và IN_TRANSACTION",
      );

      const invalidFilterRes = await adminPage.request.get(
        `${BASE_URL}/api/admin/audit-logs?action=INVALID_ACTION`,
      );
      assertCondition(
        invalidFilterRes.status() === 400,
        `Tham số action không hợp lệ phải trả 400, nhận ${invalidFilterRes.status()}`,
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
      for (const entry of auditJson.data.items) {
        assertCondition(
          !("passwordHash" in (entry?.admin ?? {})),
          "Bản ghi /api/admin/audit-logs không được lộ passwordHash",
        );
      }

      await adminPage.goto(`${BASE_URL}/admin`, { waitUntil: "networkidle" });
      await adminPage
        .getByText("Đang ẩn (HIDDEN)", { exact: true })
        .waitFor({ state: "visible", timeout: 10_000 });
      await adminPage
        .getByText("Đang giao dịch (IN_TRANSACTION)", { exact: true })
        .waitFor({ state: "visible", timeout: 10_000 });

      await adminPage
        .getByRole("button", { name: "Nhật ký kiểm duyệt", exact: true })
        .click();
      await adminPage
        .getByText("Đang tải nhật ký kiểm duyệt...")
        .waitFor({ state: "hidden", timeout: 10_000 });

      const hasEmptyState = await adminPage
        .getByText("Chưa có bản ghi nhật ký kiểm duyệt nào")
        .isVisible();
      const hasPagination = await adminPage
        .getByText(/Trang \d+ \/ \d+/)
        .isVisible();
      assertCondition(
        hasEmptyState || hasPagination,
        "Tab Nhật ký kiểm duyệt không hiển thị danh sách hoặc trạng thái rỗng",
      );
    } finally {
      await adminContext.close();
    }

    process.stdout.write(
      "[E2E-PASS] Đã kiểm tra xong E2E-01..E2E-04 (TC-F08-06-01-01-1..4) Sprint 3.\n",
    );
  } finally {
    await browser.close();
  }
}

run().catch((error) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exit(1);
});