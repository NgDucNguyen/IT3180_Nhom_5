/**
 * Định dạng số nguyên VND thành chuỗi tiền tệ chuẩn tiếng Việt.
 * Ví dụ: 25900000 -> "25.900.000 ₫"
 */
export function formatPriceVnd(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) {
    return "0 ₫";
  }
  return `${Math.round(amount).toLocaleString("vi-VN")} ₫`;
}

export interface PriceTextProps {
  amount: number;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

/**
 * Component hiển thị giá tiền VNĐ đỏ đậm (#D0021B) nổi bật chuẩn sàn C2C.
 */
export function PriceText({
  amount,
  size = "md",
  className = "",
}: PriceTextProps) {
  const sizeStyles = {
    sm: "text-sm font-bold",
    md: "text-base font-extrabold",
    lg: "text-xl font-extrabold",
    xl: "text-2xl sm:text-3xl font-extrabold tracking-tight",
  }[size];

  return (
    <span className={`text-[#d0021b] ${sizeStyles} ${className}`.trim()}>
      {formatPriceVnd(amount)}
    </span>
  );
}
