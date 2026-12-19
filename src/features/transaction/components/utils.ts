import {
  TRANSACTION_RESOLUTION_TYPE,
  type TransactionResolutionType,
} from "@/lib/constants";

/** Định dạng khoảng thời gian còn lại theo đơn vị ngày / giờ / phút. */
export function formatRemainingDuration(ms: number): string {
  const totalMinutes = Math.max(1, Math.ceil(ms / (60 * 1000)));
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) {
    return hours > 0 ? `${days} ngày ${hours} giờ` : `${days} ngày`;
  }
  if (hours > 0) {
    return minutes > 0 ? `${hours} giờ ${minutes} phút` : `${hours} giờ`;
  }
  return `${minutes} phút`;
}

export const RESOLUTION_LABELS: Record<TransactionResolutionType, string> = {
  [TRANSACTION_RESOLUTION_TYPE.MUTUAL_CONFIRMED]: "Hai bên cùng xác nhận",
  [TRANSACTION_RESOLUTION_TYPE.AUTO_COMPLETED]: "Tự động hoàn tất",
  [TRANSACTION_RESOLUTION_TYPE.USER_CANCELLED]: "Thành viên hủy",
  [TRANSACTION_RESOLUTION_TYPE.AUTO_CANCELLED]: "Tự động hủy",
  [TRANSACTION_RESOLUTION_TYPE.ADMIN_CANCELLED]: "Admin hủy",
  [TRANSACTION_RESOLUTION_TYPE.ADMIN_COMPLETED]: "Admin phân xử hoàn tất",
};
