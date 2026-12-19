import type { Prisma } from "@prisma/client";
import { LISTING_UPLOAD_CONFIG } from "@/lib/constants";
import { ListingError } from "./errors";

const UPLOADED_FILE_REGEX =
  /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(?:jpg|png|webp)$/;
const UPLOAD_QUOTA_WINDOW_MS = 10 * 60 * 1000;
export const MAX_UPLOAD_FILES_PER_10M = 40;

interface UploadedImageMeta {
  ownerId: string;
  uploadedAt: number;
}

const globalForUploadRegistry = globalThis as unknown as {
  listingUploadRegistry?: Map<string, UploadedImageMeta>;
  listingUploadHistory?: Map<string, number[]>;
};

function getRegistry(): Map<string, UploadedImageMeta> {
  if (!globalForUploadRegistry.listingUploadRegistry) {
    globalForUploadRegistry.listingUploadRegistry = new Map();
  }
  return globalForUploadRegistry.listingUploadRegistry;
}

function getHistory(): Map<string, number[]> {
  if (!globalForUploadRegistry.listingUploadHistory) {
    globalForUploadRegistry.listingUploadHistory = new Map();
  }
  return globalForUploadRegistry.listingUploadHistory;
}

export function resetUploadRegistryForTests(): void {
  globalForUploadRegistry.listingUploadRegistry?.clear();
  globalForUploadRegistry.listingUploadHistory?.clear();
}

/** Ghi nhận chủ sở hữu các ảnh tạm vừa được người bán tải lên. */
export function recordUploadedListingImages(
  sellerId: string,
  urls: string[],
): void {
  const registry = getRegistry();
  const history = getHistory();
  const now = Date.now();

  for (const url of urls) {
    registry.set(url, { ownerId: sellerId, uploadedAt: now });
  }

  const recent = (history.get(sellerId) ?? []).filter(
    (ts) => now - ts < UPLOAD_QUOTA_WINDOW_MS,
  );
  for (let i = 0; i < urls.length; i++) recent.push(now);
  history.set(sellerId, recent);
}

/** Giới hạn tần suất tải ảnh theo người dùng để chống lạm dụng ổ đĩa. */
export function assertUploadQuota(sellerId: string, fileCount: number): void {
  const history = getHistory();
  const now = Date.now();
  const recent = (history.get(sellerId) ?? []).filter(
    (ts) => now - ts < UPLOAD_QUOTA_WINDOW_MS,
  );
  if (recent.length + fileCount > MAX_UPLOAD_FILES_PER_10M) {
    history.set(sellerId, recent);
    throw new ListingError(
      "RATE_LIMITED",
      "Bạn đã tải lên quá nhiều ảnh trong thời gian ngắn. Vui lòng thử lại sau.",
      429,
    );
  }
}

/**
 * Chặn người bán khác gắn trái phép URL ảnh `/uploads/listings/<uuid>` của nạn nhân
 * nhằm xem trộm hoặc ghim vĩnh viễn tệp trên ổ đĩa.
 */
export async function assertListingImagesOwnership(
  tx: Prisma.TransactionClient,
  sellerId: string,
  urls: string[],
  existingOwnedUrls: string[],
): Promise<void> {
  const alreadyOwned = new Set(existingOwnedUrls);
  const registry = getRegistry();
  const { PUBLIC_URL_PREFIX } = LISTING_UPLOAD_CONFIG;

  for (const url of new Set(urls)) {
    if (alreadyOwned.has(url)) continue;
    if (!url.startsWith(PUBLIC_URL_PREFIX)) continue;
    const filename = url.slice(PUBLIC_URL_PREFIX.length);
    if (!UPLOADED_FILE_REGEX.test(filename)) continue;

    const meta = registry.get(url);
    if (meta && meta.ownerId !== sellerId) {
      throw new ListingError(
        "FORBIDDEN",
        "Bạn không có quyền sử dụng ảnh tải lên của thành viên khác.",
        403,
      );
    }

    const otherOwnerListing = await tx.listing.findFirst({
      where: {
        sellerId: { not: sellerId },
        imagesJson: { contains: filename },
      },
      select: { id: true },
    });
    if (otherOwnerListing) {
      throw new ListingError(
        "FORBIDDEN",
        "Bạn không có quyền sử dụng ảnh tải lên của thành viên khác.",
        403,
      );
    }
  }
}
