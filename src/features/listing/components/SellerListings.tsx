"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, ConfirmDialog, EmptyState, Modal, Pagination, PriceText, StatusBadge, getStatusBadgeMeta } from "@/components/ui";
import { ClipboardIcon } from "@/components/ui/Icons";
import { LISTING_STATUS, LISTING_STATUS_VALUES, type ListingStatus } from "@/lib/constants";
import { isListingEditable } from "@/lib/listing-state";
import { listingApi } from "../api";
import type { SellerListing, SellerListingsResult } from "../types";
import { ListingForm } from "./ListingForm";

export function SellerListings({ result, status, createdMode }: {
  result: SellerListingsResult;
  status?: ListingStatus;
  createdMode?: "auto" | "pending";
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<SellerListing | null>(null);
  const [visibilityTarget, setVisibilityTarget] = useState<SellerListing | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(
    createdMode === "auto"
      ? "Tin đăng đạt tiêu chuẩn an toàn và đã được hệ thống tự động duyệt hiển thị công khai ngay!"
      : createdMode === "pending"
        ? "Đã tạo tin đăng. Tin cần kiểm tra bổ sung nên đang chờ quản trị viên duyệt."
        : "",
  );

  function saved(listing: SellerListing) {
    const submittedForReview = listing.status === LISTING_STATUS.PENDING
      && (editing?.status === LISTING_STATUS.ACTIVE
        || editing?.status === LISTING_STATUS.HIDDEN
        || editing?.status === LISTING_STATUS.REJECTED);
    setEditing(null);
    setNotice(submittedForReview
      ? "Đã lưu thay đổi. Tin đã chuyển về Chờ duyệt lại."
      : listing.status === LISTING_STATUS.PENDING ? "Đã lưu tin đăng và gửi chờ duyệt." : "Đã lưu thay đổi.");
    setError("");
    router.refresh();
  }

  async function toggleVisibility() {
    if (!visibilityTarget || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const listing = await listingApi<SellerListing>(`/api/listings/${visibilityTarget.id}/hide`, { method: "PATCH" });
      setNotice(listing.status === LISTING_STATUS.HIDDEN ? "Đã ẩn tin đăng." : "Đã bỏ ẩn tin đăng.");
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setBusy(false);
      setVisibilityTarget(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Lọc trạng thái tin đăng" className="flex flex-wrap gap-2">
          {[undefined, ...LISTING_STATUS_VALUES].map((value) => (
            <Link key={value ?? "all"} href={value ? `/seller/listings?status=${value}` : "/seller/listings"}
              aria-current={status === value ? "page" : undefined}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${status === value
                ? "border-[#7c4a2d] bg-[#7c4a2d] text-white" : "border-[#e7dfd8] bg-white text-[#57493f] hover:border-[#7c4a2d] hover:text-[#7c4a2d]"}`}>
              {value ? getStatusBadgeMeta(value, "listing").label : "Tất cả"}
            </Link>
          ))}
        </nav>
        <p className="text-xs font-semibold text-[#6b5e55]">{result.total} tin đăng{status ? ` · ${getStatusBadgeMeta(status, "listing").label}` : ""}</p>
      </div>
      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {result.items.length === 0 ? (
        <EmptyState icon={<ClipboardIcon className="h-7 w-7 text-[#7c4a2d]" />} title={status ? "Chưa có tin ở trạng thái này" : "Chưa có tin đăng"}
          description={status ? "Chọn trạng thái khác để xem tin đăng của bạn." : "Đăng thiết bị đầu tiên để bắt đầu bán hoặc nhận đề nghị trao đổi."}
          actionLabel={status ? "Xem tất cả tin" : "Đăng tin đầu tiên"} actionHref={status ? "/seller/listings" : "/listings/create"} />
      ) : (
        <div className="space-y-4">
          {result.items.map((listing) => {
            const editable = isListingEditable(listing.status);
            const canToggle = listing.status === LISTING_STATUS.ACTIVE || listing.status === LISTING_STATUS.HIDDEN;
            const canViewPublic = listing.status === LISTING_STATUS.ACTIVE || !editable;
            return (
              <article key={listing.id} aria-label={listing.title}>
                <Card className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={listing.status} entity="listing" />
                      <StatusBadge status={listing.condition} entity="condition" />
                      {listing.allowExchange && <span className="text-xs font-semibold text-violet-600">Nhận trao đổi</span>}
                    </div>
                    <h2 className="wrap-break-word text-base font-bold text-slate-900">{listing.title}</h2>
                    <p className="text-xs text-slate-500">{listing.category.name}{listing.brand ? ` · ${listing.brand.name}` : ""}
                      {" · "}Đăng ngày {new Date(listing.createdAt).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</p>
                    <PriceText amount={listing.price} />
                    {!editable && <p className="text-xs text-slate-500">Tin đang giao dịch hoặc đã hoàn tất nên không thể sửa/ẩn.</p>}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {canViewPublic && <Link href={`/listings/${listing.id}`} className="rounded-xl px-3 py-2 text-xs font-semibold text-[#7c4a2d] hover:bg-[#f5ece4]">Xem tin</Link>}
                    {editable && <Button variant="outline" size="sm" disabled={busy} onClick={() => { setError(""); setEditing(listing); }}>Sửa tin</Button>}
                    {canToggle && <Button variant="outline" size="sm" disabled={busy} onClick={() => setVisibilityTarget(listing)}>
                      {listing.status === LISTING_STATUS.HIDDEN ? "Bỏ ẩn" : "Ẩn tin"}
                    </Button>}
                  </div>
                </Card>
              </article>
            );
          })}
        </div>
      )}
      <Pagination currentPage={result.page} totalPages={Math.max(1, Math.ceil(result.total / result.limit))}
        basePath="/seller/listings" searchParams={{ status }} />
      <Modal open={Boolean(editing)} onClose={() => { if (!busy) setEditing(null); }} title="Chỉnh sửa tin đăng" size="xl">
        {editing && <ListingForm key={editing.id} listing={editing} onSaved={saved}
          onCancel={() => setEditing(null)} onBusyChange={setBusy} />}
      </Modal>
      <ConfirmDialog open={Boolean(visibilityTarget)} onClose={() => { if (!busy) setVisibilityTarget(null); }}
        onConfirm={toggleVisibility} isLoading={busy}
        title={visibilityTarget?.status === LISTING_STATUS.HIDDEN ? "Bỏ ẩn tin đăng?" : "Ẩn tin đăng?"}
        confirmLabel={visibilityTarget?.status === LISTING_STATUS.HIDDEN ? "Bỏ ẩn tin" : "Ẩn tin"}
        description={visibilityTarget?.status === LISTING_STATUS.HIDDEN
          ? "Tin sẽ hiển thị lại và có thể nhận yêu cầu mua hoặc trao đổi."
          : "Tin sẽ tạm dừng hiển thị công khai. Bạn có thể bỏ ẩn sau."} />
    </div>
  );
}
