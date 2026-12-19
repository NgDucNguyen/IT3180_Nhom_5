"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Card, ConfirmDialog, EmptyState, Select } from "@/components/ui";
import { ExchangeSwapIcon } from "@/components/ui/Icons";
import { EXCHANGE_OFFER_STATUS, LISTING_STATUS } from "@/lib/constants";
import type { ExchangeOfferDTO } from "../service";
import { useExchangeOffers } from "../hooks/use-exchange-offers";
import { ExchangeOfferModal, type ExchangeTarget } from "./ExchangeOfferModal";
import { ExchangeOfferCard } from "./ExchangeOfferCard";
import { EditOfferModal } from "./EditOfferModal";

export interface ExchangesWorkspaceProps {
  currentUserId: string;
  currentUserRole: string;
  initialOffers: ExchangeOfferDTO[];
  exchangeTargets?: ExchangeTarget[];
}

export function ExchangesWorkspace({ currentUserId, initialOffers, exchangeTargets = [] }: ExchangesWorkspaceProps) {
  const state = useExchangeOffers(initialOffers);
  const [tab, setTab] = useState<"all" | "received" | "sent">(initialOffers.some((offer) =>
    offer.receiverId === currentUserId && offer.status === EXCHANGE_OFFER_STATUS.PENDING) ? "received" : "sent");
  const [selectedTargetId, setSelectedTargetId] = useState(exchangeTargets[0]?.id ?? "");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<ExchangeOfferDTO | null>(null);
  const received = state.offers.filter((offer) => offer.receiverId === currentUserId);
  const sent = state.offers.filter((offer) => offer.proposerId === currentUserId);
  const visible = tab === "received" ? received : tab === "sent" ? sent : state.offers;
  const targets = exchangeTargets.filter((target) => !state.offers.some((offer) =>
    (offer.targetListingId === target.id && offer.targetListing.status !== LISTING_STATUS.ACTIVE)
    || (offer.offeredListingId === target.id && offer.offeredListing.status !== LISTING_STATUS.ACTIVE)));
  const selectedTarget = targets.find((target) => target.id === selectedTargetId) ?? targets[0];
  const tabs = [{ id: "all", label: "Tất cả", count: state.offers.length },
    { id: "received", label: "Đề nghị đã nhận", count: received.length },
    { id: "sent", label: "Đề nghị đã gửi", count: sent.length }] as const;
  const pendingReceived = received.filter((offer) => offer.status === EXCHANGE_OFFER_STATUS.PENDING).length;

  return (
    <div className="space-y-5 text-foreground">
      <Card className="space-y-3 rounded-2xl border-border-subtle bg-surface p-4">
        <h2 className="font-extrabold">Tạo đề nghị trao đổi mới</h2>
        <p className="text-sm text-muted-foreground">Chọn thiết bị muốn nhận rồi chọn máy của bạn để gửi đề nghị. Gửi đề nghị chưa giữ chỗ; chỉ khi được chấp nhận, cả hai máy mới được giữ cho giao dịch.</p>
        <Select id="exchange-target-listing" label="Thiết bị bạn muốn đổi lấy" value={selectedTarget?.id ?? ""}
          onChange={(event) => setSelectedTargetId(event.target.value)} disabled={Boolean(state.busyId) || createOpen || Boolean(editing)}
          options={targets.map((target) => ({ value: target.id, label: target.title }))} placeholder="Chưa có thiết bị nhận trao đổi" />
        <Button disabled={!selectedTarget || Boolean(state.busyId) || Boolean(editing)} onClick={() => setCreateOpen(true)}>Chọn thiết bị của bạn để gửi đề nghị</Button>
      </Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Hộp đề nghị trao đổi" className="inline-flex flex-wrap rounded-xl border border-border-subtle bg-surface p-1">
          {tabs.map((item) => <button key={item.id} type="button" role="tab" aria-selected={tab === item.id}
            onClick={() => setTab(item.id)} className={`rounded-lg px-3 py-2 text-xs font-bold transition ${tab === item.id ? "bg-primary text-white" : "text-muted-foreground hover:bg-muted"}`}>
            {item.label} ({item.count})
            {item.id === "received" && pendingReceived > 0 && <span className="ml-1 rounded-full bg-muted px-1.5 py-0.5 text-foreground" aria-label={`${pendingReceived} đề nghị chưa phản hồi`}>{pendingReceived}</span>}
          </button>)}
        </div>
        <Link href="/listings?allowExchange=true" className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted">
          <ExchangeSwapIcon className="h-4 w-4" />Tìm máy nhận trao đổi
        </Link>
      </div>
      {state.error && !state.confirm && <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{state.error}</p>}
      {state.notice && <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-muted p-3 text-sm">
        <span>{state.notice}</span>
        {state.transactionNotice && <Link href="/transactions" className="font-semibold text-primary underline">Mở Giao dịch</Link>}
      </div>}
      {visible.length === 0 ? <EmptyState icon={<ExchangeSwapIcon className="h-7 w-7 text-primary" />}
        title="Chưa có đề nghị trao đổi nào" description="Chọn một máy đang nhận trao đổi, rồi dùng thiết bị đang hoạt động của bạn để gửi đề nghị."
        actionLabel="Xem máy nhận trao đổi" actionHref="/listings?allowExchange=true" /> :
        <div className="space-y-4">{visible.map((offer) => <ExchangeOfferCard key={offer.id} offer={offer} currentUserId={currentUserId}
          disabled={Boolean(state.busyId) || Boolean(editing) || createOpen} busy={state.busyId === offer.id}
          onAction={state.openConfirm} onEdit={(selected) => { state.clearError();setEditing(selected); }} />)}</div>}
      <ConfirmDialog open={state.confirm !== null}
        title={state.confirm?.action === "accept" ? "Chấp nhận trao đổi thiết bị?" : state.confirm?.action === "reject" ? "Từ chối đề nghị trao đổi?" : "Hủy đề nghị trao đổi?"}
        description={state.confirm?.action === "accept" ? "Cả hai thiết bị sẽ được giữ chỗ và các yêu cầu cạnh tranh đang chờ sẽ bị từ chối."
          : state.confirm?.action === "reject" ? "Đề nghị sẽ được đánh dấu đã từ chối; tình trạng hai thiết bị không thay đổi." : "Đề nghị sẽ bị hủy và không thể khôi phục."}
        confirmLabel={state.confirm?.action === "accept" ? "Xác nhận trao đổi" : state.confirm?.action === "reject" ? "Xác nhận từ chối" : "Hủy đề nghị"}
        confirmVariant={state.confirm?.action === "reject" ? "danger" : "primary"} isLoading={Boolean(state.busyId)}
        onConfirm={() => void state.performAction()} onClose={state.closeConfirm}>
        {state.error && <p role="alert" className="text-danger">{state.error}</p>}
      </ConfirmDialog>
      {selectedTarget && <ExchangeOfferModal open={createOpen} targetListing={selectedTarget} onClose={() => setCreateOpen(false)}
        onCreated={async () => { setTab("sent");await state.created(); }} />}
      {editing && <EditOfferModal key={editing.id} offer={editing} onClose={() => setEditing(null)} onSaved={state.saved} />}
    </div>
  );
}
