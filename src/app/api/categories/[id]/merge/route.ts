import type { NextRequest } from "next/server";
import { AuthError } from "@/features/auth/errors";
import { assertSameOrigin } from "@/features/auth/validation";
import {
  CatalogError,
  mergeCatalogCategory,
  validateMergeCatalogInput,
} from "@/features/catalog";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";

/**
 * POST /api/categories/[id]/merge — Gộp danh mục nguồn sang danh mục đích (chỉ Admin — UC-05).
 *
 * Sở hữu: TV2
 */
export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin(request);

    const { id } = await context.params;
    const sourceId = id.trim();
    if (!sourceId) {
      return fail("VALIDATION_ERROR", "Thiếu mã danh mục nguồn.", 400);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return fail("VALIDATION_ERROR", "Body JSON không hợp lệ.", 400);
    }

    const validation = validateMergeCatalogInput(body);
    if (!validation.valid) {
      return fail("VALIDATION_ERROR", validation.message, 400);
    }

    const mergedTarget = await mergeCatalogCategory(
      sourceId,
      validation.data.targetId,
      admin.id,
    );
    const response = ok(mergedTarget, 200);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (error instanceof AuthError || error instanceof CatalogError) {
      return fail(error.code, error.message, error.status);
    }
    return handleApiError(error);
  }
}
