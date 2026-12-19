import { forwardRef, useId, type TextareaHTMLAttributes } from "react";

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
  containerClassName?: string;
}

/**
 * Textarea — Ô nhập văn bản nhiều dòng dùng chung (Mô tả thiết bị TV3, Lời nhắn mua TV5, Lý do báo cáo TV8).
 *
 * Chủ sở hữu: TV4 (UI/UX Lead).
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    {
      label,
      helperText,
      error,
      id,
      required,
      disabled,
      rows = 4,
      className = "",
      containerClassName = "",
      ...rest
    },
    ref,
  ) {
    const autoId = useId();
    const textareaId = id ?? rest.name ?? autoId;
    const hasError = Boolean(error);

    return (
      <div className={`w-full ${containerClassName}`.trim()}>
        {label && (
          <label
            htmlFor={textareaId}
            className="mb-1.5 block text-xs font-bold text-slate-700"
          >
            {label}
            {required && (
              <span className="ml-1 text-rose-600" aria-hidden>
                *
              </span>
            )}
          </label>
        )}

        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          required={required}
          disabled={disabled}
          aria-invalid={hasError}
          className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#222222] transition placeholder:text-[#9a897c] focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-[#f6f4f2] disabled:text-[#8c7a6b] dark:bg-surface dark:text-foreground dark:placeholder:text-muted-foreground dark:disabled:bg-muted ${
            hasError
              ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-500/50"
              : "border-[#dfd5cc] focus:border-[#7c4a2d] focus:ring-[#7c4a2d]/20 dark:border-border-strong dark:focus:border-primary"
          } ${className}`.trim()}
          {...rest}
        />

        {hasError ? (
          <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
            {error}
          </p>
        ) : helperText ? (
          <p className="mt-1.5 text-xs text-slate-500">{helperText}</p>
        ) : null}
      </div>
    );
  },
);
