import Link from "next/link";

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  basePath: string;
  searchParams?: Record<string, string | undefined>;
}

function buildPageUrl(
  basePath: string,
  page: number,
  searchParams?: Record<string, string | undefined>,
): string {
  const params = new URLSearchParams();
  if (searchParams) {
    for (const [key, value] of Object.entries(searchParams)) {
      if (value && key !== "page") {
        params.set(key, value);
      }
    }
  }
  if (page > 1) {
    params.set("page", String(page));
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

function getVisiblePages(currentPage: number, totalPages: number): Array<number | "..."> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const pages: Array<number | "..."> = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push("...");
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }
  if (end < totalPages - 1) pages.push("...");
  pages.push(totalPages);
  return pages;
}

/**
 * Pagination — Phân trang có cửa sổ rút gọn dấu "..." tông Nâu Ấm.
 */
export function Pagination({
  currentPage,
  totalPages,
  basePath,
  searchParams,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const safeCurrentPage = Math.min(Math.max(1, Math.floor(currentPage)), totalPages);
  const visiblePages = getVisiblePages(safeCurrentPage, totalPages);

  return (
    <nav
      aria-label="Phân trang danh sách"
      className="mt-8 flex flex-wrap items-center justify-center gap-1.5"
    >
      {safeCurrentPage > 1 ? (
        <Link
          href={buildPageUrl(basePath, safeCurrentPage - 1, searchParams)}
          className="rounded-xl border border-[#e7dfd8] bg-white px-3 py-1.5 text-xs font-semibold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
        >
          ← Trước
        </Link>
      ) : (
        <span className="cursor-not-allowed rounded-xl border border-[#efeae6] bg-[#faf7f4] px-3 py-1.5 text-xs font-medium text-[#a8988b]">
          ← Trước
        </span>
      )}

      {visiblePages.map((entry, idx) =>
        entry === "..." ? (
          <span
            key={`ellipsis-${idx}`}
            className="px-2 py-1.5 text-xs font-semibold text-[#8c7a6b]"
          >
            …
          </span>
        ) : (
          <Link
            key={entry}
            href={buildPageUrl(basePath, entry, searchParams)}
            aria-current={entry === safeCurrentPage ? "page" : undefined}
            className={`min-w-8 rounded-xl px-3 py-1.5 text-center text-xs font-bold transition ${
              entry === safeCurrentPage
                ? "bg-[#7c4a2d] text-white shadow-xs"
                : "border border-[#e7dfd8] bg-white text-[#3e2723] hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
            }`}
          >
            {entry}
          </Link>
        ),
      )}

      {safeCurrentPage < totalPages ? (
        <Link
          href={buildPageUrl(basePath, safeCurrentPage + 1, searchParams)}
          className="rounded-xl border border-[#e7dfd8] bg-white px-3 py-1.5 text-xs font-semibold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
        >
          Sau →
        </Link>
      ) : (
        <span className="cursor-not-allowed rounded-xl border border-[#efeae6] bg-[#faf7f4] px-3 py-1.5 text-xs font-medium text-[#a8988b]">
          Sau →
        </span>
      )}
    </nav>
  );
}
