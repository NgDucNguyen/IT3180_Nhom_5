import type { Prisma } from "@prisma/client";
import { AuthError } from "@/features/auth/errors";
import { recordAdminAudit } from "@/lib/audit-log";
import { fail, handleApiError, type ApiErrorCode } from "@/lib/api-response";
import {
  AUTO_MODERATION_THRESHOLDS,
  evaluateListingContentRisk,
} from "@/lib/auto-moderation";
import {
  AUDIT_ACTION,
  AUDIT_TARGET_TYPE,
  EXCHANGE_OFFER_STATUS,
  LISTING_STATUS,
  PURCHASE_REQUEST_STATUS,
  NOTIFICATION_TYPE,
  REPORT_STATUS,
  ROLES,
  TRANSACTION_STATUS,
  USER_STATUS,
  isAuditAction,
  isAuditTargetType,
  type ListingStatus,
  type ReportStatus,
  type UserStatus,
} from "@/lib/constants";
import {
  assertListingTransition,
  canTransitionListing,
} from "@/lib/listing-state";
import { createNotification } from "@/lib/notifications";
import { reconcileExpiredTransactions } from "@/features/transaction/service";
import { prisma } from "@/lib/prisma";

export class AdminReportError extends Error {
  constructor(
    public code: ApiErrorCode,
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export function adminErrorResponse(error: unknown) {
  const response =
    error instanceof AdminReportError || error instanceof AuthError
      ? fail(error.code, error.message, error.status)
      : handleApiError(error);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

function normalizeAdminNote(note: string | null | undefined): string | null {
  if (typeof note !== "string") return null;
  const trimmed = note.trim();
  return trimmed.length > 0 ? trimmed.slice(0, 500) : null;
}

/** Tạo báo cáo vi phạm cho 1 tin đăng (User đã đăng nhập).
 *  Lớp 2 hậu kiểm tự động: nếu tin ACTIVE nhận >= 3 reporterId độc lập,
 *  hệ thống tự động chuyển tin về PENDING để Admin kiểm tra và thông báo cho chủ tin.
 */
export async function createListingReport(
  reporterId: string,
  input: { listingId: string; reason: string; description: string | null },
) {
  return prisma.$transaction(async (tx) => {
    const listing = await tx.listing.findUnique({
      where: { id: input.listingId },
      select: { id: true, title: true, sellerId: true, status: true },
    });
    if (!listing) {
      throw new AdminReportError("NOT_FOUND", "Tin đăng không tồn tại.", 404);
    }
    if (listing.sellerId === reporterId) {
      throw new AdminReportError(
        "FORBIDDEN",
        "Bạn không thể tự báo cáo tin đăng của chính mình.",
        403,
      );
    }

    // BUG-F08-01: Chặn gửi trùng báo cáo khi đã có báo cáo PENDING của cùng user trên cùng tin
    const existingPendingReport = await tx.report.findFirst({
      where: {
        reporterId,
        listingId: input.listingId,
        status: REPORT_STATUS.PENDING,
      },
      select: { id: true },
    });
    if (existingPendingReport) {
      throw new AdminReportError(
        "CONFLICT",
        "Bạn đã gửi báo cáo cho tin đăng này và báo cáo đang chờ xử lý.",
        409,
      );
    }

    const createdReport = await tx.report.create({
      data: {
        reporterId,
        listingId: input.listingId,
        reason: input.reason,
        description: input.description,
        status: REPORT_STATUS.PENDING,
      },
      select: {
        id: true,
        reason: true,
        description: true,
        status: true,
        createdAt: true,
        listingId: true,
      },
    });

    let listingAutoHeld = false;
    if (listing.status === LISTING_STATUS.ACTIVE) {
      const pendingReporterGroups = await tx.report.groupBy({
        by: ["reporterId"],
        where: {
          listingId: input.listingId,
          status: REPORT_STATUS.PENDING,
        },
      });
      const distinctPendingCount = pendingReporterGroups.length;
      if (
        distinctPendingCount >=
        AUTO_MODERATION_THRESHOLDS.COMMUNITY_REPORT_HOLD_COUNT
      ) {
        assertListingTransition(LISTING_STATUS.ACTIVE, LISTING_STATUS.PENDING);
        await tx.listing.update({
          where: { id: listing.id },
          data: { status: LISTING_STATUS.PENDING },
          select: { id: true },
        });
        await createNotification(
          {
            userId: listing.sellerId,
            type: NOTIFICATION_TYPE.REPORT_RESOLVED,
            title: "Tin đăng tạm chuyển về chờ kiểm tra",
            message: `Tin "${listing.title}" đã nhận ${distinctPendingCount} báo cáo độc lập từ cộng đồng nên hệ thống tạm chuyển về hàng chờ quản trị viên kiểm tra.`,
            link: "/seller/listings",
          },
          tx,
        );
        listingAutoHeld = true;
      }
    }

    return {
      ...createdReport,
      listingAutoHeld,
    };
  });
}

export async function parseCreateReportInput(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new AdminReportError(
      "VALIDATION_ERROR",
      "Nội dung JSON không hợp lệ.",
      400,
    );
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AdminReportError("VALIDATION_ERROR", "Dữ liệu không hợp lệ.", 400);
  }
  const input = body as Record<string, unknown>;
  const listingId =
    typeof input.listingId === "string" ? input.listingId.trim() : "";
  const reason = typeof input.reason === "string" ? input.reason.trim() : "";
  if (!listingId || !reason || reason.length > 100) {
    throw new AdminReportError(
      "VALIDATION_ERROR",
      "Vui lòng chọn mã tin đăng và lý do báo cáo.",
      400,
    );
  }

  let description: string | null = null;
  if (input.description !== undefined && input.description !== null) {
    if (typeof input.description !== "string") {
      throw new AdminReportError(
        "VALIDATION_ERROR",
        "Mô tả báo cáo không hợp lệ.",
        400,
      );
    }
    const trimmed = input.description.trim();
    if (trimmed.length > 1000) {
      throw new AdminReportError(
        "VALIDATION_ERROR",
        "Mô tả tối đa 1000 ký tự.",
        400,
      );
    }
    description = trimmed || null;
  }

  return { listingId, reason, description };
}

/** Danh sách tin đăng cho Admin kiểm duyệt (ưu tiên PENDING, không bị cắt khi >= 100 tin ACTIVE). */
export async function listAdminListings(status?: ListingStatus) {
  const listingSelect = {
    id: true,
    title: true,
    description: true,
    imagesJson: true,
    exchangePreference: true,
    specsJson: true,
    price: true,
    condition: true,
    status: true,
    allowExchange: true,
    createdAt: true,
    categoryId: true,
    category: { select: { id: true, name: true, slug: true } },
    brand: { select: { id: true, name: true } },
    seller: {
      select: {
        id: true,
        fullName: true,
        email: true,
        createdAt: true,
        shop: {
          select: { id: true, name: true, slug: true, isVerified: true },
        },
      },
    },
    _count: {
      select: {
        reports: { where: { status: REPORT_STATUS.PENDING } },
      },
    },
  } satisfies Prisma.ListingSelect;

  const [rows, categoryAverages] = await Promise.all([
    status
      ? prisma.listing.findMany({
          where: { status },
          orderBy: { createdAt: "desc" },
          take: 100,
          select: listingSelect,
        })
      : Promise.all([
          prisma.listing.findMany({
            where: { status: LISTING_STATUS.PENDING },
            orderBy: { createdAt: "desc" },
            select: listingSelect,
          }),
          prisma.listing.findMany({
            where: { status: { not: LISTING_STATUS.PENDING } },
            orderBy: [{ status: "asc" }, { createdAt: "desc" }],
            take: 100,
            select: listingSelect,
          }),
        ]).then(([pendingRows, otherRows]) => [...pendingRows, ...otherRows]),
    prisma.listing.groupBy({
      by: ["categoryId"],
      where: {
        status: {
          in: [
            LISTING_STATUS.ACTIVE,
            LISTING_STATUS.SOLD,
            LISTING_STATUS.EXCHANGED,
          ],
        },
      },
      _avg: { price: true },
      _min: { price: true },
      _max: { price: true },
      _count: { id: true },
    }),
  ]);

  const avgByCategory = new Map(
    categoryAverages.map((entry) => [
      entry.categoryId,
      {
        avg: entry._avg.price,
        min: entry._min.price,
        max: entry._max.price,
        count: entry._count.id,
      },
    ]),
  );

  return rows.map((row) => {
    const catStats = avgByCategory.get(row.categoryId);
    const contentRisk = evaluateListingContentRisk({
      title: row.title,
      description: row.description,
      price: row.price,
      imagesJson: row.imagesJson,
      exchangePreference: row.exchangePreference,
      specsJson: row.specsJson,
      categorySlug: row.category.slug,
      categoryAvgPrice: catStats?.avg ?? null,
      categorySampleCount: catStats?.count ?? 0,
      categoryMinPrice: catStats?.min ?? null,
      categoryMaxPrice: catStats?.max ?? null,
    });

    const reasons = [...contentRisk.reasons];
    let riskScore = contentRisk.riskScore;
    if (row._count.reports > 0) {
      riskScore = Math.min(100, riskScore + row._count.reports * 25);
      reasons.unshift(`Đang có ${row._count.reports} báo cáo chờ xử lý`);
    }

    return {
      id: row.id,
      title: row.title,
      price: row.price,
      condition: row.condition,
      status: row.status,
      allowExchange: row.allowExchange,
      createdAt: row.createdAt,
      category: { id: row.category.id, name: row.category.name },
      brand: row.brand,
      seller: {
        id: row.seller.id,
        fullName: row.seller.fullName,
        email: row.seller.email,
        shop: row.seller.shop,
      },
      moderation: {
        riskScore,
        reasons,
        pendingReports: row._count.reports,
      },
    };
  });
}

/** Admin duyệt (ACTIVE) hoặc từ chối (REJECTED) một tin đăng + ghi Audit Log & gửi thông báo. */
export async function moderateListingByAdmin(
  listingId: string,
  action: "approve" | "reject",
  adminId?: string,
  reason?: string | null,
) {
  const cleanReason = normalizeAdminNote(reason);

  return prisma.$transaction(async (tx) => {
    const listing = await tx.listing.findUnique({
      where: { id: listingId },
      select: {
        id: true,
        title: true,
        sellerId: true,
        status: true,
        seller: { select: { status: true } },
      },
    });
    if (!listing) {
      throw new AdminReportError("NOT_FOUND", "Không tìm thấy tin đăng.", 404);
    }

    if (
      action === "approve" &&
      listing.seller.status === USER_STATUS.LOCKED
    ) {
      throw new AdminReportError(
        "CONFLICT",
        "Không thể duyệt tin đăng của tài khoản đang bị khóa (LOCKED).",
        409,
      );
    }

    const targetStatus =
      action === "approve" ? LISTING_STATUS.ACTIVE : LISTING_STATUS.REJECTED;
    try {
      assertListingTransition(listing.status as ListingStatus, targetStatus);
    } catch {
      throw new AdminReportError(
        "CONFLICT",
        `Không thể chuyển trạng thái tin từ ${listing.status} sang ${targetStatus}.`,
        409,
      );
    }

    const updated = await tx.listing.update({
      where: { id: listingId },
      data: { status: targetStatus },
      select: { id: true, title: true, status: true },
    });

    if (action === "reject") {
      const pendingPurchases = await tx.purchaseRequest.findMany({
        where: { listingId: listing.id, status: PURCHASE_REQUEST_STATUS.PENDING },
        select: { id: true, buyerId: true },
      });
      if (pendingPurchases.length > 0) {
        await tx.purchaseRequest.updateMany({
          where: {
            id: { in: pendingPurchases.map((item) => item.id) },
            status: PURCHASE_REQUEST_STATUS.PENDING,
          },
          data: { status: PURCHASE_REQUEST_STATUS.REJECTED },
        });
        for (const reqItem of pendingPurchases) {
          await createNotification(
            {
              userId: reqItem.buyerId,
              type: NOTIFICATION_TYPE.PURCHASE_REQUEST_REJECTED,
              title: "Yêu cầu mua đã bị đóng",
              message: cleanReason
                ? `Yêu cầu mua thiết bị "${listing.title}" đã bị từ chối do tin đăng bị gỡ. Lý do: ${cleanReason}`
                : `Yêu cầu mua thiết bị "${listing.title}" đã bị từ chối do tin đăng bị gỡ.`,
              link: "/buyer/requests",
            },
            tx,
          );
        }
      }

      const pendingOffers = await tx.exchangeOffer.findMany({
        where: {
          status: EXCHANGE_OFFER_STATUS.PENDING,
          OR: [
            { targetListingId: listing.id },
            { offeredListingId: listing.id },
          ],
        },
        select: {
          id: true,
          proposerId: true,
          receiverId: true,
          offeredListingId: true,
        },
      });
      if (pendingOffers.length > 0) {
        await tx.exchangeOffer.updateMany({
          where: {
            id: { in: pendingOffers.map((item) => item.id) },
            status: EXCHANGE_OFFER_STATUS.PENDING,
          },
          data: { status: EXCHANGE_OFFER_STATUS.REJECTED },
        });
        for (const offerItem of pendingOffers) {
          const notifyIds = Array.from(
            new Set([
              offerItem.proposerId,
              ...(offerItem.offeredListingId === listing.id
                ? [offerItem.receiverId]
                : []),
            ]),
          );
          for (const userId of notifyIds) {
            await createNotification(
              {
                userId,
                type: NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED,
                title: "Đề nghị trao đổi đã bị đóng",
                message: cleanReason
                  ? `Đề nghị trao đổi liên quan tới "${listing.title}" đã bị từ chối do tin đăng bị gỡ. Lý do: ${cleanReason}`
                  : `Đề nghị trao đổi liên quan tới "${listing.title}" đã bị từ chối do tin đăng bị gỡ.`,
                link: "/exchanges",
              },
              tx,
            );
          }
        }
      }
    }

    if (adminId) {
      await recordAdminAudit(
        {
          adminId,
          action:
            action === "approve"
              ? AUDIT_ACTION.APPROVE_LISTING
              : AUDIT_ACTION.REJECT_LISTING,
          targetType: AUDIT_TARGET_TYPE.LISTING,
          targetId: listing.id,
          ...(cleanReason ? { reason: cleanReason } : {}),
          metadata: {
            previousStatus: listing.status,
            nextStatus: targetStatus,
            ...(cleanReason ? { reason: cleanReason } : {}),
          },
        },
        tx,
      );
    }

    await createNotification(
      {
        userId: listing.sellerId,
        type:
          action === "approve"
            ? NOTIFICATION_TYPE.LISTING_APPROVED
            : NOTIFICATION_TYPE.LISTING_REJECTED,
        title:
          action === "approve"
            ? "Tin đăng đã được duyệt"
            : "Tin đăng bị từ chối",
        message:
          action === "approve"
            ? `Tin "${listing.title}" đã hiển thị công khai trên sàn.`
            : cleanReason
              ? `Tin "${listing.title}" đã bị từ chối kiểm duyệt. Lý do: ${cleanReason}`
              : `Tin "${listing.title}" đã bị từ chối kiểm duyệt.`,
        link: "/seller/listings",
      },
      tx,
    );

    return updated;
  });
}

/** Admin xem danh sách báo cáo vi phạm. */
export async function listAdminReports(status?: ReportStatus) {
  return prisma.report.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      reason: true,
      description: true,
      status: true,
      adminNote: true,
      createdAt: true,
      reporter: { select: { id: true, fullName: true, email: true } },
      listing: {
        select: {
          id: true,
          title: true,
          status: true,
          sellerId: true,
          seller: {
            select: {
              id: true,
              fullName: true,
              shop: { select: { name: true, slug: true } },
            },
          },
        },
      },
    },
  });
}

/** Admin xử lý báo cáo (RESOLVED / DISMISSED) + tùy chọn gỡ tin vi phạm + ghi Audit Log. */
export async function resolveReportByAdmin(
  reportId: string,
  input: {
    status: ReportStatus;
    adminNote: string | null;
    rejectListing?: boolean;
  },
  adminId?: string,
) {
  if (
    input.status !== REPORT_STATUS.RESOLVED &&
    input.status !== REPORT_STATUS.DISMISSED
  ) {
    throw new AdminReportError(
      "VALIDATION_ERROR",
      "Trạng thái xử lý báo cáo phải là RESOLVED hoặc DISMISSED.",
      400,
    );
  }
  if (input.status === REPORT_STATUS.DISMISSED && input.rejectListing) {
    throw new AdminReportError(
      "VALIDATION_ERROR",
      "Không thể bỏ qua báo cáo (DISMISSED) đồng thời gỡ tin vi phạm.",
      400,
    );
  }

  const normalizedAdminNote = normalizeAdminNote(input.adminNote);

  return prisma.$transaction(async (tx) => {
    const report = await tx.report.findUnique({
      where: { id: reportId },
      select: {
        id: true,
        reporterId: true,
        status: true,
        listingId: true,
        listing: { select: { status: true, title: true, sellerId: true } },
      },
    });
    if (!report) {
      throw new AdminReportError("NOT_FOUND", "Không tìm thấy báo cáo.", 404);
    }

    // BUG-F08-02 (phần 1): Chặn xử lý lại báo cáo đã RESOLVED / DISMISSED
    if (report.status !== REPORT_STATUS.PENDING) {
      throw new AdminReportError(
        "CONFLICT",
        "Báo cáo này đã được xử lý trước đó.",
        409,
      );
    }

    // BUG-F08-02 (phần 2): Kiểm tra State Machine trước khi chuyển tin sang REJECTED
    let listingRejected = false;
    if (input.rejectListing) {
      const currentListingStatus = report.listing.status as ListingStatus;
      if (!canTransitionListing(currentListingStatus, LISTING_STATUS.REJECTED)) {
        throw new AdminReportError(
          "CONFLICT",
          `Không thể gỡ tin đang ở trạng thái ${currentListingStatus}.`,
          409,
        );
      }
      await tx.listing.update({
        where: { id: report.listingId },
        data: { status: LISTING_STATUS.REJECTED },
      });
      listingRejected = true;

      const otherPendingReports = await tx.report.findMany({
        where: {
          listingId: report.listingId,
          id: { not: reportId },
          status: REPORT_STATUS.PENDING,
        },
        select: { id: true, reporterId: true },
      });
      if (otherPendingReports.length > 0) {
        await tx.report.updateMany({
          where: {
            id: { in: otherPendingReports.map((item) => item.id) },
            status: REPORT_STATUS.PENDING,
          },
          data: {
            status: REPORT_STATUS.RESOLVED,
            adminNote:
              normalizedAdminNote ??
              "Đã đóng kèm quyết định gỡ tin đăng vi phạm.",
          },
        });
      }

      const reporterIds = Array.from(
        new Set([
          report.reporterId,
          ...otherPendingReports.map((item) => item.reporterId),
        ]),
      );
      for (const reporterId of reporterIds) {
        await createNotification(
          {
            userId: reporterId,
            type: NOTIFICATION_TYPE.REPORT_RESOLVED,
            title: "Báo cáo vi phạm đã được xử lý",
            message: `Tin đăng "${report.listing.title}" bạn báo cáo đã được Quản trị viên gỡ bỏ.`,
            link: "/notifications",
          },
          tx,
        );
      }
    }

    const updated = await tx.report.update({
      where: { id: reportId },
      data: {
        status: input.status,
        adminNote: normalizedAdminNote,
      },
      select: { id: true, status: true, adminNote: true, listingId: true },
    });

    if (adminId) {
      await recordAdminAudit(
        {
          adminId,
          action:
            input.status === REPORT_STATUS.RESOLVED
              ? AUDIT_ACTION.RESOLVE_REPORT
              : AUDIT_ACTION.DISMISS_REPORT,
          targetType: AUDIT_TARGET_TYPE.REPORT,
          targetId: report.id,
          reason: normalizedAdminNote,
          metadata: {
            listingId: report.listingId,
            rejectListing: listingRejected,
          },
        },
        tx,
      );

      if (listingRejected) {
        await recordAdminAudit(
          {
            adminId,
            action: AUDIT_ACTION.REJECT_LISTING,
            targetType: AUDIT_TARGET_TYPE.LISTING,
            targetId: report.listingId,
            reason: normalizedAdminNote,
            metadata: {
              previousStatus: report.listing.status,
              nextStatus: LISTING_STATUS.REJECTED,
              sourceReportId: report.id,
            },
          },
          tx,
        );
      }
    }

    if (listingRejected) {
      await createNotification(
        {
          userId: report.listing.sellerId,
          type: NOTIFICATION_TYPE.LISTING_REJECTED,
          title: "Tin đăng bị gỡ do vi phạm",
          message: `Tin "${report.listing.title}" đã bị gỡ sau khi xử lý báo cáo vi phạm.`,
          link: "/seller/listings",
        },
        tx,
      );
    }

    return updated;
  });
}

/** Admin xem danh sách người dùng và Shop trên sàn (không bao giờ trả passwordHash). */
export async function listAdminUsers() {
  return prisma.user.findMany({
    orderBy: [{ role: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      email: true,
      fullName: true,
      phone: true,
      role: true,
      status: true,
      createdAt: true,
      shop: {
        select: {
          id: true,
          name: true,
          slug: true,
          city: true,
          isVerified: true,
        },
      },
      _count: {
        select: { listings: true, purchaseRequests: true },
      },
    } satisfies Prisma.UserSelect,
  });
}

/** Admin khóa hoặc mở khóa tài khoản User / Seller + ghi Audit Log & gửi thông báo. */
export async function updateUserStatusByAdmin(
  adminId: string,
  targetUserId: string,
  nextStatus: UserStatus,
) {
  if (
    nextStatus !== USER_STATUS.ACTIVE &&
    nextStatus !== USER_STATUS.LOCKED
  ) {
    throw new AdminReportError(
      "VALIDATION_ERROR",
      "Trạng thái không hợp lệ.",
      400,
    );
  }
  if (adminId === targetUserId) {
    throw new AdminReportError(
      "FORBIDDEN",
      "Không thể tự khóa tài khoản Quản trị viên đang đăng nhập.",
      403,
    );
  }

  return prisma.$transaction(async (tx) => {
    const target = await tx.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, role: true, status: true },
    });
    if (!target) {
      throw new AdminReportError(
        "NOT_FOUND",
        "Không tìm thấy người dùng.",
        404,
      );
    }
    if (target.role === ROLES.ADMIN) {
      throw new AdminReportError(
        "FORBIDDEN",
        "Không được khóa tài khoản Quản trị viên khác.",
        403,
      );
    }

    const updated = await tx.user.update({
      where: { id: targetUserId },
      data: { status: nextStatus },
      select: { id: true, fullName: true, status: true },
    });

    await recordAdminAudit(
      {
        adminId,
        action:
          nextStatus === USER_STATUS.LOCKED
            ? AUDIT_ACTION.LOCK_USER
            : AUDIT_ACTION.UNLOCK_USER,
        targetType: AUDIT_TARGET_TYPE.USER,
        targetId: targetUserId,
        metadata: { previousStatus: target.status, nextStatus },
      },
      tx,
    );

    await createNotification(
      {
        userId: targetUserId,
        type: NOTIFICATION_TYPE.ACCOUNT_STATUS_CHANGED,
        title:
          nextStatus === USER_STATUS.LOCKED
            ? "Tài khoản đã bị khóa"
            : "Tài khoản đã được mở khóa",
        message:
          nextStatus === USER_STATUS.LOCKED
            ? "Tài khoản của bạn đã bị tạm khóa bởi Quản trị viên."
            : "Tài khoản của bạn đã được mở khóa và có thể hoạt động bình thường.",
        link: "/profile",
      },
      tx,
    );

    if (nextStatus === USER_STATUS.LOCKED) {
      await tx.listing.updateMany({
        where: {
          sellerId: targetUserId,
          status: { in: [LISTING_STATUS.ACTIVE, LISTING_STATUS.PENDING] },
        },
        data: { status: LISTING_STATUS.HIDDEN },
      });

      const pendReqs = await tx.purchaseRequest.findMany({
        where: {
          status: PURCHASE_REQUEST_STATUS.PENDING,
          OR: [
            { buyerId: targetUserId },
            { listing: { sellerId: targetUserId } },
          ],
        },
        select: {
          id: true,
          buyerId: true,
          listing: { select: { title: true, sellerId: true } },
        },
      });
      if (pendReqs.length > 0) {
        await tx.purchaseRequest.updateMany({
          where: {
            id: { in: pendReqs.map((r) => r.id) },
            status: PURCHASE_REQUEST_STATUS.PENDING,
          },
          data: { status: PURCHASE_REQUEST_STATUS.REJECTED },
        });
        for (const r of pendReqs) {
          const notifyId =
            r.buyerId === targetUserId ? r.listing.sellerId : r.buyerId;
          await createNotification(
            {
              userId: notifyId,
              type: NOTIFICATION_TYPE.PURCHASE_REQUEST_REJECTED,
              title: "Yêu cầu mua đã bị đóng",
              message: `Yêu cầu mua thiết bị ${r.listing.title} đã bị từ chối do tài khoản liên quan bị tạm khóa.`,
              link: "/buyer/requests",
            },
            tx,
          );
        }
      }

      const pendEx = await tx.exchangeOffer.findMany({
        where: {
          status: EXCHANGE_OFFER_STATUS.PENDING,
          OR: [
            { proposerId: targetUserId },
            { receiverId: targetUserId },
          ],
        },
        select: {
          id: true,
          proposerId: true,
          receiverId: true,
          targetListing: { select: { title: true } },
        },
      });
      if (pendEx.length > 0) {
        await tx.exchangeOffer.updateMany({
          where: {
            id: { in: pendEx.map((o) => o.id) },
            status: EXCHANGE_OFFER_STATUS.PENDING,
          },
          data: { status: EXCHANGE_OFFER_STATUS.REJECTED },
        });
        for (const o of pendEx) {
          const notifyId =
            o.proposerId === targetUserId ? o.receiverId : o.proposerId;
          await createNotification(
            {
              userId: notifyId,
              type: NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED,
              title: "Đề nghị trao đổi đã bị đóng",
              message: `Đề nghị trao đổi thiết bị ${o.targetListing.title} đã bị từ chối do tài khoản liên quan bị tạm khóa.`,
              link: "/exchanges",
            },
            tx,
          );
        }
      }

      await tx.transaction.updateMany({
        where: {
          status: TRANSACTION_STATUS.IN_PROGRESS,
          OR: [{ buyerId: targetUserId }, { sellerId: targetUserId }],
        },
        data: {
          status: TRANSACTION_STATUS.DISPUTED,
          disputedById: adminId,
          disputedAt: new Date(),
          disputeReason: "Tài khoản liên quan bị khóa bởi Quản trị viên.",
        },
      });
    }
    return updated;
  });
}

/** Admin gắn/gỡ huy hiệu "Shop Uy Tín" (isVerified) + ghi Audit Log & gửi thông báo. */
export async function setShopVerifiedByAdmin(
  shopId: string,
  isVerified: boolean,
  adminId?: string,
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.shop.findUnique({
      where: { id: shopId },
      select: { id: true, name: true, ownerId: true, isVerified: true },
    });
    if (!existing) {
      throw new AdminReportError("NOT_FOUND", "Không tìm thấy Shop.", 404);
    }

    const updated = await tx.shop.update({
      where: { id: shopId },
      data: { isVerified },
      select: { id: true, name: true, slug: true, isVerified: true },
    });

    if (adminId) {
      await recordAdminAudit(
        {
          adminId,
          action: isVerified
            ? AUDIT_ACTION.VERIFY_SHOP
            : AUDIT_ACTION.UNVERIFY_SHOP,
          targetType: AUDIT_TARGET_TYPE.SHOP,
          targetId: shopId,
          metadata: { previousVerified: existing.isVerified, isVerified },
        },
        tx,
      );
    }

    await createNotification(
      {
        userId: existing.ownerId,
        type: NOTIFICATION_TYPE.SHOP_VERIFICATION_CHANGED,
        title: isVerified
          ? "Shop đã được gắn huy hiệu Uy Tín"
          : "Huy hiệu Shop Uy Tín đã được gỡ",
        message: isVerified
          ? `Cửa hàng "${existing.name}" đã được Quản trị viên xác minh.`
          : `Huy hiệu xác minh của cửa hàng "${existing.name}" đã được cập nhật.`,
        link: "/seller/listings",
      },
      tx,
    );

    return updated;
  });
}

/** Danh sách giao dịch đang xử lý để Admin theo dõi và can thiệp nếu bị treo/tranh chấp. */
export async function listAdminInProgressTransactions() {
  await reconcileExpiredTransactions();
  const rows = await prisma.transaction.findMany({
    where: {
      status: {
        in: [TRANSACTION_STATUS.DISPUTED, TRANSACTION_STATUS.IN_PROGRESS],
      },
    },
    orderBy: [{ disputedAt: "desc" }, { createdAt: "asc" }],
    take: 50,
    select: {
      id: true,
      type: true,
      status: true,
      buyerConfirmed: true,
      sellerConfirmed: true,
      firstConfirmedAt: true,
      disputedAt: true,
      disputedById: true,
      disputeReason: true,
      disputedBy: { select: { id: true, fullName: true, email: true } },
      createdAt: true,
      listing: { select: { id: true, title: true, price: true } },
      secondaryListing: { select: { id: true, title: true } },
      buyer: { select: { id: true, fullName: true, email: true } },
      seller: { select: { id: true, fullName: true, email: true } },
    },
  });
  return rows.sort((a, b) => {
    const rankA = a.status === TRANSACTION_STATUS.DISPUTED ? 0 : 1;
    const rankB = b.status === TRANSACTION_STATUS.DISPUTED ? 0 : 1;
    return rankA - rankB;
  });
}

/** Thống kê tổng quan toàn sàn cho Admin Dashboard (UC-F08-05). */
export async function getAdminStats() {
  await reconcileExpiredTransactions();
  const [
    listingGroups,
    transactionGroups,
    reportGroups,
    userGroups,
    totalShops,
    verifiedShops,
  ] = await Promise.all([
    prisma.listing.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.transaction.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.report.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.user.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.shop.count(),
    prisma.shop.count({ where: { isVerified: true } }),
  ]);

  const listingsByStatus: Record<string, number> = {
    [LISTING_STATUS.PENDING]: 0,
    [LISTING_STATUS.ACTIVE]: 0,
    [LISTING_STATUS.HIDDEN]: 0,
    [LISTING_STATUS.IN_TRANSACTION]: 0,
    [LISTING_STATUS.SOLD]: 0,
    [LISTING_STATUS.EXCHANGED]: 0,
    [LISTING_STATUS.REJECTED]: 0,
  };
  for (const row of listingGroups) {
    listingsByStatus[row.status] = row._count._all;
  }

  const transactionsByStatus: Record<string, number> = {
    [TRANSACTION_STATUS.IN_PROGRESS]: 0,
    [TRANSACTION_STATUS.DISPUTED]: 0,
    [TRANSACTION_STATUS.COMPLETED]: 0,
    [TRANSACTION_STATUS.CANCELLED]: 0,
  };
  for (const row of transactionGroups) {
    transactionsByStatus[row.status] = row._count._all;
  }

  const reportsByStatus: Record<string, number> = {
    [REPORT_STATUS.PENDING]: 0,
    [REPORT_STATUS.RESOLVED]: 0,
    [REPORT_STATUS.DISMISSED]: 0,
  };
  for (const row of reportGroups) {
    reportsByStatus[row.status] = row._count._all;
  }

  const usersByStatus: Record<string, number> = {
    [USER_STATUS.ACTIVE]: 0,
    [USER_STATUS.LOCKED]: 0,
  };
  for (const row of userGroups) {
    usersByStatus[row.status] = row._count._all;
  }

  return {
    listingsByStatus,
    transactionsByStatus,
    disputedTransactions: transactionsByStatus[TRANSACTION_STATUS.DISPUTED] ?? 0,
    reportsByStatus,
    usersByStatus,
    shops: {
      total: totalShops,
      verified: verifiedShops,
    },
  };
}

/** Danh sách nhật ký kiểm duyệt của Admin có lọc và phân trang (UC-F08-05). */
export async function listAdminAuditLogs(options: {
  page: number;
  limit: number;
  action?: string;
  targetType?: string;
}) {
  const where: Prisma.AdminAuditLogWhereInput = {};
  if (options.action !== undefined && options.action !== "") {
    if (!isAuditAction(options.action)) {
      throw new AdminReportError(
        "VALIDATION_ERROR",
        "Tham số action không hợp lệ.",
        400,
      );
    }
    where.action = options.action;
  }
  if (options.targetType !== undefined && options.targetType !== "") {
    if (!isAuditTargetType(options.targetType)) {
      throw new AdminReportError(
        "VALIDATION_ERROR",
        "Tham số targetType không hợp lệ.",
        400,
      );
    }
    where.targetType = options.targetType;
  }

  const skip = (options.page - 1) * options.limit;
  const [items, total] = await Promise.all([
    prisma.adminAuditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: options.limit,
      select: {
        id: true,
        adminId: true,
        action: true,
        targetType: true,
        targetId: true,
        reason: true,
        metadataJson: true,
        createdAt: true,
        admin: {
          select: {
            id: true,
            email: true,
            fullName: true,
          },
        },
      },
    }),
    prisma.adminAuditLog.count({ where }),
  ]);

  return {
    items,
    page: options.page,
    limit: options.limit,
    total,
  };
}
