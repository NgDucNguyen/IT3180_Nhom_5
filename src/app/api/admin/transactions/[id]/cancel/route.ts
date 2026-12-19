import { NextResponse, type NextRequest } from "next/server";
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

    const rawBody = await request.text();
    let reason: string | undefined;
    if (rawBody.trim() !== "") {
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawBody);
      } catch {
        return NextResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Nội dung JSON không hợp lệ.",
            },
          },
          { status: 400 },
        );
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return NextResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Dữ liệu không hợp lệ.",
            },
          },
          { status: 400 },
        );
      }
      const rawReason = (parsed as { reason?: unknown }).reason;
      if (rawReason !== undefined && typeof rawReason !== "string") {
        return NextResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Lý do hủy không hợp lệ.",
            },
          },
          { status: 400 },
        );
      }
      if (typeof rawReason === "string") {
        reason = rawReason.trim() || undefined;
      }
    }

    const response = ok(await cancelTransactionByAdmin(admin.id, id, reason));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return transactionErrorResponse(error);
  }
}
