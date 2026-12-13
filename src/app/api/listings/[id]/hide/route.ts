import type { NextRequest } from "next/server";
import { requireSeller } from "@/lib/auth";
import { assertSameOrigin } from "@/features/auth/validation";
import { listingErrorResponse, listingResponse } from "@/features/listing/errors";
import { toggleListingVisibility } from "@/features/listing/service";
import { readMutationVersion } from "@/features/listing/validation";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const user = await requireSeller(request);
    const { id } = await context.params;
    return listingResponse(await toggleListingVisibility(user.id, id, await readMutationVersion(request)));
  } catch (error) {
    return listingErrorResponse(error);
  }
}
