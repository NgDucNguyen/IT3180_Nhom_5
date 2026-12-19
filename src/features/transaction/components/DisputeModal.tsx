"use client";

import { ConfirmDialog } from "@/components/ui";

export interface DisputeModalProps {
  open: boolean;
  listingTitle?: string;
  reason: string;
  errorMessage?: string;
  isLoading: boolean;
  onReasonChange: (value: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

export function DisputeModal({
  open,
  listingTitle,
  reason,
  errorMessage,
  isLoading,
  onReasonChange,
  onClose,
  onConfirm,
}: DisputeModalProps) {
  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      onConfirm={onConfirm}
      title="Báo tranh chấp giao dịch?"
      description="Giao dịch sẽ bị đóng băng, tạm dừng bộ đếm tự động và chuyển Admin xử lý."
      confirmLabel="Gửi báo cáo"
      confirmVariant="danger"
      isLoading={isLoading}
    >
      <div className="space-y-3">
        <p className="dark:text-[#cbbdb2]">
          Hãy nêu rõ vấn đề để Admin xem xét. Sau khi gửi, hai bên không thể xác
          nhận, hủy hoặc nhắc đối tác cho đến khi có kết quả xử lý.
        </p>
        <textarea
          value={reason}
          onChange={(event) => onReasonChange(event.target.value)}
          maxLength={500}
          rows={4}
          required
          aria-label="Lý do báo tranh chấp"
          className="w-full rounded-xl border border-[#d8cec5] bg-white p-3 text-sm text-[#3e2723] outline-none focus:border-[#7c4a2d] dark:border-[#4a3b33] dark:bg-[#14100e] dark:text-[#f5efe9] dark:focus:border-[#e3a77c]"
          placeholder="Bắt buộc, tối đa 500 ký tự"
        />
        {listingTitle && (
          <p className="text-[11px] text-[#6b5e55] dark:text-[#b8a89c]">
            Giao dịch: {listingTitle}
          </p>
        )}
        {errorMessage && (
          <p
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-200"
          >
            {errorMessage}
          </p>
        )}
      </div>
    </ConfirmDialog>
  );
}
