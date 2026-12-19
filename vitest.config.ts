import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Cấu hình Vitest cho toàn dự án.
 * Test đặt trong /tests, đặt tên: <module>.test.ts
 *
 * Chạy: npm test  |  npm run check (typecheck + test)
 *
 * Lưu ý: Next.js tự nạp `.env` khi chạy app, nhưng Vitest thì không.
 * Test luôn chạy trên `prisma/test.db` (tách biệt hoàn toàn khỏi `prisma/dev.db`).
 */

const DEFAULT_TEST_DB_URL =
  "file:./test.db?connection_limit=1&pool_timeout=10";

// Nạp .env (Node >= 20.12). Bỏ qua nếu file không tồn tại.
try {
  process.loadEnvFile(".env");
} catch {
  // Không có .env (ví dụ trên CI) -> dùng biến môi trường sẵn có
}

// Cô lập hoàn toàn DB kiểm thử khỏi prisma/dev.db
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL || DEFAULT_TEST_DB_URL;

// Đảm bảo có JWT_SECRET hợp lệ khi chạy trên môi trường sạch (CI)
if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32) {
  process.env.JWT_SECRET = "vitest-isolated-test-secret-key-at-least-32-bytes";
}

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: ["./tests/global-setup.ts"],
    // Các file test dùng chung prisma/test.db -> chạy tuần tự để tránh khóa SQLite
    fileParallelism: false,
  },
});
