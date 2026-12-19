import type { Prisma } from "@prisma/client";
import type { AuditAction, AuditTargetType } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export const MAX_AUDIT_METADATA_BYTES = 8192;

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
 * Tuần tự hóa metadata an toàn: chống tham chiếu vòng và giới hạn kích thước tối đa 8 KiB.
 */
function serializeAuditMetadata(
  metadata: Record<string, unknown> | undefined,
): string | null {
  if (metadata === undefined) return null;

  const seen = new WeakSet<object>();
  let serialized: string;
  try {
    serialized = JSON.stringify(metadata, (_key, value: unknown) => {
      if (typeof value === "object" && value !== null) {
        if (seen.has(value)) return "[Circular]";
        seen.add(value);
      }
      return value;
    });
  } catch {
    return JSON.stringify({ truncated: true, reason: "UNSERIALIZABLE_METADATA" });
  }

  if (Buffer.byteLength(serialized, "utf8") <= MAX_AUDIT_METADATA_BYTES) {
    return serialized;
  }

  return JSON.stringify({
    truncated: true,
    originalBytes: Buffer.byteLength(serialized, "utf8"),
    preview: serialized.slice(0, 512),
  });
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
      metadataJson: serializeAuditMetadata(input.metadata),
    },
    select: { id: true },
  });
}
