"use client";

import { CheckIcon } from "@/components/ui/Icons";
import type { TransactionDeadlineEvaluation } from "@/features/transaction/rules";
import type { TransactionResolutionType } from "@/lib/constants";
import { formatRemainingDuration, RESOLUTION_LABELS } from "./utils";

function PendingCircleIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className="h-3 w-3 shrink-0"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8" />
    </svg>
  );
}

export interface TransactionTimelineProps {
  buyerConfirmed: boolean;
  sellerConfirmed: boolean;
  inProgress: boolean;
  disputed: boolean;
  disputeReason?: string | null;
  resolutionType?: string | null;
  resolutionReason?: string | null;
  deadlineInfo: TransactionDeadlineEvaluation | null;
}

export function TransactionTimeline({
  buyerConfirmed,
  sellerConfirmed,
  inProgress,
  disputed,
  disputeReason,
  resolutionType,
  resolutionReason,
  deadlineInfo,
}: TransactionTimelineProps) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px]">
        <span
          className={
            buyerConfirmed
              ? "inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300"
              : "inline-flex items-center gap-1 text-[#8c7a6b] dark:text-[#b8a89c]"
          }
        >
          {buyerConfirmed ? (
            <>
              <CheckIcon className="h-3 w-3 shrink-0" />
              Người mua đã xác nhận
            </>
          ) : (
            <>
              <PendingCircleIcon />
              Chờ Người mua xác nhận
            </>
          )}
        </span>
        <span
          className={
            sellerConfirmed
              ? "inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300"
              : "inline-flex items-center gap-1 text-[#8c7a6b] dark:text-[#b8a89c]"
          }
        >
          {sellerConfirmed ? (
            <>
              <CheckIcon className="h-3 w-3 shrink-0" />
              Người bán đã xác nhận
            </>
          ) : (
            <>
              <PendingCircleIcon />
              Chờ Người bán xác nhận
            </>
          )}
        </span>
      </div>

      {inProgress && deadlineInfo?.action === "WAIT_BOTH" && (
        <p className="rounded-lg bg-amber-50/80 px-2.5 py-1 text-[11px] font-medium text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
          Tự động hủy và mở lại tin nếu chưa bên nào xác nhận sau:{" "}
          <strong>còn {formatRemainingDuration(deadlineInfo.remainingMs)}</strong>
        </p>
      )}
      {inProgress && deadlineInfo?.action === "WAIT_PARTNER" && (
        <p className="rounded-lg bg-sky-50/80 px-2.5 py-1 text-[11px] font-medium text-sky-800 dark:bg-sky-950/50 dark:text-sky-200">
          Tự động hoàn tất nếu đối tác không phản hồi sau:{" "}
          <strong>còn {formatRemainingDuration(deadlineInfo.remainingMs)}</strong>
        </p>
      )}
      {disputed && (
        <div className="max-w-2xl rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-200">
          <p className="font-bold">
            Đếm ngược đã tạm dừng trong khi Admin xử lý tranh chấp.
          </p>
          {disputeReason && <p className="mt-1">Lý do: {disputeReason}</p>}
        </div>
      )}
      {resolutionType && (
        <div className="max-w-2xl rounded-lg bg-[#faf7f4] px-3 py-2 text-xs text-[#57493f] dark:bg-[#27201c] dark:text-[#d8cbc0]">
          <strong>
            Kết quả:{" "}
            {RESOLUTION_LABELS[resolutionType as TransactionResolutionType] ??
              resolutionType}
          </strong>
          {resolutionReason && (
            <p className="mt-1">Lý do: {resolutionReason}</p>
          )}
        </div>
      )}
    </div>
  );
}
