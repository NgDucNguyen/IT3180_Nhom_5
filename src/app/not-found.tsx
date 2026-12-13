import Link from "next/link";
import { Container } from "@/components/layout";
import { EmptyUfoIllustration } from "@/components/ui/EmptyUfoIllustration";

/**
 * Trang 404 toàn cục của Elade với hình minh họa SVG đĩa bay.
 */
export default function NotFoundPage() {
  return (
    <main className="py-12 sm:py-16">
      <Container>
        <div className="mx-auto flex max-w-xl flex-col items-center rounded-3xl border border-[#e7dfd8] bg-white px-6 py-12 text-center shadow-2xs">
          <EmptyUfoIllustration size="lg" />
          <h1 className="mt-5 text-xl font-extrabold text-[#222222] sm:text-2xl">
            Không tìm thấy trang này
          </h1>
          <p className="mt-2 max-w-md text-sm text-[#6b5e55]">
            Đường dẫn bạn truy cập không tồn tại, tin đăng đã bị gỡ hoặc đã được chuyển sang địa chỉ khác.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/"
              className="rounded-xl bg-[#7c4a2d] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#633922]"
            >
              Về trang chủ
            </Link>
            <Link
              href="/listings"
              className="rounded-xl border border-[#dfd5cc] bg-[#faf7f4] px-5 py-2.5 text-xs font-bold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
            >
              Khám phá thiết bị
            </Link>
          </div>
        </div>
      </Container>
    </main>
  );
}
