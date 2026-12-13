import type { NextRequest } from "next/server";
import { ok } from "@/lib/api-response";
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
    const body = (await request.json().catch(() => null)) as
      | { reason?: unknown }
      | null;
    const reason =
      typeof body?.reason === "string" ? body.reason : undefined;
    const response = ok(await cancelTransaction(user.id, id, reason));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return transactionErrorResponse(error);
  }
}
