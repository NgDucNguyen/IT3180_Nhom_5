import type { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { isTransactionStatus, isTransactionType } from "@/lib/constants";
import {
  listUserTransactions,
  transactionErrorResponse,
} from "@/features/transaction/service";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const roleParam = request.nextUrl.searchParams.get("role");
    const role =
      roleParam === "buyer" || roleParam === "seller" ? roleParam : "all";
    const typeParam = request.nextUrl.searchParams.get("type");
    if (typeParam !== null && !isTransactionType(typeParam)) {
      const response = fail(
        "VALIDATION_ERROR",
        "Bộ lọc loại giao dịch không hợp lệ.",
        400,
      );
      response.headers.set("Cache-Control", "no-store");
      return response;
    }
    const statusParam = request.nextUrl.searchParams.get("status");
    if (statusParam !== null && !isTransactionStatus(statusParam)) {
      const response = fail(
        "VALIDATION_ERROR",
        "Bộ lọc trạng thái giao dịch không hợp lệ.",
        400,
      );
      response.headers.set("Cache-Control", "no-store");
      return response;
    }
    const transactions = await listUserTransactions(
      user.id,
      role,
      typeParam ?? undefined,
      statusParam ?? undefined,
    );
    const response = ok(transactions);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return transactionErrorResponse(error);
  }
}
