/**
 * TÊN FILE: text.ts
 * CÔNG DỤNG: Tiện ích chuẩn hóa chuỗi dùng khi chấm điểm câu tự điền (trim, gộp khoảng trắng, Unicode NFC,
 *            tùy chọn phân biệt hoa thường).
 * PHẠM VI DÙNG: Tầng Engine (các plugin fill_blank, short_answer...).
 */

/**
 * Chuẩn hóa chuỗi để so sánh đáp án.
 * @param value Chuỗi người dùng nhập hoặc đáp án chuẩn.
 * @param caseSensitive true nếu cần phân biệt hoa thường.
 * @returns Chuỗi đã chuẩn hóa.
 */
export function normalizeText(value: string, caseSensitive = false): string {
  // NFC để "Hà Nội" gõ bằng bộ gõ tổ hợp và dựng sẵn được coi là giống nhau
  const collapsed = value.normalize("NFC").trim().replace(/\s+/g, " ");
  return caseSensitive ? collapsed : collapsed.toLocaleLowerCase("vi");
}

/** Kiểm tra value là object dạng Record<string, string>. */
export function isStringRecord(value: unknown): value is Record<string, string> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return Object.values(value).every((v) => typeof v === "string");
}

/** Kiểm tra value là mảng chuỗi. */
export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === "string");
}
