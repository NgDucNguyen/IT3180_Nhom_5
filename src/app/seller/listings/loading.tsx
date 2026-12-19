import { Container } from "@/components/layout";

export default function SellerListingsLoading() {
  return (
    <main className="py-8 sm:py-10">
      <Container>
        <div className="mx-auto max-w-5xl space-y-5 animate-pulse">
          <div className="h-20 rounded-2xl border border-[#e7dfd8] bg-white" />
          <div className="flex gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-8 w-24 rounded-full bg-[#e7dfd8]" />
            ))}
          </div>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl border border-[#e7dfd8] bg-white" />
          ))}
        </div>
      </Container>
    </main>
  );
}
