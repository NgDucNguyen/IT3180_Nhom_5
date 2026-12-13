import type { NextRequest } from "next/server";
import { ChatError } from "@/features/chat/errors";

export interface CreateConversationInput {
  listingId: string;
  initialMessage?: string;
}

export interface SendMessageInput {
  content: string;
  listingId?: string;
}

async function readJsonObject(request: NextRequest): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ChatError("VALIDATION_ERROR", "Dữ liệu gửi lên không đúng định dạng JSON.", 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ChatError("VALIDATION_ERROR", "Dữ liệu gửi lên không hợp lệ.", 400);
  }
  return body as Record<string, unknown>;
}

/** Kiểm tra đầu vào khi mở hội thoại theo sản phẩm (gom theo cặp người dùng). */
export async function parseCreateConversationInput(
  request: NextRequest,
): Promise<CreateConversationInput> {
  const data = await readJsonObject(request);
  const rawListingId = typeof data.listingId === "string" ? data.listingId.trim() : "";
  if (!rawListingId || rawListingId.length > 100) {
    throw new ChatError("VALIDATION_ERROR", "Mã tin đăng không hợp lệ.", 400);
  }

  let initialMessage: string | undefined;
  if (data.initialMessage !== undefined && data.initialMessage !== null) {
    if (typeof data.initialMessage !== "string") {
      throw new ChatError("VALIDATION_ERROR", "Nội dung tin nhắn không hợp lệ.", 400);
    }
    const trimmed = data.initialMessage.trim();
    if (trimmed.length > 1000) {
      throw new ChatError("VALIDATION_ERROR", "Tin nhắn tối đa 1.000 ký tự.", 400);
    }
    if (trimmed.length > 0) {
      initialMessage = trimmed;
    }
  }

  return { listingId: rawListingId, initialMessage };
}

/** Kiểm tra nội dung tin nhắn gửi đi (hỗ trợ đính kèm tùy chọn sản phẩm đang tư vấn). */
export async function parseSendMessageInput(
  request: NextRequest,
): Promise<SendMessageInput> {
  const data = await readJsonObject(request);
  const rawContent = typeof data.content === "string" ? data.content.trim() : "";
  if (!rawContent) {
    throw new ChatError("VALIDATION_ERROR", "Vui lòng nhập nội dung tin nhắn.", 400);
  }
  if (rawContent.length > 1000) {
    throw new ChatError("VALIDATION_ERROR", "Tin nhắn tối đa 1.000 ký tự.", 400);
  }

  let listingId: string | undefined;
  if (data.listingId !== undefined && data.listingId !== null && data.listingId !== "") {
    if (typeof data.listingId !== "string" || data.listingId.trim().length > 100) {
      throw new ChatError("VALIDATION_ERROR", "Mã sản phẩm đính kèm không hợp lệ.", 400);
    }
    listingId = data.listingId.trim();
  }

  return { content: rawContent, listingId };
}
