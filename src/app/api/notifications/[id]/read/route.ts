import type { NextRequest } from "next/server";
import { ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertSameOrigin } from "@/features/auth/validation";
import { notificationErrorResponse } from "@/features/notification/errors";
import { markNotificationRead } from "@/features/notification/service";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const user = await requireUser(request);
    const { id } = await context.params;
    const response = ok(await markNotificationRead(user.id, id));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return notificationErrorResponse(error);
  }
}
