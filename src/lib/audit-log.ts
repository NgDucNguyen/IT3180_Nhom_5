import type { Prisma } from "@prisma/client";
import type { AuditAction, AuditTargetType } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

/**
 * Dữ liệu đầu vào khi ghi nhận thao tác quản trị vào nhật ký kiểm duyệt.
 * Chủ sở hữu: TV2 (dùng chung cho TV8 và các thao tác Admin).
 */
export interface RecordAdminAuditInput {
  adminId: string;
  action: AuditAction;
  targetType: AuditTargetType;
  targetId: string;
  reason?: string | null;
  metadata?: Record<string, unknown>;
}

/**
 * Ghi một bản ghi nhật ký kiểm duyệt của Admin vào bảng `admin_audit_logs`.
 * Hỗ trợ truyền `tx` để đảm bảo tính nguyên tử với nghiệp vụ kiểm duyệt.
 */
export async function recordAdminAudit(
  input: RecordAdminAuditInput,
  tx?: Prisma.TransactionClient,
): Promise<void> {
  const client = tx ?? prisma;
  const trimmedReason = input.reason?.trim();

  await client.adminAuditLog.create({
    data: {
      adminId: input.adminId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      reason: trimmedReason ? trimmedReason : null,
      metadataJson:
        input.metadata !== undefined ? JSON.stringify(input.metadata) : null,
    },
    select: { id: true },
  });
}
