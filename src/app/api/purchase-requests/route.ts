import type { NextRequest } from "next/server";
import { ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertSameOrigin } from "@/features/auth/validation";
import { PurchaseError, purchaseErrorResponse } from "@/features/purchase/errors";
import {
  createPurchaseRequest,
  getBuyerPurchaseRequests,
  listPurchaseRequests,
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
    // TV6 đang dùng mảng yêu cầu nhận được; giữ contract đó trong lúc tích hợp.
    const data = boxParam === "received"
      ? await listPurchaseRequests(user.id, "received")
      : await getBuyerPurchaseRequests(user.id, filters);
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
