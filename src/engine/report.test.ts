/**
 * TÊN FILE: report.test.ts
 * CÔNG DỤNG: Kiểm thử các hàm phân tích phiên học: lọc câu sai / phân vân / chậm, thống kê theo Tag
 *            và theo thể loại câu hỏi.
 * PHẠM VI DÙNG: Tầng Engine (engine/report.ts) cho trang /session/[id]/report.
 */
import { describe, expect, it } from "vitest";
import { computeBreakdown, filterAnswerRecords, SLOW_FACTOR } from "./report";
import type { AnswerRecord } from "@/types/session";
import type { Question } from "@/types/question";

function rec(partial: Partial<AnswerRecord> & { questionId: string }): AnswerRecord {
  return {
    userAnswer: null,
    isCorrect: false,
    score: 0,
    timeSpentMs: 1000,
    confidence: null,
    isFlagged: false,
    answeredAt: null,
    ...partial,
  };
}

const records: AnswerRecord[] = [
  rec({ questionId: "q1", isCorrect: true, score: 1, timeSpentMs: 1000, confidence: "sure" }),
  rec({ questionId: "q2", isCorrect: false, timeSpentMs: 9000, confidence: "unsure" }),
  rec({ questionId: "q3", isCorrect: true, score: 1, timeSpentMs: 1000, confidence: "guess" }),
  rec({ questionId: "q4", isCorrect: false, timeSpentMs: 1000 }),
];

describe("filterAnswerRecords", () => {
  it("all trả về toàn bộ", () => {
    expect(filterAnswerRecords(records, "all", 3000)).toHaveLength(4);
  });
  it("wrong chỉ lấy câu sai", () => {
    expect(filterAnswerRecords(records, "wrong", 3000).map((r) => r.questionId)).toEqual(["q2", "q4"]);
  });
  it("unsure lấy câu phân vân hoặc đoán bừa", () => {
    expect(filterAnswerRecords(records, "unsure", 3000).map((r) => r.questionId)).toEqual(["q2", "q3"]);
  });
  it(`slow lấy câu có thời gian > ${SLOW_FACTOR} x trung bình`, () => {
    expect(filterAnswerRecords(records, "slow", 3000).map((r) => r.questionId)).toEqual(["q2"]);
  });
  it("slow trả rỗng khi trung bình = 0", () => {
    expect(filterAnswerRecords(records, "slow", 0)).toEqual([]);
  });
});

describe("computeBreakdown", () => {
  const questions: Question[] = [
    { id: "q1", type: "true_false", prompt: "1", answer: true, tags: ["Toán"] },
    { id: "q2", type: "true_false", prompt: "2", answer: true, tags: ["Toán", "Lý"] },
    { id: "q3", type: "single_choice", prompt: "3", options: [{ id: "a", text: "a" }, { id: "b", text: "b" }], answer: "a" },
    { id: "q4", type: "true_false", prompt: "4", answer: true, tags: ["Lý"] },
  ];

  it("thống kê theo tag (câu không tag gom vào nhóm riêng), sắp xếp theo độ chính xác tăng dần", () => {
    const result = computeBreakdown(records, questions, "tag");
    expect(result).toEqual([
      { key: "Lý", total: 2, correct: 0, accuracy: 0 },
      { key: "Toán", total: 2, correct: 1, accuracy: 0.5 },
      { key: "Không có tag", total: 1, correct: 1, accuracy: 1 },
    ]);
  });

  it("thống kê theo thể loại câu hỏi", () => {
    const result = computeBreakdown(records, questions, "type");
    expect(result).toEqual([
      { key: "true_false", total: 3, correct: 1, accuracy: 1 / 3 },
      { key: "single_choice", total: 1, correct: 1, accuracy: 1 },
    ]);
  });

  it("bỏ qua bản ghi không tìm thấy câu hỏi", () => {
    expect(computeBreakdown([rec({ questionId: "ghost" })], questions, "type")).toEqual([]);
  });
});
