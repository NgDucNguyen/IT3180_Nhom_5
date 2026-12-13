import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PurchaseError } from "./errors";

const purchaseRuntime = globalThis as unknown as { purchaseWriteTail?: Promise<void> };

/** Xếp hàng ghi trong tiến trình local; SQLite vẫn kiểm soát giao dịch giữa các tiến trình. */
export async function runPurchaseWrite<T>(operation: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  const previous = purchaseRuntime.purchaseWriteTail ?? Promise.resolve();
  let release: () => void = () => {};
  purchaseRuntime.purchaseWriteTail = new Promise<void>((resolve) => { release = resolve; });
  await previous;
  try {
    return await prisma.$transaction(operation, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError
      && ["P2034", "P1008"].includes(error.code)) {
      throw new PurchaseError("CONFLICT", "Dữ liệu đang được xử lý đồng thời. Vui lòng tải lại và thử lại.", 409);
    }
    throw error;
  } finally {
    release();
  }
}
