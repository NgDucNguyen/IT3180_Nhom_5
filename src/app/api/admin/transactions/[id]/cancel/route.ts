import type { NextRequest } from "next/server";
import { ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";
import { assertSameOrigin } from "@/features/auth/validation";
import {
  cancelTransactionByAdmin,
  transactionErrorResponse,
} from "@/features/transaction/service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * PATCH /api/admin/transactions/[id]/cancel
 * Quản trị viên hủy giao dịch đang treo/tranh chấp, mở lại tin đăng và ghi nhật ký.
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin(request);
    const { id } = await context.params;
    let reason: string | undefined;
    try {
      const body = (await request.json()) as { reason?: unknown };
      if (typeof body?.reason === "string") {
        reason = body.reason;
      }
    } catch {
      // Cho phép gửi body rỗng nếu Admin không nhập ghi chú
    }
    const response = ok(await cancelTransactionByAdmin(admin.id, id, reason));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return transactionErrorResponse(error);
  }
}
