import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout";
import { getCatalogBrands, getCatalogCategories } from "@/features/catalog";
import { ListingForm } from "@/features/listing/components/ListingForm";
import { requireListingPageUser } from "@/features/listing/page-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Đăng tin thiết bị | Elade",
  description: "Đăng bán hoặc trao đổi thiết bị điện tử cũ/mới trực tiếp trên Elade.",
};

export default async function CreateListingPage() {
  await requireListingPageUser();
  const [categories, brands] = await Promise.all([
    getCatalogCategories(),
    getCatalogBrands(),
  ]);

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
          <ListingForm
            initialCategories={categories.map(({ id, name }) => ({ id, name }))}
            initialBrands={brands.map(({ id, name }) => ({ id, name }))}
          />
        </div>
      </Container>
    </main>
  );
}
