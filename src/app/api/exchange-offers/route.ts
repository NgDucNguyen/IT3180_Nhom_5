import type { NextRequest } from "next/server";
import { ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertSameOrigin } from "@/features/auth/validation";
import {
  createExchangeOffer,
  assertExchangeMember,
  exchangeErrorResponse,
  listExchangeOffersPage,
  listMyExchangeableListings,
  parseExchangeOfferInput,
} from "@/features/exchange/service";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    assertExchangeMember(user);
    const params = request.nextUrl.searchParams;
    const includeOwn = params.get("includeOwn") === "true";
    const [offersPage, ownListings] = await Promise.all([
      listExchangeOffersPage(user.id, params),
      includeOwn ? listMyExchangeableListings(user.id) : Promise.resolve(undefined),
    ]);

    const response = ok(
      includeOwn ? { ...offersPage, offers: offersPage.items, ownListings } : offersPage,
    );
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return exchangeErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser(request);
    assertExchangeMember(user);
    const input = await parseExchangeOfferInput(request);
    const response = ok(await createExchangeOffer(user.id, input), 201);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return exchangeErrorResponse(error);
  }
}
