"use client";

import type { Dispatch, SetStateAction } from "react";
import { Button, Card, EmptyState } from "@/components/ui";
import { ClipboardIcon } from "@/components/ui/Icons";
import { AUDIT_ACTION } from "@/lib/constants";

export interface AdminAuditLogItem {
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

const AUDIT_TARGET_LABELS: Record<string, string> = {
  LISTING: "Tin đăng",
  REPORT: "Báo cáo",
  USER: "Tài khoản",
  SHOP: "Cửa hàng",
  CATEGORY: "Danh mục",
  BRAND: "Thương hiệu",
  TRANSACTION: "Giao dịch",
};

const AUDIT_FILTER_ITEMS = [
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
];

export interface AuditLogTabProps {
  auditLogs: AdminAuditLogItem[];
  auditActionFilter: string;
  setAuditActionFilter: (value: string) => void;
  auditPage: number;
  setAuditPage: Dispatch<SetStateAction<number>>;
  totalAuditPages: number;
  auditTotal: number;
  auditLoading: boolean;
}

export function AuditLogTab({
  auditLogs,
  auditActionFilter,
  setAuditActionFilter,
  auditPage,
  setAuditPage,
  totalAuditPages,
  auditTotal,
  auditLoading,
}: AuditLogTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {AUDIT_FILTER_ITEMS.map((item) => (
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
                  Thực hiện bởi: <strong>{log.admin.fullName}</strong> ({log.admin.email})
                </p>
                {log.reason && (
                  <p className="text-xs text-slate-500">Ghi chú: {log.reason}</p>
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
                onClick={() => setAuditPage((p) => Math.min(totalAuditPages, p + 1))}
              >
                Trang sau
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}