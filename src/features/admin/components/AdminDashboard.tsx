"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Card,
  EmptyState,
  PriceText,
  StatusBadge,
} from "@/components/ui";
import {
  CheckCircleIcon,
  CheckIcon,
  ClipboardIcon,
  HandshakeIcon,
  ShieldCheckIcon,
  StorefrontIcon,
} from "@/components/ui/Icons";
import { evaluateTransactionDeadline } from "@/features/transaction/rules";
import {
  AUDIT_ACTION,
  LISTING_STATUS,
  REPORT_STATUS,
  ROLES,
  TRANSACTION_STATUS,
  TRANSACTION_TYPE,
  USER_STATUS,
} from "@/lib/constants";
import type {
  listAdminInProgressTransactions,
  listAdminListings,
  listAdminReports,
  listAdminUsers,
} from "@/features/admin/service";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CatalogTab } from "@/features/admin/components/CatalogTab";
import { AuditLogTab } from "@/features/admin/components/AuditLogTab";
import { UsersTab } from "@/features/admin/components/UsersTab";
import { TransactionsAdminTab } from "@/features/admin/components/TransactionsAdminTab";
import { ReportsTab } from "@/features/admin/components/ReportsTab";
import { ListingsModerationTab } from "@/features/admin/components/ListingsModerationTab";

export type AdminListingItem = Awaited<ReturnType<typeof listAdminListings>>[number];
export type AdminReportItem = Awaited<ReturnType<typeof listAdminReports>>[number];
export type AdminUserItem = Awaited<ReturnType<typeof listAdminUsers>>[number];
export type AdminInProgressTxItem = Awaited<
  ReturnType<typeof listAdminInProgressTransactions>
>[number];

interface AdminStatsPayload {
  listingsByStatus: Record<string, number>;
  transactionsByStatus: Record<string, number>;
  reportsByStatus: Record<string, number>;
  usersByStatus: Record<string, number>;
  shops: {
    total: number;
    verified: number;
  };
}

interface AdminAuditLogItem {
  id: string;
  adminId: string;
  action: string;
  targetType: string;
  targetId: string;
  reason: string | null;
  metadataJson: string | null;
  createdAt: string;
  admin: {
    id: string;
    email: string;
    fullName: string;
  };
}

export interface AdminDashboardProps {
  initialListings: AdminListingItem[];
  initialReports: AdminReportItem[];
  initialUsers: AdminUserItem[];
  initialInProgressTransactions?: AdminInProgressTxItem[];
}

const AUDIT_ACTION_LABELS: Record<string, string> = {
  [AUDIT_ACTION.APPROVE_LISTING]: "Duyệt tin đăng",
  [AUDIT_ACTION.REJECT_LISTING]: "Từ chối / Gỡ tin",
  [AUDIT_ACTION.RESOLVE_REPORT]: "Xử lý báo cáo",
  [AUDIT_ACTION.DISMISS_REPORT]: "Bỏ qua báo cáo",
  [AUDIT_ACTION.LOCK_USER]: "Khóa tài khoản",
  [AUDIT_ACTION.UNLOCK_USER]: "Mở khóa tài khoản",
  [AUDIT_ACTION.VERIFY_SHOP]: "Xác minh cửa hàng",
  [AUDIT_ACTION.UNVERIFY_SHOP]: "Gỡ xác minh cửa hàng",
  [AUDIT_ACTION.CANCEL_TRANSACTION]: "Hủy giao dịch treo",
  [AUDIT_ACTION.COMPLETE_TRANSACTION]: "Chốt hoàn tất tranh chấp",
};

const REPORT_REASON_LABELS: Record<string, string> = {
  FRAUD: "Dấu hiệu lừa đảo",
  COUNTERFEIT: "Hàng giả / hàng nhái",
  WRONG_SPECS: "Sai thông số kỹ thuật",
  SPAM: "Tin rác / trùng lặp",
  OTHER: "Lý do khác",
};

const AUDIT_TARGET_LABELS: Record<string, string> = {
  LISTING: "Tin đăng",
  REPORT: "Báo cáo",
  USER: "Tài khoản",
  SHOP: "Cửa hàng",
  CATEGORY: "Danh mục",
  BRAND: "Thương hiệu",
  TRANSACTION: "Giao dịch",
};

function formatDeadlineShort(ms: number): string {
  const totalHours = Math.max(1, Math.ceil(ms / (60 * 60 * 1000)));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 0) return hours > 0 ? `${days} ngày ${hours} giờ` : `${days} ngày`;
  return `${hours} giờ`;
}

function calcPercent(value: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((value / total) * 100);
}

export function AdminDashboard({
  initialListings,
  initialReports,
  initialUsers,
  initialInProgressTransactions = [],
}: AdminDashboardProps) {
  const [tab, setTab] = useState<
    "listings" | "reports" | "transactions" | "users" | "catalog" | "audit"
  >("listings");
  const [listings, setListings] = useState<AdminListingItem[]>(initialListings);
  const [reports, setReports] = useState<AdminReportItem[]>(initialReports);
  const [users, setUsers] = useState<AdminUserItem[]>(initialUsers);
  const [inProgressTxs, setInProgressTxs] = useState<AdminInProgressTxItem[]>(
    initialInProgressTransactions,
  );
  const [txCancelReasons, setTxCancelReasons] = useState<Record<string, string>>(
    {},
  );

  const [listingFilter, setListingFilter] = useState<string>("ALL");
  const [reportFilter, setReportFilter] = useState<string>("ALL");

  const [reportNotes, setReportNotes] = useState<Record<string, string>>({});
  const [rejectWithReport, setRejectWithReport] = useState<
    Record<string, boolean>
  >({});

  const [stats, setStats] = useState<AdminStatsPayload | null>(null);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogItem[]>([]);
  const [auditActionFilter, setAuditActionFilter] = useState<string>("ALL");
  const [auditPage, setAuditPage] = useState<number>(1);
  const [auditTotal, setAuditTotal] = useState<number>(0);
  const [auditLoading, setAuditLoading] = useState<boolean>(false);
  const auditLimit = 10;

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<null | {
    title: string;
    description: string;
    confirmLabel: string;
    confirmVariant: "primary" | "danger";
    run: () => Promise<void>;
  }>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadStats = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/stats", {
        credentials: "same-origin",
      });
      if (!response.ok) return;
      const body = (await response.json()) as { data?: AdminStatsPayload };
      if (body.data) {
        setStats(body.data);
      }
    } catch {
      // Giữ số liệu fallback từ props nếu mạng tạm gián đoạn
    }
  }, []);

  const loadAuditLogs = useCallback(async (page: number, action: string) => {
    setAuditLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(auditLimit),
      });
      if (action !== "ALL") {
        params.set("action", action);
      }
      const response = await fetch(`/api/admin/audit-logs?${params.toString()}`, {
        credentials: "same-origin",
      });
      const body = (await response.json()) as {
        data?: {
          items: AdminAuditLogItem[];
          page: number;
          limit: number;
          total: number;
        };
        error?: { message?: string };
      };
      if (!response.ok || !body.data) {
        setError(body.error?.message ?? "Không thể tải nhật ký kiểm duyệt.");
        return;
      }
      setAuditLogs(body.data.items);
      setAuditTotal(body.data.total);
    } catch {
      setError("Không thể kết nối máy chủ khi tải nhật ký kiểm duyệt.");
    } finally {
      setAuditLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (tab === "audit") {
      void loadAuditLogs(auditPage, auditActionFilter);
    }
  }, [tab, auditPage, auditActionFilter, loadAuditLogs]);

  const pendingListingCount = listings.filter(
    (l) => l.status === LISTING_STATUS.PENDING,
  ).length;
  const pendingReportCount = reports.filter(
    (r) => r.status === REPORT_STATUS.PENDING,
  ).length;
  const verifiedShopCount = users.filter((u) => u.shop?.isVerified).length;
  const totalShopCount = users.filter((u) => u.shop !== null).length;

  const listingStatusCounts = stats?.listingsByStatus ?? {
    [LISTING_STATUS.PENDING]: pendingListingCount,
    [LISTING_STATUS.ACTIVE]: listings.filter(
      (l) => l.status === LISTING_STATUS.ACTIVE,
    ).length,
    [LISTING_STATUS.HIDDEN]: listings.filter(
      (l) => l.status === LISTING_STATUS.HIDDEN,
    ).length,
    [LISTING_STATUS.IN_TRANSACTION]: listings.filter(
      (l) => l.status === LISTING_STATUS.IN_TRANSACTION,
    ).length,
    [LISTING_STATUS.SOLD]: listings.filter(
      (l) => l.status === LISTING_STATUS.SOLD,
    ).length,
    [LISTING_STATUS.EXCHANGED]: listings.filter(
      (l) => l.status === LISTING_STATUS.EXCHANGED,
    ).length,
    [LISTING_STATUS.REJECTED]: listings.filter(
      (l) => l.status === LISTING_STATUS.REJECTED,
    ).length,
  };
  const totalListingsForChart = Object.values(listingStatusCounts).reduce(
    (sum, n) => sum + n,
    0,
  );

  const txnCompleted =
    stats?.transactionsByStatus[TRANSACTION_STATUS.COMPLETED] ?? 0;
  const txnInProgress =
    stats?.transactionsByStatus[TRANSACTION_STATUS.IN_PROGRESS] ?? 0;
  const txnDisputed =
    stats?.transactionsByStatus[TRANSACTION_STATUS.DISPUTED] ?? 0;
  const txnCancelled =
    stats?.transactionsByStatus[TRANSACTION_STATUS.CANCELLED] ?? 0;
  const totalTxnsForChart =
    txnCompleted + txnInProgress + txnDisputed + txnCancelled;

  const reportPending =
    stats?.reportsByStatus[REPORT_STATUS.PENDING] ?? pendingReportCount;
  const reportResolved =
    stats?.reportsByStatus[REPORT_STATUS.RESOLVED] ??
    reports.filter((r) => r.status === REPORT_STATUS.RESOLVED).length;
  const reportDismissed =
    stats?.reportsByStatus[REPORT_STATUS.DISMISSED] ??
    reports.filter((r) => r.status === REPORT_STATUS.DISMISSED).length;
  const totalReportsForChart = reportPending + reportResolved + reportDismissed;

  async function handleModerateListing(
    listingId: string,
    action: "approve" | "reject",
  ) {
    if (busyKey) return;
    setBusyKey(`listing:${listingId}`);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/listings/${listingId}/${action}`, {
        method: "PATCH",
        credentials: "same-origin",
      });
      const body = (await response.json()) as {
        data?: { id: string; title: string; status: string };
        error?: { message?: string };
      };
      if (!response.ok || !body.data) {
        setError(body.error?.message ?? "Không thể cập nhật trạng thái tin đăng.");
        return;
      }
      setListings((prev) =>
        prev.map((item) =>
          item.id === listingId ? { ...item, status: body.data!.status } : item,
        ),
      );
      setNotice(
        action === "approve"
          ? `Đã duyệt tin "${body.data.title}" lên sàn.`
          : `Đã từ chối / gỡ tin "${body.data.title}".`,
      );
      void loadStats();
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleResolveReport(
    reportId: string,
    status: "RESOLVED" | "DISMISSED",
  ) {
    if (busyKey) return;
    setBusyKey(`report:${reportId}`);
    setError("");
    setNotice("");
    const rejectListing = Boolean(rejectWithReport[reportId]);
    const adminNote = (reportNotes[reportId] ?? "").trim();

    try {
      const response = await fetch(`/api/reports/${reportId}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          adminNote: adminNote || undefined,
          rejectListing,
        }),
      });
      const body = (await response.json()) as {
        data?: {
          id: string;
          status: string;
          adminNote: string | null;
          listingId: string;
        };
        error?: { message?: string };
      };
      if (!response.ok || !body.data) {
        setError(body.error?.message ?? "Không thể xử lý báo cáo.");
        return;
      }

      setReports((prev) =>
        prev.map((item) => {
          if (item.id === reportId) {
            return {
              ...item,
              status: body.data!.status,
              adminNote: body.data!.adminNote,
              listing: rejectListing
                ? { ...item.listing, status: LISTING_STATUS.REJECTED }
                : item.listing,
            };
          }
          if (
            rejectListing &&
            item.listing.id === body.data!.listingId &&
            item.status === REPORT_STATUS.PENDING
          ) {
            return {
              ...item,
              status: REPORT_STATUS.RESOLVED,
              adminNote: body.data!.adminNote,
              listing: { ...item.listing, status: LISTING_STATUS.REJECTED },
            };
          }
          return item;
        }),
      );
      if (rejectListing) {
        setListings((prev) =>
          prev.map((l) =>
            l.id === body.data!.listingId
              ? { ...l, status: LISTING_STATUS.REJECTED }
              : l,
          ),
        );
      }
      setNotice(
        status === "RESOLVED"
          ? rejectListing
            ? "Đã xác nhận vi phạm & gỡ tin đăng liên quan."
            : "Đã đánh dấu báo cáo là đã xử lý."
          : "Đã bỏ qua báo cáo.",
      );
      void loadStats();
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleToggleUserStatus(userItem: AdminUserItem) {
    if (busyKey) return;
    const nextStatus =
      userItem.status === USER_STATUS.ACTIVE
        ? USER_STATUS.LOCKED
        : USER_STATUS.ACTIVE;
    setBusyKey(`user:${userItem.id}`);
    setError("");
    setNotice("");

    try {
      const response = await fetch(`/api/admin/users/${userItem.id}/status`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const body = (await response.json()) as {
        data?: { id: string; fullName: string; status: string };
        error?: { message?: string };
      };
      if (!response.ok || !body.data) {
        setError(body.error?.message ?? "Không thể cập nhật trạng thái tài khoản.");
        return;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userItem.id ? { ...u, status: body.data!.status } : u,
        ),
      );
      if (nextStatus === USER_STATUS.LOCKED) {
        setListings((prev) =>
          prev.map((l) =>
            l.seller.id === userItem.id &&
            (l.status === LISTING_STATUS.ACTIVE ||
              l.status === LISTING_STATUS.PENDING)
              ? { ...l, status: LISTING_STATUS.HIDDEN }
              : l,
          ),
        );
      }
      setNotice(
        nextStatus === USER_STATUS.LOCKED
          ? `Đã khóa tài khoản ${userItem.fullName}.`
          : `Đã mở khóa tài khoản ${userItem.fullName}.`,
      );
      void loadStats();
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleToggleVerifyShop(
    userId: string,
    shopId: string,
    shopName: string,
    currentVerified: boolean,
  ) {
    if (busyKey) return;
    setBusyKey(`shop:${shopId}`);
    setError("");
    setNotice("");

    try {
      const response = await fetch(`/api/admin/shops/${shopId}/verify`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isVerified: !currentVerified }),
      });
      const body = (await response.json()) as {
        data?: { id: string; name: string; isVerified: boolean };
        error?: { message?: string };
      };
      if (!response.ok || !body.data) {
        setError(body.error?.message ?? "Không thể cập nhật huy hiệu Shop.");
        return;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId && u.shop
            ? { ...u, shop: { ...u.shop, isVerified: body.data!.isVerified } }
            : u,
        ),
      );
      setNotice(
        body.data.isVerified
          ? `Đã gắn huy hiệu Shop Uy Tín cho ${shopName}.`
          : `Đã gỡ huy hiệu Shop Uy Tín khỏi ${shopName}.`,
      );
      void loadStats();
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCompleteTransaction(txId: string) {
    if (busyKey) return;
    setError("");
    setNotice("");
    const reason = (txCancelReasons[txId] ?? "").trim();
    if (!reason || reason.length > 500) {
      setError("Vui lòng nhập lý do phân xử (1-500 ký tự) trước khi chốt hoàn tất.");
      return;
    }
    setBusyKey(`tx:${txId}`);

    try {
      const response = await fetch(`/api/admin/transactions/${txId}/complete`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const body = (await response.json()) as {
        data?: { id: string; listingId: string; secondaryListingId: string | null };
        error?: { message?: string };
      };
      if (!response.ok || !body.data) {
        setError(body.error?.message ?? "Không thể chốt hoàn tất giao dịch tranh chấp.");
        return;
      }

      const completedIds = new Set<string>([
        body.data.listingId,
        ...(body.data.secondaryListingId ? [body.data.secondaryListingId] : []),
      ]);
      const nextListingStatus = body.data.secondaryListingId
        ? LISTING_STATUS.EXCHANGED
        : LISTING_STATUS.SOLD;
      setInProgressTxs((prev) => prev.filter((item) => item.id !== txId));
      setListings((prev) =>
        prev.map((l) =>
          completedIds.has(l.id) ? { ...l, status: nextListingStatus } : l,
        ),
      );
      setNotice("Đã phân xử chốt hoàn tất giao dịch tranh chấp.");
      void loadStats();
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCancelStaleTransaction(txId: string) {
    if (busyKey) return;
    setBusyKey(`tx:${txId}`);
    setError("");
    setNotice("");
    const reason = (txCancelReasons[txId] ?? "").trim();

    try {
      const response = await fetch(`/api/admin/transactions/${txId}/cancel`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason || undefined }),
      });
      const body = (await response.json()) as {
        data?: { id: string; listingId: string; secondaryListingId: string | null };
        error?: { message?: string };
      };
      if (!response.ok || !body.data) {
        setError(body.error?.message ?? "Không thể hủy giao dịch đang xử lý.");
        return;
      }

      const unlockedIds = new Set<string>([
        body.data.listingId,
        ...(body.data.secondaryListingId ? [body.data.secondaryListingId] : []),
      ]);
      setInProgressTxs((prev) => prev.filter((item) => item.id !== txId));
      setListings((prev) =>
        prev.map((l) =>
          unlockedIds.has(l.id) ? { ...l, status: LISTING_STATUS.ACTIVE } : l,
        ),
      );
      setNotice("Đã hủy giao dịch treo và mở khóa thiết bị về trạng thái Đang bán.");
      void loadStats();
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusyKey(null);
    }
  }

  const filteredListings =
    listingFilter === "ALL"
      ? listings
      : listings.filter((l) => l.status === listingFilter);
  const filteredReports =
    reportFilter === "ALL"
      ? reports
      : reports.filter((r) => r.status === reportFilter);
  const totalAuditPages = Math.max(1, Math.ceil(auditTotal / auditLimit));

  return (
    <div className="space-y-6">
      {/* Thống kê tổng quan KPI */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="rounded-2xl border-amber-200/80 bg-amber-50/50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
            Tin chờ kiểm duyệt
          </p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {listingStatusCounts[LISTING_STATUS.PENDING] ?? pendingListingCount}
            <span className="ml-1.5 text-xs font-medium text-slate-500">
              / {totalListingsForChart} tin
            </span>
          </p>
        </Card>

        <Card className="rounded-2xl border-rose-200/80 bg-rose-50/50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">
            Báo cáo vi phạm chờ xử lý
          </p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {reportPending}
            <span className="ml-1.5 text-xs font-medium text-slate-500">
              / {totalReportsForChart} báo cáo
            </span>
          </p>
        </Card>

        <Card className="rounded-2xl border-emerald-200/80 bg-emerald-50/50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            Giao dịch hoàn tất
          </p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {txnCompleted}
            <span className="ml-1.5 text-xs font-medium text-slate-500">
              / {totalTxnsForChart} giao dịch
            </span>
          </p>
        </Card>

        <Card className="rounded-2xl border-[#e7dfd8] bg-[#faf7f4] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#7c4a2d]">
            Người dùng &amp; Shop
          </p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {users.length} tài khoản
            <span className="ml-1.5 text-xs font-medium text-slate-500">
              ({stats?.shops.total ?? totalShopCount} Shop ·{" "}
              {stats?.shops.verified ?? verifiedShopCount} Uy tín)
            </span>
          </p>
        </Card>
      </div>

      {/* Biểu đồ thanh ngang tỷ lệ trạng thái (Tailwind CSS thuần) */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="space-y-2.5 rounded-2xl border-slate-200 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
            Tin đăng theo trạng thái
          </p>
          {[
            {
              label: "Chờ duyệt",
              count: listingStatusCounts[LISTING_STATUS.PENDING] ?? 0,
              barClass: "bg-amber-400",
            },
            {
              label: "Đang bán",
              count: listingStatusCounts[LISTING_STATUS.ACTIVE] ?? 0,
              barClass: "bg-emerald-500",
            },
            {
              label: "Đang ẩn",
              count: listingStatusCounts[LISTING_STATUS.HIDDEN] ?? 0,
              barClass: "bg-slate-400",
            },
            {
              label: "Đang giao dịch",
              count: listingStatusCounts[LISTING_STATUS.IN_TRANSACTION] ?? 0,
              barClass: "bg-sky-500",
            },
            {
              label: "Đã bán / Đã đổi",
              count:
                (listingStatusCounts[LISTING_STATUS.SOLD] ?? 0) +
                (listingStatusCounts[LISTING_STATUS.EXCHANGED] ?? 0),
              barClass: "bg-[#7c4a2d]",
            },
            {
              label: "Từ chối",
              count: listingStatusCounts[LISTING_STATUS.REJECTED] ?? 0,
              barClass: "bg-rose-500",
            },
          ].map((row) => (
            <div key={row.label} className="space-y-1">
              <div className="flex justify-between text-xs text-slate-600">
                <span>{row.label}</span>
                <span className="font-semibold text-slate-900">{row.count}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${row.barClass}`}
                  style={{
                    width: `${calcPercent(row.count, totalListingsForChart)}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </Card>

        <Card className="space-y-2.5 rounded-2xl border-slate-200 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
            Giao dịch toàn sàn
          </p>
          {[
            {
              label: "Hoàn tất",
              count: txnCompleted,
              barClass: "bg-emerald-500",
            },
            {
              label: "Đang xử lý",
              count: txnInProgress,
              barClass: "bg-[#7c4a2d]",
            },
            {
              label: "Đã hủy",
              count: txnCancelled,
              barClass: "bg-slate-400",
            },
          ].map((row) => (
            <div key={row.label} className="space-y-1">
              <div className="flex justify-between text-xs text-slate-600">
                <span>{row.label}</span>
                <span className="font-semibold text-slate-900">{row.count}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${row.barClass}`}
                  style={{
                    width: `${calcPercent(row.count, totalTxnsForChart)}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </Card>

        <Card className="space-y-2.5 rounded-2xl border-slate-200 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
            Báo cáo vi phạm
          </p>
          {[
            {
              label: "Chờ xử lý",
              count: reportPending,
              barClass: "bg-rose-500",
            },
            {
              label: "Đã xử lý",
              count: reportResolved,
              barClass: "bg-emerald-500",
            },
            {
              label: "Bỏ qua",
              count: reportDismissed,
              barClass: "bg-slate-400",
            },
          ].map((row) => (
            <div key={row.label} className="space-y-1">
              <div className="flex justify-between text-xs text-slate-600">
                <span>{row.label}</span>
                <span className="font-semibold text-slate-900">{row.count}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${row.barClass}`}
                  style={{
                    width: `${calcPercent(row.count, totalReportsForChart)}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </Card>
      </div>

      {/* Tabs chuyển phân hệ */}
      <div role="tablist" aria-label="Phân hệ quản trị" className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1">
        <button
          type="button"
          onClick={() => setTab("listings")}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
            tab === "listings"
              ? "bg-[#7c4a2d] text-white"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          Kiểm duyệt tin đăng
          {pendingListingCount > 0 && (
            <span className="ml-1.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
              {pendingListingCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setTab("reports")}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
            tab === "reports"
              ? "bg-[#7c4a2d] text-white"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          Báo cáo vi phạm
          {pendingReportCount > 0 && (
            <span className="ml-1.5 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
              {pendingReportCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setTab("transactions")}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
            tab === "transactions"
              ? "bg-[#7c4a2d] text-white"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          Giao dịch đang xử lý
          {inProgressTxs.length > 0 && (
            <span className="ml-1.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
              {inProgressTxs.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setTab("users")}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
            tab === "users"
              ? "bg-[#7c4a2d] text-white"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          Người dùng &amp; Shop ({users.length})
        </button>

        <button
          type="button"
          onClick={() => setTab("catalog")}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
            tab === "catalog"
              ? "bg-[#7c4a2d] text-white"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          Danh mục &amp; Thương hiệu
        </button>

        <button
          type="button"
          onClick={() => setTab("audit")}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
            tab === "audit"
              ? "bg-[#7c4a2d] text-white"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          Nhật ký kiểm duyệt
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {notice}
        </div>
      )}

      {/* TAB 1: KIỂM DUYỆT TIN ĐĂNG */}
      {tab === "listings" && (
        <ListingsModerationTab
          listingFilter={listingFilter}
          setListingFilter={setListingFilter}
          filteredListings={filteredListings}
          busyKey={busyKey}
          onModerateListing={handleModerateListing}
          onConfirmAction={setConfirmAction}
        />
      )}

      {/* TAB 2: BÁO CÁO VI PHẠM */}
      {tab === "reports" && (
        <ReportsTab
          reportFilter={reportFilter}
          setReportFilter={setReportFilter}
          filteredReports={filteredReports}
          reportNotes={reportNotes}
          setReportNotes={setReportNotes}
          rejectWithReport={rejectWithReport}
          setRejectWithReport={setRejectWithReport}
          busyKey={busyKey}
          onResolveReport={handleResolveReport}
        />
      )}

      {/* TAB 2.5: GIAO DỊCH ĐANG XỬ LÝ */}
      {tab === "transactions" && (
        <TransactionsAdminTab
          inProgressTxs={inProgressTxs}
          txCancelReasons={txCancelReasons}
          setTxCancelReasons={setTxCancelReasons}
          busyKey={busyKey}
          onCompleteTransaction={handleCompleteTransaction}
          onCancelStaleTransaction={handleCancelStaleTransaction}
          onConfirmAction={setConfirmAction}
        />
      )}

      {/* TAB 3: THÀNH VIÊN & QUẢN TRỊ */}
      {tab === "users" && (
        <UsersTab
          users={users}
          busyKey={busyKey}
          onToggleVerifyShop={handleToggleVerifyShop}
          onToggleUserStatus={handleToggleUserStatus}
          onConfirmAction={setConfirmAction}
        />
      )}

      {/* TAB 4: NHẬT KÝ KIỂM DUYỆT (ADMIN AUDIT LOG) */}
      {tab === "catalog" && <CatalogTab />}

      {tab === "audit" && (
        <AuditLogTab
          auditLogs={auditLogs}
          auditActionFilter={auditActionFilter}
          setAuditActionFilter={setAuditActionFilter}
          auditPage={auditPage}
          setAuditPage={setAuditPage}
          totalAuditPages={totalAuditPages}
          auditTotal={auditTotal}
          auditLoading={auditLoading}
        />
      )}
      <ConfirmDialog
        open={confirmAction !== null}
        onClose={() => { if (!confirmLoading) setConfirmAction(null); }}
        onConfirm={() => {
          if (!confirmAction) return;
          const action = confirmAction;
          setConfirmLoading(true);
          void action.run().finally(() => {
            setConfirmLoading(false);
            setConfirmAction(null);
          });
        }}
        title={confirmAction?.title ?? ""}
        description={confirmAction?.description ?? ""}
        confirmLabel={confirmAction?.confirmLabel ?? "X?c nh?n"}
        confirmVariant={confirmAction?.confirmVariant ?? "danger"}
        isLoading={confirmLoading}
      />
    </div>
  );
}
