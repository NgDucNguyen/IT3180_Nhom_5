import Link from "next/link";
import { redirect } from "next/navigation";
import { Container } from "@/components/layout";
import { Card } from "@/components/ui";
import { AuthError } from "@/features/auth/errors";
import { listPurchaseRequests } from "@/features/purchase/service";
import { TransactionsWorkspace } from "@/features/transaction/components/TransactionsWorkspace";
import { listUserTransactions } from "@/features/transaction/service";
import { getCurrentUser } from "@/lib/auth";
import { ROLES } from "@/lib/constants";

export const dynamic = "force-dynamic";

/**
 * Trang Đơn bán nhận được & Lịch sử giao dịch xác nhận 2 chiều + Đánh giá đối tác.
 */
export default async function TransactionsPage() {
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
          <Card className="mx-auto max-w-lg rounded-2xl p-6 text-center">
            <h1 className="text-lg font-bold text-[#222222]">
              Tài khoản Quản trị viên không có giao dịch mua bán
            </h1>
            <p className="mt-2 text-sm text-[#6b5e55]">
              Vui lòng truy cập trang Quản trị để kiểm duyệt tin đăng và xử lý báo
              cáo vi phạm.
            </p>
            <Link
              href="/admin"
              className="mt-4 inline-flex rounded-xl bg-[#7c4a2d] px-4 py-2 text-xs font-bold text-white hover:bg-[#633922]"
            >
              Về trang Quản trị →
            </Link>
          </Card>
        </Container>
      </main>
    );
  }

  const [incomingRequests, transactions] = await Promise.all([
    listPurchaseRequests(user.id, "received"),
    listUserTransactions(user.id, "all"),
  ]);

  return (
    <main className="py-8 sm:py-10">
      <Container>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#222222]">
            Đơn bán &amp; Giao dịch
          </h1>
          <Link
            href="/seller/listings"
            className="inline-flex items-center rounded-xl border border-[#dfd5cc] bg-white px-4 py-2 text-xs font-bold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
          >
            Quản lý tin đăng →
          </Link>
        </div>

        <TransactionsWorkspace
          currentUserId={user.id}
          currentUserRole={user.role}
          initialIncomingRequests={incomingRequests}
          initialTransactions={transactions}
        />
      </Container>
    </main>
  );
}
