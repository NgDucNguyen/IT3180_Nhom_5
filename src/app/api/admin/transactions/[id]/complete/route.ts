import type { NextRequest } from "next/server";
import { ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";
import { assertSameOrigin } from "@/features/auth/validation";
import {
  completeTransactionByAdmin,
  transactionErrorResponse,
} from "@/features/transaction/service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * PATCH /api/admin/transactions/[id]/complete
 * Quản trị viên phân xử chốt hoàn tất giao dịch đang tranh chấp và ghi nhật ký.
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin(request);
    const { id } = await context.params;
    let reason = "";
    try {
      const body = (await request.json()) as { reason?: unknown };
      if (typeof body?.reason === "string") {
        reason = body.reason;
      }
    } catch {
      reason = "";
    }
    const response = ok(await completeTransactionByAdmin(admin.id, id, reason));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return transactionErrorResponse(error);
  }
}
