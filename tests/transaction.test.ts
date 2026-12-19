import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { GET as getTransactions } from "@/app/api/transactions/route";
import {
  AUDIT_ACTION,
  AUDIT_TARGET_TYPE,
  EXCHANGE_OFFER_STATUS,
  LISTING_STATUS,
  NOTIFICATION_TYPE,
  PURCHASE_REQUEST_STATUS,
  TRANSACTION_RESOLUTION_TYPE,
  TRANSACTION_STATUS,
  TRANSACTION_TIMEOUT_MS,
  TRANSACTION_TYPE,
  type TransactionStatus,
  type TransactionType,
} from "@/lib/constants";
import {
  applyConfirmation,
  checkAcceptPurchaseRequest,
  checkCanActOnTransaction,
  checkDisputeReason,
  checkRejectPurchaseRequest,
  evaluateTransactionDeadline,
  getListingStatusOnComplete,
  hasAlreadyConfirmed,
} from "@/features/transaction/rules";
import {
  acceptPurchaseRequest,
  cancelTransaction,
  cancelTransactionByAdmin,
  confirmTransaction,
  completeTransactionByAdmin,
  disputeTransaction,
  listUserTransactions,
  reconcileExpiredTransactions,
  rejectPurchaseRequest,
  remindTransactionPartner,
} from "@/features/transaction/service";

vi.mock("@/lib/auth", () => ({
  requireUser: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(requireUser).mockResolvedValue({
    id: "buyer-1",
    role: "USER",
  } as never);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Transaction rules (TV6)", () => {
  describe("checkAcceptPurchaseRequest", () => {
    const base = {
      actorId: "seller-1",
      listingSellerId: "seller-1",
      requestStatus: PURCHASE_REQUEST_STATUS.PENDING,
      listingStatus: LISTING_STATUS.ACTIVE,
    };

    it("TC-F06-01-01-01-1 [AC-F06-01-01-01]: chấp nhận request PENDING trên listing ACTIVE", () => {
      expect(checkAcceptPurchaseRequest(base)).toEqual({ ok: true });
    });

    it("TC-F06-01-01-02-2 [AC-F06-01-01-02]: từ chối người không phải chủ tin", () => {
      expect(
        checkAcceptPurchaseRequest({ ...base, actorId: "other" }),
      ).toMatchObject({ ok: false, code: "FORBIDDEN", status: 403 });
    });

    it("TC-F06-01-01-02-3 [AC-F06-01-01-02]: từ chối request không còn PENDING", () => {
      expect(
        checkAcceptPurchaseRequest({
          ...base,
          requestStatus: PURCHASE_REQUEST_STATUS.CANCELLED,
        }),
      ).toMatchObject({ ok: false, code: "CONFLICT", status: 409 });
    });

    it("TC-F06-01-01-02-1 [AC-F06-01-01-02]: từ chối listing đã IN_TRANSACTION", () => {
      expect(
        checkAcceptPurchaseRequest({
          ...base,
          listingStatus: LISTING_STATUS.IN_TRANSACTION,
        }),
      ).toMatchObject({ ok: false, code: "CONFLICT", status: 409 });
    });
  });

  describe("checkRejectPurchaseRequest", () => {
    it("TC-F06-02-01-01-1 [AC-F06-02-01-01]: cho phép chủ tin từ chối request PENDING", () => {
      expect(
        checkRejectPurchaseRequest({
          actorId: "seller-1",
          listingSellerId: "seller-1",
          requestStatus: PURCHASE_REQUEST_STATUS.PENDING,
        }),
      ).toEqual({ ok: true });
    });

    it("TC-F06-02-01-02-1 [AC-F06-02-01-02]: từ chối request đã ACCEPTED", () => {
      expect(
        checkRejectPurchaseRequest({
          actorId: "seller-1",
          listingSellerId: "seller-1",
          requestStatus: PURCHASE_REQUEST_STATUS.ACCEPTED,
        }),
      ).toMatchObject({ ok: false, code: "CONFLICT", status: 409 });
    });
  });

  describe("checkCanActOnTransaction", () => {
    const base = {
      actorId: "buyer-1",
      buyerId: "buyer-1",
      sellerId: "seller-1",
      status: TRANSACTION_STATUS.IN_PROGRESS,
      type: TRANSACTION_TYPE.PURCHASE,
    };

    it("TC-F06-03-01-01-8 [AC-F06-03-01-01]: cho phép buyer trên giao dịch PURCHASE đang tiến hành", () => {
      expect(checkCanActOnTransaction(base)).toEqual({ ok: true });
    });

    it("TC-F06-03-01-02-1 [AC-F06-03-01-02]: từ chối người ngoài giao dịch", () => {
      expect(
        checkCanActOnTransaction({ ...base, actorId: "stranger" }),
      ).toMatchObject({ ok: false, code: "FORBIDDEN", status: 403 });
    });

    it("TC-F06-03-01-02-2 [AC-F06-03-01-02]: từ chối xác nhận giao dịch đã hoàn tất", () => {
      expect(
        checkCanActOnTransaction({
          ...base,
          status: TRANSACTION_STATUS.COMPLETED,
        }),
      ).toMatchObject({ ok: false, code: "CONFLICT", status: 409 });
    });

    it("TC-F06-03-03-01-2 [AC-F06-03-03-01]: cho phép xác nhận giao dịch EXCHANGE đang tiến hành", () => {
      expect(
        checkCanActOnTransaction({
          ...base,
          type: TRANSACTION_TYPE.EXCHANGE,
        }),
      ).toEqual({ ok: true });
    });

    it("chặn mọi thao tác của buyer và seller trên giao dịch DISPUTED", () => {
      for (const actorId of ["buyer-1", "seller-1"]) {
        expect(
          checkCanActOnTransaction({
            ...base,
            actorId,
            status: TRANSACTION_STATUS.DISPUTED,
          }),
        ).toMatchObject({ ok: false, code: "CONFLICT", status: 409 });
      }
    });
  });

  describe("checkDisputeReason", () => {
    it("yêu cầu lý do không rỗng và giới hạn độ dài 500 ký tự", () => {
      expect(checkDisputeReason("   ")).toMatchObject({
        ok: false,
        code: "VALIDATION_ERROR",
      });
      expect(checkDisputeReason("Thiết bị chưa được bàn giao")).toEqual({
        ok: true,
      });
      expect(checkDisputeReason("x".repeat(501))).toMatchObject({
        ok: false,
        code: "VALIDATION_ERROR",
      });
    });
  });

  describe("applyConfirmation", () => {
    const ids = { buyerId: "buyer-1", sellerId: "seller-1" };

    it("TC-F06-03-01-01-2 [AC-F06-03-01-01]: chỉ bật cờ xác nhận của người mua", () => {
      expect(
        applyConfirmation({
          ...ids,
          actorId: "buyer-1",
          buyerConfirmed: false,
          sellerConfirmed: false,
        }),
      ).toEqual({ buyerConfirmed: true, sellerConfirmed: false, isReady: false });
    });

    it("TC-F06-03-01-01-3 [AC-F06-03-01-01]: hoàn tất khi bên kia đã xác nhận trước", () => {
      expect(
        applyConfirmation({
          ...ids,
          actorId: "seller-1",
          buyerConfirmed: true,
          sellerConfirmed: false,
        }),
      ).toEqual({ buyerConfirmed: true, sellerConfirmed: true, isReady: true });
    });

    it("TC-F06-03-01-01-4 [AC-F06-03-01-01]: xác nhận lặp giữ nguyên cờ đã có", () => {
      expect(
        applyConfirmation({
          ...ids,
          actorId: "buyer-1",
          buyerConfirmed: true,
          sellerConfirmed: false,
        }),
      ).toEqual({ buyerConfirmed: true, sellerConfirmed: false, isReady: false });
    });
  });

  describe("hasAlreadyConfirmed", () => {
    it("TC-F06-03-01-01-5 [AC-F06-03-01-01]: nhận biết người mua đã xác nhận", () => {
      expect(
        hasAlreadyConfirmed({
          actorId: "buyer-1",
          buyerId: "buyer-1",
          buyerConfirmed: true,
          sellerConfirmed: false,
        }),
      ).toBe(true);
    });

    it("TC-F06-03-01-01-6 [AC-F06-03-01-01]: nhận biết người bán chưa xác nhận", () => {
      expect(
        hasAlreadyConfirmed({
          actorId: "seller-1",
          buyerId: "buyer-1",
          buyerConfirmed: true,
          sellerConfirmed: false,
        }),
      ).toBe(false);
    });
  });

  describe("getListingStatusOnComplete", () => {
    it("TC-F06-03-01-01-7 [AC-F06-03-01-01]: hoàn tất PURCHASE chuyển listing sang SOLD", () => {
      expect(getListingStatusOnComplete(TRANSACTION_TYPE.PURCHASE)).toBe(
        LISTING_STATUS.SOLD,
      );
    });

    it("TC-F06-03-03-01-3 [AC-F06-03-03-01]: hoàn tất EXCHANGE chuyển listing sang EXCHANGED", () => {
      expect(getListingStatusOnComplete(TRANSACTION_TYPE.EXCHANGE)).toBe(
        LISTING_STATUS.EXCHANGED,
      );
    });
  });
});

describe("Transaction service cho giao dịch EXCHANGE", () => {
  beforeEach(() => {
    vi.spyOn(prisma.notification, "create").mockResolvedValue({
      id: "notification-1",
    } as never);
    vi.spyOn(prisma.notification, "createMany").mockResolvedValue({ count: 2 });
  });

  const exchangeTransaction = {
    id: "transaction-exchange",
    type: TRANSACTION_TYPE.EXCHANGE,
    listingId: "listing-x",
    secondaryListingId: "listing-y",
    buyerId: "buyer-1",
    sellerId: "seller-1",
    status: TRANSACTION_STATUS.IN_PROGRESS,
    buyerConfirmed: true,
    sellerConfirmed: false,
    listing: { id: "listing-x", status: LISTING_STATUS.IN_TRANSACTION },
    secondaryListing: { id: "listing-y", status: LISTING_STATUS.IN_TRANSACTION },
  };
  const purchaseTransaction = {
    ...exchangeTransaction,
    type: TRANSACTION_TYPE.PURCHASE,
    secondaryListingId: null,
    buyerConfirmed: true,
    secondaryListing: null,
  };

  it("TC-F06-03-03-01-1 [AC-F06-03-03-01]: hoàn tất EXCHANGE và chuyển đồng thời cả hai listing sang EXCHANGED", async () => {
    const listingUpdate = vi
      .spyOn(prisma.listing, "updateMany")
      .mockResolvedValue({ count: 1 });
    const transactionUpdate = vi
      .spyOn(prisma.transaction, "updateMany")
      .mockResolvedValueOnce({ count: 0 })
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 1 });
    vi
      .spyOn(prisma.transaction, "findUnique")
      .mockResolvedValueOnce(exchangeTransaction as never)
      .mockResolvedValueOnce(
        { ...exchangeTransaction, sellerConfirmed: true } as never,
      )
      .mockResolvedValueOnce(
        {
          ...exchangeTransaction,
          sellerConfirmed: true,
          status: TRANSACTION_STATUS.COMPLETED,
          completedAt: new Date(),
        } as never,
      );
    const prismaTransaction = vi
      .spyOn(prisma, "$transaction")
      .mockImplementation(async (callback) => callback(prisma));

    await confirmTransaction("seller-1", exchangeTransaction.id);

    expect(prismaTransaction).toHaveBeenCalledOnce();
    expect(transactionUpdate).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: {
          id: exchangeTransaction.id,
          buyerId: "seller-1",
          status: TRANSACTION_STATUS.IN_PROGRESS,
          buyerConfirmed: false,
        },
        data: { buyerConfirmed: true },
      }),
    );
    expect(transactionUpdate).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: {
          id: exchangeTransaction.id,
          sellerId: "seller-1",
          status: TRANSACTION_STATUS.IN_PROGRESS,
          sellerConfirmed: false,
        },
        data: { sellerConfirmed: true },
      }),
    );
    expect(listingUpdate).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: {
          id: "listing-x",
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        data: { status: LISTING_STATUS.EXCHANGED },
      }),
    );
    expect(listingUpdate).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: {
          id: "listing-y",
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        data: { status: LISTING_STATUS.EXCHANGED },
      }),
    );
    expect(transactionUpdate).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        where: {
          id: exchangeTransaction.id,
          status: TRANSACTION_STATUS.IN_PROGRESS,
          buyerConfirmed: true,
          sellerConfirmed: true,
        },
        data: expect.objectContaining({
          status: TRANSACTION_STATUS.COMPLETED,
          completedAt: expect.any(Date),
          resolutionType: TRANSACTION_RESOLUTION_TYPE.MUTUAL_CONFIRMED,
        }),
      }),
    );
  });

  it("TC-F06-03-03-02-1 [AC-F06-03-03-02]: hủy EXCHANGE và mở khóa đồng thời cả hai listing về ACTIVE", async () => {
    const listingUpdate = vi
      .spyOn(prisma.listing, "updateMany")
      .mockResolvedValue({ count: 1 });
    const transactionUpdate = vi
      .spyOn(prisma.transaction, "updateMany")
      .mockResolvedValue({ count: 1 });
    vi
      .spyOn(prisma.transaction, "findUnique")
      .mockResolvedValueOnce(
        exchangeTransaction as never,
      )
      .mockResolvedValueOnce(
        {
          ...exchangeTransaction,
          status: TRANSACTION_STATUS.CANCELLED,
        } as never,
      );
    const prismaTransaction = vi
      .spyOn(prisma, "$transaction")
      .mockImplementation(async (callback) => callback(prisma));

    await cancelTransaction("buyer-1", exchangeTransaction.id);

    expect(prismaTransaction).toHaveBeenCalledOnce();
    expect(transactionUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: exchangeTransaction.id,
          status: TRANSACTION_STATUS.IN_PROGRESS,
          buyerConfirmed: exchangeTransaction.buyerConfirmed,
          sellerConfirmed: exchangeTransaction.sellerConfirmed,
          OR: [{ buyerId: "buyer-1" }, { sellerId: "buyer-1" }],
        },
        data: expect.objectContaining({
          status: TRANSACTION_STATUS.CANCELLED,
          resolutionType: TRANSACTION_RESOLUTION_TYPE.USER_CANCELLED,
        }),
      }),
    );
    expect(listingUpdate).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: {
          id: "listing-x",
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        data: { status: LISTING_STATUS.ACTIVE },
      }),
    );
    expect(listingUpdate).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: {
          id: "listing-y",
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        data: { status: LISTING_STATUS.ACTIVE },
      }),
    );
  });

  it("TC-F06-03-01-01-1 [AC-F06-03-01-01]: buyer và seller xác nhận PURCHASE để hoàn tất và chuyển listing sang SOLD", async () => {
    const listingUpdate = vi
      .spyOn(prisma.listing, "updateMany")
      .mockResolvedValue({ count: 1 });
    const transactionUpdate = vi
      .spyOn(prisma.transaction, "updateMany")
      .mockResolvedValueOnce({ count: 0 })
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 1 });
    vi
      .spyOn(prisma.transaction, "findUnique")
      .mockResolvedValueOnce(purchaseTransaction as never)
      .mockResolvedValueOnce(
        { ...purchaseTransaction, sellerConfirmed: true } as never,
      )
      .mockResolvedValueOnce(
        {
          ...purchaseTransaction,
          sellerConfirmed: true,
          status: TRANSACTION_STATUS.COMPLETED,
          completedAt: new Date(),
        } as never,
      );
    vi
      .spyOn(prisma, "$transaction")
      .mockImplementation(async (callback) => callback(prisma));

    await confirmTransaction("seller-1", purchaseTransaction.id);

    expect(listingUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "listing-x",
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        data: { status: LISTING_STATUS.SOLD },
      }),
    );
    expect(transactionUpdate).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        where: {
          id: purchaseTransaction.id,
          status: TRANSACTION_STATUS.IN_PROGRESS,
          buyerConfirmed: true,
          sellerConfirmed: true,
        },
        data: expect.objectContaining({
          status: TRANSACTION_STATUS.COMPLETED,
          completedAt: expect.any(Date),
        }),
      }),
    );
  });

  it("TC-F06-03-01-01-5 [AC-F06-03-01-01]: xác nhận lặp giữ nguyên trạng thái hiện tại", async () => {
    const listingUpdate = vi
      .spyOn(prisma.listing, "updateMany")
      .mockResolvedValue({ count: 1 });
    const transactionUpdate = vi
      .spyOn(prisma.transaction, "updateMany")
      .mockResolvedValue({ count: 0 });
    vi.spyOn(prisma.transaction, "findUnique").mockResolvedValue(
      purchaseTransaction as never,
    );
    vi
      .spyOn(prisma, "$transaction")
      .mockImplementation(async (callback) => callback(prisma));

    await expect(
      confirmTransaction("buyer-1", purchaseTransaction.id),
    ).resolves.toEqual(purchaseTransaction);

    expect(transactionUpdate).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: {
          id: purchaseTransaction.id,
          buyerId: "buyer-1",
          status: TRANSACTION_STATUS.IN_PROGRESS,
          buyerConfirmed: false,
        },
        data: { buyerConfirmed: true },
      }),
    );
    expect(transactionUpdate).toHaveBeenCalledTimes(2);
    expect(listingUpdate).not.toHaveBeenCalled();
  });

  it("TC-F06-03-02-01-1 [AC-F06-03-02-01]: hủy PURCHASE đang IN_PROGRESS và mở listing lại ACTIVE", async () => {
    const listingUpdate = vi
      .spyOn(prisma.listing, "updateMany")
      .mockResolvedValue({ count: 1 });
    const transactionUpdate = vi
      .spyOn(prisma.transaction, "updateMany")
      .mockResolvedValue({ count: 1 });
    vi
      .spyOn(prisma.transaction, "findUnique")
      .mockResolvedValueOnce(
        purchaseTransaction as never,
      )
      .mockResolvedValueOnce(
        {
          ...purchaseTransaction,
          status: TRANSACTION_STATUS.CANCELLED,
        } as never,
      );
    vi
      .spyOn(prisma, "$transaction")
      .mockImplementation(async (callback) => callback(prisma));

    await cancelTransaction("buyer-1", purchaseTransaction.id);

    expect(listingUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "listing-x",
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        data: { status: LISTING_STATUS.ACTIVE },
      }),
    );
    expect(transactionUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: purchaseTransaction.id,
          status: TRANSACTION_STATUS.IN_PROGRESS,
          buyerConfirmed: purchaseTransaction.buyerConfirmed,
          sellerConfirmed: purchaseTransaction.sellerConfirmed,
          OR: [{ buyerId: "buyer-1" }, { sellerId: "buyer-1" }],
        },
        data: expect.objectContaining({
          status: TRANSACTION_STATUS.CANCELLED,
          resolutionType: TRANSACTION_RESOLUTION_TYPE.USER_CANCELLED,
        }),
      }),
    );
  });

  it("TC-F06-03-02-02-1 [AC-F06-03-02-02]: từ chối người ngoài giao dịch khi hủy PURCHASE", async () => {
    const listingUpdate = vi
      .spyOn(prisma.listing, "updateMany")
      .mockResolvedValue({ count: 1 });
    const transactionUpdate = vi
      .spyOn(prisma.transaction, "updateMany")
      .mockResolvedValue({ count: 0 });
    vi.spyOn(prisma.transaction, "findUnique").mockResolvedValue(
      purchaseTransaction as never,
    );
    vi
      .spyOn(prisma, "$transaction")
      .mockImplementation(async (callback) => callback(prisma));

    await expect(
      cancelTransaction("stranger", purchaseTransaction.id),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
    expect(listingUpdate).not.toHaveBeenCalled();
    expect(transactionUpdate).not.toHaveBeenCalled();
  });
});

describe("Sprint 3 — thông báo và lọc giao dịch (TV6)", () => {
  const purchaseRequest = {
    id: "request-1",
    listingId: "listing-x",
    buyerId: "buyer-1",
    status: PURCHASE_REQUEST_STATUS.PENDING,
    listing: {
      id: "listing-x",
      sellerId: "seller-1",
      status: LISTING_STATUS.ACTIVE,
      title: "Laptop demo",
    },
    transaction: null,
  };
  const purchase = {
    id: "transaction-1",
    type: TRANSACTION_TYPE.PURCHASE,
    listingId: "listing-x",
    secondaryListingId: null,
    buyerId: "buyer-1",
    sellerId: "seller-1",
    purchaseRequestId: "request-1",
    exchangeOfferId: null,
    buyerConfirmed: false,
    sellerConfirmed: false,
    status: TRANSACTION_STATUS.IN_PROGRESS,
    completedAt: null,
    createdAt: new Date(),
    listing: {
      id: "listing-x",
      title: "Laptop demo",
      price: 1000000,
      status: LISTING_STATUS.IN_TRANSACTION,
      imagesJson: null,
    },
    secondaryListing: null,
    buyer: { id: "buyer-1", fullName: "Buyer", phone: null },
    seller: {
      id: "seller-1",
      fullName: "Seller",
      phone: null,
      shop: null,
    },
    purchaseRequest: { id: "request-1", offeredPrice: 1000000, message: null },
    exchangeOffer: null,
  };

  function mockTransactionClient() {
    vi.spyOn(prisma, "$transaction").mockImplementation(async (callback) =>
      callback(prisma),
    );
  }

  it("TC-F06-04-01-01-1 [AC-F06-04-01-01]: chấp nhận yêu cầu báo buyer được chọn và buyer bị auto-reject trong transaction", async () => {
    vi.spyOn(prisma.purchaseRequest, "findUnique").mockResolvedValue(
      purchaseRequest as never,
    );
    vi.spyOn(prisma.listing, "updateMany").mockResolvedValue({ count: 1 });
    vi.spyOn(prisma.purchaseRequest, "findMany").mockResolvedValue(
      [{ buyerId: "buyer-2" }] as never,
    );
    vi.spyOn(prisma.purchaseRequest, "update").mockResolvedValue({} as never);
    vi.spyOn(prisma.purchaseRequest, "updateMany").mockResolvedValue({
      count: 1,
    });
    vi.spyOn(prisma.exchangeOffer, "findMany").mockResolvedValue([] as never);
    vi.spyOn(prisma.exchangeOffer, "updateMany").mockResolvedValue({ count: 0 });
    vi.spyOn(prisma.transaction, "create").mockResolvedValue(
      purchase as never,
    );
    const notificationCreate = vi
      .spyOn(prisma.notification, "create")
      .mockResolvedValue({ id: "notification-1" } as never);
    const notificationsCreateMany = vi
      .spyOn(prisma.notification, "createMany")
      .mockResolvedValue({ count: 1 });
    mockTransactionClient();

    await acceptPurchaseRequest("seller-1", purchaseRequest.id);

    expect(notificationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "buyer-1",
          type: NOTIFICATION_TYPE.PURCHASE_REQUEST_ACCEPTED,
          link: "/transactions",
        }),
      }),
    );
    expect(notificationsCreateMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          userId: "buyer-2",
          type: NOTIFICATION_TYPE.PURCHASE_REQUEST_REJECTED,
          link: "/buyer/requests",
        }),
      ],
    });
  });

  it("tự động từ chối các đề nghị trao đổi cạnh tranh có listing ở cả hai vai trò", async () => {
    const offers = [
      {
        id: "offer-target",
        proposerId: "buyer-2",
        targetListing: { title: "Laptop demo" },
        offeredListing: { title: "Phone A" },
      },
      {
        id: "offer-offered",
        proposerId: "buyer-3",
        targetListing: { title: "Phone B" },
        offeredListing: { title: "Laptop demo" },
      },
    ];
    vi.spyOn(prisma.purchaseRequest, "findUnique").mockResolvedValue(
      purchaseRequest as never,
    );
    vi.spyOn(prisma.listing, "updateMany").mockResolvedValue({ count: 1 });
    vi.spyOn(prisma.purchaseRequest, "findMany").mockResolvedValue([] as never);
    vi.spyOn(prisma.purchaseRequest, "updateMany")
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    vi.spyOn(prisma.exchangeOffer, "findMany").mockResolvedValue(
      offers as never,
    );
    const exchangeOfferUpdate = vi
      .spyOn(prisma.exchangeOffer, "updateMany")
      .mockResolvedValue({ count: offers.length });
    vi.spyOn(prisma.transaction, "create").mockResolvedValue(purchase as never);
    vi.spyOn(prisma.notification, "create").mockResolvedValue({
      id: "notification-1",
    } as never);
    const notificationCreateMany = vi
      .spyOn(prisma.notification, "createMany")
      .mockResolvedValue({ count: offers.length });
    mockTransactionClient();

    await acceptPurchaseRequest("seller-1", purchaseRequest.id);

    expect(prisma.exchangeOffer.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: EXCHANGE_OFFER_STATUS.PENDING,
          OR: [
            { targetListingId: purchaseRequest.listing.id },
            { offeredListingId: purchaseRequest.listing.id },
          ],
        },
      }),
    );
    expect(exchangeOfferUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: { in: ["offer-target", "offer-offered"] },
          status: EXCHANGE_OFFER_STATUS.PENDING,
        },
        data: { status: EXCHANGE_OFFER_STATUS.REJECTED },
      }),
    );
    expect(notificationCreateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.arrayContaining([
          expect.objectContaining({
            userId: "buyer-2",
            type: NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED,
          }),
          expect.objectContaining({
            userId: "buyer-3",
            type: NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED,
          }),
        ]),
      }),
    );
  });

  it("TC-F06-04-01-02-1 [AC-F06-04-01-01]: seller từ chối yêu cầu mua thì gửi thông báo cho buyer", async () => {
    vi.spyOn(prisma.purchaseRequest, "findUnique").mockResolvedValue({
      id: purchaseRequest.id,
      buyerId: "buyer-1",
      status: PURCHASE_REQUEST_STATUS.PENDING,
      listing: { sellerId: "seller-1" },
    } as never);
    vi.spyOn(prisma.purchaseRequest, "updateMany").mockResolvedValue({
      count: 1,
    });
    const notificationCreate = vi
      .spyOn(prisma.notification, "create")
      .mockResolvedValue({ id: "notification-1" } as never);
    mockTransactionClient();

    await rejectPurchaseRequest("seller-1", purchaseRequest.id);

    expect(notificationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "buyer-1",
          type: NOTIFICATION_TYPE.PURCHASE_REQUEST_REJECTED,
          link: "/buyer/requests",
        }),
      }),
    );
  });

  it("TC-F06-04-02-01-1 [AC-F06-04-02-01]: một bên xác nhận thì thông báo cho đối tác", async () => {
    vi.spyOn(prisma.transaction, "updateMany").mockResolvedValue({ count: 1 });
    vi.spyOn(prisma.transaction, "findUnique").mockResolvedValue({
      ...purchase,
      buyerConfirmed: true,
    } as never);
    const notificationCreate = vi
      .spyOn(prisma.notification, "create")
      .mockResolvedValue({ id: "notification-1" } as never);
    mockTransactionClient();

    await confirmTransaction("buyer-1", purchase.id);

    expect(notificationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "seller-1",
          type: NOTIFICATION_TYPE.TRANSACTION_CONFIRMED_BY_PARTNER,
          link: "/transactions",
        }),
      }),
    );
  });

  it("TC-F06-04-02-02-1 [AC-F06-04-02-01]: hoàn tất giao dịch báo cho cả buyer và seller", async () => {
    vi.spyOn(prisma.transaction, "updateMany")
      .mockResolvedValueOnce({ count: 0 })
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 1 });
    vi.spyOn(prisma.transaction, "findUnique")
      .mockResolvedValueOnce({
        ...purchase,
        buyerConfirmed: true,
        sellerConfirmed: false,
      } as never)
      .mockResolvedValueOnce({
        ...purchase,
        buyerConfirmed: true,
        sellerConfirmed: true,
      } as never)
      .mockResolvedValueOnce({
        ...purchase,
        buyerConfirmed: true,
        sellerConfirmed: true,
        status: TRANSACTION_STATUS.COMPLETED,
        completedAt: new Date(),
      } as never);
    vi.spyOn(prisma.listing, "updateMany").mockResolvedValue({ count: 1 });
    const notificationsCreateMany = vi
      .spyOn(prisma.notification, "createMany")
      .mockResolvedValue({ count: 2 });
    mockTransactionClient();

    await confirmTransaction("seller-1", purchase.id);

    expect(notificationsCreateMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          userId: "buyer-1",
          type: NOTIFICATION_TYPE.TRANSACTION_COMPLETED,
          link: "/transactions",
        }),
        expect.objectContaining({
          userId: "seller-1",
          type: NOTIFICATION_TYPE.TRANSACTION_COMPLETED,
          link: "/transactions",
        }),
      ],
    });
  });

  it("TC-F06-04-03-01-1 [AC-F06-04-03-01]: hủy giao dịch thông báo cho bên còn lại", async () => {
    vi.spyOn(prisma.transaction, "updateMany").mockResolvedValue({ count: 1 });
    vi.spyOn(prisma.transaction, "findUnique")
      .mockResolvedValueOnce(purchase as never)
      .mockResolvedValueOnce({
        ...purchase,
        status: TRANSACTION_STATUS.CANCELLED,
      } as never);
    vi.spyOn(prisma.listing, "updateMany").mockResolvedValue({ count: 1 });
    const notificationCreate = vi
      .spyOn(prisma.notification, "create")
      .mockResolvedValue({ id: "notification-1" } as never);
    mockTransactionClient();

    await cancelTransaction("buyer-1", purchase.id);

    expect(notificationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "seller-1",
          type: NOTIFICATION_TYPE.TRANSACTION_CANCELLED,
          link: "/transactions",
        }),
      }),
    );
  });

  it("bắt buộc lý do hủy nếu đối tác đã xác nhận giao dịch", async () => {
    vi.spyOn(prisma.transaction, "findUnique").mockResolvedValue({
      ...purchase,
      sellerConfirmed: true,
    } as never);
    mockTransactionClient();

    await expect(
      cancelTransaction("buyer-1", purchase.id),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 400,
    });
  });

  it("lưu lý do khi hủy giao dịch sau khi đối tác đã xác nhận", async () => {
    const partiallyConfirmed = { ...purchase, sellerConfirmed: true };
    vi.spyOn(prisma.transaction, "findUnique")
      .mockResolvedValueOnce(partiallyConfirmed as never)
      .mockResolvedValueOnce({
        ...partiallyConfirmed,
        status: TRANSACTION_STATUS.CANCELLED,
        resolutionType: TRANSACTION_RESOLUTION_TYPE.USER_CANCELLED,
        resolutionReason: "Đối tác chưa bàn giao thiết bị.",
      } as never);
    const transactionUpdate = vi
      .spyOn(prisma.transaction, "updateMany")
      .mockResolvedValue({ count: 1 });
    vi.spyOn(prisma.listing, "updateMany").mockResolvedValue({ count: 1 });
    vi.spyOn(prisma.notification, "create").mockResolvedValue({
      id: "notification-1",
    } as never);
    mockTransactionClient();

    await cancelTransaction(
      "buyer-1",
      purchase.id,
      "Đối tác chưa bàn giao thiết bị.",
    );

    expect(transactionUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          status: TRANSACTION_STATUS.CANCELLED,
          resolutionType: TRANSACTION_RESOLUTION_TYPE.USER_CANCELLED,
          resolutionReason: "Đối tác chưa bàn giao thiết bị.",
        },
      }),
    );
  });

  it("báo tranh chấp atomically, khóa thao tác và thông báo cho đối tác", async () => {
    const disputed = {
      ...purchase,
      status: TRANSACTION_STATUS.DISPUTED,
      disputedAt: new Date(),
      disputedById: "buyer-1",
      disputeReason: "Thiết bị chưa được bàn giao",
    };
    vi.spyOn(prisma.transaction, "findUnique")
      .mockResolvedValueOnce(purchase as never)
      .mockResolvedValueOnce(disputed as never);
    const transactionUpdate = vi
      .spyOn(prisma.transaction, "updateMany")
      .mockResolvedValue({ count: 1 });
    const notificationCreate = vi
      .spyOn(prisma.notification, "create")
      .mockResolvedValue({ id: "notification-1" } as never);
    mockTransactionClient();

    const result = await disputeTransaction(
      "buyer-1",
      purchase.id,
      "Thiết bị chưa được bàn giao",
    );

    expect(result.status).toBe(TRANSACTION_STATUS.DISPUTED);
    expect(transactionUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: purchase.id,
          status: TRANSACTION_STATUS.IN_PROGRESS,
          OR: [{ buyerId: "buyer-1" }, { sellerId: "buyer-1" }],
        },
        data: expect.objectContaining({
          status: TRANSACTION_STATUS.DISPUTED,
          disputedById: "buyer-1",
          disputeReason: "Thiết bị chưa được bàn giao",
          disputedAt: expect.any(Date),
        }),
      }),
    );
    expect(notificationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "seller-1",
          type: NOTIFICATION_TYPE.TRANSACTION_CONFIRMED_BY_PARTNER,
        }),
      }),
    );
  });

  it("TC-F06-04-04-01-1 [AC-F06-04-04-01]: lọc danh sách theo buyer, type và status", async () => {
    const transactionFindMany = vi
      .spyOn(prisma.transaction, "findMany")
      .mockResolvedValue([]);
    const type: TransactionType = TRANSACTION_TYPE.PURCHASE;
    const status: TransactionStatus = TRANSACTION_STATUS.COMPLETED;

    await listUserTransactions("buyer-1", "buyer", type, status);

    expect(transactionFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          buyerId: "buyer-1",
          type: TRANSACTION_TYPE.PURCHASE,
          status: TRANSACTION_STATUS.COMPLETED,
        },
      }),
    );
  });

  it("TC-F06-04-04-02-1 [AC-F06-04-04-01]: lọc danh sách theo seller và type", async () => {
    const transactionFindMany = vi
      .spyOn(prisma.transaction, "findMany")
      .mockResolvedValue([]);

    await listUserTransactions(
      "seller-1",
      "seller",
      TRANSACTION_TYPE.EXCHANGE,
    );

    expect(transactionFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          sellerId: "seller-1",
          type: TRANSACTION_TYPE.EXCHANGE,
        },
      }),
    );
  });

  it("TC-F06-04-04-03-1 [AC-F06-04-04-01]: API từ chối type không hợp lệ", async () => {
    const response = await getTransactions(
      new NextRequest("http://localhost/api/transactions?type=INVALID"),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "VALIDATION_ERROR" },
    });
  });

  it("TC-F06-04-04-04-1 [AC-F06-04-04-01]: API từ chối status không hợp lệ", async () => {
    const response = await getTransactions(
      new NextRequest("http://localhost/api/transactions?status=INVALID"),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "VALIDATION_ERROR" },
    });
  });
});

describe("Cơ chế xử lý giao dịch treo / chưa xác nhận", () => {
  const now = new Date("2026-12-20T12:00:00.000Z");

  describe("evaluateTransactionDeadline", () => {
    it("trả CLOSED khi giao dịch đã COMPLETED hoặc CANCELLED", () => {
      expect(
        evaluateTransactionDeadline(
          {
            status: TRANSACTION_STATUS.COMPLETED,
            buyerConfirmed: true,
            sellerConfirmed: true,
            createdAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
          },
          now,
        ),
      ).toEqual({ action: "CLOSED" });
    });

    it("đóng băng cả hạn 7 ngày và 72 giờ khi trạng thái DISPUTED", () => {
      expect(
        evaluateTransactionDeadline(
          {
            status: TRANSACTION_STATUS.DISPUTED,
            buyerConfirmed: false,
            sellerConfirmed: false,
            createdAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
          },
          now,
        ),
      ).toEqual({ action: "CLOSED" });
      expect(
        evaluateTransactionDeadline(
          {
            status: TRANSACTION_STATUS.DISPUTED,
            buyerConfirmed: true,
            sellerConfirmed: false,
            createdAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
            firstConfirmedAt: new Date(
              now.getTime() - 4 * TRANSACTION_TIMEOUT_MS.SINGLE_CONFIRMED_AUTO_COMPLETE,
            ),
          },
          now,
        ),
      ).toEqual({ action: "CLOSED" });
    });

    it("trả WAIT_BOTH khi chưa bên nào xác nhận và còn trong hạn 7 ngày", () => {
      const createdAt = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
      const result = evaluateTransactionDeadline(
        {
          status: TRANSACTION_STATUS.IN_PROGRESS,
          buyerConfirmed: false,
          sellerConfirmed: false,
          createdAt,
        },
        now,
      );
      expect(result.action).toBe("WAIT_BOTH");
      if (result.action === "WAIT_BOTH") {
        expect(result.remainingMs).toBe(5 * 24 * 60 * 60 * 1000);
      }
    });

    it("trả AUTO_CANCEL khi chưa bên nào xác nhận và đã quá 7 ngày", () => {
      const createdAt = new Date(
        now.getTime() - TRANSACTION_TIMEOUT_MS.UNCONFIRMED_AUTO_CANCEL - 1000,
      );
      const result = evaluateTransactionDeadline(
        {
          status: TRANSACTION_STATUS.IN_PROGRESS,
          buyerConfirmed: false,
          sellerConfirmed: false,
          createdAt,
        },
        now,
      );
      expect(result.action).toBe("AUTO_CANCEL");
    });

    it("trả WAIT_PARTNER khi 1 bên đã xác nhận và còn trong hạn 72 giờ", () => {
      const firstConfirmedAt = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const result = evaluateTransactionDeadline(
        {
          status: TRANSACTION_STATUS.IN_PROGRESS,
          buyerConfirmed: true,
          sellerConfirmed: false,
          createdAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
          firstConfirmedAt,
        },
        now,
      );
      expect(result.action).toBe("WAIT_PARTNER");
      if (result.action === "WAIT_PARTNER") {
        expect(result.remainingMs).toBe(48 * 60 * 60 * 1000);
      }
    });

    it("trả AUTO_COMPLETE khi 1 bên đã xác nhận quá 72 giờ", () => {
      const firstConfirmedAt = new Date(
        now.getTime() -
          TRANSACTION_TIMEOUT_MS.SINGLE_CONFIRMED_AUTO_COMPLETE -
          1000,
      );
      const result = evaluateTransactionDeadline(
        {
          status: TRANSACTION_STATUS.IN_PROGRESS,
          buyerConfirmed: true,
          sellerConfirmed: false,
          createdAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
          firstConfirmedAt,
        },
        now,
      );
      expect(result.action).toBe("AUTO_COMPLETE");
    });
  });

  describe("reconcileExpiredTransactions", () => {
    it("tự động hủy giao dịch 0/2 quá 7 ngày (mở lại cả 2 máy EXCHANGE) và tự hoàn tất giao dịch 1/2 quá 72h", async () => {
      vi.spyOn(prisma.transaction, "findMany").mockResolvedValue([
        {
          id: "tx-stale-cancel",
          type: TRANSACTION_TYPE.EXCHANGE,
          listingId: "listing-a",
          secondaryListingId: "listing-b",
          buyerId: "buyer-1",
          sellerId: "seller-1",
          buyerConfirmed: false,
          sellerConfirmed: false,
          firstConfirmedAt: null,
          status: TRANSACTION_STATUS.IN_PROGRESS,
          createdAt: new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000),
          listing: { title: "MacBook Pro", status: LISTING_STATUS.IN_TRANSACTION },
          secondaryListing: {
            title: "iPad Pro",
            status: LISTING_STATUS.IN_TRANSACTION,
          },
        },
        {
          id: "tx-stale-complete",
          type: TRANSACTION_TYPE.PURCHASE,
          listingId: "listing-c",
          secondaryListingId: null,
          buyerId: "buyer-2",
          sellerId: "seller-2",
          buyerConfirmed: true,
          sellerConfirmed: false,
          firstConfirmedAt: new Date(now.getTime() - 80 * 60 * 60 * 1000),
          status: TRANSACTION_STATUS.IN_PROGRESS,
          createdAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
          listing: { title: "iPhone 15 Pro", status: LISTING_STATUS.IN_TRANSACTION },
          secondaryListing: null,
        },
      ] as never);

      vi.spyOn(prisma, "$transaction").mockImplementation(async (cb) => cb(prisma));
      const txUpdateMany = vi
        .spyOn(prisma.transaction, "updateMany")
        .mockResolvedValue({ count: 1 });
      const listingUpdateMany = vi
        .spyOn(prisma.listing, "updateMany")
        .mockResolvedValue({ count: 1 });
      const notifCreateMany = vi
        .spyOn(prisma.notification, "createMany")
        .mockResolvedValue({ count: 2 });

      const summary = await reconcileExpiredTransactions(now);

      expect(summary).toEqual({ autoCancelledCount: 1, autoCompletedCount: 1 });
      expect(txUpdateMany).toHaveBeenCalledTimes(2);
      expect(txUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: "tx-stale-cancel",
            status: TRANSACTION_STATUS.IN_PROGRESS,
            buyerConfirmed: false,
            sellerConfirmed: false,
          },
          data: expect.objectContaining({
            status: TRANSACTION_STATUS.CANCELLED,
            resolutionType: TRANSACTION_RESOLUTION_TYPE.AUTO_CANCELLED,
          }),
        }),
      );
      expect(txUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: "tx-stale-complete",
            status: TRANSACTION_STATUS.IN_PROGRESS,
            OR: [
              { buyerConfirmed: true, sellerConfirmed: false },
              { buyerConfirmed: false, sellerConfirmed: true },
            ],
          },
          data: expect.objectContaining({
            resolutionType: TRANSACTION_RESOLUTION_TYPE.AUTO_COMPLETED,
          }),
        }),
      );
      // 2 tin của giao dịch EXCHANGE được mở về ACTIVE + 1 tin của giao dịch PURCHASE chuyển sang SOLD
      expect(listingUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "listing-a", status: LISTING_STATUS.IN_TRANSACTION },
          data: { status: LISTING_STATUS.ACTIVE },
        }),
      );
      expect(listingUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "listing-b", status: LISTING_STATUS.IN_TRANSACTION },
          data: { status: LISTING_STATUS.ACTIVE },
        }),
      );
      expect(listingUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "listing-c", status: LISTING_STATUS.IN_TRANSACTION },
          data: { status: LISTING_STATUS.SOLD },
        }),
      );
      expect(notifCreateMany).toHaveBeenCalledTimes(2);
    });
  });

  describe("remindTransactionPartner", () => {
    const baseTx = {
      id: "tx-remind-1",
      type: TRANSACTION_TYPE.PURCHASE,
      listingId: "listing-x",
      secondaryListingId: null,
      buyerId: "buyer-1",
      sellerId: "seller-1",
      buyerConfirmed: true,
      sellerConfirmed: false,
      firstConfirmedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      lastRemindedAt: null,
      status: TRANSACTION_STATUS.IN_PROGRESS,
      buyer: { id: "buyer-1", fullName: "Phạm Minh Mua", phone: null },
      seller: { id: "seller-1", fullName: "Nguyễn Văn An", phone: null },
      listing: { id: "listing-x", title: "Sony WH-1000XM5", status: LISTING_STATUS.IN_TRANSACTION },
    };

    it("gửi thông báo nhắc đối tác và cập nhật lastRemindedAt", async () => {
      vi.spyOn(prisma, "$transaction").mockImplementation(async (cb) => cb(prisma));
      vi.spyOn(prisma.transaction, "findUnique")
        .mockResolvedValueOnce(baseTx as never)
        .mockResolvedValueOnce({
          ...baseTx,
          lastRemindedAt: new Date(),
        } as never);
      const txUpdateMany = vi
        .spyOn(prisma.transaction, "updateMany")
        .mockResolvedValue({ count: 1 });
      const notifCreate = vi
        .spyOn(prisma.notification, "create")
        .mockResolvedValue({ id: "notif-1" } as never);

      const updated = await remindTransactionPartner("buyer-1", baseTx.id);

      expect(updated.lastRemindedAt).toBeTruthy();
      expect(txUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: baseTx.id,
            status: TRANSACTION_STATUS.IN_PROGRESS,
          }),
          data: { lastRemindedAt: expect.any(Date) },
        }),
      );
      expect(notifCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: "seller-1",
            type: NOTIFICATION_TYPE.TRANSACTION_CONFIRMED_BY_PARTNER,
          }),
        }),
      );
    });

    it("chặn spam nhắc đối tác trong vòng 12 giờ với lỗi 409 CONFLICT", async () => {
      vi.spyOn(prisma, "$transaction").mockImplementation(async (cb) => cb(prisma));
      vi.spyOn(prisma.transaction, "findUnique").mockResolvedValue({
        ...baseTx,
        lastRemindedAt: new Date(Date.now() - 30 * 60 * 1000),
      } as never);

      await expect(
        remindTransactionPartner("buyer-1", baseTx.id),
      ).rejects.toMatchObject({
        code: "CONFLICT",
        status: 409,
      });
    });
  });

  describe("cancelTransactionByAdmin", () => {
    it("hủy giao dịch treo, mở khóa tin về ACTIVE, ghi AdminAuditLog và thông báo 2 bên", async () => {
      const stuckTx = {
        id: "tx-admin-cancel-1",
        type: TRANSACTION_TYPE.PURCHASE,
        listingId: "listing-stuck",
        secondaryListingId: null,
        buyerId: "buyer-1",
        sellerId: "seller-1",
        status: TRANSACTION_STATUS.IN_PROGRESS,
        listing: {
          id: "listing-stuck",
          title: "Dell XPS 13",
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        secondaryListing: null,
      };
      vi.spyOn(prisma, "$transaction").mockImplementation(async (cb) => cb(prisma));
      vi.spyOn(prisma.transaction, "findUnique")
        .mockResolvedValueOnce(stuckTx as never)
        .mockResolvedValueOnce({
          ...stuckTx,
          status: TRANSACTION_STATUS.CANCELLED,
          resolutionType: TRANSACTION_RESOLUTION_TYPE.ADMIN_CANCELLED,
        } as never);
      const transactionUpdateMany = vi
        .spyOn(prisma.transaction, "updateMany")
        .mockResolvedValue({ count: 1 });
      const listingUpdateMany = vi
        .spyOn(prisma.listing, "updateMany")
        .mockResolvedValue({ count: 1 });
      const auditCreate = vi
        .spyOn(prisma.adminAuditLog, "create")
        .mockResolvedValue({ id: "audit-1" } as never);
      const notifCreateMany = vi
        .spyOn(prisma.notification, "createMany")
        .mockResolvedValue({ count: 2 });

      const result = await cancelTransactionByAdmin(
        "admin-1",
        stuckTx.id,
        "Hai bên không liên lạc được",
      );

      expect(result.status).toBe(TRANSACTION_STATUS.CANCELLED);
      expect(transactionUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: stuckTx.id,
            status: {
              in: [
                TRANSACTION_STATUS.IN_PROGRESS,
                TRANSACTION_STATUS.DISPUTED,
              ],
            },
          },
          data: expect.objectContaining({
            status: TRANSACTION_STATUS.CANCELLED,
            resolutionType: TRANSACTION_RESOLUTION_TYPE.ADMIN_CANCELLED,
          }),
        }),
      );
      expect(listingUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "listing-stuck", status: LISTING_STATUS.IN_TRANSACTION },
          data: { status: LISTING_STATUS.ACTIVE },
        }),
      );
      expect(auditCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            adminId: "admin-1",
            action: AUDIT_ACTION.CANCEL_TRANSACTION,
            targetType: AUDIT_TARGET_TYPE.TRANSACTION,
            targetId: stuckTx.id,
          }),
        }),
      );
      expect(notifCreateMany).toHaveBeenCalledOnce();
    });

    it("Admin có thể hủy giao dịch DISPUTED và lưu resolution ADMIN_CANCELLED", async () => {
      const disputed = {
        id: "tx-admin-cancel-disputed",
        type: TRANSACTION_TYPE.PURCHASE,
        listingId: "listing-disputed",
        secondaryListingId: null,
        buyerId: "buyer-1",
        sellerId: "seller-1",
        status: TRANSACTION_STATUS.DISPUTED,
        listing: {
          id: "listing-disputed",
          title: "Phone bị tranh chấp",
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        secondaryListing: null,
      };
      vi.spyOn(prisma, "$transaction").mockImplementation(async (cb) =>
        cb(prisma),
      );
      vi.spyOn(prisma.transaction, "findUnique")
        .mockResolvedValueOnce(disputed as never)
        .mockResolvedValueOnce({
          ...disputed,
          status: TRANSACTION_STATUS.CANCELLED,
          resolutionType: TRANSACTION_RESOLUTION_TYPE.ADMIN_CANCELLED,
          resolutionReason: "Không đủ bằng chứng giao dịch hoàn tất.",
        } as never);
      const transactionUpdateMany = vi
        .spyOn(prisma.transaction, "updateMany")
        .mockResolvedValue({ count: 1 });
      vi.spyOn(prisma.listing, "updateMany").mockResolvedValue({ count: 1 });
      vi.spyOn(prisma.adminAuditLog, "create").mockResolvedValue({
        id: "audit-cancel-disputed",
      } as never);
      vi.spyOn(prisma.notification, "createMany").mockResolvedValue({
        count: 2,
      });

      const result = await cancelTransactionByAdmin(
        "admin-1",
        disputed.id,
        "Không đủ bằng chứng giao dịch hoàn tất.",
      );

      expect(result.status).toBe(TRANSACTION_STATUS.CANCELLED);
      expect(transactionUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: disputed.id,
            status: {
              in: [
                TRANSACTION_STATUS.IN_PROGRESS,
                TRANSACTION_STATUS.DISPUTED,
              ],
            },
          },
          data: expect.objectContaining({
            resolutionType: TRANSACTION_RESOLUTION_TYPE.ADMIN_CANCELLED,
            resolutionReason: "Không đủ bằng chứng giao dịch hoàn tất.",
          }),
        }),
      );
    });

    it("Admin phân xử DISPUTED theo hướng hoàn tất và chốt listing PURCHASE là SOLD", async () => {
      const disputed = {
        id: "tx-admin-complete-1",
        type: TRANSACTION_TYPE.PURCHASE,
        listingId: "listing-disputed",
        secondaryListingId: null,
        buyerId: "buyer-1",
        sellerId: "seller-1",
        status: TRANSACTION_STATUS.DISPUTED,
        listing: {
          id: "listing-disputed",
          title: "Phone bị tranh chấp",
          status: LISTING_STATUS.IN_TRANSACTION,
        },
        secondaryListing: null,
      };
      vi.spyOn(prisma, "$transaction").mockImplementation(async (cb) =>
        cb(prisma),
      );
      vi.spyOn(prisma.transaction, "findUnique")
        .mockResolvedValueOnce(disputed as never)
        .mockResolvedValueOnce({
          ...disputed,
          status: TRANSACTION_STATUS.COMPLETED,
          resolutionType: TRANSACTION_RESOLUTION_TYPE.ADMIN_COMPLETED,
          resolutionReason: "Đã xác minh hoàn tất bàn giao.",
        } as never);
      const transactionUpdateMany = vi
        .spyOn(prisma.transaction, "updateMany")
        .mockResolvedValue({ count: 1 });
      const listingUpdateMany = vi
        .spyOn(prisma.listing, "updateMany")
        .mockResolvedValue({ count: 1 });
      vi.spyOn(prisma.adminAuditLog, "create").mockResolvedValue({
        id: "audit-complete",
      } as never);
      const notificationCreateMany = vi
        .spyOn(prisma.notification, "createMany")
        .mockResolvedValue({ count: 2 });

      const result = await completeTransactionByAdmin(
        "admin-1",
        disputed.id,
        "Đã xác minh hoàn tất bàn giao.",
      );

      expect(result.status).toBe(TRANSACTION_STATUS.COMPLETED);
      expect(transactionUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: disputed.id,
            status: TRANSACTION_STATUS.DISPUTED,
          },
          data: expect.objectContaining({
            status: TRANSACTION_STATUS.COMPLETED,
            buyerConfirmed: true,
            sellerConfirmed: true,
            resolutionType: TRANSACTION_RESOLUTION_TYPE.ADMIN_COMPLETED,
            resolutionReason: "Đã xác minh hoàn tất bàn giao.",
          }),
        }),
      );
      expect(listingUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: "listing-disputed",
            status: LISTING_STATUS.IN_TRANSACTION,
          },
          data: { status: LISTING_STATUS.SOLD },
        }),
      );
      expect(notificationCreateMany).toHaveBeenCalledOnce();
    });
  });
});