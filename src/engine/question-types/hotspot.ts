/**
 * TÊN FILE: hotspot.ts
 * CÔNG DỤNG: Plugin thể loại `hotspot` — chạm trực tiếp vào vị trí mục tiêu trên sơ đồ/hình ảnh;
 *            kiểm tra khoảng cách Euclid theo tọa độ phần trăm `(0..100)` so với bán kính `radius` của vùng đích.
 * PHẠM VI DÙNG: Đăng ký vào QuestionTypeRegistry (engine/registry.ts).
 */
import { hotspotSchema, type HotspotQuestion, type HotspotTarget } from "@/types/question";
import type { QuestionTypeDefinition } from "../question-type";
import { isStringRecord } from "../text";

function parseCoordinate(answer: Record<string, string>): { x: number; y: number } | null {
  const x = Number(answer.x);
  const y = Number(answer.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { x, y };
}

/** Tìm vùng đích đầu tiên chứa điểm người học chọn. */
export function findHitTarget(question: HotspotQuestion, x: number, y: number): HotspotTarget | undefined {
  return question.targets.find((t) => Math.hypot(x - t.x, y - t.y) <= t.radius);
}

/**
 * Chấm điểm câu hỏi `hotspot`.
 * @param question Dữ liệu câu hỏi `hotspot`.
 * @param answer Tọa độ `{ x, y }` dạng chuỗi phần trăm (`0..100`).
 * @returns Kết quả đúng tuyệt đối nếu rơi vào bán kính vùng đích.
 */
function gradeHotspot(question: HotspotQuestion, answer: Record<string, string>) {
  const coords = parseCoordinate(answer);
  if (!coords) return { isCorrect: false, score: 0 };
  const hit = findHitTarget(question, coords.x, coords.y);
  const isCorrect = hit !== undefined;
  return { isCorrect, score: isCorrect ? 1 : 0 };
}

export const hotspotType: QuestionTypeDefinition<HotspotQuestion, Record<string, string>> = {
  type: "hotspot",
  label: "Chạm trên sơ đồ",
  schema: hotspotSchema,
  isAnswerShape: (value): value is Record<string, string> => isStringRecord(value),
  isAnswered: (_question, answer) => parseCoordinate(answer) !== null,
  grade: gradeHotspot,
  formatAnswer: (question, answer) => {
    const coords = parseCoordinate(answer);
    if (!coords) return "(Chưa chọn vị trí)";
    const hit = findHitTarget(question, coords.x, coords.y);
    const coordText = `(${coords.x.toFixed(1)}%, ${coords.y.toFixed(1)}%)`;
    return hit ? `${hit.label} ${coordText}` : `Ngoài vùng đích ${coordText}`;
  },
  formatCorrectAnswer: (question) => question.targets.map((t) => t.label).join(" / "),
};
