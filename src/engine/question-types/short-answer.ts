/**
 * TÊN FILE: short-answer.ts
 * CÔNG DỤNG: Plugin thể loại `short_answer` — tự luận ngắn hỗ trợ 2 chế độ chấm:
 *            `keyword` (kiểm tra đủ requiredKeywords không phân biệt hoa thường) và
 *            `self_grade` (người dùng tự đối chiếu đáp án mẫu và đánh dấu correct/incorrect).
 * PHẠM VI DÙNG: Đăng ký vào QuestionTypeRegistry (engine/registry.ts).
 */
import { shortAnswerSchema, type ShortAnswerQuestion } from "@/types/question";
import type { QuestionTypeDefinition } from "../question-type";
import { isStringRecord, normalizeText } from "../text";

type ShortAnswerPayload = string | Record<string, string>;

function extractText(answer: ShortAnswerPayload): string {
  return typeof answer === "string" ? answer : (answer.text ?? "");
}

function gradeShortAnswer(question: ShortAnswerQuestion, answer: ShortAnswerPayload) {
  if (question.gradingMode === "self_grade") {
    const selfGrade = typeof answer === "string" ? "" : (answer.selfGrade ?? "");
    const isCorrect = selfGrade === "correct";
    return { isCorrect, score: isCorrect ? 1 : 0 };
  }

  const normalized = normalizeText(extractText(answer), false);
  const keywords = question.requiredKeywords ?? [];
  if (keywords.length === 0 || normalized.length === 0) {
    return { isCorrect: false, score: 0 };
  }

  const matched = keywords.filter((kw) => normalized.includes(normalizeText(kw, false))).length;
  const score = matched / keywords.length;
  return { isCorrect: matched === keywords.length, score };
}

export const shortAnswerType: QuestionTypeDefinition<ShortAnswerQuestion, ShortAnswerPayload> = {
  type: "short_answer",
  label: "Tự luận ngắn",
  schema: shortAnswerSchema,
  isAnswerShape: (value): value is ShortAnswerPayload => typeof value === "string" || isStringRecord(value),
  isAnswered: (question, answer) => {
    const hasText = extractText(answer).trim().length > 0;
    if (question.gradingMode === "self_grade" && typeof answer !== "string") {
      return hasText || Boolean(answer.selfGrade);
    }
    return hasText;
  },
  grade: gradeShortAnswer,
  formatAnswer: (_question, answer) => {
    const text = extractText(answer).trim();
    return text || "(Chưa nhập câu trả lời)";
  },
  formatCorrectAnswer: (question) => question.sampleAnswer,
};
