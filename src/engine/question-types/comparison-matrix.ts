/**
 * TÊN FILE: comparison-matrix.ts
 * CÔNG DỤNG: Plugin thể loại `comparison_matrix` — ma trận so sánh nhiều đối tượng theo cùng bộ tiêu chí;
 *            đáp án lưu dưới dạng mảng khóa `"rowId::colId"` và hỗ trợ chấm điểm từng phần có trừ ô tick thừa.
 * PHẠM VI DÙNG: Đăng ký vào QuestionTypeRegistry (engine/registry.ts).
 */
import { comparisonMatrixSchema, type ComparisonMatrixQuestion } from "@/types/question";
import type { QuestionTypeDefinition } from "../question-type";
import { isStringArray } from "../text";

/**
 * Chấm điểm câu hỏi `comparison_matrix`.
 * @param question Dữ liệu câu hỏi `comparison_matrix`.
 * @param answer Mảng ô được chọn dạng `"rowId::colId"`.
 * @returns Kết quả đúng/sai và điểm thành phần `0..1`.
 */
function gradeComparisonMatrix(question: ComparisonMatrixQuestion, answer: string[]) {
  const expected = new Set(question.correctCells);
  const picked = new Set(answer);
  let truePositives = 0;
  let falsePositives = 0;

  picked.forEach((cell) => {
    if (expected.has(cell)) truePositives += 1;
    else falsePositives += 1;
  });

  const isCorrect = truePositives === expected.size && falsePositives === 0;
  const rawScore = (truePositives - falsePositives) / Math.max(1, expected.size);
  const score = isCorrect ? 1 : Math.max(0, Math.min(1, rawScore));
  return { isCorrect, score };
}

function formatMatrixCells(question: ComparisonMatrixQuestion, cells: string[]): string {
  const rowLabels = new Map(question.rows.map((r) => [r.id, r.label]));
  const colLabels = new Map(question.columns.map((c) => [c.id, c.label]));
  return cells
    .map((cell) => {
      const [rowId, colId] = cell.split("::");
      return `${rowLabels.get(rowId) ?? rowId} (${colLabels.get(colId) ?? colId})`;
    })
    .join(", ");
}

export const comparisonMatrixType: QuestionTypeDefinition<ComparisonMatrixQuestion, string[]> = {
  type: "comparison_matrix",
  label: "Ma trận so sánh",
  schema: comparisonMatrixSchema,
  isAnswerShape: (value): value is string[] => isStringArray(value),
  isAnswered: (_question, answer) => answer.length > 0,
  grade: gradeComparisonMatrix,
  formatAnswer: formatMatrixCells,
  formatCorrectAnswer: (question) => formatMatrixCells(question, question.correctCells),
};
