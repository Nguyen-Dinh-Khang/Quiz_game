/**
 * TÊN FILE: session.ts
 * CÔNG DỤNG: Nghiệp vụ thuần của phiên học: tạo phiên (xáo trộn câu hỏi), ghi & chấm đáp án từng câu,
 *            chốt bài (summary) và tạo phiên "Làm lại câu sai (Random)". Không phụ thuộc React/DB.
 * PHẠM VI DÙNG: hooks/useStudySession, hooks/useSessionReport, hooks/useDecks.
 */
import type { Deck } from "@/types/deck";
import type { AnswerRecord, StudyMode, StudySession } from "@/types/session";
import { gradeQuestion, summarizeAnswers } from "./grader";
import { shuffle, type RandomFn } from "./randomizer";

export interface CreateSessionParams {
  id: string;
  deck: Deck;
  mode: StudyMode;
  now: string;
  /** Mã phiên gốc nếu đây là phiên làm lại câu sai. */
  parentSessionId?: string | null;
  /** Danh sách câu cần làm (mặc định toàn bộ bộ đề). */
  questionIds?: string[];
  /** Có xáo trộn câu hỏi không (mặc định theo deck.shuffleQuestions). */
  shuffle?: boolean;
  rng?: RandomFn;
}

function emptyAnswer(questionId: string): AnswerRecord {
  return {
    questionId,
    userAnswer: null,
    isCorrect: false,
    score: 0,
    timeSpentMs: 0,
    confidence: null,
    isFlagged: false,
    answeredAt: null,
  };
}

/**
 * Tạo phiên học mới.
 * @param params Thông tin phiên (id, deck, mode, now, questionIds?, shuffle?, rng?).
 * @returns StudySession trạng thái in_progress với answers rỗng cho từng câu.
 * @throws Error nếu không còn câu hỏi hợp lệ.
 */
export function createStudySession(params: CreateSessionParams): StudySession {
  const deckIds = new Set(params.deck.questions.map((q) => q.id));
  const requested = params.questionIds ?? params.deck.questions.map((q) => q.id);
  const valid = requested.filter((id) => deckIds.has(id));
  if (valid.length === 0) throw new Error("Phiên học không có câu hỏi hợp lệ");

  const shouldShuffle = params.shuffle ?? params.deck.shuffleQuestions;
  const questionOrder = shouldShuffle ? shuffle(valid, params.rng) : valid;
  return {
    id: params.id,
    deckId: params.deck.id,
    parentSessionId: params.parentSessionId ?? null,
    mode: params.mode,
    status: "in_progress",
    questionOrder,
    answers: questionOrder.map(emptyAnswer),
    summary: null,
    startedAt: params.now,
    completedAt: null,
    updatedAt: params.now,
    deletedAt: null,
  };
}

export type AnswerPatch = Partial<Omit<AnswerRecord, "questionId" | "isCorrect" | "score">>;

/**
 * Cập nhật bản ghi trả lời của 1 câu (bất biến) và tự chấm lại điểm.
 * @param session Phiên hiện tại.
 * @param deck Bộ đề chứa câu hỏi.
 * @param questionId Câu cần cập nhật.
 * @param patch Các trường thay đổi (userAnswer, timeSpentMs, confidence, isFlagged, answeredAt).
 * @param now Thời điểm cập nhật (ISO).
 * @returns Phiên mới.
 */
export function applyAnswer(session: StudySession, deck: Deck, questionId: string, patch: AnswerPatch, now: string): StudySession {
  const question = deck.questions.find((q) => q.id === questionId);
  const answers = session.answers.map((record) => {
    if (record.questionId !== questionId) return record;
    const merged: AnswerRecord = { ...record, ...patch };
    const graded = question ? gradeQuestion(question, merged.userAnswer) : { isCorrect: false, score: 0 };
    return { ...merged, isCorrect: graded.isCorrect, score: graded.score };
  });
  return { ...session, answers, updatedAt: now };
}

/**
 * Chốt bài: chấm lại toàn bộ, tính summary và chuyển trạng thái completed.
 * @param session Phiên đang làm.
 * @param deck Bộ đề.
 * @param now Thời điểm nộp bài (ISO).
 * @returns Phiên đã hoàn thành.
 */
export function finalizeSession(session: StudySession, deck: Deck, now: string): StudySession {
  const byId = new Map(deck.questions.map((q) => [q.id, q]));
  const answers = session.answers.map((record) => {
    const question = byId.get(record.questionId);
    const graded = question ? gradeQuestion(question, record.userAnswer) : { isCorrect: false, score: 0 };
    return { ...record, isCorrect: graded.isCorrect, score: graded.score };
  });
  return {
    ...session,
    answers,
    status: "completed",
    summary: summarizeAnswers(answers, session.questionOrder.length),
    completedAt: now,
    updatedAt: now,
  };
}

/** Danh sách câu sai hoặc chưa trả lời, theo thứ tự trong phiên. */
export function getWrongQuestionIds(session: StudySession): string[] {
  const wrong = new Set(session.answers.filter((a) => !a.isCorrect).map((a) => a.questionId));
  return session.questionOrder.filter((id) => wrong.has(id));
}

export interface RetrySessionParams {
  id: string;
  deck: Deck;
  source: StudySession;
  now: string;
  rng?: RandomFn;
}

/**
 * Tạo phiên "Làm lại câu sai" với thứ tự ngẫu nhiên (Fisher-Yates).
 * @param params id phiên mới, deck, phiên gốc, now, rng?.
 * @returns Phiên mới hoặc null nếu không có câu sai.
 */
export function createRetrySession(params: RetrySessionParams): StudySession | null {
  const wrongIds = getWrongQuestionIds(params.source);
  if (wrongIds.length === 0) return null;
  const mode: StudyMode = params.source.mode === "mistake_blitz" ? "mistake_blitz" : "practice";
  const rootParentId = params.source.parentSessionId ?? params.source.id;
  return createStudySession({
    id: params.id,
    deck: params.deck,
    mode,
    now: params.now,
    parentSessionId: rootParentId,
    questionIds: wrongIds,
    shuffle: true,
    rng: params.rng,
  });
}
