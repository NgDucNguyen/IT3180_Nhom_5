"use client";

import Link from "next/link";
import { Button } from "@/components/ui";

export default function ExchangesError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-12 text-foreground">
      <section role="alert" className="rounded-2xl border border-border-subtle bg-surface p-6">
        <h1 className="text-xl font-bold">Chưa tải được đề nghị trao đổi</h1>
        <p className="mt-3 text-sm text-muted-foreground">Kết nối hoặc dữ liệu có thể vừa thay đổi. Bạn có thể thử tải lại; kiểm tra trạng thái đề nghị trước khi gửi lại thao tác.</p>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <Button onClick={retry}>Thử tải lại</Button>
          <Link href="/listings?allowExchange=true" className="text-sm font-semibold text-primary underline">Về danh sách thiết bị</Link>
        </div>
      </section>
    </main>
  );
}
