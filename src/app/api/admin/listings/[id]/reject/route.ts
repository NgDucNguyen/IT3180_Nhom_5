import type { NextRequest } from "next/server";
import { ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";
import { assertSameOrigin } from "@/features/auth/validation";
import {
  AdminReportError,
  adminErrorResponse,
  moderateListingByAdmin,
} from "@/features/admin/service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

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
        throw new AdminReportError(
          "VALIDATION_ERROR",
          "Nội dung JSON không hợp lệ.",
          400,
        );
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new AdminReportError(
          "VALIDATION_ERROR",
          "Dữ liệu không hợp lệ.",
          400,
        );
      }
      const rawReason = (parsed as { reason?: unknown }).reason;
      if (rawReason !== undefined && typeof rawReason !== "string") {
        throw new AdminReportError(
          "VALIDATION_ERROR",
          "Lý do từ chối không hợp lệ.",
          400,
        );
      }
      if (typeof rawReason === "string") {
        reason = rawReason.trim() || undefined;
      }
    }

    const response = ok(
      await moderateListingByAdmin(id, "reject", admin.id, reason),
    );
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return adminErrorResponse(error);
  }
}
