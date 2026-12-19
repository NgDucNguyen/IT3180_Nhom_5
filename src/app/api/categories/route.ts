import type { NextRequest } from "next/server";
import { AuthError } from "@/features/auth/errors";
import { assertSameOrigin } from "@/features/auth/validation";
import {
  CatalogError,
  createCatalogCategory,
  getCatalogCategories,
  validateCreateCategory,
} from "@/features/catalog";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";

/**
 * GET /api/categories  — Lấy danh sách danh mục thiết bị (công khai).
 * POST /api/categories — Tạo mới danh mục (chỉ Admin — UC-F02-04).
 *
 * Sở hữu: TV2
 */
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getCatalogCategories();
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin(request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return fail("VALIDATION_ERROR", "Body JSON không hợp lệ.", 400);
    }

    const validation = validateCreateCategory(body);
    if (!validation.valid) {
      return fail("VALIDATION_ERROR", validation.message, 400);
    }

    const created = await createCatalogCategory(validation.data, admin.id);
    const response = ok(created, 201);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (error instanceof AuthError || error instanceof CatalogError) {
      return fail(error.code, error.message, error.status);
    }
    return handleApiError(error);
  }
}
