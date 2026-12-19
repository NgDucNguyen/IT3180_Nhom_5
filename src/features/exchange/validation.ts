import type { ApiErrorCode } from "@/lib/api-response";
import type { ListingStatus } from "@/lib/constants";
import { isListingAvailableForDeal } from "@/lib/listing-state";

// Quy tắc riêng của phân hệ TV7, không bổ sung enum hoặc thay schema chung.
export const MAX_PENDING_OFFERS_PER_LISTING = 5;
export const EXCHANGE_PENDING_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const EXCHANGE_MAX_CASH_TOP_UP = 2_147_483_647;
export const EXCHANGE_MESSAGE_MAX_LENGTH = 500;

export interface ExchangeOfferChanges {
  cashTopUp?: number;
  message?: string | null;
}

/** Chỉ cho chỉnh nội dung thỏa thuận; không thay máy hoặc danh tính hai bên. */
export function validateExchangeOfferChanges(input: unknown):
  | { valid: true; data: ExchangeOfferChanges }
  | { valid: false; message: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { valid: false, message: "Dữ liệu chỉnh sửa không hợp lệ." };
  }
  const fields = Object.keys(input);
  if (!fields.length || fields.some((key) => key !== "cashTopUp" && key !== "message")) {
    return { valid: false, message: "Chỉ được chỉnh tiền bù hoặc lời nhắn của đề nghị." };
  }
  const record = input as Record<string, unknown>;
  const data: ExchangeOfferChanges = {};
  if (Object.hasOwn(record, "cashTopUp")) {
    if (typeof record.cashTopUp !== "number" || !Number.isInteger(record.cashTopUp)
      || record.cashTopUp < 0 || record.cashTopUp > EXCHANGE_MAX_CASH_TOP_UP) {
      return { valid: false, message: "Tiền bù phải là số nguyên từ 0 đến 2.147.483.647 VND." };
    }
    data.cashTopUp = record.cashTopUp;
  }
  if (Object.hasOwn(record, "message")) {
    if (record.message !== null && typeof record.message !== "string") {
      return { valid: false, message: "Lời nhắn phải là văn bản hoặc để trống." };
    }
    const message = typeof record.message === "string" ? record.message.trim() : "";
    if (message.length > EXCHANGE_MESSAGE_MAX_LENGTH) {
      return { valid: false, message: "Lời nhắn tối đa 500 ký tự." };
    }
    data.message = message || null;
  }
  return { valid: true, data };
}

export interface ExchangeListing {
  id: string;
  sellerId: string;
  status: ListingStatus;
  allowExchange: boolean;
}

export interface CreateExchangeOfferInput {
  proposerId: string;
  targetListing: ExchangeListing;
  offeredListing: ExchangeListing;
  cashTopUp: number;
  hasPendingOffer: boolean;
}

export type ExchangeValidationResult =
  | { valid: true }
  | {
      valid: false;
      code: ApiErrorCode;
      message: string;
    };

/**
 * Kiểm tra điều kiện gửi đề nghị trên dữ liệu đã đọc từ backend.
 * hasPendingOffer ứng với cặp thiết bị ở cả hai chiều X/Y và Y/X.
 * Hàm không truy cập DB hoặc thay đổi dữ liệu đầu vào.
 */
export function validateCreateExchangeOffer(
  input: CreateExchangeOfferInput,
): ExchangeValidationResult {
  const {
    proposerId,
    targetListing,
    offeredListing,
    cashTopUp,
    hasPendingOffer,
  } = input;

  if (targetListing.id === offeredListing.id) {
    return {
      valid: false,
      code: "VALIDATION_ERROR",
      message: "Hai thiết bị trao đổi phải là hai tin đăng khác nhau.",
    };
  }

  if (targetListing.sellerId === proposerId) {
    return {
      valid: false,
      code: "FORBIDDEN",
      message: "Không được đề nghị trao đổi tin đăng của chính mình.",
    };
  }

  if (offeredListing.sellerId !== proposerId) {
    return {
      valid: false,
      code: "FORBIDDEN",
      message: "Thiết bị đem trao đổi phải thuộc sở hữu của bạn.",
    };
  }

  if (
    !isListingAvailableForDeal(targetListing.status) ||
    !isListingAvailableForDeal(offeredListing.status)
  ) {
    return {
      valid: false,
      code: "CONFLICT",
      message: "Cả hai thiết bị phải đang ở trạng thái hoạt động.",
    };
  }

  if (!targetListing.allowExchange) {
    return {
      valid: false,
      code: "CONFLICT",
      message: "Tin đăng mục tiêu không nhận trao đổi.",
    };
  }

  // Tiền bù phải nằm trong miền số nguyên có dấu 32 bit của Prisma Int.
  if (
    !Number.isInteger(cashTopUp) ||
    cashTopUp < 0 ||
    cashTopUp > 2_147_483_647
  ) {
    return {
      valid: false,
      code: "VALIDATION_ERROR",
      message: "Tiền bù phải là số nguyên từ 0 đến 2.147.483.647 VND.",
    };
  }

  if (hasPendingOffer) {
    return {
      valid: false,
      code: "CONFLICT",
      message: "Đã có đề nghị đang chờ xử lý cho cặp thiết bị này.",
    };
  }

  return { valid: true };
}
