import type { NextRequest } from "next/server";
import { ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertSameOrigin } from "@/features/auth/validation";
import { notificationErrorResponse } from "@/features/notification/errors";
import { markAllNotificationsRead } from "@/features/notification/service";

export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser(request);
    const response = ok(await markAllNotificationsRead(user.id));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return notificationErrorResponse(error);
  }
}
