import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { AuthError, authErrorResponse } from "@/features/auth/errors";
import { PROFILE_MEDIA_FILENAME } from "@/features/auth/profile-media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

function notFound() {
  return authErrorResponse(new AuthError("NOT_FOUND", "Không tìm thấy ảnh hồ sơ.", 404));
}

/** Ảnh hồ sơ công khai: đọc file tại thời điểm GET, kể cả file tạo sau next start. */
export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params;
  const match = PROFILE_MEDIA_FILENAME.exec(filename);
  if (!match) return notFound();

  try {
    const directory = join(/*turbopackIgnore: true*/ process.cwd(), "public", "uploads", "profiles");
    const bytes = await readFile(join(/*turbopackIgnore: true*/ directory, filename));
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": MIME_BY_EXTENSION[match[1]],
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch (error) {
    if (error instanceof Error && "code" in error && (error.code === "ENOENT" || error.code === "EISDIR")) {
      return notFound();
    }
    return authErrorResponse(error);
  }
}
