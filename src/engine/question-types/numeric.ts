/**
 * TÊN FILE: numeric.ts
 * CÔNG DỤNG: Plugin thể loại `numeric` — nhập giá trị số, chấp nhận sai số trong biên độ `tolerance`
 *            (tránh lỗi làm tròn dấu phẩy động bằng epsilon nhỏ).
 * PHẠM VI DÙNG: Đăng ký vào QuestionTypeRegistry (engine/registry.ts).
 */
import { numericSchema, type NumericQuestion } from "@/types/question";
import type { QuestionTypeDefinition } from "../question-type";

// Sai số cực nhỏ để tránh 3.15 - 3.14 = 0.010000000000000231 > 0.01 trong IEEE 754
const FLOAT_EPSILON = 1e-9;

function gradeNumeric(question: NumericQuestion, answer: number) {
  if (!Number.isFinite(answer)) return { isCorrect: false, score: 0 };
  const tolerance = question.tolerance ?? 0;
  const isCorrect = Math.abs(answer - question.answer) <= tolerance + FLOAT_EPSILON;
  return { isCorrect, score: isCorrect ? 1 : 0 };
}

export const numericType: QuestionTypeDefinition<NumericQuestion, number> = {
  type: "numeric",
  label: "Nhập số",
  schema: numericSchema,
  isAnswerShape: (value): value is number => typeof value === "number" && Number.isFinite(value),
  isAnswered: () => true,
  grade: gradeNumeric,
  formatAnswer: (question, answer) => (question.unit ? `${answer} ${question.unit}` : String(answer)),
  formatCorrectAnswer: (question) => {
    const tol = question.tolerance && question.tolerance > 0 ? ` ± ${question.tolerance}` : "";
    const unit = question.unit ? ` ${question.unit}` : "";
    return `${question.answer}${tol}${unit}`;
  },
};
