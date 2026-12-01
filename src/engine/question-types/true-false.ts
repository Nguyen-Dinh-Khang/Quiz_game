/**
 * TÊN FILE: true-false.ts
 * CÔNG DỤNG: Plugin thể loại `true_false` — câu Đúng/Sai (đáp án người dùng là boolean).
 * PHẠM VI DÙNG: Đăng ký vào QuestionTypeRegistry (engine/registry.ts).
 */
import { trueFalseSchema, type TrueFalseQuestion } from "@/types/question";
import type { QuestionTypeDefinition } from "../question-type";

const boolText = (value: boolean): string => (value ? "Đúng" : "Sai");

export const trueFalseType: QuestionTypeDefinition<TrueFalseQuestion, boolean> = {
  type: "true_false",
  label: "Đúng / Sai",
  schema: trueFalseSchema,
  isAnswerShape: (value): value is boolean => typeof value === "boolean",
  isAnswered: () => true,
  grade: (question, answer) => {
    const isCorrect = answer === question.answer;
    return { isCorrect, score: isCorrect ? 1 : 0 };
  },
  formatAnswer: (_question, answer) => boolText(answer),
  formatCorrectAnswer: (question) => boolText(question.answer),
};
