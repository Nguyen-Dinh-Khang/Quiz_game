/**
 * TÊN FILE: grader.ts
 * CÔNG DỤNG: Bộ chấm điểm chuẩn hóa — ủy quyền cho plugin trong Registry (không switch theo type),
 *            kèm hàm hiển thị đáp án và tổng kết phiên học.
 * PHẠM VI DÙNG: Engine session/report, hooks useStudySession.
 */
import type { AnswerValue, BaseQuestion, GradeResult } from "@/types/question";
import type { AnswerRecord, SessionSummary } from "@/types/session";
import { getQuestionType } from "./registry";
import { UNANSWERED_TEXT, ZERO_GRADE } from "./question-type";

/**
 * Chấm điểm 1 câu hỏi.
 * @param question Câu hỏi (đã validate).
 * @param answer Đáp án người dùng (null nếu chưa trả lời).
 * @returns `{ isCorrect, score (0..1) }`; loại không đăng ký hoặc sai kiểu đáp án => 0 điểm.
 */
export function gradeQuestion(question: BaseQuestion, answer: AnswerValue): GradeResult {
  const plugin = getQuestionType(question.type);
  return plugin ? plugin.grade(question, answer) : ZERO_GRADE;
}

/** Người dùng đã thực sự nhập/chọn đáp án hay chưa. */
export function isAnswerProvided(question: BaseQuestion, answer: AnswerValue): boolean {
  return getQuestionType(question.type)?.isAnswered(question, answer) ?? false;
}

/** Hiển thị đáp án người dùng dạng chữ (nội dung option thay vì id). */
export function formatUserAnswer(question: BaseQuestion, answer: AnswerValue): string {
  return getQuestionType(question.type)?.formatAnswer(question, answer) ?? UNANSWERED_TEXT;
}

/** Hiển thị đáp án đúng dạng chữ. */
export function formatCorrectAnswer(question: BaseQuestion): string {
  return getQuestionType(question.type)?.formatCorrectAnswer(question) ?? "";
}

/**
 * Tổng kết phiên học.
 * @param answers Danh sách bản ghi trả lời (đã chấm).
 * @param totalQuestions Tổng số câu trong phiên.
 * @returns SessionSummary (an toàn khi chia cho 0).
 */
export function summarizeAnswers(answers: AnswerRecord[], totalQuestions: number): SessionSummary {
  const correctCount = answers.filter((a) => a.isCorrect).length;
  const totalScore = answers.reduce((sum, a) => sum + a.score, 0);
  const totalTimeMs = answers.reduce((sum, a) => sum + a.timeSpentMs, 0);
  return {
    totalQuestions,
    correctCount,
    accuracy: totalQuestions > 0 ? correctCount / totalQuestions : 0,
    totalScore,
    totalTimeMs,
    avgTimeMs: totalQuestions > 0 ? Math.round(totalTimeMs / totalQuestions) : 0,
  };
}
