"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CloseXIcon } from "./Icons";

export type ModalSize = "sm" | "md" | "lg" | "xl";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: ModalSize;
  className?: string;
}

const MODAL_SIZE_STYLES: Record<ModalSize, string> = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modal — Hộp thoại nổi chuẩn truy cập (Portal + focus trap + a11y unique ID + khóa cuộn nền + đóng bằng Esc).
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  className = "",
}: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Đưa focus vào phần tử tương tác đầu tiên bên trong Modal
    const focusTimer = window.setTimeout(() => {
      const container = dialogRef.current;
      if (!container) return;
      const focusables = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        container.focus();
      }
    }, 0);

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab") {
        const container = dialogRef.current;
        if (!container) return;
        const focusables = Array.from(
          container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (
            document.activeElement === first ||
            !container.contains(document.activeElement)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !container.contains(document.activeElement)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const modalNode = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="animate-elade-fade-in fixed inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={dialogRef}
        tabIndex={-1}
        className={`animate-elade-scale-in relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-[#e7dfd8] bg-white shadow-2xl focus:outline-none dark:border-border-subtle dark:bg-surface ${MODAL_SIZE_STYLES[size]} ${className}`.trim()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#efeae6] px-5 py-4 sm:px-6 dark:border-border-subtle">
          <div>
            <h2
              id={titleId}
              className="text-base font-extrabold text-[#222222] sm:text-lg dark:text-foreground"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-xs leading-relaxed text-[#6b5e55] dark:text-muted-foreground">
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#e7dfd8] text-[#6b5e55] transition hover:bg-[#f6f4f2] hover:text-[#222222] dark:border-border-subtle dark:text-muted-foreground dark:hover:bg-muted dark:hover:text-foreground"
          >
            <CloseXIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4 text-sm text-[#3e2723] sm:px-6 sm:py-5 dark:text-foreground">
          {children}
        </div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#efeae6] bg-[#faf7f4] px-5 py-3.5 sm:px-6 dark:border-border-subtle dark:bg-surface-subtle">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  // Trên trình duyệt đưa Modal lên document.body bằng Portal để tránh bị cắt bởi overflow/stacking context;
  // trong SSR / renderToStaticMarkup (không có document) trả về trực tiếp để giữ tương thích test.
  if (typeof document !== "undefined") {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
}
