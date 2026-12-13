export const PURCHASE_REQUEST_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const PURCHASE_NOTIFICATION_WINDOW_MS = 60 * 1000;

/** Giá 0 dùng giá niêm yết; giá thấp vẫn được thương lượng sau cảnh báo rõ trên form. */
export function isLowPurchaseOffer(offeredPrice: number, listedPrice: number): boolean {
  return offeredPrice > 0 && offeredPrice < listedPrice * 0.1;
}
