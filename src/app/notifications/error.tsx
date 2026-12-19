"use client";

import { Container } from "@/components/layout";
import { ErrorState } from "@/components/ui";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="py-8"><Container><ErrorState title="Chưa tải được thông báo"
    message="Vui lòng thử lại sau ít phút." onRetry={reset} backHref="/" backLabel="Về trang chủ" /></Container></main>;
}
