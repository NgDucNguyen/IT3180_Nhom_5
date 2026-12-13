"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, PriceText, Textarea } from "@/components/ui";
import type { PurchaseRequestDTO } from "../service";
import { isLowPurchaseOffer } from "../policy";

export interface PurchaseRequestFormProps {
  listingId: string;
  listingTitle: string;
  price: number;
  onSubmitted?: (request: PurchaseRequestDTO) => void;
  onPendingChange?: (pending: boolean) => void;
}

/** Form dùng được trong Modal của TV5 hoặc Action Slot do TV4 tích hợp. */
export function PurchaseRequestForm({
  listingId, listingTitle, price, onSubmitted, onPendingChange,
}: PurchaseRequestFormProps) {
  const router = useRouter();
  const formId = useId();
  const submitting = useRef(false);
  const [mode, setMode] = useState<"listed" | "offer">("listed");
  const [offeredPrice, setOfferedPrice] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setError("");
    setSuccess(false);
    const priceValue = mode === "listed" ? 0 : Number(offeredPrice);
    if ((mode === "offer" && !offeredPrice.trim()) || !Number.isInteger(priceValue)
      || priceValue < 0 || priceValue > 2_147_483_647) {
      setError("Giá đề xuất phải là số nguyên từ 0 đến 2.147.483.647 VND.");
      return;
    }
    if (message.length > 500) {
      setError("Lời nhắn tối đa 500 ký tự.");
      return;
    }
    submitting.current = true;
    setPending(true);
    onPendingChange?.(true);
    try {
      const response = await fetch("/api/purchase-requests", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        // Danh tính người mua do server lấy từ cookie, không truyền buyerId từ form.
        body: JSON.stringify({ listingId, offeredPrice: priceValue, message: message.trim() || null }),
      });
      const body = await response.json() as {
        data?: PurchaseRequestDTO;
        error?: { message?: string };
      };
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok || !body.data) {
        setError(body.error?.message ?? "Không thể gửi yêu cầu mua. Vui lòng thử lại.");
        return;
      }
      setSuccess(true);
      setMessage("");
      onSubmitted?.(body.data);
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      submitting.current = false;
      setPending(false);
      onPendingChange?.(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" aria-busy={pending}>
      <div className="rounded-xl bg-slate-50 p-3">
        <p className="font-semibold text-slate-900">{listingTitle}</p>
        <p className="mt-1 text-xs text-slate-600">Giá niêm yết: <PriceText amount={price} size="sm" /></p>
      </div>
      <fieldset className="space-y-2" disabled={pending}>
        <legend className="mb-2 text-xs font-bold text-slate-700">Chọn giá mua</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name={`${formId}-mode`} checked={mode === "listed"} onChange={() => setMode("listed")} />
          Đồng ý giá niêm yết
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name={`${formId}-mode`} checked={mode === "offer"} onChange={() => setMode("offer")} />
          Đề xuất giá thương lượng
        </label>
      </fieldset>
      {mode === "offer" && <Input
        id={`${formId}-price`} label="Giá đề xuất (VND)" type="number"
        min={0} max={2_147_483_647} step={1} required disabled={pending}
        value={offeredPrice} onChange={(event) => setOfferedPrice(event.target.value)}
        helperText="Nhập 0 để đồng ý giá niêm yết."
      />}
      {mode === "offer" && isLowPurchaseOffer(Number(offeredPrice), price) && (
        <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          Giá đề nghị dưới 10% giá niêm yết và có thể không phù hợp. Hãy kiểm tra lại trước khi gửi; người bán có quyền từ chối.
        </p>
      )}
      <Textarea
        id={`${formId}-message`} label="Lời nhắn cho người bán" maxLength={500}
        rows={3} disabled={pending} value={message}
        onChange={(event) => setMessage(event.target.value)}
        helperText={`${message.length}/500 ký tự`}
      />
      <p className="text-xs text-slate-500">Yêu cầu tự hết hạn sau 7 ngày chưa được phản hồi khi danh sách được tải lại. Thiết bị được xác nhận giao dịch khi người bán chấp nhận.</p>
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {success && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Đã gửi yêu cầu mua thành công.</p>}
      <Button type="submit" fullWidth disabled={pending || success}>
        {pending ? "Đang gửi yêu cầu..." : "Gửi yêu cầu mua"}
      </Button>
    </form>
  );
}
