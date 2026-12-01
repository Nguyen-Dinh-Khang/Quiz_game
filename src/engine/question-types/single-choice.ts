/**
 * TÊN FILE: single-choice.ts
 * CÔNG DỤNG: Plugin thể loại `single_choice` — chọn 1 đáp án đúng (đáp án người dùng là option id).
 * PHẠM VI DÙNG: Đăng ký vào QuestionTypeRegistry (engine/registry.ts).
 */
import { singleChoiceSchema, type SingleChoiceQuestion } from "@/types/question";
import type { QuestionTypeDefinition } from "../question-type";

function optionText(question: SingleChoiceQuestion, optionId: string): string {
  return question.options.find((o) => o.id === optionId)?.text ?? optionId;
}

export const singleChoiceType: QuestionTypeDefinition<SingleChoiceQuestion, string> = {
  type: "single_choice",
  label: "Chọn 1 đáp án",
  schema: singleChoiceSchema,
  isAnswerShape: (value): value is string => typeof value === "string",
  isAnswered: (_question, answer) => answer.length > 0,
  grade: (question, answer) => {
    const isCorrect = answer === question.answer;
    return { isCorrect, score: isCorrect ? 1 : 0 };
  },
  formatAnswer: (question, answer) => optionText(question, answer),
  formatCorrectAnswer: (question) => optionText(question, question.answer),
};
