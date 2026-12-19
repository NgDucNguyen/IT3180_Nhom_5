"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  PriceText,
  StatusBadge,
  Select,
  resolveListingImages,
} from "@/components/ui";
import { ExchangeSwapIcon } from "@/components/ui/Icons";
import { EXCHANGE_OFFER_STATUS, LISTING_STATUS } from "@/lib/constants";
import type { ExchangeOfferDTO } from "@/features/exchange/service";
import { ExchangeOfferModal, type ExchangeTarget } from "./ExchangeOfferModal";

import { ExchangeCompareSnippet } from "./ExchangeCompareSnippet";
import { EditOfferModal } from "./EditOfferModal";

export interface ExchangesWorkspaceProps {
  currentUserId: string;
  currentUserRole: string;
  initialOffers: ExchangeOfferDTO[];
  exchangeTargets?: ExchangeTarget[];
}

export function ExchangesWorkspace({
  currentUserId,
  initialOffers,
  exchangeTargets = [],
}: ExchangesWorkspaceProps) {
  const initialPendingCount = initialOffers.filter(
    (offer) =>
      offer.receiverId === currentUserId &&
      offer.status === EXCHANGE_OFFER_STATUS.PENDING,
  ).length;

  const [tab, setTab] = useState<"all" | "received" | "sent">(
    initialPendingCount > 0 ? "received" : "sent",
  );
  const [offers, setOffers] = useState<ExchangeOfferDTO[]>(initialOffers);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{
    id: string;
    action: "accept" | "reject" | "cancel";
  } | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedTargetId, setSelectedTargetId] = useState(exchangeTargets[0]?.id ?? "");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<ExchangeOfferDTO | null>(null);
  const acting = useRef(false);
  const availableTargets = exchangeTargets.filter((target) => !offers.some((offer) =>
    (offer.targetListingId === target.id && offer.targetListing.status !== LISTING_STATUS.ACTIVE) ||
    (offer.offeredListingId === target.id && offer.offeredListing.status !== LISTING_STATUS.ACTIVE)));
  const selectedTarget = availableTargets.find((target) => target.id === selectedTargetId) ?? availableTargets[0];
  const pendingReceivedCount = offers.filter((offer) =>
    offer.receiverId === currentUserId && offer.status === EXCHANGE_OFFER_STATUS.PENDING).length;

  async function refreshOffers() {
    // Đọc đủ các trang để giữ cả đề nghị gửi và nhận khi API có phân trang.
    const refreshed: ExchangeOfferDTO[] = [];
    let page = 1;
    let total = 0;
    do {
      const response = await fetch(`/api/exchange-offers?box=all&page=${page}&limit=100`, {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Không thể tải lại đề nghị trao đổi.");
      const body = (await response.json()) as {
        data: { items: ExchangeOfferDTO[]; total: number };
      };
      refreshed.push(...body.data.items);
      total = body.data.total;
      page += 1;
      if (body.data.items.length === 0) break;
    } while (refreshed.length < total);
    setOffers(refreshed);
  }

  async function handleAccept(offerId: string) {
    if (acting.current) return;
    acting.current = true;
    setBusyId(offerId);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/exchange-offers/${offerId}/accept`, {
        method: "POST",
        signal: AbortSignal.timeout(15_000),
        credentials: "same-origin",
      });
      const body = (await response.json()) as {
        data?: { id: string; status: string };
        error?: { message?: string };
      };
      if (!response.ok || !body.data) {
        setError(body.error?.message ?? "Không thể chấp nhận đề nghị trao đổi.");
        return;
      }
      setConfirmState(null);
      setNotice(
        "Đã chấp nhận trao đổi! Cả 2 thiết bị đã được khóa vào giao dịch - hãy vào mục Đơn bán & Giao dịch để xác nhận hoàn tất 2 chiều.",
      );
      try { await refreshOffers(); }
      catch { setError("Đã chấp nhận trao đổi nhưng chưa tải lại được danh sách. Vui lòng tải lại trang."); }
    } catch {
      setError("Không thể kết nối máy chủ hoặc đã quá thời gian chờ. Vui lòng kiểm tra danh sách trước khi thử lại.");
    } finally {
      acting.current = false;
      setBusyId(null);
    }
  }

  async function handleConfirmedAction() {
    if (!confirmState || acting.current) return;
    if (confirmState.action === "accept") {
      await handleAccept(confirmState.id);
      return;
    }
    acting.current = true;
    setBusyId(confirmState.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        `/api/exchange-offers/${confirmState.id}/${confirmState.action}`,
        {
          method: "POST",
          signal: AbortSignal.timeout(15_000),
          credentials: "same-origin",
        },
      );
      const body = (await response.json()) as {
        data?: ExchangeOfferDTO;
        error?: { message?: string };
      };
      if (!response.ok || !body.data) {
        setError(
          body.error?.message ??
            (confirmState.action === "reject"
              ? "Không thể từ chối đề nghị."
              : "Không thể hủy đề nghị."),
        );
        return;
      }
      setOffers((prev) =>
        prev.map((item) => (item.id === confirmState.id ? body.data! : item)),
      );
      setNotice(
        confirmState.action === "reject"
          ? "Đã từ chối đề nghị trao đổi."
          : "Đã hủy đề nghị trao đổi.",
      );
      setConfirmState(null);
    } catch {
      setError("Không thể kết nối máy chủ hoặc đã quá thời gian chờ. Vui lòng kiểm tra danh sách trước khi thử lại.");
    } finally {
      acting.current = false;
      setBusyId(null);
    }
  }

  const receivedOffers = offers.filter((o) => o.receiverId === currentUserId);
  const sentOffers = offers.filter((o) => o.proposerId === currentUserId);
  const visibleOffers =
    tab === "received"
      ? receivedOffers
      : tab === "sent"
        ? sentOffers
        : offers;

  return (
    <div className="space-y-5">
      <Card className="space-y-3 rounded-2xl border-border-subtle p-4">
        <h2 className="font-extrabold text-foreground">Tạo đề nghị trao đổi mới</h2>
        <p className="text-sm text-muted-foreground">
          Chọn một thiết bị đang nhận trao đổi, sau đó chọn thiết bị đang mở bán của bạn để gửi đề nghị.
          Trong giao dịch, bên gửi là bên mua và bên nhận là bên bán theo quy ước kỹ thuật; cả hai đều phải xác nhận hoàn tất.
        </p>
        <Select
          id="exchange-target-listing"
          label="Thiết bị bạn muốn đổi lấy"
          value={selectedTarget?.id ?? ""}
          onChange={(event) => setSelectedTargetId(event.target.value)}
          disabled={Boolean(busyId) || createOpen}
          options={availableTargets.map((target) => ({ value: target.id, label: target.title }))}
          placeholder="Chưa có thiết bị nhận trao đổi"
        />
        <Button type="button" disabled={!selectedTarget || Boolean(busyId)} onClick={() => setCreateOpen(true)}>
          Chọn thiết bị của bạn để gửi đề nghị
        </Button>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Hộp đề nghị trao đổi" className="inline-flex flex-wrap rounded-xl border border-border-subtle bg-surface p-1">
          <button
            type="button"
            onClick={() => setTab("all")}
            role="tab" aria-selected={tab === "all"}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              tab === "all"
                ? "bg-primary text-white"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            Tất cả ({offers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("received")}
            role="tab" aria-selected={tab === "received"}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              tab === "received"
                ? "bg-primary text-white"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            Đề nghị đã nhận ({receivedOffers.length})
            {pendingReceivedCount > 0 && (
              <span className="ml-1.5 rounded-full bg-warning/20 px-1.5 py-0.5 text-[10px] font-extrabold text-foreground">
                {pendingReceivedCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab("sent")}
            role="tab" aria-selected={tab === "sent"}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              tab === "sent"
                ? "bg-primary text-white"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            Đề nghị đã gửi ({sentOffers.length})
          </button>
        </div>

        <Link
          href="/listings?allowExchange=true"
          className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3.5 py-2 text-xs font-semibold text-foreground transition hover:bg-muted"
        >
          <ExchangeSwapIcon className="h-3.5 w-3.5 shrink-0" />
          Tìm máy nhận trao đổi
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm font-medium text-danger"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium text-success"
        >
          <span>{notice}</span>
          <Link
            href="/transactions"
            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-white hover:bg-success/100"
          >
            Mở Đơn bán &amp; Giao dịch →
          </Link>
        </div>
      )}

      {visibleOffers.length === 0 ? (
        <EmptyState
          icon={<ExchangeSwapIcon className="h-7 w-7 text-primary" />}
          title="Chưa có đề nghị trao đổi nào"
          description="Khi xem một thiết bị có bật 'Nhận trao đổi', bạn có thể chọn máy đang hoạt động của mình kèm tiền bù để gửi đề nghị."
          actionLabel="Xem máy nhận trao đổi"
          actionHref="/listings?allowExchange=true"
        />
      ) : (
        <div className="space-y-4">
          {visibleOffers.map((offer) => {
            const isReceiver = offer.receiverId === currentUserId;
            const isPending = offer.status === EXCHANGE_OFFER_STATUS.PENDING;
            const targetImg = resolveListingImages(
              undefined,
              offer.targetListing.imagesJson,
            )[0];
            const offeredImg = resolveListingImages(
              undefined,
              offer.offeredListing.imagesJson,
            )[0];

            const proposerLabel =
              offer.proposer.fullName;
            const receiverLabel =
              offer.receiver.fullName;

            return (
              <Card
                key={offer.id}
                className="rounded-2xl border-border-subtle p-4 shadow-xs sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={offer.status} entity="exchangeOffer" />
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                        isReceiver
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-foreground"
                      }`}
                    >
                      {isReceiver
                        ? `Đề nghị gửi tới bạn từ ${proposerLabel}`
                        : `Bạn đề nghị đổi tới ${receiverLabel}`}
                    </span>
                  </div>

                  <span className="rounded-lg border border-warning/30 bg-warning/10 px-2.5 py-1 text-xs font-semibold text-foreground">
                    {offer.cashTopUp > 0 ? (
                      <>
                        Tiền bù kèm (người gửi trả):{" "}
                        <PriceText amount={offer.cashTopUp} size="sm" />
                      </>
                    ) : (
                      "Đổi ngang · Bù 0đ"
                    )}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-center">
                  {/* Máy đem đổi (của proposer) */}
                  <div className="flex items-center gap-3 rounded-xl border border-border-subtle bg-muted p-3">
                    <Link
                      href={`/listings/${offer.offeredListing.id}`}
                      className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-surface"
                    >
                      <img
                        src={offeredImg}
                        alt={offer.offeredListing.title}
                        className="h-full w-full object-cover"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Máy đem đổi · {proposerLabel}
                      </p>
                      <Link
                        href={`/listings/${offer.offeredListing.id}`}
                        className="line-clamp-1 text-sm font-bold text-foreground hover:text-primary"
                      >
                        {offer.offeredListing.title}
                      </Link>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2">
                        <PriceText amount={offer.offeredListing.price} size="sm" />
                        <StatusBadge
                          status={offer.offeredListing.status}
                          entity="listing"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-center text-primary">
                    <ExchangeSwapIcon className="h-5 w-5" />
                  </div>

                  {/* Máy mục tiêu (của receiver) */}
                  <div className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3">
                    <Link
                      href={`/listings/${offer.targetListing.id}`}
                      className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-surface"
                    >
                      <img
                        src={targetImg}
                        alt={offer.targetListing.title}
                        className="h-full w-full object-cover"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                        Máy mục tiêu ·{" "}
                        <Link
                          href={`/users/${offer.receiver.id}`}
                          className="underline hover:text-primary"
                        >
                          {receiverLabel}
                        </Link>
                      </p>
                      <Link
                        href={`/listings/${offer.targetListing.id}`}
                        className="line-clamp-1 text-sm font-bold text-foreground hover:text-primary"
                      >
                        {offer.targetListing.title}
                      </Link>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2">
                        <PriceText amount={offer.targetListing.price} size="sm" />
                        <StatusBadge
                          status={offer.targetListing.status}
                          entity="listing"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <ExchangeCompareSnippet offer={offer} />

                {offer.message && (
                  <p className="mt-3 rounded-xl bg-muted px-3 py-2 text-xs text-foreground">
                    <span className="font-semibold text-muted-foreground">Lời nhắn:</span>{" "}
                    “{offer.message}”
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
                  <span className="text-xs text-muted-foreground">
                    Tạo lúc{" "}
                    {new Date(offer.createdAt).toLocaleString("vi-VN")}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {isReceiver && isPending && (
                      <>
                        <Button
                          size="sm"
                          disabled={Boolean(busyId)}
                          onClick={() => { setError(""); setConfirmState({ id: offer.id, action: "accept" }); }}
                        >
                          {busyId === offer.id
                            ? "Đang xử lý..."
                            : "Chấp nhận trao đổi"}
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={Boolean(busyId)}
                          onClick={() =>
                            { setError(""); setConfirmState({ id: offer.id, action: "reject" }); }
                          }
                        >
                          Từ chối
                        </Button>
                      </>
                    )}

                    {!isReceiver && isPending && (
                      <Button size="sm" variant="outline" disabled={Boolean(busyId) || editing !== null}
                        onClick={() => setEditing(offer)}>Chỉnh sửa đề nghị</Button>
                    )}

                    {!isReceiver && isPending && (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={Boolean(busyId)}
                        onClick={() =>
                          { setError(""); setConfirmState({ id: offer.id, action: "cancel" }); }
                        }
                      >
                        Hủy đề nghị
                      </Button>
                    )}

                    {offer.transaction && (
                      <Link
                        href="/transactions"
                        className="inline-flex items-center rounded-xl border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/15"
                      >
                        Xem giao dịch trao đổi →
                      </Link>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {editing && <EditOfferModal key={editing.id} offer={editing} onClose={() => setEditing(null)}
        onSaved={(updated) => {
          setOffers((previous) => previous.map((item) => item.id === updated.id ? updated : item));
          setNotice("Đã lưu thay đổi đề nghị trao đổi.");
        }} />}
      <ConfirmDialog
        open={confirmState !== null}
        title={
          confirmState?.action === "accept" ? "Chấp nhận trao đổi thiết bị?" : confirmState?.action === "reject"
            ? "Từ chối đề nghị trao đổi?"
            : "Hủy đề nghị trao đổi?"
        }
        description={
          confirmState?.action === "accept"
            ? "Cả hai thiết bị sẽ được giữ chỗ cho giao dịch này. Các đề nghị cạnh tranh đang chờ sẽ bị từ chối."
            : confirmState?.action === "reject"
            ? "Đề nghị trao đổi này sẽ bị từ chối."
            : "Đề nghị trao đổi sẽ bị hủy và không thể khôi phục."
        }
        confirmLabel={
          confirmState?.action === "accept" ? "Xác nhận trao đổi" : confirmState?.action === "reject" ? "Xác nhận từ chối" : "Hủy đề nghị"
        }
        confirmVariant={confirmState?.action === "reject" ? "danger" : "primary"}
        isLoading={Boolean(confirmState && busyId === confirmState.id)}
        onConfirm={handleConfirmedAction}
        onClose={() => { if (!acting.current) setConfirmState(null); }}
      >
        {error && <p role="alert" className="text-danger">{error}</p>}
      </ConfirmDialog>
      {selectedTarget && <ExchangeOfferModal open={createOpen} targetListing={selectedTarget}
        onClose={() => setCreateOpen(false)} onCreated={async () => {
          setNotice("Đã gửi đề nghị trao đổi thành công.");
          setTab("sent");
          setError("");
          try { await refreshOffers(); }
          catch { setError("Đề nghị đã được gửi nhưng danh sách chưa tải lại được. Vui lòng tải lại trang."); }
        }} />}
    </div>
  );
}
