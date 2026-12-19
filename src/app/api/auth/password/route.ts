import { compare, hash } from "bcryptjs";
import type { NextRequest } from "next/server";
import { AuthError, authErrorResponse } from "@/features/auth/errors";
import { readPasswordChange } from "@/features/auth/password-validation";
import { assertSameOrigin } from "@/features/auth/validation";
import { ok } from "@/lib/api-response";
import { clearSessionCookie, requireUser } from "@/lib/auth";
import { USER_STATUS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser(request);
    const { currentPassword, newPassword } = await readPasswordChange(request);
    const account = await prisma.user.findUnique({
      where: { id: user.id, status: USER_STATUS.ACTIVE },
      select: { passwordHash: true },
    });

    if (!account) {
      throw new AuthError("FORBIDDEN", "Tài khoản không còn hoạt động.", 403);
    }
    if (!(await compare(currentPassword, account.passwordHash))) {
      throw new AuthError("UNAUTHENTICATED", "Mật khẩu hiện tại không đúng.", 401);
    }

    // Chỉ ghi nếu tài khoản còn hoạt động và hash vẫn là giá trị vừa xác minh.
    const { count } = await prisma.user.updateMany({
      where: { id: user.id, status: USER_STATUS.ACTIVE, passwordHash: account.passwordHash },
      data: { passwordHash: await hash(newPassword, 10), tokenVersion: { increment: 1 } },
    });
    if (count === 0) {
      throw new AuthError("CONFLICT", "Tài khoản vừa thay đổi. Vui lòng tải lại trang và thử lại.", 409);
    }

    const response = ok({ reloginRequired: true });
    clearSessionCookie(response);
    return response;
  } catch (error) {
    return authErrorResponse(error);
  }
}
