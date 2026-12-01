/**
 * TÊN FILE: multi-choice.ts
 * CÔNG DỤNG: Plugin thể loại `multi_choice` — chọn nhiều đáp án; hỗ trợ chấm tuyệt đối hoặc điểm từng phần
 *            (`partialCredit`).
 * PHẠM VI DÙNG: Đăng ký vào QuestionTypeRegistry (engine/registry.ts).
 */
import { multiChoiceSchema, type MultiChoiceQuestion } from "@/types/question";
import type { QuestionTypeDefinition } from "../question-type";
import { isStringArray } from "../text";

/**
 * Chấm điểm câu nhiều đáp án.
 * @param question Câu hỏi multi_choice.
 * @param answer Danh sách option id người dùng chọn.
 * @returns isCorrect chỉ true khi chọn đủ và không thừa; score theo partialCredit.
 */
function gradeMultiChoice(question: MultiChoiceQuestion, answer: string[]) {
  const correctSet = new Set(question.answer);
  const selected = new Set(answer);
  let hits = 0;
  let wrongs = 0;
  selected.forEach((id) => (correctSet.has(id) ? (hits += 1) : (wrongs += 1)));
  const isCorrect = hits === correctSet.size && wrongs === 0;
  if (!question.partialCredit) return { isCorrect, score: isCorrect ? 1 : 0 };
  // Điểm từng phần: mỗi lựa chọn sai trừ đi 1 lựa chọn đúng để tránh "chọn hết cho chắc"
  const score = Math.max(0, (hits - wrongs) / correctSet.size);
  return { isCorrect, score: isCorrect ? 1 : score };
}

function joinOptionTexts(question: MultiChoiceQuestion, ids: string[]): string {
  return question.options
    .filter((o) => ids.includes(o.id))
    .map((o) => o.text)
    .join("; ");
}

export const multiChoiceType: QuestionTypeDefinition<MultiChoiceQuestion, string[]> = {
  type: "multi_choice",
  label: "Chọn nhiều đáp án",
  schema: multiChoiceSchema,
  isAnswerShape: (value): value is string[] => isStringArray(value),
  isAnswered: (_question, answer) => answer.length > 0,
  grade: gradeMultiChoice,
  formatAnswer: (question, answer) => joinOptionTexts(question, answer),
  formatCorrectAnswer: (question) => joinOptionTexts(question, question.answer),
};
