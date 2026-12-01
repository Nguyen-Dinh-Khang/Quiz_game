/**
 * TÊN FILE: mistake.ts
 * CÔNG DỤNG: Logic thuần cho Mistake Graduation (cập nhật wrongCount, correctStreak, isMastered >= 2)
 *            và tiện ích mã hóa/giải mã khóa câu hỏi cho phiên trộn đa bộ đề (`deckId: "mixed"`).
 * PHẠM VI DÙNG: Storage (dexie.repository.ts), hooks (useStudySession, useMistakes).
 */
import {
  buildMistakeId,
  DEFAULT_EASE_FACTOR,
  MISTAKE_GRADUATION_STREAK,
  type Mistake,
} from "@/types/mistake";

export const MIXED_DECK_ID = "mixed";
const MIXED_KEY_SEPARATOR = "::";

/**
 * Tính trạng thái tiếp theo của bản ghi Mistake sau 1 lần trả lời (thuần, không mutate).
 * @param existing Bản ghi câu sai hiện có (hoặc null nếu câu chưa từng sai).
 * @param deckId Mã bộ đề gốc của câu hỏi.
 * @param questionId Mã câu hỏi.
 * @param isCorrect true nếu người dùng vừa trả lời đúng.
 * @param now Mốc thời gian ISO hiện tại.
 * @returns Bản ghi Mistake mới cần lưu, hoặc null nếu câu chưa từng sai và vừa làm đúng.
 */
export function applyMistakeOutcome(
  existing: Mistake | null,
  deckId: string,
  questionId: string,
  isCorrect: boolean,
  now: string,
): Mistake | null {
  if (!existing) {
    if (isCorrect) return null;
    return {
      id: buildMistakeId(deckId, questionId),
      deckId,
      questionId,
      wrongCount: 1,
      correctStreak: 0,
      isMastered: false,
      nextReviewAt: null,
      easeFactor: DEFAULT_EASE_FACTOR,
      intervalDays: 0,
      lastWrongAt: now,
      updatedAt: now,
      deletedAt: null,
    };
  }

  if (!isCorrect) {
    return {
      ...existing,
      wrongCount: existing.wrongCount + 1,
      correctStreak: 0,
      isMastered: false,
      lastWrongAt: now,
      updatedAt: now,
      deletedAt: null,
    };
  }

  const nextStreak = existing.correctStreak + 1;
  return {
    ...existing,
    correctStreak: nextStreak,
    isMastered: existing.isMastered || nextStreak >= MISTAKE_GRADUATION_STREAK,
    updatedAt: now,
    deletedAt: null,
  };
}

/** Mã hóa cặp (deckId, questionId) thành chuỗi duy nhất cho phiên mistake_blitz đa bộ đề. */
export function encodeMixedQuestionKey(deckId: string, questionId: string): string {
  return `${deckId}${MIXED_KEY_SEPARATOR}${questionId}`;
}

/** Giải mã khóa câu hỏi trong phiên đa bộ đề; trả null nếu không phải khóa hỗn hợp. */
export function decodeMixedQuestionKey(key: string): { deckId: string; questionId: string } | null {
  const idx = key.indexOf(MIXED_KEY_SEPARATOR);
  if (idx <= 0 || idx === key.length - MIXED_KEY_SEPARATOR.length) return null;
  return {
    deckId: key.slice(0, idx),
    questionId: key.slice(idx + MIXED_KEY_SEPARATOR.length),
  };
}
