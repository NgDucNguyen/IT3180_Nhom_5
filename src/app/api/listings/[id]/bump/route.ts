import type { NextRequest } from "next/server";
import { assertSameOrigin } from "@/features/auth/validation";
import { listingErrorResponse, listingResponse } from "@/features/listing/errors";
import { bumpListing } from "@/features/listing/service";
import { requireSeller } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const seller = await requireSeller(request);
    const { id } = await context.params;
    const bumped = await bumpListing(seller.id, id);
    return listingResponse(bumped, 200);
  } catch (error) {
    return listingErrorResponse(error);
  }
}
