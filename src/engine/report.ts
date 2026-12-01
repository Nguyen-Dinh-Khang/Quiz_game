/**
 * TÊN FILE: report.ts
 * CÔNG DỤNG: Hàm phân tích phiên học thuần: lọc nhanh câu sai / phân vân / chậm và thống kê độ chính xác
 *            theo Tag hoặc theo thể loại câu hỏi.
 * PHẠM VI DÙNG: hooks/useSessionReport cho trang /session/[id]/report.
 */
import type { Question } from "@/types/question";
import type { AnswerRecord } from "@/types/session";

export type ReportFilter = "all" | "wrong" | "unsure" | "slow";

/** Câu bị coi là "chậm" khi thời gian > SLOW_FACTOR lần thời gian trung bình. */
export const SLOW_FACTOR = 1.5;
export const NO_TAG_LABEL = "Không có tag";

/**
 * Lọc bản ghi trả lời theo tiêu chí.
 * @param records Danh sách bản ghi.
 * @param filter Tiêu chí lọc.
 * @param avgTimeMs Thời gian trung bình/câu (dùng cho bộ lọc "slow").
 * @returns Danh sách đã lọc (giữ thứ tự).
 */
export function filterAnswerRecords(records: AnswerRecord[], filter: ReportFilter, avgTimeMs: number): AnswerRecord[] {
  if (filter === "wrong") return records.filter((r) => !r.isCorrect);
  if (filter === "unsure") return records.filter((r) => r.confidence === "unsure" || r.confidence === "guess");
  if (filter === "slow") {
    if (avgTimeMs <= 0) return [];
    return records.filter((r) => r.timeSpentMs > avgTimeMs * SLOW_FACTOR);
  }
  return records;
}

export interface BreakdownRow {
  key: string;
  total: number;
  correct: number;
  accuracy: number;
}

function keysOf(question: Question, by: "tag" | "type"): string[] {
  if (by === "type") return [question.type];
  return question.tags && question.tags.length > 0 ? question.tags : [NO_TAG_LABEL];
}

/**
 * Thống kê độ chính xác theo Tag hoặc thể loại.
 * @param records Bản ghi trả lời.
 * @param questions Danh sách câu hỏi của bộ đề.
 * @param by "tag" | "type".
 * @returns Danh sách nhóm sắp xếp theo độ chính xác tăng dần (yếu nhất lên đầu).
 */
export function computeBreakdown(records: AnswerRecord[], questions: Question[], by: "tag" | "type"): BreakdownRow[] {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const groups = new Map<string, { total: number; correct: number }>();
  records.forEach((record) => {
    const question = byId.get(record.questionId);
    if (!question) return;
    keysOf(question, by).forEach((key) => {
      const group = groups.get(key) ?? { total: 0, correct: 0 };
      group.total += 1;
      group.correct += record.isCorrect ? 1 : 0;
      groups.set(key, group);
    });
  });
  return [...groups.entries()]
    .map(([key, g]) => ({ key, total: g.total, correct: g.correct, accuracy: g.correct / g.total }))
    .sort((a, b) => a.accuracy - b.accuracy);
}
