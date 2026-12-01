/**
 * TÊN FILE: mistake.ts
 * CÔNG DỤNG: Định nghĩa kiểu dữ liệu cho sổ tay câu sai & lịch ôn SRS (collection `mistakes`),
 *            kèm hằng số ngưỡng tốt nghiệp MISTAKE_GRADUATION_STREAK = 2.
 * PHẠM VI DÙNG: Engine (mistake.ts, srs.ts), Storage (dexie.repository.ts) và trang /mistakes.
 */
import type { SyncStatus } from "./deck";

/** Số lần trả lời đúng liên tiếp để một câu sai chính thức "tốt nghiệp" (isMastered = true). */
export const MISTAKE_GRADUATION_STREAK = 2;

export const DEFAULT_EASE_FACTOR = 2.5;

/** Tạo khóa tổ hợp xác định cho bảng mistakes, tránh trùng bản ghi cho cùng 1 câu hỏi. */
export function buildMistakeId(deckId: string, questionId: string): string {
  return `${deckId}_${questionId}`;
}

/** Bản ghi collection `mistakes` (dùng chung IndexedDB & MongoDB). */
export interface Mistake {
  id: string;
  deckId: string;
  questionId: string;
  wrongCount: number;
  correctStreak: number;
  isMastered: boolean;
  nextReviewAt: string | null;
  easeFactor: number;
  intervalDays: number;
  lastWrongAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface LocalMistake extends Mistake {
  syncStatus: SyncStatus;
}
