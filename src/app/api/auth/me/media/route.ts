import { randomUUID } from "node:crypto";
import { mkdir, open, unlink } from "node:fs/promises";
import { Prisma } from "@prisma/client";
import { join } from "node:path";
import type { NextRequest } from "next/server";
import { ok } from "@/lib/api-response";
import { PUBLIC_USER_SELECT, requireUser } from "@/lib/auth";
import { USER_STATUS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { AuthError, authErrorResponse } from "@/features/auth/errors";
import { assertSameOrigin } from "@/features/auth/validation";
import { profileMediaAliases, profileMediaUrl } from "@/features/auth/profile-media";

export const runtime = "nodejs";

const MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const EXTENSION_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function detectImageMime(bytes: Buffer): string | undefined {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) return "image/png";
  if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") {
    return "image/webp";
  }
  return undefined;
}

/**
 * POST /api/auth/me/media
 * Tải lên và cập nhật trực tiếp ảnh đại diện (`kind=avatar`) hoặc ảnh bìa (`kind=cover`).
 */
export async function POST(request: NextRequest) {
  let newFilePath: string | undefined;
  try {
    assertSameOrigin(request);
    const user = await requireUser(request);

    const contentType = request.headers.get("content-type") ?? "";
    if (!/^multipart\/form-data\s*;/i.test(contentType)) {
      throw new AuthError("VALIDATION_ERROR", "Vui lòng tải ảnh bằng multipart/form-data.", 400);
    }

    let form: FormData;
    try {
      // Giới hạn cả multipart envelope trước khi formData buffer vào RAM.
      let received = 0;
      const body = request.body?.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controller) {
          received += chunk.byteLength;
          if (received > MAX_PROFILE_IMAGE_BYTES + 64 * 1024) {
            throw new AuthError("VALIDATION_ERROR", "Dữ liệu tải lên vượt giới hạn 5 MB.", 400);
          }
          controller.enqueue(chunk);
        },
      }));
      const limited = new Request(request.url, { method: "POST", headers: request.headers, body,
        duplex: "half" } as RequestInit & { duplex: "half" });
      form = await limited.formData();
    } catch {
      throw new AuthError("VALIDATION_ERROR", "Không thể đọc dữ liệu tệp ảnh.", 400);
    }

    const kind = String(form.get("kind") ?? "").trim();
    if (kind !== "avatar" && kind !== "cover") {
      throw new AuthError("VALIDATION_ERROR", "Loại ảnh phải là avatar hoặc cover.", 400);
    }

    const fileEntry = form.get("file");
    if (!fileEntry || typeof fileEntry === "string") {
      throw new AuthError("VALIDATION_ERROR", "Vui lòng chọn tệp ảnh hợp lệ.", 400);
    }

    if (fileEntry.size === 0 || fileEntry.size > MAX_PROFILE_IMAGE_BYTES) {
      throw new AuthError("VALIDATION_ERROR", "Dung lượng ảnh phải lớn hơn 0 và tối đa 5 MB.", 400);
    }

    const bytes = Buffer.from(await fileEntry.arrayBuffer());
    const mime = detectImageMime(bytes);
    if (!mime || (fileEntry.type && fileEntry.type !== mime)) {
      throw new AuthError("VALIDATION_ERROR", "Chỉ chấp nhận ảnh định dạng JPG, PNG hoặc WebP.", 400);
    }

    const ext = EXTENSION_BY_MIME[mime];
    const filename = `${kind}-${randomUUID()}.${ext}`;
    const directory = join(/*turbopackIgnore: true*/ process.cwd(), "public", "uploads", "profiles");
    await mkdir(directory, { recursive: true });
    const filePath = join(/*turbopackIgnore: true*/ directory, filename);
    const handle = await open(filePath, "wx");
    newFilePath = filePath;
    try {
      await handle.writeFile(bytes);
    } finally {
      await handle.close();
    }

    const publicUrl = profileMediaUrl(filename);
    const updated = await prisma.user.update({
      where: { id: user.id, status: USER_STATUS.ACTIVE },
      data: kind === "avatar" ? { avatarUrl: publicUrl } : { coverUrl: publicUrl },
      select: PUBLIC_USER_SELECT,
    });

    // DB đã commit: lỗi dọn ảnh cũ không được xóa ảnh mới đang được sử dụng.
    newFilePath = undefined;
    const oldUrl = kind === "avatar" ? user.avatarUrl : user.coverUrl;
    const oldMedia = oldUrl ? profileMediaAliases(oldUrl) : null;
    if (oldMedia) {
      // Cùng một file có thể được tham chiếu qua URL V2 cũ hoặc URL API mới.
      const referenced = await prisma.user.findFirst({
        where: { OR: [{ avatarUrl: { in: oldMedia.urls } }, { coverUrl: { in: oldMedia.urls } }] }, select: { id: true },
      }).catch(() => ({ id: "keep-on-query-error" }));
      if (!referenced) await unlink(join(/*turbopackIgnore: true*/ directory, oldMedia.filename)).catch(() => {});
    }

    const response = ok({ url: publicUrl, user: updated }, 201);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (newFilePath) await unlink(newFilePath).catch(() => {});
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return authErrorResponse(new AuthError("FORBIDDEN", "Tài khoản không còn hoạt động.", 403));
    }
    return authErrorResponse(error);
  }
}
