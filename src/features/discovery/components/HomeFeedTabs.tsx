"use client";

import Link from "next/link";
import { useState } from "react";
import { ListingCard, type ListingCardItem } from "@/components/ui";
import { EmptyUfoIllustration } from "@/components/ui/EmptyUfoIllustration";
import { ExchangeSwapIcon } from "@/components/ui/Icons";

export interface HomeFeedTabsProps {
  latestListings: ListingCardItem[];
  exchangeListings: ListingCardItem[];
  totalActiveCount: number;
  totalExchangeCount: number;
}

/**
 * Bảng tin trang chủ dạng Tab:
 * "Tin mới nhất" | "Nhận trao đổi" trong lưới 5 cột mật độ cao.
 */
export function HomeFeedTabs({
  latestListings,
  exchangeListings,
  totalActiveCount,
  totalExchangeCount,
}: HomeFeedTabsProps) {
  const [activeTab, setActiveTab] = useState<"latest" | "exchange">("latest");

  const items = activeTab === "latest" ? latestListings : exchangeListings;
  const viewAllHref =
    activeTab === "exchange" ? "/listings?allowExchange=true" : "/listings";

  return (
    <section className="rounded-3xl border border-[#e7dfd8] bg-white p-4 shadow-2xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efeae6] pb-3">
        <div className="flex flex-wrap items-center gap-3 sm:gap-5" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "latest"}
            onClick={() => setActiveTab("latest")}
            className={`relative pb-2 text-sm font-extrabold transition sm:text-base ${
              activeTab === "latest"
                ? "text-[#7c4a2d]"
                : "text-[#7a6b60] hover:text-[#3e2723]"
            }`}
          >
            Tin mới nhất
            <span className="ml-1.5 rounded-full bg-[#f5ece4] px-2 py-0.5 text-[11px] font-bold text-[#7c4a2d]">
              {totalActiveCount}
            </span>
            {activeTab === "latest" && (
              <span className="absolute inset-x-0 -bottom-3 h-0.5 rounded-full bg-[#7c4a2d]" />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "exchange"}
            onClick={() => setActiveTab("exchange")}
            className={`relative inline-flex items-center gap-1.5 pb-2 text-sm font-extrabold transition sm:text-base ${
              activeTab === "exchange"
                ? "text-violet-700"
                : "text-[#7a6b60] hover:text-[#3e2723]"
            }`}
          >
            <ExchangeSwapIcon className="h-4 w-4" />
            <span>Nhận trao đổi</span>
            <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-bold text-violet-700">
              {totalExchangeCount}
            </span>
            {activeTab === "exchange" && (
              <span className="absolute inset-x-0 -bottom-3 h-0.5 rounded-full bg-violet-600" />
            )}
          </button>
        </div>

        <Link
          href={viewAllHref}
          className="text-xs font-bold text-[#7c4a2d] transition hover:text-[#633922] hover:underline sm:text-sm"
        >
          Xem tất cả →
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <EmptyUfoIllustration size="sm" />
          <p className="mt-3 text-sm font-semibold text-[#57493f]">
            Không tìm thấy tin đăng nào trong mục này.
          </p>
        </div>
      ) : (
        <div
          key={activeTab}
          className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
        >
          {items.map((listing, index) => (
            <div
              key={listing.id}
              style={{ animationDelay: `${Math.min(index, 9) * 55}ms` }}
              className="animate-elade-fade-up"
            >
              <ListingCard listing={listing} className="h-full" />
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 text-center">
        <Link
          href={viewAllHref}
          className="inline-flex items-center justify-center rounded-full border border-[#7c4a2d] bg-white px-7 py-2.5 text-sm font-bold text-[#7c4a2d] transition hover:bg-[#7c4a2d] hover:text-white"
        >
          Khám phá thêm thiết bị →
        </Link>
      </div>
    </section>
  );
}
