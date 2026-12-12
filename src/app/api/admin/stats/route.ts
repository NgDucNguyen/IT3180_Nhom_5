import type { NextRequest } from "next/server";
import { adminErrorResponse, getAdminStats } from "@/features/admin/service";
import { ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";

/** Thống kê tổng quan toàn sàn cho Admin Dashboard (UC-F08-05). */
export async function GET(request: NextRequest) {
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