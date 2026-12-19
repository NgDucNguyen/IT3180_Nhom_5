import type { Prisma } from "@prisma/client";
import type { NotificationType } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

/**
 * Dữ liệu đầu vào để tạo thông báo trong ứng dụng.
 * Chủ sở hữu: TV2 (helper dùng chung cho TV5, TV6, TV7, TV8).
 */
export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
}

/**
 * Chuẩn hóa đường dẫn nội bộ của thông báo để tránh open redirect / XSS URL.
 * Chỉ chấp nhận đường dẫn bắt đầu bằng "/" và không bắt đầu bằng "//" hoặc có khoảng trắng đầu/cuối.
 */
export function sanitizeNotificationLink(link: string): string {
  const trimmed = link.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    /[\\\u0000-\u001f\u007f]/.test(trimmed)
  ) {
    return "/";
  }
  return trimmed;
}

function buildNotificationData(input: CreateNotificationInput) {
  return {
    userId: input.userId,
    type: input.type,
    title: input.title.trim(),
    message: input.message.trim(),
    link: sanitizeNotificationLink(input.link),
  };
}

/**
 * Tạo một thông báo cho người dùng. Có thể truyền `tx` để chạy cùng transaction nghiệp vụ.
 */
export async function createNotification(
  input: CreateNotificationInput,
  tx?: Prisma.TransactionClient,
): Promise<void> {
  const client = tx ?? prisma;
  await client.notification.create({
    data: buildNotificationData(input),
    select: { id: true },
  });
}

/**
 * Tạo hàng loạt thông báo trong một lần ghi; bỏ qua an toàn nếu danh sách rỗng.
 */
export async function createNotifications(
  inputs: CreateNotificationInput[],
  tx?: Prisma.TransactionClient,
): Promise<void> {
  if (inputs.length === 0) {
    return;
  }
  const client = tx ?? prisma;
  await client.notification.createMany({
    data: inputs.map(buildNotificationData),
  });
}
