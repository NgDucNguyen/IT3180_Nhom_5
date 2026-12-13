import type { ApiErrorCode } from "@/lib/api-response";

/**
 * Lỗi nghiệp vụ thuộc phân hệ Danh mục & Thương hiệu (TV2).
 */
export class CatalogError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;

  constructor(code: ApiErrorCode, message: string, status: number) {
    super(message);
    this.name = "CatalogError";
    this.code = code;
    this.status = status;
  }
}
