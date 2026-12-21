"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";
import { ROLES } from "@/lib/constants";
import { useAppSession } from "./AppSessionProvider";

export interface AddToCartButtonProps {
  listingId: string;
  sellerId?: string | null;
  disabled?: boolean;
  variant?: "heart" | "card" | "detail";
}

function HeartSvg({ filled }: { filled: boolean }) {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

/**
 * Nút "Lưu tin" (biểu tượng Trái tim) dùng trên ListingCard và trang chi tiết.
 * Kết nối trực tiếp tới /api/cart (Tin đã lưu) và tự ẩn với Quản trị viên hoặc tin của chính mình.
 */
export function AddToCartButton({
  listingId,
  sellerId,
  disabled = false,
  variant = "heart",
}: AddToCartButtonProps) {
  const router = useRouter();
  const { user, cartListingIds, addToCart, removeFromCart } = useAppSession();
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<string>("");

  const isAdmin = user?.role === ROLES.ADMIN;
  const isOwnListing = Boolean(user && sellerId && user.id === sellerId);
  const isSaved = cartListingIds.has(listingId);

  if (isAdmin) return null;

  async function handleToggle(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (pending || disabled || isOwnListing) return;
    setPending(true);
    setFeedback("");

    const result = isSaved
      ? await removeFromCart(listingId)
      : await addToCart(listingId);

    setPending(false);

    if (result.unauthenticated) {
      router.push("/login");
      return;
    }

    if (!result.ok && result.message) {
      setFeedback(result.message);
    }
  }

  if (isOwnListing) {
    if (variant === "heart") return null;
    if (variant === "card") {
      return (
        <span className="inline-flex items-center rounded-lg bg-[#f6f4f2] px-2.5 py-1 text-[11px] font-medium text-[#8c7a6b]">
          Tin của bạn
        </span>
      );
    }
    return null;
  }

  if (variant === "heart") {
    return (
      <div className="relative inline-flex flex-col items-end">
        <button
          type="button"
          onClick={handleToggle}
          disabled={pending || disabled}
          aria-pressed={isSaved}
          aria-label={isSaved ? "Bỏ lưu tin này" : "Lưu tin này"}
          title={
            feedback ||
            (isSaved ? "Đã lưu - bấm để bỏ lưu" : "Lưu tin yêu thích")
          }
          className={`inline-flex h-8 w-8 items-center justify-center rounded-full shadow-sm backdrop-blur-xs transition-all duration-200 active:scale-90 disabled:opacity-50 ${
            isSaved
              ? "animate-elade-heart-pop bg-white text-[#d0021b] ring-1 ring-rose-200 hover:scale-110"
              : "bg-white/90 text-[#57493f] hover:scale-110 hover:bg-white hover:text-[#d0021b]"
          }`}
        >
          <HeartSvg filled={isSaved} />
        </button>
        {feedback && (
          <div
            role="alert"
            className="mt-1 max-w-44 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-right text-[10px] font-semibold text-rose-700 shadow-md"
          >
            {feedback}
          </div>
        )}
      </div>
    );
  }

  if (variant === "card") {
    return (
      <div className="flex flex-col items-end gap-1">
        <button
          type="button"
          onClick={handleToggle}
          disabled={pending || disabled}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
            isSaved
              ? "border border-rose-200 bg-rose-50 text-[#d0021b] hover:bg-rose-100"
              : "border border-[#e7dfd8] bg-white text-[#57493f] hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
          }`}
          title={isSaved ? "Bấm để bỏ lưu tin" : "Lưu tin quan tâm"}
        >
          <HeartSvg filled={isSaved} />
          <span>{pending ? "..." : isSaved ? "Đã lưu" : "Lưu tin"}</span>
        </button>
        {feedback && (
          <span className="text-[10px] font-medium text-rose-600">{feedback}</span>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="md"
          disabled={pending || disabled}
          onClick={handleToggle}
          className={
            isSaved
              ? "flex-1 border-rose-200 bg-rose-50 text-[#d0021b] hover:bg-rose-100"
              : "flex-1"
          }
        >
          <HeartSvg filled={isSaved} />
          <span>
            {pending
              ? "Đang cập nhật..."
              : isSaved
                ? "Đã lưu tin"
                : "Lưu tin"}
          </span>
        </Button>

        {isSaved && (
          <Link
            href="/saved"
            className="inline-flex items-center justify-center rounded-xl border border-[#e7dfd8] bg-[#faf7f4] px-3.5 py-2 text-xs font-bold text-[#7c4a2d] transition hover:bg-[#f5ece4]"
          >
            Xem tin đã lưu →
          </Link>
        )}
      </div>

      {feedback && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {feedback}
        </p>
      )}
    </div>
  );
}
