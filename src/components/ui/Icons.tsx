import type { SVGProps } from "react";
import { NOTIFICATION_TYPE } from "@/lib/constants";

/**
 * Props chuẩn cho toàn bộ hệ thống biểu tượng SVG tùy chỉnh của Elade.
 * Thiết kế theo hệ lưới 24x24, nét 1.8px đồng nhất, hỗ trợ cả Light Mode và Dark Mode
 * thông qua `currentColor` và chế độ nhấn `filled`.
 */
export interface IconProps {
  className?: string;
  filled?: boolean;
}

type SvgBaseProps = Pick<
  SVGProps<SVGSVGElement>,
  "viewBox" | "fill" | "stroke" | "strokeWidth" | "strokeLinecap" | "strokeLinejoin"
>;

const BASE_SVG_PROPS: SvgBaseProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

const DEFAULT_ICON_CLASS = "h-5 w-5 shrink-0";

function iconClass(className?: string): string {
  return className ? `shrink-0 ${className}` : DEFAULT_ICON_CLASS;
}

/* ============================================================================
 * 1. CATEGORY ICONS (Biểu tượng danh mục thiết bị điện tử)
 * ========================================================================== */

/** Điện thoại thông minh */
export function SmartphoneIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <rect
        x="6.25"
        y="2.5"
        width="11.5"
        height="19"
        rx="2.6"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.16 : undefined}
      />
      <line x1="10.25" y1="5.25" x2="13.75" y2="5.25" />
      <line x1="10.5" y1="18.6" x2="13.5" y2="18.6" />
    </svg>
  );
}

/** Máy tính xách tay (Laptop) */
export function LaptopIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <rect
        x="4"
        y="4.5"
        width="16"
        height="11"
        rx="2"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.16 : undefined}
      />
      <path d="M2.5 18.5h19" />
      <path d="M4.2 15.5 2.8 18.5h18.4l-1.4-3" />
      <line x1="10" y1="18.5" x2="14" y2="18.5" />
    </svg>
  );
}

/** Máy tính bảng (Tablet) */
export function TabletIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <rect
        x="4.25"
        y="2.75"
        width="15.5"
        height="18.5"
        rx="2.5"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.16 : undefined}
      />
      <line x1="10.75" y1="18.25" x2="13.25" y2="18.25" />
      <circle cx="12" cy="5.4" r="0.45" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Tai nghe & Thiết bị đeo thông minh */
export function HeadphonesWatchIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2" />
      <rect
        x="3"
        y="13"
        width="4.2"
        height="6.5"
        rx="1.8"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.2 : undefined}
      />
      <rect
        x="16.8"
        y="13"
        width="4.2"
        height="6.5"
        rx="1.8"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.2 : undefined}
      />
      <path d="M9.5 19.5c.8.7 1.6 1 2.5 1s1.7-.3 2.5-1" />
    </svg>
  );
}

/** Linh kiện, sạc & phụ kiện điện tử */
export function AccessoryPlugIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path d="M9 3.25v4.25" />
      <path d="M15 3.25v4.25" />
      <path
        d="M7 7.5h10v3.25a5 5 0 0 1-10 0V7.5Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.18 : undefined}
      />
      <path d="M12 15.75v2.75a2.5 2.5 0 0 0 2.5 2.5H17" />
    </svg>
  );
}

/** Hộp thiết bị / Tin đăng chung */
export function BoxPackageIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="M12 2.8 20 7.2v9.6L12 21.2 4 16.8V7.2L12 2.8Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.14 : undefined}
      />
      <path d="M4 7.2 12 11.6l8-4.4" />
      <path d="M12 11.6v9.6" />
      <path d="m8.2 4.9 7.8 4.3" />
    </svg>
  );
}

/* ============================================================================
 * 2. UI / ACTION / STATUS ICONS (Hệ thống biểu tượng giao diện & trạng thái)
 * ========================================================================== */

/** Vị trí / Khu vực giao dịch */
export function LocationPinIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="M19.5 10.2c0 6.1-7.5 11.3-7.5 11.3s-7.5-5.2-7.5-11.3a7.5 7.5 0 1 1 15 0Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.18 : undefined}
      />
      <circle cx="12" cy="10.2" r="2.6" />
    </svg>
  );
}

/** Trao đổi hai chiều */
export function ExchangeSwapIcon({ className }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path d="m16.5 4 3.5 3.5-3.5 3.5" />
      <path d="M20 7.5H7.5a3.5 3.5 0 0 0-3.5 3.5v.5" />
      <path d="M7.5 20 4 16.5 7.5 13" />
      <path d="M4 16.5h12.5a3.5 3.5 0 0 0 3.5-3.5v-.5" />
    </svg>
  );
}

/** So sánh cấu hình */
export function CompareScaleIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path d="M12 3.5v17" />
      <path d="M8.5 20.5h7" />
      <path d="M5 7h14" />
      <path
        d="M3.5 14a3 3 0 0 0 6 0L6.5 7 3.5 14Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.16 : undefined}
      />
      <path
        d="M14.5 14a3 3 0 0 0 6 0L17.5 7l-3 7Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.16 : undefined}
      />
    </svg>
  );
}

/** Tìm kiếm */
export function SearchIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <circle
        cx="11"
        cy="11"
        r="7.25"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.14 : undefined}
      />
      <path d="m20.5 20.5-4.35-4.35" />
    </svg>
  );
}

/** Bộ lọc nâng cao */
export function FilterSlidersIcon({ className }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <line x1="4" y1="6.5" x2="20" y2="6.5" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="17.5" x2="20" y2="17.5" />
      <circle cx="9" cy="6.5" r="2" fill="var(--surface, #ffffff)" />
      <circle cx="15.5" cy="12" r="2" fill="var(--surface, #ffffff)" />
      <circle cx="10.5" cy="17.5" r="2" fill="var(--surface, #ffffff)" />
    </svg>
  );
}

/** Hiển thị dạng lưới */
export function GridViewIcon({ className, filled }: IconProps) {
  const fillVal = filled ? "currentColor" : "none";
  const fillOp = filled ? 0.18 : undefined;
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" fill={fillVal} fillOpacity={fillOp} />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" fill={fillVal} fillOpacity={fillOp} />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" fill={fillVal} fillOpacity={fillOp} />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" fill={fillVal} fillOpacity={fillOp} />
    </svg>
  );
}

/** Hiển thị dạng danh sách */
export function ListViewIcon({ className }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <line x1="8.5" y1="6.5" x2="20" y2="6.5" />
      <line x1="8.5" y1="12" x2="20" y2="12" />
      <line x1="8.5" y1="17.5" x2="20" y2="17.5" />
      <circle cx="4.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="17.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Gọi điện / Số điện thoại */
export function PhoneIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="M6.8 3.5h2.9a1.5 1.5 0 0 1 1.48 1.24l.5 2.86a1.5 1.5 0 0 1-.43 1.32l-1.56 1.56a13.2 13.2 0 0 0 4.83 4.83l1.56-1.56a1.5 1.5 0 0 1 1.32-.43l2.86.5a1.5 1.5 0 0 1 1.24 1.48v2.9a1.8 1.8 0 0 1-1.97 1.79A16.8 16.8 0 0 1 3.51 5.47 1.8 1.8 0 0 1 5.3 3.5h1.5Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.16 : undefined}
      />
    </svg>
  );
}

/** Nhắn tin / Trò chuyện */
export function ChatBubbleIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="M20.5 11.5c0 4.42-3.8 8-8.5 8a8.9 8.9 0 0 1-3.78-.83L3.5 20l1.24-3.95A7.68 7.68 0 0 1 3.5 11.5c0-4.42 3.8-8 8.5-8s8.5 3.58 8.5 8Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.16 : undefined}
      />
      <circle cx="8.75" cy="11.5" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="12" cy="11.5" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="15.25" cy="11.5" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Túi mua sắm / Yêu cầu mua */
export function ShoppingBagIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="M5.5 7.5h13l1.2 11.5a1.8 1.8 0 0 1-1.8 2H6.1a1.8 1.8 0 0 1-1.8-2L5.5 7.5Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.16 : undefined}
      />
      <path d="M8.75 7.5V6.25a3.25 3.25 0 0 1 6.5 0V7.5" />
      <path d="M9.5 11.25a2.5 2.5 0 0 0 5 0" />
    </svg>
  );
}

/** Yêu thích / Lưu tin */
export function HeartIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="M19.85 5.42a5.05 5.05 0 0 0-7.14 0L12 6.13l-.71-.71a5.05 5.05 0 1 0-7.14 7.14l.71.71L12 20.4l7.14-7.13.71-.71a5.05 5.05 0 0 0 0-7.14Z"
        fill={filled ? "currentColor" : "none"}
      />
    </svg>
  );
}

/** Chia sẻ liên kết */
export function ShareLinkIcon({ className }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path d="M10.2 13.8a4.2 4.2 0 0 0 5.94 0l2.6-2.6a4.2 4.2 0 0 0-5.94-5.94l-1.45 1.44" />
      <path d="M13.8 10.2a4.2 4.2 0 0 0-5.94 0l-2.6 2.6a4.2 4.2 0 0 0 5.94 5.94l1.44-1.44" />
    </svg>
  );
}

/** Báo cáo vi phạm */
export function FlagReportIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path d="M5.5 21V4" />
      <path
        d="M5.5 4.5h11.2c.9 0 1.4 1.05.84 1.75l-1.84 2.3c-.33.42-.33 1 0 1.42l1.84 2.28c.56.7.06 1.75-.84 1.75H5.5"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.18 : undefined}
      />
    </svg>
  );
}

/** Ảnh thiết bị / Tải ảnh */
export function CameraIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="M4.5 7.5h2.6l1.4-2.2a1.5 1.5 0 0 1 1.26-.7h4.48a1.5 1.5 0 0 1 1.26.7l1.4 2.2h2.6a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2V9.5a2 2 0 0 1 2-2Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.15 : undefined}
      />
      <circle cx="12" cy="13.5" r="3.4" />
    </svg>
  );
}

/** Đánh giá sao */
export function StarIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="m12 3.3 2.62 5.31 5.86.85-4.24 4.13 1 5.84L12 16.68l-5.24 2.75 1-5.84-4.24-4.13 5.86-.85L12 3.3Z"
        fill={filled ? "currentColor" : "none"}
      />
    </svg>
  );
}

/** Hồ sơ cá nhân */
export function UserProfileIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <circle
        cx="12"
        cy="8"
        r="3.75"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.18 : undefined}
      />
      <path
        d="M4.5 19.75a7.5 7.5 0 0 1 15 0"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.12 : undefined}
      />
    </svg>
  );
}

/** Cài đặt tài khoản */
export function SettingsGearIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="3"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.18 : undefined}
      />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a1.9 1.9 0 0 1-2.69 2.69l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a1.9 1.9 0 0 1-3.8 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a1.9 1.9 0 1 1-2.69-2.69l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a1.9 1.9 0 0 1 0-3.8h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a1.9 1.9 0 1 1 2.69-2.69l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 .92-1.51V3a1.9 1.9 0 0 1 3.8 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a1.9 1.9 0 1 1 2.69 2.69l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51.92H21a1.9 1.9 0 0 1 0 3.8h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

/** Giao dịch đồng thuận / Bắt tay */
export function HandshakeIcon({ className }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path d="m11 17 2 2a1.4 1.4 0 1 0 2-2l-2-2" />
      <path d="m14 14 2.5 2.5a1.4 1.4 0 1 0 2-2L15 11" />
      <path d="m2.5 11.5 3.6-4.2a2 2 0 0 1 2.65-.3l2.25 1.5" />
      <path d="m21.5 11.5-3.6-4.2a2 2 0 0 0-2.65-.3L11.5 9.5a1.75 1.75 0 0 0-.2 2.65 1.8 1.8 0 0 0 2.45.2l1.25-.95" />
      <path d="M2.5 11.5 6.8 15.8l2.7 2.2a1.4 1.4 0 0 0 2-2" />
      <path d="m19.5 13.5 2-2" />
    </svg>
  );
}

/** Xác thực / Bảo vệ / Quản trị */
export function ShieldCheckIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="M12 3 4.5 6.2v5.4c0 4.6 3.15 8.2 7.5 9.6 4.35-1.4 7.5-5 7.5-9.6V6.2L12 3Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.16 : undefined}
      />
      <path d="m9 12.1 2.1 2.1 4.2-4.4" />
    </svg>
  );
}

/** Đăng xuất */
export function LogoutIcon({ className }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path d="M10 4.5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h4" />
      <path d="M15.5 16 19.5 12l-4-4" />
      <path d="M19.5 12H9.5" />
    </svg>
  );
}

/** Hộp thư đến / Đề nghị nhận được */
export function InboxTrayIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="M4.5 13.5 6.3 5.7A1.8 1.8 0 0 1 8.05 4.3h7.9a1.8 1.8 0 0 1 1.75 1.4l1.8 7.8v4.2a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-4.2Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.14 : undefined}
      />
      <path d="M4.5 13.5h4.3l1.3 2.2h3.8l1.3-2.2h4.3" />
    </svg>
  );
}

/** Biểu đồ / Thống kê */
export function ChartBarIcon({ className, filled }: IconProps) {
  const fillVal = filled ? "currentColor" : "none";
  const fillOp = filled ? 0.2 : undefined;
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path d="M3.5 20h17" />
      <rect x="5" y="12.5" width="3.2" height="7.5" rx="0.8" fill={fillVal} fillOpacity={fillOp} />
      <rect x="10.4" y="7.5" width="3.2" height="12.5" rx="0.8" fill={fillVal} fillOpacity={fillOp} />
      <rect x="15.8" y="4" width="3.2" height="16" rx="0.8" fill={fillVal} fillOpacity={fillOp} />
    </svg>
  );
}

/** Chuông thông báo */
export function BellIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="M18 9a6 6 0 1 0-12 0c0 5.5-2.25 7.5-2.25 7.5h16.5S18 14.5 18 9Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.18 : undefined}
      />
      <path d="M10.15 19.75a2.1 2.1 0 0 0 3.7 0" />
    </svg>
  );
}

/** Thành công / Đã duyệt */
export function CheckCircleIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="8.75"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.16 : undefined}
      />
      <path d="m8.75 12.2 2.25 2.25 4.4-4.7" />
    </svg>
  );
}

/** Từ chối / Lỗi */
export function XCircleIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="8.75"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.16 : undefined}
      />
      <path d="m9.25 9.25 5.5 5.5" />
      <path d="m14.75 9.25-5.5 5.5" />
    </svg>
  );
}

/** Cảnh báo */
export function AlertTriangleIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="M10.35 4.65a1.9 1.9 0 0 1 3.3 0l7.15 12.4a1.9 1.9 0 0 1-1.65 2.85H4.85a1.9 1.9 0 0 1-1.65-2.85l7.15-12.4Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.16 : undefined}
      />
      <path d="M12 9.5v4.2" />
      <circle cx="12" cy="16.6" r="0.85" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Hủy bỏ / Bị chặn */
export function BanCircleIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="8.75"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.14 : undefined}
      />
      <path d="m5.9 5.9 12.2 12.2" />
    </svg>
  );
}

/** Ghi chú / Chỉnh sửa */
export function NoteEditIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path d="M11.5 4.5H6a2 2 0 0 0-2 2V18a2 2 0 0 0 2 2h11.5a2 2 0 0 0 2-2v-5.5" />
      <path
        d="M18.6 3.9a1.85 1.85 0 0 1 2.62 2.62L12.75 15l-3.6.95.95-3.6 8.5-8.45Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.18 : undefined}
      />
    </svg>
  );
}

/** Nổi bật / Hoàn tất */
export function SparklesIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="M11 3.5 12.65 8.35 17.5 10l-4.85 1.65L11 16.5l-1.65-4.85L4.5 10l4.85-1.65L11 3.5Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.2 : undefined}
      />
      <path d="M18.25 14.75 19 17l2.25.75L19 18.5l-.75 2.25L17.5 18.5l-2.25-.75L17.5 17l.75-2.25Z" />
      <path d="M5.5 3.75v2.5" />
      <path d="M4.25 5h2.5" />
    </svg>
  );
}

/** Khóa bảo mật / Trạng thái tài khoản */
export function LockIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <rect
        x="5"
        y="10.5"
        width="14"
        height="9.75"
        rx="2.2"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.16 : undefined}
      />
      <path d="M8.25 10.5V7.75a3.75 3.75 0 1 1 7.5 0v2.75" />
      <circle cx="12" cy="15.3" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Gian hàng / Cửa hàng */
export function StorefrontIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="M4 9.5 5.4 4.5h13.2L20 9.5"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.16 : undefined}
      />
      <path d="M3.5 9.5a2.6 2.6 0 0 0 5.2 0 2.6 2.6 0 0 0 5.3 0 2.6 2.6 0 0 0 5.2 0" />
      <path d="M5.5 11.8v7.7h13v-7.7" />
      <path d="M10 19.5v-4.25a1.5 1.5 0 0 1 1.5-1.5h1a1.5 1.5 0 0 1 1.5 1.5v4.25" />
    </svg>
  );
}

/** Nâng cấp / Khởi chạy nhanh */
export function RocketIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="M14.5 9.5 9.5 14.5c-1.8-.3-3.5-1.1-4.8-2.4l3.5-3.5c1.5-2.6 4.4-4.7 8.4-5.1.8-.1 1.5.6 1.4 1.4-.4 4-2.5 6.9-5.1 8.4l-3.5 3.5c1.3 1.3 2.1 3 2.4 4.8l2.7-2.7"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.15 : undefined}
      />
      <circle cx="15" cy="9" r="1.4" />
      <path d="M5.5 18.5c-1 .4-2 .5-2.5.5 0-.5.1-1.5.5-2.5.6-1.2 1.8-1.7 2.8-.7s.5 2.2-.8 2.7Z" />
    </svg>
  );
}

/** Mũi tên mở rộng xuống */
export function ChevronDownIcon({ className }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path d="m6.5 9.25 5.5 5.5 5.5-5.5" />
    </svg>
  );
}

/** Menu điều hướng */
export function MenuHamburgerIcon({ className }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <line x1="4" y1="6.5" x2="20" y2="6.5" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="17.5" x2="20" y2="17.5" />
    </svg>
  );
}

/** Phóng to ảnh thiết bị */
export function ZoomInIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <circle
        cx="11"
        cy="11"
        r="7.25"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.14 : undefined}
      />
      <path d="m20.5 20.5-4.35-4.35" />
      <path d="M11 8v6" />
      <path d="M8 11h6" />
    </svg>
  );
}

/* ============================================================================
 * 3. SUPPLEMENTARY WORKSPACE ICONS (Biểu tượng bổ trợ cho quy trình & nội dung)
 * ========================================================================== */

/** Bảng thông số / Danh sách kiểm tra */
export function ClipboardIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <rect x="8.5" y="3" width="7" height="3.2" rx="1.1" />
      <path
        d="M8.5 4.75H6.5a2 2 0 0 0-2 2v12.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V6.75a2 2 0 0 0-2-2h-2"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.12 : undefined}
      />
      <line x1="8.5" y1="11.2" x2="15.5" y2="11.2" />
      <line x1="8.5" y1="15.2" x2="13.5" y2="15.2" />
    </svg>
  );
}

/** Thư mục / Danh mục quản trị */
export function FolderLayersIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="M3.75 7.25a2 2 0 0 1 2-2h3.7l1.8 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5.75a2 2 0 0 1-2-2v-10Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.15 : undefined}
      />
    </svg>
  );
}

/** Gợi ý / Mẹo giao dịch */
export function LightbulbIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="M9 17.5h6M9.75 20.5h4.5M12 3.25a6 6 0 0 0-3.75 10.68c.56.45.95 1.1.95 1.82v.25h5.6v-.25c0-.72.39-1.37.95-1.82A6 6 0 0 0 12 3.25Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.16 : undefined}
      />
    </svg>
  );
}

/** Giá tiền / Bù trừ tiền mặt */
export function BanknoteIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <rect
        x="3"
        y="6"
        width="18"
        height="12"
        rx="2.2"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.14 : undefined}
      />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M6.5 9.5v5" />
      <path d="M17.5 9.5v5" />
    </svg>
  );
}

/** Khung hình ảnh */
export function ImageFrameIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <rect
        x="3.5"
        y="4.5"
        width="17"
        height="15"
        rx="2.2"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.12 : undefined}
      />
      <circle cx="8.75" cy="9.5" r="1.4" />
      <path d="m20.2 15.8-4.4-4.4a1.4 1.4 0 0 0-2 0l-5.6 5.6" />
    </svg>
  );
}

/** Gửi đi / Đề nghị đã gửi */
export function SendTrayIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path d="M4.5 14.5v3.2a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3.2" />
      <path
        d="M12 4.25v10.5"
        fill={filled ? "currentColor" : "none"}
      />
      <path d="m8 8.25 4-4 4 4" />
    </svg>
  );
}

/** Dấu chọn đơn giản */
export function CheckIcon({ className }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path d="m5.25 12.5 4.4 4.4 9.1-9.4" />
    </svg>
  );
}

/** Dấu đóng đơn giản */
export function CloseXIcon({ className }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path d="m6.5 6.5 11 11" />
      <path d="m17.5 6.5-11 11" />
    </svg>
  );
}

/** Mở rộng toàn màn hình (mũi tên chéo 2 chiều) */
export function ExpandDiagonalIcon({ className }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path d="M14.5 4.5h5v5" />
      <path d="M19.5 4.5 13 11" />
      <path d="M9.5 19.5h-5v-5" />
      <path d="M4.5 19.5 11 13" />
    </svg>
  );
}

/** Thu gọn cửa sổ (dấu gạch ngang) */
export function MinimizeMinusIcon({ className }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path d="M5.5 12h13" />
    </svg>
  );
}

/** Gửi tin nhắn (mũi tên máy bay giấy) */
export function PaperPlaneSendIcon({ className, filled }: IconProps) {
  return (
    <svg {...BASE_SVG_PROPS} className={iconClass(className)} aria-hidden="true">
      <path
        d="M21 3.5 10.2 14.3"
      />
      <path
        d="M21 3.5 14.2 21l-4-6.7L3.5 10.3 21 3.5Z"
        fill={filled ? "currentColor" : "none"}
        fillOpacity={filled ? 0.18 : undefined}
      />
    </svg>
  );
}

/* ============================================================================
 * 4. SMART MAPPERS (CategoryIcon, NotificationTypeIcon, EmojiFallbackIcon)
 * ========================================================================== */

/** Loại bỏ variation selector Unicode (U+FE0E / U+FE0F) để khớp chuỗi emoji nhất quán */
function normalizeToken(value?: string | null): string {
  if (!value) return "";
  return value.replace(/[\uFE0E\uFE0F]/g, "").trim();
}

export interface CategoryIconProps extends IconProps {
  slugOrIcon?: string | null;
}

/**
 * Ánh xạ slug danh mục (hoặc emoji cũ từ DB) sang biểu tượng SVG danh mục chuẩn Elade.
 */
export function CategoryIcon({
  slugOrIcon,
  className,
  filled,
}: CategoryIconProps) {
  const token = normalizeToken(slugOrIcon).toLowerCase();

  if (
    token === "dien-thoai" ||
    token === "📱" ||
    token.includes("dien-thoai") ||
    token.includes("phone")
  ) {
    return <SmartphoneIcon className={className} filled={filled} />;
  }

  if (
    token === "laptop" ||
    token === "💻" ||
    token.includes("laptop") ||
    token.includes("macbook")
  ) {
    return <LaptopIcon className={className} filled={filled} />;
  }

  if (
    token === "may-tinh-bang" ||
    token === "📟" ||
    token.includes("may-tinh-bang") ||
    token.includes("tablet") ||
    token.includes("ipad")
  ) {
    return <TabletIcon className={className} filled={filled} />;
  }

  if (
    token === "tai-nghe-dong-ho" ||
    token === "🎧" ||
    token === "⌚" ||
    token.includes("tai-nghe") ||
    token.includes("dong-ho") ||
    token.includes("audio") ||
    token.includes("watch")
  ) {
    return <HeadphonesWatchIcon className={className} filled={filled} />;
  }

  if (
    token === "linh-kien-phu-kien" ||
    token === "🔌" ||
    token.includes("linh-kien") ||
    token.includes("phu-kien") ||
    token.includes("accessory")
  ) {
    return <AccessoryPlugIcon className={className} filled={filled} />;
  }

  return <BoxPackageIcon className={className} filled={filled} />;
}

export interface NotificationTypeIconProps extends IconProps {
  type: string;
}

/**
 * Ánh xạ mã loại thông báo (`NOTIFICATION_TYPE`) sang biểu tượng SVG đồng bộ.
 */
export function NotificationTypeIcon({
  type,
  className,
  filled,
}: NotificationTypeIconProps) {
  switch (type) {
    case NOTIFICATION_TYPE.PURCHASE_REQUEST_RECEIVED:
      return <ShoppingBagIcon className={className} filled={filled} />;
    case NOTIFICATION_TYPE.PURCHASE_REQUEST_ACCEPTED:
    case NOTIFICATION_TYPE.LISTING_APPROVED:
      return <CheckCircleIcon className={className} filled={filled} />;
    case NOTIFICATION_TYPE.PURCHASE_REQUEST_REJECTED:
    case NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED:
      return <XCircleIcon className={className} filled={filled} />;
    case NOTIFICATION_TYPE.PURCHASE_REQUEST_CANCELLED:
    case NOTIFICATION_TYPE.EXCHANGE_OFFER_CANCELLED:
    case NOTIFICATION_TYPE.LISTING_REJECTED:
      return <BanCircleIcon className={className} filled={filled} />;
    case NOTIFICATION_TYPE.EXCHANGE_OFFER_RECEIVED:
      return <ExchangeSwapIcon className={className} filled={filled} />;
    case NOTIFICATION_TYPE.EXCHANGE_OFFER_ACCEPTED:
      return <HandshakeIcon className={className} filled={filled} />;
    case NOTIFICATION_TYPE.TRANSACTION_CONFIRMED_BY_PARTNER:
      return <NoteEditIcon className={className} filled={filled} />;
    case NOTIFICATION_TYPE.TRANSACTION_COMPLETED:
      return <SparklesIcon className={className} filled={filled} />;
    case NOTIFICATION_TYPE.TRANSACTION_CANCELLED:
      return <AlertTriangleIcon className={className} filled={filled} />;
    case NOTIFICATION_TYPE.REPORT_RESOLVED:
    case NOTIFICATION_TYPE.SHOP_VERIFICATION_CHANGED:
      return <ShieldCheckIcon className={className} filled={filled} />;
    case NOTIFICATION_TYPE.ACCOUNT_STATUS_CHANGED:
      return <LockIcon className={className} filled={filled} />;
    case NOTIFICATION_TYPE.NEW_CHAT_MESSAGE:
      return <ChatBubbleIcon className={className} filled={filled} />;
    case NOTIFICATION_TYPE.REVIEW_RECEIVED:
      return <StarIcon className={className} filled={filled ?? true} />;
    default:
      return <BellIcon className={className} filled={filled} />;
  }
}

export interface EmojiFallbackIconProps extends IconProps {
  icon?: string | null;
}

/**
 * Chuyển đổi an toàn mọi chuỗi emoji cũ (từ props, seed hoặc dữ liệu legacy)
 * sang biểu tượng SVG tùy chỉnh tương ứng; mặc định trả về `BoxPackageIcon`.
 */
export function EmojiFallbackIcon({
  icon,
  className,
  filled,
}: EmojiFallbackIconProps) {
  const token = normalizeToken(icon);

  switch (token) {
    case "📱":
      return <SmartphoneIcon className={className} filled={filled} />;
    case "💻":
      return <LaptopIcon className={className} filled={filled} />;
    case "📟":
      return <TabletIcon className={className} filled={filled} />;
    case "🎧":
    case "⌚":
      return <HeadphonesWatchIcon className={className} filled={filled} />;
    case "🔌":
      return <AccessoryPlugIcon className={className} filled={filled} />;
    case "📦":
      return <BoxPackageIcon className={className} filled={filled} />;
    case "📍":
      return <LocationPinIcon className={className} filled={filled} />;
    case "🔄":
      return <ExchangeSwapIcon className={className} filled={filled} />;
    case "⚖":
      return <CompareScaleIcon className={className} filled={filled} />;
    case "🔍":
    case "🔎":
      return <SearchIcon className={className} filled={filled} />;
    case "📞":
      return <PhoneIcon className={className} filled={filled} />;
    case "💬":
      return <ChatBubbleIcon className={className} filled={filled} />;
    case "🛍":
    case "🛒":
      return <ShoppingBagIcon className={className} filled={filled} />;
    case "❤":
    case "♥":
      return <HeartIcon className={className} filled={filled ?? true} />;
    case "♡":
    case "🤍":
      return <HeartIcon className={className} filled={filled ?? false} />;
    case "🔗":
      return <ShareLinkIcon className={className} filled={filled} />;
    case "🚩":
      return <FlagReportIcon className={className} filled={filled} />;
    case "📷":
      return <CameraIcon className={className} filled={filled} />;
    case "⭐":
    case "★":
      return <StarIcon className={className} filled={filled ?? true} />;
    case "☆":
      return <StarIcon className={className} filled={filled ?? false} />;
    case "👤":
      return <UserProfileIcon className={className} filled={filled} />;
    case "⚙":
      return <SettingsGearIcon className={className} filled={filled} />;
    case "🤝":
      return <HandshakeIcon className={className} filled={filled} />;
    case "🛡":
      return <ShieldCheckIcon className={className} filled={filled} />;
    case "🚪":
      return <LogoutIcon className={className} filled={filled} />;
    case "📥":
      return <InboxTrayIcon className={className} filled={filled} />;
    case "📤":
      return <SendTrayIcon className={className} filled={filled} />;
    case "📊":
      return <ChartBarIcon className={className} filled={filled} />;
    case "🔔":
      return <BellIcon className={className} filled={filled} />;
    case "✅":
      return <CheckCircleIcon className={className} filled={filled} />;
    case "✓":
    case "✔":
      return <CheckIcon className={className} filled={filled} />;
    case "❌":
      return <XCircleIcon className={className} filled={filled} />;
    case "✕":
    case "✖":
      return <CloseXIcon className={className} filled={filled} />;
    case "⚠":
      return <AlertTriangleIcon className={className} filled={filled} />;
    case "🚫":
    case "⛔":
      return <BanCircleIcon className={className} filled={filled} />;
    case "📝":
    case "✏":
      return <NoteEditIcon className={className} filled={filled} />;
    case "✨":
    case "🎉":
      return <SparklesIcon className={className} filled={filled} />;
    case "🔐":
    case "🔒":
    case "🔓":
      return <LockIcon className={className} filled={filled} />;
    case "🏪":
      return <StorefrontIcon className={className} filled={filled} />;
    case "🚀":
      return <RocketIcon className={className} filled={filled} />;
    case "☰":
      return <MenuHamburgerIcon className={className} filled={filled} />;
    case "📋":
    case "📜":
      return <ClipboardIcon className={className} filled={filled} />;
    case "🗂":
      return <FolderLayersIcon className={className} filled={filled} />;
    case "💡":
      return <LightbulbIcon className={className} filled={filled} />;
    case "💰":
      return <BanknoteIcon className={className} filled={filled} />;
    case "🖼":
      return <ImageFrameIcon className={className} filled={filled} />;
    default:
      return <BoxPackageIcon className={className} filled={filled} />;
  }
}
