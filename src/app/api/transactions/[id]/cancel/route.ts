import type { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertSameOrigin } from "@/features/auth/validation";
import {
  cancelTransaction,
  transactionErrorResponse,
} from "@/features/transaction/service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireUser(request);
    const { id } = await context.params;
    const rawBody = await request.text();
    let reason: string | undefined;
    if (rawBody.trim().length > 0) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawBody);
      } catch {
        const response = fail(
          "VALIDATION_ERROR",
          "Nội dung JSON gửi lên không hợp lệ.",
          400,
        );
        response.headers.set("Cache-Control", "no-store");
        return response;
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        const response = fail(
          "VALIDATION_ERROR",
          "Dữ liệu hủy giao dịch phải là đối tượng JSON.",
          400,
        );
        response.headers.set("Cache-Control", "no-store");
        return response;
      }
      const rawReason = (parsed as { reason?: unknown }).reason;
      if (rawReason !== undefined && rawReason !== null && typeof rawReason !== "string") {
        const response = fail(
          "VALIDATION_ERROR",
          "Lý do hủy phải là chuỗi văn bản.",
          400,
        );
        response.headers.set("Cache-Control", "no-store");
        return response;
      }
      reason = typeof rawReason === "string" ? rawReason : undefined;
    }
    const response = ok(await cancelTransaction(user.id, id, reason));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return transactionErrorResponse(error);
  }
}
