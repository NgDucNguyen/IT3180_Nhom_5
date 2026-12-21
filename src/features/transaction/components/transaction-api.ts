import type { PurchaseRequestDTO } from "@/features/purchase/service";
import type { TransactionDTO } from "@/features/transaction/service";

export type ApiActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; message: string };

interface ApiErrorPayload {
  error?: { message?: string };
}

interface ApiItemPayload<T> extends ApiErrorPayload {
  data?: T;
}

interface ApiListPayload<T> extends ApiErrorPayload {
  data?: T[] | { items?: T[] };
}

/** Chuẩn hóa danh sách từ phản hồi dạng mảng trực tiếp hoặc phân trang `{ items }`. */
function extractListItems<T>(data?: T[] | { items?: T[] }): T[] | null {
  if (Array.isArray(data)) return data;
  if (data?.items) return data.items;
  return null;
}

/** Lấy danh sách giao dịch mới nhất của thành viên hiện tại. */
export async function fetchTransactionsList(): Promise<TransactionDTO[] | null> {
  const res = await fetch("/api/transactions?page=1&limit=50", {
    credentials: "same-origin",
    cache: "no-store",
  });
  if (!res.ok) return null;
  const body = (await res.json()) as ApiListPayload<TransactionDTO>;
  return extractListItems(body.data);
}

/** Lấy danh sách yêu cầu mua gửi tới người bán hiện tại. */
export async function fetchReceivedRequests(): Promise<PurchaseRequestDTO[] | null> {
  const res = await fetch("/api/purchase-requests?box=received", {
    credentials: "same-origin",
    cache: "no-store",
  });
  if (!res.ok) return null;
  const body = (await res.json()) as ApiListPayload<PurchaseRequestDTO>;
  return extractListItems(body.data);
}

/** Chấp nhận hoặc từ chối một yêu cầu mua. */
export async function postPurchaseRequestAction(
  requestId: string,
  action: "accept" | "reject",
): Promise<ApiActionResult> {
  const res = await fetch(`/api/purchase-requests/${requestId}/${action}`, {
    method: "POST",
    credentials: "same-origin",
  });
  const body = (await res.json()) as ApiErrorPayload;
  if (!res.ok) {
    return {
      ok: false,
      message:
        body.error?.message ??
        (action === "accept"
          ? "Không thể chấp nhận yêu cầu mua."
          : "Không thể từ chối yêu cầu mua."),
    };
  }
  return { ok: true, data: undefined };
}

/** Gửi xác nhận hoàn tất phần giao dịch của người dùng hiện tại. */
export async function patchConfirmTransaction(
  txId: string,
): Promise<ApiActionResult<TransactionDTO>> {
  return sendTransactionMutation(
    `/api/transactions/${txId}/confirm`,
    "PATCH",
    "Không thể xác nhận giao dịch.",
  );
}

/** Gửi thông báo nhắc đối tác xác nhận giao dịch. */
export async function postRemindPartner(
  txId: string,
): Promise<ApiActionResult<TransactionDTO>> {
  return sendTransactionMutation(
    `/api/transactions/${txId}/remind`,
    "POST",
    "Không thể gửi lời nhắc tới đối tác.",
  );
}

/** Hủy giao dịch đang tiến hành kèm lý do tùy chọn hoặc bắt buộc. */
export async function patchCancelTransaction(
  txId: string,
  reason: string,
): Promise<ApiActionResult<TransactionDTO>> {
  return sendTransactionMutation(
    `/api/transactions/${txId}/cancel`,
    "PATCH",
    "Không thể hủy giao dịch.",
    { reason },
  );
}

/** Báo tranh chấp để đóng băng bộ đếm tự động và chuyển Admin xử lý. */
export async function postDisputeTransaction(
  txId: string,
  reason: string,
): Promise<ApiActionResult<TransactionDTO>> {
  return sendTransactionMutation(
    `/api/transactions/${txId}/dispute`,
    "POST",
    "Không thể báo tranh chấp.",
    { reason },
  );
}

async function sendTransactionMutation(
  url: string,
  method: "PATCH" | "POST",
  fallbackMessage: string,
  payload?: Record<string, unknown>,
): Promise<ApiActionResult<TransactionDTO>> {
  const res = await fetch(url, {
    method,
    credentials: "same-origin",
    ...(payload
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      : {}),
  });
  const body = (await res.json()) as ApiItemPayload<TransactionDTO>;
  if (!res.ok || !body.data) {
    return { ok: false, message: body.error?.message ?? fallbackMessage };
  }
  return { ok: true, data: body.data };
}
