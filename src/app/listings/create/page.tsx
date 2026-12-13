import Link from "next/link";
import { Container } from "@/components/layout";
import { ListingForm } from "@/features/listing/components/ListingForm";
import { requireListingPageUser } from "@/features/listing/page-auth";

export const dynamic = "force-dynamic";

export default async function CreateListingPage() {
  await requireListingPageUser();
  return (
    <main className="py-8 sm:py-10">
      <Container>
        <div className="mx-auto max-w-4xl">
          <Link
            href="/seller/listings"
            className="text-sm font-semibold text-[#6b5e55] hover:text-[#7c4a2d]"
          >
            ← Tin đăng của tôi
          </Link>
          <div className="mb-6 mt-4">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#222222] sm:text-3xl">
              Đăng tin thiết bị
            </h1>
          </div>
          <ListingForm />
        </div>
      </Container>
    </main>
  );
}
