import { getPagination } from "@/lib/api-response";
import { isPurchaseRequestStatus, type PurchaseRequestStatus } from "@/lib/constants";
import { PurchaseError } from "./errors";

export interface CreatePurchaseRequestInput {
  listingId: string;
  offeredPrice: number;
  message: string | null;
}

export interface PurchaseRequestFilters {
  status?: PurchaseRequestStatus;
  page: number;
  limit: number;
  skip: number;
}

/** Không ép kiểu giá: null, boolean hoặc chuỗi không được hiểu thành giá hợp lệ. */
export function validateCreatePurchaseRequestInput(body: unknown): CreatePurchaseRequestInput {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new PurchaseError("VALIDATION_ERROR", "Dữ liệu không hợp lệ.", 400);
  }
  const input = body as Record<string, unknown>;
  const listingId = typeof input.listingId === "string" ? input.listingId.trim() : "";
  if (!listingId) {
    throw new PurchaseError("VALIDATION_ERROR", "Thiếu mã sản phẩm.", 400);
  }
  if (typeof input.offeredPrice !== "number" || !Number.isInteger(input.offeredPrice)
    || input.offeredPrice < 0 || input.offeredPrice > 2_147_483_647) {
    throw new PurchaseError("VALIDATION_ERROR", "Giá đề nghị phải là số nguyên từ 0 đến 2.147.483.647 VND.", 400);
  }

  let message: string | null = null;
  if (input.message !== undefined && input.message !== null) {
    if (typeof input.message !== "string" || input.message.length > 500) {
      throw new PurchaseError("VALIDATION_ERROR", "Lời nhắn phải là chuỗi tối đa 500 ký tự.", 400);
    }
    message = input.message.trim() || null;
  }
  return { listingId, offeredPrice: input.offeredPrice, message };
}

export async function parseCreatePurchaseRequestInput(request: Request): Promise<CreatePurchaseRequestInput> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new PurchaseError("VALIDATION_ERROR", "Nội dung JSON không hợp lệ.", 400);
  }
  return validateCreatePurchaseRequestInput(body);
}

export function parsePurchaseRequestFilters(params: URLSearchParams): PurchaseRequestFilters {
  const status = params.get("status");
  if (status !== null && !isPurchaseRequestStatus(status)) {
    throw new PurchaseError("VALIDATION_ERROR", "Trạng thái yêu cầu mua không hợp lệ.", 400);
  }
  const normalized = getPagination(params);
  // Helper chung có thể làm tròn số dương dưới 1 về 0; giữ trang/limit luôn dương.
  const page = Math.max(1, normalized.page);
  const limit = normalized.limit > 0 ? normalized.limit : 20;
  const pagination = { page, limit, skip: (page - 1) * limit };
  // Tránh số trang cực lớn làm tràn giá trị skip truyền xuống Prisma.
  if (!Number.isSafeInteger(pagination.page) || !Number.isSafeInteger(pagination.skip)) {
    throw new PurchaseError("VALIDATION_ERROR", "Số trang không hợp lệ.", 400);
  }
  return { ...pagination, ...(status !== null ? { status } : {}) };
}
