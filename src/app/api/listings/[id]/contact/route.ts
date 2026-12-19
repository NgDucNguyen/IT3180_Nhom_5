import type { NextRequest } from "next/server";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { LISTING_STATUS, ROLES, USER_STATUS, type ListingStatus } from "@/lib/constants";
import { isListingPubliclyVisible } from "@/lib/listing-state";
import { prisma } from "@/lib/prisma";

interface ContactRouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Trả số điện thoại liên hệ đầy đủ của người bán theo yêu cầu (on-demand),
 * tránh nhúng trực tiếp số điện thoại thô vào HTML SSR trang chi tiết.
 */
export async function GET(request: NextRequest, context: ContactRouteContext) {
  try {
    const viewer = await requireUser(request);
    const { id } = await context.params;
    const listingId = id?.trim();
    if (!listingId) {
      return fail("VALIDATION_ERROR", "Mã tin đăng không hợp lệ.", 400);
    }

    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      select: {
        id: true,
        status: true,
        sellerId: true,
        seller: {
          select: {
            phone: true,
            status: true,
          },
        },
      },
    });

    if (!listing) {
      return fail("NOT_FOUND", "Không tìm thấy tin đăng.", 404);
    }

    const isOwnerOrAdmin =
      viewer.role === ROLES.ADMIN || viewer.id === listing.sellerId;
    const sellerActive = listing.seller.status === USER_STATUS.ACTIVE;
    const status = listing.status as ListingStatus;
    const canView =
      isOwnerOrAdmin ||
      (sellerActive &&
        (isListingPubliclyVisible(status) ||
          status === LISTING_STATUS.IN_TRANSACTION ||
          status === LISTING_STATUS.SOLD ||
          status === LISTING_STATUS.EXCHANGED));

    if (!canView) {
      return fail("NOT_FOUND", "Tin đăng không khả dụng.", 404);
    }

    const response = ok({ phone: listing.seller.phone ?? null });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
