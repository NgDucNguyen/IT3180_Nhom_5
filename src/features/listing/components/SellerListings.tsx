"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, ConfirmDialog, EmptyState, Modal, Pagination, PriceText, StatusBadge, getStatusBadgeMeta } from "@/components/ui";
import { ClipboardIcon } from "@/components/ui/Icons";
import { LISTING_STATUS, LISTING_STATUS_VALUES, type ListingStatus } from "@/lib/constants";
import { isListingEditable } from "@/lib/listing-state";
import { parseSpecsJson } from "@/features/discovery/utils";
import { isListingDeletable } from "../rules";
import { listingApi } from "../api";
import type { DeleteListingResult, ListingCatalogOption, SellerListing, SellerListingsResult } from "../types";
import { ListingForm } from "./ListingForm";

export function SellerListings({ result, status, createdMode, initialCategories, initialBrands }: {
  result: SellerListingsResult;
  status?: ListingStatus;
  createdMode?: "auto" | "pending";
  initialCategories?: ListingCatalogOption[];
  initialBrands?: ListingCatalogOption[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<SellerListing | null>(null);
  const [visibilityTarget, setVisibilityTarget] = useState<SellerListing | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SellerListing | null>(null);
  const [relistTarget, setRelistTarget] = useState<SellerListing | null>(null);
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
    setError(listing.imageCleanupPending ? "Tin đã được lưu nhưng một số ảnh cũ chưa dọn được. Vui lòng liên hệ quản trị viên." : "");
    router.refresh();
  }

  async function toggleVisibility() {
    if (!visibilityTarget || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const listing = await listingApi<SellerListing>(`/api/listings/${visibilityTarget.id}/hide`, { method: "PATCH",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ expectedUpdatedAt: visibilityTarget.updatedAt }) });
      setNotice(listing.status === LISTING_STATUS.HIDDEN ? "Đã ẩn tin đăng." : "Đã bỏ ẩn tin đăng.");
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setBusy(false);
      setVisibilityTarget(null);
    }
  }

  async function removeListing() {
    if (!deleteTarget || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const removed = await listingApi<DeleteListingResult>(`/api/listings/${deleteTarget.id}`, { method: "DELETE",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ expectedUpdatedAt: deleteTarget.updatedAt }) });
      setNotice("Đã xóa tin đăng.");
      if (removed.imageCleanupPending) setError("Tin đã được xóa nhưng một số ảnh cũ chưa dọn được. Vui lòng liên hệ quản trị viên.");
      if (result.items.length === 1 && result.page > 1) {
        const params = new URLSearchParams({ page: String(result.page - 1) });
        if (status) params.set("status", status);
        router.replace(`/seller/listings?${params}`);
      }
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setBusy(false);
      setDeleteTarget(null);
    }
  }

  async function handleBump(listing: SellerListing) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await listingApi<SellerListing>(`/api/listings/${listing.id}/bump`, { method: "POST" });
      setNotice(`Đã đẩy tin "${listing.title}" lên vị trí mới nhất.`);
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Không thể đẩy tin lúc này. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRelist() {
    if (!relistTarget || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const created = await listingApi<SellerListing>(`/api/listings/${relistTarget.id}/relist`, { method: "POST" });
      setNotice(
        created.status === LISTING_STATUS.ACTIVE
          ? `Đã đăng lại tin "${created.title}" và được duyệt tự động hiển thị công khai.`
          : `Đã đăng lại tin "${created.title}" và gửi chờ kiểm duyệt.`,
      );
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Không thể đăng lại tin. Vui lòng thử lại.");
    } finally {
      setBusy(false);
      setRelistTarget(null);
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
            const canBump = listing.status === LISTING_STATUS.ACTIVE;
            const canRelist =
              listing.status === LISTING_STATUS.SOLD ||
              listing.status === LISTING_STATUS.EXCHANGED ||
              listing.status === LISTING_STATUS.REJECTED;
            const canViewPublic = listing.status === LISTING_STATUS.ACTIVE || !editable;
            const conditionDetail = parseSpecsJson(listing.specsJson).conditionDetail;
            async function handleBump(listing: SellerListing) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await listingApi<SellerListing>(`/api/listings/${listing.id}/bump`, { method: "POST" });
      setNotice(`Đã đẩy tin "${listing.title}" lên vị trí mới nhất.`);
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Không thể đẩy tin lúc này. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRelist() {
    if (!relistTarget || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const created = await listingApi<SellerListing>(`/api/listings/${relistTarget.id}/relist`, { method: "POST" });
      setNotice(
        created.status === LISTING_STATUS.ACTIVE
          ? `Đã đăng lại tin "${created.title}" và được duyệt tự động hiển thị công khai.`
          : `Đã đăng lại tin "${created.title}" và gửi chờ kiểm duyệt.`,
      );
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Không thể đăng lại tin. Vui lòng thử lại.");
    } finally {
      setBusy(false);
      setRelistTarget(null);
    }
  }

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
                    {conditionDetail && <p className="wrap-break-word text-xs text-slate-600">Tình trạng chi tiết: {conditionDetail}</p>}
                    {!editable && <p className="text-xs text-slate-500">Tin đang giao dịch hoặc đã hoàn tất nên không thể sửa/ẩn.</p>}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {canViewPublic && <Link href={`/listings/${listing.id}`} className="rounded-xl px-3 py-2 text-xs font-semibold text-[#7c4a2d] hover:bg-[#f5ece4]">Xem tin</Link>}
                    {canBump && <Button variant="outline" size="sm" disabled={busy} onClick={() => void handleBump(listing)}>Đẩy tin</Button>}
                    {canRelist && <Button variant="outline" size="sm" disabled={busy} onClick={() => { setError(""); setRelistTarget(listing); }}>Đăng lại</Button>}
                    {editable && <Button variant="outline" size="sm" disabled={busy} onClick={() => { setError(""); setEditing(listing); }}>Sửa tin</Button>}
                    {canToggle && <Button variant="outline" size="sm" disabled={busy} onClick={() => setVisibilityTarget(listing)}>
                      {listing.status === LISTING_STATUS.HIDDEN ? "Bỏ ẩn" : "Ẩn tin"}
                    </Button>}
                    {isListingDeletable(listing.status) && <Button variant="outline" size="sm" disabled={busy}
                      onClick={() => { setError(""); setDeleteTarget(listing); }}>Xóa tin</Button>}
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
        {editing && <ListingForm key={editing.id} listing={editing} initialCategories={initialCategories} initialBrands={initialBrands} onSaved={saved}
          onCancel={() => setEditing(null)} onBusyChange={setBusy} />}
      </Modal>
      <ConfirmDialog open={Boolean(relistTarget)} onClose={() => { if (!busy) setRelistTarget(null); }}
        onConfirm={handleRelist} isLoading={busy} title="Đăng lại tin tương tự?" confirmLabel="Đăng lại tin"
        description="Hệ thống sẽ tạo một tin đăng mới sao chép thông tin từ tin này và kiểm duyệt tự động lại trước khi hiển thị công khai." />
      <ConfirmDialog open={Boolean(visibilityTarget)} onClose={() => { if (!busy) setVisibilityTarget(null); }}
        onConfirm={toggleVisibility} isLoading={busy}
        title={visibilityTarget?.status === LISTING_STATUS.HIDDEN ? "Bỏ ẩn tin đăng?" : "Ẩn tin đăng?"}
        confirmLabel={visibilityTarget?.status === LISTING_STATUS.HIDDEN ? "Bỏ ẩn tin" : "Ẩn tin"}
        description={visibilityTarget?.status === LISTING_STATUS.HIDDEN
          ? "Tin sẽ hiển thị lại và có thể nhận yêu cầu mua hoặc trao đổi."
          : "Tin sẽ tạm dừng hiển thị công khai. Các yêu cầu mua và đề nghị trao đổi đang chờ sẽ được từ chối tự động; bỏ ẩn không khôi phục các yêu cầu này."} />
      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => { if (!busy) setDeleteTarget(null); }}
        onConfirm={removeListing} isLoading={busy} title="Xóa tin đăng?" confirmLabel="Xóa tin"
        description="Chỉ xóa được tin chưa có giao dịch hoặc hoạt động cần giữ lại lịch sử. Tin đã xóa không thể phục hồi; ảnh không còn được sử dụng sẽ được dọn." />
    </div>
  );
}
