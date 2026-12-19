import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: "Đơn bán & Giao dịch | Elade",
  description:
    "Quản lý yêu cầu mua nhận được, xác nhận giao dịch hai chiều và theo dõi lịch sử mua bán hoặc trao đổi thiết bị trên Elade.",
};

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
          <Card className="mx-auto max-w-lg rounded-2xl border-[#e7dfd8] p-6 text-center dark:border-[#362b25] dark:bg-[#1e1815]">
            <h1 className="text-lg font-bold text-[#222222] dark:text-[#f5efe9]">
              Tài khoản Quản trị viên không có giao dịch mua bán
            </h1>
            <p className="mt-2 text-sm text-[#6b5e55] dark:text-[#b8a89c]">
              Vui lòng truy cập trang Quản trị để kiểm duyệt tin đăng và xử lý báo
              cáo vi phạm.
            </p>
            <Link
              href="/admin"
              className="mt-4 inline-flex rounded-xl bg-[#7c4a2d] px-4 py-2 text-xs font-bold text-white hover:bg-[#633922] dark:bg-[#a4643f] dark:hover:bg-[#b8734b]"
            >
              Về trang Quản trị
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
          <h1 className="text-2xl font-extrabold tracking-tight text-[#222222] dark:text-[#f5efe9]">
            Đơn bán &amp; Giao dịch
          </h1>
          <Link
            href="/seller/listings"
            className="inline-flex items-center rounded-xl border border-[#dfd5cc] bg-white px-4 py-2 text-xs font-bold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d] dark:border-[#362b25] dark:bg-[#1e1815] dark:text-[#f5efe9] dark:hover:border-[#e3a77c] dark:hover:text-[#e3a77c]"
          >
            Quản lý tin đăng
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
