import type { NextRequest } from "next/server";
import { ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertSameOrigin } from "@/features/auth/validation";
import {
  remindTransactionPartner,
  transactionErrorResponse,
} from "@/features/transaction/service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/transactions/[id]/remind
 * Gửi thông báo nhắc đối tác xác nhận giao dịch đang tiến hành (giãn cách 12 giờ).
 */
export async function POST(request: NextRequest, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireUser(request);
    const { id } = await context.params;
    const response = ok(await remindTransactionPartner(user.id, id));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return transactionErrorResponse(error);
  }
}
