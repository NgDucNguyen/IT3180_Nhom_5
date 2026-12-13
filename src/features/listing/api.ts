type ApiResult<T> = { data: T; error?: never } | {
  data?: never;
  error: { code: string; message: string };
};

export async function listingApi<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  let body: ApiResult<T>;
  try {
    response = await fetch(path, { credentials: "same-origin", cache: "no-store", ...init });
    body = await response.json() as ApiResult<T>;
  } catch {
    throw new Error("Không thể kết nối máy chủ. Vui lòng thử lại.");
  }
  if (!response.ok || body.error) {
    throw new Error(body.error?.message ?? "Không thể xử lý yêu cầu. Vui lòng thử lại.");
  }
  return body.data;
}
