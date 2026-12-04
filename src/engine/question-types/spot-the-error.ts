/**
 * TÊN FILE: spot-the-error.ts
 * CÔNG DỤNG: Plugin thể loại `spot_the_error` — truy tìm đoạn/dòng bị sai trong mã nguồn, câu văn hoặc bước giải;
 *            chấm đúng tuyệt đối khi chọn đúng toàn bộ `errorIds` và hỗ trợ điểm từng phần có phạt chọn nhầm.
 * PHẠM VI DÙNG: Đăng ký vào QuestionTypeRegistry (engine/registry.ts).
 */
import { spotTheErrorSchema, type SpotTheErrorQuestion } from "@/types/question";
import type { QuestionTypeDefinition } from "../question-type";
import { isStringArray } from "../text";

/**
 * Chấm điểm câu hỏi `spot_the_error`.
 * @param question Dữ liệu câu hỏi `spot_the_error`.
 * @param answer Danh sách `segment.id` mà người học đánh dấu là lỗi.
 * @returns Kết quả đúng/sai và điểm trong khoảng `0..1`.
 */
function gradeSpotTheError(question: SpotTheErrorQuestion, answer: string[]) {
  const expected = new Set(question.errorIds);
  const picked = new Set(answer);
  let hits = 0;
  let wrongPicks = 0;
  picked.forEach((id) => {
    if (expected.has(id)) hits += 1;
    else wrongPicks += 1;
  });

  const isCorrect = hits === expected.size && wrongPicks === 0;
  const rawScore = (hits - wrongPicks) / Math.max(1, expected.size);
  const score = isCorrect ? 1 : Math.max(0, Math.min(1, rawScore));
  return { isCorrect, score };
}

function formatSegmentLabels(question: SpotTheErrorQuestion, ids: string[]): string {
  const byId = new Map(question.segments.map((s) => [s.id, s.text]));
  return ids.map((id) => byId.get(id) ?? id).join(" | ");
}

export const spotTheErrorType: QuestionTypeDefinition<SpotTheErrorQuestion, string[]> = {
  type: "spot_the_error",
  label: "Truy tìm lỗi sai",
  schema: spotTheErrorSchema,
  isAnswerShape: (value): value is string[] => isStringArray(value),
  isAnswered: (_question, answer) => answer.length > 0,
  grade: gradeSpotTheError,
  formatAnswer: formatSegmentLabels,
  formatCorrectAnswer: (question) => formatSegmentLabels(question, question.errorIds),
};
