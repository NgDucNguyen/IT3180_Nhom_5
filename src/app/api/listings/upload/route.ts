import type { NextRequest } from "next/server";
import { assertSameOrigin } from "@/features/auth/validation";
import { listingErrorResponse, listingResponse } from "@/features/listing/errors";
import { readUploadFiles, saveListingImages } from "@/features/listing/upload";
import { requireSeller } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    await requireSeller(request);
    const urls = await saveListingImages(await readUploadFiles(request));
    return listingResponse({ urls }, 201);
  } catch (error) {
    return listingErrorResponse(error);
  }
}
