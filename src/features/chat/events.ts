import type { ChatAttachedListing } from "@/features/chat/service";

export const OPEN_CHAT_POPUP_EVENT = "elade:open-chat-popup";

export interface OpenChatPopupDetail {
  conversationId: string;
  attachedListing?: ChatAttachedListing | null;
}

/** Mở pop-up trò chuyện nổi góc dưới bên trái kèm sản phẩm đang tư vấn. */
export function openChatPopup(detail: OpenChatPopupDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<OpenChatPopupDetail>(OPEN_CHAT_POPUP_EVENT, { detail }),
  );
}
