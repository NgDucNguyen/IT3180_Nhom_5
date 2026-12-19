import { compare, hashSync } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ok } from "@/lib/api-response";
import { USER_STATUS } from "@/lib/constants";
import { createSessionToken, PUBLIC_USER_SELECT, setSessionCookie } from "@/lib/auth";
import { AuthError, authErrorResponse } from "@/features/auth/errors";
import { assertSameOrigin, readAuthInput } from "@/features/auth/validation";
import { checkAuthRateLimit } from "@/features/auth/rate-limit";

// Tạo một lần khi nạp module, cùng cost với mật khẩu tài khoản thật.
const DUMMY_BCRYPT_HASH = hashSync("elade-dummy-account-not-for-login", 10);

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { email, password } = await readAuthInput(request);
    const resetLimit = checkAuthRateLimit(request, email, "login");
    const account = await prisma.user.findUnique({
      where: { email }, select: { ...PUBLIC_USER_SELECT, passwordHash: true, tokenVersion: true },
    });
    const passwordMatches = await compare(password, account?.passwordHash ?? DUMMY_BCRYPT_HASH);
    if (!account || !passwordMatches) {
      throw new AuthError("UNAUTHENTICATED", "Email hoặc mật khẩu không đúng.", 401);
    }
    if (account.status !== USER_STATUS.ACTIVE) {
      throw new AuthError("FORBIDDEN", "Tài khoản đã bị khóa.", 403);
    }
    const { passwordHash: omitted, tokenVersion, ...user } = account;
    void omitted;
    const response = ok(user);
    resetLimit();
    setSessionCookie(response, createSessionToken(user.id, tokenVersion));
    return response;
  } catch (error) {
    return authErrorResponse(error);
  }
}
