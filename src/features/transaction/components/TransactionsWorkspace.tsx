"use client";

import { EmptyState } from "@/components/ui";
import { HandshakeIcon, InboxTrayIcon } from "@/components/ui/Icons";
import type { PurchaseRequestDTO } from "@/features/purchase/service";
import type { TransactionDTO } from "@/features/transaction/service";
import { IncomingRequestCard } from "./IncomingRequestCard";
import { TransactionCard } from "./TransactionCard";
import { TransactionDialogs } from "./TransactionDialogs";
import { TransactionFilters } from "./TransactionFilters";
import { useTransactionsWorkspace } from "./use-transactions-workspace";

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
  const ws = useTransactionsWorkspace({
    currentUserId,
    initialIncomingRequests,
    initialTransactions,
  });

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
            aria-selected={ws.tab === "transactions"}
            onClick={() => ws.setTab("transactions")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              ws.tab === "transactions"
                ? "bg-[#7c4a2d] text-white dark:bg-[#a4643f]"
                : "text-[#57493f] hover:bg-[#faf7f4] dark:text-[#cbbdb2] dark:hover:bg-[#27201c]"
            }`}
          >
            <HandshakeIcon className="h-4 w-4 shrink-0" />
            <span>Giao dịch mua / đổi ({ws.transactions.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={ws.tab === "incoming"}
            onClick={() => ws.setTab("incoming")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              ws.tab === "incoming"
                ? "bg-[#7c4a2d] text-white dark:bg-[#a4643f]"
                : "text-[#57493f] hover:bg-[#faf7f4] dark:text-[#cbbdb2] dark:hover:bg-[#27201c]"
            }`}
          >
            <InboxTrayIcon className="h-4 w-4 shrink-0" />
            <span>
              Yêu cầu mua nhận được ({ws.activePendingIncoming.length} chờ
              duyệt)
            </span>
          </button>
        </div>
      </div>

      {ws.error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-200"
        >
          {ws.error}
        </div>
      )}

      {ws.notice && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-200"
        >
          {ws.notice}
        </div>
      )}

      {ws.tab === "incoming" && (
        <div key="tx-incoming" className="animate-elade-fade-up space-y-4">
          {ws.incoming.length === 0 ? (
            <EmptyState
              icon={<InboxTrayIcon className="h-7 w-7 text-[#7c4a2d]" />}
              title="Chưa có yêu cầu mua nào gửi tới tin của bạn"
              description="Khi người mua gửi đề nghị cho thiết bị bạn đăng bán, đơn sẽ hiển thị tại đây để bạn chấp nhận hoặc từ chối."
              actionLabel="Đăng tin bán thiết bị"
              actionHref="/listings/create"
            />
          ) : (
            ws.incoming.map((req) => (
              <IncomingRequestCard
                key={req.id}
                request={req}
                isBusy={ws.busyId === req.id}
                onAccept={(item) => {
                  ws.setDialogError("");
                  ws.setPendingRequestAction({
                    id: item.id,
                    action: "accept",
                    title: item.listing.title,
                  });
                }}
                onReject={(item) => {
                  ws.setDialogError("");
                  ws.setPendingRequestAction({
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

      {ws.tab === "transactions" && (
        <div key="tx-list" className="animate-elade-fade-up space-y-4">
          <TransactionFilters
            roleFilter={ws.txFilter}
            typeFilter={ws.typeFilter}
            statusFilter={ws.statusFilter}
            onRoleChange={ws.setTxFilter}
            onTypeChange={ws.setTypeFilter}
            onStatusChange={ws.setStatusFilter}
          />

          {ws.filteredTx.length === 0 ? (
            <EmptyState
              icon={<HandshakeIcon className="h-7 w-7 text-[#7c4a2d]" />}
              title="Chưa có giao dịch nào"
              description="Giao dịch phát sinh khi người bán chấp nhận Yêu cầu mua hoặc Đề nghị trao đổi. Cả hai bên sẽ xác nhận hoàn tất và đánh giá nhau tại đây."
              actionLabel="Khám phá thiết bị"
              actionHref="/listings"
            />
          ) : (
            ws.filteredTx.map((tx) => (
              <TransactionCard
                key={tx.id}
                transaction={tx}
                currentUserId={currentUserId}
                nowMs={ws.nowMs}
                isBusy={ws.busyId === tx.id}
                onConfirmClick={(id) => {
                  ws.setDialogError("");
                  ws.setConfirmTxId(id);
                }}
                onRemindClick={(id) => void ws.handleRemindPartner(id)}
                onCancelClick={(id) => {
                  ws.setDialogError("");
                  ws.setCancelReason("");
                  ws.setCancelTxId(id);
                }}
                onDisputeClick={(id) => {
                  ws.setDialogError("");
                  ws.setDisputeReason("");
                  ws.setDisputeTxId(id);
                }}
                onReviewClick={ws.setReviewTarget}
              />
            ))
          )}
        </div>
      )}

      <TransactionDialogs
        busy={Boolean(ws.busyId)}
        dialogError={ws.dialogError}
        pendingRequestAction={ws.pendingRequestAction}
        confirmingTransaction={ws.confirmingTransaction}
        cancellingTransaction={ws.cancellingTransaction}
        disputingTransaction={ws.disputingTransaction}
        cancellationPartnerConfirmed={ws.cancellationPartnerConfirmed}
        cancelReason={ws.cancelReason}
        disputeReason={ws.disputeReason}
        reviewTarget={ws.reviewTarget}
        onCancelReasonChange={ws.setCancelReason}
        onDisputeReasonChange={ws.setDisputeReason}
        onCloseRequestAction={() => {
          ws.setPendingRequestAction(null);
          ws.setDialogError("");
        }}
        onConfirmRequestAction={() => void ws.handleConfirmedRequestAction()}
        onCloseConfirmTx={() => {
          ws.setConfirmTxId(null);
          ws.setDialogError("");
        }}
        onConfirmTx={() => void ws.handleConfirmTransaction()}
        onCloseCancelTx={() => {
          ws.setCancelTxId(null);
          ws.setCancelReason("");
          ws.setDialogError("");
        }}
        onConfirmCancelTx={() => void ws.handleCancelTransaction()}
        onCloseDisputeTx={() => {
          ws.setDisputeTxId(null);
          ws.setDisputeReason("");
          ws.setDialogError("");
        }}
        onConfirmDisputeTx={() => void ws.handleDisputeTransaction()}
        onCloseReview={() => ws.setReviewTarget(null)}
        onReviewSuccess={() => void ws.refreshTransactions()}
      />
    </div>
  );
}
