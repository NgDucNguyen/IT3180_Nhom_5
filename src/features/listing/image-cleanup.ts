import { unlink } from "node:fs/promises";
import { join } from "node:path";
import { LISTING_UPLOAD_CONFIG } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

const UPLOADED_FILE = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(jpg|png|webp)$/;

export function listingImageUrls(value: string | null): string[] {
  try {
    const parsed: unknown = value ? JSON.parse(value) : null;
    return Array.isArray(parsed) ? parsed.filter((url: unknown): url is string => typeof url === "string") : [];
  } catch { return []; }
}

/** Chỉ dọn sau commit, giữ ảnh dùng chung và không theo đường dẫn do client tự tạo. */
export async function cleanupListingImages(urls: string[]): Promise<boolean> {
  let pending = false;
  for (const url of new Set(urls)) {
    if (!url.startsWith(LISTING_UPLOAD_CONFIG.PUBLIC_URL_PREFIX)) continue;
    const filename = url.slice(LISTING_UPLOAD_CONFIG.PUBLIC_URL_PREFIX.length);
    if (!UPLOADED_FILE.test(filename)) continue;
    try {
      const references = await prisma.listing.findMany({ where: { imagesJson: { contains: filename } }, select: { imagesJson: true } });
      if (references.some((row) => listingImageUrls(row.imagesJson).includes(url))) continue;
      await unlink(join(process.cwd(), LISTING_UPLOAD_CONFIG.PUBLIC_DIR_RELATIVE, filename));
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") continue;
      // DB đã commit; trả cờ rõ ràng thay vì báo rằng thay đổi đã rollback.
      pending = true;
    }
  }
  return pending;
}
