import { SPEC_LABELS_VI, formatSpecLabel, parseSpecsJson } from "./utils";

/** Số thiết bị tối đa cho phép đặt lên bàn so sánh cùng lúc */
export const MAX_COMPARE_ITEMS = 3;

/** Khoá lưu danh sách thiết bị đang chọn so sánh ở localStorage */
export const COMPARE_STORAGE_KEY = "elade_compare_listings_v1";

/** Sự kiện đồng bộ trạng thái so sánh giữa ListingCard, trang chi tiết, CompareBar và /compare */
export const COMPARE_CHANGED_EVENT = "elade:compare-changed";

export interface StoredCompareItem {
  id: string;
  title: string;
  price: number;
  image: string;
  categoryName?: string;
}

export interface ComparisonListingInput {
  id: string;
  specs?: Record<string, string>;
  specsJson?: string | null;
}

export interface ComparisonSpecRow {
  key: string;
  label: string;
  values: Array<string | null>;
  hasDifference: boolean;
}

/**
 * Chuẩn hoá danh sách ID tin đăng so sánh từ query string (`ids=a,b,c`) hoặc mảng:
 * - Tách dấu phẩy, cắt khoảng trắng, bỏ chuỗi rỗng
 * - Khử trùng lặp nhưng vẫn giữ nguyên thứ tự người dùng chọn
 * - Giới hạn tối đa `max` phần tử (mặc định 3 thiết bị)
 */
export function normalizeCompareIds(
  input: string | string[] | null | undefined,
  max: number = MAX_COMPARE_ITEMS,
): string[] {
  if (!input || max <= 0) {
    return [];
  }

  const rawParts = Array.isArray(input) ? input : [input];
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const part of rawParts) {
    if (typeof part !== "string") continue;
    for (const token of part.split(",")) {
      const id = token.trim();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      normalized.push(id);
      if (normalized.length >= max) {
        return normalized;
      }
    }
  }

  return normalized;
}

/**
 * Tạo đường dẫn trang so sánh `/compare?ids=...` từ danh sách ID đã chuẩn hoá.
 */
export function buildCompareHref(ids: string[]): string {
  const normalized = normalizeCompareIds(ids);
  if (normalized.length === 0) {
    return "/compare";
  }
  return `/compare?ids=${encodeURIComponent(normalized.join(","))}`;
}

/**
 * Trích xuất đối tượng thông số kỹ thuật chuẩn hoá (key -> string) từ một tin đăng.
 * Ưu tiên dùng `specs` đã giải mã, hoặc giải mã an toàn từ `specsJson` (không crash nếu JSON hỏng).
 */
const HIDDEN_COMPARE_SPEC_KEYS = new Set([
  "conditiondetail",
  "__proto__",
  "constructor",
  "prototype",
]);

function resolveSpecsMap(item: ComparisonListingInput): Record<string, string> {
  if (item.specs && typeof item.specs === "object") {
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(item.specs)) {
      const trimmedKey = k.trim();
      const trimmedValue = typeof v === "string" ? v.trim() : String(v ?? "").trim();
      if (
        trimmedKey &&
        trimmedValue &&
        !HIDDEN_COMPARE_SPEC_KEYS.has(trimmedKey.toLowerCase())
      ) {
        clean[trimmedKey] = trimmedValue;
      }
    }
    return clean;
  }
  const parsed = parseSpecsJson(item.specsJson);
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(parsed)) {
    if (!HIDDEN_COMPARE_SPEC_KEYS.has(k.toLowerCase())) {
      clean[k] = v;
    }
  }
  return clean;
}

/**
 * Xây dựng ma trận so sánh thông số kỹ thuật (`specsJson`) cho 1–3 thiết bị:
 * - Gộp toàn bộ khoá thông số xuất hiện ở ít nhất 1 thiết bị (không phân biệt hoa/thường theo khoá chuẩn)
 * - Ưu tiên sắp xếp các khoá phổ biến theo thứ tự từ điển `SPEC_LABELS_VI`, các khoá mở rộng xếp theo bảng chữ cái
 * - Đánh dấu `hasDifference = true` khi có ít nhất 2 thiết bị và giá trị giữa các cột khác nhau
 * - Chịu lỗi an toàn khi `specsJson` là `null`, rỗng hoặc sai cú pháp JSON (ô thiếu trả về `null`)
 */
export function buildComparisonMatrix(
  listings: ComparisonListingInput[],
): ComparisonSpecRow[] {
  if (!Array.isArray(listings) || listings.length === 0) {
    return [];
  }

  const normalizedMaps = listings.map((item) => {
    const rawSpecs = resolveSpecsMap(item);
    const byLowerKey = new Map<string, { originalKey: string; value: string }>();
    for (const [key, value] of Object.entries(rawSpecs)) {
      const lower = key.toLowerCase();
      if (!byLowerKey.has(lower)) {
        byLowerKey.set(lower, { originalKey: key, value });
      }
    }
    return byLowerKey;
  });

  // Thu thập toàn bộ khoá duy nhất (giữ key đại diện đầu tiên)
  const keyRegistry = new Map<string, string>();
  for (const map of normalizedMaps) {
    for (const [lower, entry] of map.entries()) {
      if (!keyRegistry.has(lower)) {
        keyRegistry.set(lower, entry.originalKey);
      }
    }
  }

  const canonicalOrder = Object.keys(SPEC_LABELS_VI);
  const sortedLowerKeys = Array.from(keyRegistry.keys()).sort((a, b) => {
    const idxA = canonicalOrder.indexOf(a);
    const idxB = canonicalOrder.indexOf(b);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.localeCompare(b, "vi");
  });

  return sortedLowerKeys.map((lowerKey) => {
    const originalKey = keyRegistry.get(lowerKey) ?? lowerKey;
    const values = normalizedMaps.map((map) => map.get(lowerKey)?.value ?? null);

    // Đánh dấu khác biệt khi có từ 2 thiết bị trở lên và tồn tại ít nhất 2 giá trị chuẩn hoá khác nhau
    let hasDifference = false;
    if (values.length >= 2) {
      const normalizedValues = values.map((v) =>
        v === null ? "__MISSING__" : v.trim().toLowerCase(),
      );
      const first = normalizedValues[0];
      hasDifference = normalizedValues.some((v) => v !== first);
    }

    return {
      key: originalKey,
      label: formatSpecLabel(originalKey),
      values,
      hasDifference,
    };
  });
}
