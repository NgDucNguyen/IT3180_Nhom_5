/**
 * Validation dữ liệu đầu vào cho API quản trị Danh mục & Thương hiệu (Admin — TV2).
 */

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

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

/** Chuẩn hóa và kiểm tra tên danh mục / thương hiệu (2–80 ký tự). */
function validateName(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { valid: false, message: "Tên không hợp lệ (bắt buộc là chuỗi)." };
  }
  const trimmed = raw.trim();
  if (trimmed.length < 2 || trimmed.length > 80) {
    return { valid: false, message: "Tên phải dài từ 2 đến 80 ký tự." };
  }
  return { valid: true, data: trimmed };
}

/** Chuẩn hóa và kiểm tra slug (chữ thường, số, gạch nối, 2–80 ký tự). */
function validateSlug(raw: unknown): ValidationResult<string> {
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
  if (trimmed.length > maxLength) {
    return {
      valid: false,
      message: `${label} không được vượt quá ${maxLength} ký tự.`,
    };
  }
  return { valid: true, data: trimmed };
}

/** Kiểm tra logoUrl: đường dẫn nội bộ (/...) hoặc URL http/https, hoặc null. */
function validateOptionalLogoUrl(raw: unknown): ValidationResult<string | null> {
  const base = validateOptionalString(raw, "logoUrl", 300);
  if (!base.valid || base.data === null) {
    return base;
  }
  const url = base.data;
  const isInternal = url.startsWith("/") && !url.startsWith("//");
  const isHttp = url.startsWith("http://") || url.startsWith("https://");
  if (!isInternal && !isHttp) {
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
  const name = validateName(payload.name);
  if (!name.valid) return name;

  const slug = validateSlug(payload.slug);
  if (!slug.valid) return slug;

  const description = validateOptionalString(payload.description, "Mô tả", 300);
  if (!description.valid) return description;

  const icon = validateOptionalString(payload.icon, "Icon", 50);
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
    const name = validateName(payload.name);
    if (!name.valid) return name;
    data.name = name.data;
  }
  if ("slug" in payload) {
    const slug = validateSlug(payload.slug);
    if (!slug.valid) return slug;
    data.slug = slug.data;
  }
  if ("description" in payload) {
    const description = validateOptionalString(payload.description, "Mô tả", 300);
    if (!description.valid) return description;
    data.description = description.data;
  }
  if ("icon" in payload) {
    const icon = validateOptionalString(payload.icon, "Icon", 50);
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
  const name = validateName(payload.name);
  if (!name.valid) return name;

  const slug = validateSlug(payload.slug);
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
    const name = validateName(payload.name);
    if (!name.valid) return name;
    data.name = name.data;
  }
  if ("slug" in payload) {
    const slug = validateSlug(payload.slug);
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
