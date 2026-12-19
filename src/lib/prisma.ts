/**
 * Prisma Client singleton.
 *
 * Vì sao cần singleton: ở chế độ dev, Next.js hot-reload tạo lại module rất
 * nhiều lần. Nếu mỗi lần đều `new PrismaClient()` thì sẽ mở hàng trăm kết nối
 * tới SQLite và gây lỗi "too many connections" / khóa file DB.
 *
 * CÁCH DÙNG CHUẨN (bắt buộc với cả 8 thành viên):
 *   import { prisma } from "@/lib/prisma";
 *   const categories = await prisma.category.findMany();
 *
 * TUYỆT ĐỐI KHÔNG:
 *   - `new PrismaClient()` ở bất kỳ file nào khác.
 *   - import từ "@prisma/client" trong component/route (trừ file này).
 *
 * Chủ sở hữu: TV2.
 */

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const pragmaInitializedClients = new WeakSet<PrismaClient>();

/**
 * Đảm bảo URL SQLite cục bộ luôn có connection_limit=1 & pool_timeout=10
 * để tránh xung đột khóa ghi đồng thời trong Prisma SQLite.
 */
export function normalizeSqliteUrl(url?: string): string | undefined {
  if (!url || !url.startsWith("file:")) return url;

  const [base, query = ""] = url.split("?");
  const params = new URLSearchParams(query);
  let changed = false;

  if (!params.has("connection_limit")) {
    params.set("connection_limit", "1");
    changed = true;
  }
  if (!params.has("pool_timeout")) {
    params.set("pool_timeout", "10");
    changed = true;
  }

  return changed ? `${base}?${params.toString()}` : url;
}

const normalizedDatabaseUrl = normalizeSqliteUrl(process.env.DATABASE_URL);

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(normalizedDatabaseUrl
      ? { datasources: { db: { url: normalizedDatabaseUrl } } }
      : {}),
    log:
      process.env.NODE_ENV === "development"
        ? ["warn", "error"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

/**
 * Bật WAL mode, busy_timeout 5000ms và synchronous NORMAL cho kết nối SQLite.
 * Chỉ TV2 được phép dùng `$queryRawUnsafe` tại `src/lib/prisma.ts` để cấu hình PRAGMA.
 * Không gọi tự động lúc import module để tránh ảnh hưởng `next build` hoặc unit test mock.
 */
export async function ensureSqlitePragmas(
  client: PrismaClient = prisma,
): Promise<void> {
  if (pragmaInitializedClients.has(client)) return;
  await client.$queryRawUnsafe("PRAGMA journal_mode = WAL;");
  await client.$queryRawUnsafe("PRAGMA busy_timeout = 5000;");
  await client.$queryRawUnsafe("PRAGMA synchronous = NORMAL;");
  pragmaInitializedClients.add(client);
}

export default prisma;
