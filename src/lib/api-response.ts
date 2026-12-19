/**
 * Chuẩn hoá response API cho TOÀN BỘ dự án.
 *
 * Mọi route handler trả về đúng 1 trong 2 dạng:
 *   Thành công: { "data": ... }
 *   Thất bại  : { "error": { "code": "...", "message": "..." } }
 *
 * CÁCH DÙNG:
 *   import { ok, fail, handleApiError } from "@/lib/api-response";
 *
 *   export async function GET() {
 *     try {
 *       const items = await prisma.category.findMany();
 *       return ok(items);
 *     } catch (e) {
 *       return handleApiError(e);
 *     }
 *   }
 *
 * Chủ sở hữu: TV2.
 */

import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "SERVICE_UNAVAILABLE"
  | "INTERNAL_ERROR";

const VALID_API_ERROR_CODES = new Set<ApiErrorCode>([
  "VALIDATION_ERROR",
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "RATE_LIMITED",
  "SERVICE_UNAVAILABLE",
  "INTERNAL_ERROR",
]);

interface HttpApiError extends Error {
  code: ApiErrorCode;
  status: number;
}

/** Kiểm tra cấu trúc domain error (AuthError, CatalogError, ...) để tránh vòng lặp import. */
function isHttpApiError(error: unknown): error is HttpApiError {
  if (!(error instanceof Error)) return false;
  const candidate = error as unknown as { code?: unknown; status?: unknown };
  return (
    typeof candidate.code === "string" &&
    VALID_API_ERROR_CODES.has(candidate.code as ApiErrorCode) &&
    typeof candidate.status === "number" &&
    Number.isInteger(candidate.status) &&
    candidate.status >= 400 &&
    candidate.status <= 599
  );
}

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: unknown;
  };
}

/** Trả về thành công: { data } */
export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data }, { status });
}

/** Trả về lỗi: { error: { code, message, details? } } */
export function fail(
  code: ApiErrorCode,
  message: string,
  status = 400,
  details?: unknown,
): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    { error: { code, message, ...(details !== undefined ? { details } : {}) } },
    { status },
  );
}

/**
 * Map lỗi (Prisma / Error thường) sang response chuẩn.
 * Dùng trong `catch` của mọi route handler.
 */
export function handleApiError(error: unknown): NextResponse {
  if (isHttpApiError(error)) {
    return fail(error.code, error.message, error.status);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return fail("CONFLICT", "Dữ liệu đã tồn tại (vi phạm ràng buộc unique).", 409);
    }
    if (error.code === "P2025") {
      return fail("NOT_FOUND", "Không tìm thấy bản ghi.", 404);
    }
    if (error.code === "P2003") {
      return fail("CONFLICT", "Bản ghi liên quan không tồn tại (khóa ngoại).", 409);
    }
    if (error.code === "P2034") {
      return fail("CONFLICT", "Xung đột ghi dữ liệu đồng thời, vui lòng thử lại.", 409);
    }
    if (error.code === "P2028") {
      return fail("SERVICE_UNAVAILABLE", "Hệ thống đang bận xử lý giao dịch, vui lòng thử lại.", 503);
    }
  }

  if (error instanceof Error && error.message.includes("không hợp lệ")) {
    return fail("VALIDATION_ERROR", error.message, 400);
  }

  console.error("[API_INTERNAL_ERROR]", error);
  return fail("INTERNAL_ERROR", "Đã có lỗi xảy ra, vui lòng thử lại.", 500);
}

export const MAX_PAGINATION_LIMIT = 100;
export const MAX_PAGINATION_PAGE = 10_000;
export const INT32_MAX = 2_147_483_647;

class PaginationValidationError extends Error {
  readonly code: ApiErrorCode = "VALIDATION_ERROR";
  readonly status = 400;

  constructor(message: string) {
    super(message);
  }
}

export interface PaginationOptions {
  defaultLimit?: number;
  minLimit?: number;
}

/**
 * Đọc tham số phân trang an toàn từ query string:
 * - Chặn `skip` âm (`?page=0.5` -> `page = 1, skip = 0`).
 * - Ném 400 `VALIDATION_ERROR` khi `page` / `skip` vượt giới hạn INT32 hoặc quá `MAX_PAGINATION_PAGE`.
 * - Mặc định giữ `minLimit = 0` để tương thích ngược với caller cũ (TV3/TV5); caller mới nên dùng `parseSafePagination`.
 */
export function getPagination(
  searchParams: URLSearchParams,
  options?: PaginationOptions,
): {
  page: number;
  limit: number;
  skip: number;
} {
  const defaultLimit = options?.defaultLimit ?? 20;
  const minLimit = options?.minLimit ?? 0;

  const rawPage = Number(searchParams.get("page") ?? "1");
  if (
    rawPage === Infinity ||
    (Number.isFinite(rawPage) && rawPage > MAX_PAGINATION_PAGE)
  ) {
    throw new PaginationValidationError("Số trang phân trang không hợp lệ.");
  }

  const rawLimit = Number(
    searchParams.get("limit") ?? String(defaultLimit),
  );

  const page =
    Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limitRaw =
    Number.isFinite(rawLimit) && rawLimit > 0
      ? Math.floor(rawLimit)
      : defaultLimit;
  const limit = Math.min(Math.max(minLimit, limitRaw), MAX_PAGINATION_LIMIT);

  const skip = (page - 1) * limit;
  if (!Number.isSafeInteger(skip) || skip > INT32_MAX) {
    throw new PaginationValidationError("Số trang phân trang không hợp lệ.");
  }

  return { page, limit, skip };
}

/** Helper phân trang nghiêm ngặt cho V2 (`limit >= 1`, mặc định 20). */
export function parseSafePagination(
  searchParams: URLSearchParams,
  defaultLimit = 20,
): {
  page: number;
  limit: number;
  skip: number;
} {
  return getPagination(searchParams, { defaultLimit, minLimit: 1 });
}
