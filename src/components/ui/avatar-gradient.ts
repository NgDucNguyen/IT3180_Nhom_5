/**
 * Bảng màu gradient mặc định dành cho ảnh bìa & ảnh đại diện của tài khoản chưa tải ảnh lên.
 * Mỗi tài khoản được ánh xạ ổn định theo ID/tên để ảnh bìa và ảnh đại diện luôn khớp màu nhau
 * và đồng nhất trên toàn bộ hệ thống (Header, Trang cá nhân, Chi tiết tin, Chat, Đánh giá).
 */
const USER_GRADIENT_PALETTE = [
  "linear-gradient(135deg, #5a3219 0%, #8b522c 52%, #c98644 100%)",
  "linear-gradient(135deg, #7c2d12 0%, #c2410c 52%, #f59e0b 100%)",
  "linear-gradient(135deg, #1e3a5f 0%, #2563eb 52%, #38bdf8 100%)",
  "linear-gradient(135deg, #14532d 0%, #15803d 52%, #34d399 100%)",
  "linear-gradient(135deg, #4c1d95 0%, #7c3aed 52%, #c084fc 100%)",
  "linear-gradient(135deg, #881337 0%, #e11d48 52%, #fb7185 100%)",
  "linear-gradient(135deg, #134e4a 0%, #0f766e 52%, #2dd4bf 100%)",
  "linear-gradient(135deg, #312e81 0%, #4f46e5 52%, #818cf8 100%)",
  "linear-gradient(135deg, #713f12 0%, #b45309 52%, #fbbf24 100%)",
  "linear-gradient(135deg, #701a75 0%, #c026d3 52%, #f472b6 100%)",
] as const;

export function getUserGradient(seed: string): string {
  const normalized = seed.trim() || "elade";
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const index = (hash >>> 0) % USER_GRADIENT_PALETTE.length;
  return USER_GRADIENT_PALETTE[index];
}
