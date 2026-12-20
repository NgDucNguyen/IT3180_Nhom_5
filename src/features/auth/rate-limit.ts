import { AuthError } from "./errors";

type Mode = "login" | "register";
const RULES = { login: { limit: 10, window: 300_000 }, register: { limit: 5, window: 600_000 } };

/** Bộ nhớ local một tiến trình; không thay thế kho hạn mức dùng chung khi triển khai nhiều server. */
export class AuthRateLimiter {
  private buckets = new Map<string, number[]>();

  check(mode: Mode, ip: string, email: string, now = Date.now()) {
    const rule = RULES[mode];
    // Dọn khóa cũ và giới hạn bộ nhớ, không xóa hạn mức đang còn hiệu lực.
    for (const [key, values] of this.buckets) {
      if (values[values.length - 1] <= now - 600_000) this.buckets.delete(key);
    }
    const keys = [`${mode}:ip:${ip}`, `${mode}:email:${email}`];
    const windows = keys.map(key => (this.buckets.get(key) ?? []).filter(time => time > now - rule.window));
    if (windows.some(values => values.length >= rule.limit) || this.buckets.size >= 10_000) {
      throw new AuthError("RATE_LIMITED", "Quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.", 429);
    }
    keys.forEach((key, index) => this.buckets.set(key, [...windows[index], now]));
    return () => keys.forEach(key => this.buckets.delete(key));
  }

  clear() { this.buckets.clear(); }
}

export const authRateLimiter = new AuthRateLimiter();

export function checkAuthRateLimit(request: Request, email: string, mode: Mode) {
  // Ứng dụng chạy local; không tin X-Forwarded-For do client tự truyền.
  // Request chuẩn không cung cấp socket IP nên dùng chung một bucket local.
  return authRateLimiter.check(mode, new URL(request.url).hostname, email);
}
