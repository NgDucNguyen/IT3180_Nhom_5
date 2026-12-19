"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button, Input, Modal, Textarea } from "@/components/ui";
import type { ExchangeOfferDTO } from "../service";
import { EXCHANGE_MAX_CASH_TOP_UP, validateExchangeOfferChanges } from "../validation";

interface EditOfferModalProps {
  offer: ExchangeOfferDTO;
  onClose: () => void;
  onSaved: (offer: ExchangeOfferDTO) => void;
}

/** Được gắn mới bằng key khi đổi đề nghị, giữ dữ liệu đang nhập nếu lưu thất bại. */
export function EditOfferModal({ offer, onClose, onSaved }: EditOfferModalProps) {
  const [cashTopUp, setCashTopUp] = useState(String(offer.cashTopUp));
  const [message, setMessage] = useState(offer.message ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const dirty = Number(cashTopUp || "0") !== offer.cashTopUp || (message.trim() || null) !== offer.message;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const checked = validateExchangeOfferChanges({ cashTopUp: cashTopUp.trim() ? Number(cashTopUp) : 0, message });
    if (!checked.valid) { setError(checked.message); return; }
    submitting.current = true;setBusy(true);setError("");
    try {
      const response = await fetch(`/api/exchange-offers/${offer.id}`, {
        method: "PATCH", credentials: "same-origin", signal: AbortSignal.timeout(15_000),
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(checked.data),
      });
      const body = await response.json() as { data?: ExchangeOfferDTO; error?: { message?: string } };
      if (!response.ok || !body.data) {
        setError(body.error?.message ?? "Không thể chỉnh sửa đề nghị. Vui lòng tải lại để kiểm tra trạng thái.");
        return;
      }
      onSaved(body.data);
      onClose();
    } catch {
      setError("Chưa nhận được kết quả lưu. Vui lòng kiểm tra lại danh sách trước khi thử lại.");
    } finally { submitting.current = false;setBusy(false); }
  }

  return (
    <Modal open onClose={() => { if (!submitting.current) onClose(); }} title="Chỉnh sửa đề nghị trao đổi"
      description={`Đổi ${offer.offeredListing.title} lấy ${offer.targetListing.title}`}>
      <form onSubmit={submit} aria-busy={busy} className="space-y-4 text-foreground">
        <p className="text-sm text-muted-foreground">Chỉ thay đổi tiền bù và lời nhắn. Thời hạn 7 ngày vẫn tính từ lúc gửi ban đầu. Người nhận sẽ được thông báo để xem lại thỏa thuận.</p>
        <Input id="edit-exchange-cash" label="Tiền bạn bù thêm (VND)" type="number" min={0}
          max={EXCHANGE_MAX_CASH_TOP_UP} step={1} value={cashTopUp} disabled={busy}
          onChange={(event) => setCashTopUp(event.target.value)}
          helperText="Khoản người gửi trả cho người nhận; 0 nghĩa là đổi ngang." />
        <Textarea id="edit-exchange-message" label="Lời nhắn" maxLength={500} value={message}
          onChange={(event) => setMessage(event.target.value)} disabled={busy} />
        <p className="text-right text-xs text-muted-foreground">{message.length}/500 ký tự</p>
        {error && <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Đóng</Button>
          <Button type="submit" disabled={busy || !dirty}>{busy ? "Đang lưu..." : "Lưu thay đổi"}</Button>
        </div>
      </form>
    </Modal>
  );
}
