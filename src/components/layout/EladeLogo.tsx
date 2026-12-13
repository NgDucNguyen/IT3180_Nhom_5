import { useId } from "react";

export interface EladeWordmarkProps {
  size?: "xs" | "sm" | "md" | "lg";
  tone?: "light" | "dark";
  className?: string;
}

/**
 * EladeWordmark — Chữ thương hiệu ELADE dạng SVG không nền (EL đen/trắng tùy theme, ADE vàng cam #F8B654).
 */
export function EladeWordmark({
  size = "md",
  tone = "light",
  className = "",
}: EladeWordmarkProps) {
  const heightClass =
    size === "xs"
      ? "h-3.5"
      : size === "sm"
        ? "h-4"
        : size === "lg"
          ? "h-7"
          : "h-5";

  const elColorClass =
    tone === "dark" ? "text-white" : "text-[#111111] dark:text-[#f5efe9]";

  return (
    <svg
      viewBox="0 0 290 76"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="ELADE"
      className={`inline-block w-auto align-middle ${heightClass} ${elColorClass} ${className}`.trim()}
    >
      {/* EL */}
      <g fill="currentColor">
        <rect x="12" y="6" width="10" height="64" />
        <rect x="12" y="6" width="32" height="10" />
        <rect x="4" y="34" width="44" height="10" />
        <rect x="12" y="60" width="44" height="10" />
        <rect x="64" y="6" width="10" height="64" />
        <rect x="64" y="60" width="40" height="10" />
      </g>

      {/* ADE */}
      <g fill="#F8B654">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M112 70 V28 A22 22 0 0 1 156 28 V60 H164 V70 H112 Z M122 60 H146 V28 A12 12 0 0 0 122 28 V60 Z"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M172 6 H198 A32 32 0 0 1 198 70 H172 V6 Z M182 16 V60 H198 A22 22 0 0 0 198 16 H182 Z"
        />
        <rect x="242" y="6" width="10" height="64" />
        <rect x="242" y="6" width="32" height="10" />
        <rect x="234" y="34" width="44" height="10" />
        <rect x="242" y="60" width="44" height="10" />
      </g>
    </svg>
  );
}

export interface EladeLogoProps {
  size?: "sm" | "md" | "lg";
  suffix?: string;
  tone?: "light" | "dark";
  showText?: boolean;
  className?: string;
}

/**
 * EladeLogo — Biểu tượng SVG tia sét vàng không nền kết hợp chữ SVG ELADE.
 */
export function EladeLogo({
  size = "md",
  suffix,
  tone = "light",
  showText = true,
  className = "",
}: EladeLogoProps) {
  const uid = useId().replace(/:/g, "");
  const glowGradId = `elade-glow-${uid}`;
  const coreGradId = `elade-core-${uid}`;
  const filterId = `elade-filter-${uid}`;

  const svgSizeClass =
    size === "sm"
      ? "h-8 w-8"
      : size === "lg"
        ? "h-12 w-12"
        : "h-10 w-10";

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`.trim()}>
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 transition-transform group-hover:scale-105 ${svgSizeClass}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={glowGradId}
            x1="18"
            y1="95"
            x2="86"
            y2="5"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="45%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#FACC15" />
          </linearGradient>
          <linearGradient
            id={coreGradId}
            x1="18"
            y1="92"
            x2="78"
            y2="25"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#B45309" />
            <stop offset="50%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#EAB308" />
          </linearGradient>
          <filter id={filterId} x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="1.3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g filter={`url(#${filterId})`}>
          <path
            d="M17 95 L22 89 L20 87 L27 81 L32 76 L39 60 L41 62 L48 48 L51 50 L59 33 L62 36 L83 4 L84 14 L57 52 L82 29 L81 39 L47 73 L36 82 L31 87 L27 91 L26 95 L23 93 L19 96 Z"
            fill={`url(#${glowGradId})`}
            stroke="#FEF08A"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M36 73 L49 52 L52 53 L60 37 L63 39 L81 10 L81.5 14 L56 49 L79 32 L78.5 37 L46 70 Z"
            fill="#FEF9C3"
            fillOpacity="0.8"
          />
        </g>

        <path
          d="M18 92 L23 87 L20.5 85.5 L25.5 82.5 L23.5 80.5 L28 79 L22 79.5 L29.5 76.5 L22.5 49.5 L32 73 L34.5 66 L35.5 73.5 L40 67.5 L41.5 69 L51.5 52.5 L53 56 L77 25.5 L75.5 36 L44 74.5 L72 52.5 L69 60.5 L42.5 77.5 L46 80.5 L38.5 81 L39 87.5 L35.5 85 L37 96.5 L32 85.5 L29 88 L27.5 86 L25 90.5 L23 89 L19 93 Z"
          fill={`url(#${coreGradId})`}
          stroke="#92400E"
          strokeWidth="0.6"
          strokeLinejoin="round"
        />

        <g transform="translate(33 80) rotate(-32)">
          <path
            d="M0 4.6 C-0.4 4.2 -5.2 0.8 -5.2 -2.1 C-5.2 -4.1 -3.6 -5.2 -2 -5.2 C-0.9 -5.2 0 -4.4 0 -3.4 C0 -4.4 0.9 -5.2 2 -5.2 C3.6 -5.2 5.2 -4.1 5.2 -2.1 C5.2 0.8 0.4 4.2 0 4.6 Z"
            fill="#FFFFFF"
            stroke="#FEF08A"
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
        </g>
      </svg>

      {showText && (
        <span className="inline-flex items-center gap-1">
          <EladeWordmark size={size} tone={tone} />
          {suffix ? (
            <span
              className={`ml-0.5 text-xs font-bold uppercase tracking-wider ${
                tone === "dark" ? "text-amber-100/80" : "text-[#8c7a6b]"
              }`}
            >
              {suffix}
            </span>
          ) : null}
        </span>
      )}
    </span>
  );
}
