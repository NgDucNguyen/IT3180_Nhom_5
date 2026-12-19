import type { NextRequest } from "next/server";
import { ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";
import { REPORT_STATUS, isReportStatus } from "@/lib/constants";
import { assertSameOrigin } from "@/features/auth/validation";
import {
  AdminReportError,
  adminErrorResponse,
  resolveReportByAdmin,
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
    let parsed: unknown = null;
    try {
      parsed = rawBody.trim() ? JSON.parse(rawBody) : null;
    } catch {
      throw new AdminReportError(
        "VALIDATION_ERROR",
        "Nội dung JSON không hợp lệ.",
        400,
      );
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new AdminReportError("VALIDATION_ERROR", "Dữ liệu không hợp lệ.", 400);
    }

    const body = parsed as Record<string, unknown>;
    const status = typeof body.status === "string" ? body.status : "";
    if (!isReportStatus(status)) {
      throw new AdminReportError(
        "VALIDATION_ERROR",
        "Trạng thái báo cáo không hợp lệ.",
        400,
      );
    }

    const rejectListing = body.rejectListing === true;
    if (status === REPORT_STATUS.DISMISSED && rejectListing) {
      throw new AdminReportError(
        "VALIDATION_ERROR",
        "Không thể gỡ tin khi bỏ qua báo cáo.",
        400,
      );
    }

    const adminNote =
      typeof body.adminNote === "string"
        ? body.adminNote.trim().slice(0, 500) || null
        : null;

    const response = ok(
      await resolveReportByAdmin(
        id,
        { status, adminNote, rejectListing },
        admin.id,
      ),
    );
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return adminErrorResponse(error);
  }
}
