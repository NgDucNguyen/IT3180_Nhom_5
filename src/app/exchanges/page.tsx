import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "@/components/layout";
import { Card } from "@/components/ui";
import { AuthError } from "@/features/auth/errors";
import { ExchangesWorkspace } from "@/features/exchange/components/ExchangesWorkspace";
import { listExchangeOffers, listExchangeTargets } from "@/features/exchange/service";
import { getCurrentUser } from "@/lib/auth";
import { ROLES } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Đề nghị trao đổi | Elade",
  description: "Quản lý đề nghị, chỉnh sửa tiền bù và so sánh hai thiết bị trước khi trao đổi trên Elade.",
};

/**
 * Trang quản lý Đề nghị Trao đổi thiết bị (ExchangeOffer).
 */
export default async function ExchangesPage() {
  let user;
  try {
    user = await getCurrentUser();
  } catch (error) {
    if (error instanceof AuthError) redirect("/login");
    throw error;
  }

  if (!user) redirect("/login");

  if (user.role === ROLES.ADMIN) {
    return (
      <main className="py-10">
        <Container>
          <Card className="mx-auto max-w-lg rounded-2xl border-border-subtle bg-surface p-6 text-center text-foreground">
            <h1 className="text-lg font-bold">
              Tài khoản Quản trị viên không tham gia trao đổi
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Quản trị viên phụ trách kiểm duyệt tin đăng, xử lý báo cáo vi phạm và
              quản trị hệ thống.
            </p>
            <Link
              href="/admin"
              className="mt-4 inline-flex rounded-xl bg-[#7c4a2d] px-4 py-2 text-xs font-bold text-white"
            >
              Về trang Quản trị
            </Link>
          </Card>
        </Container>
      </main>
    );
  }

  const [offers, targets] = await Promise.all([
    listExchangeOffers(user.id, "all"), listExchangeTargets(user.id),
  ]);

  return (
    <main className="py-8 sm:py-10">
      <Container>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            Đề nghị Trao đổi
          </h1>
          <Link
            href="/transactions"
            className="inline-flex items-center rounded-xl border border-border-subtle bg-surface px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-muted"
          >
            Xem Giao dịch và xác nhận hai bên
          </Link>
        </div>

        <ExchangesWorkspace
          currentUserId={user.id}
          currentUserRole={user.role}
          initialOffers={offers}
          exchangeTargets={targets}
        />
      </Container>
    </main>
  );
}
