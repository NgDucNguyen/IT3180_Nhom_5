import Link from "next/link";
import { redirect } from "next/navigation";
import { Container } from "@/components/layout";
import { Card, StatusBadge } from "@/components/ui";
import { LogoutButton } from "@/features/auth/components/LogoutButton";
import { AuthError } from "@/features/auth/errors";
import { CartView } from "@/features/cart";
import { getUserCart } from "@/features/cart/service";
import { getCurrentUser } from "@/lib/auth";
import { ROLES, USER_STATUS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function SavedListingsPage() {
  let user;
  try {
    user = await getCurrentUser();
  } catch (error) {
    if (!(error instanceof AuthError) || error.status !== 403) throw error;
    return (
      <main className="py-12">
        <Container>
          <div className="mx-auto max-w-lg">
            <Card className="rounded-3xl p-6 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <h1 className="text-xl font-extrabold text-[#222222]">
                  Tài khoản đã bị khóa
                </h1>
                <StatusBadge
                  status={USER_STATUS.LOCKED}
                  entity="user"
                  size="md"
                />
              </div>
              <p className="mt-3 mb-5 text-sm leading-relaxed text-[#6b5e55]">
                Vui lòng liên hệ quản trị viên hoặc đăng xuất để sử dụng tài
                khoản khác.
              </p>
              <LogoutButton />
            </Card>
          </div>
        </Container>
      </main>
    );
  }

  if (!user) redirect("/login");

  if (user.role === ROLES.ADMIN) {
    return (
      <main className="py-12">
        <Container>
          <Card className="mx-auto max-w-lg rounded-3xl p-6 text-center">
            <h1 className="text-lg font-extrabold text-[#222222]">
              Tài khoản Quản trị viên không sử dụng mục Tin đã lưu
            </h1>
            <Link
              href="/admin"
              className="mt-4 inline-flex rounded-xl bg-[#7c4a2d] px-4 py-2 text-xs font-bold text-white hover:bg-[#633922]"
            >
              Về bảng điều khiển Quản trị →
            </Link>
          </Card>
        </Container>
      </main>
    );
  }

  const initialCart = await getUserCart(user.id);

  return (
    <main className="py-8 sm:py-10">
      <Container>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#222222]">
            Tin đã lưu
          </h1>
          <Link
            href="/listings"
            className="inline-flex items-center rounded-xl border border-[#e7dfd8] bg-white px-4 py-2 text-xs font-bold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
          >
            + Khám phá thêm thiết bị
          </Link>
        </div>

        <CartView initialCart={initialCart} />
      </Container>
    </main>
  );
}
