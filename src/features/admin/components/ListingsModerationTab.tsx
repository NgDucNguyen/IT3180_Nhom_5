"use client";

import Link from "next/link";
import {
  Button,
  Card,
  EmptyState,
  PriceText,
  StatusBadge,
} from "@/components/ui";
import {
  CheckCircleIcon,
  CheckIcon,
  ShieldCheckIcon,
  StorefrontIcon,
} from "@/components/ui/Icons";
import { LISTING_STATUS } from "@/lib/constants";
import type { AdminListingItem } from "@/features/admin/components/AdminDashboard";
import type { UsersConfirmAction } from "@/features/admin/components/UsersTab";

const LISTING_FILTER_ITEMS = [
  { id: "ALL", label: "Tất cả" },
  { id: LISTING_STATUS.PENDING, label: "Chờ duyệt" },
  { id: LISTING_STATUS.ACTIVE, label: "Đang bán" },
  { id: LISTING_STATUS.REJECTED, label: "Từ chối" },
];

export interface ListingsModerationTabProps {
  listingFilter: string;
  setListingFilter: (value: string) => void;
  filteredListings: AdminListingItem[];
  busyKey: string | null;
  onModerateListing: (
    listingId: string,
    action: "approve" | "reject",
  ) => Promise<void>;
  onConfirmAction: (action: UsersConfirmAction) => void;
}

export function ListingsModerationTab({
  listingFilter,
  setListingFilter,
  filteredListings,
  busyKey,
  onModerateListing,
  onConfirmAction,
}: ListingsModerationTabProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#e7dfd8] bg-[#faf7f4] px-4 py-3 text-xs text-[#57493f]">
        <p className="inline-flex items-center gap-1.5 font-extrabold text-[#3e2723]">
          <ShieldCheckIcon className="h-4 w-4 shrink-0 text-[#7c4a2d]" />
          <span>Kiểm duyệt tự động đang hoạt động</span>
        </p>
        <p className="mt-1 leading-relaxed">
          Tin đăng sạch từ thành viên uy tín được tự động duyệt lên sàn ngay. Chỉ các tin bị gắn cờ rủi ro (từ khóa nhạy cảm, giá bất thường, thiếu ảnh thật, tài khoản mới) hoặc nhận từ 3 báo cáo cộng đồng mới chuyển vào hàng chờ để Quản trị viên xử lý.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {LISTING_FILTER_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setListingFilter(item.id)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              listingFilter === item.id
                ? "border-[#7c4a2d] bg-[#f5ece4] text-[#7c4a2d]"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filteredListings.length === 0 ? (
        <EmptyState
          icon={<CheckCircleIcon className="h-7 w-7 text-emerald-600" />}
          title="Không có tin đăng nào ở bộ lọc này"
          description="Các tin mới do thành viên đăng sẽ xuất hiện ở trạng thái chờ duyệt để quản trị viên kiểm duyệt."
        />
      ) : (
        <div className="space-y-3">
          {filteredListings.map((item) => {
            const canApprove = item.status === LISTING_STATUS.PENDING;
            const canReject =
              item.status === LISTING_STATUS.PENDING ||
              item.status === LISTING_STATUS.ACTIVE ||
              item.status === LISTING_STATUS.HIDDEN;

            return (
              <Card
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border-slate-200 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={item.status} entity="listing" />
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {item.category.name}
                      {item.brand ? ` · ${item.brand.name}` : ""}
                    </span>
                    {item.seller.shop && (
                      <Link
                        href={`/users/${item.seller.id}`}
                        className="inline-flex items-center gap-1 rounded-md bg-[#f5ece4] px-2 py-0.5 text-[11px] font-semibold text-[#7c4a2d] hover:bg-[#ead9c8]"
                      >
                        <StorefrontIcon className="h-3.5 w-3.5 shrink-0" />
                        <span>{item.seller.shop.name}</span>
                        {item.seller.shop.isVerified && (
                          <CheckIcon className="h-3 w-3 shrink-0" />
                        )}
                      </Link>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-slate-900">
                    <Link
                      href={`/listings/${item.id}`}
                      className="hover:text-[#7c4a2d]"
                    >
                      {item.title}
                    </Link>
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <PriceText amount={item.price} size="sm" />
                    <span>Người bán: {item.seller.fullName}</span>
                    <span>
                      Đăng lúc {new Date(item.createdAt).toLocaleString("vi-VN")}
                    </span>
                  </div>

                  {item.status === LISTING_STATUS.PENDING && item.moderation && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                          item.moderation.riskScore >= 60
                            ? "bg-rose-50 text-rose-700"
                            : item.moderation.riskScore >= 30
                              ? "bg-amber-50 text-amber-800"
                              : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        Điểm rủi ro: {item.moderation.riskScore}/100
                      </span>
                      {item.moderation.reasons.map((reason) => (
                        <span
                          key={reason}
                          className="rounded-md border border-amber-200 bg-amber-50/70 px-2 py-0.5 text-[11px] font-medium text-amber-900"
                        >
                          {reason}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {canApprove && (
                    <Button
                      size="sm"
                      disabled={busyKey === `listing:${item.id}`}
                      onClick={() => onModerateListing(item.id, "approve")}
                    >
                      {busyKey === `listing:${item.id}`
                        ? "Đang duyệt..."
                        : "Duyệt lên sàn"}
                    </Button>
                  )}
                  {canReject && (
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={busyKey === `listing:${item.id}`}
                      onClick={() => {
                        const isPending = item.status === LISTING_STATUS.PENDING;
                        onConfirmAction({
                          title: isPending ? "Từ chối tin đăng" : "Gỡ tin đăng",
                          description: `Xác nhận ${isPending ? "từ chối" : "gỡ"} tin "${item.title}"?`,
                          confirmLabel: isPending ? "Từ chối" : "Gỡ tin",
                          confirmVariant: "danger",
                          run: () => onModerateListing(item.id, "reject"),
                        });
                      }}
                    >
                      {item.status === LISTING_STATUS.PENDING
                        ? "Từ chối"
                        : "Gỡ tin"}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}