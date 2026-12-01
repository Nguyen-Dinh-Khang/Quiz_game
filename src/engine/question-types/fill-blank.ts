/**
 * TÊN FILE: fill-blank.ts
 * CÔNG DỤNG: Plugin thể loại `fill_blank` — điền khuyết nhiều ô ({{1}}, {{2}}...), chấp nhận nhiều đáp án,
 *            mặc định không phân biệt hoa thường và tự trim khoảng trắng; điểm tính theo tỉ lệ ô đúng.
 * PHẠM VI DÙNG: Đăng ký vào QuestionTypeRegistry (engine/registry.ts).
 */
import { fillBlankSchema, type FillBlankQuestion } from "@/types/question";
import type { QuestionTypeDefinition } from "../question-type";
import { isStringRecord, normalizeText } from "../text";

/**
 * Chấm câu điền khuyết.
 * @param question Câu hỏi fill_blank.
 * @param answer Map chỉ số ô (dạng chuỗi "1", "2") -> nội dung người dùng nhập.
 * @returns isCorrect khi mọi ô đúng; score = số ô đúng / tổng số ô.
 */
function gradeFillBlank(question: FillBlankQuestion, answer: Record<string, string>) {
  const correctCount = question.blanks.filter((blank) => {
    const raw = answer[String(blank.index)] ?? "";
    const caseSensitive = blank.caseSensitive === true;
    const userValue = normalizeText(raw, caseSensitive);
    if (userValue.length === 0) return false;
    return blank.accepted.some((accepted) => normalizeText(accepted, caseSensitive) === userValue);
  }).length;
  const score = correctCount / question.blanks.length;
  return { isCorrect: correctCount === question.blanks.length, score };
}

function sortedBlanks(question: FillBlankQuestion) {
  return [...question.blanks].sort((a, b) => a.index - b.index);
}

export const fillBlankType: QuestionTypeDefinition<FillBlankQuestion, Record<string, string>> = {
  type: "fill_blank",
  label: "Điền khuyết",
  schema: fillBlankSchema,
  isAnswerShape: (value): value is Record<string, string> => isStringRecord(value),
  isAnswered: (_question, answer) => Object.values(answer).some((v) => v.trim().length > 0),
  grade: gradeFillBlank,
  formatAnswer: (question, answer) =>
    sortedBlanks(question)
      .map((b) => `(${b.index}) ${answer[String(b.index)]?.trim() || "—"}`)
      .join("; "),
  formatCorrectAnswer: (question) =>
    sortedBlanks(question)
      .map((b) => `(${b.index}) ${b.accepted.join(" / ")}`)
      .join("; "),
};
