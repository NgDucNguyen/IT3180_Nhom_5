const BASE_URL = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@nhom5.vn";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "123456";

function extractCookie(res, fallback = "") {
  const list = typeof res.headers.getSetCookie === "function"
    ? res.headers.getSetCookie()
    : (res.headers.get("set-cookie") ? [res.headers.get("set-cookie")] : []);
  return list.length ? list.map((c) => c.split(";")[0]).join("; ") : fallback;
}

async function apiRequest(path, { method = "GET", cookie = "", body } = {}) {
  const headers = { Origin: BASE_URL };
  if (cookie) headers.Cookie = cookie;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch {}
  return { status: res.status, json, data: json?.data ?? json, text, cookie: extractCookie(res, cookie) };
}

function assertStatus(res, allowed, label) {
  const list = Array.isArray(allowed) ? allowed : [allowed];
  if (!list.includes(res.status)) {
    throw new Error(`${label} tra ma ${res.status} (ky vong ${list.join("/")}): ${res.text.slice(0, 200)}`);
  }
  console.log(`✓ ${label} -> ${res.status}`);
}

async function checkRoute(path, label, allowed) {
  const res = await fetch(`${BASE_URL}${path}`, { redirect: "manual" });
  if (!allowed.includes(res.status)) {
    throw new Error(`${label} (${path}) tra ma ${res.status}`);
  }
  console.log(`✓ ${label}: ${path} -> ${res.status}`);
}

async function main() {
  await checkRoute("/", "Trang chu", [200]);
  await checkRoute("/listings", "Danh sach tin", [200]);
  await checkRoute("/admin", "Cong Admin", [200, 302, 307, 308, 401, 403]);
  await checkRoute("/api/admin/stats", "API stats (chua login)", [401, 403]);

  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const sReg = await apiRequest("/api/auth/register", {
    method: "POST",
    body: { email: `e2e-s-${stamp}@example.com`, password: "Password123!", fullName: "E2E Seller", phone: "0901000001" },
  });
  assertStatus(sReg, 201, "Dang ky Seller");

  const bReg = await apiRequest("/api/auth/register", {
    method: "POST",
    body: { email: `e2e-b-${stamp}@example.com`, password: "Password123!", fullName: "E2E Buyer", phone: "0901000002" },
  });
  assertStatus(bReg, 201, "Dang ky Buyer");

  assertStatus(await apiRequest("/api/admin/stats", { cookie: bReg.cookie }), 403, "Chan Buyer goi admin/stats");

  const aLog = await apiRequest("/api/auth/login", {
    method: "POST",
    body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  });
  assertStatus(aLog, 200, "Dang nhap Admin");
  assertStatus(await apiRequest("/api/admin/stats", { cookie: aLog.cookie }), 200, "Admin xem stats");

  const cats = await apiRequest("/api/categories");
  assertStatus(cats, 200, "Lay danh muc");
  const catList = Array.isArray(cats.data) ? cats.data : (cats.data?.items ?? []);
  const categoryId = catList[0]?.id;
  if (!categoryId) throw new Error("Khong tim thay categoryId");

  const lRes = await apiRequest("/api/listings", {
    method: "POST",
    cookie: sReg.cookie,
    body: {
      title: `iPhone 13 Pro E2E ${stamp}`,
      description: "May kiem thu luong E2E tu dong, hoat dong on dinh.",
      price: 12000000,
      condition: "GOOD",
      categoryId,
      allowExchange: false,
      imagesJson: null,
      specsJson: JSON.stringify({ conditionDetail: "Ngoai hinh dep 98%" }),
    },
  });
  assertStatus(lRes, 201, "Seller dang tin");
  const listingId = lRes.data?.id;
  if (!listingId) throw new Error("Thieu listingId");

  if (lRes.data?.status === "PENDING") {
    assertStatus(await apiRequest(`/api/admin/listings/${listingId}/approve`, { method: "PATCH", cookie: aLog.cookie }), 200, "Admin duyet tin");
  }

  assertStatus(await apiRequest("/api/conversations", {
    method: "POST",
    cookie: bReg.cookie,
    body: { listingId, initialMessage: "Chao ban, may con khong?" },
  }), [200, 201], "Buyer mo chat");

  const prRes = await apiRequest("/api/purchase-requests", {
    method: "POST",
    cookie: bReg.cookie,
    body: { listingId, offeredPrice: 11800000, message: "Mua kiem thu E2E" },
  });
  assertStatus(prRes, 201, "Buyer gui yeu cau mua");
  const prId = prRes.data?.id;
  if (!prId) throw new Error("Thieu prId");

  const accRes = await apiRequest(`/api/purchase-requests/${prId}/accept`, { method: "POST", cookie: sReg.cookie });
  assertStatus(accRes, 201, "Seller chap nhan don");
  const txId = accRes.data?.transaction?.id ?? accRes.data?.id;
  if (!txId) throw new Error("Thieu txId");

  assertStatus(await apiRequest(`/api/transactions/${txId}/confirm`, { method: "PATCH", cookie: bReg.cookie }), 200, "Buyer xac nhan GD");
  assertStatus(await apiRequest(`/api/transactions/${txId}/confirm`, { method: "PATCH", cookie: sReg.cookie }), 200, "Seller xac nhan GD");

  assertStatus(await apiRequest("/api/reviews", {
    method: "POST",
    cookie: bReg.cookie,
    body: { transactionId: txId, rating: 5, tags: [], comment: "Giao dich E2E muot ma." },
  }), 201, "Buyer danh gia 5 sao");

  assertStatus(await apiRequest("/api/admin/audit-logs", { cookie: aLog.cookie }), 200, "Admin xem audit-logs");
  console.log("E2E V2 toan luong hoan tat.");
}

main().catch((err) => { console.error(err); process.exit(1); });
