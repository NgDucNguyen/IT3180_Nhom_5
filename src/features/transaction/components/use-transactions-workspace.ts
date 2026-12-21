"use client";

import { useEffect, useState } from "react";
import {
  PURCHASE_REQUEST_STATUS,
  type TransactionStatus,
  type TransactionType,
} from "@/lib/constants";
import type { PurchaseRequestDTO } from "@/features/purchase/service";
import type { TransactionDTO } from "@/features/transaction/service";
import {
  type ApiActionResult,
  fetchReceivedRequests,
  fetchTransactionsList,
  patchCancelTransaction,
  patchConfirmTransaction,
  postDisputeTransaction,
  postPurchaseRequestAction,
  postRemindPartner,
} from "./transaction-api";
import type { PendingRequestAction, ReviewTarget } from "./types";

interface UseTransactionsWorkspaceArgs {
  currentUserId: string;
  initialIncomingRequests: PurchaseRequestDTO[];
  initialTransactions: TransactionDTO[];
}

/** Quản lý trạng thái, bộ lọc và các thao tác giao dịch cho TransactionsWorkspace. */
export function useTransactionsWorkspace({
  currentUserId,
  initialIncomingRequests,
  initialTransactions,
}: UseTransactionsWorkspaceArgs) {
  const hasPendingIncoming = initialIncomingRequests.some(
    (item) => item.status === PURCHASE_REQUEST_STATUS.PENDING,
  );
  const [tab, setTab] = useState<"incoming" | "transactions">(
    hasPendingIncoming ? "incoming" : "transactions",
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
  const [pendingRequestAction, setPendingRequestAction] =
    useState<PendingRequestAction | null>(null);
  const [reviewTarget, setReviewTarget] = useState<ReviewTarget | null>(null);
  const [error, setError] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [notice, setNotice] = useState("");
  const [nowMs, setNowMs] = useState<number | null>(null);

  // Đồng bộ đồng hồ phía client để tránh lệch hydration SSR.
  useEffect(() => {
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  function replaceTransaction(updated: TransactionDTO) {
    setTransactions((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    );
  }

  async function refreshTransactions() {
    const items = await fetchTransactionsList();
    if (items) setTransactions(items);
  }

  async function runTxMutation(
    id: string,
    request: () => Promise<ApiActionResult<TransactionDTO>>,
    onSuccess: (updated: TransactionDTO) => void | Promise<void>,
    errorTarget: "dialog" | "page" = "dialog",
  ) {
    setBusyId(id);
    setError("");
    if (errorTarget === "dialog") setDialogError("");
    else setNotice("");
    try {
      const result = await request();
      if (!result.ok) {
        if (errorTarget === "dialog") setDialogError(result.message);
        else setError(result.message);
        return;
      }
      replaceTransaction(result.data);
      await onSuccess(result.data);
    } catch {
      const msg = "Không thể kết nối máy chủ.";
      if (errorTarget === "dialog") setDialogError(msg);
      else setError(msg);
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmedRequestAction() {
    if (!pendingRequestAction || busyId) return;
    const { id: requestId, action } = pendingRequestAction;
    setBusyId(requestId);
    setError("");
    setDialogError("");
    try {
      const result = await postPurchaseRequestAction(requestId, action);
      if (!result.ok) {
        setDialogError(result.message);
        return;
      }
      if (action === "accept") {
        const latestIncoming = await fetchReceivedRequests();
        if (latestIncoming) setIncoming(latestIncoming);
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
      setDialogError("");
    } catch {
      setDialogError("Không thể kết nối máy chủ.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmTransaction() {
    if (!confirmTxId || busyId) return;
    await runTxMutation(confirmTxId, () => patchConfirmTransaction(confirmTxId), () => {
      setConfirmTxId(null);
      setDialogError("");
    });
  }

  async function handleRemindPartner(txId: string) {
    if (busyId) return;
    await runTxMutation(
      txId,
      () => postRemindPartner(txId),
      () => setNotice("Đã gửi thông báo nhắc đối tác xác nhận giao dịch."),
      "page",
    );
  }

  async function handleCancelTransaction() {
    if (!cancelTxId || busyId) return;
    if (cancellationPartnerConfirmed && !cancelReason.trim()) {
      setDialogError("Vui lòng nhập lý do vì đối tác đã xác nhận giao dịch.");
      return;
    }
    await runTxMutation(
      cancelTxId,
      () => patchCancelTransaction(cancelTxId, cancelReason),
      () => {
        setCancelTxId(null);
        setCancelReason("");
        setDialogError("");
      },
    );
  }

  async function handleDisputeTransaction() {
    if (!disputeTxId || busyId) return;
    if (!disputeReason.trim()) {
      setDialogError("Vui lòng nhập lý do báo tranh chấp.");
      return;
    }
    setNotice("");
    await runTxMutation(
      disputeTxId,
      () => postDisputeTransaction(disputeTxId, disputeReason),
      () => {
        setDisputeTxId(null);
        setDisputeReason("");
        setDialogError("");
        setNotice("Đã báo tranh chấp. Giao dịch được đóng băng để Admin xử lý.");
      },
    );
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
  const confirmingTransaction = transactions.find((i) => i.id === confirmTxId);
  const cancellingTransaction = transactions.find((i) => i.id === cancelTxId);
  const disputingTransaction = transactions.find((i) => i.id === disputeTxId);
  const cancellationPartnerConfirmed = cancellingTransaction
    ? cancellingTransaction.buyerId === currentUserId
      ? cancellingTransaction.sellerConfirmed
      : cancellingTransaction.buyerConfirmed
    : false;

  return {
    tab, setTab, txFilter, setTxFilter, typeFilter, setTypeFilter,
    statusFilter, setStatusFilter, incoming, transactions, filteredTx,
    activePendingIncoming, busyId, setConfirmTxId, setCancelTxId,
    cancelReason, setCancelReason, setDisputeTxId, disputeReason,
    setDisputeReason, pendingRequestAction, setPendingRequestAction,
    reviewTarget, setReviewTarget, error, dialogError, setDialogError,
    notice, nowMs, confirmingTransaction, cancellingTransaction,
    disputingTransaction, cancellationPartnerConfirmed, refreshTransactions,
    handleConfirmedRequestAction, handleConfirmTransaction,
    handleRemindPartner, handleCancelTransaction, handleDisputeTransaction,
  };
}
