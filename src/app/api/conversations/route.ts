import type { NextRequest } from "next/server";
import { ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertSameOrigin } from "@/features/auth/validation";
import { chatErrorResponse } from "@/features/chat/errors";
import {
  getOrCreateConversation,
  getUnreadChatCount,
  listUserConversations,
} from "@/features/chat/service";
import { parseCreateConversationInput } from "@/features/chat/validation";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const summaryOnly = new URL(request.url).searchParams.get("summary") === "1";
    const data = summaryOnly
      ? { totalUnread: await getUnreadChatCount(user.id) }
      : await listUserConversations(user.id);
    const response = ok(data);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return chatErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser(request);
    const { listingId, initialMessage } = await parseCreateConversationInput(request);
    const { created, ...data } = await getOrCreateConversation(
      user.id,
      listingId,
      initialMessage,
    );
    const response = ok(data, created ? 201 : 200);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return chatErrorResponse(error);
  }
}
