import { ROLES } from "@/lib/constants";

/** Chỉ điều hướng nội bộ, kiểm tra cả dạng mã hóa và đường dẫn sau chuẩn hóa. */
export function resolveAuthRedirect(next: string | null, role?: string): string {
  if (role === ROLES.ADMIN) return "/admin";
  if (!next) return "/listings";
  try {
    let decoded = next;
    for (let i = 0; i < 3; i++) {
      if (!decoded.startsWith("/") || decoded.startsWith("//") || /[\\\s\p{Cc}\p{Cf}]/u.test(decoded)) return "/listings";
      const value = decodeURIComponent(decoded);
      if (value === decoded) break;
      decoded = value;
    }
    if (!decoded.startsWith("/") || decoded.startsWith("//") || /[\\\s\p{Cc}\p{Cf}]/u.test(decoded)) return "/listings";
    const url = new URL(next, "http://elade.local");
    if (url.origin !== "http://elade.local" || url.pathname.startsWith("//")
      || /^\/(?:login|register)(?:\/|$)/.test(url.pathname)) return "/listings";
    return url.pathname + url.search + url.hash;
  } catch { return "/listings"; }
}
