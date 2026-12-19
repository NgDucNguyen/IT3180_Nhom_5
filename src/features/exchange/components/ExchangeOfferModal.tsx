"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, Input, Modal, Select, Textarea } from "@/components/ui";

export interface ExchangeTarget {
  id: string;
  title: string;
}

interface OwnListing extends ExchangeTarget {
  price: number;
}

export interface ExchangeOfferModalProps {
  open: boolean;
  targetListing: ExchangeTarget;
  onClose: () => void;
  onCreated: () => void | Promise<void>;
}

/** Modal độc lập để TV4 có thể import vào Action Slot mà không sao chép logic. */
export function ExchangeOfferModal({ open, targetListing, onClose, onCreated }: ExchangeOfferModalProps) {
  const [ownListings, setOwnListings] = useState<OwnListing[]>([]);
  const [offeredId, setOfferedId] = useState("");
  const [cashTopUp, setCashTopUp] = useState("0");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");
    setError("");
    setCashTopUp("0");
    setMessage("");
    setOwnListings([]);
    setOfferedId("");
    void (async () => {
      try {
        const response = await fetch("/api/exchange-offers?includeOwn=true", {
          credentials: "same-origin", cache: "no-store", signal: controller.signal,
        });
        const body = await response.json() as {
          data?: { ownListings: OwnListing[] }; error?: { message: string };
        };
        if (!response.ok || !body.data) throw new Error(body.error?.message ?? "Không thể tải thiết bị của bạn.");
        if (!controller.signal.aborted) {
          const rows = body.data.ownListings.filter((row) => row.id !== targetListing.id);
          setOwnListings(rows);
          setOfferedId(rows[0]?.id ?? "");
        }
      } catch (cause) {
        if (!controller.signal.aborted) setLoadError(cause instanceof Error ? cause.message : "Không thể kết nối máy chủ.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [open, targetListing.id]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    if (message.trim().length > 500) { setError("Lời nhắn tối đa 500 ký tự.");return; }
    const amount = cashTopUp.trim() ? Number(cashTopUp) : 0;
    if (!offeredId || !Number.isInteger(amount) || amount < 0 || amount > 2_147_483_647) {
      setError("Chọn thiết bị Y và nhập tiền bù nguyên từ 0 đến 2.147.483.647 VND.");
      return;
    }
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/exchange-offers", {
        method: "POST", signal: AbortSignal.timeout(15_000), credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetListingId: targetListing.id, offeredListingId: offeredId,
          cashTopUp: amount, message }),
      });
      const body = await response.json() as { data?: { id: string }; error?: { message: string } };
      if (!response.ok || !body.data) {
        setError(body.error?.message ?? "Không thể gửi đề nghị trao đổi.");
        return;
      }
      await onCreated();
      onClose();
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng kiểm tra danh sách trước khi gửi lại.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={() => { if (!submitting.current) onClose(); }}
      title="Gửi đề nghị trao đổi thiết bị" description={`Thiết bị mục tiêu X: ${targetListing.title}`}>
      <form onSubmit={submit} className="space-y-4 text-foreground" aria-busy={loading || busy}>
        {loading && <p role="status">Đang tải thiết bị của bạn...</p>}
        {loadError && <p role="alert" className="text-danger">{loadError}</p>}
        {!loading && !loadError && ownListings.length === 0 && (
          <p>Bạn chưa có thiết bị đang hoạt động để trao đổi. <Link href="/listings/create" className="font-semibold text-primary underline">Đăng tin thiết bị của bạn</Link>.</p>
        )}
        <Select id="exchange-offered-listing" label="Thiết bị Y của bạn" required
          value={offeredId} onChange={(event) => setOfferedId(event.target.value)}
          disabled={loading || busy || ownListings.length === 0}
          options={ownListings.map((row) => ({ value: row.id,
            label: `${row.title} - ${row.price.toLocaleString("vi-VN")} ₫` }))} />
        <p className="text-sm text-muted-foreground">
          Máy đem đổi chỉ cần thuộc sở hữu của bạn và đang hoạt động, không cần bật Nhận trao đổi.
          Mỗi máy có tối đa 5 đề nghị đang chờ; đề nghị hết hạn sau 7 ngày và tự hủy khi truy cập lại.
        </p>
        <Input id="exchange-cash-top-up" label="Tiền bạn bù thêm (VND)" type="number"
          min={0} max={2_147_483_647} step={1} value={cashTopUp}
          onChange={(event) => setCashTopUp(event.target.value)} disabled={busy}
          helperText="Tiền bù do bạn trả cho người nhận; nhập 0 nếu đổi ngang. Nếu cần nhận tiền bù, hãy hủy đề nghị cũ, bật Nhận trao đổi cho máy của bạn và nhờ bên kia gửi đề nghị ngược lại." />
        <Textarea id="exchange-message" label="Lời nhắn (không bắt buộc)" maxLength={500}
          value={message} onChange={(event) => setMessage(event.target.value)} disabled={busy} />
        <p className="text-right text-xs text-muted-foreground">{message.length}/500 ký tự</p>
        {error && <p role="alert" className="text-danger">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Đóng</Button>
          <Button type="submit" disabled={loading || busy || !offeredId || Boolean(loadError)}>
            {busy ? "Đang gửi..." : "Gửi đề nghị"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
