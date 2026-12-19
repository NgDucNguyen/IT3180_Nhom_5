"use client";

import Link from "next/link";
import {
  Button,
  Card,
  PriceText,
  StatusBadge,
  resolveListingImages,
} from "@/components/ui";
import {
  BellIcon,
  CheckIcon,
  ExchangeSwapIcon,
  ShoppingBagIcon,
  StarIcon,
} from "@/components/ui/Icons";
import { evaluateTransactionDeadline } from "@/features/transaction/rules";
import {
  TRANSACTION_STATUS,
  TRANSACTION_TIMEOUT_MS,
  TRANSACTION_TYPE,
} from "@/lib/constants";
import type { TransactionDTO } from "@/features/transaction/service";
import { TransactionTimeline } from "./TransactionTimeline";

export interface TransactionCardProps {
  transaction: TransactionDTO;
  currentUserId: string;
  nowMs: number | null;
  isBusy: boolean;
  onConfirmClick: (txId: string) => void;
  onRemindClick: (txId: string) => void;
  onCancelClick: (txId: string) => void;
  onDisputeClick: (txId: string) => void;
  onReviewClick: (target: {
    transactionId: string;
    partnerName: string;
    listingTitle: string;
  }) => void;
}

export function TransactionCard({
  transaction: tx,
  currentUserId,
  nowMs,
  isBusy,
  onConfirmClick,
  onRemindClick,
  onCancelClick,
  onDisputeClick,
  onReviewClick,
}: TransactionCardProps) {
  const amIBuyer = tx.buyerId === currentUserId;
  const myConfirmed = amIBuyer ? tx.buyerConfirmed : tx.sellerConfirmed;
  const otherConfirmed = amIBuyer ? tx.sellerConfirmed : tx.buyerConfirmed;
  const inProgress = tx.status === TRANSACTION_STATUS.IN_PROGRESS;
  const disputed = tx.status === TRANSACTION_STATUS.DISPUTED;
  const completed = tx.status === TRANSACTION_STATUS.COMPLETED;
  const cover = resolveListingImages(undefined, tx.listing.imagesJson)[0];
  const myReview = tx.reviews?.find((r) => r.reviewerId === currentUserId);
  const partnerName = amIBuyer ? tx.seller.fullName : tx.buyer.fullName;
  const deadlineInfo =
    nowMs !== null
      ? evaluateTransactionDeadline(
          {
            status: tx.status,
            buyerConfirmed: tx.buyerConfirmed,
            sellerConfirmed: tx.sellerConfirmed,
            createdAt: tx.createdAt,
            firstConfirmedAt: tx.firstConfirmedAt,
          },
          new Date(nowMs),
        )
      : null;
  const recentlyReminded = Boolean(
    nowMs !== null &&
      tx.lastRemindedAt &&
      nowMs - new Date(tx.lastRemindedAt).getTime() <
        TRANSACTION_TIMEOUT_MS.REMINDER_COOLDOWN,
  );

  return (
    <Card className="rounded-2xl border-[#e7dfd8] p-4 shadow-2xs sm:p-5 dark:border-[#362b25] dark:bg-[#1e1815]">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex gap-3.5">
          <Link
            href={`/listings/${tx.listingId}`}
            className="hidden h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#f6f4f2] sm:block dark:bg-[#27201c]"
          >
            <img
              src={cover}
              alt={tx.listing.title}
              className="h-full w-full object-cover"
            />
          </Link>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                status={tx.status}
                entity="transaction"
                customLabel={disputed ? "Đang tranh chấp" : undefined}
              />
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  amIBuyer
                    ? "bg-[#f5ece4] text-[#7c4a2d] dark:bg-[#36271f] dark:text-[#e3a77c]"
                    : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                }`}
              >
                {amIBuyer ? "Vai trò: Người mua" : "Vai trò: Người bán"}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-[#faf7f4] px-2 py-0.5 text-[11px] font-semibold text-[#57493f] dark:bg-[#27201c] dark:text-[#cbbdb2]">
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
              <span className="text-[11px] text-[#8c7a6b] dark:text-[#b8a89c]">
                {new Date(tx.createdAt).toLocaleDateString("vi-VN")}
              </span>
            </div>

            <h3 className="text-base font-extrabold text-[#222222] dark:text-[#f5efe9]">
              <Link
                href={`/listings/${tx.listingId}`}
                className="hover:text-[#7c4a2d] dark:hover:text-[#e3a77c]"
              >
                {tx.listing.title}
              </Link>
            </h3>

            {tx.secondaryListing && (
              <p className="flex flex-wrap items-center gap-1 text-xs font-medium text-violet-700 dark:text-violet-300">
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
                    <PriceText amount={tx.exchangeOffer.cashTopUp} size="sm" />
                  </>
                )}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6b5e55] dark:text-[#b8a89c]">
              <span>
                Người bán:{" "}
                <Link
                  href={`/users/${tx.seller.id}`}
                  className="font-bold text-[#3e2723] hover:text-[#7c4a2d] dark:text-[#f5efe9] dark:hover:text-[#e3a77c]"
                >
                  {tx.seller.fullName}
                </Link>
                {tx.seller.phone ? ` (${tx.seller.phone})` : ""}
              </span>
              <span>
                Người mua:{" "}
                <Link
                  href={`/users/${tx.buyer.id}`}
                  className="font-bold text-[#3e2723] hover:text-[#7c4a2d] dark:text-[#f5efe9] dark:hover:text-[#e3a77c]"
                >
                  {tx.buyer.fullName}
                </Link>
                {tx.buyer.phone ? ` (${tx.buyer.phone})` : ""}
              </span>
              {tx.purchaseRequest && (
                <span>
                  Giá thỏa thuận:{" "}
                  <PriceText amount={tx.purchaseRequest.offeredPrice} size="sm" />
                </span>
              )}
            </div>

            <TransactionTimeline
              buyerConfirmed={tx.buyerConfirmed}
              sellerConfirmed={tx.sellerConfirmed}
              inProgress={inProgress}
              disputed={disputed}
              disputeReason={tx.disputeReason}
              resolutionType={tx.resolutionType}
              resolutionReason={tx.resolutionReason}
              deadlineInfo={deadlineInfo}
            />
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
                  onClick={() => onConfirmClick(tx.id)}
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
                    onClick={() => onRemindClick(tx.id)}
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
                onClick={() => onCancelClick(tx.id)}
              >
                Hủy giao dịch
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={isBusy}
                onClick={() => onDisputeClick(tx.id)}
              >
                Báo tranh chấp
              </Button>
            </>
          )}

          {completed &&
            (myReview ? (
              <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 ring-1 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-500/30">
                <StarIcon
                  filled
                  className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400"
                />
                Đã đánh giá ({myReview.rating}/5)
              </span>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  onReviewClick({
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
}
