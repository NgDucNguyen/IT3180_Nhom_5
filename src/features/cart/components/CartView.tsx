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
import { ExchangeSwapIcon, HeartIcon } from "@/components/ui/Icons";
import { useAppSession } from "./AppSessionProvider";
import type { CartItemDTO, CartSummaryDTO } from "@/features/cart/types";

export interface CartViewProps {
  initialCart: CartSummaryDTO;
}

function summarize(items: CartItemDTO[]): CartSummaryDTO {
  let availableCount = 0;
  let totalAmount = 0;
  for (const item of items) {
    if (item.available) {
      availableCount += 1;
      totalAmount += item.listing.price;
    }
  }
  return {
    items,
    totalCount: items.length,
    availableCount,
    totalAmount,
  };
}

/**
 * Giao diện trang "Tin đã lưu" (/saved và /cart).
 * Danh sách tin thiết bị người dùng đã thả tim quan tâm, hỗ trợ xem chi tiết,
 * so sánh, dọn tin đã bán hoặc bỏ lưu từng tin.
 */
export function CartView({ initialCart }: CartViewProps) {
  const { refreshCart, removeFromCart } = useAppSession();
  const [cart, setCart] = useState<CartSummaryDTO>(initialCart);
  const [busyListingId, setBusyListingId] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState("");

  const unavailableCount = cart.totalCount - cart.availableCount;

  async function handleRemoveItem(listingId: string) {
    if (busyListingId) return;
    setBusyListingId(listingId);
    setError("");
    const result = await removeFromCart(listingId);
    setBusyListingId(null);

    if (!result.ok) {
      setError(result.message ?? "Không thể bỏ lưu tin đăng này.");
      return;
    }

    setCart((prev) =>
      summarize(prev.items.filter((item) => item.listingId !== listingId)),
    );
  }

  async function handleClearCart(onlyUnavailable: boolean) {
    if (clearing) return;
    setClearing(true);
    setError("");
    try {
      const response = await fetch(
        onlyUnavailable ? "/api/cart?onlyUnavailable=true" : "/api/cart",
        {
          method: "DELETE",
          credentials: "same-origin",
        },
      );
      if (!response.ok) {
        const body = (await response.json()) as {
          error?: { message?: string };
        };
        setError(body.error?.message ?? "Không thể dọn danh sách tin đã lưu.");
        return;
      }

      setCart((prev) =>
        onlyUnavailable
          ? summarize(prev.items.filter((item) => item.available))
          : summarize([]),
      );
      await refreshCart();
      setConfirmClearOpen(false);
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setClearing(false);
    }
  }

  if (cart.items.length === 0) {
    return (
      <EmptyState
        icon={<HeartIcon className="h-7 w-7 text-[#7c4a2d]" />}
        title="Bạn chưa lưu tin đăng nào"
        description="Hãy bấm biểu tượng trái tim trên các thiết bị bạn quan tâm để dễ dàng theo dõi, so sánh và liên hệ người bán sau."
        actionLabel="Khám phá thiết bị ngay"
        actionHref="/listings"
      />
    );
  }

  return (
    <div className="space-y-5">
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e7dfd8] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 text-sm text-[#57493f]">
          <span>
            Đang lưu{" "}
            <strong className="font-extrabold text-[#222222]">
              {cart.totalCount}
            </strong>{" "}
            tin
          </span>
          <span className="text-[#c8b6a6]">•</span>
          <span className="font-semibold text-emerald-700">
            {cart.availableCount} tin đang mở bán
          </span>
          {unavailableCount > 0 && (
            <>
              <span className="text-[#c8b6a6]">•</span>
              <span className="font-medium text-amber-700">
                {unavailableCount} tin đã bán hoặc không còn hiệu lực
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {unavailableCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              disabled={clearing}
              onClick={() => void handleClearCart(true)}
            >
              Dọn tin đã đóng
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            disabled={clearing}
            onClick={() => setConfirmClearOpen(true)}
            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
          >
            Xóa tất cả
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {cart.items.map((item, index) => {
          const images = resolveListingImages(undefined, item.listing.imagesJson);
          const cover = images[0];
          const isRemoving = busyListingId === item.listingId;

          return (
            <div
              key={item.id}
              style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
              className="animate-elade-fade-up"
            >
            <Card
              className={`elade-card-hover rounded-2xl p-4 shadow-2xs ${
                item.available
                  ? "border-[#e7dfd8] bg-white hover:border-[#c8b6a6]"
                  : "border-amber-200 bg-amber-50/40"
              }`}
            >
              <div className="flex gap-4">
                <Link
                  href={`/listings/${item.listingId}`}
                  className="h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-[#f6f4f2]"
                >
                  <img
                    src={cover}
                    alt={item.listing.title}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge
                        status={item.listing.condition}
                        entity="condition"
                        showDot={false}
                      />
                      {!item.available && (
                        <StatusBadge
                          status={item.listing.status}
                          entity="listing"
                        />
                      )}
                      {item.listing.allowExchange && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                          <ExchangeSwapIcon className="h-3 w-3 shrink-0" />
                          Trao đổi
                        </span>
                      )}
                    </div>

                    <h2 className="mt-1.5 line-clamp-2 text-sm font-bold text-[#222222]">
                      <Link
                        href={`/listings/${item.listingId}`}
                        className="hover:text-[#7c4a2d]"
                      >
                        {item.listing.title}
                      </Link>
                    </h2>

                    <div className="mt-1">
                      <PriceText amount={item.listing.price} size="md" />
                    </div>

                    <p className="mt-1 text-xs text-[#6b5e55]">
                      Người bán:{" "}
                      <Link
                        href={`/users/${item.listing.seller.id}`}
                        className="font-semibold text-[#3e2723] hover:text-[#7c4a2d]"
                      >
                        {item.listing.seller.fullName}
                      </Link>
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#f2ece7]">
                    {item.available ? (
                      <Link
                        href={`/listings/${item.listingId}`}
                        className="inline-flex items-center justify-center rounded-xl bg-[#7c4a2d] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#633922]"
                      >
                        Xem &amp; Liên hệ →
                      </Link>
                    ) : (
                      <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                        Không còn mở bán
                      </span>
                    )}

                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isRemoving}
                      onClick={() => void handleRemoveItem(item.listingId)}
                      className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    >
                      {isRemoving ? "Đang gỡ..." : "Bỏ lưu"}
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={() => void handleClearCart(false)}
        title="Xóa toàn bộ tin đã lưu?"
        description="Tất cả tin đăng bạn đã đánh dấu yêu thích sẽ bị xóa khỏi danh sách này."
        confirmLabel="Xóa tất cả"
        confirmVariant="danger"
        isLoading={clearing}
      />
    </div>
  );
}
