/**
 * Validation dữ liệu đầu vào cho API quản trị Danh mục & Thương hiệu (Admin — TV2).
 */

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ICON_KEY_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;
const EMOJI_REGEX = /\p{Extended_Pictographic}/u;
const CONTROL_FORMAT_REGEX = /[\p{Cc}\p{Cf}]/u;
const UNSAFE_URL_CHARS_REGEX = /[\\\u0000-\u001f\u007f\s]/;
const INTERNAL_SVG_ICON_REGEX = /^\/images\/(?:[a-z0-9._-]+\/)*[a-z0-9._-]+\.svg$/i;
const RESERVED_CATALOG_SLUGS = new Set([
  "new",
  "create",
  "edit",
  "delete",
  "admin",
  "api",
  "all",
  "null",
  "undefined",
]);

/** Chuyển tên danh mục / thương hiệu tiếng Việt sang slug URL chuẩn. */
export function slugifyCatalogName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface CreateCategoryInput {
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
}

export interface UpdateCategoryInput {
  name?: string;
  slug?: string;
  description?: string | null;
  icon?: string | null;
}

export interface CreateBrandInput {
  name: string;
  slug: string;
  logoUrl: string | null;
}

export interface UpdateBrandInput {
  name?: string;
  slug?: string;
  logoUrl?: string | null;
}

export type ValidationResult<T> =
  | { valid: true; data: T }
  | { valid: false; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Chuẩn hóa và kiểm tra tên danh mục / thương hiệu (2–80 ký tự, không chứa emoji). */
export function validateCatalogName(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { valid: false, message: "Tên không hợp lệ (bắt buộc là chuỗi)." };
  }
  const trimmed = raw.trim().replace(/\s+/g, " ");
  if (CONTROL_FORMAT_REGEX.test(trimmed)) {
    return {
      valid: false,
      message: "Tên danh mục/thương hiệu không được chứa ký tự điều khiển hoặc ký tự ẩn.",
    };
  }
  if (trimmed.length < 2 || trimmed.length > 80) {
    return { valid: false, message: "Tên phải dài từ 2 đến 80 ký tự." };
  }
  if (EMOJI_REGEX.test(trimmed)) {
    return {
      valid: false,
      message: "Tên danh mục/thương hiệu không được chứa emoji thô.",
    };
  }
  const alnumCount = trimmed.replace(/[^a-zA-Z0-9\p{L}]/gu, "").length;
  if (alnumCount < 2) {
    return {
      valid: false,
      message: "Tên phải chứa ít nhất 2 ký tự chữ hoặc số hợp lệ.",
    };
  }
  return { valid: true, data: trimmed };
}

/** Chuẩn hóa và kiểm tra slug (chữ thường, số, gạch nối, 2–80 ký tự, không dành riêng). */
export function validateCatalogSlug(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { valid: false, message: "Slug không hợp lệ (bắt buộc là chuỗi)." };
  }
  const normalized = raw.trim().toLowerCase();
  if (
    normalized.length < 2 ||
    normalized.length > 80 ||
    !SLUG_REGEX.test(normalized)
  ) {
    return {
      valid: false,
      message:
        "Slug không hợp lệ (chỉ gồm chữ thường a-z, số 0-9 và dấu gạch nối, dài 2–80 ký tự).",
    };
  }
  if (/^\d+$/.test(normalized)) {
    return {
      valid: false,
      message: "Slug không được chỉ gồm toàn chữ số.",
    };
  }
  if (RESERVED_CATALOG_SLUGS.has(normalized)) {
    return {
      valid: false,
      message: `Slug "${normalized}" thuộc từ khóa dành riêng của hệ thống.`,
    };
  }
  return { valid: true, data: normalized };
}

/** Kiểm tra trường chuỗi tùy chọn có giới hạn độ dài. */
function validateOptionalString(
  raw: unknown,
  label: string,
  maxLength: number,
): ValidationResult<string | null> {
  if (raw === undefined || raw === null) {
    return { valid: true, data: null };
  }
  if (typeof raw !== "string") {
    return { valid: false, message: `${label} không hợp lệ.` };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, data: null };
  }
  if (CONTROL_FORMAT_REGEX.test(trimmed)) {
    return { valid: false, message: `${label} không được chứa ký tự điều khiển hoặc ký tự ẩn.` };
  }
  if (trimmed.length > maxLength) {
    return {
      valid: false,
      message: `${label} không được vượt quá ${maxLength} ký tự.`,
    };
  }
  return { valid: true, data: trimmed };
}

/** Kiểm tra icon danh mục: chỉ nhận khóa SVG icon (ví dụ: "camera", "laptop") hoặc đường dẫn nội bộ /images/*.svg, cấm emoji thô. */
function validateOptionalIcon(raw: unknown): ValidationResult<string | null> {
  const base = validateOptionalString(raw, "Icon", 50);
  if (!base.valid || base.data === null) {
    return base;
  }
  const icon = base.data;
  if (EMOJI_REGEX.test(icon)) {
    return {
      valid: false,
      message: "Icon danh mục không được dùng emoji thô; hãy dùng mã SVG icon chuẩn.",
    };
  }
  const isSvgKey = ICON_KEY_REGEX.test(icon);
  const isInternalSvgPath =
    !UNSAFE_URL_CHARS_REGEX.test(icon) &&
    !icon.includes("..") &&
    INTERNAL_SVG_ICON_REGEX.test(icon);
  if (!isSvgKey && !isInternalSvgPath) {
    return {
      valid: false,
      message: "Icon phải là mã khóa SVG (chữ, số, gạch nối) hoặc đường dẫn /images/*.svg.",
    };
  }
  return { valid: true, data: icon };
}

/** Kiểm tra logoUrl: đường dẫn nội bộ (/...) hoặc URL http/https, hoặc null. */
function validateOptionalLogoUrl(raw: unknown): ValidationResult<string | null> {
  const base = validateOptionalString(raw, "logoUrl", 300);
  if (!base.valid || base.data === null) {
    return base;
  }
  const url = base.data;
  if (UNSAFE_URL_CHARS_REGEX.test(url) || url.includes("..")) {
    return {
      valid: false,
      message: "logoUrl chứa ký tự không an toàn hoặc đường dẫn không hợp lệ.",
    };
  }
  const isInternal = url.startsWith("/") && !url.startsWith("//");
  let isValidHttp = false;
  if (url.startsWith("http://") || url.startsWith("https://")) {
    try {
      const parsed = new URL(url);
      isValidHttp =
        (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        parsed.hostname.length > 0 &&
        parsed.username === "" &&
        parsed.password === "";
    } catch {
      isValidHttp = false;
    }
  }
  if (!isInternal && !isValidHttp) {
    return {
      valid: false,
      message: "logoUrl phải là đường dẫn nội bộ (/) hoặc URL http/https hợp lệ.",
    };
  }
  return { valid: true, data: url };
}

export function validateCreateCategory(
  payload: unknown,
): ValidationResult<CreateCategoryInput> {
  if (!isRecord(payload)) {
    return { valid: false, message: "Payload không hợp lệ." };
  }
  const name = validateCatalogName(payload.name);
  if (!name.valid) return name;

  const slug = validateCatalogSlug(payload.slug);
  if (!slug.valid) return slug;

  const description = validateOptionalString(payload.description, "Mô tả", 300);
  if (!description.valid) return description;

  const icon = validateOptionalIcon(payload.icon);
  if (!icon.valid) return icon;

  return {
    valid: true,
    data: {
      name: name.data,
      slug: slug.data,
      description: description.data,
      icon: icon.data,
    },
  };
}

export function validateUpdateCategory(
  payload: unknown,
): ValidationResult<UpdateCategoryInput> {
  if (!isRecord(payload)) {
    return { valid: false, message: "Payload không hợp lệ." };
  }

  const data: UpdateCategoryInput = {};

  if ("name" in payload) {
    const name = validateCatalogName(payload.name);
    if (!name.valid) return name;
    data.name = name.data;
  }
  if ("slug" in payload) {
    const slug = validateCatalogSlug(payload.slug);
    if (!slug.valid) return slug;
    data.slug = slug.data;
  }
  if ("description" in payload) {
    const description = validateOptionalString(payload.description, "Mô tả", 300);
    if (!description.valid) return description;
    data.description = description.data;
  }
  if ("icon" in payload) {
    const icon = validateOptionalIcon(payload.icon);
    if (!icon.valid) return icon;
    data.icon = icon.data;
  }

  if (Object.keys(data).length === 0) {
    return { valid: false, message: "Cần ít nhất một trường để cập nhật danh mục." };
  }

  return { valid: true, data };
}

export function validateCreateBrand(
  payload: unknown,
): ValidationResult<CreateBrandInput> {
  if (!isRecord(payload)) {
    return { valid: false, message: "Payload không hợp lệ." };
  }
  const name = validateCatalogName(payload.name);
  if (!name.valid) return name;

  const slug = validateCatalogSlug(payload.slug);
  if (!slug.valid) return slug;

  const logoUrl = validateOptionalLogoUrl(payload.logoUrl);
  if (!logoUrl.valid) return logoUrl;

  return {
    valid: true,
    data: {
      name: name.data,
      slug: slug.data,
      logoUrl: logoUrl.data,
    },
  };
}

export function validateUpdateBrand(
  payload: unknown,
): ValidationResult<UpdateBrandInput> {
  if (!isRecord(payload)) {
    return { valid: false, message: "Payload không hợp lệ." };
  }

  const data: UpdateBrandInput = {};

  if ("name" in payload) {
    const name = validateCatalogName(payload.name);
    if (!name.valid) return name;
    data.name = name.data;
  }
  if ("slug" in payload) {
    const slug = validateCatalogSlug(payload.slug);
    if (!slug.valid) return slug;
    data.slug = slug.data;
  }
  if ("logoUrl" in payload) {
    const logoUrl = validateOptionalLogoUrl(payload.logoUrl);
    if (!logoUrl.valid) return logoUrl;
    data.logoUrl = logoUrl.data;
  }

  if (Object.keys(data).length === 0) {
    return { valid: false, message: "Cần ít nhất một trường để cập nhật thương hiệu." };
  }

  return { valid: true, data };
}

/** Kiểm tra dữ liệu đầu vào cho thao tác gộp danh mục / thương hiệu. */
export function validateMergeCatalogInput(
  payload: unknown,
): ValidationResult<{ targetId: string }> {
  if (!isRecord(payload)) {
    return { valid: false, message: "Payload không hợp lệ." };
  }
  if (typeof payload.targetId !== "string" || !payload.targetId.trim()) {
    return {
      valid: false,
      message: "Thiếu mã danh mục/thương hiệu đích (targetId).",
    };
  }
  return { valid: true, data: { targetId: payload.targetId.trim() } };
}
