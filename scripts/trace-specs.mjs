#!/usr/bin/env node
/**
 * Script tự động quét 2 chiều toàn bộ specs/<feature>/spec.md và tests/*.test.ts để:
 *  1. Kiểm tra tính toàn vẹn của cây phân cấp F -> UC -> US -> AC -> TC
 *  2. Đối chiếu mã TC trong Spec với code test Vitest thật (kèm file + số dòng)
 *  3. Sinh bảng truy vết tổng hợp tại specs/traceability-matrix.md
 *  4. Hỗ trợ truy xuất nhanh danh sách theo bộ lọc:
 *       node scripts/trace-specs.mjs --feature F02
 *       node scripts/trace-specs.mjs --uc UC-F02-04
 *       node scripts/trace-specs.mjs --us US-F02-04-01
 *       node scripts/trace-specs.mjs --ac AC-F02-04-01-01
 *       node scripts/trace-specs.mjs --tc TC-F02-04-01-01-1
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SPECS_DIR = path.join(ROOT, "specs");
const TESTS_DIR = path.join(ROOT, "tests");
const OUTPUT_FILE = path.join(SPECS_DIR, "traceability-matrix.md");

function parseArgs(argv) {
  const filters = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--") && argv[i + 1]) {
      filters[arg.slice(2)] = argv[i + 1].trim().toUpperCase();
      i++;
    }
  }
  return filters;
}

function getSpecFiles() {
  if (!fs.existsSync(SPECS_DIR)) return [];
  return fs
    .readdirSync(SPECS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => path.join(SPECS_DIR, d.name, "spec.md"))
    .filter((p) => fs.existsSync(p))
    .sort();
}

/** Quét toàn bộ tests/*.test.ts để tìm các mã TC-Fxx-... đã được gắn trong Vitest. */
function scanVitestTcLocations() {
  const map = new Map();
  if (!fs.existsSync(TESTS_DIR)) return map;

  const testFiles = fs
    .readdirSync(TESTS_DIR, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith(".test.ts"))
    .map((d) => path.join(TESTS_DIR, d.name))
    .sort();

  const tcRegex = /TC-F\d{2}-\d{2}-\d{2}-\d{2}-\d+/g;

  for (const filePath of testFiles) {
    const rel = path.relative(ROOT, filePath).replaceAll("\\", "/");
    const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const matches = lines[i].match(tcRegex);
      if (!matches) continue;
      for (const tcId of matches) {
        if (!map.has(tcId)) {
          map.set(tcId, []);
        }
        map.get(tcId).push(`${rel}:${i + 1}`);
      }
    }
  }

  return map;
}

function parseSpecFile(filePath, tcLocations) {
  const relPath = path.relative(ROOT, filePath).replaceAll("\\", "/");
  const content = fs.readFileSync(filePath, "utf8");
  const lines = content.split(/\r?\n/);

  const feature = {
    id: "",
    title: "",
    owner: "",
    status: "",
    file: relPath,
    ucs: [],
    uss: [],
    acs: [],
    tcs: [],
  };

  let currentUc = null;
  let currentUs = null;

  for (const line of lines) {
    const titleMatch = line.match(/^#\s+Feature Specification:\s+(F\d{2})\s+[—-]\s+(.+)$/);
    if (titleMatch) {
      feature.id = titleMatch[1];
      feature.title = titleMatch[2].trim();
      continue;
    }

    const ownerMatch = line.match(/^-\s+\*\*Owner\*\*:\s+(.+)$/);
    if (ownerMatch) {
      feature.owner = ownerMatch[1].trim();
      continue;
    }

    const statusMatch = line.match(/^-\s+\*\*Status\*\*:\s+(.+)$/);
    if (statusMatch) {
      feature.status = statusMatch[1].trim();
      continue;
    }

    const ucMatch = line.match(/^###\s+(UC-F\d{2}-\d{2}):\s+(.+)$/);
    if (ucMatch) {
      currentUc = {
        id: ucMatch[1],
        title: ucMatch[2].trim(),
        featureId: feature.id,
      };
      currentUs = null;
      feature.ucs.push(currentUc);
      continue;
    }

    const usMatch = line.match(/^####\s+(US-F\d{2}-\d{2}-\d{2}):\s+(.+?)(?:\s+\(Priority:.*\))?$/);
    if (usMatch) {
      currentUs = {
        id: usMatch[1],
        title: usMatch[2].trim(),
        ucId: currentUc ? currentUc.id : "",
        featureId: feature.id,
      };
      feature.uss.push(currentUs);
      continue;
    }

    const acMatch = line.match(/^-\s+\*\*(AC-F\d{2}-\d{2}-\d{2}-\d{2})\*\*:\s+(.+)$/);
    if (acMatch) {
      feature.acs.push({
        id: acMatch[1],
        description: acMatch[2].trim(),
        usId: currentUs ? currentUs.id : "",
        ucId: currentUc ? currentUc.id : "",
        featureId: feature.id,
      });
      continue;
    }

    const tcMatch = line.match(
      /^\|\s*`(TC-F\d{2}-\d{2}-\d{2}-\d{2}-\d+)`\s*\|\s*`(AC-F\d{2}-\d{2}-\d{2}-\d{2})`\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|\s*`([^`]+)`\s*\|\s*([^|]+)\|$/
    );
    if (tcMatch) {
      const tcId = tcMatch[1];
      const acId = tcMatch[2];
      const acObj = feature.acs.find((a) => a.id === acId);
      const codeRefs = tcLocations.get(tcId) ?? [];
      feature.tcs.push({
        id: tcId,
        acId,
        usId: acObj ? acObj.usId : currentUs ? currentUs.id : "",
        ucId: acObj ? acObj.ucId : currentUc ? currentUc.id : "",
        featureId: feature.id,
        type: tcMatch[3].trim(),
        scenario: tcMatch[4].trim(),
        expected: tcMatch[5].trim(),
        testFile: tcMatch[6].trim(),
        status: tcMatch[7].trim(),
        codeRefs,
        specFile: relPath,
      });
    }
  }

  return feature;
}

function buildMatrixMarkdown(features, missingAcs) {
  const totalUc = features.reduce((sum, f) => sum + f.ucs.length, 0);
  const totalUs = features.reduce((sum, f) => sum + f.uss.length, 0);
  const totalAc = features.reduce((sum, f) => sum + f.acs.length, 0);
  const totalTc = features.reduce((sum, f) => sum + f.tcs.length, 0);
  const linkedTc = features.reduce(
    (sum, f) => sum + f.tcs.filter((tc) => tc.codeRefs.length > 0).length,
    0
  );
  const coveredAc = totalAc - missingAcs.length;
  const coveragePct = totalAc === 0 ? 100 : Math.round((coveredAc / totalAc) * 100);
  const linkedPct = totalTc === 0 ? 100 : Math.round((linkedTc / totalTc) * 100);

  const lines = [
    "# Traceability Matrix — ElectroSwap C2C (IT3180 Nhóm 5)",
    "",
    "> File này được sinh tự động bằng `node scripts/trace-specs.mjs` (quét 2 chiều `specs/*/spec.md` ↔ `tests/*.test.ts`). Không sửa tay — hãy cập nhật trong từng `spec.md` và file test rồi chạy lại script.",
    "",
    "## 1. Tổng quan độ phủ Spec → Test",
    "",
    "| Chỉ số | Giá trị |",
    "|---|---|",
    `| Tổng số Chức năng (Feature) | **${features.length}** |`,
    `| Tổng số Use Case (UC) | **${totalUc}** |`,
    `| Tổng số User Story (US) | **${totalUs}** |`,
    `| Tổng số Acceptance Criteria (AC) | **${totalAc}** |`,
    `| Tổng số Test Case (TC) | **${totalTc}** |`,
    `| Độ phủ AC → TC trong Spec | **${coveredAc}/${totalAc} (${coveragePct}%)** |`,
    `| Mã TC đã gắn trực tiếp trong Vitest | **${linkedTc}/${totalTc} (${linkedPct}%)** |`,
    "",
    "## 2. Thống kê theo từng Chức năng",
    "",
    "| Feature | Tên chức năng | Owner | UC | US | AC | TC | TC gắn Vitest | Spec |",
    "|---|---|---|---:|---:|---:|---:|---:|---|",
  ];

  for (const f of features) {
    const fLinked = f.tcs.filter((tc) => tc.codeRefs.length > 0).length;
    lines.push(
      `| \`${f.id}\` | ${f.title} | ${f.owner} | ${f.ucs.length} | ${f.uss.length} | ${f.acs.length} | ${f.tcs.length} | ${fLinked}/${f.tcs.length} | [${path.basename(path.dirname(f.file))}/spec.md](${path.basename(path.dirname(f.file))}/spec.md) |`
    );
  }

  lines.push(
    "",
    "## 3. Danh sách truy vết chi tiết (F → UC → US → AC → TC ↔ Vitest)",
    "",
    "| Feature | UC | US | AC | TC | Loại | Kịch bản kiểm thử | File Test | Vị trí trong Vitest | Trạng thái |",
    "|---|---|---|---|---|---|---|---|---|---|"
  );

  for (const f of features) {
    for (const tc of f.tcs) {
      const refCell =
        tc.codeRefs.length > 0 ? `\`${tc.codeRefs[0]}\`` : "*(chưa gắn ID)*";
      lines.push(
        `| \`${tc.featureId}\` | \`${tc.ucId}\` | \`${tc.usId}\` | \`${tc.acId}\` | \`${tc.id}\` | ${tc.type} | ${tc.scenario} | \`${tc.testFile}\` | ${refCell} | ${tc.status} |`
      );
    }
  }

  if (missingAcs.length > 0) {
    lines.push(
      "",
      "## 4. Cảnh báo AC chưa có TC",
      "",
      ...missingAcs.map((ac) => `- \`${ac.id}\` (${ac.featureId} / ${ac.usId}): ${ac.description}`)
    );
  }

  lines.push("");
  return lines.join("\n");
}

function main() {
  const filters = parseArgs(process.argv.slice(2));
  const specFiles = getSpecFiles();
  const tcLocations = scanVitestTcLocations();
  const features = specFiles.map((filePath) => parseSpecFile(filePath, tcLocations));

  const allTcs = features.flatMap((f) => f.tcs);
  const allAcs = features.flatMap((f) => f.acs);
  const coveredAcIds = new Set(allTcs.map((tc) => tc.acId));
  const missingAcs = allAcs.filter((ac) => !coveredAcIds.has(ac.id));
  const linkedCount = allTcs.filter((tc) => tc.codeRefs.length > 0).length;

  const hasFilter = Object.keys(filters).length > 0;
  if (hasFilter) {
    const matched = allTcs.filter((tc) => {
      if (filters.feature && tc.featureId !== filters.feature) return false;
      if (filters.uc && tc.ucId !== filters.uc) return false;
      if (filters.us && tc.usId !== filters.us) return false;
      if (filters.ac && tc.acId !== filters.ac) return false;
      if (filters.tc && tc.id !== filters.tc) return false;
      return true;
    });

    process.stdout.write(`Kết quả truy xuất (${matched.length} TC):\n`);
    for (const tc of matched) {
      const refText =
        tc.codeRefs.length > 0 ? `Linked: ${tc.codeRefs[0]}` : "Unlinked";
      process.stdout.write(
        `- ${tc.id} | ${tc.acId} | ${tc.usId} | ${tc.ucId} | [${tc.status} | ${refText}] ${tc.scenario}\n`
      );
    }
    return;
  }

  const md = buildMatrixMarkdown(features, missingAcs);
  fs.writeFileSync(OUTPUT_FILE, md, "utf8");

  process.stdout.write(
    `Đã cập nhật specs/traceability-matrix.md: ${features.length} Features, ${allAcs.length} AC, ${allTcs.length} TC (AC thiếu TC: ${missingAcs.length}, TC đã gắn trong Vitest: ${linkedCount}/${allTcs.length}).\n`
  );

  if (missingAcs.length > 0) {
    process.exitCode = 1;
  }
}

main();
