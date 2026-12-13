import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "exchange"
  | "outline"
  | "ghost"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#7c4a2d] text-white shadow-xs hover:bg-[#633922] focus-visible:ring-[#7c4a2d]",
  secondary:
    "bg-[#3e2723] text-white shadow-xs hover:bg-[#2c1b18] focus-visible:ring-[#3e2723]",
  exchange:
    "bg-violet-600 text-white shadow-xs hover:bg-violet-500 focus-visible:ring-violet-500",
  outline:
    "border border-[#d8cec5] bg-white text-[#3e2723] hover:bg-[#faf7f4] hover:border-[#b9a899] focus-visible:ring-[#7c4a2d]",
  ghost:
    "bg-transparent text-[#57493f] hover:bg-[#efeae6] hover:text-[#222222] focus-visible:ring-[#8c7a6b]",
  danger:
    "bg-rose-600 text-white shadow-xs hover:bg-rose-500 focus-visible:ring-rose-500",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs font-semibold rounded-lg",
  md: "px-4 py-2 text-sm font-semibold rounded-xl",
  lg: "px-5 py-2.5 text-sm font-semibold rounded-xl",
};

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? "w-full" : ""} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
