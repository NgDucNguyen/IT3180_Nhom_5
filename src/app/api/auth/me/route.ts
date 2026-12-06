import type { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { ok } from "@/lib/api-response";
import { PUBLIC_USER_SELECT, requireUser } from "@/lib/auth";
import { USER_STATUS } from "@/lib/constants";
import { AuthError, authErrorResponse } from "@/features/auth/errors";
import { assertSameOrigin } from "@/features/auth/validation";
import { readProfileUpdate } from "@/features/auth/profile-validation";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const response = ok(await requireUser(request));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return authErrorResponse(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser(request);
    const data = await readProfileUpdate(request);
    // Ràng buộc trạng thái tại bước ghi để chặn hồ sơ bị khóa sau khi đọc phiên.
    const updated = await prisma.user.update({
      where: { id: user.id, status: USER_STATUS.ACTIVE },
      data,
      select: PUBLIC_USER_SELECT,
    });
    const response = ok(updated);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return authErrorResponse(new AuthError("FORBIDDEN", "Tài khoản không còn hoạt động.", 403));
    }
    return authErrorResponse(error);
  }
}
