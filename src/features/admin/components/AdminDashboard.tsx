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
        <div className="space-y-4">
          {/* Thông tin cơ chế kiểm duyệt tự động 2 lớp */}
          <div className="rounded-2xl border border-[#e7dfd8] bg-[#faf7f4] px-4 py-3 text-xs text-[#57493f]">
            <p className="inline-flex items-center gap-1.5 font-extrabold text-[#3e2723]">
              <ShieldCheckIcon className="h-4 w-4 shrink-0 text-[#7c4a2d]" />
              <span>Kiểm duyệt tự động đang hoạt động</span>
            </p>
            <p className="mt-1 leading-relaxed">
              Tin đăng sạch từ thành viên uy tín được tự động duyệt lên sàn ngay. Chỉ các tin bị gắn cờ rủi ro (từ khóa nhạy cảm, giá bất thường, thiếu ảnh thật, tài khoản mới) hoặc nhận từ 3 báo cáo cộng đồng mới chuyển vào hàng chờ để Quản trị viên xử lý.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: "ALL", label: "Tất cả" },
              { id: LISTING_STATUS.PENDING, label: "Chờ duyệt" },
              { id: LISTING_STATUS.ACTIVE, label: "Đang bán" },
              { id: LISTING_STATUS.REJECTED, label: "Từ chối" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setListingFilter(item.id)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  listingFilter === item.id
                    ? "border-[#7c4a2d] bg-[#f5ece4] text-[#7c4a2d]"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {filteredListings.length === 0 ? (
            <EmptyState
              icon={<CheckCircleIcon className="h-7 w-7 text-emerald-600" />}
              title="Không có tin đăng nào ở bộ lọc này"
              description="Các tin mới do thành viên đăng sẽ xuất hiện ở trạng thái chờ duyệt để quản trị viên kiểm duyệt."
            />
          ) : (
            <div className="space-y-3">
              {filteredListings.map((item) => {
                const canApprove = item.status === LISTING_STATUS.PENDING;
                const canReject =
                  item.status === LISTING_STATUS.PENDING ||
                  item.status === LISTING_STATUS.ACTIVE ||
                  item.status === LISTING_STATUS.HIDDEN;

                return (
                  <Card
                    key={item.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border-slate-200 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={item.status} entity="listing" />
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {item.category.name}
                          {item.brand ? ` · ${item.brand.name}` : ""}
                        </span>
                        {item.seller.shop && (
                          <Link
                            href={`/users/${item.seller.id}`}
                            className="inline-flex items-center gap-1 rounded-md bg-[#f5ece4] px-2 py-0.5 text-[11px] font-semibold text-[#7c4a2d] hover:bg-[#ead9c8]"
                          >
                            <StorefrontIcon className="h-3.5 w-3.5 shrink-0" />
                            <span>{item.seller.shop.name}</span>
                            {item.seller.shop.isVerified && (
                              <CheckIcon className="h-3 w-3 shrink-0" />
                            )}
                          </Link>
                        )}
                      </div>

                      <h3 className="text-base font-bold text-slate-900">
                        <Link
                          href={`/listings/${item.id}`}
                          className="hover:text-[#7c4a2d]"
                        >
                          {item.title}
                        </Link>
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <PriceText amount={item.price} size="sm" />
                        <span>Người bán: {item.seller.fullName}</span>
                        <span>
                          Đăng lúc{" "}
                          {new Date(item.createdAt).toLocaleString("vi-VN")}
                        </span>
                      </div>

                      {item.status === LISTING_STATUS.PENDING && item.moderation && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                              item.moderation.riskScore >= 60
                                ? "bg-rose-50 text-rose-700"
                                : item.moderation.riskScore >= 30
                                  ? "bg-amber-50 text-amber-800"
                                  : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            Điểm rủi ro: {item.moderation.riskScore}/100
                          </span>
                          {item.moderation.reasons.map((reason) => (
                            <span
                              key={reason}
                              className="rounded-md border border-amber-200 bg-amber-50/70 px-2 py-0.5 text-[11px] font-medium text-amber-900"
                            >
                              {reason}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {canApprove && (
                        <Button
                          size="sm"
                          disabled={busyKey === `listing:${item.id}`}
                          onClick={() => handleModerateListing(item.id, "approve")}
                        >
                          {busyKey === `listing:${item.id}`
                            ? "Đang duyệt..."
                            : "Duyệt lên sàn"}
                        </Button>
                      )}
                      {canReject && (
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={busyKey === `listing:${item.id}`}
                          onClick={() => setConfirmAction({ title: item.status === LISTING_STATUS.PENDING ? "T? ch?i tin ??ng" : "G? tin ??ng", description: `X?c nh?n ${item.status === LISTING_STATUS.PENDING ? "t? ch?i" : "g?"} tin "${item.title}"?`, confirmLabel: item.status === LISTING_STATUS.PENDING ? "T? ch?i" : "G? tin", confirmVariant: "danger", run: () => handleModerateListing(item.id, "reject") })}
                        >
                          {item.status === LISTING_STATUS.PENDING
                            ? "Từ chối"
                            : "Gỡ tin"}
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BÁO CÁO VI PHẠM */}
      {tab === "reports" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "ALL", label: "Tất cả" },
              { id: REPORT_STATUS.PENDING, label: "Chờ xử lý" },
              { id: REPORT_STATUS.RESOLVED, label: "Đã xử lý" },
              { id: REPORT_STATUS.DISMISSED, label: "Bỏ qua" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setReportFilter(item.id)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  reportFilter === item.id
                    ? "border-[#7c4a2d] bg-[#f5ece4] text-[#7c4a2d]"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {filteredReports.length === 0 ? (
            <EmptyState
              icon={<ShieldCheckIcon className="h-7 w-7 text-[#7c4a2d]" />}
              title="Chưa có báo cáo vi phạm nào"
              description="Khi người dùng báo cáo tin đăng có dấu hiệu lừa đảo hoặc sai mô tả, danh sách sẽ hiển thị tại đây."
            />
          ) : (
            <div className="space-y-4">
              {filteredReports.map((report) => {
                const isPending = report.status === REPORT_STATUS.PENDING;
                const shop = report.listing.seller.shop;

                return (
                  <Card
                    key={report.id}
                    className="rounded-2xl border-slate-200 p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={report.status} entity="report" />
                        <span className="rounded-md bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                          Lý do: {REPORT_REASON_LABELS[report.reason] ?? report.reason}
                        </span>
                      </div>
                      <span className="text-xs text-slate-400">
                        {new Date(report.createdAt).toLocaleString("vi-VN")}
                      </span>
                    </div>

                    <div className="mt-3 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="text-slate-500">Tin bị báo cáo:</span>
                        <Link
                          href={`/listings/${report.listing.id}`}
                          className="font-bold text-slate-900 hover:text-[#7c4a2d]"
                        >
                          {report.listing.title}
                        </Link>
                        <StatusBadge
                          status={report.listing.status}
                          entity="listing"
                        />
                      </div>
                      <p className="text-xs text-slate-500">
                        Người báo cáo: <strong>{report.reporter.fullName}</strong> (
                        {report.reporter.email}) · Chủ tin:{" "}
                        <strong>
                          {shop ? shop.name : report.listing.seller.fullName}
                        </strong>
                      </p>
                      {report.description && (
                        <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
                          {report.description}
                        </p>
                      )}
                      {report.adminNote && (
                        <p className="mt-2 rounded-xl border border-[#e7dfd8] bg-[#faf7f4] px-3 py-2 text-xs text-[#57493f]">
                          <strong>Ghi chú Admin:</strong> {report.adminNote}
                        </p>
                      )}
                    </div>

                    {isPending && (
                      <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
                        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
                          <input
                            type="text"
                            placeholder="Ghi chú hướng xử lý của Admin (tùy chọn)..."
                            value={reportNotes[report.id] ?? ""}
                            onChange={(e) =>
                              setReportNotes((prev) => ({
                                ...prev,
                                [report.id]: e.target.value,
                              }))
                            }
                            className="h-9 rounded-xl border border-slate-300 px-3 text-xs text-slate-800 focus:border-[#7c4a2d] focus:outline-none"
                          />

                          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                            <input
                              type="checkbox"
                              checked={Boolean(rejectWithReport[report.id])}
                              onChange={(e) =>
                                setRejectWithReport((prev) => ({
                                  ...prev,
                                  [report.id]: e.target.checked,
                                }))
                              }
                              className="h-4 w-4 rounded border-slate-300 text-rose-600"
                            />
                            Gỡ tin này
                          </label>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            disabled={busyKey === `report:${report.id}`}
                            onClick={() =>
                              handleResolveReport(report.id, "RESOLVED")
                            }
                          >
                            Đánh dấu đã xử lý
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={busyKey === `report:${report.id}`}
                            onClick={() =>
                              handleResolveReport(report.id, "DISMISSED")
                            }
                          >
                            Bỏ qua
                          </Button>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2.5: GIAO DỊCH ĐANG XỬ LÝ */}
      {tab === "transactions" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#e7dfd8] bg-[#faf7f4] px-4 py-3 text-xs text-[#57493f]">
            <p className="inline-flex items-center gap-1.5 font-extrabold text-[#3e2723]">
              <HandshakeIcon className="h-4 w-4 shrink-0 text-[#7c4a2d]" />
              <span>Cơ chế xử lý giao dịch treo tự động</span>
            </p>
            <p className="mt-1 leading-relaxed">
              Giao dịch chưa bên nào xác nhận sẽ tự động hủy sau 7 ngày để mở lại tin đăng. Giao dịch đã có 1 bên xác nhận sẽ tự động hoàn tất sau 72 giờ nếu bên kia không phản hồi. Quản trị viên có thể hủy cưỡng chế ngay khi phát sinh tranh chấp.
            </p>
          </div>

          {inProgressTxs.length === 0 ? (
            <EmptyState
              icon={<HandshakeIcon className="h-7 w-7 text-[#7c4a2d]" />}
              title="Không có giao dịch nào đang xử lý"
              description="Các giao dịch đang chờ xác nhận 2 chiều hoặc bị treo sẽ hiển thị tại đây để Quản trị viên theo dõi."
            />
          ) : (
            <div className="space-y-3">
              {inProgressTxs.map((tx) => {
                const deadline = evaluateTransactionDeadline({
                  status: tx.status,
                  buyerConfirmed: tx.buyerConfirmed,
                  sellerConfirmed: tx.sellerConfirmed,
                  createdAt: tx.createdAt,
                  firstConfirmedAt: tx.firstConfirmedAt,
                });

                return (
                  <Card
                    key={tx.id}
                    className="space-y-3 rounded-2xl border-slate-200 p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={tx.status} entity="transaction" />
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          {tx.type === TRANSACTION_TYPE.EXCHANGE
                            ? "Trao đổi"
                            : "Mua bán"}
                        </span>
                        {deadline.action === "WAIT_BOTH" && (
                          <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            Tự hủy sau: còn {formatDeadlineShort(deadline.remainingMs)}
                          </span>
                        )}
                        {deadline.action === "WAIT_PARTNER" && (
                          <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
                            Tự hoàn tất sau: còn {formatDeadlineShort(deadline.remainingMs)}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-400">
                        Tạo lúc {new Date(tx.createdAt).toLocaleString("vi-VN")}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-slate-900">
                        <Link
                          href={`/listings/${tx.listing.id}`}
                          className="hover:text-[#7c4a2d]"
                        >
                          {tx.listing.title}
                        </Link>
                      </h3>
                      {tx.secondaryListing && (
                        <p className="text-xs font-medium text-violet-700">
                          Đổi kèm:{" "}
                          <Link
                            href={`/listings/${tx.secondaryListing.id}`}
                            className="underline"
                          >
                            {tx.secondaryListing.title}
                          </Link>
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span>
                          Người bán: <strong>{tx.seller.fullName}</strong> (
                          {tx.seller.email}) -{" "}
                          {tx.sellerConfirmed ? "Đã xác nhận" : "Chưa xác nhận"}
                        </span>
                        <span>
                          Người mua: <strong>{tx.buyer.fullName}</strong> (
                          {tx.buyer.email}) -{" "}
                          {tx.buyerConfirmed ? "Đã xác nhận" : "Chưa xác nhận"}
                        </span>
                      </div>
                    </div>

                    {tx.status === TRANSACTION_STATUS.DISPUTED && (
                    <div className="mb-2 space-y-1 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-amber-600 px-2 py-0.5 font-semibold text-white">
                          Đang tranh chấp
                        </span>
                        {tx.disputedBy && (
                          <span>
                            Người gửi: <strong>{tx.disputedBy.fullName}</strong> (
                            {tx.disputedBy.email})
                          </span>
                        )}
                        {tx.disputedAt && (
                          <span>
                            Lúc: {new Date(tx.disputedAt).toLocaleString("vi-VN")}
                          </span>
                        )}
                      </div>
                      {tx.disputeReason && (
                        <p>Lý do tranh chấp: {tx.disputeReason}</p>
                      )}
                    </div>
                  )}
                  <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        placeholder={
                        tx.status === TRANSACTION_STATUS.DISPUTED
                          ? "Lý do phân xử (bắt buộc, tối đa 500 ký tự)..."
                          : "Lý do hủy giao dịch treo (tùy chọn)..."
                      }
                        value={txCancelReasons[tx.id] ?? ""}
                        onChange={(e) =>
                          setTxCancelReasons((prev) => ({
                            ...prev,
                            [tx.id]: e.target.value,
                          }))
                        }
                        className="h-9 flex-1 rounded-xl border border-slate-300 px-3 text-xs text-slate-800 focus:border-[#7c4a2d] focus:outline-none"
                      />
                    {tx.status === TRANSACTION_STATUS.DISPUTED && (
                      <button
                        type="button"
                        disabled={busyKey === `tx:${tx.id}`}
                        onClick={() => setConfirmAction({ title: "Ch?t ho?n t?t tranh ch?p", description: "X?c nh?n ph?n x? ch?t ho?n t?t giao d?ch ?ang tranh ch?p n?y?", confirmLabel: "Ch?t ho?n t?t", confirmVariant: "primary", run: () => handleCompleteTransaction(tx.id) })}
                        className="h-9 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        Chốt hoàn tất
                      </button>
                    )}
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={busyKey === `tx:${tx.id}`}
                        onClick={() => setConfirmAction({ title: "H?y giao d?ch & M? l?i tin", description: "X?c nh?n h?y giao d?ch ?ang x? l? v? m? kh?a thi?t b? v? tr?ng th?i ?ang b?n?", confirmLabel: "H?y giao d?ch", confirmVariant: "danger", run: () => handleCancelStaleTransaction(tx.id) })}
                      >
                        {busyKey === `tx:${tx.id}`
                          ? "Đang hủy..."
                          : "Hủy giao dịch & Mở lại tin"}
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: THÀNH VIÊN & QUẢN TRỊ */}
      {tab === "users" && (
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
                        handleToggleVerifyShop(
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
                      onClick={() => { const locking = u.status === USER_STATUS.ACTIVE; setConfirmAction({ title: locking ? "Kh?a t?i kho?n" : "M? kh?a t?i kho?n", description: locking ? `Kh?a t?i kho?n ${u.fullName} s? ?n c?c tin ?ang b?n/ch? duy?t v? chuy?n giao d?ch ?ang x? l? sang tranh ch?p.` : `M? kh?a t?i kho?n ${u.fullName}?`, confirmLabel: locking ? "Kh?a t?i kho?n" : "M? kh?a", confirmVariant: locking ? "danger" : "primary", run: () => handleToggleUserStatus(u) }); }}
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
      )}

      {/* TAB 4: NHẬT KÝ KIỂM DUYỆT (ADMIN AUDIT LOG) */}
      {tab === "catalog" && <CatalogTab />}

      {tab === "audit" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "ALL", label: "Tất cả hành động" },
              { id: AUDIT_ACTION.APPROVE_LISTING, label: "Duyệt tin" },
              { id: AUDIT_ACTION.REJECT_LISTING, label: "Từ chối / Gỡ tin" },
              { id: AUDIT_ACTION.RESOLVE_REPORT, label: "Xử lý báo cáo" },
              { id: AUDIT_ACTION.DISMISS_REPORT, label: "Bỏ qua báo cáo" },
              { id: AUDIT_ACTION.LOCK_USER, label: "Khóa tài khoản" },
              { id: AUDIT_ACTION.UNLOCK_USER, label: "Mở khóa" },
              { id: AUDIT_ACTION.VERIFY_SHOP, label: "Kiểm tra hồ sơ" },
              { id: AUDIT_ACTION.UNVERIFY_SHOP, label: "Gỡ xác minh" },
              { id: AUDIT_ACTION.CANCEL_TRANSACTION, label: "Hủy giao dịch treo" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setAuditActionFilter(item.id);
                  setAuditPage(1);
                }}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  auditActionFilter === item.id
                    ? "border-[#7c4a2d] bg-[#f5ece4] text-[#7c4a2d]"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {auditLoading ? (
            <Card className="rounded-2xl border-slate-200 p-6 text-center text-xs text-slate-500">
              Đang tải nhật ký kiểm duyệt...
            </Card>
          ) : auditLogs.length === 0 ? (
            <EmptyState
              icon={<ClipboardIcon className="h-7 w-7 text-[#7c4a2d]" />}
              title="Chưa có bản ghi nhật ký kiểm duyệt nào"
              description="Mọi thao tác duyệt tin, xử lý báo cáo, khóa tài khoản và quản lý tài khoản của Admin sẽ được lưu tự động tại đây."
            />
          ) : (
            <div className="space-y-3">
              {auditLogs.map((log) => (
                <Card
                  key={log.id}
                  className="flex flex-col justify-between gap-2 rounded-2xl border-slate-200 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#f5ece4] px-2.5 py-0.5 text-xs font-bold text-[#7c4a2d]">
                        {AUDIT_ACTION_LABELS[log.action] ?? log.action}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {AUDIT_TARGET_LABELS[log.targetType] ?? log.targetType} · {log.targetId}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Thực hiện bởi: <strong>{log.admin.fullName}</strong> (
                      {log.admin.email})
                    </p>
                    {log.reason && (
                      <p className="text-xs text-slate-500">
                        Ghi chú: {log.reason}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">
                    {new Date(log.createdAt).toLocaleString("vi-VN")}
                  </span>
                </Card>
              ))}

              <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
                <span>
                  Trang {auditPage} / {totalAuditPages} ({auditTotal} bản ghi)
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={auditPage <= 1}
                    onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                  >
                    Trang trước
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={auditPage >= totalAuditPages}
                    onClick={() =>
                      setAuditPage((p) => Math.min(totalAuditPages, p + 1))
                    }
                  >
                    Trang sau
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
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
