/**
 * TÊN FILE: srs.ts
 * CÔNG DỤNG: Thuật toán lặp lại ngắt quãng SM-2 (Spaced Repetition) tính easeFactor, intervalDays
 *            và mốc nextReviewAt cho chế độ ôn tập định kỳ & Flashcard.
 * PHẠM VI DÙNG: Tầng Engine, Storage (mistakes) và Daily Review trên Dashboard (/).
 */
import type { FlashcardRating } from "@/types/question";

export const MIN_EASE_FACTOR = 1.3;
const MS_PER_DAY = 86_400_000;

export interface Sm2Input {
  /** Chất lượng ghi nhớ từ 0 (quên hoàn toàn) đến 5 (nhớ hoàn hảo). */
  quality: number;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  now: string;
}

export interface Sm2Result {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: string;
}

/**
 * Tính lịch ôn tập tiếp theo theo công thức SuperMemo-2 (SM-2).
 * @param input Trạng thái hiện tại và mức đánh giá quality (0..5).
 * @returns Trạng thái SM-2 mới kèm thời điểm nhắc ôn nextReviewAt (ISO).
 */
export function calculateSm2(input: Sm2Input): Sm2Result {
  const q = Math.max(0, Math.min(5, Math.round(input.quality)));
  let repetitions = input.repetitions;
  let intervalDays = input.intervalDays;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    repetitions += 1;
    if (repetitions === 1) {
      intervalDays = 1;
    } else if (repetitions === 2) {
      intervalDays = 6;
    } else {
      intervalDays = Math.max(1, Math.round(intervalDays * input.easeFactor));
    }
  }

  // Công thức cập nhật Ease Factor chuẩn SM-2, sàn tối thiểu 1.3
  const nextEase = Math.max(
    MIN_EASE_FACTOR,
    Number((input.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2)),
  );
  const baseMs = Date.parse(input.now);
  const nextReviewAt = new Date((Number.isNaN(baseMs) ? Date.now() : baseMs) + intervalDays * MS_PER_DAY).toISOString();

  return { repetitions, intervalDays, easeFactor: nextEase, nextReviewAt };
}

/** Ánh xạ mức đánh giá Flashcard sang thang điểm 0..5 của SM-2. */
export function mapFlashcardToQuality(rating: FlashcardRating): number {
  const map: Record<FlashcardRating, number> = {
    forgot: 1,
    hard: 3,
    good: 4,
    easy: 5,
  };
  return map[rating];
}

/** Kiểm tra một câu hỏi đã đến hạn ôn tập tại thời điểm `now` chưa. */
export function isDueForReview(nextReviewAt: string | null, now = new Date().toISOString()): boolean {
  if (!nextReviewAt) return true;
  return Date.parse(nextReviewAt) <= Date.parse(now);
}
