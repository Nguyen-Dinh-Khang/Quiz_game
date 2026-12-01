/**
 * TÊN FILE: grader.test.ts
 * CÔNG DỤNG: Kiểm thử bộ chấm điểm chuẩn hóa cho 4 dạng cốt lõi (kể cả partialCredit của multi_choice,
 *            caseSensitive + nhiều đáp án của fill_blank) và hàm tổng kết phiên học.
 * PHẠM VI DÙNG: Tầng Engine (engine/grader.ts, engine/registry.ts).
 */
import { describe, expect, it } from "vitest";
import { formatCorrectAnswer, formatUserAnswer, gradeQuestion, isAnswerProvided, summarizeAnswers } from "./grader";
import type { FillBlankQuestion, MultiChoiceQuestion, SingleChoiceQuestion, TrueFalseQuestion } from "@/types/question";
import type { AnswerRecord } from "@/types/session";

const single: SingleChoiceQuestion = {
  id: "s1",
  type: "single_choice",
  prompt: "Chọn B",
  options: [
    { id: "a", text: "A" },
    { id: "b", text: "B" },
  ],
  answer: "b",
};

const multiStrict: MultiChoiceQuestion = {
  id: "m1",
  type: "multi_choice",
  prompt: "Chọn A, C",
  options: [
    { id: "a", text: "A" },
    { id: "b", text: "B" },
    { id: "c", text: "C" },
    { id: "d", text: "D" },
  ],
  answer: ["a", "c"],
};
const multiPartial: MultiChoiceQuestion = { ...multiStrict, id: "m2", partialCredit: true };

const trueFalse: TrueFalseQuestion = { id: "t1", type: "true_false", prompt: "Đúng?", answer: false };

const fillBlank: FillBlankQuestion = {
  id: "f1",
  type: "fill_blank",
  prompt: "Thủ đô VN: {{1}}. Ngôn ngữ: {{2}}.",
  blanks: [
    { index: 1, accepted: ["Hà Nội", "Ha Noi", "Hanoi"] },
    { index: 2, accepted: ["TypeScript"], caseSensitive: true },
  ],
};

describe("gradeQuestion — single_choice", () => {
  it("đúng khi chọn đúng option id", () => {
    expect(gradeQuestion(single, "b")).toMatchObject({ isCorrect: true, score: 1 });
  });
  it("sai khi chọn option khác", () => {
    expect(gradeQuestion(single, "a")).toMatchObject({ isCorrect: false, score: 0 });
  });
  it("sai khi chưa trả lời hoặc sai kiểu dữ liệu", () => {
    expect(gradeQuestion(single, null).isCorrect).toBe(false);
    expect(gradeQuestion(single, ["b"]).isCorrect).toBe(false);
  });
});

describe("gradeQuestion — multi_choice", () => {
  it("chấm tuyệt đối: đúng khi chọn đủ và không thừa (không phụ thuộc thứ tự)", () => {
    expect(gradeQuestion(multiStrict, ["c", "a"])).toMatchObject({ isCorrect: true, score: 1 });
  });
  it("chấm tuyệt đối: thiếu 1 đáp án => 0 điểm", () => {
    expect(gradeQuestion(multiStrict, ["a"])).toMatchObject({ isCorrect: false, score: 0 });
  });
  it("partialCredit: chọn đúng 1/2 => 0.5 điểm, chưa tính là đúng", () => {
    expect(gradeQuestion(multiPartial, ["a"])).toMatchObject({ isCorrect: false, score: 0.5 });
  });
  it("partialCredit: chọn thừa đáp án sai bị trừ điểm", () => {
    expect(gradeQuestion(multiPartial, ["a", "c", "b"]).score).toBeCloseTo(0.5);
  });
  it("partialCredit: điểm không âm", () => {
    expect(gradeQuestion(multiPartial, ["b", "d"]).score).toBe(0);
  });
  it("partialCredit: chọn đủ đúng => 1 điểm", () => {
    expect(gradeQuestion(multiPartial, ["a", "c"])).toMatchObject({ isCorrect: true, score: 1 });
  });
  it("mảng rỗng => 0 điểm", () => {
    expect(gradeQuestion(multiPartial, []).score).toBe(0);
  });
});

describe("gradeQuestion — true_false", () => {
  it("đúng khi trùng boolean", () => {
    expect(gradeQuestion(trueFalse, false).isCorrect).toBe(true);
  });
  it("sai khi khác boolean hoặc truyền chuỗi", () => {
    expect(gradeQuestion(trueFalse, true).isCorrect).toBe(false);
    expect(gradeQuestion(trueFalse, "false").isCorrect).toBe(false);
  });
});

describe("gradeQuestion — fill_blank", () => {
  it("chấp nhận nhiều đáp án, không phân biệt hoa thường mặc định, trim khoảng trắng", () => {
    const result = gradeQuestion(fillBlank, { "1": "  hanoi ", "2": "TypeScript" });
    expect(result).toMatchObject({ isCorrect: true, score: 1 });
  });
  it("gộp nhiều khoảng trắng liên tiếp", () => {
    expect(gradeQuestion(fillBlank, { "1": "Hà   Nội", "2": "TypeScript" }).isCorrect).toBe(true);
  });
  it("caseSensitive: true => sai khi khác hoa thường, điểm từng ô", () => {
    const result = gradeQuestion(fillBlank, { "1": "Ha Noi", "2": "typescript" });
    expect(result).toMatchObject({ isCorrect: false, score: 0.5 });
  });
  it("ô bỏ trống tính sai", () => {
    expect(gradeQuestion(fillBlank, { "1": "Hà Nội" })).toMatchObject({ isCorrect: false, score: 0.5 });
  });
});

describe("isAnswerProvided", () => {
  it("nhận diện đã/chưa trả lời theo từng dạng", () => {
    expect(isAnswerProvided(single, null)).toBe(false);
    expect(isAnswerProvided(single, "a")).toBe(true);
    expect(isAnswerProvided(multiStrict, [])).toBe(false);
    expect(isAnswerProvided(trueFalse, false)).toBe(true);
    expect(isAnswerProvided(fillBlank, { "1": " " })).toBe(false);
    expect(isAnswerProvided(fillBlank, { "1": "x" })).toBe(true);
  });
});

describe("formatUserAnswer & formatCorrectAnswer", () => {
  it("hiển thị nội dung đáp án thay vì id", () => {
    expect(formatUserAnswer(single, "a")).toBe("A");
    expect(formatCorrectAnswer(single)).toBe("B");
    expect(formatCorrectAnswer(multiStrict)).toBe("A; C");
    expect(formatCorrectAnswer(trueFalse)).toBe("Sai");
    expect(formatUserAnswer(fillBlank, { "1": "Hanoi", "2": "TS" })).toBe("(1) Hanoi; (2) TS");
    expect(formatUserAnswer(single, null)).toBe("(Chưa trả lời)");
  });
});

describe("summarizeAnswers", () => {
  const base: Omit<AnswerRecord, "questionId" | "isCorrect" | "score" | "timeSpentMs"> = {
    userAnswer: null,
    confidence: null,
    isFlagged: false,
    answeredAt: null,
  };
  it("tính số câu đúng, độ chính xác, tổng điểm và thời gian trung bình", () => {
    const answers: AnswerRecord[] = [
      { ...base, questionId: "1", isCorrect: true, score: 1, timeSpentMs: 1000 },
      { ...base, questionId: "2", isCorrect: false, score: 0.5, timeSpentMs: 3000 },
      { ...base, questionId: "3", isCorrect: false, score: 0, timeSpentMs: 2000 },
      { ...base, questionId: "4", isCorrect: true, score: 1, timeSpentMs: 2000 },
    ];
    expect(summarizeAnswers(answers, 4)).toEqual({
      totalQuestions: 4,
      correctCount: 2,
      accuracy: 0.5,
      totalScore: 2.5,
      totalTimeMs: 8000,
      avgTimeMs: 2000,
    });
  });
  it("trả về 0 khi không có câu nào (không chia cho 0)", () => {
    expect(summarizeAnswers([], 0)).toEqual({
      totalQuestions: 0,
      correctCount: 0,
      accuracy: 0,
      totalScore: 0,
      totalTimeMs: 0,
      avgTimeMs: 0,
    });
  });
});

describe("gradeQuestion — loại câu hỏi không đăng ký", () => {
  it("trả về 0 điểm thay vì crash", () => {
    const unknownQuestion = { id: "u1", type: "unknown_type", prompt: "?" };
    expect(gradeQuestion(unknownQuestion, "x")).toMatchObject({ isCorrect: false, score: 0 });
  });
});
