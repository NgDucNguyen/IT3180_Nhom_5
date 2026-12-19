"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Container } from "@/components/layout";
import { Button } from "@/components/ui";
import { AlertTriangleIcon } from "@/components/ui/Icons";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Root Error Boundary — Bắt lỗi runtime toàn ứng dụng theo tông Warm Brown & Dark Mode.
 */
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    // Giữ lại digest cho công cụ theo dõi lỗi nếu cần (không log thông tin nhạy cảm)
    void error.digest;
  }, [error]);

  return (
    <main className="py-16">
      <Container>
        <div className="mx-auto max-w-lg rounded-3xl border border-[#e7dfd8] bg-white p-8 text-center shadow-sm dark:border-border-subtle dark:bg-surface">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
            <AlertTriangleIcon className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-[#222222] dark:text-foreground">
            Đã có sự cố xảy ra
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#6b5e55] dark:text-muted-foreground">
            Rất tiếc, trang bạn đang xem gặp lỗi ngoài ý muốn. Bạn có thể thử tải
            lại trang hoặc quay về Trang chủ Elade.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button variant="primary" size="md" onClick={reset}>
              Thử tải lại
            </Button>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-xl border border-[#dfd5cc] bg-[#faf7f4] px-4 py-2 text-xs font-bold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d] dark:border-border-strong dark:bg-surface-subtle dark:text-foreground"
            >
              Về Trang chủ
            </Link>
          </div>
        </div>
      </Container>
    </main>
  );
}
