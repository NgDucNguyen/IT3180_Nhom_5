"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangleIcon,
  CheckIcon,
  CompareScaleIcon,
} from "@/components/ui/Icons";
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

  function handleToggle(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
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
                ? "border-[#7c4a2d] bg-[#f5ece4] text-[#7c4a2d] hover:bg-[#ead9c8]"
                : "border-[#d8cec5] bg-white text-[#3e2723] hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
            }`}
          >
            {isSelected ? (
              <CheckIcon className="h-4 w-4" />
            ) : (
              <CompareScaleIcon className="h-4 w-4" />
            )}
            <span>
              {isSelected
                ? `Đã chọn so sánh (${selectedIds.length}/${MAX_COMPARE_ITEMS})`
                : "+ So sánh cấu hình"}
            </span>
          </button>

          {selectedIds.length >= 2 && (
            <Link
              href={buildCompareHref(selectedIds)}
              className="inline-flex items-center justify-center rounded-xl bg-[#3e2723] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#7c4a2d]"
            >
              Mở bảng so sánh ({selectedIds.length}) →
            </Link>
          )}
        </div>

        {limitNotice && (
          <p
            role="alert"
            className="flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-800"
          >
            <AlertTriangleIcon className="h-3.5 w-3.5 shrink-0" />
            <span>{limitNotice}</span>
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
        className={`inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
          isSelected
            ? "border-[#7c4a2d] bg-[#f5ece4] text-[#7c4a2d]"
            : "border-[#e7dfd8] bg-[#faf7f4] text-[#6b5e55] hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
        }`}
      >
        {isSelected ? (
          <CheckIcon className="h-3 w-3" />
        ) : (
          <span aria-hidden>+</span>
        )}
        <span>So sánh</span>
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
