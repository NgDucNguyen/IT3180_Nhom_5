import type { NextRequest } from "next/server";
import { ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { notificationErrorResponse } from "@/features/notification/errors";
import { listNotifications, parseNotificationFilters } from "@/features/notification/service";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const filters = parseNotificationFilters(request.nextUrl.searchParams);
    const response = ok(await listNotifications(user.id, filters));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return notificationErrorResponse(error);
  }
}
