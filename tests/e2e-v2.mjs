const BASE_URL = process.env.BASE_URL ?? "http://127.0.0.1:3000";

async function checkRoute(path, label, allowedStatuses) {
  const res = await fetch(`${BASE_URL}${path}`, { redirect: "manual" });
  if (!allowedStatuses.includes(res.status)) {
    throw new Error(`${label} (${path}) trả mã ${res.status}, kỳ vọng ${allowedStatuses.join("/")}`);
  }
  console.log(`✓ ${label}: ${path} -> ${res.status}`);
}

async function main() {
  await checkRoute("/", "Trang chủ", [200]);
  await checkRoute("/listings", "Danh sách tin đăng", [200]);
  await checkRoute("/admin", "Cổng Admin", [200, 302, 307, 308, 401, 403]);
  await checkRoute("/api/admin/stats", "API thống kê Admin", [401, 403]);
  console.log("E2E V2 smoke check hoàn tất.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});