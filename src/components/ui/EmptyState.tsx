import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyUfoIllustration } from "./EmptyUfoIllustration";

export interface EmptyStateProps {
  /** Giữ tương thích ngược với các màn hình hiện tại; mặc định hiển thị hình minh họa SVG đĩa bay Elade. */
  icon?: ReactNode | string;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  children?: ReactNode;
}

/**
 * EmptyState — Hiển thị khi danh sách rỗng hoặc không tìm thấy kết quả.
 * Sử dụng thống nhất hình minh họa SVG đĩa bay Elade kèm tiêu đề và mô tả bên dưới.
 */
export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  children,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#dfd5cc] bg-white px-6 py-10 text-center">
      <div className="animate-elade-fade-up">
        <EmptyUfoIllustration size="md" />
      </div>
      <h3 className="mt-4 text-base font-extrabold text-[#222222]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#6b5e55]">{description}</p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#7c4a2d] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#633922]"
        >
          <span>{actionLabel}</span>
        </Link>
      )}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
