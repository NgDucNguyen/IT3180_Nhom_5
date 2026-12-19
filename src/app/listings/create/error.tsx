"use client";

import Link from "next/link";
import { Container } from "@/components/layout";
import { Button } from "@/components/ui";

export default function CreateListingError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="py-14">
      <Container>
        <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-rose-50/80 p-6 text-center space-y-4">
          <h1 className="text-lg font-extrabold text-rose-800">
            Không thể tải trang đăng tin
          </h1>
          <p className="text-sm text-rose-700">
            Đã xảy ra sự cố tạm thời khi tải dữ liệu biểu mẫu. Vui lòng thử lại.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Button onClick={reset} size="sm">Thử lại</Button>
            <Link
              href="/seller/listings"
              className="rounded-xl border border-[#dfd5cc] bg-white px-3.5 py-2 text-xs font-bold text-[#3e2723]"
            >
              Về tin đăng của tôi
            </Link>
          </div>
        </div>
      </Container>
    </main>
  );
}
