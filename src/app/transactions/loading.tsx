import { Container } from "@/components/layout";

export default function TransactionsLoading() {
  return (
    <main className="py-8 sm:py-10" aria-busy="true" aria-label="Đang tải giao dịch">
      <Container>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="h-8 w-56 animate-pulse rounded-xl bg-[#e7dfd8] dark:bg-[#2d2420]" />
          <div className="h-9 w-36 animate-pulse rounded-xl bg-[#e7dfd8] dark:bg-[#2d2420]" />
        </div>

        <div className="space-y-5">
          <div className="flex gap-2 rounded-2xl border border-[#e7dfd8] bg-white p-2 dark:border-[#362b25] dark:bg-[#1e1815]">
            <div className="h-9 w-44 animate-pulse rounded-xl bg-[#efeae6] dark:bg-[#27201c]" />
            <div className="h-9 w-48 animate-pulse rounded-xl bg-[#efeae6] dark:bg-[#27201c]" />
          </div>

          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-8 w-32 animate-pulse rounded-full bg-[#e7dfd8] dark:bg-[#2d2420]"
              />
            ))}
          </div>

          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="rounded-2xl border border-[#e7dfd8] bg-white p-5 dark:border-[#362b25] dark:bg-[#1e1815]"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex gap-3.5">
                    <div className="hidden h-20 w-20 shrink-0 animate-pulse rounded-xl bg-[#efeae6] sm:block dark:bg-[#27201c]" />
                    <div className="space-y-2.5">
                      <div className="flex gap-2">
                        <div className="h-5 w-24 animate-pulse rounded-full bg-[#efeae6] dark:bg-[#27201c]" />
                        <div className="h-5 w-28 animate-pulse rounded-full bg-[#efeae6] dark:bg-[#27201c]" />
                      </div>
                      <div className="h-5 w-64 animate-pulse rounded-lg bg-[#e7dfd8] dark:bg-[#2d2420]" />
                      <div className="h-4 w-80 max-w-full animate-pulse rounded-lg bg-[#efeae6] dark:bg-[#27201c]" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <div className="h-9 w-36 animate-pulse rounded-xl bg-[#e7dfd8] dark:bg-[#2d2420]" />
                    <div className="h-9 w-28 animate-pulse rounded-xl bg-[#efeae6] dark:bg-[#27201c]" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </main>
  );
}
