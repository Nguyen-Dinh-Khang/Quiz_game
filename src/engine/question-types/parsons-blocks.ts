/**
 * TÊN FILE: parsons-blocks.ts
 * CÔNG DỤNG: Plugin thể loại `parsons_blocks` — lắp ghép các khối quy trình/code theo đúng thứ tự
 *            và tự loại bỏ các mảnh mồi nhử (`distractors`).
 * PHẠM VI DÙNG: Đăng ký vào QuestionTypeRegistry (engine/registry.ts).
 */
import { parsonsBlocksSchema, type ParsonsBlocksQuestion } from "@/types/question";
import type { QuestionTypeDefinition } from "../question-type";
import { isStringArray } from "../text";

/**
 * Chấm điểm câu hỏi `parsons_blocks`.
 * @param question Dữ liệu câu hỏi `parsons_blocks`.
 * @param answer Mảng các khối người học đã chọn và xếp theo thứ tự.
 * @returns Kết quả đúng tuyệt đối khi khớp hoàn toàn `solution`; hỗ trợ điểm từng phần nếu không thừa mảnh sai.
 */
function gradeParsonsBlocks(question: ParsonsBlocksQuestion, answer: string[]) {
  const correctPositions = question.solution.filter((block, idx) => answer[idx] === block).length;
  const isCorrect = answer.length === question.solution.length && correctPositions === question.solution.length;
  const extraOrWrongLength = Math.max(0, answer.length - question.solution.length);
  const rawScore = (correctPositions - extraOrWrongLength) / Math.max(1, question.solution.length);
  const score = isCorrect ? 1 : Math.max(0, Math.min(1, rawScore));
  return { isCorrect, score };
}

export const parsonsBlocksType: QuestionTypeDefinition<ParsonsBlocksQuestion, string[]> = {
  type: "parsons_blocks",
  label: "Ghép khối (có nhiễu)",
  schema: parsonsBlocksSchema,
  isAnswerShape: (value): value is string[] => isStringArray(value),
  isAnswered: (_question, answer) => answer.length > 0,
  grade: gradeParsonsBlocks,
  formatAnswer: (_question, answer) => answer.join(" → "),
  formatCorrectAnswer: (question) => question.solution.join(" → "),
};
