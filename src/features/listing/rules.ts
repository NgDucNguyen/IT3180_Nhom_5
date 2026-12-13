import { LISTING_STATUS, type ListingStatus } from "@/lib/constants";

/** Xóa vật lý không phải một trạng thái mới của Listing. */
export function isListingDeletable(status: ListingStatus): boolean {
  return status === LISTING_STATUS.PENDING || status === LISTING_STATUS.HIDDEN || status === LISTING_STATUS.REJECTED;
}
