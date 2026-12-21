"use client";

import Link from "next/link";
import type { Dispatch, SetStateAction } from "react";
import { Button, Card, EmptyState, StatusBadge } from "@/components/ui";
import { ShieldCheckIcon } from "@/components/ui/Icons";
import { REPORT_STATUS } from "@/lib/constants";
import type { AdminReportItem } from "@/features/admin/components/AdminDashboard";

const REPORT_REASON_LABELS: Record<string, string> = {
  FRAUD: "Dấu hiệu lừa đảo",
  COUNTERFEIT: "Hàng giả / hàng nhái",
  WRONG_SPECS: "Sai thông số kỹ thuật",
  SPAM: "Tin rác / trùng lặp",
  OTHER: "Lý do khác",
};

const REPORT_FILTER_ITEMS = [
  { id: "ALL", label: "Tất cả" },
  { id: REPORT_STATUS.PENDING, label: "Chờ xử lý" },
  { id: REPORT_STATUS.RESOLVED, label: "Đã xử lý" },
  { id: REPORT_STATUS.DISMISSED, label: "Bỏ qua" },
];

export interface ReportsTabProps {
  reportFilter: string;
  setReportFilter: (value: string) => void;
  filteredReports: AdminReportItem[];
  reportNotes: Record<string, string>;
  setReportNotes: Dispatch<SetStateAction<Record<string, string>>>;
  rejectWithReport: Record<string, boolean>;
  setRejectWithReport: Dispatch<SetStateAction<Record<string, boolean>>>;
  busyKey: string | null;
  onResolveReport: (
    reportId: string,
    status: "RESOLVED" | "DISMISSED",
  ) => void;
}

export function ReportsTab({
  reportFilter,
  setReportFilter,
  filteredReports,
  reportNotes,
  setReportNotes,
  rejectWithReport,
  setRejectWithReport,
  busyKey,
  onResolveReport,
}: ReportsTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {REPORT_FILTER_ITEMS.map((item) => (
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
                        onClick={() => onResolveReport(report.id, "RESOLVED")}
                      >
                        Đánh dấu đã xử lý
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busyKey === `report:${report.id}`}
                        onClick={() => onResolveReport(report.id, "DISMISSED")}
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
  );
}