"use client";

import { useEffect } from "react";

interface VisibilitySource {
  readonly hidden: boolean;
  addEventListener(type: "visibilitychange", listener: () => void): void;
  removeEventListener(type: "visibilitychange", listener: () => void): void;
}

/** Chỉ lên lịch lần tiếp theo sau khi request kết thúc để tránh gọi chồng. */
export function startNotificationPolling(
  source: VisibilitySource,
  refresh: (signal: AbortSignal) => Promise<void>,
  intervalMs = 15_000,
) {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let active: AbortController | undefined;

  function pause() {
    clearTimeout(timer);
    active?.abort();
    active = undefined;
  }

  async function poll() {
    if (stopped || source.hidden) return;
    const controller = new AbortController();
    active = controller;
    try {
      await refresh(controller.signal);
    } catch {
      // Lỗi mạng không chấm dứt lịch kiểm tra; UI xử lý thông báo lỗi riêng.
    } finally {
      if (active === controller) {
        active = undefined;
        if (!stopped && !source.hidden) timer = setTimeout(() => void poll(), intervalMs);
      }
    }
  }

  function onVisibilityChange() {
    pause();
    if (!source.hidden) void poll();
  }

  source.addEventListener("visibilitychange", onVisibilityChange);
  void poll();
  return () => {
    stopped = true;
    pause();
    source.removeEventListener("visibilitychange", onVisibilityChange);
  };
}

export function useNotificationPolling(
  refresh: (signal: AbortSignal) => Promise<void>,
  sessionKey: string,
) {
  useEffect(() => startNotificationPolling(document, refresh), [refresh, sessionKey]);
}
