"use client";

import { useEffect, useRef, useState } from "react";
import { EXCHANGE_OFFER_STATUS, LISTING_STATUS } from "@/lib/constants";
import type { ExchangeOfferDTO } from "../service";
import type { ExchangeAction } from "../components/ExchangeOfferCard";

export function useExchangeOffers(initialOffers: ExchangeOfferDTO[]) {
  const [offers, setOffers] = useState(initialOffers);
  const [confirm, setConfirm] = useState<{ id: string; action: ExchangeAction } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [transactionNotice, setTransactionNotice] = useState(false);
  const acting = useRef(false);
  const refreshing = useRef<AbortController | null>(null);
  useEffect(() => () => refreshing.current?.abort(), []);

  async function refresh() {
    refreshing.current?.abort();
    const controller = new AbortController();refreshing.current = controller;
    const refreshed = new Map<string, ExchangeOfferDTO>();
    let page = 1;let total = 0;
    do {
      const response = await fetch(`/api/exchange-offers?box=all&page=${page}&limit=100`, {
        credentials: "same-origin", cache: "no-store",
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]),
      });
      const body = await response.json() as { data?: { items: ExchangeOfferDTO[]; total: number }; error?: { message?: string } };
      if (!response.ok || !body.data) throw new Error(body.error?.message ?? "Không thể tải lại đề nghị trao đổi.");
      for (const item of body.data.items) refreshed.set(item.id, item);
      total = body.data.total;page += 1;
      if (!body.data.items.length) break;
    } while (refreshed.size < total);
    if (!controller.signal.aborted) setOffers([...refreshed.values()]);
  }

  function openConfirm(id: string, action: ExchangeAction) {
    if (acting.current) return;
    setError("");setConfirm({ id, action });
  }

  async function performAction() {
    if (!confirm || acting.current) return;
    const { id, action } = confirm;
    const selected = offers.find((offer) => offer.id === id);
    acting.current = true;setBusyId(id);setError("");setNotice("");
    try {
      const response = await fetch(`/api/exchange-offers/${id}/${action}`, {
        method: "POST", credentials: "same-origin", signal: AbortSignal.timeout(15_000),
      });
      const body = await response.json() as { data?: { id: string; status: string }; error?: { message?: string } };
      if (!response.ok || !body.data) {
        setError(body.error?.message ?? "Không thể xử lý đề nghị trao đổi.");
        if (response.status === 409) { try { await refresh(); } catch { /* Giữ thông báo lỗi thao tác. */ } }
        return;
      }
      const result = body.data;
      setOffers((rows) => rows.map((offer) => {
        if (offer.id === id) {
          if (action !== "accept") return { ...offer, status: result.status };
          return { ...offer, status: EXCHANGE_OFFER_STATUS.ACCEPTED,
            targetListing: { ...offer.targetListing, status: LISTING_STATUS.IN_TRANSACTION },
            offeredListing: { ...offer.offeredListing, status: LISTING_STATUS.IN_TRANSACTION },
            transaction: { id: result.id, status: result.status } };
        }
        if (action !== "accept" || !selected) return offer;
        const reserved = [selected.targetListingId, selected.offeredListingId];
        const affected = reserved.includes(offer.targetListingId) || reserved.includes(offer.offeredListingId);
        return { ...offer,
          status: affected && offer.status === EXCHANGE_OFFER_STATUS.PENDING ? EXCHANGE_OFFER_STATUS.REJECTED : offer.status,
          targetListing: reserved.includes(offer.targetListingId) ? { ...offer.targetListing, status: LISTING_STATUS.IN_TRANSACTION } : offer.targetListing,
          offeredListing: reserved.includes(offer.offeredListingId) ? { ...offer.offeredListing, status: LISTING_STATUS.IN_TRANSACTION } : offer.offeredListing };
      }));
      setConfirm(null);setTransactionNotice(action === "accept");
      setNotice(action === "accept" ? "Đã chấp nhận trao đổi. Cả hai thiết bị đã được giữ chỗ; mở mục Giao dịch để theo dõi và xác nhận."
        : action === "reject" ? "Đã từ chối đề nghị trao đổi." : "Đã hủy đề nghị trao đổi.");
      try { await refresh(); }
      catch { setError("Thao tác đã thành công nhưng chưa tải lại được danh sách. Vui lòng tải lại trang."); }
    } catch {
      setError("Chưa nhận được kết quả từ máy chủ. Vui lòng kiểm tra lại danh sách trước khi thử lại.");
    } finally { acting.current = false;setBusyId(null); }
  }

  function saved(offer: ExchangeOfferDTO) {
    setOffers((rows) => rows.map((item) => item.id === offer.id ? offer : item));
    setError("");setTransactionNotice(false);setNotice("Đã chỉnh sửa đề nghị và thông báo cho người nhận.");
  }

  async function created() {
    setError("");setTransactionNotice(false);setNotice("Đã gửi đề nghị trao đổi thành công.");
    try { await refresh(); }
    catch { setError("Đề nghị đã được gửi nhưng danh sách chưa tải lại được. Vui lòng tải lại trang."); }
  }

  return { offers, confirm, busyId, error, notice, transactionNotice, openConfirm, performAction,
    saved, created, clearError: () => setError(""), closeConfirm: () => { if (!acting.current) setConfirm(null); } };
}
