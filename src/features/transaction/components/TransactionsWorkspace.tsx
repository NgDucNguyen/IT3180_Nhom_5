"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  PriceText,
  StatusBadge,
  resolveListingImages,
} from "@/components/ui";
import {
  BellIcon,
  BoxPackageIcon,
  CheckIcon,
  ExchangeSwapIcon,
  HandshakeIcon,
  InboxTrayIcon,
  ShoppingBagIcon,
  StarIcon,
} from "@/components/ui/Icons";
import { ReviewModal } from "@/features/review/components/ReviewModal";
import { evaluateTransactionDeadline } from "@/features/transaction/rules";
import {
  PURCHASE_REQUEST_STATUS,
  isTransactionStatus,
  isTransactionType,
  TRANSACTION_RESOLUTION_TYPE,
  TRANSACTION_STATUS,
  TRANSACTION_TIMEOUT_MS,
  TRANSACTION_TYPE,
  type TransactionResolutionType,
  type TransactionStatus,
  type TransactionType,
} from "@/lib/constants";
import type { PurchaseRequestDTO } from "@/features/purchase/service";
import type { TransactionDTO } from "@/features/transaction/service";

export interface TransactionsWorkspaceProps {
  currentUserId: string;
  currentUserRole: string;
  initialIncomingRequests: PurchaseRequestDTO[];
  initialTransactions: TransactionDTO[];
}

function formatRemainingDuration(ms: number): string {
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

const resolutionLabels: Record<TransactionResolutionType, string> = {
  [TRANSACTION_RESOLUTION_TYPE.MUTUAL_CONFIRMED]: "Hai bên cùng xác nhận",
  [TRANSACTION_RESOLUTION_TYPE.AUTO_COMPLETED]: "Tự động hoàn tất",
  [TRANSACTION_RESOLUTION_TYPE.USER_CANCELLED]: "Thành viên hủy",
  [TRANSACTION_RESOLUTION_TYPE.AUTO_CANCELLED]: "Tự động hủy",
  [TRANSACTION_RESOLUTION_TYPE.ADMIN_CANCELLED]: "Admin hủy",
  [TRANSACTION_RESOLUTION_TYPE.ADMIN_COMPLETED]: "Admin phân xử hoàn tất",
};

export function TransactionsWorkspace({
  currentUserId,
  initialIncomingRequests,
  initialTransactions,
}: TransactionsWorkspaceProps) {
  const pendingIncoming = initialIncomingRequests.filter(
    (r) => r.status === PURCHASE_REQUEST_STATUS.PENDING,
  );

  const [tab, setTab] = useState<"incoming" | "transactions">(
    pendingIncoming.length > 0 ? "incoming" : "transactions",
  );
  const [txFilter, setTxFilter] = useState<"all" | "buyer" | "seller">("all");
  const [typeFilter, setTypeFilter] = useState<TransactionType | "">("");
  const [statusFilter, setStatusFilter] = useState<TransactionStatus | "">("");
  const [incoming, setIncoming] = useState(initialIncomingRequests);
  const [transactions, setTransactions] = useState(initialTransactions);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmTxId, setConfirmTxId] = useState<string | null>(null);
  const [cancelTxId, setCancelTxId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [disputeTxId, setDisputeTxId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState("");
  const [pendingRequestAction, setPendingRequestAction] = useState<{
    id: string;
    action: "accept" | "reject";
    title: string;
  } | null>(null);
  const [reviewTarget, setReviewTarget] = useState<{
    transactionId: string;
    partnerName: string;
    listingTitle: string;
  } | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function refreshTransactions() {
    const res = await fetch("/api/transactions?page=1&limit=50", {
      credentials: "same-origin",
      cache: "no-store",
    });
    if (res.ok) {
      const body = (await res.json()) as {
        data?: TransactionDTO[] | { items?: TransactionDTO[] };
      };
      if (Array.isArray(body.data)) {
        setTransactions(body.data);
      } else if (body.data?.items) {
        setTransactions(body.data.items);
      }
    }
  }

  async function handleConfirmedRequestAction() {
    if (!pendingRequestAction || busyId) return;
    const { id: requestId, action } = pendingRequestAction;
    setBusyId(requestId);
    setError("");
    try {
      const endpoint =
        action === "accept"
          ? `/api/purchase-requests/${requestId}/accept`
          : `/api/purchase-requests/${requestId}/reject`;
      const res = await fetch(endpoint, {
        method: "POST",
        credentials: "same-origin",
      });
      const body = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(
          body.error?.message ??
            (action === "accept"
              ? "Không thể chấp nhận yêu cầu mua."
              : "Không thể từ chối yêu cầu mua."),
        );
        return;
      }

      if (action === "accept") {
        const reqRes = await fetch("/api/purchase-requests?box=received", {
          credentials: "same-origin",
          cache: "no-store",
        });
        if (reqRes.ok) {
          const reqBody = (await reqRes.json()) as { data?: PurchaseRequestDTO[] };
          if (reqBody.data) setIncoming(reqBody.data);
        }
        await refreshTransactions();
        setTab("transactions");
      } else {
        setIncoming((prev) =>
          prev.map((item) =>
            item.id === requestId
              ? { ...item, status: PURCHASE_REQUEST_STATUS.REJECTED }
              : item,
          ),
        );
      }
      setPendingRequestAction(null);
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmTransaction() {
    if (!confirmTxId || busyId) return;
    const txId = confirmTxId;
    setBusyId(txId);
    setError("");
    try {
      const res = await fetch(`/api/transactions/${txId}/confirm`, {
        method: "PATCH",
        credentials: "same-origin",
      });
      const body = (await res.json()) as {
        data?: TransactionDTO;
        error?: { message?: string };
      };
      if (!res.ok || !body.data) {
        setError(body.error?.message ?? "Không thể xác nhận giao dịch.");
        return;
      }
      setTransactions((prev) =>
        prev.map((item) => (item.id === txId ? body.data! : item)),
      );
      setConfirmTxId(null);
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemindPartner(txId: string) {
    if (busyId) return;
    setBusyId(txId);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/transactions/${txId}/remind`, {
        method: "POST",
        credentials: "same-origin",
      });
      const body = (await res.json()) as {
        data?: TransactionDTO;
        error?: { message?: string };
      };
      if (!res.ok || !body.data) {
        setError(body.error?.message ?? "Không thể gửi lời nhắc tới đối tác.");
        return;
      }
      setTransactions((prev) =>
        prev.map((item) => (item.id === txId ? body.data! : item)),
      );
      setNotice("Đã gửi thông báo nhắc đối tác xác nhận giao dịch.");
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancelTransaction() {
    if (!cancelTxId || busyId) return;
    if (cancellationPartnerConfirmed && !cancelReason.trim()) {
      setError("Vui lòng nhập lý do vì đối tác đã xác nhận giao dịch.");
      return;
    }
    setBusyId(cancelTxId);
    setError("");
    try {
      const res = await fetch(`/api/transactions/${cancelTxId}/cancel`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason }),
      });
      const body = (await res.json()) as {
        data?: TransactionDTO;
        error?: { message?: string };
      };
      if (!res.ok || !body.data) {
        setError(body.error?.message ?? "Không thể hủy giao dịch.");
        return;
      }
      setTransactions((prev) =>
        prev.map((item) => (item.id === cancelTxId ? body.data! : item)),
      );
      setCancelTxId(null);
      setCancelReason("");
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDisputeTransaction() {
    if (!disputeTxId || busyId) return;
    if (!disputeReason.trim()) {
      setError("Vui lòng nhập lý do báo tranh chấp.");
      return;
    }
    setBusyId(disputeTxId);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/transactions/${disputeTxId}/dispute`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: disputeReason }),
      });
      const body = (await res.json()) as {
        data?: TransactionDTO;
        error?: { message?: string };
      };
      if (!res.ok || !body.data) {
        setError(body.error?.message ?? "Không thể báo tranh chấp.");
        return;
      }
      setTransactions((prev) =>
        prev.map((item) => (item.id === disputeTxId ? body.data! : item)),
      );
      setDisputeTxId(null);
      setDisputeReason("");
      setNotice("Đã báo tranh chấp. Giao dịch được đóng băng để Admin xử lý.");
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusyId(null);
    }
  }

  const filteredTx = transactions.filter((tx) => {
    const matchesRole =
      txFilter === "buyer"
        ? tx.buyerId === currentUserId
        : txFilter === "seller"
          ? tx.sellerId === currentUserId
          : true;
    return (
      matchesRole &&
      (!typeFilter || tx.type === typeFilter) &&
      (!statusFilter || tx.status === statusFilter)
    );
  });

  const activePendingIncoming = incoming.filter(
    (item) => item.status === PURCHASE_REQUEST_STATUS.PENDING,
  );
  const confirmingTransaction = transactions.find(
    (item) => item.id === confirmTxId,
  );
  const cancellingTransaction = transactions.find(
    (item) => item.id === cancelTxId,
  );
  const disputingTransaction = transactions.find(
    (item) => item.id === disputeTxId,
  );
  const cancellationPartnerConfirmed = cancellingTransaction
    ? cancellingTransaction.buyerId === currentUserId
      ? cancellingTransaction.sellerConfirmed
      : cancellingTransaction.buyerConfirmed
    : false;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e7dfd8] bg-white p-2 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTab("transactions")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === "transactions"
                ? "bg-[#7c4a2d] text-white"
                : "text-[#57493f] hover:bg-[#faf7f4]"
            }`}
          >
            <HandshakeIcon className="h-4 w-4 shrink-0" />
            <span>Giao dịch mua / đổi ({transactions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("incoming")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === "incoming"
                ? "bg-[#7c4a2d] text-white"
                : "text-[#57493f] hover:bg-[#faf7f4]"
            }`}
          >
            <InboxTrayIcon className="h-4 w-4 shrink-0" />
            <span>
              Yêu cầu mua nhận được ({activePendingIncoming.length} chờ duyệt)
            </span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {notice}
        </div>
      )}

      {tab === "incoming" && (
        <div key="tx-incoming" className="animate-elade-fade-up space-y-4">
          {incoming.length === 0 ? (
            <EmptyState
              icon={<InboxTrayIcon className="h-7 w-7 text-[#7c4a2d]" />}
              title="Chưa có yêu cầu mua nào gửi tới tin của bạn"
              description="Khi người mua gửi đề nghị cho thiết bị bạn đăng bán, đơn sẽ hiển thị tại đây để bạn chấp nhận hoặc từ chối."
              actionLabel="Đăng tin bán thiết bị"
              actionHref="/listings/create"
            />
          ) : (
            incoming.map((req) => {
              const images = resolveListingImages(undefined, req.listing.imagesJson);
              const isPending = req.status === PURCHASE_REQUEST_STATUS.PENDING;
              const isBusy = busyId === req.id;

              return (
                <Card
                  key={req.id}
                  className="rounded-2xl border-[#e7dfd8] p-4 shadow-2xs"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <Link
                      href={`/listings/${req.listingId}`}
                      className="h-20 w-full shrink-0 overflow-hidden rounded-xl bg-[#f6f4f2] sm:w-28"
                    >
                      <img
                        src={images[0]}
                        alt={req.listing.title}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={req.status} entity="purchaseRequest" />
                        <span className="text-xs text-[#6b5e55]">
                          Người mua:{" "}
                          <Link
                            href={`/users/${req.buyer.id}`}
                            className="font-bold text-[#3e2723] hover:text-[#7c4a2d]"
                          >
                            {req.buyer.fullName}
                          </Link>
                          {req.buyer.phone ? ` · ${req.buyer.phone}` : ""}
                        </span>
                      </div>
                      <h3 className="line-clamp-1 text-sm font-bold text-[#222222]">
                        <Link
                          href={`/listings/${req.listingId}`}
                          className="hover:text-[#7c4a2d]"
                        >
                          {req.listing.title}
                        </Link>
                      </h3>
                      <p className="text-xs text-[#57493f]">
                        Giá đề nghị:{" "}
                        <PriceText amount={req.offeredPrice} size="sm" /> · Niêm yết:{" "}
                        <PriceText amount={req.listing.price} size="sm" />
                      </p>
                      {req.message && (
                        <p className="rounded-lg bg-[#faf7f4] px-2.5 py-1 text-xs text-[#57493f]">
                          Lời nhắn: &ldquo;{req.message}&rdquo;
                        </p>
                      )}
                    </div>

                    {isPending && (
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={isBusy}
                          onClick={() =>
                            setPendingRequestAction({
                              id: req.id,
                              action: "accept",
                              title: req.listing.title,
                            })
                          }
                        >
                          <span className="inline-flex items-center gap-1">
                            <CheckIcon className="h-3.5 w-3.5 shrink-0" />
                            Chấp nhận &amp; Khóa máy
                          </span>
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={isBusy}
                          onClick={() =>
                            setPendingRequestAction({
                              id: req.id,
                              action: "reject",
                              title: req.listing.title,
                            })
                          }
                        >
                          Từ chối
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {tab === "transactions" && (
        <div key="tx-list" className="animate-elade-fade-up space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "all" as const, label: "Tất cả giao dịch", icon: null },
              {
                id: "buyer" as const,
                label: "Đơn tôi đi mua",
                icon: <ShoppingBagIcon className="h-3.5 w-3.5 shrink-0" />,
              },
              {
                id: "seller" as const,
                label: "Đơn tôi bán",
                icon: <BoxPackageIcon className="h-3.5 w-3.5 shrink-0" />,
              },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTxFilter(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  txFilter === item.id
                    ? "bg-[#3e2723] text-white"
                    : "bg-white text-[#57493f] ring-1 ring-[#e7dfd8] hover:bg-[#faf7f4]"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}

            <select
              aria-label="Lọc theo loại giao dịch"
              value={typeFilter}
              onChange={(event) => {
                const value = event.target.value;
                setTypeFilter(
                  value === "" || isTransactionType(value) ? value : "",
                );
              }}
              className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#3e2723] ring-1 ring-[#e7dfd8]"
            >
              <option value="">Mọi loại giao dịch</option>
              <option value={TRANSACTION_TYPE.PURCHASE}>Mua bán</option>
              <option value={TRANSACTION_TYPE.EXCHANGE}>Trao đổi</option>
            </select>

            <select
              aria-label="Lọc theo trạng thái giao dịch"
              value={statusFilter}
              onChange={(event) => {
                const value = event.target.value;
                setStatusFilter(
                  value === "" || isTransactionStatus(value) ? value : "",
                );
              }}
              className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#3e2723] ring-1 ring-[#e7dfd8]"
            >
              <option value="">Mọi trạng thái</option>
              <option value={TRANSACTION_STATUS.IN_PROGRESS}>
                Đang thực hiện
              </option>
              <option value={TRANSACTION_STATUS.COMPLETED}>Hoàn tất</option>
              <option value={TRANSACTION_STATUS.CANCELLED}>Đã hủy</option>
            </select>
          </div>

          {filteredTx.length === 0 ? (
            <EmptyState
              icon={<HandshakeIcon className="h-7 w-7 text-[#7c4a2d]" />}
              title="Chưa có giao dịch nào"
              description="Giao dịch phát sinh khi người bán chấp nhận Yêu cầu mua hoặc Đề nghị trao đổi. Cả hai bên sẽ xác nhận hoàn tất và đánh giá nhau tại đây."
              actionLabel="Khám phá thiết bị"
              actionHref="/listings"
            />
          ) : (
            filteredTx.map((tx) => {
              const amIBuyer = tx.buyerId === currentUserId;
              const myConfirmed = amIBuyer ? tx.buyerConfirmed : tx.sellerConfirmed;
              const otherConfirmed = amIBuyer
                ? tx.sellerConfirmed
                : tx.buyerConfirmed;
              const inProgress = tx.status === TRANSACTION_STATUS.IN_PROGRESS;
              const disputed = tx.status === TRANSACTION_STATUS.DISPUTED;
              const completed = tx.status === TRANSACTION_STATUS.COMPLETED;
              const isBusy = busyId === tx.id;
              const cover = resolveListingImages(undefined, tx.listing.imagesJson)[0];
              const myReview = tx.reviews?.find(
                (r) => r.reviewerId === currentUserId,
              );
              const partnerName = amIBuyer
                ? tx.seller.fullName
                : tx.buyer.fullName;
              const deadlineInfo = evaluateTransactionDeadline({
                status: tx.status,
                buyerConfirmed: tx.buyerConfirmed,
                sellerConfirmed: tx.sellerConfirmed,
                createdAt: tx.createdAt,
                firstConfirmedAt: tx.firstConfirmedAt,
              });
              const recentlyReminded = Boolean(
                tx.lastRemindedAt &&
                  Date.now() - new Date(tx.lastRemindedAt).getTime() <
                    TRANSACTION_TIMEOUT_MS.REMINDER_COOLDOWN,
              );

              return (
                <Card
                  key={tx.id}
                  className="rounded-2xl border-[#e7dfd8] p-4 shadow-2xs sm:p-5"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="flex gap-3.5">
                      <Link
                        href={`/listings/${tx.listingId}`}
                        className="hidden h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#f6f4f2] sm:block"
                      >
                        <img
                          src={cover}
                          alt={tx.listing.title}
                          className="h-full w-full object-cover"
                        />
                      </Link>

                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {disputed ? (
                            <span className="rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-800">
                              Đang tranh chấp
                            </span>
                          ) : (
                            <StatusBadge status={tx.status} entity="transaction" />
                          )}
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              amIBuyer
                                ? "bg-[#f5ece4] text-[#7c4a2d]"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {amIBuyer ? "Vai trò: Người mua" : "Vai trò: Người bán"}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#faf7f4] px-2 py-0.5 text-[11px] font-semibold text-[#57493f]">
                            {tx.type === TRANSACTION_TYPE.EXCHANGE ? (
                              <>
                                <ExchangeSwapIcon className="h-3 w-3 shrink-0" />
                                Trao đổi
                              </>
                            ) : (
                              <>
                                <ShoppingBagIcon className="h-3 w-3 shrink-0" />
                                Mua bán
                              </>
                            )}
                          </span>
                          <span className="text-[11px] text-[#8c7a6b]">
                            {new Date(tx.createdAt).toLocaleDateString("vi-VN")}
                          </span>
                        </div>

                        <h3 className="text-base font-extrabold text-[#222222]">
                          <Link
                            href={`/listings/${tx.listingId}`}
                            className="hover:text-[#7c4a2d]"
                          >
                            {tx.listing.title}
                          </Link>
                        </h3>

                        {tx.secondaryListing && (
                          <p className="flex flex-wrap items-center gap-1 text-xs font-medium text-violet-700">
                            <ExchangeSwapIcon className="h-3.5 w-3.5 shrink-0" />
                            <span>Đổi kèm thiết bị:</span>{" "}
                            <Link
                              href={`/listings/${tx.secondaryListing.id}`}
                              className="underline"
                            >
                              {tx.secondaryListing.title}
                            </Link>
                            {tx.exchangeOffer && tx.exchangeOffer.cashTopUp > 0 && (
                              <>
                                {" · Bù thêm "}
                                <PriceText
                                  amount={tx.exchangeOffer.cashTopUp}
                                  size="sm"
                                />
                              </>
                            )}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6b5e55]">
                          <span>
                            Người bán:{" "}
                            <Link
                              href={`/users/${tx.seller.id}`}
                              className="font-bold text-[#3e2723] hover:text-[#7c4a2d]"
                            >
                              {tx.seller.fullName}
                            </Link>
                            {tx.seller.phone ? ` (${tx.seller.phone})` : ""}
                          </span>
                          <span>
                            Người mua:{" "}
                            <Link
                              href={`/users/${tx.buyer.id}`}
                              className="font-bold text-[#3e2723] hover:text-[#7c4a2d]"
                            >
                              {tx.buyer.fullName}
                            </Link>
                            {tx.buyer.phone ? ` (${tx.buyer.phone})` : ""}
                          </span>
                          {tx.purchaseRequest && (
                            <span>
                              Giá thỏa thuận:{" "}
                              <PriceText
                                amount={tx.purchaseRequest.offeredPrice}
                                size="sm"
                              />
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px]">
                          <span
                            className={
                              tx.buyerConfirmed
                                ? "inline-flex items-center gap-1 font-semibold text-emerald-700"
                                : "inline-flex items-center gap-1 text-[#8c7a6b]"
                            }
                          >
                            {tx.buyerConfirmed ? (
                              <>
                                <CheckIcon className="h-3 w-3 shrink-0" />
                                Người mua đã xác nhận
                              </>
                            ) : (
                              "○ Chờ Người mua xác nhận"
                            )}
                          </span>
                          <span
                            className={
                              tx.sellerConfirmed
                                ? "inline-flex items-center gap-1 font-semibold text-emerald-700"
                                : "inline-flex items-center gap-1 text-[#8c7a6b]"
                            }
                          >
                            {tx.sellerConfirmed ? (
                              <>
                                <CheckIcon className="h-3 w-3 shrink-0" />
                                Người bán đã xác nhận
                              </>
                            ) : (
                              "○ Chờ Người bán xác nhận"
                            )}
                          </span>
                        </div>

                        {inProgress && deadlineInfo.action === "WAIT_BOTH" && (
                          <p className="rounded-lg bg-amber-50/80 px-2.5 py-1 text-[11px] font-medium text-amber-800">
                            Tự động hủy và mở lại tin nếu chưa bên nào xác nhận sau:{" "}
                            <strong>
                              còn {formatRemainingDuration(deadlineInfo.remainingMs)}
                            </strong>
                          </p>
                        )}
                        {inProgress && deadlineInfo.action === "WAIT_PARTNER" && (
                          <p className="rounded-lg bg-sky-50/80 px-2.5 py-1 text-[11px] font-medium text-sky-800">
                            Tự động hoàn tất nếu đối tác không phản hồi sau:{" "}
                            <strong>
                              còn {formatRemainingDuration(deadlineInfo.remainingMs)}
                            </strong>
                          </p>
                        )}
                        {disputed && (
                          <div className="max-w-2xl rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900">
                            <p className="font-bold">
                              Đếm ngược đã tạm dừng trong khi Admin xử lý tranh chấp.
                            </p>
                            {tx.disputeReason && (
                              <p className="mt-1">Lý do: {tx.disputeReason}</p>
                            )}
                          </div>
                        )}
                        {tx.resolutionType && (
                          <div className="max-w-2xl rounded-lg bg-[#faf7f4] px-3 py-2 text-xs text-[#57493f]">
                            <strong>
                              Kết quả:{" "}
                              {resolutionLabels[
                                tx.resolutionType as TransactionResolutionType
                              ] ?? tx.resolutionType}
                            </strong>
                            {tx.resolutionReason && (
                              <p className="mt-1">
                                Lý do: {tx.resolutionReason}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {inProgress && (
                        <>
                          {!myConfirmed ? (
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => setConfirmTxId(tx.id)}
                            >
                              {isBusy ? (
                                "Đang xác nhận..."
                              ) : (
                                <span className="inline-flex items-center gap-1">
                                  <CheckIcon className="h-3.5 w-3.5 shrink-0" />
                                  {otherConfirmed
                                    ? "Xác nhận & Hoàn tất"
                                    : "Xác nhận phần của tôi"}
                                </span>
                              )}
                            </Button>
                          ) : (
                            <>
                              <span className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                                Bạn đã xác nhận · Chờ bên kia
                              </span>
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={isBusy || recentlyReminded}
                                onClick={() => void handleRemindPartner(tx.id)}
                              >
                                <span className="inline-flex items-center gap-1">
                                  <BellIcon className="h-3.5 w-3.5 shrink-0" />
                                  {recentlyReminded
                                    ? "Đã nhắc gần đây"
                                    : "Nhắc đối tác"}
                                </span>
                              </Button>
                            </>
                          )}

                          <Button
                            variant="danger"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => setCancelTxId(tx.id)}
                          >
                            Hủy giao dịch
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => {
                              setDisputeTxId(tx.id);
                              setDisputeReason("");
                            }}
                          >
                            Báo tranh chấp
                          </Button>
                        </>
                      )}

                      {completed &&
                        (myReview ? (
                          <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
                            <StarIcon filled className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                            Đã đánh giá ({myReview.rating}/5)
                          </span>
                        ) : (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() =>
                              setReviewTarget({
                                transactionId: tx.id,
                                partnerName,
                                listingTitle: tx.listing.title,
                              })
                            }
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <StarIcon filled className="h-3.5 w-3.5 shrink-0" />
                              Đánh giá đối tác
                            </span>
                          </Button>
                        ))}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* ConfirmDialog cho Chấp nhận / Từ chối yêu cầu mua */}
      <ConfirmDialog
        open={Boolean(pendingRequestAction)}
        onClose={() => setPendingRequestAction(null)}
        onConfirm={() => void handleConfirmedRequestAction()}
        title={
          pendingRequestAction?.action === "accept"
            ? "Chấp nhận yêu cầu mua này?"
            : "Từ chối yêu cầu mua này?"
        }
        description={
          pendingRequestAction?.action === "accept"
            ? `Thiết bị "${pendingRequestAction.title}" sẽ được khóa vào giao dịch và các yêu cầu chờ khác trên cùng máy sẽ tự động bị từ chối.`
            : `Yêu cầu mua thiết bị "${pendingRequestAction?.title ?? ""}" sẽ bị từ chối.`
        }
        confirmLabel={
          pendingRequestAction?.action === "accept"
            ? "Chấp nhận & Khóa máy"
            : "Xác nhận từ chối"
        }
        confirmVariant={
          pendingRequestAction?.action === "accept" ? "primary" : "danger"
        }
        isLoading={Boolean(busyId)}
      />

      <ConfirmDialog
        open={Boolean(confirmTxId)}
        onClose={() => setConfirmTxId(null)}
        onConfirm={() => void handleConfirmTransaction()}
        title="Xác nhận hoàn tất giao dịch?"
        description={
          confirmingTransaction?.type === TRANSACTION_TYPE.EXCHANGE
            ? "Khi cả hai bên xác nhận, giao dịch hoàn tất và cả hai thiết bị sẽ chuyển sang trạng thái Đã trao đổi."
            : "Xác nhận phần giao dịch của bạn. Giao dịch chỉ hoàn tất khi cả người mua và người bán cùng xác nhận."
        }
        confirmLabel="Xác nhận giao dịch"
        isLoading={Boolean(busyId)}
      />

      <ConfirmDialog
        open={Boolean(cancelTxId)}
        onClose={() => setCancelTxId(null)}
        onConfirm={() => void handleCancelTransaction()}
        title="Hủy giao dịch đang tiến hành?"
        description={
          cancellationPartnerConfirmed
            ? "Đối tác đã xác nhận phần giao dịch của họ. Việc hủy có thể ảnh hưởng đến giao dịch đã thực hiện; hãy nhập lý do bắt buộc."
            : cancellingTransaction?.type === TRANSACTION_TYPE.EXCHANGE
              ? "Giao dịch sẽ chuyển sang Đã hủy và cả hai thiết bị sẽ được mở lại trạng thái Đang bán."
              : "Giao dịch sẽ chuyển sang Đã hủy và thiết bị liên quan sẽ được mở lại trạng thái Đang bán."
        }
        confirmLabel="Xác nhận hủy giao dịch"
        confirmVariant="danger"
        isLoading={Boolean(busyId)}
      >
        <div className="space-y-3">
          <p>
            {cancellationPartnerConfirmed
              ? "Đối tác đã xác nhận. Cần nêu rõ lý do trước khi hủy."
              : "Bạn có thể cung cấp lý do để đối tác nắm được việc hủy giao dịch."}
          </p>
          <textarea
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
            maxLength={500}
            rows={3}
            aria-label="Lý do hủy giao dịch"
            className="w-full rounded-xl border border-[#d8cec5] bg-white p-3 text-sm text-[#3e2723] outline-none focus:border-[#7c4a2d]"
            placeholder="Nhập lý do hủy (tối đa 500 ký tự)"
          />
          {cancellationPartnerConfirmed && !cancelReason.trim() && (
            <p className="text-rose-700">Lý do bắt buộc khi đối tác đã xác nhận.</p>
          )}
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(disputeTxId)}
        onClose={() => setDisputeTxId(null)}
        onConfirm={() => void handleDisputeTransaction()}
        title="Báo tranh chấp giao dịch?"
        description="Giao dịch sẽ bị đóng băng, tạm dừng bộ đếm tự động và chuyển Admin xử lý."
        confirmLabel="Gửi báo cáo"
        confirmVariant="danger"
        isLoading={Boolean(busyId)}
      >
        <div className="space-y-3">
          <p>
            Hãy nêu rõ vấn đề để Admin xem xét. Sau khi gửi, hai bên không thể
            xác nhận, hủy hoặc nhắc đối tác cho đến khi có kết quả xử lý.
          </p>
          <textarea
            value={disputeReason}
            onChange={(event) => setDisputeReason(event.target.value)}
            maxLength={500}
            rows={4}
            required
            aria-label="Lý do báo tranh chấp"
            className="w-full rounded-xl border border-[#d8cec5] bg-white p-3 text-sm text-[#3e2723] outline-none focus:border-[#7c4a2d]"
            placeholder="Bắt buộc, tối đa 500 ký tự"
          />
          {disputingTransaction && (
            <p className="text-[11px] text-[#6b5e55]">
              Giao dịch: {disputingTransaction.listing.title}
            </p>
          )}
        </div>
      </ConfirmDialog>

      {reviewTarget && (
        <ReviewModal
          open={Boolean(reviewTarget)}
          onClose={() => setReviewTarget(null)}
          transactionId={reviewTarget.transactionId}
          partnerName={reviewTarget.partnerName}
          listingTitle={reviewTarget.listingTitle}
          onSuccess={() => {
            void refreshTransactions();
          }}
        />
      )}
    </div>
  );
}
