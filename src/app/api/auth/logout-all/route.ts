import type { NextRequest } from "next/server";
import { AuthError, authErrorResponse } from "@/features/auth/errors";
import { assertSameOrigin } from "@/features/auth/validation";
import { ok } from "@/lib/api-response";
import { clearSessionCookie, requireUser } from "@/lib/auth";
import { USER_STATUS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser(request);
    const result = await prisma.user.updateMany({
      where: { id: user.id, status: USER_STATUS.ACTIVE }, data: { tokenVersion: { increment: 1 } },
    });
    if (result.count !== 1) throw new AuthError("FORBIDDEN", "Tài khoản không còn hoạt động.", 403);
    const response = ok({ reloginRequired: true });
    clearSessionCookie(response);
    return response;
  } catch (error) { return authErrorResponse(error); }
}
