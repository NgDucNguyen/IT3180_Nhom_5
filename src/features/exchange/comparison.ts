const SPEC_LABELS: Record<string, string> = {
  ram: "RAM", storage: "Bộ nhớ", cpu: "Bộ xử lý", processor: "Bộ xử lý",
  screen: "Màn hình", display: "Màn hình", battery: "Pin", camera: "Camera",
  gpu: "Đồ họa", os: "Hệ điều hành", warranty: "Bảo hành", color: "Màu sắc",
};

/** Chỉ đọc thuộc tính riêng và giá trị đơn giản; dữ liệu JSON lỗi không làm hỏng thẻ. */
export function parseExchangeSpecs(json: string | null | undefined): Record<string, string> {
  const result: Record<string, string> = Object.create(null);
  if (!json || json.length > 16_384) return result;
  try {
    const parsed: unknown = JSON.parse(json);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return result;
    for (const key of Object.keys(parsed).slice(0, 25)) {
      if (!Object.hasOwn(parsed, key) || !key.trim() || key.length > 60
        || ["__proto__", "constructor", "prototype"].includes(key) || /[\p{Cc}\p{Cf}]/u.test(key)) continue;
      const value: unknown = (parsed as Record<string, unknown>)[key];
      if (typeof value === "string" && value.trim()) result[key] = value.trim().slice(0, 180);
      else if (typeof value === "number" && Number.isFinite(value)) result[key] = String(value);
      else if (typeof value === "boolean") result[key] = value ? "Có" : "Không";
    }
  } catch { /* Không có thông số hợp lệ thì chỉ hiển thị giá và tình trạng. */ }
  return result;
}

export function exchangeSpecLabel(key: string): string {
  const normalized = key.toLowerCase();
  return Object.hasOwn(SPEC_LABELS, normalized) ? SPEC_LABELS[normalized] : key.replaceAll("_", " ");
}
