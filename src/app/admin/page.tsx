import Link from "next/link";
import { redirect } from "next/navigation";
import { Container } from "@/components/layout";
import { Card } from "@/components/ui";
import { AdminDashboard } from "@/features/admin/components/AdminDashboard";
import {
  listAdminInProgressTransactions,
  listAdminListings,
  listAdminReports,
  listAdminUsers,
} from "@/features/admin/service";
import { AuthError } from "@/features/auth/errors";
import { getCurrentUser } from "@/lib/auth";
import { ROLES } from "@/lib/constants";

export const dynamic = "force-dynamic";

/**
 * Trang Quản trị & Kiểm duyệt sàn (Chỉ ADMIN).
 */
export default async function AdminPage() {
  let user;
  try {
    user = await getCurrentUser();
  } catch (error) {
    if (error instanceof AuthError) redirect("/login");
    throw error;
  }

  if (!user) redirect("/login");

  if (user.role !== ROLES.ADMIN) {
    return (
      <main className="py-12">
        <Container>
          <Card className="mx-auto max-w-lg rounded-2xl border-rose-200 p-6 text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
              403 · Không có quyền truy cập
            </p>
            <h1 className="mt-2 text-xl font-extrabold text-slate-900">
              Khu vực dành riêng cho Quản trị viên
            </h1>
            <p className="mt-2 text-sm text-[#6b5e55]">
              Tài khoản của bạn không có quyền truy cập khu vực quản trị hệ thống.
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <Link
                href="/listings"
                className="rounded-xl bg-[#7c4a2d] px-4 py-2 text-xs font-bold text-white"
              >
                Khám phá thiết bị
              </Link>
              <Link
                href="/profile"
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Về hồ sơ
              </Link>
            </div>
          </Card>
        </Container>
      </main>
    );
  }

  const [listings, reports, users, inProgressTransactions] = await Promise.all([
    listAdminListings(),
    listAdminReports(),
    listAdminUsers(),
    listAdminInProgressTransactions(),
  ]);

  return (
    <main className="py-8 sm:py-10">
      <Container>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#222222]">
            Kiểm duyệt &amp; Quản trị
          </h1>
          <Link
            href="/listings"
            className="inline-flex items-center rounded-xl border border-[#dfd5cc] bg-white px-4 py-2 text-xs font-bold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
          >
            Xem trang tin đăng →
          </Link>
        </div>

        <AdminDashboard
          initialListings={listings}
          initialReports={reports}
          initialUsers={users}
          initialInProgressTransactions={inProgressTransactions}
        />
      </Container>
    </main>
  );
}
