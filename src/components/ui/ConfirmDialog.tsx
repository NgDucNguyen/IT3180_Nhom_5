"use client";

import type { ReactNode } from "react";
import { Button, type ButtonVariant } from "./Button";
import { Modal } from "./Modal";

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: ButtonVariant;
  isLoading?: boolean;
  children?: ReactNode;
}

/**
 * ConfirmDialog — Hộp thoại xác nhận hành động quan trọng dùng chung.
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Xác nhận",
  cancelLabel = "Hủy bỏ",
  confirmVariant = "primary",
  isLoading = false,
  children,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={children ? description : undefined}
      size="sm"
      footer={
        <>
          <Button
            variant="outline"
            size="md"
            disabled={isLoading}
            onClick={onClose}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={confirmVariant}
            size="md"
            disabled={isLoading}
            onClick={onConfirm}
          >
            {isLoading ? "Đang xử lý..." : confirmLabel}
          </Button>
        </>
      }
    >
      {children ? (
        <div className="text-xs leading-relaxed text-[#57493f]">{children}</div>
      ) : (
        <p className="text-sm leading-relaxed text-[#57493f]">{description}</p>
      )}
    </Modal>
  );
}
