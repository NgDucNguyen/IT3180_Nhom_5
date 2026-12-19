import { Container } from "@/components/layout";

export default function ExchangesLoading() {
  return (
    <main className="py-8 sm:py-10" aria-busy="true" aria-label="Đang tải đề nghị trao đổi">
      <Container>
        <p role="status" className="mb-5 text-sm text-muted-foreground">Đang tải đề nghị trao đổi...</p>
        <div className="animate-pulse space-y-5" aria-hidden="true">
          <div className="h-8 w-64 rounded-lg bg-muted" />
          <div className="h-44 rounded-2xl border border-border-subtle bg-surface" />
          {[0, 1].map((key) => <div key={key} className="space-y-4 rounded-2xl border border-border-subtle bg-surface p-5">
            <div className="h-5 w-40 rounded bg-muted" />
            <div className="grid gap-4 sm:grid-cols-2"><div className="h-24 rounded-xl bg-muted" /><div className="h-24 rounded-xl bg-muted" /></div>
            <div className="h-28 rounded-xl bg-muted" />
          </div>)}
        </div>
      </Container>
    </main>
  );
}
