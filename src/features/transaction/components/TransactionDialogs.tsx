"use client";

import { ConfirmDialog } from "@/components/ui";
import { ReviewModal } from "@/features/review/components/ReviewModal";
import { TRANSACTION_TYPE } from "@/lib/constants";
import type { TransactionDTO } from "@/features/transaction/service";
import { DisputeModal } from "./DisputeModal";
import type { PendingRequestAction, ReviewTarget } from "./types";

export interface TransactionDialogsProps {
  busy: boolean;
  dialogError: string;
  pendingRequestAction: PendingRequestAction | null;
  confirmingTransaction?: TransactionDTO;
  cancellingTransaction?: TransactionDTO;
  disputingTransaction?: TransactionDTO;
  cancellationPartnerConfirmed: boolean;
  cancelReason: string;
  disputeReason: string;
  reviewTarget: ReviewTarget | null;
  onCancelReasonChange: (value: string) => void;
  onDisputeReasonChange: (value: string) => void;
  onCloseRequestAction: () => void;
  onConfirmRequestAction: () => void;
  onCloseConfirmTx: () => void;
  onConfirmTx: () => void;
  onCloseCancelTx: () => void;
  onConfirmCancelTx: () => void;
  onCloseDisputeTx: () => void;
  onConfirmDisputeTx: () => void;
  onCloseReview: () => void;
  onReviewSuccess: () => void;
}

function DialogErrorBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-200"
    >
      {message}
    </p>
  );
}

export function TransactionDialogs({
  busy,
  dialogError,
  pendingRequestAction,
  confirmingTransaction,
  cancellingTransaction,
  disputingTransaction,
  cancellationPartnerConfirmed,
  cancelReason,
  disputeReason,
  reviewTarget,
  onCancelReasonChange,
  onDisputeReasonChange,
  onCloseRequestAction,
  onConfirmRequestAction,
  onCloseConfirmTx,
  onConfirmTx,
  onCloseCancelTx,
  onConfirmCancelTx,
  onCloseDisputeTx,
  onConfirmDisputeTx,
  onCloseReview,
  onReviewSuccess,
}: TransactionDialogsProps) {
  return (
    <>
      <ConfirmDialog
        open={Boolean(pendingRequestAction)}
        onClose={onCloseRequestAction}
        onConfirm={onConfirmRequestAction}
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
        isLoading={busy}
      >
        <DialogErrorBanner message={dialogError} />
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(confirmingTransaction)}
        onClose={onCloseConfirmTx}
        onConfirm={onConfirmTx}
        title="Xác nhận hoàn tất giao dịch?"
        description={
          confirmingTransaction?.type === TRANSACTION_TYPE.EXCHANGE
            ? "Khi cả hai bên xác nhận, giao dịch hoàn tất và cả hai thiết bị sẽ chuyển sang trạng thái Đã trao đổi."
            : "Xác nhận phần giao dịch của bạn. Giao dịch chỉ hoàn tất khi cả người mua và người bán cùng xác nhận."
        }
        confirmLabel="Xác nhận giao dịch"
        isLoading={busy}
      >
        <DialogErrorBanner message={dialogError} />
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(cancellingTransaction)}
        onClose={onCloseCancelTx}
        onConfirm={onConfirmCancelTx}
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
        isLoading={busy}
      >
        <div className="space-y-3">
          <p className="dark:text-[#cbbdb2]">
            {cancellationPartnerConfirmed
              ? "Đối tác đã xác nhận. Cần nêu rõ lý do trước khi hủy."
              : "Bạn có thể cung cấp lý do để đối tác nắm được việc hủy giao dịch."}
          </p>
          <textarea
            value={cancelReason}
            onChange={(event) => onCancelReasonChange(event.target.value)}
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
          <DialogErrorBanner message={dialogError} />
        </div>
      </ConfirmDialog>

      <DisputeModal
        open={Boolean(disputingTransaction)}
        listingTitle={disputingTransaction?.listing.title}
        reason={disputeReason}
        errorMessage={dialogError}
        isLoading={busy}
        onReasonChange={onDisputeReasonChange}
        onClose={onCloseDisputeTx}
        onConfirm={onConfirmDisputeTx}
      />

      {reviewTarget && (
        <ReviewModal
          open={Boolean(reviewTarget)}
          onClose={onCloseReview}
          transactionId={reviewTarget.transactionId}
          partnerName={reviewTarget.partnerName}
          listingTitle={reviewTarget.listingTitle}
          onSuccess={onReviewSuccess}
        />
      )}
    </>
  );
}
