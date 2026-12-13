"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  PriceText,
  StatusBadge,
  resolveListingImages,
} from "@/components/ui";
import { ShoppingBagIcon, StorefrontIcon } from "@/components/ui/Icons";
import { LISTING_STATUS, PURCHASE_REQUEST_STATUS } from "@/lib/constants";
import type { PurchaseRequestDTO } from "@/features/purchase/service";
import { PurchaseRequestButton } from "./PurchaseRequestButton";

export interface BuyerRequestsViewProps {
  requests: PurchaseRequestDTO[];
  filtered?: boolean;
}

export function BuyerRequestsView({ requests, filtered = false }: BuyerRequestsViewProps) {
  const router = useRouter();
  const submitting = useRef(false);
  const [refreshing, startRefresh] = useTransition();
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleCancel() {
    if (!cancelTargetId || submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        `/api/purchase-requests/${encodeURIComponent(cancelTargetId)}/cancel`,
        {
          method: "PATCH",
          credentials: "same-origin",
        },
      );
      const body = (await response.json()) as {
        data?: PurchaseRequestDTO;
        error?: { message?: string };
      };
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok || !body.data) {
        setError(body.error?.message ?? "Không thể hủy yêu cầu mua.");
        // Tải trạng thái mới nếu người bán đã phản hồi trước thao tác hủy.
        if (response.status === 409 || response.status === 404) {
          setCancelTargetId(null);
          startRefresh(() => router.refresh());
        }
        return;
      }
      setCancelTargetId(null);
      setNotice("Đã hủy yêu cầu mua.");
      // Nạp lại cả tổng số và trang hiện tại, tránh giữ mục đã hủy trong bộ lọc PENDING.
      startRefresh(() => router.refresh());
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <div className="space-y-4" aria-busy={pending || refreshing}>
      {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {requests.length === 0 && <EmptyState
        icon={<ShoppingBagIcon className="h-7 w-7 text-[#7c4a2d]" />}
        title={filtered ? "Chưa có yêu cầu ở trạng thái này" : "Bạn chưa gửi yêu cầu mua nào"}
        description="Bạn có thể chọn trạng thái khác hoặc khám phá thiết bị để gửi yêu cầu mua."
        actionLabel={filtered ? "Xem tất cả yêu cầu" : "Khám phá thiết bị"}
        actionHref={filtered ? "/buyer/requests" : "/listings"}
      />}

      {requests.map((req) => {
        const images = resolveListingImages(undefined, req.listing.imagesJson);
        const shopName = req.listing.seller.shop?.name ?? req.listing.seller.fullName;
        const canCancel = req.status === PURCHASE_REQUEST_STATUS.PENDING;

        return (
          <Card
            key={req.id}
            className="rounded-2xl border-slate-200 p-4 shadow-xs sm:p-5"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <Link
                href={`/listings/${req.listingId}`}
                className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:w-32"
              >
                <img
                  src={images[0]}
                  alt={req.listing.title}
                  className="h-full w-full object-cover"
                />
              </Link>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={req.status} entity="purchaseRequest" />
                  <Link
                    href={`/users/${req.listing.seller.id}`}
                    className="inline-flex items-center gap-1 rounded-md bg-[#faf7f4] px-2 py-0.5 text-[11px] font-semibold text-[#57493f] hover:bg-[#f5ece4] hover:text-[#7c4a2d]"
                  >
                    <StorefrontIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>{shopName}</span>
                  </Link>
                </div>

                <h2 className="line-clamp-1 text-base font-bold text-slate-900">
                  <Link
                    href={`/listings/${req.listingId}`}
                    className="hover:text-indigo-600"
                  >
                    {req.listing.title}
                  </Link>
                </h2>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span>
                    Giá đề xuất của bạn:{" "}
                    <PriceText amount={req.offeredPrice} size="sm" />
                  </span>
                  <span>
                    Giá niêm yết:{" "}
                    <strong className="text-slate-700">
                      <PriceText amount={req.listing.price} size="sm" />
                    </strong>
                  </span>
                </div>

                {req.message && (
                  <p className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
                    Lời nhắn: &ldquo;{req.message}&rdquo;
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                {req.transaction && (
                  <Link
                    href="/transactions"
                    className="inline-flex items-center rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-indigo-500"
                  >
                    Mở Giao dịch →
                  </Link>
                )}

                {canCancel && (
                  <Button
                    variant="danger"
                    size="sm"
                    disabled={pending || refreshing}
                    onClick={() => { setError(""); setCancelTargetId(req.id); }}
                  >
                    Hủy yêu cầu
                  </Button>
                )}
                {(req.status === PURCHASE_REQUEST_STATUS.CANCELLED || req.status === PURCHASE_REQUEST_STATUS.REJECTED)
                  && req.listing.status === LISTING_STATUS.ACTIVE && (
                    <PurchaseRequestButton
                      listingId={req.listingId} listingTitle={req.listing.title}
                      price={req.listing.price} sellerId={req.listing.sellerId}
                      isAvailableForDeal={true} label="Gửi lại yêu cầu"
                    />
                  )}
              </div>
            </div>
          </Card>
        );
      })}

      <ConfirmDialog
        open={Boolean(cancelTargetId)}
        onClose={() => { if (!submitting.current) setCancelTargetId(null); }}
        onConfirm={() => void handleCancel()}
        title="Hủy yêu cầu mua này?"
        description="Yêu cầu sẽ chuyển sang trạng thái Đã hủy và không thể khôi phục."
        confirmLabel="Xác nhận hủy"
        confirmVariant="danger"
        isLoading={pending}
      >
        {error ? <p role="alert" className="text-sm text-rose-700">{error}</p> : undefined}
      </ConfirmDialog>
    </div>
  );
}
