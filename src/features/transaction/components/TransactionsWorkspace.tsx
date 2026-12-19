"use client";

import { useEffect, useState } from "react";
import { ConfirmDialog, EmptyState } from "@/components/ui";
import { HandshakeIcon, InboxTrayIcon } from "@/components/ui/Icons";
import { ReviewModal } from "@/features/review/components/ReviewModal";
import {
  PURCHASE_REQUEST_STATUS,
  TRANSACTION_TYPE,
  type TransactionStatus,
  type TransactionType,
} from "@/lib/constants";
import type { PurchaseRequestDTO } from "@/features/purchase/service";
import type { TransactionDTO } from "@/features/transaction/service";
import { DisputeModal } from "./DisputeModal";
import { IncomingRequestCard } from "./IncomingRequestCard";
import { TransactionCard } from "./TransactionCard";
import { TransactionFilters } from "./TransactionFilters";

export interface TransactionsWorkspaceProps {
  currentUserId: string;
  currentUserRole: string;
  initialIncomingRequests: PurchaseRequestDTO[];
  initialTransactions: TransactionDTO[];
}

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
  const [dialogError, setDialogError] = useState("");
  const [notice, setNotice] = useState("");
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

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
    setDialogError("");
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
        setDialogError(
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
          const reqBody = (await reqRes.json()) as {
            data?: PurchaseRequestDTO[] | { items?: PurchaseRequestDTO[] };
          };
          if (Array.isArray(reqBody.data)) {
            setIncoming(reqBody.data);
          } else if (reqBody.data?.items) {
            setIncoming(reqBody.data.items);
          }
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
      setDialogError("");
    } catch {
      setDialogError("Không thể kết nối máy chủ.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmTransaction() {
    if (!confirmTxId || busyId) return;
    const txId = confirmTxId;
    setBusyId(txId);
    setError("");
    setDialogError("");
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
        setDialogError(body.error?.message ?? "Không thể xác nhận giao dịch.");
        return;
      }
      setTransactions((prev) =>
        prev.map((item) => (item.id === txId ? body.data! : item)),
      );
      setConfirmTxId(null);
      setDialogError("");
    } catch {
      setDialogError("Không thể kết nối máy chủ.");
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
      setDialogError("Vui lòng nhập lý do vì đối tác đã xác nhận giao dịch.");
      return;
    }
    setBusyId(cancelTxId);
    setError("");
    setDialogError("");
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
        setDialogError(body.error?.message ?? "Không thể hủy giao dịch.");
        return;
      }
      setTransactions((prev) =>
        prev.map((item) => (item.id === cancelTxId ? body.data! : item)),
      );
      setCancelTxId(null);
      setCancelReason("");
      setDialogError("");
    } catch {
      setDialogError("Không thể kết nối máy chủ.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDisputeTransaction() {
    if (!disputeTxId || busyId) return;
    if (!disputeReason.trim()) {
      setDialogError("Vui lòng nhập lý do báo tranh chấp.");
      return;
    }
    setBusyId(disputeTxId);
    setError("");
    setDialogError("");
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
        setDialogError(body.error?.message ?? "Không thể báo tranh chấp.");
        return;
      }
      setTransactions((prev) =>
        prev.map((item) => (item.id === disputeTxId ? body.data! : item)),
      );
      setDisputeTxId(null);
      setDisputeReason("");
      setDialogError("");
      setNotice("Đã báo tranh chấp. Giao dịch được đóng băng để Admin xử lý.");
    } catch {
      setDialogError("Không thể kết nối máy chủ.");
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e7dfd8] bg-white p-2 shadow-2xs dark:border-[#362b25] dark:bg-[#1e1815]">
        <div
          role="tablist"
          aria-label="Phân loại đơn và giao dịch"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "transactions"}
            onClick={() => setTab("transactions")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === "transactions"
                ? "bg-[#7c4a2d] text-white dark:bg-[#a4643f]"
                : "text-[#57493f] hover:bg-[#faf7f4] dark:text-[#cbbdb2] dark:hover:bg-[#27201c]"
            }`}
          >
            <HandshakeIcon className="h-4 w-4 shrink-0" />
            <span>Giao dịch mua / đổi ({transactions.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "incoming"}
            onClick={() => setTab("incoming")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === "incoming"
                ? "bg-[#7c4a2d] text-white dark:bg-[#a4643f]"
                : "text-[#57493f] hover:bg-[#faf7f4] dark:text-[#cbbdb2] dark:hover:bg-[#27201c]"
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
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-200"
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
            incoming.map((req) => (
              <IncomingRequestCard
                key={req.id}
                request={req}
                isBusy={busyId === req.id}
                onAccept={(item) => {
                  setDialogError("");
                  setPendingRequestAction({
                    id: item.id,
                    action: "accept",
                    title: item.listing.title,
                  });
                }}
                onReject={(item) => {
                  setDialogError("");
                  setPendingRequestAction({
                    id: item.id,
                    action: "reject",
                    title: item.listing.title,
                  });
                }}
              />
            ))
          )}
        </div>
      )}

      {tab === "transactions" && (
        <div key="tx-list" className="animate-elade-fade-up space-y-4">
          <TransactionFilters
            roleFilter={txFilter}
            typeFilter={typeFilter}
            statusFilter={statusFilter}
            onRoleChange={setTxFilter}
            onTypeChange={setTypeFilter}
            onStatusChange={setStatusFilter}
          />

          {filteredTx.length === 0 ? (
            <EmptyState
              icon={<HandshakeIcon className="h-7 w-7 text-[#7c4a2d]" />}
              title="Chưa có giao dịch nào"
              description="Giao dịch phát sinh khi người bán chấp nhận Yêu cầu mua hoặc Đề nghị trao đổi. Cả hai bên sẽ xác nhận hoàn tất và đánh giá nhau tại đây."
              actionLabel="Khám phá thiết bị"
              actionHref="/listings"
            />
          ) : (
            filteredTx.map((tx) => (
              <TransactionCard
                key={tx.id}
                transaction={tx}
                currentUserId={currentUserId}
                nowMs={nowMs}
                isBusy={busyId === tx.id}
                onConfirmClick={(id) => {
                  setDialogError("");
                  setConfirmTxId(id);
                }}
                onRemindClick={(id) => void handleRemindPartner(id)}
                onCancelClick={(id) => {
                  setDialogError("");
                  setCancelReason("");
                  setCancelTxId(id);
                }}
                onDisputeClick={(id) => {
                  setDialogError("");
                  setDisputeReason("");
                  setDisputeTxId(id);
                }}
                onReviewClick={setReviewTarget}
              />
            ))
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingRequestAction)}
        onClose={() => {
          setPendingRequestAction(null);
          setDialogError("");
        }}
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
      >
        {dialogError ? (
          <p
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-200"
          >
            {dialogError}
          </p>
        ) : undefined}
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(confirmTxId)}
        onClose={() => {
          setConfirmTxId(null);
          setDialogError("");
        }}
        onConfirm={() => void handleConfirmTransaction()}
        title="Xác nhận hoàn tất giao dịch?"
        description={
          confirmingTransaction?.type === TRANSACTION_TYPE.EXCHANGE
            ? "Khi cả hai bên xác nhận, giao dịch hoàn tất và cả hai thiết bị sẽ chuyển sang trạng thái Đã trao đổi."
            : "Xác nhận phần giao dịch của bạn. Giao dịch chỉ hoàn tất khi cả người mua và người bán cùng xác nhận."
        }
        confirmLabel="Xác nhận giao dịch"
        isLoading={Boolean(busyId)}
      >
        {dialogError ? (
          <p
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-200"
          >
            {dialogError}
          </p>
        ) : undefined}
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(cancelTxId)}
        onClose={() => {
          setCancelTxId(null);
          setCancelReason("");
          setDialogError("");
        }}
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
          <p className="dark:text-[#cbbdb2]">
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
            className="w-full rounded-xl border border-[#d8cec5] bg-white p-3 text-sm text-[#3e2723] outline-none focus:border-[#7c4a2d] dark:border-[#4a3b33] dark:bg-[#14100e] dark:text-[#f5efe9] dark:focus:border-[#e3a77c]"
            placeholder="Nhập lý do hủy (tối đa 500 ký tự)"
          />
          {cancellationPartnerConfirmed && !cancelReason.trim() && (
            <p className="text-rose-700 dark:text-rose-300">
              Lý do bắt buộc khi đối tác đã xác nhận.
            </p>
          )}
          {dialogError && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-200"
            >
              {dialogError}
            </p>
          )}
        </div>
      </ConfirmDialog>

      <DisputeModal
        open={Boolean(disputeTxId)}
        listingTitle={disputingTransaction?.listing.title}
        reason={disputeReason}
        errorMessage={dialogError}
        isLoading={Boolean(busyId)}
        onReasonChange={setDisputeReason}
        onClose={() => {
          setDisputeTxId(null);
          setDisputeReason("");
          setDialogError("");
        }}
        onConfirm={() => void handleDisputeTransaction()}
      />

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
