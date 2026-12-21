"use client";

import { Button } from "@/components/ui";
import { BellIcon, CheckIcon, StarIcon } from "@/components/ui/Icons";
import type { ReviewTarget } from "./types";

export interface TransactionCardActionsProps {
  transactionId: string;
  listingTitle: string;
  partnerName: string;
  inProgress: boolean;
  completed: boolean;
  myConfirmed: boolean;
  otherConfirmed: boolean;
  recentlyReminded: boolean;
  isBusy: boolean;
  myReviewRating?: number;
  onConfirmClick: (txId: string) => void;
  onRemindClick: (txId: string) => void;
  onCancelClick: (txId: string) => void;
  onDisputeClick: (txId: string) => void;
  onReviewClick: (target: ReviewTarget) => void;
}

export function TransactionCardActions({
  transactionId,
  listingTitle,
  partnerName,
  inProgress,
  completed,
  myConfirmed,
  otherConfirmed,
  recentlyReminded,
  isBusy,
  myReviewRating,
  onConfirmClick,
  onRemindClick,
  onCancelClick,
  onDisputeClick,
  onReviewClick,
}: TransactionCardActionsProps) {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      {inProgress && (
        <>
          {!myConfirmed ? (
            <Button
              variant="primary"
              size="sm"
              disabled={isBusy}
              onClick={() => onConfirmClick(transactionId)}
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
              <span className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                Bạn đã xác nhận · Chờ bên kia
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={isBusy || recentlyReminded}
                onClick={() => onRemindClick(transactionId)}
              >
                <span className="inline-flex items-center gap-1">
                  <BellIcon className="h-3.5 w-3.5 shrink-0" />
                  {recentlyReminded ? "Đã nhắc gần đây" : "Nhắc đối tác"}
                </span>
              </Button>
            </>
          )}

          <Button
            variant="danger"
            size="sm"
            disabled={isBusy}
            onClick={() => onCancelClick(transactionId)}
          >
            Hủy giao dịch
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={isBusy}
            onClick={() => onDisputeClick(transactionId)}
          >
            Báo tranh chấp
          </Button>
        </>
      )}

      {completed &&
        (myReviewRating !== undefined ? (
          <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 ring-1 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-500/30">
            <StarIcon
              filled
              className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400"
            />
            Đã đánh giá ({myReviewRating}/5)
          </span>
        ) : (
          <Button
            variant="primary"
            size="sm"
            onClick={() =>
              onReviewClick({
                transactionId,
                partnerName,
                listingTitle,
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
  );
}
