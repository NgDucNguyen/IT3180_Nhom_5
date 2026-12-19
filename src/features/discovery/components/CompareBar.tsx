"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangleIcon,
  CloseXIcon,
  CompareScaleIcon,
} from "@/components/ui/Icons";
import { DeviceImage } from "@/components/ui/DeviceImage";
import { formatPriceVnd } from "@/components/ui/PriceText";
import {
  COMPARE_CHANGED_EVENT,
  MAX_COMPARE_ITEMS,
  buildCompareHref,
  type StoredCompareItem,
} from "../compare";
import {
  clearCompareItems,
  readCompareItems,
  removeCompareItem,
  type CompareNoticeDetail,
} from "../compare-storage";

/**
 * CompareBar — Thanh nổi có thể thu gọn ở cuối màn hình (tông Nâu Ấm).
 */
export function CompareBar() {
  const pathname = usePathname();
  const [items, setItems] = useState<StoredCompareItem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    function syncItems(event?: Event) {
      setItems(readCompareItems());
      const custom = event as CustomEvent<CompareNoticeDetail | undefined>;
      if (custom?.detail?.message) {
        setNotice(custom.detail.message);
      }
    }

    syncItems();
    window.addEventListener(COMPARE_CHANGED_EVENT, syncItems);
    window.addEventListener("storage", syncItems);
    return () => {
      window.removeEventListener(COMPARE_CHANGED_EVENT, syncItems);
      window.removeEventListener("storage", syncItems);
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  if (pathname === "/compare" || pathname === "/chat" || items.length === 0) {
    return null;
  }

  const compareHref = buildCompareHref(items.map((item) => item.id));
  const remainingSlots = Math.max(0, MAX_COMPARE_ITEMS - items.length);

  if (collapsed) {
    return (
      <div className="fixed bottom-4 right-4 z-40">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="inline-flex items-center gap-2 rounded-full bg-[#3e2723] px-4 py-2.5 text-xs font-bold text-white shadow-xl transition hover:bg-[#7c4a2d]"
        >
          <span className="inline-flex items-center gap-1.5">
            <CompareScaleIcon className="h-4 w-4" />
            <span>
              So sánh ({items.length}/{MAX_COMPARE_ITEMS})
            </span>
          </span>
          <span aria-hidden>▲</span>
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Thanh so sánh cấu hình thiết bị"
      className="animate-elade-fade-up fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] max-w-3xl rounded-2xl border border-[#5a3b2c] bg-[#3e2723]/95 text-amber-50 shadow-2xl backdrop-blur-md"
    >
      <div className="px-4 py-3">
        {notice && (
          <div
            role="alert"
            className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-amber-300/40 bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-100"
          >
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangleIcon className="h-4 w-4 shrink-0 text-amber-300" />
              <span>{notice}</span>
            </span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Đóng thông báo"
              className="inline-flex h-5 w-5 items-center justify-center rounded text-amber-100 hover:bg-amber-400/20"
            >
              <CloseXIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid flex-1 gap-2 sm:grid-cols-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/10 px-2.5 py-2"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <DeviceImage
                    src={item.image}
                    alt={item.title}
                    className="h-10 w-10 shrink-0 rounded-lg bg-white/10 object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white">
                      {item.title}
                    </p>
                    <p className="text-[11px] font-semibold text-amber-200">
                      {formatPriceVnd(item.price)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setItems(removeCompareItem(item.id));
                    setNotice(null);
                  }}
                  aria-label={`Bỏ ${item.title} khỏi danh sách so sánh`}
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs text-amber-200/80 transition hover:bg-white/15 hover:text-white"
                >
                  <CloseXIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}

            {Array.from({ length: remainingSlots }).map((_, index) => (
              <div
                key={`empty-slot-${index}`}
                className="hidden items-center justify-center rounded-xl border border-dashed border-white/25 bg-white/5 px-3 py-2 text-[11px] text-amber-100/70 sm:flex"
              >
                + Chọn thêm thiết bị ({items.length + index + 1}/{MAX_COMPARE_ITEMS})
              </div>
            ))}
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2 lg:justify-end">
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="rounded-xl border border-white/20 px-2.5 py-2 text-xs font-semibold text-amber-100 hover:bg-white/10"
              title="Thu gọn thanh so sánh"
            >
              ▼
            </button>

            <button
              type="button"
              onClick={() => {
                clearCompareItems();
                setItems([]);
                setNotice(null);
              }}
              className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-amber-100 transition hover:bg-white/20"
            >
              Xóa tất cả
            </button>

            <Link
              href={compareHref}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-xs transition ${
                items.length >= 2
                  ? "bg-[#7c4a2d] text-white hover:bg-[#915836]"
                  : "bg-white/20 text-amber-50 hover:bg-white/30"
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <CompareScaleIcon className="h-4 w-4" />
                <span>So sánh ({items.length})</span>
              </span>
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </div>
    </aside>
  );
}
