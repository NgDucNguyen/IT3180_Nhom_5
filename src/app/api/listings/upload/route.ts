import type { NextRequest } from "next/server";
import { assertSameOrigin } from "@/features/auth/validation";
import { listingErrorResponse, listingResponse } from "@/features/listing/errors";
import {
  readUploadFiles,
  saveListingImages,
  scheduleOrphanListingImageCleanup,
} from "@/features/listing/upload";
import {
  assertUploadQuota,
  recordUploadedListingImages,
} from "@/features/listing/upload-registry";
import { requireSeller } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const seller = await requireSeller(request);
    const files = await readUploadFiles(request);
    assertUploadQuota(seller.id, files.length);
    const urls = await saveListingImages(files);
    recordUploadedListingImages(seller.id, urls);
    scheduleOrphanListingImageCleanup();
    return listingResponse({ urls }, 201);
  } catch (error) {
    return listingErrorResponse(error);
  }
}
