/**
 * TÊN FILE: dropdown-cloze.ts
 * CÔNG DỤNG: Plugin thể loại `dropdown_cloze` — chọn từ đúng từ dropdown ngay trong đoạn văn ({{1}}, {{2}}).
 * PHẠM VI DÙNG: Đăng ký vào QuestionTypeRegistry (engine/registry.ts).
 */
import { dropdownClozeSchema, type DropdownClozeQuestion } from "@/types/question";
import type { QuestionTypeDefinition } from "../question-type";
import { isStringRecord } from "../text";

function gradeDropdownCloze(question: DropdownClozeQuestion, answer: Record<string, string>) {
  const correctCount = question.blanks.filter((b) => answer[String(b.index)] === b.answer).length;
  const score = correctCount / question.blanks.length;
  return { isCorrect: correctCount === question.blanks.length, score };
}

function sortedBlanks(question: DropdownClozeQuestion) {
  return [...question.blanks].sort((a, b) => a.index - b.index);
}

export const dropdownClozeType: QuestionTypeDefinition<DropdownClozeQuestion, Record<string, string>> = {
  type: "dropdown_cloze",
  label: "Chọn từ trong đoạn văn",
  schema: dropdownClozeSchema,
  isAnswerShape: (value): value is Record<string, string> => isStringRecord(value),
  isAnswered: (_question, answer) => Object.values(answer).some((v) => v.trim().length > 0),
  grade: gradeDropdownCloze,
  formatAnswer: (question, answer) =>
    sortedBlanks(question)
      .map((b) => `(${b.index}) ${answer[String(b.index)] || "—"}`)
      .join("; "),
  formatCorrectAnswer: (question) =>
    sortedBlanks(question)
      .map((b) => `(${b.index}) ${b.answer}`)
      .join("; "),
};
