import type { NextRequest } from "next/server";
import { requireSeller } from "@/lib/auth";
import { assertSameOrigin } from "@/features/auth/validation";
import { listingErrorResponse, listingResponse } from "@/features/listing/errors";
import { deleteListing, editListing } from "@/features/listing/service";
import { readExpectedUpdatedAt, readListingBody, readMutationVersion, validateListingInput } from "@/features/listing/validation";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const user = await requireSeller(request);
    const { id } = await context.params;
    const body = await readListingBody(request);
    const input = validateListingInput(body, true);
    return listingResponse(await editListing(user.id, id, input, readExpectedUpdatedAt(body)));
  } catch (error) {
    return listingErrorResponse(error);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const user = await requireSeller(request);
    const { id } = await context.params;
    return listingResponse(await deleteListing(user.id, id, await readMutationVersion(request)));
  } catch (error) {
    return listingErrorResponse(error);
  }
}
