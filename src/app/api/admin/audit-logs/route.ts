import type { NextRequest } from "next/server";
import {
  AdminReportError,
  adminErrorResponse,
  listAdminAuditLogs,
} from "@/features/admin/service";
import { getPagination, ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";
import { isAuditAction, isAuditTargetType } from "@/lib/constants";

/** Danh sách nhật ký kiểm duyệt của Admin có lọc và phân trang (UC-F08-05). */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const searchParams = request.nextUrl.searchParams;
    const { page, limit } = getPagination(searchParams);

    const rawAction = searchParams.get("action")?.trim() || undefined;
    if (rawAction !== undefined && !isAuditAction(rawAction)) {
      throw new AdminReportError(
        "VALIDATION_ERROR",
        "Tham số action không hợp lệ.",
        400,
      );
    }

    const rawTargetType = searchParams.get("targetType")?.trim() || undefined;
    if (rawTargetType !== undefined && !isAuditTargetType(rawTargetType)) {
      throw new AdminReportError(
        "VALIDATION_ERROR",
        "Tham số targetType không hợp lệ.",
        400,
      );
    }

    const result = await listAdminAuditLogs({
      page,
      limit,
      action: rawAction,
      targetType: rawTargetType,
    });
    const response = ok(result);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return adminErrorResponse(error);
  }
}