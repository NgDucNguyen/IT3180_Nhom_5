import type { NextRequest } from "next/server";
import { AuthError } from "@/features/auth/errors";
import { assertSameOrigin } from "@/features/auth/validation";
import {
  CatalogError,
  createCatalogBrand,
  getCatalogBrands,
  validateCreateBrand,
} from "@/features/catalog";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";

/**
 * GET /api/brands  — Lấy danh sách thương hiệu (công khai).
 * POST /api/brands — Tạo mới thương hiệu (chỉ Admin — UC-F02-04).
 *
 * Sở hữu: TV2
 */
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getCatalogBrands();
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

    const validation = validateCreateBrand(body);
    if (!validation.valid) {
      return fail("VALIDATION_ERROR", validation.message, 400);
    }

    const created = await createCatalogBrand(validation.data, admin.id);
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
