/**
 * TÊN FILE: matching.ts
 * CÔNG DỤNG: Plugin thể loại `matching` — nối cặp cột A – cột B; điểm tính theo tỉ lệ cặp nối đúng.
 * PHẠM VI DÙNG: Đăng ký vào QuestionTypeRegistry (engine/registry.ts).
 */
import { matchingSchema, type MatchingQuestion } from "@/types/question";
import type { QuestionTypeDefinition } from "../question-type";
import { isStringRecord } from "../text";

function gradeMatching(question: MatchingQuestion, answer: Record<string, string>) {
  const correctCount = question.pairs.filter((p) => answer[p.id] === p.right).length;
  const score = correctCount / question.pairs.length;
  return { isCorrect: correctCount === question.pairs.length, score };
}

export const matchingType: QuestionTypeDefinition<MatchingQuestion, Record<string, string>> = {
  type: "matching",
  label: "Nối cặp",
  schema: matchingSchema,
  isAnswerShape: (value): value is Record<string, string> => isStringRecord(value),
  isAnswered: (question, answer) => question.pairs.some((p) => Boolean(answer[p.id]?.trim())),
  grade: gradeMatching,
  formatAnswer: (question, answer) =>
    question.pairs.map((p) => `${p.left} → ${answer[p.id] || "—"}`).join("; "),
  formatCorrectAnswer: (question) => question.pairs.map((p) => `${p.left} → ${p.right}`).join("; "),
};
