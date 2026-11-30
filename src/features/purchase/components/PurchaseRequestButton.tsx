"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Modal } from "@/components/ui";
import { useAppSession } from "@/features/cart";
import { ROLES } from "@/lib/constants";
import { PurchaseRequestForm } from "./PurchaseRequestForm";

export interface PurchaseRequestButtonProps {
  listingId: string;
  listingTitle: string;
  price: number;
  sellerId?: string;
  isAvailableForDeal: boolean;
  label?: string;
}

/** Điểm tích hợp TV5: TV4 chỉ cần import component này vào Action Slot. */
export function PurchaseRequestButton({
  listingId, listingTitle, price, sellerId, isAvailableForDeal, label = "Gửi yêu cầu mua",
}: PurchaseRequestButtonProps) {
  const router = useRouter();
  const { user, authLoading } = useAppSession();
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState(false);
  const pending = useRef(false);
  const ownListing = Boolean(user && sellerId && user.id === sellerId);
  const disabled = authLoading || !isAvailableForDeal || ownListing || user?.role === ROLES.ADMIN;

  function openForm() {
    if (!user) {
      router.push("/login");
      return;
    }
    setNotice(false);
    setOpen(true);
  }

  return (
    <div data-slot="tv5-purchase-action" className="space-y-2">
      <Button size="sm" variant="outline" disabled={disabled} onClick={openForm}>
        {label}
      </Button>
      {ownListing && <p className="text-xs text-slate-500">Bạn không thể mua tin của chính mình.</p>}
      {!isAvailableForDeal && <p className="text-xs text-slate-500">Tin hiện không nhận yêu cầu mua.</p>}
      {notice && <p role="status" className="text-xs text-emerald-800">
        Đã gửi yêu cầu. <Link href="/buyer/requests" className="underline">Xem yêu cầu đã gửi</Link>
      </p>}
      <Modal
        open={open} onClose={() => { if (!pending.current) setOpen(false); }}
        title="Gửi yêu cầu mua" description="Chọn giá mua và để lại lời nhắn cho người bán."
      >
        {open && <PurchaseRequestForm
          listingId={listingId} listingTitle={listingTitle} price={price}
          onPendingChange={(value) => { pending.current = value; }}
          onSubmitted={() => { setOpen(false); setNotice(true); router.refresh(); }}
        />}
      </Modal>
    </div>
  );
}
