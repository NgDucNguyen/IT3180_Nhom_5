"use client";

import Link from "next/link";
import { Button, Card } from "@/components/ui";
import { CheckIcon, StorefrontIcon } from "@/components/ui/Icons";
import { ROLES, USER_STATUS } from "@/lib/constants";
import type { AdminUserItem } from "@/features/admin/components/AdminDashboard";

export interface UsersConfirmAction {
  title: string;
  description: string;
  confirmLabel: string;
  confirmVariant: "danger" | "primary";
  run: () => Promise<void>;
}

export interface UsersTabProps {
  users: AdminUserItem[];
  busyKey: string | null;
  onToggleVerifyShop: (
    userId: string,
    shopId: string,
    shopName: string,
    isVerified: boolean,
  ) => void;
  onToggleUserStatus: (user: AdminUserItem) => Promise<void>;
  onConfirmAction: (action: UsersConfirmAction) => void;
}

export function UsersTab({
  users,
  busyKey,
  onToggleVerifyShop,
  onToggleUserStatus,
  onConfirmAction,
}: UsersTabProps) {
  return (
    <div className="space-y-3">
      {users.map((u) => {
        const isAdmin = u.role === ROLES.ADMIN;
        const roleLabel =
          u.role === ROLES.ADMIN
            ? "Quản trị viên"
            : u.role === ROLES.SELLER
              ? "Thành viên"
              : "Người mua";
        const roleClass =
          u.role === ROLES.ADMIN
            ? "bg-violet-50 text-violet-700 border-violet-200"
            : u.role === ROLES.SELLER
              ? "bg-[#f5ece4] text-[#7c4a2d] border-[#e7dfd8]"
              : "bg-slate-100 text-slate-700 border-slate-200";

        return (
          <Card
            key={u.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border-slate-200 p-4 sm:flex-row sm:items-center"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${roleClass}`}
                >
                  {roleLabel}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                    u.status === USER_STATUS.ACTIVE
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {u.status === USER_STATUS.ACTIVE ? "Hoạt động" : "Đã khóa"}
                </span>
                {u.shop && (
                  <Link
                    href={`/users/${u.id}`}
                    className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                  >
                    <StorefrontIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>{u.shop.name}</span>
                    {u.shop.isVerified && (
                      <>
                        <span aria-hidden="true">·</span>
                        <CheckIcon className="h-3 w-3 shrink-0" />
                        <span>Uy Tín</span>
                      </>
                    )}
                  </Link>
                )}
              </div>

              <p className="text-sm font-bold text-slate-900">
                {u.fullName}{" "}
                <span className="font-normal text-slate-500">({u.email})</span>
              </p>
              <p className="text-xs text-slate-500">
                SĐT: {u.phone ?? "Chưa cập nhật"} · Tin đăng:{" "}
                <strong>{u._count.listings}</strong> · Đơn mua:{" "}
                <strong>{u._count.purchaseRequests}</strong>
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {u.shop && (
                <Button
                  size="sm"
                  variant={u.shop.isVerified ? "secondary" : "primary"}
                  disabled={busyKey === `shop:${u.shop.id}`}
                  onClick={() =>
                    onToggleVerifyShop(
                      u.id,
                      u.shop!.id,
                      u.shop!.name,
                      u.shop!.isVerified,
                    )
                  }
                >
                  {u.shop.isVerified ? (
                    "Gỡ huy hiệu Uy Tín"
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <CheckIcon className="h-3.5 w-3.5 shrink-0" />
                      Kiểm tra hồ sơ
                    </span>
                  )}
                </Button>
              )}

              {!isAdmin && (
                <Button
                  size="sm"
                  variant={
                    u.status === USER_STATUS.ACTIVE ? "danger" : "secondary"
                  }
                  disabled={busyKey === `user:${u.id}`}
                  onClick={() => {
                    const locking = u.status === USER_STATUS.ACTIVE;
                    onConfirmAction({
                      title: locking ? "Khóa tài khoản" : "Mở khóa tài khoản",
                      description: locking
                        ? `Khóa tài khoản ${u.fullName} sẽ ẩn các tin đang bán/chờ duyệt và chuyển giao dịch đang xử lý sang tranh chấp.`
                        : `Mở khóa tài khoản ${u.fullName}?`,
                      confirmLabel: locking ? "Khóa tài khoản" : "Mở khóa",
                      confirmVariant: locking ? "danger" : "primary",
                      run: () => onToggleUserStatus(u),
                    });
                  }}
                >
                  {u.status === USER_STATUS.ACTIVE
                    ? "Khóa tài khoản"
                    : "Mở khóa"}
                </Button>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}