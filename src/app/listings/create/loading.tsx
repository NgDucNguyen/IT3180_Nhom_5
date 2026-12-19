import { Container } from "@/components/layout";

export default function CreateListingLoading() {
  return (
    <main className="py-8 sm:py-10">
      <Container>
        <div className="mx-auto max-w-4xl space-y-5 animate-pulse">
          <div className="h-4 w-32 rounded bg-[#e7dfd8]" />
          <div className="h-8 w-56 rounded-lg bg-[#e7dfd8]" />
          <div className="h-64 rounded-2xl border border-[#e7dfd8] bg-white" />
          <div className="h-48 rounded-2xl border border-[#e7dfd8] bg-white" />
        </div>
      </Container>
    </main>
  );
}
