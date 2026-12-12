"use client";

import {
  COMPARE_CHANGED_EVENT,
  COMPARE_STORAGE_KEY,
  MAX_COMPARE_ITEMS,
  type StoredCompareItem,
} from "./compare";

export interface CompareNoticeDetail {
  message: string;
}

export interface ToggleCompareResult {
  added: boolean;
  removed: boolean;
  limitReached: boolean;
  items: StoredCompareItem[];
}

function isValidStoredItem(value: unknown): value is StoredCompareItem {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    record.id.trim().length > 0 &&
    typeof record.title === "string" &&
    typeof record.price === "number" &&
    Number.isFinite(record.price) &&
    typeof record.image === "string"
  );
}

/**
 * Đọc danh sách thiết bị đang chọn so sánh từ localStorage (an toàn trên SSR và khi JSON hỏng).
 */
export function readCompareItems(): StoredCompareItem[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(COMPARE_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const items: StoredCompareItem[] = [];
    for (const entry of parsed) {
      if (!isValidStoredItem(entry)) continue;
      if (seen.has(entry.id)) continue;
      seen.add(entry.id);
      items.push(entry);
      if (items.length >= MAX_COMPARE_ITEMS) break;
    }
    return items;
  } catch {
    return [];
  }
}

/**
 * Ghi danh sách thiết bị so sánh vào localStorage và phát sự kiện đồng bộ toàn ứng dụng.
 */
export function writeCompareItems(
  items: StoredCompareItem[],
  noticeMessage?: string,
): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed = items.slice(0, MAX_COMPARE_ITEMS);
    window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Bỏ qua lỗi quota hoặc private mode của trình duyệt
  }
  window.dispatchEvent(
    new CustomEvent<CompareNoticeDetail | undefined>(COMPARE_CHANGED_EVENT, {
      detail: noticeMessage ? { message: noticeMessage } : undefined,
    }),
  );
}

/**
 * Thêm hoặc bỏ một thiết bị khỏi danh sách so sánh (giới hạn tối đa 3 thiết bị).
 * Nếu đã đủ 3 thiết bị và người dùng bấm chọn thiết bị thứ 4 -> giữ nguyên danh sách và phát cảnh báo.
 */
export function toggleCompareItem(
  candidate: StoredCompareItem,
): ToggleCompareResult {
  const current = readCompareItems();
  const exists = current.some((item) => item.id === candidate.id);

  if (exists) {
    const next = current.filter((item) => item.id !== candidate.id);
    writeCompareItems(next);
    return { added: false, removed: true, limitReached: false, items: next };
  }

  if (current.length >= MAX_COMPARE_ITEMS) {
    const warning = `Chỉ có thể so sánh tối đa ${MAX_COMPARE_ITEMS} thiết bị cùng lúc. Hãy bỏ bớt 1 máy trước khi chọn thêm.`;
    writeCompareItems(current, warning);
    return { added: false, removed: false, limitReached: true, items: current };
  }

  const next = [...current, candidate];
  writeCompareItems(next);
  return { added: true, removed: false, limitReached: false, items: next };
}

/**
 * Xoá 1 thiết bị khỏi danh sách so sánh theo ID.
 */
export function removeCompareItem(listingId: string): StoredCompareItem[] {
  const current = readCompareItems();
  const next = current.filter((item) => item.id !== listingId);
  writeCompareItems(next);
  return next;
}

/**
 * Xoá toàn bộ danh sách thiết bị đang chọn so sánh.
 */
export function clearCompareItems(): void {
  writeCompareItems([]);
}
