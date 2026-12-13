import { useId } from "react";

export interface EmptyUfoIllustrationProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Hình minh họa SVG đĩa bay Elade phát chùm sáng tìm kiếm tin đăng.
 * Dùng thống nhất cho mọi trạng thái trống / không tìm thấy dữ liệu trên cả Light & Dark Mode.
 */
export function EmptyUfoIllustration({
  size = "md",
  className = "",
}: EmptyUfoIllustrationProps) {
  const uid = useId().replace(/:/g, "");
  const cabinGradId = `elade-ufo-cabin-${uid}`;
  const beamGradId = `elade-ufo-beam-${uid}`;
  const saucerGradId = `elade-ufo-saucer-${uid}`;

  const sizeClass =
    size === "sm"
      ? "w-44 max-w-full"
      : size === "lg"
        ? "w-72 sm:w-80 max-w-full"
        : "w-56 sm:w-64 max-w-full";

  return (
    <svg
      viewBox="0 0 360 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-hidden="true"
      className={`h-auto select-none ${sizeClass} ${className}`.trim()}
    >
      <defs>
        <linearGradient id={cabinGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FCD34D" />
          <stop offset="55%" stopColor="#F8B654" />
          <stop offset="100%" stopColor="#E69A28" />
        </linearGradient>
        <linearGradient id={beamGradId} x1="0.4" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#A6998F" stopOpacity="0.48" />
          <stop offset="65%" stopColor="#B8ADA4" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#D6CDC5" stopOpacity="0.16" />
        </linearGradient>
        <linearGradient id={saucerGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#D8E2F2" />
          <stop offset="55%" stopColor="#B8C7DF" />
          <stop offset="100%" stopColor="#94A8C7" />
        </linearGradient>
      </defs>

      {/* Đám mây trái */}
      <path
        d="M28 54 H108 C108 46 101 41 94 42 C92 31 82 24 71 25 C62 26 55 32 53 40 C47 38 41 42 40 48 C34 48 30 50 28 54 Z"
        fill="#E8E1DA"
        stroke="#D8CFC7"
        strokeWidth="1"
      />

      {/* Đám mây phải */}
      <path
        d="M254 88 H324 C324 81 318 76 312 77 C309 68 300 62 290 63 C282 64 276 69 274 76 C268 74 263 77 262 82 C257 82 255 85 254 88 Z"
        fill="#E8E1DA"
        stroke="#D8CFC7"
        strokeWidth="1"
      />

      {/* Chùm sáng hình thang từ đĩa bay xuống mặt đất */}
      <polygon
        points="146,66 184,56 244,180 148,180"
        fill={`url(#${beamGradId})`}
      />

      {/* Thẻ tin đăng đang lơ lửng trong chùm sáng */}
      <g transform="translate(178 122) rotate(24)">
        <rect
          x="-20"
          y="-24"
          width="40"
          height="46"
          rx="3"
          fill="#FFFFFF"
          stroke="#DDD3CA"
          strokeWidth="1.2"
        />
        <rect x="-20" y="-24" width="40" height="5" rx="1.5" fill="#F8B654" />
        <rect x="-15" y="-15" width="30" height="23" rx="1.5" fill="#C9C1BA" />
        <rect x="-15" y="11" width="22" height="2.4" rx="1.2" fill="#D5CCC4" />
        <rect x="-15" y="15.5" width="15" height="2.2" rx="1.1" fill="#E3DBD3" />
      </g>

      {/* Nhánh lá nhỏ bay lơ lửng hai bên chùm sáng */}
      <g fill="#DDD5CD" transform="translate(134 106) rotate(-18)">
        <ellipse cx="0" cy="-4" rx="2.2" ry="4.5" transform="rotate(-25)" />
        <ellipse cx="4" cy="1" rx="2" ry="4" transform="rotate(35)" />
        <path d="M-2 3 Q1 -1 3 -5" stroke="#B8ADA4" strokeWidth="1" strokeLinecap="round" />
      </g>
      <g fill="#DDD5CD" transform="translate(232 126) rotate(22)">
        <ellipse cx="0" cy="-4" rx="2.3" ry="5" transform="rotate(-30)" />
        <ellipse cx="5" cy="1" rx="2.2" ry="4.5" transform="rotate(32)" />
        <ellipse cx="-4" cy="2" rx="1.8" ry="3.8" transform="rotate(-55)" />
        <path d="M0 5 Q1 0 1 -5" stroke="#B8ADA4" strokeWidth="1" strokeLinecap="round" />
      </g>

      {/* Bụi cây và lá trên mặt đất */}
      {/* Lá dài nghiêng bên trái */}
      <g transform="translate(106 164) rotate(-26)">
        <path
          d="M0 24 C-11 10 -12 -10 -1 -24 C9 -11 11 9 2 24 Z"
          fill="#E9E2DC"
          stroke="#D3C9C0"
          strokeWidth="1.1"
        />
        <path
          d="M0 22 L0 -18 M0 10 L-5 4 M0 2 L5 -3 M0 -6 L-4 -11"
          stroke="#C7BCB2"
          strokeWidth="1"
          strokeLinecap="round"
        />
      </g>

      {/* Bụi cây và mầm lá bên phải */}
      <path
        d="M262 182 C263 166 268 158 274 162 C278 165 280 164 285 162 C291 160 296 168 298 174 C302 173 306 177 306 182 Z"
        fill="#9B928A"
      />
      <g transform="translate(306 156) rotate(14)">
        <path
          d="M0 24 C-11 12 -11 -6 0 -18 C11 -6 11 12 0 24 Z"
          fill="#EBE4DE"
          stroke="#D2C8BF"
          strokeWidth="1.1"
        />
        <path d="M0 24 L0 -12" stroke="#BDB2A8" strokeWidth="1" strokeLinecap="round" />
      </g>
      <g transform="translate(314 170) rotate(36)">
        <path
          d="M0 14 C-6 7 -6 -3 0 -10 C6 -3 6 7 0 14 Z"
          fill="#EBE4DE"
          stroke="#D2C8BF"
          strokeWidth="1"
        />
        <path d="M0 14 L0 -6" stroke="#BDB2A8" strokeWidth="0.9" strokeLinecap="round" />
      </g>

      {/* Mặt đất hình đảo nổi lơ lửng */}
      <path
        d="M56 180 H336 C318 194 282 195 256 200 C226 206 212 216 194 216 C176 216 158 205 128 199 C96 193 74 192 56 180 Z"
        fill="#EAE3DC"
        stroke="#D8CFC7"
        strokeWidth="1.2"
      />

      {/* Đĩa bay Elade nghiêng nhẹ */}
      <g transform="translate(156 54) rotate(-14)">
        {/* 3 chân ăng-ten nhỏ phát sáng dưới đĩa */}
        <line x1="-22" y1="12" x2="-24" y2="23" stroke="#E59822" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="-24" cy="24" r="2.5" fill="#FACC15" />

        <line x1="0" y1="15" x2="0" y2="25" stroke="#E59822" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="0" cy="26" r="2.5" fill="#FACC15" />

        <line x1="22" y1="12" x2="24" y2="23" stroke="#E59822" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="24" cy="24" r="2.5" fill="#FACC15" />

        {/* Đáy đĩa bay */}
        <ellipse
          cx="0"
          cy="6"
          rx="42"
          ry="13"
          fill={`url(#${saucerGradId})`}
          stroke="#7E92B2"
          strokeWidth="1.4"
        />
        <ellipse
          cx="0"
          cy="4"
          rx="36"
          ry="9.5"
          fill="none"
          stroke="#EFF4FB"
          strokeWidth="1.1"
          opacity="0.7"
        />

        {/* Đèn vàng phát sáng quanh vành đĩa */}
        <ellipse cx="-29" cy="6" rx="4.2" ry="2.2" fill="#FEF08A" />
        <ellipse cx="-11" cy="11" rx="4.5" ry="2.2" fill="#FEF08A" />
        <ellipse cx="11" cy="11" rx="4.5" ry="2.2" fill="#FEF08A" />
        <ellipse cx="29" cy="6" rx="4.2" ry="2.2" fill="#FEF08A" />

        {/* Khoang khối vuông bo tròn vàng ấm (Linh vật Elade) */}
        <rect
          x="-23"
          y="-36"
          width="46"
          height="42"
          rx="11"
          fill={`url(#${cabinGradId})`}
          stroke="#C87A14"
          strokeWidth="1.3"
        />

        {/* Biểu tượng tia sét & chữ ELADE gọn trên trán khoang lái */}
        <path
          d="M-3 -30 L3 -30 L0 -23 L5 -23 L-4 -14 L-1 -21 L-6 -21 Z"
          fill="#FFFFFF"
        />

        {/* Khuôn mặt mỉm cười dễ thương */}
        <ellipse cx="-11" cy="-9" rx="3.4" ry="4.4" fill="#2A1D16" />
        <circle cx="-12" cy="-10.5" r="1.1" fill="#FFFFFF" />
        <ellipse cx="11" cy="-9" rx="3.4" ry="4.4" fill="#2A1D16" />
        <circle cx="10" cy="-10.5" r="1.1" fill="#FFFFFF" />

        {/* Nụ cười */}
        <path
          d="M-6 -6.5 C-5 -1.5 5 -1.5 6 -6.5 C3.5 -5 -3.5 -5 -6 -6.5 Z"
          fill="#FFFFFF"
        />

        {/* Đường viền trước của vành đĩa ôm qua thân khoang */}
        <path
          d="M-26 3 C-12 9 12 9 26 3"
          stroke="#7E92B2"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
