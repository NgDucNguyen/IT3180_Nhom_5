import type { NextRequest } from "next/server";
import { ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertSameOrigin } from "@/features/auth/validation";
import { chatErrorResponse } from "@/features/chat/errors";
import { getConversationMessages, sendMessage } from "@/features/chat/service";
import { parseSendMessageInput } from "@/features/chat/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireUser(request);
    const { id } = await context.params;
    const searchParams = new URL(request.url).searchParams;
    const before = searchParams.get("before")?.trim() || undefined;
    const rawLimit = searchParams.get("limit");
    const parsedLimit = rawLimit !== null ? Number(rawLimit) : undefined;
    const limit =
      parsedLimit !== undefined && Number.isFinite(parsedLimit) && parsedLimit >= 1
        ? Math.floor(parsedLimit)
        : undefined;

    const response = ok(
      await getConversationMessages(user.id, id, { before, limit }),
    );
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return chatErrorResponse(error);
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireUser(request);
    const { id } = await context.params;
    const { content, listingId } = await parseSendMessageInput(request);
    const response = ok(await sendMessage(user.id, id, content, listingId), 201);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return chatErrorResponse(error);
  }
}
