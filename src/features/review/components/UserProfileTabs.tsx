"use client";

import Link from "next/link";
import { useState } from "react";
import {
  EmptyUfoIllustration,
  ListingCard,
  UserAvatar,
  type ListingCardItem,
} from "@/components/ui";
import { CheckIcon, StarIcon } from "@/components/ui/Icons";
import type { UserReviewSummary } from "@/features/review/service";

export interface UserProfileTabsProps {
  activeListings: ListingCardItem[];
  soldListings: ListingCardItem[];
  reviewSummary: UserReviewSummary;
  isOwner?: boolean;
}

function renderStars(rating: number) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating} trên 5 sao`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <StarIcon
          key={star}
          filled={star <= rating}
          className={`h-3.5 w-3.5 shrink-0 ${
            star <= rating ? "text-amber-500" : "text-[#dfd5cc]"
          }`}
        />
      ))}
    </span>
  );
}

/**
 * Hai khối nội dung riêng biệt trên Trang cá nhân (/users/[id]):
 * 1. Card "Tất cả tin đăng" với pill chuyển "Tin đang hoạt động" / "Đã bán"
 * 2. Card "Đánh giá" với bộ lọc "Tất cả" / "Từ người mua" / "Từ người bán".
 */
export function UserProfileTabs({
  activeListings,
  soldListings,
  reviewSummary,
  isOwner = false,
}: UserProfileTabsProps) {
  const [listingTab, setListingTab] = useState<"active" | "sold">("active");
  const [reviewFilter, setReviewFilter] = useState<"all" | "buyer" | "seller">(
    "all",
  );

  const totalListings = activeListings.length + soldListings.length;
  const visibleListings =
    listingTab === "active" ? activeListings : soldListings;

  const buyerReviews = reviewSummary.items.filter(
    (r) => r.reviewerRole === "BUYER",
  );
  const sellerReviews = reviewSummary.items.filter(
    (r) => r.reviewerRole === "SELLER",
  );
  const filteredReviews =
    reviewFilter === "buyer"
      ? buyerReviews
      : reviewFilter === "seller"
        ? sellerReviews
        : reviewSummary.items;

  return (
    <div className="space-y-5">
      {/* CARD 1: Tất cả tin đăng */}
      <section className="rounded-2xl border border-[#e7dfd8] bg-white p-5 shadow-2xs sm:p-6">
        <h2 className="text-base font-extrabold text-[#222222]">
          Tất cả tin đăng ({totalListings})
        </h2>

        <div className="mt-3 flex flex-wrap items-center gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={listingTab === "active"}
            onClick={() => setListingTab("active")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              listingTab === "active"
                ? "bg-[#7c4a2d] text-white"
                : "border border-[#e7dfd8] bg-[#faf7f4] text-[#57493f] hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
            }`}
          >
            Tin đang hoạt động ({activeListings.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={listingTab === "sold"}
            onClick={() => setListingTab("sold")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              listingTab === "sold"
                ? "bg-[#7c4a2d] text-white"
                : "border border-[#e7dfd8] bg-[#faf7f4] text-[#57493f] hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
            }`}
          >
            Đã bán ({soldListings.length})
          </button>
        </div>

        <div key={listingTab} className="animate-elade-fade-up mt-6">
          {visibleListings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <EmptyUfoIllustration size="md" />
              <p className="mt-4 text-sm font-bold text-[#3e2723]">
                {listingTab === "active"
                  ? "Chưa có tin đăng"
                  : "Chưa có tin đã bán"}
              </p>
              {isOwner && listingTab === "active" && (
                <Link
                  href="/listings/create"
                  className="mt-4 inline-flex items-center justify-center rounded-xl bg-[#7c4a2d] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#633922]"
                >
                  Đăng tin ngay
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {visibleListings.map((item, index) => (
                <div
                  key={item.id}
                  style={{ animationDelay: `${Math.min(index, 9) * 50}ms` }}
                  className="animate-elade-fade-up"
                >
                  <ListingCard
                    listing={item}
                    showStatus={listingTab === "sold"}
                    className="h-full"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CARD 2: Đánh giá */}
      <section className="rounded-2xl border border-[#e7dfd8] bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#222222]">
              Đánh giá
            </h2>
            {reviewSummary.totalCount > 0 ? (
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-amber-600">
                <StarIcon filled className="h-4 w-4 shrink-0 text-amber-500" />
                <span>{reviewSummary.averageRating.toFixed(1)} / 5</span>
                <span className="font-medium text-[#6b5e55]">
                  ({reviewSummary.totalCount} đánh giá)
                </span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-[#8c7a6b]">Chưa có đánh giá</p>
            )}
          </div>
        </div>

        {/* Bộ lọc đánh giá */}
        <div className="mt-4">
          <p className="text-xs font-medium text-[#8c7a6b]">Lọc đánh giá theo</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setReviewFilter("all")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                reviewFilter === "all"
                  ? "bg-[#7c4a2d] text-white"
                  : "border border-[#e7dfd8] bg-[#faf7f4] text-[#57493f] hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
              }`}
            >
              Tất cả ({reviewSummary.totalCount})
            </button>
            <button
              type="button"
              onClick={() => setReviewFilter("buyer")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                reviewFilter === "buyer"
                  ? "bg-[#7c4a2d] text-white"
                  : "border border-[#e7dfd8] bg-[#faf7f4] text-[#57493f] hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
              }`}
            >
              Từ người mua ({reviewSummary.buyerCount ?? buyerReviews.length})
            </button>
            <button
              type="button"
              onClick={() => setReviewFilter("seller")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                reviewFilter === "seller"
                  ? "bg-[#7c4a2d] text-white"
                  : "border border-[#e7dfd8] bg-[#faf7f4] text-[#57493f] hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
              }`}
            >
              Từ người bán ({reviewSummary.sellerCount ?? sellerReviews.length})
            </button>
          </div>
        </div>

        {reviewSummary.tagCounts.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {reviewSummary.tagCounts.map((entry) => (
              <span
                key={entry.tag}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#f5ece4] px-3 py-1 text-xs font-semibold text-[#7c4a2d]"
              >
                <span className="inline-flex items-center gap-1">
                  <CheckIcon className="h-3 w-3 shrink-0" />
                  {entry.tag}
                </span>
                <span className="rounded-full bg-white px-1.5 text-[10px] font-bold">
                  {entry.count}
                </span>
              </span>
            ))}
          </div>
        )}

        <div key={reviewFilter} className="animate-elade-fade-up mt-6">
          {filteredReviews.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <EmptyUfoIllustration size="md" />
              <p className="mt-4 text-sm font-bold text-[#3e2723]">
                {reviewFilter === "buyer"
                  ? "Chưa có đánh giá từ người mua"
                  : reviewFilter === "seller"
                    ? "Chưa có đánh giá từ người bán"
                    : "Chưa có đánh giá nào"}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#efeae6]">
              {filteredReviews.map((rev) => (
                <article key={rev.id} className="py-4 first:pt-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <UserAvatar
                        userId={rev.reviewer.id}
                        fullName={rev.reviewer.fullName}
                        avatarUrl={rev.reviewer.avatarUrl}
                        className="h-9 w-9 text-xs"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/users/${rev.reviewer.id}`}
                            className="text-sm font-bold text-[#222222] hover:text-[#7c4a2d]"
                          >
                            {rev.reviewer.fullName}
                          </Link>
                          <span className="rounded-full bg-[#faf7f4] px-2 py-0.5 text-[10px] font-semibold text-[#6b5e55]">
                            {rev.transactionType === "EXCHANGE"
                              ? rev.reviewerRole === "BUYER"
                                ? "Trao đổi · Người đề nghị"
                                : "Trao đổi · Người nhận"
                              : rev.reviewerRole === "BUYER"
                                ? "Người mua"
                                : "Người bán"}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs">
                          <span className="font-bold text-amber-500">
                            {renderStars(rev.rating)}
                          </span>
                          <span className="text-[#8c7a6b]">
                            {new Date(rev.createdAt).toLocaleDateString("vi-VN")}
                          </span>
                        </div>
                      </div>
                    </div>

                    <Link
                      href={`/listings/${rev.listing.id}`}
                      className="max-w-48 truncate rounded-lg bg-[#faf7f4] px-2.5 py-1 text-[11px] font-medium text-[#57493f] hover:text-[#7c4a2d]"
                    >
                      {rev.listing.title}
                    </Link>
                  </div>

                  {rev.tags.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {rev.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-[#e7dfd8] bg-[#faf7f4] px-2.5 py-0.5 text-[11px] font-medium text-[#57493f]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {rev.comment && (
                    <p className="mt-2 text-sm leading-relaxed text-[#3e2723]">
                      {rev.comment}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
