"use client";

import Link from "next/link";
import type { Dispatch, SetStateAction } from "react";
import { Button, Card, EmptyState, StatusBadge } from "@/components/ui";
import { HandshakeIcon } from "@/components/ui/Icons";
import { evaluateTransactionDeadline } from "@/features/transaction/rules";
import { TRANSACTION_STATUS, TRANSACTION_TYPE } from "@/lib/constants";
import type { AdminInProgressTxItem } from "@/features/admin/components/AdminDashboard";
import type { UsersConfirmAction } from "@/features/admin/components/UsersTab";

function formatDeadlineShort(ms: number): string {
  const totalHours = Math.max(1, Math.ceil(ms / (60 * 60 * 1000)));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 0) return hours > 0 ? `${days} ngày ${hours} giờ` : `${days} ngày`;
  return `${hours} giờ`;
}

export interface TransactionsAdminTabProps {
  inProgressTxs: AdminInProgressTxItem[];
  txCancelReasons: Record<string, string>;
  setTxCancelReasons: Dispatch<SetStateAction<Record<string, string>>>;
  busyKey: string | null;
  onCompleteTransaction: (txId: string) => Promise<void>;
  onCancelStaleTransaction: (txId: string) => Promise<void>;
  onConfirmAction: (action: UsersConfirmAction) => void;
}

export function TransactionsAdminTab({
  inProgressTxs,
  txCancelReasons,
  setTxCancelReasons,
  busyKey,
  onCompleteTransaction,
  onCancelStaleTransaction,
  onConfirmAction,
}: TransactionsAdminTabProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#e7dfd8] bg-[#faf7f4] px-4 py-3 text-xs text-[#57493f]">
        <p className="inline-flex items-center gap-1.5 font-extrabold text-[#3e2723]">
          <HandshakeIcon className="h-4 w-4 shrink-0 text-[#7c4a2d]" />
          <span>Cơ chế xử lý giao dịch treo tự động</span>
        </p>
        <p className="mt-1 leading-relaxed">
          Giao dịch chưa bên nào xác nhận sẽ tự động hủy sau 7 ngày để mở lại tin đăng. Giao dịch đã có 1 bên xác nhận sẽ tự động hoàn tất sau 72 giờ nếu bên kia không phản hồi. Quản trị viên có thể hủy cưỡng chế ngay khi phát sinh tranh chấp.
        </p>
      </div>

      {inProgressTxs.length === 0 ? (
        <EmptyState
          icon={<HandshakeIcon className="h-7 w-7 text-[#7c4a2d]" />}
          title="Không có giao dịch nào đang xử lý"
          description="Các giao dịch đang chờ xác nhận 2 chiều hoặc bị treo sẽ hiển thị tại đây để Quản trị viên theo dõi."
        />
      ) : (
        <div className="space-y-3">
          {inProgressTxs.map((tx) => {
            const deadline = evaluateTransactionDeadline({
              status: tx.status,
              buyerConfirmed: tx.buyerConfirmed,
              sellerConfirmed: tx.sellerConfirmed,
              createdAt: tx.createdAt,
              firstConfirmedAt: tx.firstConfirmedAt,
            });

            return (
              <Card
                key={tx.id}
                className="space-y-3 rounded-2xl border-slate-200 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={tx.status} entity="transaction" />
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      {tx.type === TRANSACTION_TYPE.EXCHANGE
                        ? "Trao đổi"
                        : "Mua bán"}
                    </span>
                    {deadline.action === "WAIT_BOTH" && (
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        Tự hủy sau: còn {formatDeadlineShort(deadline.remainingMs)}
                      </span>
                    )}
                    {deadline.action === "WAIT_PARTNER" && (
                      <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
                        Tự hoàn tất sau: còn {formatDeadlineShort(deadline.remainingMs)}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-400">
                    Tạo lúc {new Date(tx.createdAt).toLocaleString("vi-VN")}
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-900">
                    <Link
                      href={`/listings/${tx.listing.id}`}
                      className="hover:text-[#7c4a2d]"
                    >
                      {tx.listing.title}
                    </Link>
                  </h3>
                  {tx.secondaryListing && (
                    <p className="text-xs font-medium text-violet-700">
                      Đổi kèm:{" "}
                      <Link
                        href={`/listings/${tx.secondaryListing.id}`}
                        className="underline"
                      >
                        {tx.secondaryListing.title}
                      </Link>
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span>
                      Người bán: <strong>{tx.seller.fullName}</strong> (
                      {tx.seller.email}) -{" "}
                      {tx.sellerConfirmed ? "Đã xác nhận" : "Chưa xác nhận"}
                    </span>
                    <span>
                      Người mua: <strong>{tx.buyer.fullName}</strong> (
                      {tx.buyer.email}) -{" "}
                      {tx.buyerConfirmed ? "Đã xác nhận" : "Chưa xác nhận"}
                    </span>
                  </div>
                </div>

                {tx.status === TRANSACTION_STATUS.DISPUTED && (
                  <div className="mb-2 space-y-1 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-amber-600 px-2 py-0.5 font-semibold text-white">
                        Đang tranh chấp
                      </span>
                      {tx.disputedBy && (
                        <span>
                          Người gửi: <strong>{tx.disputedBy.fullName}</strong> (
                          {tx.disputedBy.email})
                        </span>
                      )}
                      {tx.disputedAt && (
                        <span>
                          Lúc: {new Date(tx.disputedAt).toLocaleString("vi-VN")}
                        </span>
                      )}
                    </div>
                    {tx.disputeReason && (
                      <p>Lý do tranh chấp: {tx.disputeReason}</p>
                    )}
                  </div>
                )}

                <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    placeholder={
                      tx.status === TRANSACTION_STATUS.DISPUTED
                        ? "Lý do phân xử (bắt buộc, tối đa 500 ký tự)..."
                        : "Lý do hủy giao dịch treo (tùy chọn)..."
                    }
                    value={txCancelReasons[tx.id] ?? ""}
                    onChange={(e) =>
                      setTxCancelReasons((prev) => ({
                        ...prev,
                        [tx.id]: e.target.value,
                      }))
                    }
                    className="h-9 flex-1 rounded-xl border border-slate-300 px-3 text-xs text-slate-800 focus:border-[#7c4a2d] focus:outline-none"
                  />
                  {tx.status === TRANSACTION_STATUS.DISPUTED && (
                    <button
                      type="button"
                      disabled={busyKey === `tx:${tx.id}`}
                      onClick={() =>
                        onConfirmAction({
                          title: "Chốt hoàn tất tranh chấp",
                          description:
                            "Xác nhận phân xử chốt hoàn tất giao dịch đang tranh chấp này?",
                          confirmLabel: "Chốt hoàn tất",
                          confirmVariant: "primary",
                          run: () => onCompleteTransaction(tx.id),
                        })
                      }
                      className="h-9 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      Chốt hoàn tất
                    </button>
                  )}
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={busyKey === `tx:${tx.id}`}
                    onClick={() =>
                      onConfirmAction({
                        title: "Hủy giao dịch & Mở lại tin",
                        description:
                          "Xác nhận hủy giao dịch đang xử lý và mở khóa thiết bị về trạng thái đang bán?",
                        confirmLabel: "Hủy giao dịch",
                        confirmVariant: "danger",
                        run: () => onCancelStaleTransaction(tx.id),
                      })
                    }
                  >
                    {busyKey === `tx:${tx.id}`
                      ? "Đang hủy..."
                      : "Hủy giao dịch & Mở lại tin"}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}