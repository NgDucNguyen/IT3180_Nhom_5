"use client";

import {
  BoxPackageIcon,
  ShoppingBagIcon,
} from "@/components/ui/Icons";
import {
  isTransactionStatus,
  isTransactionType,
  TRANSACTION_STATUS,
  TRANSACTION_TYPE,
  type TransactionStatus,
  type TransactionType,
} from "@/lib/constants";

export interface TransactionFiltersProps {
  roleFilter: "all" | "buyer" | "seller";
  typeFilter: TransactionType | "";
  statusFilter: TransactionStatus | "";
  onRoleChange: (role: "all" | "buyer" | "seller") => void;
  onTypeChange: (type: TransactionType | "") => void;
  onStatusChange: (status: TransactionStatus | "") => void;
}

export function TransactionFilters({
  roleFilter,
  typeFilter,
  statusFilter,
  onRoleChange,
  onTypeChange,
  onStatusChange,
}: TransactionFiltersProps) {
  const roleOptions: Array<{
    id: "all" | "buyer" | "seller";
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: "all", label: "Tất cả giao dịch", icon: null },
    {
      id: "buyer",
      label: "Đơn tôi đi mua",
      icon: <ShoppingBagIcon className="h-3.5 w-3.5 shrink-0" />,
    },
    {
      id: "seller",
      label: "Đơn tôi bán",
      icon: <BoxPackageIcon className="h-3.5 w-3.5 shrink-0" />,
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      {roleOptions.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onRoleChange(item.id)}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            roleFilter === item.id
              ? "bg-[#3e2723] text-white dark:bg-[#a4643f] dark:text-[#fffaf6]"
              : "bg-white text-[#57493f] ring-1 ring-[#e7dfd8] hover:bg-[#faf7f4] dark:bg-[#1e1815] dark:text-[#cbbdb2] dark:ring-[#362b25] dark:hover:bg-[#27201c]"
          }`}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}

      <select
        aria-label="Lọc theo loại giao dịch"
        value={typeFilter}
        onChange={(event) => {
          const value = event.target.value;
          onTypeChange(value === "" || isTransactionType(value) ? value : "");
        }}
        className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#3e2723] ring-1 ring-[#e7dfd8] dark:bg-[#1e1815] dark:text-[#f5efe9] dark:ring-[#362b25]"
      >
        <option value="">Mọi loại giao dịch</option>
        <option value={TRANSACTION_TYPE.PURCHASE}>Mua bán</option>
        <option value={TRANSACTION_TYPE.EXCHANGE}>Trao đổi</option>
      </select>

      <select
        aria-label="Lọc theo trạng thái giao dịch"
        value={statusFilter}
        onChange={(event) => {
          const value = event.target.value;
          onStatusChange(
            value === "" || isTransactionStatus(value) ? value : "",
          );
        }}
        className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#3e2723] ring-1 ring-[#e7dfd8] dark:bg-[#1e1815] dark:text-[#f5efe9] dark:ring-[#362b25]"
      >
        <option value="">Mọi trạng thái</option>
        <option value={TRANSACTION_STATUS.IN_PROGRESS}>Đang thực hiện</option>
        <option value={TRANSACTION_STATUS.DISPUTED}>Đang tranh chấp</option>
        <option value={TRANSACTION_STATUS.COMPLETED}>Hoàn tất</option>
        <option value={TRANSACTION_STATUS.CANCELLED}>Đã hủy</option>
      </select>
    </div>
  );
}
