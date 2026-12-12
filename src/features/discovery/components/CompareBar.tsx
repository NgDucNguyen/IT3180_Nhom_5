"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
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
 * CompareBar — Thanh nổi ở cuối màn hình hiển thị tối đa 3 thiết bị đã chọn so sánh.
 * Ẩn tự động khi danh sách rỗng hoặc người dùng đang ở ngay trang `/compare`.
 *
 * Chủ sở hữu: TV4 (UI/UX Lead & Module Discovery).
 */
export function CompareBar() {
  const pathname = usePathname();
  const [items, setItems] = useState<StoredCompareItem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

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

  if (pathname === "/compare" || items.length === 0) {
    return null;
  }

  const compareHref = buildCompareHref(items.map((item) => item.id));
  const remainingSlots = Math.max(0, MAX_COMPARE_ITEMS - items.length);

  return (
    <aside
      aria-label="Thanh so sánh cấu hình thiết bị"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-700/80 bg-slate-900/95 text-slate-100 shadow-2xl backdrop-blur-md"
    >
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
        {notice && (
          <div
            role="alert"
            className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200"
          >
            <span>⚠️ {notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Đóng thông báo"
              className="rounded px-1 text-amber-200 hover:bg-amber-400/20"
            >
              ✕
            </button>
          </div>
        )}

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Danh sách tối đa 3 thiết bị đã chọn */}
          <div className="grid flex-1 gap-2 sm:grid-cols-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-700 bg-slate-800/90 px-2.5 py-2"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-10 w-10 shrink-0 rounded-lg bg-slate-700 object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white">
                      {item.title}
                    </p>
                    <p className="text-[11px] font-semibold text-indigo-300">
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
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs text-slate-400 transition hover:bg-slate-700 hover:text-white"
                >
                  ✕
                </button>
              </div>
            ))}

            {Array.from({ length: remainingSlots }).map((_, index) => (
              <div
                key={`empty-slot-${index}`}
                className="hidden items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-800/40 px-3 py-2 text-[11px] text-slate-400 sm:flex"
              >
                + Chọn thêm thiết bị ({items.length + index + 1}/
                {MAX_COMPARE_ITEMS})
              </div>
            ))}
          </div>

          {/* Cụm nút hành động */}
          <div className="flex shrink-0 items-center justify-between gap-2.5 lg:justify-end">
            <span className="text-xs font-semibold text-slate-300">
              Đã chọn{" "}
              <strong className="text-white">
                {items.length}/{MAX_COMPARE_ITEMS}
              </strong>
            </span>

            <button
              type="button"
              onClick={() => {
                clearCompareItems();
                setItems([]);
                setNotice(null);
              }}
              className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-700 hover:text-white"
            >
              Xoá tất cả
            </button>

            <Link
              href={compareHref}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-xs transition ${
                items.length >= 2
                  ? "bg-indigo-600 text-white hover:bg-indigo-500"
                  : "bg-slate-700 text-slate-200 hover:bg-slate-600"
              }`}
            >
              <span>⚖️ So sánh ngay ({items.length})</span>
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </div>
    </aside>
  );
}
