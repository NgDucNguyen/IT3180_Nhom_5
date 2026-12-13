import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { AUTH_COOKIE_NAME, createSessionToken } from "@/lib/auth";
import {
  AUDIT_ACTION,
  AUDIT_TARGET_TYPE,
  CONDITION,
  LISTING_STATUS,
  NOTIFICATION_TYPE,
  REPORT_STATUS,
  ROLES,
  USER_STATUS,
  type ListingStatus,
} from "@/lib/constants";
import { GET as getMe } from "@/app/api/auth/me/route";
import { POST as createReport, GET as listReports } from "@/app/api/reports/route";
import { PATCH as resolveReport } from "@/app/api/reports/[id]/route";
import { GET as listAdminListings } from "@/app/api/admin/listings/route";
import { PATCH as approveListing } from "@/app/api/admin/listings/[id]/approve/route";
import { PATCH as rejectListing } from "@/app/api/admin/listings/[id]/reject/route";
import { PATCH as completeTransaction } from "@/app/api/admin/transactions/[id]/complete/route";
import { PATCH as cancelTransaction } from "@/app/api/admin/transactions/[id]/cancel/route";
import { GET as listAdminUsers } from "@/app/api/admin/users/route";
import { PATCH as updateUserStatus } from "@/app/api/admin/users/[id]/status/route";
import { PATCH as verifyShop } from "@/app/api/admin/shops/[id]/verify/route";
import { GET as getAdminStats } from "@/app/api/admin/stats/route";
import { GET as getAdminAuditLogs } from "@/app/api/admin/audit-logs/route";

const suffix = randomUUID();
const previousSecret = process.env.JWT_SECRET;
const createdUserIds: string[] = [];
const createdListingIds: string[] = [];
const createdShopIds: string[] = [];

let admin1Id: string;
let admin2Id: string;
let sellerId: string;
let reporter1Id: string;
let reporter2Id: string;
let lockTargetUserId: string;
let sellerShopId: string;
let catalogId: string;
let brandId: string;

function cookie(userId: string) {
  return `${AUTH_COOKIE_NAME}=${createSessionToken(userId)}`;
}

function makeRequest(
  path: string,
  method: "GET" | "POST" | "PATCH" = "GET",
  body?: unknown,
  session?: string,
) {
  return new NextRequest(`http://localhost:3000${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Origin: "http://localhost:3000",
      ...(session ? { Cookie: session } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

function context(id: string) {
  return { params: Promise.resolve({ id }) };
}

async function createListingFixture(status: ListingStatus = LISTING_STATUS.ACTIVE) {
  const listing = await prisma.listing.create({
    data: {
      title: `iPhone 15 Pro Max Test ${randomUUID()}`,
      description: "Máy nguyên bản pin cao phục vụ kiểm thử F08",
      price: 22500000,
      condition: Object.values(CONDITION)[0],
      status,
      allowExchange: true,
      sellerId,
      categoryId: catalogId,
      brandId,
    },
    select: { id: true, status: true },
  });
  createdListingIds.push(listing.id);
  return listing;
}

async function expectError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  const body: { error: { code: string; message: string } } = await response.json();
  expect(body.error.code).toBe(code);
  expect(body.error.message).toBeTruthy();
  expect(response.headers.get("cache-control")).toBe("no-store");
}

beforeAll(async () => {
  if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = `test-secret-${suffix}`;
  }

  const category = await prisma.category.upsert({
    where: { slug: `test-cat-f08-${suffix}` },
    update: {},
    create: { name: `Test Cat F08 ${suffix}`, slug: `test-cat-f08-${suffix}` },
  });
  catalogId = category.id;

  const brand = await prisma.brand.upsert({
    where: { slug: `test-brand-f08-${suffix}` },
    update: {},
    create: { name: `Test Brand F08 ${suffix}`, slug: `test-brand-f08-${suffix}` },
  });
  brandId = brand.id;

  const createUser = async (tag: string, role: string) => {
    const u = await prisma.user.create({
      data: {
        email: `f08-${tag}-${suffix}@test.vn`,
        passwordHash: "hashed-password-placeholder",
        fullName: `F08 ${tag}`,
        role,
        status: USER_STATUS.ACTIVE,
      },
      select: { id: true },
    });
    createdUserIds.push(u.id);
    return u.id;
  };

  admin1Id = await createUser("admin1", ROLES.ADMIN);
  admin2Id = await createUser("admin2", ROLES.ADMIN);
  sellerId = await createUser("seller", ROLES.SELLER);
  reporter1Id = await createUser("reporter1", ROLES.USER);
  reporter2Id = await createUser("reporter2", ROLES.USER);
  lockTargetUserId = await createUser("target-user", ROLES.USER);

  const shop = await prisma.shop.create({
    data: {
      ownerId: sellerId,
      name: `Shop F08 ${suffix.slice(0, 8)}`,
      slug: `shop-f08-${suffix}`,
      isVerified: false,
    },
    select: { id: true },
  });
  sellerShopId = shop.id;
  createdShopIds.push(shop.id);
});

afterAll(async () => {
  if (createdUserIds.length > 0) {
    await prisma.adminAuditLog.deleteMany({
      where: { adminId: { in: createdUserIds } },
    });
    await prisma.notification.deleteMany({
      where: { userId: { in: createdUserIds } },
    });
  }
  if (createdListingIds.length > 0) {
    await prisma.report.deleteMany({ where: { listingId: { in: createdListingIds } } });
    await prisma.listing.deleteMany({ where: { id: { in: createdListingIds } } });
  }
  if (createdShopIds.length > 0) {
    await prisma.shop.deleteMany({ where: { id: { in: createdShopIds } } });
  }
  if (createdUserIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
  }
  await prisma.category.deleteMany({ where: { slug: `test-cat-f08-${suffix}` } });
  await prisma.brand.deleteMany({ where: { slug: `test-brand-f08-${suffix}` } });

  if (previousSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = previousSecret;
  }
});

describe("F08 - Báo cáo vi phạm & Quản trị Admin", () => {
  // UC-F08-01: Báo cáo tin đăng vi phạm
  it("TC-F08-01-01-01-1 [AC-F08-01-01-01]: User gửi báo cáo hợp lệ cho tin ACTIVE của người khác", async () => {
    const listing = await createListingFixture(LISTING_STATUS.ACTIVE);

    const res = await createReport(
      makeRequest(
        "/api/reports",
        "POST",
        {
          listingId: listing.id,
          reason: "Sai thông tin tình trạng máy",
          description: "Mô tả 99% nhưng thực tế cấn viền nặng",
        },
        cookie(reporter1Id),
      ),
    );

    expect(res.status).toBe(201);
    const body = await res.json();
    const report = body.data ?? body;
    expect(report.listingId).toBe(listing.id);
    expect(report.status).toBe(REPORT_STATUS.PENDING);
  });

  it("TC-F08-01-01-02-1 [AC-F08-01-01-02]: Tự báo cáo tin của chính mình trả 403 FORBIDDEN", async () => {
    const listing = await createListingFixture(LISTING_STATUS.ACTIVE);

    const res = await createReport(
      makeRequest(
        "/api/reports",
        "POST",
        { listingId: listing.id, reason: "Tự test báo cáo" },
        cookie(sellerId),
      ),
    );

    await expectError(res, 403, "FORBIDDEN");
  });

  it("TC-F08-01-01-02-2 [AC-F08-01-01-02]: Gửi báo cáo lần 2 khi báo cáo đầu trên cùng tin vẫn đang PENDING trả 409 CONFLICT", async () => {
    const listing = await createListingFixture(LISTING_STATUS.ACTIVE);

    const first = await createReport(
      makeRequest(
        "/api/reports",
        "POST",
        { listingId: listing.id, reason: "Lừa đảo đặt cọc" },
        cookie(reporter1Id),
      ),
    );
    expect(first.status).toBe(201);

    const duplicate = await createReport(
      makeRequest(
        "/api/reports",
        "POST",
        { listingId: listing.id, reason: "Gửi trùng báo cáo PENDING" },
        cookie(reporter1Id),
      ),
    );
    await expectError(duplicate, 409, "CONFLICT");

    const otherUser = await createReport(
      makeRequest(
        "/api/reports",
        "POST",
        { listingId: listing.id, reason: "Người dùng khác báo cáo độc lập" },
        cookie(reporter2Id),
      ),
    );
    expect(otherUser.status).toBe(201);
  });

  it("TC-F08-01-01-03-1 [AC-F08-01-01-03]: Guest gửi báo cáo (401), reason rỗng (400), listingId không tồn tại (404)", async () => {
    const listing = await createListingFixture(LISTING_STATUS.ACTIVE);

    const guestRes = await createReport(
      makeRequest("/api/reports", "POST", { listingId: listing.id, reason: "Spam" }),
    );
    await expectError(guestRes, 401, "UNAUTHENTICATED");

    const emptyReasonRes = await createReport(
      makeRequest(
        "/api/reports",
        "POST",
        { listingId: listing.id, reason: "   " },
        cookie(reporter2Id),
      ),
    );
    await expectError(emptyReasonRes, 400, "VALIDATION_ERROR");

    const notFoundRes = await createReport(
      makeRequest(
        "/api/reports",
        "POST",
        { listingId: `non-existent-${suffix}`, reason: "Không tồn tại" },
        cookie(reporter2Id),
      ),
    );
    await expectError(notFoundRes, 404, "NOT_FOUND");
  });

  // UC-F08-02: Admin duyệt / từ chối tin đăng chờ duyệt
  it("TC-F08-02-01-01-1 [AC-F08-02-01-01]: Admin duyệt tin PENDING -> ACTIVE và từ chối tin PENDING -> REJECTED", async () => {
    const pending1 = await createListingFixture(LISTING_STATUS.PENDING);
    const pending2 = await createListingFixture(LISTING_STATUS.PENDING);

    const listRes = await listAdminListings(
      makeRequest("/api/admin/listings?status=PENDING", "GET", undefined, cookie(admin1Id)),
    );
    expect(listRes.status).toBe(200);

    const approveRes = await approveListing(
      makeRequest(`/api/admin/listings/${pending1.id}/approve`, "PATCH", undefined, cookie(admin1Id)),
      context(pending1.id),
    );
    expect(approveRes.status).toBe(200);
    const approvedBody = await approveRes.json();
    expect((approvedBody.data ?? approvedBody).status).toBe(LISTING_STATUS.ACTIVE);

    const rejectRes = await rejectListing(
      makeRequest(`/api/admin/listings/${pending2.id}/reject`, "PATCH", undefined, cookie(admin1Id)),
      context(pending2.id),
    );
    expect(rejectRes.status).toBe(200);
    const rejectedBody = await rejectRes.json();
    expect((rejectedBody.data ?? rejectedBody).status).toBe(LISTING_STATUS.REJECTED);
  });

  it("TC-F08-02-01-02-1 [AC-F08-02-01-02]: User thường gọi API duyệt tin (403) hoặc duyệt tin đã SOLD (409)", async () => {
    const pending = await createListingFixture(LISTING_STATUS.PENDING);
    const sold = await createListingFixture(LISTING_STATUS.SOLD);

    const forbiddenRes = await approveListing(
      makeRequest(`/api/admin/listings/${pending.id}/approve`, "PATCH", undefined, cookie(reporter1Id)),
      context(pending.id),
    );
    await expectError(forbiddenRes, 403, "FORBIDDEN");

    const conflictRes = await approveListing(
      makeRequest(`/api/admin/listings/${sold.id}/approve`, "PATCH", undefined, cookie(admin1Id)),
      context(sold.id),
    );
    await expectError(conflictRes, 409, "CONFLICT");
  });

  // UC-F08-03: Admin xử lý báo cáo vi phạm
  it("TC-F08-03-01-01-1 [AC-F08-03-01-01]: Admin xử lý RESOLVED kèm rejectListing=true và adminNote trên tin ACTIVE", async () => {
    const listing = await createListingFixture(LISTING_STATUS.ACTIVE);
    const report = await prisma.report.create({
      data: {
        reporterId: reporter1Id,
        listingId: listing.id,
        reason: "Hàng giả mạo",
        status: REPORT_STATUS.PENDING,
      },
    });

    const listRes = await listReports(
      makeRequest("/api/reports?status=PENDING", "GET", undefined, cookie(admin1Id)),
    );
    expect(listRes.status).toBe(200);

    const res = await resolveReport(
      makeRequest(
        `/api/reports/${report.id}`,
        "PATCH",
        {
          status: REPORT_STATUS.RESOLVED,
          adminNote: "Đã xác minh vi phạm, gỡ tin ngay",
          rejectListing: true,
        },
        cookie(admin1Id),
      ),
      context(report.id),
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    const updatedReport = body.data ?? body;
    expect(updatedReport.status).toBe(REPORT_STATUS.RESOLVED);
    expect(updatedReport.adminNote).toBe("Đã xác minh vi phạm, gỡ tin ngay");

    const updatedListing = await prisma.listing.findUnique({ where: { id: listing.id } });
    expect(updatedListing?.status).toBe(LISTING_STATUS.REJECTED);
  });

  it("TC-F08-03-01-01-2 [AC-F08-03-01-01]: Admin xử lý DISMISSED báo cáo không hợp lệ, tin giữ nguyên ACTIVE", async () => {
    const listing = await createListingFixture(LISTING_STATUS.ACTIVE);
    const report = await prisma.report.create({
      data: {
        reporterId: reporter2Id,
        listingId: listing.id,
        reason: "Báo cáo nhầm",
        status: REPORT_STATUS.PENDING,
      },
    });

    const res = await resolveReport(
      makeRequest(
        `/api/reports/${report.id}`,
        "PATCH",
        {
          status: REPORT_STATUS.DISMISSED,
          adminNote: "Tin đăng hợp lệ, bác bỏ báo cáo",
        },
        cookie(admin1Id),
      ),
      context(report.id),
    );

    expect(res.status).toBe(200);
    const updatedListing = await prisma.listing.findUnique({ where: { id: listing.id } });
    expect(updatedListing?.status).toBe(LISTING_STATUS.ACTIVE);
  });

  it("TC-F08-03-01-02-1 [AC-F08-03-01-02]: Xử lý lại báo cáo đã RESOLVED hoặc rejectListing=true trên tin SOLD trả 409 CONFLICT", async () => {
    const soldListing = await createListingFixture(LISTING_STATUS.SOLD);
    const pendingReportOnSold = await prisma.report.create({
      data: {
        reporterId: reporter2Id,
        listingId: soldListing.id,
        reason: "Báo cáo tin đã bán",
        status: REPORT_STATUS.PENDING,
      },
    });

    const forbiddenRes = await resolveReport(
      makeRequest(
        `/api/reports/${pendingReportOnSold.id}`,
        "PATCH",
        { status: REPORT_STATUS.RESOLVED, adminNote: "User tự duyệt" },
        cookie(reporter1Id),
      ),
      context(pendingReportOnSold.id),
    );
    await expectError(forbiddenRes, 403, "FORBIDDEN");

    const soldConflictRes = await resolveReport(
      makeRequest(
        `/api/reports/${pendingReportOnSold.id}`,
        "PATCH",
        {
          status: REPORT_STATUS.RESOLVED,
          adminNote: "Gỡ tin đã bán",
          rejectListing: true,
        },
        cookie(admin1Id),
      ),
      context(pendingReportOnSold.id),
    );
    await expectError(soldConflictRes, 409, "CONFLICT");

    const alreadyResolved = await prisma.report.create({
      data: {
        reporterId: reporter1Id,
        listingId: soldListing.id,
        reason: "Báo cáo đã đóng",
        status: REPORT_STATUS.RESOLVED,
      },
    });

    const reResolveRes = await resolveReport(
      makeRequest(
        `/api/reports/${alreadyResolved.id}`,
        "PATCH",
        { status: REPORT_STATUS.DISMISSED, adminNote: "Xử lý lại" },
        cookie(admin1Id),
      ),
      context(alreadyResolved.id),
    );
    await expectError(reResolveRes, 409, "CONFLICT");
  });

  // UC-F08-04: Admin khóa / mở khóa tài khoản người dùng
  it("TC-F08-04-01-01-1 [AC-F08-04-01-01]: Admin khóa rồi mở khóa tài khoản USER thường; khi LOCKED gọi /api/auth/me nhận 403", async () => {
    const usersRes = await listAdminUsers(
      makeRequest("/api/admin/users", "GET", undefined, cookie(admin1Id)),
    );
    expect(usersRes.status).toBe(200);

    const lockRes = await updateUserStatus(
      makeRequest(
        `/api/admin/users/${lockTargetUserId}`,
        "PATCH",
        { status: USER_STATUS.LOCKED },
        cookie(admin1Id),
      ),
      context(lockTargetUserId),
    );
    expect(lockRes.status).toBe(200);

    const meWhileLocked = await getMe(
      makeRequest("/api/auth/me", "GET", undefined, cookie(lockTargetUserId)),
    );
    expect(meWhileLocked.status).toBe(403);

    const unlockRes = await updateUserStatus(
      makeRequest(
        `/api/admin/users/${lockTargetUserId}`,
        "PATCH",
        { status: USER_STATUS.ACTIVE },
        cookie(admin1Id),
      ),
      context(lockTargetUserId),
    );
    expect(unlockRes.status).toBe(200);
  });

  it("TC-F08-04-01-02-1 [AC-F08-04-01-02]: Admin tự khóa mình, khóa Admin khác, hoặc USER thường gọi API trả 403 FORBIDDEN", async () => {
    const selfLockRes = await updateUserStatus(
      makeRequest(
        `/api/admin/users/${admin1Id}`,
        "PATCH",
        { status: USER_STATUS.LOCKED },
        cookie(admin1Id),
      ),
      context(admin1Id),
    );
    await expectError(selfLockRes, 403, "FORBIDDEN");

    const lockOtherAdminRes = await updateUserStatus(
      makeRequest(
        `/api/admin/users/${admin2Id}`,
        "PATCH",
        { status: USER_STATUS.LOCKED },
        cookie(admin1Id),
      ),
      context(admin2Id),
    );
    await expectError(lockOtherAdminRes, 403, "FORBIDDEN");

    const userCallRes = await updateUserStatus(
      makeRequest(
        `/api/admin/users/${lockTargetUserId}`,
        "PATCH",
        { status: USER_STATUS.LOCKED },
        cookie(reporter1Id),
      ),
      context(lockTargetUserId),
    );
    await expectError(userCallRes, 403, "FORBIDDEN");
  });

  // UC-F08-05: Thống kê tổng quan & Nhật ký kiểm duyệt Admin
  it("TC-F08-05-01-01-1 [AC-F08-05-01-01]: Admin lấy thống kê tổng quan từ GET /api/admin/stats đúng cấu trúc", async () => {
    const res = await getAdminStats(
      makeRequest("/api/admin/stats", "GET", undefined, cookie(admin1Id)),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.listingsByStatus).toBeDefined();
    expect(body.data.transactionsByStatus).toBeDefined();
    expect(body.data.reportsByStatus).toBeDefined();
    expect(body.data.usersByStatus).toBeDefined();
    expect(typeof body.data.shops.total).toBe("number");
    expect(typeof body.data.shops.verified).toBe("number");
  });

  it("TC-F08-05-01-02-1 [AC-F08-05-01-02]: Guest (401), USER thường (403) và tham số lọc audit-logs sai (400)", async () => {
    await expectError(
      await getAdminStats(makeRequest("/api/admin/stats", "GET")),
      401,
      "UNAUTHENTICATED",
    );
    await expectError(
      await getAdminStats(
        makeRequest("/api/admin/stats", "GET", undefined, cookie(reporter1Id)),
      ),
      403,
      "FORBIDDEN",
    );
    await expectError(
      await getAdminAuditLogs(makeRequest("/api/admin/audit-logs", "GET")),
      401,
      "UNAUTHENTICATED",
    );
    await expectError(
      await getAdminAuditLogs(
        makeRequest("/api/admin/audit-logs", "GET", undefined, cookie(reporter1Id)),
      ),
      403,
      "FORBIDDEN",
    );
    await expectError(
      await getAdminAuditLogs(
        makeRequest(
          "/api/admin/audit-logs?action=INVALID_ACTION",
          "GET",
          undefined,
          cookie(admin1Id),
        ),
      ),
      400,
      "VALIDATION_ERROR",
    );
    await expectError(
      await getAdminAuditLogs(
        makeRequest(
          "/api/admin/audit-logs?targetType=INVALID_TARGET",
          "GET",
          undefined,
          cookie(admin1Id),
        ),
      ),
      400,
      "VALIDATION_ERROR",
    );
  });

  it("TC-F08-05-02-01-1 [AC-F08-05-02-01]: Đủ thao tác Admin đều ghi AdminAuditLog và phát Notification tương ứng", async () => {
    await prisma.notification.deleteMany({
      where: { userId: { in: [sellerId, lockTargetUserId] } },
    });

    // 1. Duyệt tin & Từ chối tin
    const pendingApprove = await createListingFixture(LISTING_STATUS.PENDING);
    const pendingReject = await createListingFixture(LISTING_STATUS.PENDING);
    expect(
      (
        await approveListing(
          makeRequest(
            `/api/admin/listings/${pendingApprove.id}/approve`,
            "PATCH",
            undefined,
            cookie(admin1Id),
          ),
          context(pendingApprove.id),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await rejectListing(
          makeRequest(
            `/api/admin/listings/${pendingReject.id}/reject`,
            "PATCH",
            undefined,
            cookie(admin1Id),
          ),
          context(pendingReject.id),
        )
      ).status,
    ).toBe(200);

    // 2. Xử lý báo cáo có gỡ tin & không gỡ tin
    const activeForReport1 = await createListingFixture(LISTING_STATUS.ACTIVE);
    const reportWithReject = await prisma.report.create({
      data: {
        reporterId: reporter1Id,
        listingId: activeForReport1.id,
        reason: "Ảnh sai thực tế",
        status: REPORT_STATUS.PENDING,
      },
    });
    expect(
      (
        await resolveReport(
          makeRequest(
            `/api/reports/${reportWithReject.id}`,
            "PATCH",
            {
              status: REPORT_STATUS.RESOLVED,
              adminNote: "Xác nhận gỡ tin",
              rejectListing: true,
            },
            cookie(admin1Id),
          ),
          context(reportWithReject.id),
        )
      ).status,
    ).toBe(200);

    const activeForReport2 = await createListingFixture(LISTING_STATUS.ACTIVE);
    const reportWithoutReject = await prisma.report.create({
      data: {
        reporterId: reporter2Id,
        listingId: activeForReport2.id,
        reason: "Báo cáo nhầm không gỡ tin",
        status: REPORT_STATUS.PENDING,
      },
    });
    expect(
      (
        await resolveReport(
          makeRequest(
            `/api/reports/${reportWithoutReject.id}`,
            "PATCH",
            {
              status: REPORT_STATUS.RESOLVED,
              adminNote: "Chỉ nhắc nhở",
              rejectListing: false,
            },
            cookie(admin1Id),
          ),
          context(reportWithoutReject.id),
        )
      ).status,
    ).toBe(200);

    // 3. Khóa & mở khóa tài khoản
    expect(
      (
        await updateUserStatus(
          makeRequest(
            `/api/admin/users/${lockTargetUserId}`,
            "PATCH",
            { status: USER_STATUS.LOCKED },
            cookie(admin1Id),
          ),
          context(lockTargetUserId),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await updateUserStatus(
          makeRequest(
            `/api/admin/users/${lockTargetUserId}`,
            "PATCH",
            { status: USER_STATUS.ACTIVE },
            cookie(admin1Id),
          ),
          context(lockTargetUserId),
        )
      ).status,
    ).toBe(200);

    // 4. Xác minh & gỡ xác minh Shop
    expect(
      (
        await verifyShop(
          makeRequest(
            `/api/admin/shops/${sellerShopId}/verify`,
            "PATCH",
            { isVerified: true },
            cookie(admin1Id),
          ),
          context(sellerShopId),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await verifyShop(
          makeRequest(
            `/api/admin/shops/${sellerShopId}/verify`,
            "PATCH",
            { isVerified: false },
            cookie(admin1Id),
          ),
          context(sellerShopId),
        )
      ).status,
    ).toBe(200);

    // Kiểm chứng AdminAuditLog qua API (không lộ passwordHash)
    const logRes = await getAdminAuditLogs(
      makeRequest(
        `/api/admin/audit-logs?page=1&limit=20&targetType=${AUDIT_TARGET_TYPE.LISTING}`,
        "GET",
        undefined,
        cookie(admin1Id),
      ),
    );
    expect(logRes.status).toBe(200);
    const logBody = await logRes.json();
    const approveEntry = logBody.data.items.find(
      (item: { action: string; targetId: string }) =>
        item.action === AUDIT_ACTION.APPROVE_LISTING &&
        item.targetId === pendingApprove.id,
    );
    expect(approveEntry).toBeDefined();
    expect("passwordHash" in approveEntry.admin).toBe(false);

    const dbAudits = await prisma.adminAuditLog.findMany({
      where: {
        adminId: admin1Id,
        targetId: {
          in: [
            pendingApprove.id,
            pendingReject.id,
            reportWithReject.id,
            reportWithoutReject.id,
            lockTargetUserId,
            sellerShopId,
          ],
        },
      },
      select: { action: true, targetId: true },
    });
    expect(dbAudits.map((a) => a.action)).toEqual(
      expect.arrayContaining([
        AUDIT_ACTION.APPROVE_LISTING,
        AUDIT_ACTION.REJECT_LISTING,
        AUDIT_ACTION.RESOLVE_REPORT,
        AUDIT_ACTION.LOCK_USER,
        AUDIT_ACTION.UNLOCK_USER,
        AUDIT_ACTION.VERIFY_SHOP,
        AUDIT_ACTION.UNVERIFY_SHOP,
      ]),
    );

    const sellerNotifs = await prisma.notification.findMany({
      where: { userId: sellerId },
      select: { type: true },
    });
    expect(sellerNotifs.map((n) => n.type)).toEqual(
      expect.arrayContaining([
        NOTIFICATION_TYPE.LISTING_APPROVED,
        NOTIFICATION_TYPE.LISTING_REJECTED,
        NOTIFICATION_TYPE.SHOP_VERIFICATION_CHANGED,
      ]),
    );
    // Chỉ có 2 thông báo LISTING_REJECTED (rejectListing + reportWithReject), không phát thêm khi rejectListing=false
    expect(
      sellerNotifs.filter((n) => n.type === NOTIFICATION_TYPE.LISTING_REJECTED)
        .length,
    ).toBe(2);

    const targetUserNotifs = await prisma.notification.findMany({
      where: { userId: lockTargetUserId },
      select: { type: true },
    });
    expect(
      targetUserNotifs.filter(
        (n) => n.type === NOTIFICATION_TYPE.ACCOUNT_STATUS_CHANGED,
      ).length,
    ).toBe(2);
  });

  it("TC-F08-02-01-03-1 [AC-F08-02-01-01]: Admin gỡ tin ACTIVE kèm reason tự từ chối đơn PENDING và ghi AuditLog", async () => {
    const activeListing = await createListingFixture(LISTING_STATUS.ACTIVE);
    const offeredListing = await createListingFixture(LISTING_STATUS.ACTIVE);
    const pr = await prisma.purchaseRequest.create({
      data: {
        listingId: activeListing.id,
        buyerId: reporter1Id,
        offeredPrice: 20000000,
        status: "PENDING",
      },
      select: { id: true },
    });
    const offer = await prisma.exchangeOffer.create({
      data: {
        targetListingId: activeListing.id,
        offeredListingId: offeredListing.id,
        proposerId: reporter2Id,
        receiverId: sellerId,
        cashTopUp: 0,
        status: "PENDING",
      },
      select: { id: true },
    });

    try {
      const reason = "Phát hiện thông số pin không trung thực";
      const res = await rejectListing(
        makeRequest(
          `/api/admin/listings/${activeListing.id}/reject`,
          "PATCH",
          { reason },
          cookie(admin1Id),
        ),
        context(activeListing.id),
      );
      expect(res.status).toBe(200);
      expect(res.headers.get("cache-control")).toBe("no-store");

      const updatedListing = await prisma.listing.findUnique({
        where: { id: activeListing.id },
        select: { status: true },
      });
      const updatedPr = await prisma.purchaseRequest.findUnique({
        where: { id: pr.id },
        select: { status: true },
      });
      const updatedOffer = await prisma.exchangeOffer.findUnique({
        where: { id: offer.id },
        select: { status: true },
      });
      expect(updatedListing?.status).toBe(LISTING_STATUS.REJECTED);
      expect(updatedPr?.status).toBe("REJECTED");
      expect(updatedOffer?.status).toBe("REJECTED");

      const audit = await prisma.adminAuditLog.findFirst({
        where: {
          targetType: AUDIT_TARGET_TYPE.LISTING,
          targetId: activeListing.id,
          action: AUDIT_ACTION.REJECT_LISTING,
        },
        orderBy: { createdAt: "desc" },
        select: { metadataJson: true },
      });
      expect(audit?.metadataJson ?? "").toContain(reason);
    } finally {
      await prisma.exchangeOffer.deleteMany({ where: { id: offer.id } });
      await prisma.purchaseRequest.deleteMany({ where: { id: pr.id } });
    }
  });

  it("TC-F08-04-01-03-1 [AC-F08-04-01-01]: Khóa tài khoản ẩn tin ACTIVE sang HIDDEN và từ chối yêu cầu mua PENDING", async () => {
    const tempUser = await prisma.user.create({
      data: {
        fullName: "Temp Lock Seller",
        email: `temp-lock-${randomUUID()}@example.com`,
        passwordHash: "hashed-password",
        role: ROLES.USER,
        status: USER_STATUS.ACTIVE,
      },
      select: { id: true },
    });
    const tempListing = await prisma.listing.create({
      data: {
        title: `Temp Lock Listing ${randomUUID()}`,
        description: "Thiết bị kiểm thử khóa tài khoản",
        price: 5000000,
        condition: Object.values(CONDITION)[0],
        status: LISTING_STATUS.ACTIVE,
        allowExchange: false,
        sellerId: tempUser.id,
        categoryId: catalogId,
        brandId,
      },
      select: { id: true },
    });
    const pr = await prisma.purchaseRequest.create({
      data: {
        listingId: tempListing.id,
        buyerId: reporter1Id,
        offeredPrice: 4800000,
        status: "PENDING",
      },
      select: { id: true },
    });

    try {
      const res = await updateUserStatus(
        makeRequest(
          `/api/admin/users/${tempUser.id}/status`,
          "PATCH",
          { status: USER_STATUS.LOCKED },
          cookie(admin1Id),
        ),
        context(tempUser.id),
      );
      expect(res.status).toBe(200);

      const afterListing = await prisma.listing.findUnique({
        where: { id: tempListing.id },
        select: { status: true },
      });
      const afterPr = await prisma.purchaseRequest.findUnique({
        where: { id: pr.id },
        select: { status: true },
      });
      expect(afterListing?.status).toBe(LISTING_STATUS.HIDDEN);
      expect(afterPr?.status).toBe("REJECTED");
    } finally {
      await prisma.purchaseRequest.deleteMany({ where: { id: pr.id } });
      await prisma.listing.deleteMany({ where: { id: tempListing.id } });
      await prisma.notification.deleteMany({ where: { userId: tempUser.id } });
      await prisma.adminAuditLog.deleteMany({
        where: { targetType: AUDIT_TARGET_TYPE.USER, targetId: tempUser.id },
      });
      await prisma.user.deleteMany({ where: { id: tempUser.id } });
    }
  });

  it("TC-F08-04-02-01-1 [AC-F08-04-02-01]: Admin phân xử DISPUTED (chốt hoàn tất bắt buộc reason và hủy mở lại tin)", async () => {
    const listingComplete = await createListingFixture(
      LISTING_STATUS.IN_TRANSACTION,
    );
    const listingCancel = await createListingFixture(
      LISTING_STATUS.IN_TRANSACTION,
    );
    const txComplete = await prisma.transaction.create({
      data: {
        type: "PURCHASE",
        listingId: listingComplete.id,
        buyerId: reporter1Id,
        sellerId,
        status: "DISPUTED",
        disputedAt: new Date(),
        disputedById: reporter1Id,
        disputeReason: "Cần Admin xác nhận biên bản bàn giao",
      },
      select: { id: true },
    });
    const txCancel = await prisma.transaction.create({
      data: {
        type: "PURCHASE",
        listingId: listingCancel.id,
        buyerId: reporter2Id,
        sellerId,
        status: "DISPUTED",
        disputedAt: new Date(),
        disputedById: reporter2Id,
        disputeReason: "Người bán không đến điểm hẹn",
      },
      select: { id: true },
    });

    try {
      const emptyRes = await completeTransaction(
        makeRequest(
          `/api/admin/transactions/${txComplete.id}/complete`,
          "PATCH",
          { reason: "   " },
          cookie(admin1Id),
        ),
        context(txComplete.id),
      );
      await expectError(emptyRes, 400, "VALIDATION_ERROR");

      const okComplete = await completeTransaction(
        makeRequest(
          `/api/admin/transactions/${txComplete.id}/complete`,
          "PATCH",
          { reason: "Hai bên đã xác nhận nhận máy đầy đủ" },
          cookie(admin1Id),
        ),
        context(txComplete.id),
      );
      expect(okComplete.status).toBe(200);
      expect(okComplete.headers.get("cache-control")).toBe("no-store");

      const okCancel = await cancelTransaction(
        makeRequest(
          `/api/admin/transactions/${txCancel.id}/cancel`,
          "PATCH",
          { reason: "Hủy tranh chấp và mở lại tin đăng" },
          cookie(admin1Id),
        ),
        context(txCancel.id),
      );
      expect(okCancel.status).toBe(200);

      const afterCancelListing = await prisma.listing.findUnique({
        where: { id: listingCancel.id },
        select: { status: true },
      });
      expect(afterCancelListing?.status).toBe(LISTING_STATUS.ACTIVE);
    } finally {
      await prisma.transaction.deleteMany({
        where: { id: { in: [txComplete.id, txCancel.id] } },
      });
    }
  });
});
