/**
 * TÊN FILE: flashcard.ts
 * CÔNG DỤNG: Plugin thể loại `flashcard` — thẻ lật 2 mặt tự đánh giá mức độ nhớ (forgot/hard/good/easy).
 * PHẠM VI DÙNG: Đăng ký vào QuestionTypeRegistry (engine/registry.ts).
 */
import {
  FLASHCARD_RATINGS,
  flashcardSchema,
  type FlashcardQuestion,
  type FlashcardRating,
} from "@/types/question";
import type { QuestionTypeDefinition } from "../question-type";

const RATING_LABELS: Record<FlashcardRating, string> = {
  forgot: "Quên",
  hard: "Khó",
  good: "Tốt",
  easy: "Dễ",
};

function isFlashcardRating(value: unknown): value is FlashcardRating {
  return typeof value === "string" && (FLASHCARD_RATINGS as readonly string[]).includes(value);
}

function gradeFlashcard(_question: FlashcardQuestion, answer: FlashcardRating) {
  if (answer === "easy" || answer === "good") return { isCorrect: true, score: 1 };
  if (answer === "hard") return { isCorrect: false, score: 0.5 };
  return { isCorrect: false, score: 0 };
}

export const flashcardType: QuestionTypeDefinition<FlashcardQuestion, FlashcardRating> = {
  type: "flashcard",
  label: "Thẻ lật (Flashcard)",
  schema: flashcardSchema,
  isAnswerShape: (value): value is FlashcardRating => isFlashcardRating(value),
  isAnswered: () => true,
  grade: gradeFlashcard,
  formatAnswer: (_question, answer) => RATING_LABELS[answer],
  formatCorrectAnswer: (question) => question.back,
};
