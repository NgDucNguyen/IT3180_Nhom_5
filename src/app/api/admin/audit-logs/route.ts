import {
  adminErrorResponse,
  listAdminAuditLogs,
} from "@/features/admin/service";
import { requireAdmin } from "@/lib/auth";
import { ok } from "@/lib/api-response";

/** Danh sách nhật ký kiểm duyệt của Admin có lọc và phân trang (UC-F08-05). */
export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    const { searchParams } = new URL(request.url);
    const rawPage = Number(searchParams.get("page") ?? "1");
    const rawLimit = Number(searchParams.get("limit") ?? "20");
    const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
    const limit =
      Number.isInteger(rawLimit) && rawLimit >= 1 && rawLimit <= 100
        ? rawLimit
        : 20;
    const action = searchParams.get("action")?.trim() || undefined;
    const targetType = searchParams.get("targetType")?.trim() || undefined;

    const result = await listAdminAuditLogs({
      page,
      limit,
      action,
      targetType,
    });
    const response = ok(result);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return adminErrorResponse(error);
  }
}