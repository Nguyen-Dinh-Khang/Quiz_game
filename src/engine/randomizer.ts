/**
 * TÊN FILE: randomizer.ts
 * CÔNG DỤNG: Thuật toán xáo trộn Fisher-Yates (không mutate mảng gốc) và bộ sinh số ngẫu nhiên có seed
 *            để thứ tự đáp án trong 1 phiên luôn ổn định khi tải lại trang.
 * PHẠM VI DÙNG: Xáo câu hỏi khi tạo phiên, xáo đáp án single/multi choice, xáo danh sách câu sai.
 */

export type RandomFn = () => number;

/**
 * Xáo trộn mảng bằng Fisher-Yates.
 * @param items Mảng nguồn (không bị thay đổi).
 * @param rng Hàm sinh số trong [0, 1), mặc định Math.random.
 * @returns Mảng mới đã xáo trộn.
 */
export function shuffle<T>(items: readonly T[], rng: RandomFn = Math.random): T[] {
  const result = [...items];
  // Duyệt ngược và hoán đổi với vị trí ngẫu nhiên trong [0, i] => mọi hoán vị đồng xác suất
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Băm chuỗi thành số nguyên 32-bit (thuật toán FNV-1a). */
function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Tạo bộ sinh số giả ngẫu nhiên xác định theo seed (Mulberry32).
 * @param seed Chuỗi seed, ví dụ `${sessionId}:${questionId}`.
 * @returns Hàm trả về số trong [0, 1).
 */
export function createSeededRng(seed: string): RandomFn {
  let state = hashSeed(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Xáo trộn ổn định theo seed (cùng seed => cùng kết quả). */
export function seededShuffle<T>(items: readonly T[], seed: string): T[] {
  return shuffle(items, createSeededRng(seed));
}
