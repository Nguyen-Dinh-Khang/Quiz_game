/**
 * TÊN FILE: question-type.ts
 * CÔNG DỤNG: Hợp đồng (contract) Plugin cho mỗi thể loại câu hỏi: schema Zod, kiểm tra kiểu đáp án,
 *            hàm chấm điểm và hàm hiển thị đáp án dạng chữ. Thuần TypeScript, không phụ thuộc React.
 * PHẠM VI DÙNG: Các plugin trong engine/question-types/* và engine/registry.ts.
 */
import type { z } from "zod";
import type { AnswerValue, BaseQuestion, GradeResult } from "@/types/question";

/**
 * Định nghĩa đầy đủ (có kiểu cụ thể) của một thể loại câu hỏi.
 * Q: kiểu câu hỏi, A: kiểu đáp án người dùng hợp lệ.
 */
export interface QuestionTypeDefinition<Q extends BaseQuestion, A extends AnswerValue> {
  type: Q["type"];
  label: string;
  schema: z.ZodType<Q>;
  isAnswerShape: (value: AnswerValue) => value is A;
  isAnswered: (question: Q, answer: A) => boolean;
  grade: (question: Q, answer: A) => GradeResult;
  formatAnswer: (question: Q, answer: A) => string;
  formatCorrectAnswer: (question: Q) => string;
}

/** Phiên bản đã "xóa kiểu" để lưu trong Registry, nhận dữ liệu bất kỳ và tự kiểm tra an toàn. */
export interface RegisteredQuestionType {
  type: string;
  label: string;
  schema: z.ZodType;
  grade: (question: BaseQuestion, answer: AnswerValue) => GradeResult;
  isAnswered: (question: BaseQuestion, answer: AnswerValue) => boolean;
  formatAnswer: (question: BaseQuestion, answer: AnswerValue) => string;
  formatCorrectAnswer: (question: BaseQuestion) => string;
}

export const UNANSWERED_TEXT = "(Chưa trả lời)";
export const ZERO_GRADE: GradeResult = { isCorrect: false, score: 0 };
