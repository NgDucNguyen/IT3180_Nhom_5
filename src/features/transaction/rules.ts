import type { ApiErrorCode } from "@/lib/api-response";
import {
  LISTING_STATUS,
  PURCHASE_REQUEST_STATUS,
  TRANSACTION_STATUS,
  TRANSACTION_TIMEOUT_MS,
  TRANSACTION_TYPE,
  type ListingStatus,
  type PurchaseRequestStatus,
  type TransactionStatus,
  type TransactionType,
} from "@/lib/constants";
import {
  canTransitionListing,
  canTransitionPurchaseRequest,
  isTransactionOpenForParticipants,
  isTransactionReadyToComplete,
} from "@/lib/listing-state";

// Kết quả kiểm tra: hợp lệ, hoặc bị từ chối kèm mã lỗi chuẩn của dự án
export type RuleResult =
  | { ok: true }
  | { ok: false; code: ApiErrorCode; status: number; message: string };

const allowed: RuleResult = { ok: true };

function deny(code: ApiErrorCode, status: number, message: string): RuleResult {
  return { ok: false, code, status, message };
}

/** UC-TXN-01: người bán có được chấp nhận yêu cầu mua này không? */
export function checkAcceptPurchaseRequest(params: {
  actorId: string;
  listingSellerId: string;
  requestStatus: PurchaseRequestStatus;
  listingStatus: ListingStatus;
}): RuleResult {
  // Quy tắc 1: chỉ chủ tin được chấp nhận
  if (params.actorId !== params.listingSellerId) {
    return deny("FORBIDDEN", 403, "Bạn không phải chủ tin đăng của yêu cầu này");
  }
  // Quy tắc 2: chỉ request PENDING
  if (
    !canTransitionPurchaseRequest(
      params.requestStatus,
      PURCHASE_REQUEST_STATUS.ACCEPTED,
    )
  ) {
    return deny("CONFLICT", 409, "Yêu cầu mua không còn ở trạng thái PENDING");
  }
  // Quy tắc 3 và 13: chỉ listing ACTIVE mới khóa được
  if (!canTransitionListing(params.listingStatus, LISTING_STATUS.IN_TRANSACTION)) {
    return deny("CONFLICT", 409, "Tin đăng không còn ở trạng thái ACTIVE");
  }
  return allowed;
}

/** UC-TXN-02: người bán có được từ chối yêu cầu mua này không? */
export function checkRejectPurchaseRequest(params: {
  actorId: string;
  listingSellerId: string;
  requestStatus: PurchaseRequestStatus;
}): RuleResult {
  if (params.actorId !== params.listingSellerId) {
    return deny("FORBIDDEN", 403, "Bạn không phải chủ tin đăng của yêu cầu này");
  }
  if (
    !canTransitionPurchaseRequest(
      params.requestStatus,
      PURCHASE_REQUEST_STATUS.REJECTED,
    )
  ) {
    return deny("CONFLICT", 409, "Yêu cầu mua không còn ở trạng thái PENDING");
  }
  return allowed;
}

/** UC-TXN-04 và UC-TXN-05: người gọi có được xác nhận / hủy giao dịch này không? */
export function checkCanActOnTransaction(params: {
  actorId: string;
  buyerId: string;
  sellerId: string;
  status: TransactionStatus;
  type: TransactionType;
}): RuleResult {
  // Quy tắc 9: chỉ buyer hoặc seller
  if (params.actorId !== params.buyerId && params.actorId !== params.sellerId) {
    return deny("FORBIDDEN", 403, "Bạn không thuộc giao dịch này");
  }
  if (!isTransactionOpenForParticipants(params.status)) {
    return deny(
      "CONFLICT",
      409,
      params.status === TRANSACTION_STATUS.DISPUTED
        ? "Giao dịch đang tranh chấp; bạn không thể thao tác cho tới khi Admin phân xử."
        : "Giao dịch không còn ở trạng thái IN_PROGRESS.",
    );
  }
  return allowed;
}

/** Lý do báo tranh chấp bắt buộc và giới hạn 500 ký tự. */
export function checkDisputeReason(reason: unknown): RuleResult {
  if (typeof reason !== "string" || reason.trim().length === 0) {
    return deny("VALIDATION_ERROR", 400, "Vui lòng nhập lý do báo tranh chấp.");
  }
  if (reason.trim().length > 500) {
    return deny("VALIDATION_ERROR", 400, "Lý do tối đa 500 ký tự.");
  }
  return allowed;
}

/** Tính cờ xác nhận mới: chỉ bật cờ của người gọi, không đụng cờ của bên kia */
export function applyConfirmation(params: {
  actorId: string;
  buyerId: string;
  sellerId: string;
  buyerConfirmed: boolean;
  sellerConfirmed: boolean;
}): { buyerConfirmed: boolean; sellerConfirmed: boolean; isReady: boolean } {
  const buyerConfirmed =
    params.buyerConfirmed || params.actorId === params.buyerId;
  const sellerConfirmed =
    params.sellerConfirmed || params.actorId === params.sellerId;
  return {
    buyerConfirmed,
    sellerConfirmed,
    // Quy tắc 6: đủ 2 cờ mới COMPLETED
    isReady: isTransactionReadyToComplete({ buyerConfirmed, sellerConfirmed }),
  };
}

/** Quy tắc 10: người gọi đã xác nhận trước đó chưa (để trả 200 idempotent)? */
export function hasAlreadyConfirmed(params: {
  actorId: string;
  buyerId: string;
  buyerConfirmed: boolean;
  sellerConfirmed: boolean;
}): boolean {
  return params.actorId === params.buyerId
    ? params.buyerConfirmed
    : params.sellerConfirmed;
}

/** Quy tắc 7 và 11: trạng thái listing khi giao dịch hoàn tất */
export function getListingStatusOnComplete(type: TransactionType): ListingStatus {
  return type === TRANSACTION_TYPE.EXCHANGE
    ? LISTING_STATUS.EXCHANGED
    : LISTING_STATUS.SOLD;
}

export type TransactionDeadlineEvaluation =
  | { action: "CLOSED" }
  | { action: "WAIT_BOTH"; deadline: Date; remainingMs: number }
  | { action: "AUTO_CANCEL"; deadline: Date }
  | { action: "WAIT_PARTNER"; deadline: Date; remainingMs: number }
  | { action: "AUTO_COMPLETE"; deadline: Date };

/**
 * Đánh giá thời hạn xử lý tự động cho giao dịch đang IN_PROGRESS:
 * - Chưa bên nào xác nhận: tự hủy sau 7 ngày kể từ `createdAt`.
 * - 1 bên đã xác nhận: tự hoàn tất sau 72 giờ kể từ `firstConfirmedAt` (fallback `createdAt`).
 */
export function evaluateTransactionDeadline(
  params: {
    status: string;
    buyerConfirmed: boolean;
    sellerConfirmed: boolean;
    createdAt: Date | string;
    firstConfirmedAt?: Date | string | null;
  },
  now: Date = new Date(),
): TransactionDeadlineEvaluation {
  if (params.status !== TRANSACTION_STATUS.IN_PROGRESS) {
    return { action: "CLOSED" };
  }

  const nowMs = now.getTime();
  const createdMs = new Date(params.createdAt).getTime();

  // Trường hợp 1: Chưa ai xác nhận -> tự động hủy sau 7 ngày
  if (!params.buyerConfirmed && !params.sellerConfirmed) {
    const deadlineMs = createdMs + TRANSACTION_TIMEOUT_MS.UNCONFIRMED_AUTO_CANCEL;
    if (nowMs >= deadlineMs) {
      return { action: "AUTO_CANCEL", deadline: new Date(deadlineMs) };
    }
    return {
      action: "WAIT_BOTH",
      deadline: new Date(deadlineMs),
      remainingMs: deadlineMs - nowMs,
    };
  }

  // Trường hợp 2: Đã có đúng 1 bên xác nhận -> tự động hoàn tất sau 72 giờ
  if (params.buyerConfirmed !== params.sellerConfirmed) {
    const baseMs = params.firstConfirmedAt
      ? new Date(params.firstConfirmedAt).getTime()
      : createdMs;
    const deadlineMs = baseMs + TRANSACTION_TIMEOUT_MS.SINGLE_CONFIRMED_AUTO_COMPLETE;
    if (nowMs >= deadlineMs) {
      return { action: "AUTO_COMPLETE", deadline: new Date(deadlineMs) };
    }
    return {
      action: "WAIT_PARTNER",
      deadline: new Date(deadlineMs),
      remainingMs: deadlineMs - nowMs,
    };
  }

  return { action: "CLOSED" };
}