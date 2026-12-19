import type { NextRequest } from "next/server";
import { REVIEW_TAGS } from "@/lib/constants";
import { ReviewError } from "@/features/review/errors";

export interface CreateReviewInput {
  transactionId: string;
  rating: number;
  tags: string[];
  comment: string | null;
}

const VALID_TAGS = new Set<string>(REVIEW_TAGS);

/** Kiểm tra và chuẩn hóa dữ liệu đánh giá giao dịch. */
export async function parseCreateReviewInput(
  request: NextRequest,
): Promise<CreateReviewInput> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ReviewError("VALIDATION_ERROR", "Dữ liệu gửi lên không đúng định dạng JSON.", 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ReviewError("VALIDATION_ERROR", "Dữ liệu đánh giá không hợp lệ.", 400);
  }

  const data = body as Record<string, unknown>;
  const transactionId = typeof data.transactionId === "string" ? data.transactionId.trim() : "";
  if (!transactionId || transactionId.length > 100) {
    throw new ReviewError("VALIDATION_ERROR", "Mã giao dịch không hợp lệ.", 400);
  }

  if (
    typeof data.rating !== "number" ||
    !Number.isInteger(data.rating) ||
    data.rating < 1 ||
    data.rating > 5
  ) {
    throw new ReviewError(
      "VALIDATION_ERROR",
      "Số sao đánh giá phải là số nguyên từ 1 đến 5.",
      400,
    );
  }
  const rating = data.rating;

  const tags: string[] = [];
  if (data.tags !== undefined && data.tags !== null) {
    if (!Array.isArray(data.tags)) {
      throw new ReviewError("VALIDATION_ERROR", "Danh sách nhận xét nhanh không hợp lệ.", 400);
    }
    for (const rawTag of data.tags) {
      if (typeof rawTag !== "string") continue;
      const trimmed = rawTag.trim();
      if (VALID_TAGS.has(trimmed) && !tags.includes(trimmed)) {
        tags.push(trimmed);
      }
    }
  }

  let comment: string | null = null;
  if (data.comment !== undefined && data.comment !== null) {
    if (typeof data.comment !== "string") {
      throw new ReviewError("VALIDATION_ERROR", "Nội dung nhận xét không hợp lệ.", 400);
    }
    const trimmed = data.comment.trim();
    if (trimmed.length > 500) {
      throw new ReviewError("VALIDATION_ERROR", "Nhận xét tối đa 500 ký tự.", 400);
    }
    comment = trimmed || null;
  }

  return { transactionId, rating, tags, comment };
}
