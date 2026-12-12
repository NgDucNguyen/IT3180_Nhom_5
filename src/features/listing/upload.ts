import { randomUUID } from "node:crypto";
import { mkdir, open, unlink } from "node:fs/promises";
import { join } from "node:path";
import { LISTING_UPLOAD_CONFIG } from "@/lib/constants";
import { ListingError } from "./errors";

const { MAX_FILES, MAX_FILE_SIZE_BYTES, ALLOWED_IMAGE_MIMES, PUBLIC_DIR_RELATIVE, PUBLIC_URL_PREFIX } =
  LISTING_UPLOAD_CONFIG;
const MAX_MULTIPART_BYTES = MAX_FILES * MAX_FILE_SIZE_BYTES + 64 * 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

type ImageMime = (typeof ALLOWED_IMAGE_MIMES)[number];

const EXTENSION_BY_MIME: Record<ImageMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function invalidUpload(message: string): never {
  throw new ListingError("VALIDATION_ERROR", message, 400);
}

function detectMime(bytes: Buffer): ImageMime | undefined {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) return "image/png";
  if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") {
    return "image/webp";
  }
}

export async function readUploadFiles(request: Request): Promise<File[]> {
  const contentType = request.headers.get("content-type");
  if (!contentType || !/^multipart\/form-data\s*;/i.test(contentType) || !request.body) {
    invalidUpload("Vui lòng gửi ảnh dưới dạng multipart/form-data.");
  }

  // Giới hạn số byte trước khi bộ phân tích multipart đọc hết nội dung vào bộ nhớ.
  let size = 0;
  const boundedBody = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      size += chunk.byteLength;
      if (size > MAX_MULTIPART_BYTES) invalidUpload("Lô ảnh vượt dung lượng cho phép.");
      controller.enqueue(chunk);
    },
  }));

  let form: FormData;
  try {
    form = await new Response(boundedBody, { headers: { "Content-Type": contentType } }).formData();
  } catch (error) {
    if (error instanceof ListingError) throw error;
    invalidUpload("Dữ liệu multipart không hợp lệ hoặc vượt dung lượng cho phép.");
  }

  const files: File[] = [];
  for (const [field, entry] of form) {
    if (field !== "file" && field !== "files") continue;
    if (typeof entry === "string") invalidUpload("Trường file hoặc files phải chứa tệp ảnh.");
    files.push(entry);
  }
  if (files.length === 0 || files.length > MAX_FILES) {
    invalidUpload(`Mỗi lần chỉ được tải từ 1 đến ${MAX_FILES} ảnh.`);
  }
  return files;
}

export async function saveListingImages(files: File[]): Promise<string[]> {
  const images = await Promise.all(files.map(async (file) => {
    if (file.size === 0 || file.size > MAX_FILE_SIZE_BYTES) {
      invalidUpload(`Mỗi ảnh phải có dung lượng lớn hơn 0 và tối đa ${MAX_FILE_SIZE_BYTES / 1024 ** 2} MB.`);
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    const mime = detectMime(bytes);
    if (!mime || file.type !== mime) invalidUpload("Chỉ chấp nhận ảnh JPG, PNG hoặc WebP đúng định dạng.");
    return { bytes, filename: `${randomUUID()}.${EXTENSION_BY_MIME[mime]}` };
  }));

  const directory = join(process.cwd(), PUBLIC_DIR_RELATIVE);
  await mkdir(directory, { recursive: true });
  const createdPaths: string[] = [];
  try {
    // Tên lưu lấy từ UUID và định dạng đã kiểm tra, không dùng tên tệp từ client.
    for (const { bytes, filename } of images) {
      const path = join(directory, filename);
      const handle = await open(path, "wx");
      createdPaths.push(path);
      try {
        await handle.writeFile(bytes);
      } finally {
        await handle.close();
      }
    }
  } catch (error) {
    await Promise.allSettled(createdPaths.map((path) => unlink(path)));
    throw error;
  }
  return images.map(({ filename }) => `${PUBLIC_URL_PREFIX}${filename}`);
}
