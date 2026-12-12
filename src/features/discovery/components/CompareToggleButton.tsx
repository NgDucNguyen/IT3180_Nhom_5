"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  COMPARE_CHANGED_EVENT,
  MAX_COMPARE_ITEMS,
  buildCompareHref,
  type StoredCompareItem,
} from "../compare";
import { readCompareItems, toggleCompareItem } from "../compare-storage";

export interface CompareToggleButtonProps {
  listing: StoredCompareItem;
  variant?: "card" | "detail";
  disabled?: boolean;
  className?: string;
}

/**
 * Nút chọn/bỏ thiết bị vào danh sách so sánh cấu hình (tối đa 3 tin ACTIVE).
 * Đồng bộ real-time qua localStorage và custom event với CompareBar & /compare.
 *
 * Chủ sở hữu: TV4 (UI/UX Lead & Module Discovery).
 */
export function CompareToggleButton({
  listing,
  variant = "card",
  disabled = false,
  className = "",
}: CompareToggleButtonProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [limitNotice, setLimitNotice] = useState<string | null>(null);

  useEffect(() => {
    function syncFromStorage() {
      setSelectedIds(readCompareItems().map((item) => item.id));
    }

    syncFromStorage();
    window.addEventListener(COMPARE_CHANGED_EVENT, syncFromStorage);
    window.addEventListener("storage", syncFromStorage);
    return () => {
      window.removeEventListener(COMPARE_CHANGED_EVENT, syncFromStorage);
      window.removeEventListener("storage", syncFromStorage);
    };
  }, []);

  useEffect(() => {
    if (!limitNotice) return;
    const timer = window.setTimeout(() => setLimitNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [limitNotice]);

  const isSelected = selectedIds.includes(listing.id);

  function handleToggle() {
    if (disabled) return;
    const result = toggleCompareItem(listing);
    setSelectedIds(result.items.map((item) => item.id));
    if (result.limitReached) {
      setLimitNotice(
        `Đã đạt tối đa ${MAX_COMPARE_ITEMS} thiết bị so sánh. Hãy bỏ bớt 1 máy ở thanh dưới.`,
      );
    } else {
      setLimitNotice(null);
    }
  }

  if (variant === "detail") {
    return (
      <div className={`space-y-2 ${className}`.trim()}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={handleToggle}
            aria-pressed={isSelected}
            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
              isSelected
                ? "border-indigo-600 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                : "border-slate-300 bg-white text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/60 hover:text-indigo-700"
            }`}
          >
            <span aria-hidden>{isSelected ? "✓" : "⚖️"}</span>
            <span>
              {isSelected
                ? `Đã chọn so sánh (${selectedIds.length}/${MAX_COMPARE_ITEMS})`
                : "+ So sánh cấu hình"}
            </span>
          </button>

          {selectedIds.length >= 2 && (
            <Link
              href={buildCompareHref(selectedIds)}
              className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-indigo-600"
            >
              Mở bảng so sánh ({selectedIds.length}) →
            </Link>
          )}
        </div>

        {limitNotice && (
          <p
            role="alert"
            className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-800"
          >
            ⚠️ {limitNotice}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={`inline-flex flex-col items-end ${className}`.trim()}>
      <button
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        aria-pressed={isSelected}
        title={
          isSelected
            ? "Bỏ khỏi danh sách so sánh"
            : "Thêm thiết bị vào bảng so sánh cấu hình"
        }
        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
          isSelected
            ? "border-indigo-600 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
            : "border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-700"
        }`}
      >
        <span aria-hidden>{isSelected ? "✓" : "+"}</span>
        <span>{isSelected ? "Đang so sánh" : "So sánh"}</span>
      </button>

      {limitNotice && (
        <span
          role="alert"
          className="mt-1 max-w-44 text-right text-[10px] font-semibold text-amber-700"
        >
          Tối đa {MAX_COMPARE_ITEMS} máy
        </span>
      )}
    </div>
  );
}
