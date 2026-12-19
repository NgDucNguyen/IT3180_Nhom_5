"use client";

import Link from "next/link";
import { Container } from "@/components/layout";
import { Button, Card } from "@/components/ui";
import { AlertTriangleIcon } from "@/components/ui/Icons";

interface TransactionsErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function TransactionsError({
  error,
  reset,
}: TransactionsErrorProps) {
  return (
    <main className="py-10">
      <Container>
        <Card className="mx-auto max-w-lg rounded-2xl border-[#e7dfd8] p-6 text-center dark:border-[#362b25] dark:bg-[#1e1815]">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
            <AlertTriangleIcon className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-extrabold text-[#222222] dark:text-[#f5efe9]">
            Không thể tải danh sách giao dịch
          </h1>
          <p className="mt-2 text-sm text-[#6b5e55] dark:text-[#b8a89c]">
            Đã xảy ra sự cố tạm thời khi truy vấn dữ liệu đơn bán và giao dịch.
            Vui lòng thử tải lại.
          </p>
          {error.digest && (
            <p className="mt-2 text-xs text-[#8c7a6b] dark:text-[#a69588]">
              Mã lỗi: {error.digest}
            </p>
          )}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button variant="primary" size="md" onClick={reset}>
              Thử lại
            </Button>
            <Link
              href="/"
              className="inline-flex items-center rounded-xl border border-[#dfd5cc] bg-white px-4 py-2 text-sm font-semibold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d] dark:border-[#362b25] dark:bg-[#27201c] dark:text-[#f5efe9] dark:hover:border-[#e3a77c]"
            >
              Về trang chủ
            </Link>
          </div>
        </Card>
      </Container>
    </main>
  );
}
