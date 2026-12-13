/**
 * ============================================================================
 * NGUỒN SỰ THẬT DUY NHẤT CHO CÁC GIÁ TRỊ CỐ ĐỊNH
 * ----------------------------------------------------------------------------
 * SQLite không hỗ trợ enum trong Prisma, nên các cột trạng thái là String.
 * File này định nghĩa danh sách giá trị hợp lệ + type tương ứng.
 *
 * QUY TẮC: mọi nơi trong dự án phải import từ đây, KHÔNG hardcode chuỗi.
 *   import { LISTING_STATUS, isListingStatus } from "@/lib/constants";
 *
 * Chủ sở hữu: TV2. Muốn thêm/bớt trạng thái -> mở issue cho TV2.
 * ============================================================================
 */

/* ------------------------------ USER ------------------------------------ */

export const ROLES = {
  /** Thành viên mặc định sau khi đăng ký (vừa mua vừa bán/trao đổi trực tiếp) */
  USER: "USER",
  /**
   * @deprecated (Legacy — giữ tương thích ngược sau khi bỏ bước nâng cấp Shop;
   * mô hình hiện hành dùng 2 vai trò: Thành viên USER/SELLER và Quản trị viên ADMIN)
   */
  SELLER: "SELLER",
  /** Quản trị viên toàn sàn */
  ADMIN: "ADMIN",
} as const;
export type Role = (typeof ROLES)[keyof typeof ROLES];
export const ROLE_VALUES = Object.values(ROLES);

/**
 * @deprecated (Legacy — giữ tương thích ngược cho API/bảng `shops`)
 */
export const SHOP_BANNER_THEMES = {
  INDIGO: "indigo",
  EMERALD: "emerald",
  AMBER: "amber",
  ROSE: "rose",
  SLATE: "slate",
} as const;
export type ShopBannerTheme =
  (typeof SHOP_BANNER_THEMES)[keyof typeof SHOP_BANNER_THEMES];
export const SHOP_BANNER_THEME_VALUES = Object.values(SHOP_BANNER_THEMES);

export const USER_STATUS = {
  ACTIVE: "ACTIVE",
  LOCKED: "LOCKED",
} as const;
export type UserStatus = (typeof USER_STATUS)[keyof typeof USER_STATUS];
export const USER_STATUS_VALUES = Object.values(USER_STATUS);

/* ----------------------------- LISTING ----------------------------------- */

export const LISTING_STATUS = {
  /** Vừa tạo, chờ Admin duyệt */
  PENDING: "PENDING",
  /** Đang hiển thị công khai, có thể mua/trao đổi */
  ACTIVE: "ACTIVE",
  /** Đang bị khóa bởi một giao dịch (mua hoặc trao đổi) */
  IN_TRANSACTION: "IN_TRANSACTION",
  /** Đã bán xong */
  SOLD: "SOLD",
  /** Đã trao đổi xong */
  EXCHANGED: "EXCHANGED",
  /** Admin từ chối duyệt */
  REJECTED: "REJECTED",
  /** Người bán tự ẩn */
  HIDDEN: "HIDDEN",
} as const;
export type ListingStatus =
  (typeof LISTING_STATUS)[keyof typeof LISTING_STATUS];
export const LISTING_STATUS_VALUES = Object.values(LISTING_STATUS);

export const CONDITION = {
  NEW: "NEW",
  LIKE_NEW: "LIKE_NEW",
  GOOD: "GOOD",
  FAIR: "FAIR",
} as const;
export type Condition = (typeof CONDITION)[keyof typeof CONDITION];
export const CONDITION_VALUES = Object.values(CONDITION);

export const CONDITION_LABEL_VI: Record<Condition, string> = {
  NEW: "Mới 100%",
  LIKE_NEW: "Như mới",
  GOOD: "Tốt",
  FAIR: "Đã qua sử dụng",
};

/* ------------------------- PURCHASE REQUEST ------------------------------ */

export const PURCHASE_REQUEST_STATUS = {
  PENDING: "PENDING",
  ACCEPTED: "ACCEPTED",
  REJECTED: "REJECTED",
  CANCELLED: "CANCELLED",
} as const;
export type PurchaseRequestStatus =
  (typeof PURCHASE_REQUEST_STATUS)[keyof typeof PURCHASE_REQUEST_STATUS];
export const PURCHASE_REQUEST_STATUS_VALUES = Object.values(
  PURCHASE_REQUEST_STATUS,
);

/* --------------------------- EXCHANGE OFFER ------------------------------ */

export const EXCHANGE_OFFER_STATUS = {
  PENDING: "PENDING",
  ACCEPTED: "ACCEPTED",
  REJECTED: "REJECTED",
  CANCELLED: "CANCELLED",
} as const;
export type ExchangeOfferStatus =
  (typeof EXCHANGE_OFFER_STATUS)[keyof typeof EXCHANGE_OFFER_STATUS];
export const EXCHANGE_OFFER_STATUS_VALUES = Object.values(EXCHANGE_OFFER_STATUS);

/* ---------------------------- TRANSACTION -------------------------------- */

export const TRANSACTION_TYPE = {
  PURCHASE: "PURCHASE",
  EXCHANGE: "EXCHANGE",
} as const;
export type TransactionType =
  (typeof TRANSACTION_TYPE)[keyof typeof TRANSACTION_TYPE];
export const TRANSACTION_TYPE_VALUES = Object.values(TRANSACTION_TYPE);

export const TRANSACTION_STATUS = {
  IN_PROGRESS: "IN_PROGRESS",
  /** Đang tranh chấp — đóng băng bộ đếm tự hủy 7 ngày / tự hoàn tất 72 giờ chờ Admin phân xử */
  DISPUTED: "DISPUTED",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
} as const;
export type TransactionStatus =
  (typeof TRANSACTION_STATUS)[keyof typeof TRANSACTION_STATUS];
export const TRANSACTION_STATUS_VALUES = Object.values(TRANSACTION_STATUS);

export const TRANSACTION_RESOLUTION_TYPE = {
  MUTUAL_CONFIRMED: "MUTUAL_CONFIRMED",
  AUTO_COMPLETED: "AUTO_COMPLETED",
  USER_CANCELLED: "USER_CANCELLED",
  AUTO_CANCELLED: "AUTO_CANCELLED",
  ADMIN_CANCELLED: "ADMIN_CANCELLED",
  ADMIN_COMPLETED: "ADMIN_COMPLETED",
} as const;
export type TransactionResolutionType =
  (typeof TRANSACTION_RESOLUTION_TYPE)[keyof typeof TRANSACTION_RESOLUTION_TYPE];
export const TRANSACTION_RESOLUTION_TYPE_VALUES = Object.values(
  TRANSACTION_RESOLUTION_TYPE,
);

/** Thời hạn tự động xử lý giao dịch treo khi đối tác không xác nhận. */
export const TRANSACTION_TIMEOUT_MS = {
  /** 7 ngày kể từ khi tạo nếu chưa bên nào xác nhận -> tự động hủy & mở bán lại */
  UNCONFIRMED_AUTO_CANCEL: 7 * 24 * 60 * 60 * 1000,
  /** 72 giờ kể từ khi 1 bên đã xác nhận nếu bên kia không phản hồi -> tự động hoàn tất */
  SINGLE_CONFIRMED_AUTO_COMPLETE: 72 * 60 * 60 * 1000,
  /** Thời gian giãn cách giữa 2 lần gửi thông báo nhắc đối tác xác nhận (12 giờ) */
  REMINDER_COOLDOWN: 12 * 60 * 60 * 1000,
} as const;

/* ------------------------------- REPORT ---------------------------------- */

export const REPORT_STATUS = {
  PENDING: "PENDING",
  RESOLVED: "RESOLVED",
  DISMISSED: "DISMISSED",
} as const;
export type ReportStatus = (typeof REPORT_STATUS)[keyof typeof REPORT_STATUS];
export const REPORT_STATUS_VALUES = Object.values(REPORT_STATUS);

/* ---------------------------- NOTIFICATION ------------------------------- */

export const NOTIFICATION_TYPE = {
  PURCHASE_REQUEST_RECEIVED: "PURCHASE_REQUEST_RECEIVED",
  PURCHASE_REQUEST_ACCEPTED: "PURCHASE_REQUEST_ACCEPTED",
  PURCHASE_REQUEST_REJECTED: "PURCHASE_REQUEST_REJECTED",
  PURCHASE_REQUEST_CANCELLED: "PURCHASE_REQUEST_CANCELLED",
  EXCHANGE_OFFER_RECEIVED: "EXCHANGE_OFFER_RECEIVED",
  EXCHANGE_OFFER_ACCEPTED: "EXCHANGE_OFFER_ACCEPTED",
  EXCHANGE_OFFER_REJECTED: "EXCHANGE_OFFER_REJECTED",
  EXCHANGE_OFFER_CANCELLED: "EXCHANGE_OFFER_CANCELLED",
  TRANSACTION_CONFIRMED_BY_PARTNER: "TRANSACTION_CONFIRMED_BY_PARTNER",
  TRANSACTION_COMPLETED: "TRANSACTION_COMPLETED",
  TRANSACTION_CANCELLED: "TRANSACTION_CANCELLED",
  LISTING_APPROVED: "LISTING_APPROVED",
  LISTING_REJECTED: "LISTING_REJECTED",
  REPORT_RESOLVED: "REPORT_RESOLVED",
  ACCOUNT_STATUS_CHANGED: "ACCOUNT_STATUS_CHANGED",
  /** @deprecated (Legacy — giữ tương thích ngược sau khi bỏ luồng xác minh Shop) */
  SHOP_VERIFICATION_CHANGED: "SHOP_VERIFICATION_CHANGED",
  NEW_CHAT_MESSAGE: "NEW_CHAT_MESSAGE",
  REVIEW_RECEIVED: "REVIEW_RECEIVED",
} as const;
export type NotificationType =
  (typeof NOTIFICATION_TYPE)[keyof typeof NOTIFICATION_TYPE];
export const NOTIFICATION_TYPE_VALUES = Object.values(NOTIFICATION_TYPE);

/* --------------------------- ADMIN AUDIT LOG ----------------------------- */

export const AUDIT_ACTION = {
  APPROVE_LISTING: "APPROVE_LISTING",
  REJECT_LISTING: "REJECT_LISTING",
  RESOLVE_REPORT: "RESOLVE_REPORT",
  DISMISS_REPORT: "DISMISS_REPORT",
  LOCK_USER: "LOCK_USER",
  UNLOCK_USER: "UNLOCK_USER",
  /** @deprecated (Legacy — giữ tương thích ngược sau khi bỏ luồng xác minh Shop) */
  VERIFY_SHOP: "VERIFY_SHOP",
  /** @deprecated (Legacy — giữ tương thích ngược sau khi bỏ luồng xác minh Shop) */
  UNVERIFY_SHOP: "UNVERIFY_SHOP",
  CREATE_CATEGORY: "CREATE_CATEGORY",
  UPDATE_CATEGORY: "UPDATE_CATEGORY",
  DELETE_CATEGORY: "DELETE_CATEGORY",
  MERGE_CATEGORY: "MERGE_CATEGORY",
  CREATE_BRAND: "CREATE_BRAND",
  UPDATE_BRAND: "UPDATE_BRAND",
  DELETE_BRAND: "DELETE_BRAND",
  MERGE_BRAND: "MERGE_BRAND",
  CANCEL_TRANSACTION: "CANCEL_TRANSACTION",
  COMPLETE_TRANSACTION: "COMPLETE_TRANSACTION",
} as const;
export type AuditAction = (typeof AUDIT_ACTION)[keyof typeof AUDIT_ACTION];
export const AUDIT_ACTION_VALUES = Object.values(AUDIT_ACTION);

export const AUDIT_TARGET_TYPE = {
  LISTING: "LISTING",
  REPORT: "REPORT",
  USER: "USER",
  /** @deprecated (Legacy — giữ tương thích ngược sau khi bỏ luồng Shop) */
  SHOP: "SHOP",
  CATEGORY: "CATEGORY",
  BRAND: "BRAND",
  TRANSACTION: "TRANSACTION",
} as const;
export type AuditTargetType =
  (typeof AUDIT_TARGET_TYPE)[keyof typeof AUDIT_TARGET_TYPE];
export const AUDIT_TARGET_TYPE_VALUES = Object.values(AUDIT_TARGET_TYPE);

/* --------------------------- LISTING UPLOAD ------------------------------ */

export const LISTING_UPLOAD_CONFIG = {
  MAX_FILES: 5,
  MAX_FILE_SIZE_BYTES: 5 * 1024 * 1024,
  ALLOWED_IMAGE_MIMES: ["image/jpeg", "image/png", "image/webp"] as const,
  PUBLIC_DIR_RELATIVE: "public/uploads/listings",
  PUBLIC_URL_PREFIX: "/uploads/listings/",
} as const;

/* ---------------------------- LOCATION & UX ------------------------------ */

export const VIETNAM_CITIES = [
  "Hà Nội",
  "TP. Hồ Chí Minh",
  "Đà Nẵng",
  "Hải Phòng",
  "Cần Thơ",
  "Bình Dương",
  "Đồng Nai",
] as const;

export const REVIEW_TAGS = [
  "Đúng mô tả",
  "Giao tiếp thân thiện",
  "Đúng hẹn",
  "Đáng tin cậy",
  "Chất lượng tốt",
  "Giá hợp lý",
] as const;
export type ReviewTag = (typeof REVIEW_TAGS)[number];

/* ---------------------------- TYPE GUARDS -------------------------------- */

export function isRole(value: string): value is Role {
  return (ROLE_VALUES as string[]).includes(value);
}

export function isUserStatus(value: string): value is UserStatus {
  return (USER_STATUS_VALUES as string[]).includes(value);
}

export function isListingStatus(value: string): value is ListingStatus {
  return (LISTING_STATUS_VALUES as string[]).includes(value);
}

export function isCondition(value: string): value is Condition {
  return (CONDITION_VALUES as string[]).includes(value);
}

export function isPurchaseRequestStatus(
  value: string,
): value is PurchaseRequestStatus {
  return (PURCHASE_REQUEST_STATUS_VALUES as string[]).includes(value);
}

export function isExchangeOfferStatus(
  value: string,
): value is ExchangeOfferStatus {
  return (EXCHANGE_OFFER_STATUS_VALUES as string[]).includes(value);
}

export function isTransactionType(value: string): value is TransactionType {
  return (TRANSACTION_TYPE_VALUES as string[]).includes(value);
}

export function isTransactionStatus(value: string): value is TransactionStatus {
  return (TRANSACTION_STATUS_VALUES as string[]).includes(value);
}

export function isTransactionResolutionType(
  value: string,
): value is TransactionResolutionType {
  return (TRANSACTION_RESOLUTION_TYPE_VALUES as string[]).includes(value);
}

export function isReportStatus(value: string): value is ReportStatus {
  return (REPORT_STATUS_VALUES as string[]).includes(value);
}

export function isNotificationType(value: string): value is NotificationType {
  return (NOTIFICATION_TYPE_VALUES as string[]).includes(value);
}

export function isAuditAction(value: string): value is AuditAction {
  return (AUDIT_ACTION_VALUES as string[]).includes(value);
}

export function isAuditTargetType(value: string): value is AuditTargetType {
  return (AUDIT_TARGET_TYPE_VALUES as string[]).includes(value);
}
