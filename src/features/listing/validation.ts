import { isCondition, isListingStatus, LISTING_UPLOAD_CONFIG } from "@/lib/constants";
import { getPagination } from "@/lib/api-response";
import { ListingError } from "./errors";
import { slugifyCatalogName, validateCatalogName, validateCatalogSlug } from "@/features/catalog/validation";
import type { ListingInput } from "./types";

export const MAX_DESCRIPTION_LENGTH = 5000;
export const MAX_EXCHANGE_PREFERENCE_LENGTH = 500;
export const MAX_SPECS_JSON_BYTES = 4096;
export const MAX_SPECS_KEYS = 25;
const INT32_MAX = 2_147_483_647;
const FORBIDDEN_SPEC_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const SINGLE_LINE_CONTROL_REGEX = /[\p{Cc}\p{Cf}]/u;
const MULTI_LINE_CONTROL_REGEX = /[^\S\r\n\t\x20\p{Zs}]|[\p{Cf}]|[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u;

function invalid(message: string): never {
  throw new ListingError("VALIDATION_ERROR", message, 400);
}

function readString(
  value: unknown,
  label: string,
  min = 1,
  max = Infinity,
  multiline = false,
): string {
  if (typeof value !== "string") invalid(`${label} phải là chuỗi ký tự.`);
  const normalized = value.trim();
  if (normalized.length < min || normalized.length > max) {
    invalid(`${label} cần ${max === Infinity ? `ít nhất ${min}` : `từ ${min} đến ${max}`} ký tự.`);
  }
  const controlRegex = multiline ? MULTI_LINE_CONTROL_REGEX : SINGLE_LINE_CONTROL_REGEX;
  if (controlRegex.test(normalized)) {
    invalid(`${label} chứa ký tự điều khiển hoặc ký tự ẩn không hợp lệ.`);
  }
  return normalized;
}

function optionalString(
  value: unknown,
  label: string,
  max = Infinity,
  multiline = false,
): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") invalid(`${label} phải là chuỗi ký tự hoặc null.`);
  const normalized = value.trim();
  if (!normalized) return null;
  if (normalized.length > max) {
    invalid(`${label} chỉ được dài tối đa ${max} ký tự.`);
  }
  const controlRegex = multiline ? MULTI_LINE_CONTROL_REGEX : SINGLE_LINE_CONTROL_REGEX;
  if (controlRegex.test(normalized)) {
    invalid(`${label} chứa ký tự điều khiển hoặc ký tự ẩn không hợp lệ.`);
  }
  return normalized;
}

function readJsonInput(value: unknown, field: "specsJson" | "imagesJson"): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") invalid(`${field} phải là chuỗi JSON hoặc null.`);
  return value;
}

function parseJson(value: string, field: "specsJson" | "imagesJson"): unknown {
  try {
    return JSON.parse(value);
  } catch {
    invalid(`${field} không phải chuỗi JSON hợp lệ.`);
  }
}

function readSpecs(value: unknown): string | null {
  const input = readJsonInput(value, "specsJson");
  if (input === null) return null;
  if (Buffer.byteLength(input, "utf8") > MAX_SPECS_JSON_BYTES) {
    invalid(`Thông số (specsJson) không được vượt quá ${MAX_SPECS_JSON_BYTES} byte.`);
  }
  const parsed = parseJson(input, "specsJson");
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    invalid("Thông số phải là object JSON với giá trị chuỗi, số hoặc boolean.");
  }
  const keys = Object.keys(parsed);
  if (keys.length > MAX_SPECS_KEYS) {
    invalid(`Thông số chỉ được tối đa ${MAX_SPECS_KEYS} mục.`);
  }
  const record = parsed as Record<string, unknown>;
  const safeSpecs: Record<string, string | number | boolean> = {};
  for (const key of keys) {
    const trimmedKey = key.trim();
    if (
      !trimmedKey ||
      FORBIDDEN_SPEC_KEYS.has(key) ||
      FORBIDDEN_SPEC_KEYS.has(trimmedKey) ||
      SINGLE_LINE_CONTROL_REGEX.test(key)
    ) {
      invalid("Tên khóa trong thông số không hợp lệ.");
    }
    const item = record[key];
    if (!["string", "number", "boolean"].includes(typeof item)) {
      invalid("Thông số phải là object JSON với giá trị chuỗi, số hoặc boolean.");
    }
    safeSpecs[key] = item as string | number | boolean;
  }
  if (Object.hasOwn(safeSpecs, "conditionDetail")) {
    const detail = safeSpecs.conditionDetail;
    if (typeof detail !== "string") invalid("Tình trạng chi tiết phải là chuỗi ký tự.");
    const normalized = detail.normalize("NFKC").trim().replace(/\s+/g, " ");
    if (normalized.length < 2 || normalized.length > 60 || SINGLE_LINE_CONTROL_REGEX.test(normalized)) {
      invalid("Tình trạng chi tiết cần từ 2 đến 60 ký tự hợp lệ.");
    }
    safeSpecs.conditionDetail = normalized;
  }
  return JSON.stringify(safeSpecs);
}

function readCustomCatalogName(value: string, label: string): string {
  const normalized = value.normalize("NFKC");
  if (/[\p{Cc}\p{Cf}<>{}\[\]\\]/u.test(normalized) || /https?:|www\./i.test(normalized)) {
    invalid(`${label} chứa ký tự hoặc liên kết không hợp lệ.`);
  }
  const name = validateCatalogName(normalized);
  if (!name.valid) invalid(name.message);
  if (name.data.length > 60) invalid(`${label} chỉ được dài tối đa 60 ký tự.`);
  const slug = validateCatalogSlug(slugifyCatalogName(name.data));
  if (!slug.valid) invalid(slug.message);
  return name.data;
}

export function readExpectedUpdatedAt(body: unknown): string | undefined {
  if (!body || typeof body !== "object" || Array.isArray(body)) invalid("Dữ liệu thao tác không hợp lệ.");
  if (!("expectedUpdatedAt" in body) || body.expectedUpdatedAt === undefined) return undefined;
  const value = body.expectedUpdatedAt;
  if (typeof value !== "string") invalid("Phiên bản tin đăng không hợp lệ.");
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date.toISOString() !== value) invalid("Phiên bản tin đăng không hợp lệ.");
  return value;
}

export async function readMutationVersion(request: Request): Promise<string | undefined> {
  const raw = (await request.text()).trim();
  if (!raw) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    invalid("Nội dung JSON không hợp lệ.");
  }
  return readExpectedUpdatedAt(parsed);
}

function isImagePath(value: unknown): boolean {
  if (typeof value !== "string" || /\s/.test(value)) return false;
  const { PUBLIC_URL_PREFIX } = LISTING_UPLOAD_CONFIG;
  if (value.startsWith(PUBLIC_URL_PREFIX)) {
    return /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(?:jpg|png|webp)$/.test(value.slice(PUBLIC_URL_PREFIX.length));
  }
  return /^\/images\/(?:[a-z0-9_-][a-z0-9_.-]*\/)*[a-z0-9_-][a-z0-9_.-]*$/i.test(value);
}

export function validateListingImages(value: string | null): string | null {
  if (value === null) return null;
  const parsed = parseJson(value, "imagesJson");
  if (!Array.isArray(parsed) || parsed.some((item: unknown) => !isImagePath(item))) {
    invalid("Ảnh phải là mảng đường dẫn hợp lệ trong /uploads/listings/ hoặc /images/.");
  }
  if (parsed.length > LISTING_UPLOAD_CONFIG.MAX_FILES) {
    invalid(`Mỗi tin đăng có tối đa ${LISTING_UPLOAD_CONFIG.MAX_FILES} ảnh.`);
  }
  return JSON.stringify(parsed);
}

export function validateListingInput(body: unknown, partial: true): Partial<ListingInput>;
export function validateListingInput(body: unknown, partial?: false): ListingInput;
export function validateListingInput(body: unknown, partial = false): Partial<ListingInput> {
  if (!body || typeof body !== "object" || Array.isArray(body)) invalid("Dữ liệu tin đăng không hợp lệ.");
  const input = body as Record<string, unknown>;
  const result: Partial<ListingInput> = {};
  if (!partial || "title" in input) result.title = readString(input.title, "Tiêu đề", 5, 120);
  if (!partial || "description" in input) {
    result.description = readString(input.description, "Mô tả", 10, MAX_DESCRIPTION_LENGTH, true);
  }
  if (!partial || "price" in input) {
    if (typeof input.price !== "number" || !Number.isInteger(input.price)
      || input.price <= 0 || input.price > 2_147_483_647) {
      invalid("Giá phải là số nguyên từ 1 đến 2.147.483.647 VNĐ.");
    }
    result.price = input.price;
  }
  if (!partial || "condition" in input) {
    if (typeof input.condition !== "string" || !isCondition(input.condition)) invalid("Tình trạng thiết bị không hợp lệ.");
    result.condition = input.condition;
  }
  const customCategory = optionalString(input.customCategoryName, "Danh mục mới");
  if (customCategory !== null) {
    result.customCategoryName = readCustomCatalogName(customCategory, "Tên danh mục mới");
  } else if (!partial || "categoryId" in input) {
    result.categoryId = readString(input.categoryId, "Danh mục");
  }

  const customBrand = optionalString(input.customBrandName, "Thương hiệu mới");
  if (customBrand !== null) {
    result.customBrandName = readCustomCatalogName(customBrand, "Tên thương hiệu mới");
    result.brandId = null;
  } else if (!partial || "brandId" in input) {
    result.brandId = optionalString(input.brandId, "Thương hiệu");
  }
  if (!partial || "specsJson" in input) result.specsJson = readSpecs(input.specsJson);
  if (!partial || "imagesJson" in input) result.imagesJson = readJsonInput(input.imagesJson, "imagesJson");
  if (!partial || "allowExchange" in input) {
    if (input.allowExchange !== undefined && typeof input.allowExchange !== "boolean") invalid("Nhận trao đổi phải là boolean.");
    result.allowExchange = input.allowExchange ?? false;
  }
  if (!partial || "exchangePreference" in input) {
    result.exchangePreference = optionalString(
      input.exchangePreference,
      "Mong muốn trao đổi",
      MAX_EXCHANGE_PREFERENCE_LENGTH,
      true,
    );
  }
  if (!partial && !result.allowExchange) result.exchangePreference = null;
  // Chỉ ghi các trường nội dung; sellerId, status và id của client không được sử dụng.
  if (partial && Object.keys(result).length === 0) invalid("Cần ít nhất một trường nội dung để cập nhật.");
  return result;
}

export async function readListingBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    invalid("Nội dung JSON không hợp lệ.");
  }
}

export function getSellerListingFilters(params: URLSearchParams) {
  const status = params.get("status") || undefined;
  if (status && !isListingStatus(status)) invalid("Trạng thái tin đăng không hợp lệ.");
  const pagination = getPagination(params);
  // Helper chung có thể làm tròn số dương nhỏ hơn 1 về 0; giữ phân trang từ 1.
  const page = Math.max(1, pagination.page);
  const limit = Math.max(1, pagination.limit);
  const skip = (page - 1) * limit;
  if (!Number.isSafeInteger(page * limit) || skip > INT32_MAX) {
    invalid("Trang phân trang quá lớn.");
  }
  return { page, limit, skip, status: status && isListingStatus(status) ? status : undefined };
}
