"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, EmptyState, PriceText, UserAvatar } from "@/components/ui";
import {
  ChatBubbleIcon,
  CloseXIcon,
  LocationPinIcon,
  PhoneIcon,
} from "@/components/ui/Icons";
import {
  formatMessageDateDivider,
  getMessageDateKey,
  useConversationMessages,
} from "@/features/chat/hooks/useConversationMessages";
import type {
  ChatAttachedListing,
  ChatConversationSummary,
  ChatMessageItem,
} from "@/features/chat/service";

export interface ChatWorkspaceProps {
  currentUserId: string;
  initialConversations: ChatConversationSummary[];
  initialSelectedId?: string;
  initialAttachListingId?: string;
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
 * Giao diện Trò chuyện trực tuyến 1-1 toàn màn hình (/chat) theo cặp người dùng.
 * Giữa 2 người dùng chỉ có 1 cuộc hội thoại duy nhất; mỗi sản phẩm được tư vấn
 * hiển thị bằng thẻ đính kèm ngay trong dòng tin nhắn.
 */
export function ChatWorkspace({
  currentUserId,
  initialConversations,
  initialSelectedId,
  initialAttachListingId,
}: ChatWorkspaceProps) {
  const [conversations, setConversations] =
    useState<ChatConversationSummary[]>(initialConversations);
  const [selectedId, setSelectedId] = useState<string>(
    initialSelectedId && initialConversations.some((c) => c.id === initialSelectedId)
      ? initialSelectedId
      : (initialConversations[0]?.id ?? ""),
  );
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  // Khởi tạo thẻ "Tư vấn sản phẩm" nếu người dùng vừa mở rộng từ pop-up chat kèm ?attach=
  const [pendingAttachment, setPendingAttachment] =
    useState<ChatAttachedListing | null>(() => {
      if (!initialAttachListingId) return null;
      const targetConv = initialConversations.find(
        (c) =>
          (initialSelectedId ? c.id === initialSelectedId : true) &&
          c.listing.id === initialAttachListingId,
      );
      if (!targetConv) return null;
      return {
        id: targetConv.listing.id,
        title: targetConv.listing.title,
        price: targetConv.listing.price,
        thumbnail: targetConv.listing.thumbnail,
      };
    });

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const lastMessageIdRef = useRef<string | null>(null);

  const selectedConversation =
    conversations.find((c) => c.id === selectedId) ?? null;

  const handleMarkedRead = useCallback((convId: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c)),
    );
  }, []);

  const {
    messages,
    loading: loadingMessages,
    loadingOlder,
    hasMore,
    loadOlder,
    appendMessage,
  } = useConversationMessages({
    conversationId: selectedId || null,
    currentUserId,
    enabled: Boolean(selectedId),
    pollIntervalMs: 2500,
    pageSize: 50,
    onMarkedRead: handleMarkedRead,
  });

  const refreshInbox = useCallback(async () => {
    if (typeof document !== "undefined" && document.hidden) return;
    try {
      const res = await fetch("/api/conversations", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!res.ok) return;
      const body = (await res.json()) as {
        data?: { items?: ChatConversationSummary[] };
      };
      if (body.data?.items) {
        setConversations(body.data.items);
      }
    } catch {
      // Giữ nguyên danh sách hiện tại nếu mạng chập chờn
    }
  }, []);

  // Reset mốc cuộn khi đổi hội thoại
  useEffect(() => {
    lastMessageIdRef.current = null;
  }, [selectedId]);

  // Chỉ cuộn xuống cuối khi tin nhắn MỚI NHẤT thay đổi (không cuộn ngược khi tải tin cũ hơn)
  useEffect(() => {
    const latestId = messages[messages.length - 1]?.id ?? null;
    if (latestId && latestId !== lastMessageIdRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      lastMessageIdRef.current = latestId;
    }
  }, [messages]);

  // Polling danh sách hội thoại mỗi 3 giây (tạm dừng khi tab ẩn)
  useEffect(() => {
    const timer = window.setInterval(() => {
      void refreshInbox();
    }, 3000);
    const handleVisibility = () => {
      if (!document.hidden) {
        void refreshInbox();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [refreshInbox]);

  function handleSelectConversation(convId: string) {
    if (convId !== selectedId) {
      setPendingAttachment(null);
      setError("");
    }
    setSelectedId(convId);
  }

  async function handleSend() {
    const content = draft.trim();
    if (!content || !selectedId || sending) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch(
        `/api/conversations/${encodeURIComponent(selectedId)}/messages`,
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
      appendMessage(body.data);
      void refreshInbox();
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setSending(false);
    }
  }

  if (conversations.length === 0) {
    return (
      <EmptyState
        icon={<ChatBubbleIcon className="h-7 w-7 text-[#7c4a2d]" />}
        title="Bạn chưa có cuộc trò chuyện nào"
        description="Mở bất kỳ tin đăng thiết bị điện tử nào và bấm 'Chat với người bán' để bắt đầu trao đổi."
        actionLabel="Khám phá thiết bị ngay"
        actionHref="/listings"
      />
    );
  }

  return (
    <div className="grid min-h-[600px] overflow-hidden rounded-3xl border border-[#e7dfd8] bg-white shadow-2xs lg:grid-cols-12">
      {/* CỘT TRÁI: Danh sách hội thoại chia theo từng người dùng (1 dòng / đối tác) */}
      <aside className="flex flex-col border-b border-[#efeae6] lg:col-span-4 lg:border-b-0 lg:border-r">
        <div className="border-b border-[#efeae6] bg-[#faf7f4] px-4 py-3.5">
          <h2 className="text-sm font-extrabold text-[#3e2723]">
            Hộp thư ({conversations.length})
          </h2>
        </div>

        <div className="max-h-72 divide-y divide-[#f2ece7] overflow-y-auto lg:max-h-[560px]">
          {conversations.map((conv) => {
            const active = conv.id === selectedId;
            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => handleSelectConversation(conv.id)}
                className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition ${
                  active
                    ? "bg-[#f5ece4]/90"
                    : "bg-white hover:bg-[#faf7f4]"
                }`}
              >
                <UserAvatar
                  userId={conv.otherUser.id}
                  fullName={conv.otherUser.fullName}
                  avatarUrl={conv.otherUser.avatarUrl}
                  className="h-11 w-11 text-sm"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-extrabold text-[#222222]">
                      {conv.otherUser.fullName}
                    </p>
                    {conv.unreadCount > 0 ? (
                      <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#d0021b] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {conv.unreadCount}
                      </span>
                    ) : (
                      <span className="shrink-0 text-[10px] text-[#9a897c]">
                        {formatMessageTime(conv.lastMessageAt)}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[#6b5e55]">
                    {conv.lastMessage
                      ? conv.lastMessage.content
                      : "Bắt đầu trò chuyện"}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* CỘT PHẢI: Khung tin nhắn đang chọn */}
      <section className="flex flex-col lg:col-span-8">
        {selectedConversation ? (
          <>
            {/* Header đối tác + Sản phẩm trao đổi gần nhất */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efeae6] bg-[#faf7f4] px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <UserAvatar
                  userId={selectedConversation.otherUser.id}
                  fullName={selectedConversation.otherUser.fullName}
                  avatarUrl={selectedConversation.otherUser.avatarUrl}
                  className="h-10 w-10 text-sm"
                />
                <div className="min-w-0">
                  <Link
                    href={`/users/${selectedConversation.otherUser.id}`}
                    className="block truncate text-sm font-extrabold text-[#222222] hover:text-[#7c4a2d]"
                  >
                    {selectedConversation.otherUser.fullName}
                  </Link>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#6b5e55]">
                    <span className="inline-flex items-center gap-1">
                      <LocationPinIcon className="h-3.5 w-3.5 shrink-0" />
                      {selectedConversation.otherUser.city}
                    </span>
                    {selectedConversation.otherUser.phone && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <PhoneIcon className="h-3.5 w-3.5 shrink-0" />
                          {selectedConversation.otherUser.phone}
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <Link
                href={`/listings/${selectedConversation.listing.id}`}
                className="flex items-center gap-2.5 rounded-2xl border border-[#e7dfd8] bg-white px-3 py-1.5 transition hover:border-[#7c4a2d]"
              >
                <img
                  src={selectedConversation.listing.thumbnail}
                  alt={selectedConversation.listing.title}
                  className="h-9 w-9 rounded-lg object-cover"
                />
                <div className="max-w-48">
                  <p className="truncate text-xs font-bold text-[#222222]">
                    {selectedConversation.listing.title}
                  </p>
                  <PriceText amount={selectedConversation.listing.price} size="sm" />
                </div>
              </Link>
            </div>

            {/* Danh sách tin nhắn */}
            <div className="flex max-h-[430px] min-w-0 flex-1 flex-col space-y-3 overflow-y-auto bg-[#faf7f4]/50 p-4">
              {hasMore && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    disabled={loadingOlder}
                    onClick={() => void loadOlder()}
                    className="rounded-full border border-[#dfd5cc] bg-white px-3.5 py-1 text-xs font-semibold text-[#57493f] shadow-2xs transition hover:border-[#7c4a2d] hover:text-[#7c4a2d] disabled:opacity-60"
                  >
                    {loadingOlder ? "Đang tải..." : "Tải tin cũ hơn"}
                  </button>
                </div>
              )}

              {loadingMessages && messages.length === 0 ? (
                <div className="flex flex-1 items-center justify-center text-xs text-[#8c7a6b]">
                  Đang tải cuộc trò chuyện...
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-1 items-center justify-center text-xs text-[#8c7a6b]">
                  Bắt đầu trò chuyện
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isMine = msg.senderId === currentUserId;
                  const currentDateKey = getMessageDateKey(msg.createdAt);
                  const prevDateKey =
                    idx > 0 ? getMessageDateKey(messages[idx - 1].createdAt) : "";
                  const showDateDivider =
                    currentDateKey && currentDateKey !== prevDateKey;

                  return (
                    <div key={msg.id} className="min-w-0 space-y-2">
                      {showDateDivider && (
                        <div className="flex items-center justify-center py-1">
                          <span className="rounded-full border border-[#e7dfd8] bg-white px-3 py-0.5 text-[10px] font-semibold text-[#8c7a6b]">
                            {formatMessageDateDivider(msg.createdAt)}
                          </span>
                        </div>
                      )}
                      <div
                        className={`animate-elade-fade-up flex min-w-0 ${isMine ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`min-w-0 max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm shadow-2xs ${
                            isMine
                              ? "rounded-br-sm bg-[#7c4a2d] text-white"
                              : "rounded-bl-sm border border-[#e7dfd8] bg-white text-[#222222]"
                          }`}
                        >
                          {msg.listing && (
                            <Link
                              href={`/listings/${msg.listing.id}`}
                              className={`mb-2 flex min-w-0 items-center gap-2.5 rounded-xl border p-2 transition ${
                                isMine
                                  ? "border-white/20 bg-black/15 hover:bg-black/25"
                                  : "border-[#efeae6] bg-[#faf7f4] hover:border-[#7c4a2d]"
                              }`}
                            >
                              <img
                                src={msg.listing.thumbnail}
                                alt={msg.listing.title}
                                className="h-11 w-11 shrink-0 rounded-lg object-cover"
                              />
                              <div className="min-w-0">
                                <p
                                  className={`text-[10px] font-semibold uppercase tracking-wide ${
                                    isMine ? "text-amber-100/80" : "text-[#8c7a6b]"
                                  }`}
                                >
                                  Tư vấn sản phẩm
                                </p>
                                <p
                                  className={`truncate text-xs font-bold ${
                                    isMine ? "text-white" : "text-[#222222]"
                                  }`}
                                >
                                  {msg.listing.title}
                                </p>
                                <p
                                  className={`text-xs font-extrabold ${
                                    isMine ? "text-amber-200" : "text-[#d0021b]"
                                  }`}
                                >
                                  {msg.listing.price.toLocaleString("vi-VN")} ₫
                                </p>
                              </div>
                            </Link>
                          )}

                          <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed">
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
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Thẻ "Tư vấn sản phẩm" đính kèm trước khi gửi (khi mở rộng từ pop-up) */}
            {pendingAttachment && (
              <div className="border-t border-[#efeae6] bg-[#faf7f4] px-4 py-2.5">
                <p className="mb-1.5 text-[11px] font-bold text-[#57493f]">
                  Tư vấn sản phẩm
                </p>
                <div className="flex items-center justify-between gap-3 border-l-2 border-[#f8b654] pl-3">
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

            {/* Ô nhập tin nhắn (không còn câu hỏi gợi ý) */}
            <div className="border-t border-[#efeae6] bg-white p-3.5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSend();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Nhập tin nhắn..."
                  maxLength={1000}
                  className="flex-1 rounded-full border border-[#dfd5cc] bg-[#faf7f4] px-4 py-2.5 text-sm text-[#222222] placeholder:text-[#9a897c] focus:border-[#7c4a2d] focus:bg-white focus:outline-none"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={sending || !draft.trim()}
                  className="rounded-full px-5"
                >
                  {sending ? "Đang gửi..." : "Gửi"}
                </Button>
              </form>

              {error && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
                  {error}
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8 text-sm text-[#8c7a6b]">
            Chọn một cuộc trò chuyện ở danh sách bên trái để xem tin nhắn.
          </div>
        )}
      </section>
    </div>
  );
}
