import { isCondition, type Condition } from "@/lib/constants";
import type { DiscoveryFilterParams, SortOption, ViewMode } from "./types";

const DEFAULT_DEVICE_IMAGE = "/images/placeholder-device.svg";
const INT32_MAX = 2_147_483_647;
const MAX_DISCOVERY_PAGE = 10_000;
const FORBIDDEN_SPEC_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export const SPEC_LABELS_VI: Record<string, string> = {
  screen: "Màn hình",
  chip: "Vi xử lý (Chip)",
  cpu: "Bộ vi xử lý (CPU)",
  gpu: "Card đồ họa (GPU)",
  ram: "Bộ nhớ RAM",
  storage: "Dung lượng lưu trữ",
  battery: "Dung lượng / Tình trạng Pin",
  connectivity: "Kết nối",
  type: "Kiểu thiết bị",
  anc: "Chống ồn chủ động (ANC)",
  size: "Kích thước",
  strap: "Dây đeo",
  power: "Công suất sạc",
  ports: "Cổng kết nối",
  cable: "Cáp đi kèm",
  os: "Hệ điều hành",
  warranty: "Bảo hành",
  color: "Màu sắc",
};

export function formatSpecLabel(key: string): string {
  const normalized = key.trim().toLowerCase();
  if (Object.hasOwn(SPEC_LABELS_VI, normalized)) {
    return SPEC_LABELS_VI[normalized];
  }
  return key.charAt(0).toUpperCase() + key.slice(1);
}

export function parseSpecsJson(
  specsJson: string | null | undefined,
): Record<string, string> {
  if (!specsJson) {
    return {};
  }
  try {
    const parsed: unknown = JSON.parse(specsJson);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const result: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        const trimmedKey = k.trim();
        if (!trimmedKey || FORBIDDEN_SPEC_KEYS.has(trimmedKey.toLowerCase())) {
          continue;
        }
        if (v !== null && v !== undefined && String(v).trim() !== "") {
          result[trimmedKey] = String(v);
        }
      }
      return result;
    }
  } catch {
    // Bỏ qua lỗi JSON không hợp lệ
  }
  return {};
}

export function parseImagesJson(
  imagesJson: string | null | undefined,
): string[] {
  if (!imagesJson) {
    return [DEFAULT_DEVICE_IMAGE];
  }
  try {
    const parsed: unknown = JSON.parse(imagesJson);
    if (Array.isArray(parsed)) {
      const validUrls = parsed.filter(
        (item): item is string =>
          typeof item === "string" && item.trim().length > 0,
      );
      if (validUrls.length > 0) {
        return validUrls;
      }
    }
  } catch {
    // Bỏ qua lỗi JSON không hợp lệ
  }
  return [DEFAULT_DEVICE_IMAGE];
}

function getFirstString(
  value: string | string[] | undefined,
): string | undefined {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  if (Array.isArray(value) && value.length > 0) {
    const first = value[0]?.trim();
    return first && first.length > 0 ? first : undefined;
  }
  return undefined;
}

function parseNonNegativeInt(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return undefined;
  return Math.min(Math.floor(num), INT32_MAX);
}

export function normalizeDiscoverySearchParams(
  raw: Record<string, string | string[] | undefined>,
): DiscoveryFilterParams {
  const q = getFirstString(raw.q);
  const category = getFirstString(raw.category);
  const brand = getFirstString(raw.brand);
  const city = getFirstString(raw.city);

  const rawCondition = getFirstString(raw.condition);
  const condition: Condition | undefined =
    rawCondition && isCondition(rawCondition) ? rawCondition : undefined;

  let minPrice = parseNonNegativeInt(getFirstString(raw.minPrice));
  let maxPrice = parseNonNegativeInt(getFirstString(raw.maxPrice));

  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    const temp = minPrice;
    minPrice = maxPrice;
    maxPrice = temp;
  }

  const rawAllowExchange = getFirstString(raw.allowExchange);
  const allowExchange =
    rawAllowExchange === "true" || rawAllowExchange === "1" ? true : undefined;

  const rawSort = getFirstString(raw.sort);
  const sort: SortOption =
    rawSort === "price_asc" || rawSort === "price_desc" ? rawSort : "newest";

  const rawView = getFirstString(raw.view);
  const view: ViewMode | undefined =
    rawView === "list" || rawView === "grid" ? rawView : undefined;

  const rawPage = Number(getFirstString(raw.page) ?? "1");
  const page =
    Number.isFinite(rawPage) && rawPage >= 1
      ? Math.min(Math.floor(rawPage), MAX_DISCOVERY_PAGE)
      : 1;

  const rawLimit = Number(getFirstString(raw.limit) ?? "15");
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(Math.floor(rawLimit), 48)
      : 15;

  return {
    q,
    category,
    brand,
    ...(city ? { city } : {}),
    condition,
    minPrice,
    maxPrice,
    allowExchange,
    sort,
    ...(view ? { view } : {}),
    page,
    limit,
  };
}

export function serializeDiscoverySearchParams(
  filters: Partial<DiscoveryFilterParams>,
): Record<string, string | undefined> {
  return {
    q: filters.q,
    category: filters.category,
    brand: filters.brand,
    city: filters.city,
    condition: filters.condition,
    minPrice:
      filters.minPrice !== undefined ? String(filters.minPrice) : undefined,
    maxPrice:
      filters.maxPrice !== undefined ? String(filters.maxPrice) : undefined,
    allowExchange: filters.allowExchange ? "true" : undefined,
    sort: filters.sort && filters.sort !== "newest" ? filters.sort : undefined,
    view: filters.view && filters.view !== "grid" ? filters.view : undefined,
  };
}

export function getNextGalleryIndex(
  currentIndex: number,
  total: number,
  delta: -1 | 1,
): number {
  if (!Number.isFinite(total) || total <= 1) {
    return 0;
  }
  const safeTotal = Math.floor(total);
  const safeCurrent = Number.isFinite(currentIndex)
    ? Math.floor(currentIndex)
    : 0;
  return (((safeCurrent + delta) % safeTotal) + safeTotal) % safeTotal;
}

/**
 * Chuẩn hóa chuỗi tiếng Việt để tìm kiếm không phân biệt hoa/thường và dấu thanh.
 * Ví dụ: "Điện thoại Đà Nẵng" -> "dien thoai da nang".
 */
export function normalizeVietnameseSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Kiểm tra chuỗi đích có khớp toàn bộ các từ khóa tìm kiếm sau khi bỏ dấu tiếng Việt hay không.
 */
export function matchesVietnameseKeyword(
  haystack: string,
  keyword: string,
): boolean {
  const normalizedQuery = normalizeVietnameseSearchText(keyword);
  if (!normalizedQuery) return true;
  const normalizedTarget = normalizeVietnameseSearchText(haystack);
  if (normalizedTarget.includes(normalizedQuery)) return true;
  const tokens = normalizedQuery.split(" ").filter(Boolean);
  return tokens.every((token) => normalizedTarget.includes(token));
}
