import type { NextRequest } from "next/server";
import { ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertSameOrigin } from "@/features/auth/validation";
import {
  assertExchangeMember, editExchangeOffer, exchangeErrorResponse, parseExchangeOfferChanges,
} from "@/features/exchange/service";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const user = await requireUser(request);
    assertExchangeMember(user);
    const { id } = await context.params;
    const changes = await parseExchangeOfferChanges(request);
    const response = ok(await editExchangeOffer(user.id, id, changes));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return exchangeErrorResponse(error);
  }
}
