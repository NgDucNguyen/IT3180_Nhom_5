"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { PriceText, UserAvatar } from "@/components/ui";
import {
  ChatBubbleIcon,
  CloseXIcon,
  ExpandDiagonalIcon,
  LocationPinIcon,
  MinimizeMinusIcon,
  PaperPlaneSendIcon,
} from "@/components/ui/Icons";
import { useAppSession } from "@/features/cart";
import {
  OPEN_CHAT_POPUP_EVENT,
  type OpenChatPopupDetail,
} from "@/features/chat/events";
import type {
  ChatAttachedListing,
  ChatListingSummary,
  ChatMessageItem,
  ChatUserSummary,
} from "@/features/chat/service";

interface ActivePopupConversation {
  id: string;
  listingId: string;
  listing: ChatListingSummary;
  otherUser: ChatUserSummary;
}

function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Cửa sổ trò chuyện nổi góc dưới bên trái (Floating Chat Pop-up).
 * Tự động mở khi người dùng bấm "Chat với người bán" trên trang chi tiết sản phẩm,
 * đính kèm sẵn thẻ "Tư vấn sản phẩm" và hỗ trợ mở rộng sang trang /chat toàn màn hình.
 */
export function FloatingChatWidget() {
  const { user } = useAppSession();
  const pathname = usePathname();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversation, setConversation] =
    useState<ActivePopupConversation | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [pendingAttachment, setPendingAttachment] =
    useState<ChatAttachedListing | null>(null);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const prevCountRef = useRef(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const loadConversation = useCallback(
    async (convId: string, showSpinner = false) => {
      if (!convId || !user) return;
      if (showSpinner) setLoading(true);
      try {
        const res = await fetch(
          `/api/conversations/${encodeURIComponent(convId)}/messages`,
          {
            credentials: "same-origin",
            cache: "no-store",
          },
        );
        if (!res.ok) return;
        const body = (await res.json()) as {
          data?: {
            conversation?: ActivePopupConversation;
            messages?: ChatMessageItem[];
          };
        };
        if (body.data?.conversation) {
          setConversation(body.data.conversation);
        }
        if (body.data?.messages) {
          setMessages(body.data.messages);
          const hasUnread = body.data.messages.some(
            (m) => m.senderId !== user.id && !m.isRead,
          );
          if (hasUnread) {
            void fetch(`/api/conversations/${encodeURIComponent(convId)}/read`, {
              method: "PATCH",
              credentials: "same-origin",
            });
          }
        }
      } catch {
        // Bỏ qua lỗi mạng tạm thời khi polling
      } finally {
        if (showSpinner) setLoading(false);
      }
    },
    [user],
  );

  // Lắng nghe sự kiện mở pop-up từ nút "Chat với người bán"
  useEffect(() => {
    function handleOpenEvent(event: Event) {
      const custom = event as CustomEvent<OpenChatPopupDetail>;
      const detail = custom.detail;
      if (!detail?.conversationId) return;

      setConversationId(detail.conversationId);
      setPendingAttachment(detail.attachedListing ?? null);
      setOpen(true);
      setMinimized(false);
      setError("");
      prevCountRef.current = 0;
      void loadConversation(detail.conversationId, true);

      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
    }

    window.addEventListener(OPEN_CHAT_POPUP_EVENT, handleOpenEvent);
    return () => {
      window.removeEventListener(OPEN_CHAT_POPUP_EVENT, handleOpenEvent);
    };
  }, [loadConversation]);

  // Đóng pop-up khi chuyển sang trang /chat toàn màn hình hoặc đăng xuất
  useEffect(() => {
    if (pathname === "/chat" || !user) {
      setOpen(false);
    }
  }, [pathname, user]);

  // Polling tin nhắn mỗi 2.5 giây khi pop-up đang mở
  useEffect(() => {
    if (!open || minimized || !conversationId || !user) return;
    const timer = window.setInterval(() => {
      void loadConversation(conversationId, false);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [open, minimized, conversationId, user, loadConversation]);

  // Cuộn xuống tin nhắn mới nhất
  useEffect(() => {
    if (!open || minimized) return;
    if (messages.length > prevCountRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    prevCountRef.current = messages.length;
  }, [messages, open, minimized]);

  async function handleSend() {
    const content = draft.trim();
    if (!content || !conversationId || sending) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch(
        `/api/conversations/${encodeURIComponent(conversationId)}/messages`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content,
            ...(pendingAttachment ? { listingId: pendingAttachment.id } : {}),
          }),
        },
      );
      const body = (await res.json()) as {
        data?: ChatMessageItem;
        error?: { message?: string };
      };
      if (!res.ok || !body.data) {
        setError(body.error?.message ?? "Không thể gửi tin nhắn.");
        return;
      }
      setDraft("");
      setPendingAttachment(null);
      setMessages((prev) => [...prev, body.data!]);
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setSending(false);
    }
  }

  function handleExpandToFullPage() {
    if (!conversationId) return;
    const params = new URLSearchParams({ id: conversationId });
    if (pendingAttachment) {
      params.set("attach", pendingAttachment.id);
    }
    setOpen(false);
    router.push(`/chat?${params.toString()}`);
  }

  if (!user || !open || pathname === "/chat") {
    return null;
  }

  const partnerName = conversation?.otherUser.fullName ?? "Đang kết nối...";
  const activeHeaderListing: ChatAttachedListing | null =
    pendingAttachment ??
    (conversation?.listing
      ? {
          id: conversation.listing.id,
          title: conversation.listing.title,
          price: conversation.listing.price,
          thumbnail: conversation.listing.thumbnail,
        }
      : null);

  // Trạng thái thu gọn thành thanh nhỏ ở góc dưới bên trái
  if (minimized) {
    return (
      <div className="fixed bottom-4 left-4 z-50 animate-elade-scale-in">
        <div className="flex items-center gap-2.5 rounded-2xl border border-[#e7dfd8] bg-white px-3.5 py-2.5 shadow-xl">
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="flex items-center gap-2.5 text-left"
          >
            <UserAvatar
              userId={conversation?.otherUser.id}
              fullName={partnerName}
              avatarUrl={conversation?.otherUser.avatarUrl}
              className="h-8 w-8 text-xs"
            />
            <div className="max-w-44">
              <p className="truncate text-xs font-extrabold text-[#222222]">
                {partnerName}
              </p>
              <p className="text-[10px] text-[#7c4a2d]">Bấm để mở khung chat</p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleExpandToFullPage}
            title="Mở toàn màn hình"
            aria-label="Mở toàn màn hình"
            className="rounded-lg p-1.5 text-[#6b5e55] transition hover:bg-[#f5ece4] hover:text-[#7c4a2d]"
          >
            <ExpandDiagonalIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            title="Đóng cửa sổ chat"
            aria-label="Đóng cửa sổ chat"
            className="rounded-lg p-1.5 text-[#6b5e55] transition hover:bg-rose-50 hover:text-rose-600"
          >
            <CloseXIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <aside
      aria-label={`Trò chuyện với ${partnerName}`}
      className="fixed bottom-4 left-4 z-50 flex w-[368px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[#dfd5cc] bg-white shadow-2xl animate-elade-scale-in"
    >
      {/* Header đối tác + 3 nút Mở rộng / Thu gọn / Đóng */}
      <div className="flex items-center justify-between gap-2 border-b border-[#efeae6] bg-[#faf7f4] px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <UserAvatar
            userId={conversation?.otherUser.id}
            fullName={partnerName}
            avatarUrl={conversation?.otherUser.avatarUrl}
            className="h-9 w-9 text-xs"
          />
          <div className="min-w-0">
            {conversation?.otherUser.id ? (
              <Link
                href={`/users/${conversation.otherUser.id}`}
                className="block truncate text-sm font-extrabold text-[#222222] hover:text-[#7c4a2d]"
              >
                {partnerName}
              </Link>
            ) : (
              <p className="truncate text-sm font-extrabold text-[#222222]">
                {partnerName}
              </p>
            )}
            <p className="flex items-center gap-1 truncate text-[11px] text-[#6b5e55]">
              {conversation?.otherUser.city ? (
                <>
                  <LocationPinIcon className="h-3 w-3 shrink-0 text-[#7c4a2d]" />
                  <span className="truncate">{conversation.otherUser.city}</span>
                </>
              ) : (
                <span>Trò chuyện trực tiếp</span>
              )}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={handleExpandToFullPage}
            title="Mở toàn màn hình"
            aria-label="Mở toàn màn hình"
            className="rounded-lg p-1.5 text-[#57493f] transition hover:bg-[#efeae6] hover:text-[#7c4a2d]"
          >
            <ExpandDiagonalIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setMinimized(true)}
            title="Thu gọn"
            aria-label="Thu gọn"
            className="rounded-lg p-1.5 text-[#57493f] transition hover:bg-[#efeae6] hover:text-[#7c4a2d]"
          >
            <MinimizeMinusIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            title="Đóng"
            aria-label="Đóng"
            className="rounded-lg p-1.5 text-[#57493f] transition hover:bg-rose-50 hover:text-rose-600"
          >
            <CloseXIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Dải ngữ cảnh sản phẩm đang xem ở trên cùng */}
      {activeHeaderListing && (
        <Link
          href={`/listings/${activeHeaderListing.id}`}
          className="flex items-center justify-between gap-2.5 border-b border-[#efeae6] bg-white px-3.5 py-2 transition hover:bg-[#faf7f4]"
        >
          <div className="flex min-w-0 items-center gap-2">
            <img
              src={activeHeaderListing.thumbnail}
              alt={activeHeaderListing.title}
              className="h-7 w-7 shrink-0 rounded-md border border-[#e7dfd8] object-cover"
            />
            <span className="truncate text-xs font-semibold text-[#222222]">
              {activeHeaderListing.title}
            </span>
          </div>
          <span className="shrink-0">
            <PriceText amount={activeHeaderListing.price} size="sm" />
          </span>
        </Link>
      )}

      {/* Khung lịch sử tin nhắn */}
      <div className="flex h-[300px] flex-col space-y-2.5 overflow-y-auto bg-[#faf7f4]/50 p-3.5">
        {loading && messages.length === 0 ? (
          <div className="flex flex-1 items-center justify-center text-xs text-[#8c7a6b]">
            Đang tải cuộc trò chuyện...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
            <ChatBubbleIcon className="h-6 w-6 text-[#b39c89]" />
            <p className="text-xs font-medium text-[#8c7a6b]">
              Bắt đầu trò chuyện
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderId === user.id;
            return (
              <div
                key={msg.id}
                className={`animate-elade-fade-up flex ${
                  isMine ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs shadow-2xs ${
                    isMine
                      ? "rounded-br-sm bg-[#7c4a2d] text-white"
                      : "rounded-bl-sm border border-[#e7dfd8] bg-white text-[#222222]"
                  }`}
                >
                  {msg.listing && (
                    <Link
                      href={`/listings/${msg.listing.id}`}
                      className={`mb-2 flex items-center gap-2 rounded-xl border p-1.5 transition ${
                        isMine
                          ? "border-white/20 bg-black/15 hover:bg-black/25"
                          : "border-[#efeae6] bg-[#faf7f4] hover:border-[#7c4a2d]"
                      }`}
                    >
                      <img
                        src={msg.listing.thumbnail}
                        alt={msg.listing.title}
                        className="h-9 w-9 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0">
                        <p
                          className={`truncate text-[11px] font-bold ${
                            isMine ? "text-white" : "text-[#222222]"
                          }`}
                        >
                          {msg.listing.title}
                        </p>
                        <p
                          className={`text-[11px] font-extrabold ${
                            isMine ? "text-amber-200" : "text-[#d0021b]"
                          }`}
                        >
                          {msg.listing.price.toLocaleString("vi-VN")} ₫
                        </p>
                      </div>
                    </Link>
                  )}

                  <p className="whitespace-pre-wrap break-words leading-relaxed">
                    {msg.content}
                  </p>
                  <p
                    className={`mt-1 text-right text-[10px] ${
                      isMine ? "text-amber-100/80" : "text-[#9a897c]"
                    }`}
                  >
                    {formatMessageTime(msg.createdAt)}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Thẻ "Tư vấn sản phẩm" đính kèm trước khi gửi tin nhắn */}
      {pendingAttachment && (
        <div className="border-t border-[#efeae6] bg-[#faf7f4] px-3.5 py-2.5">
          <p className="mb-1.5 text-[11px] font-bold text-[#57493f]">
            Tư vấn sản phẩm
          </p>
          <div className="flex items-center justify-between gap-2.5 border-l-2 border-[#f8b654] pl-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src={pendingAttachment.thumbnail}
                alt={pendingAttachment.title}
                className="h-10 w-10 shrink-0 rounded-lg border border-[#e7dfd8] object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#222222]">
                  {pendingAttachment.title}
                </p>
                <PriceText amount={pendingAttachment.price} size="sm" />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPendingAttachment(null)}
              title="Bỏ đính kèm sản phẩm"
              aria-label="Bỏ đính kèm sản phẩm"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#efeae6] text-[#3e2723] transition hover:bg-[#f5ece4]"
            >
              <CloseXIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Ô nhập tin nhắn (không còn câu gợi ý) */}
      <div className="border-t border-[#efeae6] bg-white p-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="flex items-center gap-2"
        >
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Nhập tin nhắn..."
            maxLength={1000}
            className="flex-1 rounded-full border border-[#dfd5cc] bg-[#faf7f4] px-3.5 py-2 text-xs text-[#222222] placeholder:text-[#9a897c] focus:border-[#7c4a2d] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            aria-label="Gửi tin nhắn"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#7c4a2d] text-white transition hover:bg-[#633922] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <PaperPlaneSendIcon className="h-4 w-4" />
          </button>
        </form>
        {error && (
          <p role="alert" className="mt-1.5 text-[11px] font-medium text-rose-600">
            {error}
          </p>
        )}
      </div>
    </aside>
  );
}
