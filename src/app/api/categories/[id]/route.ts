import type { NextRequest } from "next/server";
import { AuthError } from "@/features/auth/errors";
import { assertSameOrigin } from "@/features/auth/validation";
import {
  CatalogError,
  deleteCatalogCategory,
  updateCatalogCategory,
  validateUpdateCategory,
} from "@/features/catalog";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";

/**
 * PATCH /api/categories/[id]  — Cập nhật danh mục thiết bị (chỉ Admin — UC-05).
 * DELETE /api/categories/[id] — Xóa danh mục rỗng chưa có tin đăng (chỉ Admin — UC-05).
 *
 * Sở hữu: TV2
 */
export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin(request);

    const { id } = await context.params;
    if (!id.trim()) {
      return fail("VALIDATION_ERROR", "Thiếu mã danh mục.", 400);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return fail("VALIDATION_ERROR", "Body JSON không hợp lệ.", 400);
    }

    const validation = validateUpdateCategory(body);
    if (!validation.valid) {
      return fail("VALIDATION_ERROR", validation.message, 400);
    }

    const updated = await updateCatalogCategory(id, validation.data, admin.id);
    const response = ok(updated, 200);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (error instanceof AuthError || error instanceof CatalogError) {
      return fail(error.code, error.message, error.status);
    }
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin(request);

    const { id } = await context.params;
    if (!id.trim()) {
      return fail("VALIDATION_ERROR", "Thiếu mã danh mục.", 400);
    }

    const deleted = await deleteCatalogCategory(id, admin.id);
    const response = ok(deleted, 200);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (error instanceof AuthError || error instanceof CatalogError) {
      return fail(error.code, error.message, error.status);
    }
    return handleApiError(error);
  }
}
