import { adminErrorResponse, getAdminStats } from "@/features/admin/service";
import { requireAdmin } from "@/lib/auth";
import { ok } from "@/lib/api-response";

/** Thống kê tổng quan toàn sàn cho Admin Dashboard (UC-F08-05). */
export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    const stats = await getAdminStats();
    const response = ok(stats);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return adminErrorResponse(error);
  }
}