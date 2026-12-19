import type { NextRequest } from "next/server";
import { ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertSameOrigin } from "@/features/auth/validation";
import { PurchaseError, purchaseErrorResponse } from "@/features/purchase/errors";
import {
  createPurchaseRequest,
  getPurchaseRequestPage,
} from "@/features/purchase/service";
import {
  parseCreatePurchaseRequestInput,
  parsePurchaseRequestFilters,
} from "@/features/purchase/validation";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const boxParam = request.nextUrl.searchParams.get("box");
    if (boxParam !== null && boxParam !== "received" && boxParam !== "sent") {
      throw new PurchaseError("VALIDATION_ERROR", "Hộp yêu cầu mua không hợp lệ.", 400);
    }
    const filters = parsePurchaseRequestFilters(request.nextUrl.searchParams);
    const data = await getPurchaseRequestPage(user.id, boxParam === "received" ? "received" : "sent", filters);
    const response = ok(data);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return purchaseErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser(request);
    const input = await parseCreatePurchaseRequestInput(request);
    const response = ok(await createPurchaseRequest(user.id, input), 201);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return purchaseErrorResponse(error);
  }
}
