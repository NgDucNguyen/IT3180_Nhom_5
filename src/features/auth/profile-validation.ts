import { AuthError } from "./errors";
import { isValidPhoneNumber } from "./phone";

export interface ProfileUpdate {
  fullName?: string;
  phone?: string | null;
  city?: string;
  avatarUrl?: string | null;
  coverUrl?: string | null;
}

function isValidAvatarUrl(value: string): boolean {
  if (value.length > 2048 || /[\\\u0000-\u001f\u007f]/.test(value)) return false;
  // Đường dẫn nội bộ phải bắt đầu ở gốc và không được đổi máy chủ.
  if (value.startsWith("/")) return !value.startsWith("//");
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return !url.username && !url.password;
  } catch {
    return false;
  }
}

export async function readProfileUpdate(request: Request): Promise<ProfileUpdate> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new AuthError("VALIDATION_ERROR", "Nội dung JSON không hợp lệ.", 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AuthError("VALIDATION_ERROR", "Dữ liệu hồ sơ không hợp lệ.", 400);
  }
  const input = body as Record<string, unknown>;
  const keys = Object.keys(input);
  if (!keys.length || keys.some((key) => !["fullName", "phone", "city", "avatarUrl", "coverUrl"].includes(key))) {
    throw new AuthError("VALIDATION_ERROR", "Chỉ được cập nhật họ tên, số điện thoại, khu vực, ảnh đại diện và ảnh bìa.", 400);
  }
  const update: ProfileUpdate = {};
  if ("fullName" in input) {
    if (typeof input.fullName !== "string" || input.fullName.trim().length < 2 || input.fullName.trim().length > 100
      || /[\p{Cc}\p{Cf}]/u.test(input.fullName)) {
      throw new AuthError("VALIDATION_ERROR", "Họ tên cần từ 2 đến 100 ký tự.", 400);
    }
    update.fullName = input.fullName.trim();
  }
  if ("phone" in input) {
    if (input.phone !== null && typeof input.phone !== "string") {
      throw new AuthError("VALIDATION_ERROR", "Số điện thoại không hợp lệ.", 400);
    }
    const phone = typeof input.phone === "string" ? input.phone.trim() : "";
    if (phone && !isValidPhoneNumber(phone)) {
      throw new AuthError("VALIDATION_ERROR", "Số điện thoại cần có 8–15 chữ số hợp lệ.", 400);
    }
    update.phone = phone || null;
  }
  if ("city" in input) {
    if (typeof input.city !== "string" || input.city.trim().length < 2 || input.city.trim().length > 60
      || /[\p{Cc}\p{Cf}]/u.test(input.city)) {
      throw new AuthError("VALIDATION_ERROR", "Khu vực cần từ 2 đến 60 ký tự.", 400);
    }
    update.city = input.city.trim();
  }
  if ("avatarUrl" in input) {
    if (input.avatarUrl !== null && typeof input.avatarUrl !== "string") {
      throw new AuthError("VALIDATION_ERROR", "URL ảnh đại diện không hợp lệ.", 400);
    }
    const avatarUrl = typeof input.avatarUrl === "string" ? input.avatarUrl.trim() : "";
    if (avatarUrl && !isValidAvatarUrl(avatarUrl)) {
      throw new AuthError("VALIDATION_ERROR", "Ảnh đại diện cần là đường dẫn bắt đầu bằng / hoặc URL http/https, tối đa 2048 ký tự.", 400);
    }
    update.avatarUrl = avatarUrl || null;
  }
  if ("coverUrl" in input) {
    if (input.coverUrl !== null && typeof input.coverUrl !== "string") {
      throw new AuthError("VALIDATION_ERROR", "URL ảnh bìa không hợp lệ.", 400);
    }
    const coverUrl = typeof input.coverUrl === "string" ? input.coverUrl.trim() : "";
    if (coverUrl && !isValidAvatarUrl(coverUrl)) {
      throw new AuthError("VALIDATION_ERROR", "Ảnh bìa cần là đường dẫn bắt đầu bằng / hoặc URL http/https, tối đa 2048 ký tự.", 400);
    }
    update.coverUrl = coverUrl || null;
  }
  return update;
}
