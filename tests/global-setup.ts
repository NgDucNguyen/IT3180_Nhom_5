import { execFileSync } from "node:child_process";
import path from "node:path";

const DEFAULT_TEST_DB_URL =
  "file:./test.db?connection_limit=1&pool_timeout=10";

/**
 * Global setup cho Vitest: đồng bộ schema và seed dữ liệu nền vào `prisma/test.db`
 * để toàn bộ bài kiểm thử không ghi đè hay làm bẩn `prisma/dev.db`.
 */
export default function setup(): void {
  const testDbUrl = process.env.TEST_DATABASE_URL || DEFAULT_TEST_DB_URL;
  process.env.DATABASE_URL = testDbUrl;

  const cwd = process.cwd();
  const prismaCli = path.resolve(cwd, "node_modules/prisma/build/index.js");
  const tsxCli = path.resolve(cwd, "node_modules/tsx/dist/cli.mjs");
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    DATABASE_URL: testDbUrl,
  };

  execFileSync(
    process.execPath,
    [prismaCli, "db", "push", "--skip-generate", "--accept-data-loss"],
    { cwd, env, stdio: "inherit" },
  );

  execFileSync(process.execPath, [tsxCli, "prisma/seed.ts"], {
    cwd,
    env,
    stdio: "inherit",
  });
}
