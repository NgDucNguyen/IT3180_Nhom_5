"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ChatListingSummary,
  ChatMessageItem,
  ChatUserSummary,
} from "@/features/chat/service";

export interface ActiveConversationDetail {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  lastMessageAt: string;
  createdAt: string;
  listing: ChatListingSummary;
  otherUser: ChatUserSummary;
}

export interface UseConversationMessagesOptions {
  conversationId: string | null;
  currentUserId: string | null;
  enabled?: boolean;
  pollIntervalMs?: number;
  pageSize?: number;
  onMarkedRead?: (conversationId: string) => void;
}

function mergeMessagesById(
  existing: ChatMessageItem[],
  incoming: ChatMessageItem[],
): ChatMessageItem[] {
  const map = new Map<string, ChatMessageItem>();
  for (const item of existing) {
    map.set(item.id, item);
  }
  for (const item of incoming) {
    map.set(item.id, item);
  }
  return Array.from(map.values()).sort((a, b) => {
    const timeDiff = Date.parse(a.createdAt) - Date.parse(b.createdAt);
    if (timeDiff !== 0) return timeDiff;
    return a.id.localeCompare(b.id);
  });
}

export function getMessageDateKey(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatMessageDateDivider(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const todayKey = getMessageDateKey(now.toISOString());
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = getMessageDateKey(yesterday.toISOString());
  const targetKey = getMessageDateKey(iso);

  if (targetKey === todayKey) return "Hôm nay";
  if (targetKey === yesterdayKey) return "Hôm qua";
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/**
 * Hook quản lý lịch sử tin nhắn & polling an toàn cho cả ChatWorkspace và FloatingChatWidget:
 * - Có `AbortController` + `activeIdRef` chống ghi đè khi đổi hội thoại nhanh
 * - Gộp tin nhắn bằng `Map` theo ID tránh trùng lặp khi vừa gửi vừa poll
 * - Hỗ trợ phân trang cursor (`?before=<id>&limit=50`)
 * - Tự động tạm dừng polling khi tab trình duyệt đang ẩn (`document.hidden`).
 */
export function useConversationMessages({
  conversationId,
  currentUserId,
  enabled = true,
  pollIntervalMs = 2500,
  pageSize = 50,
  onMarkedRead,
}: UseConversationMessagesOptions) {
  const [conversation, setConversation] =
    useState<ActiveConversationDetail | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const activeIdRef = useRef<string | null>(conversationId);
  const abortControllerRef = useRef<AbortController | null>(null);
  const onMarkedReadRef = useRef(onMarkedRead);
  onMarkedReadRef.current = onMarkedRead;

  const markReadIfNeeded = useCallback(
    (convId: string, incomingMessages: ChatMessageItem[]) => {
      if (!currentUserId) return;
      const hasUnreadFromOther = incomingMessages.some(
        (m) => m.senderId !== currentUserId && !m.isRead,
      );
      if (!hasUnreadFromOther) return;
      void fetch(`/api/conversations/${encodeURIComponent(convId)}/read`, {
        method: "PATCH",
        credentials: "same-origin",
      }).then((res) => {
        if (res.ok && activeIdRef.current === convId) {
          onMarkedReadRef.current?.(convId);
        }
      });
    },
    [currentUserId],
  );

  const fetchLatest = useCallback(
    async (convId: string, isInitialLoad: boolean) => {
      if (!convId || !currentUserId) return;
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      if (isInitialLoad) setLoading(true);
      try {
        const res = await fetch(
          `/api/conversations/${encodeURIComponent(convId)}/messages?limit=${pageSize}`,
          {
            credentials: "same-origin",
            cache: "no-store",
            signal: controller.signal,
          },
        );
        if (!res.ok || activeIdRef.current !== convId) return;
        const body = (await res.json()) as {
          data?: {
            conversation?: ActiveConversationDetail;
            messages?: ChatMessageItem[];
            hasMore?: boolean;
            nextCursor?: string | null;
          };
        };
        if (activeIdRef.current !== convId) return;

        if (body.data?.conversation) {
          setConversation(body.data.conversation);
        }
        if (body.data?.messages) {
          const incoming = body.data.messages;
          setMessages((prev) =>
            isInitialLoad ? incoming : mergeMessagesById(prev, incoming),
          );
          if (isInitialLoad) {
            setHasMore(Boolean(body.data.hasMore));
            setNextCursor(body.data.nextCursor ?? null);
          }
          markReadIfNeeded(convId, incoming);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        // Bỏ qua lỗi mạng tạm thời khi polling
      } finally {
        if (isInitialLoad && activeIdRef.current === convId) {
          setLoading(false);
        }
      }
    },
    [currentUserId, pageSize, markReadIfNeeded],
  );

  const loadOlder = useCallback(async () => {
    const convId = activeIdRef.current;
    if (!convId || !currentUserId || !hasMore || !nextCursor || loadingOlder) {
      return;
    }
    setLoadingOlder(true);
    try {
      const params = new URLSearchParams({
        before: nextCursor,
        limit: String(pageSize),
      });
      const res = await fetch(
        `/api/conversations/${encodeURIComponent(convId)}/messages?${params.toString()}`,
        {
          credentials: "same-origin",
          cache: "no-store",
        },
      );
      if (!res.ok || activeIdRef.current !== convId) return;
      const body = (await res.json()) as {
        data?: {
          messages?: ChatMessageItem[];
          hasMore?: boolean;
          nextCursor?: string | null;
        };
      };
      if (activeIdRef.current !== convId) return;
      if (body.data?.messages) {
        const older = body.data.messages;
        setMessages((prev) => mergeMessagesById(older, prev));
        setHasMore(Boolean(body.data.hasMore));
        setNextCursor(body.data.nextCursor ?? null);
      }
    } catch {
      // Giữ nguyên trạng thái hiện tại để người dùng thử lại
    } finally {
      if (activeIdRef.current === convId) {
        setLoadingOlder(false);
      }
    }
  }, [currentUserId, hasMore, nextCursor, loadingOlder, pageSize]);

  const appendMessage = useCallback((message: ChatMessageItem) => {
    setMessages((prev) => mergeMessagesById(prev, [message]));
  }, []);

  // Reset & tải lại khi đổi hội thoại
  useEffect(() => {
    activeIdRef.current = conversationId;
    abortControllerRef.current?.abort();

    if (!conversationId || !currentUserId || !enabled) {
      setConversation(null);
      setMessages([]);
      setHasMore(false);
      setNextCursor(null);
      setLoading(false);
      return;
    }

    setMessages([]);
    setHasMore(false);
    setNextCursor(null);
    void fetchLatest(conversationId, true);

    return () => {
      abortControllerRef.current?.abort();
    };
  }, [conversationId, currentUserId, enabled, fetchLatest]);

  // Polling có tạm dừng khi tab trình duyệt đang ẩn
  useEffect(() => {
    if (!conversationId || !currentUserId || !enabled) return;

    const timer = window.setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      void fetchLatest(conversationId, false);
    }, pollIntervalMs);

    const handleVisibility = () => {
      if (typeof document !== "undefined" && !document.hidden) {
        void fetchLatest(conversationId, false);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [conversationId, currentUserId, enabled, pollIntervalMs, fetchLatest]);

  return {
    conversation,
    messages,
    loading,
    loadingOlder,
    hasMore,
    loadOlder,
    appendMessage,
  };
}
