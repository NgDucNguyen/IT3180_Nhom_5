import type { NextRequest } from "next/server";
import { fail, getPagination, ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { isTransactionStatus, isTransactionType } from "@/lib/constants";
import {
  listUserTransactionsPaginated,
  transactionErrorResponse,
} from "@/features/transaction/service";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const searchParams = request.nextUrl.searchParams;
    const roleParam = searchParams.get("role");
    const role =
      roleParam === "buyer" || roleParam === "seller" ? roleParam : "all";
    const typeParam = searchParams.get("type");
    if (typeParam !== null && !isTransactionType(typeParam)) {
      const response = fail(
        "VALIDATION_ERROR",
        "Bộ lọc loại giao dịch không hợp lệ.",
        400,
      );
      response.headers.set("Cache-Control", "no-store");
      return response;
    }
    const statusParam = searchParams.get("status");
    if (statusParam !== null && !isTransactionStatus(statusParam)) {
      const response = fail(
        "VALIDATION_ERROR",
        "Bộ lọc trạng thái giao dịch không hợp lệ.",
        400,
      );
      response.headers.set("Cache-Control", "no-store");
      return response;
    }
    const { page, limit, skip } = getPagination(searchParams);
    const result = await listUserTransactionsPaginated({
      userId: user.id,
      role,
      type: typeParam ?? undefined,
      status: statusParam ?? undefined,
      page,
      limit,
      skip,
    });
    const response = ok(result);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return transactionErrorResponse(error);
  }
}
