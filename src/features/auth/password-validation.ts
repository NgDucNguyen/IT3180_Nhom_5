import { AuthError } from "./errors";

export async function readPasswordChange(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new AuthError("VALIDATION_ERROR", "Nội dung JSON không hợp lệ.", 400);
  }

  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new AuthError("VALIDATION_ERROR", "Dữ liệu đổi mật khẩu không hợp lệ.", 400);
  }

  const { currentPassword, newPassword, confirmPassword } = body as Record<string, unknown>;
  if (typeof currentPassword !== "string" || !currentPassword || Buffer.byteLength(currentPassword, "utf8") > 72) {
    throw new AuthError("VALIDATION_ERROR", "Vui lòng nhập mật khẩu hiện tại hợp lệ.", 400);
  }
  if (typeof newPassword !== "string" || Buffer.byteLength(newPassword, "utf8") > 72 || [...newPassword].length < 8) {
    throw new AuthError("VALIDATION_ERROR", "Mật khẩu mới cần ít nhất 8 ký tự và tối đa 72 byte UTF-8.", 400);
  }
  if (newPassword === currentPassword) {
    throw new AuthError("VALIDATION_ERROR", "Mật khẩu mới phải khác mật khẩu hiện tại.", 400);
  }
  if (confirmPassword !== newPassword) {
    throw new AuthError("VALIDATION_ERROR", "Xác nhận mật khẩu mới không khớp.", 400);
  }

  return { currentPassword, newPassword };
}
