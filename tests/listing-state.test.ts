import { describe, expect, it } from "vitest";
import {
  AUDIT_ACTION,
  LISTING_STATUS,
  REPORT_STATUS,
  TRANSACTION_RESOLUTION_TYPE,
  TRANSACTION_STATUS,
  USER_STATUS,
  isAuditAction,
  isTransactionResolutionType,
  isTransactionStatus,
} from "@/lib/constants";
import {
  assertExchangeOfferTransition,
  assertListingTransition,
  assertPurchaseRequestTransition,
  assertReportTransition,
  assertTransactionTransition,
  assertUserStatusTransition,
  canTransitionExchangeOffer,
  canTransitionListing,
  canTransitionPurchaseRequest,
  canTransitionReport,
  canTransitionTransaction,
  canTransitionUserStatus,
  isListingAvailableForDeal,
  isListingEditable,
  isListingPubliclyVisible,
  isTransactionOpenForParticipants,
  isTransactionReadyToComplete,
  isTransactionTerminal,
} from "@/lib/listing-state";

/**
 * TEST NỀN (do TV2 viết, TV8 mở rộng)
 * Kiểm tra quy tắc chuyển trạng thái - phần dễ bị phá nhất khi 8 người
 * cùng sửa code.
 */
describe("F02 / UC-F02-03 / US-F02-03-01 — Listing state machine", () => {
  it("TC-F02-03-01-01-1 [AC-F02-03-01-01]: Admin duyệt PENDING -> ACTIVE và sửa nội dung ACTIVE/HIDDEN -> PENDING", () => {
    expect(canTransitionListing(LISTING_STATUS.PENDING, LISTING_STATUS.ACTIVE)).toBe(true);
    expect(canTransitionListing(LISTING_STATUS.ACTIVE, LISTING_STATUS.PENDING)).toBe(true);
    expect(canTransitionListing(LISTING_STATUS.HIDDEN, LISTING_STATUS.PENDING)).toBe(true);
    expect(canTransitionListing(LISTING_STATUS.REJECTED, LISTING_STATUS.PENDING)).toBe(true);
  });

  it("TC-F02-03-01-01-1 [AC-F02-03-01-01]: Chỉ tin ACTIVE mới hiển thị công khai", () => {
    expect(isListingPubliclyVisible(LISTING_STATUS.ACTIVE)).toBe(true);
    expect(isListingPubliclyVisible(LISTING_STATUS.PENDING)).toBe(false);
    expect(isListingPubliclyVisible(LISTING_STATUS.HIDDEN)).toBe(false);
  });

  it("TC-F02-03-01-01-1 [AC-F02-03-01-01]: Không thể mua/trao đổi tin đang HIDDEN hoặc IN_TRANSACTION", () => {
    expect(isListingAvailableForDeal(LISTING_STATUS.ACTIVE)).toBe(true);
    expect(isListingAvailableForDeal(LISTING_STATUS.HIDDEN)).toBe(false);
    expect(isListingAvailableForDeal(LISTING_STATUS.IN_TRANSACTION)).toBe(false);
    expect(isListingAvailableForDeal(LISTING_STATUS.SOLD)).toBe(false);
  });

  it("TC-F02-03-01-01-1 [AC-F02-03-01-01]: SOLD và EXCHANGED là trạng thái cuối, không quay lại được", () => {
    expect(canTransitionListing(LISTING_STATUS.SOLD, LISTING_STATUS.ACTIVE)).toBe(false);
    expect(canTransitionListing(LISTING_STATUS.SOLD, LISTING_STATUS.PENDING)).toBe(false);
    expect(canTransitionListing(LISTING_STATUS.EXCHANGED, LISTING_STATUS.ACTIVE)).toBe(false);
    expect(() =>
      assertListingTransition(LISTING_STATUS.SOLD, LISTING_STATUS.ACTIVE),
    ).toThrow("không hợp lệ");
  });

  it("TC-F02-03-01-01-1 [AC-F02-03-01-01]: Hoàn tất giao dịch IN_TRANSACTION -> SOLD / EXCHANGED", () => {
    expect(
      canTransitionListing(LISTING_STATUS.IN_TRANSACTION, LISTING_STATUS.SOLD),
    ).toBe(true);
    expect(
      canTransitionListing(
        LISTING_STATUS.IN_TRANSACTION,
        LISTING_STATUS.EXCHANGED,
      ),
    ).toBe(true);
  });

  it("TC-F02-03-01-01-1 [AC-F02-03-01-01]: Hủy giao dịch đưa tin về ACTIVE", () => {
    expect(
      canTransitionListing(LISTING_STATUS.IN_TRANSACTION, LISTING_STATUS.ACTIVE),
    ).toBe(true);
  });

  it("TC-F02-03-01-01-1 [AC-F02-03-01-01]: Chặn sửa tin khi đang IN_TRANSACTION, SOLD hoặc EXCHANGED", () => {
    expect(isListingEditable(LISTING_STATUS.ACTIVE)).toBe(true);
    expect(isListingEditable(LISTING_STATUS.PENDING)).toBe(true);
    expect(isListingEditable(LISTING_STATUS.HIDDEN)).toBe(true);
    expect(isListingEditable(LISTING_STATUS.REJECTED)).toBe(true);
    expect(isListingEditable(LISTING_STATUS.IN_TRANSACTION)).toBe(false);
    expect(isListingEditable(LISTING_STATUS.SOLD)).toBe(false);
    expect(isListingEditable(LISTING_STATUS.EXCHANGED)).toBe(false);
  });
});

describe("F02 / UC-F02-03 / US-F02-03-01 — PurchaseRequest, ExchangeOffer & Transaction state machine", () => {
  it("TC-F02-03-01-02-1 [AC-F02-03-01-02]: PurchaseRequest chỉ xử lý được khi còn PENDING", () => {
    expect(canTransitionPurchaseRequest("PENDING", "ACCEPTED")).toBe(true);
    expect(canTransitionPurchaseRequest("PENDING", "CANCELLED")).toBe(true);
    expect(canTransitionPurchaseRequest("ACCEPTED", "REJECTED")).toBe(false);
    expect(() =>
      assertPurchaseRequestTransition("ACCEPTED", "REJECTED"),
    ).toThrow("không hợp lệ");
  });

  it("TC-F02-03-01-02-1 [AC-F02-03-01-02]: ExchangeOffer chỉ xử lý được khi còn PENDING", () => {
    expect(canTransitionExchangeOffer("PENDING", "ACCEPTED")).toBe(true);
    expect(canTransitionExchangeOffer("PENDING", "REJECTED")).toBe(true);
    expect(canTransitionExchangeOffer("PENDING", "CANCELLED")).toBe(true);
    expect(canTransitionExchangeOffer("CANCELLED", "ACCEPTED")).toBe(false);
    expect(() =>
      assertExchangeOfferTransition("CANCELLED", "ACCEPTED"),
    ).toThrow("không hợp lệ");
  });

  it("TC-F02-03-01-02-1 [AC-F02-03-01-02]: Transaction chỉ COMPLETED khi cả 2 bên xác nhận", () => {
    expect(isTransactionReadyToComplete({ buyerConfirmed: true, sellerConfirmed: true })).toBe(true);
    expect(isTransactionReadyToComplete({ buyerConfirmed: true, sellerConfirmed: false })).toBe(false);
  });

  it("TC-F02-03-01-02-1 [AC-F02-03-01-02]: Transaction COMPLETED là trạng thái cuối", () => {
    expect(canTransitionTransaction("COMPLETED", "CANCELLED")).toBe(false);
    expect(() => assertTransactionTransition("COMPLETED", "CANCELLED")).toThrow(
      "không hợp lệ",
    );
  });
});

describe("State Machine mở rộng — Report & UserStatus (TV2)", () => {
  it("Report chỉ chuyển từ PENDING sang RESOLVED hoặc DISMISSED", () => {
    expect(canTransitionReport(REPORT_STATUS.PENDING, REPORT_STATUS.RESOLVED)).toBe(true);
    expect(canTransitionReport(REPORT_STATUS.PENDING, REPORT_STATUS.DISMISSED)).toBe(true);
    expect(canTransitionReport(REPORT_STATUS.RESOLVED, REPORT_STATUS.PENDING)).toBe(false);
    expect(canTransitionReport(REPORT_STATUS.DISMISSED, REPORT_STATUS.RESOLVED)).toBe(false);
    expect(() =>
      assertReportTransition(REPORT_STATUS.RESOLVED, REPORT_STATUS.DISMISSED),
    ).toThrow("không hợp lệ");
  });

  it("User chỉ chuyển đổi 2 chiều ACTIVE <-> LOCKED, cấm chuyển trùng trạng thái", () => {
    expect(canTransitionUserStatus(USER_STATUS.ACTIVE, USER_STATUS.LOCKED)).toBe(true);
    expect(canTransitionUserStatus(USER_STATUS.LOCKED, USER_STATUS.ACTIVE)).toBe(true);
    expect(canTransitionUserStatus(USER_STATUS.ACTIVE, USER_STATUS.ACTIVE)).toBe(false);
    expect(canTransitionUserStatus(USER_STATUS.LOCKED, USER_STATUS.LOCKED)).toBe(false);
    expect(() =>
      assertUserStatusTransition(USER_STATUS.ACTIVE, USER_STATUS.ACTIVE),
    ).toThrow("không hợp lệ");
  });

  it("Transaction hỗ trợ DISPUTED đóng băng timer, phân xử ADMIN và resolutionType", () => {
    expect(isTransactionStatus(TRANSACTION_STATUS.DISPUTED)).toBe(true);
    expect(
      canTransitionTransaction(
        TRANSACTION_STATUS.IN_PROGRESS,
        TRANSACTION_STATUS.DISPUTED,
      ),
    ).toBe(true);
    expect(
      canTransitionTransaction(
        TRANSACTION_STATUS.DISPUTED,
        TRANSACTION_STATUS.COMPLETED,
      ),
    ).toBe(true);
    expect(
      canTransitionTransaction(
        TRANSACTION_STATUS.DISPUTED,
        TRANSACTION_STATUS.CANCELLED,
      ),
    ).toBe(true);

    // Không cho phép mở ngược DISPUTED -> IN_PROGRESS hoặc tạo tranh chấp sau khi đã đóng
    expect(
      canTransitionTransaction(
        TRANSACTION_STATUS.DISPUTED,
        TRANSACTION_STATUS.IN_PROGRESS,
      ),
    ).toBe(false);
    expect(
      canTransitionTransaction(
        TRANSACTION_STATUS.COMPLETED,
        TRANSACTION_STATUS.DISPUTED,
      ),
    ).toBe(false);
    expect(
      canTransitionTransaction(
        TRANSACTION_STATUS.CANCELLED,
        TRANSACTION_STATUS.DISPUTED,
      ),
    ).toBe(false);
    expect(() =>
      assertTransactionTransition(
        TRANSACTION_STATUS.DISPUTED,
        TRANSACTION_STATUS.IN_PROGRESS,
      ),
    ).toThrow("không hợp lệ");

    expect(isTransactionOpenForParticipants(TRANSACTION_STATUS.IN_PROGRESS)).toBe(true);
    expect(isTransactionOpenForParticipants(TRANSACTION_STATUS.DISPUTED)).toBe(false);
    expect(isTransactionOpenForParticipants(TRANSACTION_STATUS.COMPLETED)).toBe(false);
    expect(isTransactionOpenForParticipants(TRANSACTION_STATUS.CANCELLED)).toBe(false);

    expect(isTransactionTerminal(TRANSACTION_STATUS.COMPLETED)).toBe(true);
    expect(isTransactionTerminal(TRANSACTION_STATUS.CANCELLED)).toBe(true);
    expect(isTransactionTerminal(TRANSACTION_STATUS.DISPUTED)).toBe(false);
    expect(isTransactionTerminal(TRANSACTION_STATUS.IN_PROGRESS)).toBe(false);

    expect(
      isTransactionResolutionType(TRANSACTION_RESOLUTION_TYPE.MUTUAL_CONFIRMED),
    ).toBe(true);
    expect(
      isTransactionResolutionType(TRANSACTION_RESOLUTION_TYPE.ADMIN_COMPLETED),
    ).toBe(true);
    expect(isTransactionResolutionType("UNKNOWN_RESOLUTION")).toBe(false);
    expect(isAuditAction(AUDIT_ACTION.COMPLETE_TRANSACTION)).toBe(true);
  });
});
