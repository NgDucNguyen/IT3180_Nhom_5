import type { NextRequest } from "next/server";
import { ok, parseSafePagination } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { assertSameOrigin } from "@/features/auth/validation";
import { ReviewError, reviewErrorResponse } from "@/features/review/errors";
import { createReview, getUserReviewSummary } from "@/features/review/service";
import { parseCreateReviewInput } from "@/features/review/validation";

export async function GET(request: NextRequest) {
  try {
    const searchParams = new URL(request.url).searchParams;
    const userId = searchParams.get("userId")?.trim() ?? "";
    if (!userId) {
      throw new ReviewError("VALIDATION_ERROR", "Thiếu tham số userId.", 400);
    }
    const { page, limit } = parseSafePagination(searchParams, 50);
    const response = ok(await getUserReviewSummary(userId, { page, limit }));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return reviewErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser(request);
    if (user.role === ROLES.ADMIN) {
      throw new ReviewError(
        "FORBIDDEN",
        "Tài khoản Quản trị viên không thể gửi đánh giá giao dịch.",
        403,
      );
    }
    const input = await parseCreateReviewInput(request);
    const response = ok(await createReview(user.id, input), 201);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return reviewErrorResponse(error);
  }
}
