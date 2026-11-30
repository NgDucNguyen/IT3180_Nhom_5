#!/usr/bin/env node
/**
 * Script tự động quét toàn bộ specs/<feature>/spec.md để:
 *  1. Kiểm tra tính toàn vẹn của cây phân cấp F -> UC -> US -> AC -> TC
 *  2. Sinh bảng truy vết tổng hợp tại specs/traceability-matrix.md
 *  3. Hỗ trợ truy xuất nhanh danh sách theo bộ lọc:
 *       node scripts/trace-specs.mjs --feature F01
 *       node scripts/trace-specs.mjs --uc UC-F03-01
 *       node scripts/trace-specs.mjs --us US-F06-01-01
 *       node scripts/trace-specs.mjs --ac AC-F01-01-01-01
 *       node scripts/trace-specs.mjs --tc TC-F02-01-01-01-1
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SPECS_DIR = path.join(ROOT, "specs");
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

function parseSpecFile(filePath) {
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
    // Header: # Feature Specification: F01 — ...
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

    // Use Case: ### UC-F01-01: ...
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

    // User Story: #### US-F01-01-01: ...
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

    // Acceptance Criteria: - **AC-F01-01-01-01**: ...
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

    // Test Case row: | `TC-F01-01-01-01-1` | `AC-F01-01-01-01` | Loại | Kịch bản | Kết quả | `tests/...` | Trạng thái |
    const tcMatch = line.match(
      /^\|\s*`(TC-F\d{2}-\d{2}-\d{2}-\d{2}-\d+)`\s*\|\s*`(AC-F\d{2}-\d{2}-\d{2}-\d{2})`\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|\s*`([^`]+)`\s*\|\s*([^|]+)\|$/
    );
    if (tcMatch) {
      const acId = tcMatch[2];
      const acObj = feature.acs.find((a) => a.id === acId);
      feature.tcs.push({
        id: tcMatch[1],
        acId,
        usId: acObj ? acObj.usId : currentUs ? currentUs.id : "",
        ucId: acObj ? acObj.ucId : currentUc ? currentUc.id : "",
        featureId: feature.id,
        type: tcMatch[3].trim(),
        scenario: tcMatch[4].trim(),
        expected: tcMatch[5].trim(),
        testFile: tcMatch[6].trim(),
        status: tcMatch[7].trim(),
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
  const coveredAc = totalAc - missingAcs.length;
  const coveragePct = totalAc === 0 ? 100 : Math.round((coveredAc / totalAc) * 100);

  const lines = [
    "# Traceability Matrix — ElectroSwap C2C (IT3180 Nhóm 5)",
    "",
    "> File này được sinh tự động bằng `node scripts/trace-specs.mjs`. Không sửa tay — hãy cập nhật trong từng `specs/0xx-<slug>/spec.md` rồi chạy lại script.",
    "",
    "## 1. Tổng quan độ phủ Spec → Test",
    "",
    `| Chỉ số | Giá trị |`,
    `|---|---|`,
    `| Tổng số Chức năng (Feature) | **${features.length}** |`,
    `| Tổng số Use Case (UC) | **${totalUc}** |`,
    `| Tổng số User Story (US) | **${totalUs}** |`,
    `| Tổng số Acceptance Criteria (AC) | **${totalAc}** |`,
    `| Tổng số Test Case (TC) | **${totalTc}** |`,
    `| Độ phủ AC → TC | **${coveredAc}/${totalAc} (${coveragePct}%)** |`,
    "",
    "## 2. Thống kê theo từng Chức năng",
    "",
    "| Feature | Tên chức năng | Owner | UC | US | AC | TC | Spec |",
    "|---|---|---|---:|---:|---:|---:|---|",
  ];

  for (const f of features) {
    lines.push(
      `| \`${f.id}\` | ${f.title} | ${f.owner} | ${f.ucs.length} | ${f.uss.length} | ${f.acs.length} | ${f.tcs.length} | [${path.basename(path.dirname(f.file))}/spec.md](${path.basename(path.dirname(f.file))}/spec.md) |`
    );
  }

  lines.push(
    "",
    "## 3. Danh sách truy vết chi tiết (F → UC → US → AC → TC)",
    "",
    "| Feature | UC | US | AC | TC | Loại | Kịch bản kiểm thử | File Test | Trạng thái |",
    "|---|---|---|---|---|---|---|---|---|"
  );

  for (const f of features) {
    for (const tc of f.tcs) {
      lines.push(
        `| \`${tc.featureId}\` | \`${tc.ucId}\` | \`${tc.usId}\` | \`${tc.acId}\` | \`${tc.id}\` | ${tc.type} | ${tc.scenario} | \`${tc.testFile}\` | ${tc.status} |`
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
  const features = specFiles.map(parseSpecFile);

  const allTcs = features.flatMap((f) => f.tcs);
  const allAcs = features.flatMap((f) => f.acs);
  const coveredAcIds = new Set(allTcs.map((tc) => tc.acId));
  const missingAcs = allAcs.filter((ac) => !coveredAcIds.has(ac.id));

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
      process.stdout.write(
        `- ${tc.id} | ${tc.acId} | ${tc.usId} | ${tc.ucId} | [${tc.status}] ${tc.scenario} (${tc.testFile})\n`
      );
    }
    return;
  }

  const md = buildMatrixMarkdown(features, missingAcs);
  fs.writeFileSync(OUTPUT_FILE, md, "utf8");

  process.stdout.write(
    `Đã cập nhật specs/traceability-matrix.md: ${features.length} Features, ${allAcs.length} AC, ${allTcs.length} TC (AC thiếu TC: ${missingAcs.length}).\n`
  );

  if (missingAcs.length > 0) {
    process.exitCode = 1;
  }
}

main();
