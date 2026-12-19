"use client";

import Link from "next/link";
import { Button, Card, PriceText, StatusBadge, resolveListingImages } from "@/components/ui";
import { ExchangeSwapIcon } from "@/components/ui/Icons";
import { EXCHANGE_OFFER_STATUS } from "@/lib/constants";
import type { ExchangeOfferDTO } from "../service";
import { ExchangeCompareSnippet } from "./ExchangeCompareSnippet";

export type ExchangeAction = "accept" | "reject" | "cancel";

interface ExchangeOfferCardProps {
  offer: ExchangeOfferDTO;
  currentUserId: string;
  disabled: boolean;
  busy: boolean;
  onAction: (id: string, action: ExchangeAction) => void;
  onEdit: (offer: ExchangeOfferDTO) => void;
}

function DeviceSummary({ device, label }: { device: ExchangeOfferDTO["targetListing"]; label: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-border-subtle bg-muted p-3">
      <Link href={`/listings/${device.id}`} className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-surface">
        <img src={resolveListingImages(undefined, device.imagesJson)[0]} alt={device.title} className="h-full w-full object-cover"
          onError={(event) => { const image = event.currentTarget;if (!image.dataset.fallback) { image.dataset.fallback = "true";image.src = "/images/placeholder-device.svg"; } }} />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-muted-foreground">{label}</p>
        <Link href={`/listings/${device.id}`} className="line-clamp-2 text-sm font-bold text-foreground hover:text-primary">{device.title}</Link>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <PriceText amount={device.price} size="sm" /><StatusBadge status={device.status} entity="listing" />
        </div>
      </div>
    </div>
  );
}

export function ExchangeOfferCard({ offer, currentUserId, disabled, busy, onAction, onEdit }: ExchangeOfferCardProps) {
  const isReceiver = offer.receiverId === currentUserId;
  const isProposer = offer.proposerId === currentUserId;
  const isPending = offer.status === EXCHANGE_OFFER_STATUS.PENDING;
  return (
    <Card className="rounded-2xl border-border-subtle bg-surface p-4 text-foreground shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={offer.status} entity="exchangeOffer" />
          <span className="rounded-md bg-muted px-2 py-1 text-xs font-semibold text-muted-foreground">
            {isReceiver ? `Đề nghị gửi tới bạn từ ${offer.proposer.fullName}` : `Bạn đề nghị đổi tới ${offer.receiver.fullName}`}
          </span>
        </div>
        <span className="rounded-lg border border-border-subtle bg-muted px-2 py-1 text-xs">
          {offer.cashTopUp > 0 ? <>Tiền bù kèm (người gửi trả): <PriceText amount={offer.cashTopUp} size="sm" /></> : "Đổi ngang - Bù 0đ"}
        </span>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-center">
        <DeviceSummary device={offer.offeredListing} label={`Máy đem đổi - ${offer.proposer.fullName}`} />
        <ExchangeSwapIcon className="mx-auto h-6 w-6 text-primary" />
        <DeviceSummary device={offer.targetListing} label={`Máy mục tiêu - ${offer.receiver.fullName}`} />
      </div>
      <ExchangeCompareSnippet offer={offer} />
      {offer.message && <p className="mt-3 break-words rounded-xl bg-muted px-3 py-2 text-sm"><span className="font-semibold">Lời nhắn: </span>{offer.message}</p>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-3">
        <p className="text-xs text-muted-foreground">Tạo lúc {new Date(offer.createdAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</p>
        <div className="flex flex-wrap gap-2">
          {isReceiver && isPending && <>
            <Button size="sm" disabled={disabled} onClick={() => onAction(offer.id, "accept")}>{busy ? "Đang xử lý..." : "Chấp nhận trao đổi"}</Button>
            <Button size="sm" variant="danger" disabled={disabled} onClick={() => onAction(offer.id, "reject")}>Từ chối</Button>
          </>}
          {isProposer && isPending && <>
            <Button size="sm" variant="outline" disabled={disabled} onClick={() => onEdit(offer)}>Chỉnh sửa đề nghị</Button>
            <Button size="sm" variant="secondary" disabled={disabled} onClick={() => onAction(offer.id, "cancel")}>Hủy đề nghị</Button>
          </>}
          {offer.transaction && <Link href="/transactions" className="rounded-xl border border-border-subtle bg-muted px-3 py-2 text-xs font-semibold text-primary hover:underline">Xem giao dịch trao đổi</Link>}
        </div>
      </div>
    </Card>
  );
}
