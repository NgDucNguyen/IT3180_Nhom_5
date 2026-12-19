import type { NextRequest } from "next/server";
import { assertSameOrigin } from "@/features/auth/validation";
import { listingErrorResponse, listingResponse } from "@/features/listing/errors";
import { relistListing } from "@/features/listing/service";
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
    const relisted = await relistListing(seller.id, id);
    return listingResponse(relisted, 201);
  } catch (error) {
    return listingErrorResponse(error);
  }
}
