/**
 * TÊN FILE: ordering.ts
 * CÔNG DỤNG: Plugin thể loại `ordering` — sắp xếp các mục theo thứ tự đúng; điểm tính theo tỉ lệ vị trí khớp.
 * PHẠM VI DÙNG: Đăng ký vào QuestionTypeRegistry (engine/registry.ts).
 */
import { orderingSchema, type OrderingQuestion } from "@/types/question";
import type { QuestionTypeDefinition } from "../question-type";
import { isStringArray } from "../text";

function gradeOrdering(question: OrderingQuestion, answer: string[]) {
  const correctPositions = question.items.filter((item, idx) => answer[idx] === item).length;
  const isCorrect = answer.length === question.items.length && correctPositions === question.items.length;
  const score = correctPositions / question.items.length;
  return { isCorrect, score };
}

export const orderingType: QuestionTypeDefinition<OrderingQuestion, string[]> = {
  type: "ordering",
  label: "Sắp xếp thứ tự",
  schema: orderingSchema,
  isAnswerShape: (value): value is string[] => isStringArray(value),
  isAnswered: (_question, answer) => answer.length > 0,
  grade: gradeOrdering,
  formatAnswer: (_question, answer) => answer.join(" → "),
  formatCorrectAnswer: (question) => question.items.join(" → "),
};
