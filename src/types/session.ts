/**
 * TÊN FILE: session.ts
 * CÔNG DỤNG: Định nghĩa kiểu dữ liệu phiên học (collection `studySessions`): chế độ, trạng thái,
 *            bản ghi trả lời từng câu (AnswerRecord) và thống kê tổng kết (SessionSummary).
 * PHẠM VI DÙNG: Engine session/report, Storage repository, trang /session/[id] và /report.
 */
import type { AnswerValue } from "./question";
import type { SyncStatus } from "./deck";

export const STUDY_MODES = ["practice", "exam", "mistake_blitz", "srs"] as const;
export type StudyMode = (typeof STUDY_MODES)[number];

export type SessionStatus = "in_progress" | "completed";

export type Confidence = "sure" | "unsure" | "guess" | null;

/** Kết quả trả lời của 1 câu trong phiên. `answeredAt !== null` nghĩa là đã chốt/kiểm tra đáp án. */
export interface AnswerRecord {
  questionId: string;
  userAnswer: AnswerValue;
  isCorrect: boolean;
  score: number;
  timeSpentMs: number;
  confidence: Confidence;
  isFlagged: boolean;
  answeredAt: string | null;
}

export interface SessionSummary {
  totalQuestions: number;
  correctCount: number;
  /** Tỉ lệ câu đúng 0..1 */
  accuracy: number;
  /** Tổng điểm (tính cả điểm từng phần) */
  totalScore: number;
  totalTimeMs: number;
  avgTimeMs: number;
}

/** Bản ghi collection `studySessions`. */
export interface StudySession {
  id: string;
  deckId: string;
  /** Mã phiên gốc nếu đây là phiên "Làm lại câu sai"; null hoặc undefined nếu là phiên chính thức. */
  parentSessionId?: string | null;
  mode: StudyMode;
  status: SessionStatus;
  questionOrder: string[];
  answers: AnswerRecord[];
  summary: SessionSummary | null;
  startedAt: string;
  completedAt: string | null;
  updatedAt: string;
  deletedAt: string | null;
}

export interface LocalStudySession extends StudySession {
  syncStatus: SyncStatus;
}
