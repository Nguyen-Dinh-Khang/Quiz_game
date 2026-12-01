/**
 * TÊN FILE: extended-types.test.ts
 * CÔNG DỤNG: Kiểm thử TDD cho 6 thể loại câu hỏi mở rộng (matching, ordering, dropdown_cloze,
 *            short_answer, flashcard, numeric): validate Zod + chấm điểm + định dạng đáp án.
 * PHẠM VI DÙNG: Tầng Engine (validator.ts, grader.ts, registry.ts, question-types/*).
 */
import { describe, expect, it } from "vitest";
import { formatCorrectAnswer, formatUserAnswer, gradeQuestion, isAnswerProvided } from "./grader";
import { validateDeckJson } from "./validator";
import type {
  DropdownClozeQuestion,
  FlashcardQuestion,
  MatchingQuestion,
  NumericQuestion,
  OrderingQuestion,
  ShortAnswerQuestion,
} from "@/types/question";

const matchingQ: MatchingQuestion = {
  id: "m1",
  type: "matching",
  prompt: "Nối giao thức với cổng mặc định",
  pairs: [
    { id: "p1", left: "HTTP", right: "80" },
    { id: "p2", left: "HTTPS", right: "443" },
    { id: "p3", left: "SSH", right: "22" },
  ],
};

const orderingQ: OrderingQuestion = {
  id: "o1",
  type: "ordering",
  prompt: "Sắp xếp các bước bắt tay 3 bước TCP",
  items: ["SYN", "SYN-ACK", "ACK"],
};

const dropdownQ: DropdownClozeQuestion = {
  id: "d1",
  type: "dropdown_cloze",
  prompt: "React dùng {{1}} để cập nhật giao diện và {{2}} để quản lý trạng thái.",
  blanks: [
    { index: 1, options: ["Virtual DOM", "SQL", "FTP"], answer: "Virtual DOM" },
    { index: 2, options: ["useState", "useSQL"], answer: "useState" },
  ],
};

const shortKeywordQ: ShortAnswerQuestion = {
  id: "sa1",
  type: "short_answer",
  prompt: "Trình bày ngắn gọn về Local-First.",
  sampleAnswer: "Ghi dữ liệu vào IndexedDB trước rồi đồng bộ lên đám mây khi có mạng.",
  requiredKeywords: ["IndexedDB", "đồng bộ"],
  gradingMode: "keyword",
};

const shortSelfQ: ShortAnswerQuestion = {
  id: "sa2",
  type: "short_answer",
  prompt: "Giải thích khái niệm Idempotent.",
  sampleAnswer: "Gọi lặp lại nhiều lần cho kết quả trạng thái tương đương gọi 1 lần.",
  gradingMode: "self_grade",
};

const flashcardQ: FlashcardQuestion = {
  id: "fc1",
  type: "flashcard",
  prompt: "Độ phức tạp tìm kiếm nhị phân (Binary Search)?",
  back: "O(log n)",
};

const numericQ: NumericQuestion = {
  id: "n1",
  type: "numeric",
  prompt: "Giá trị xấp xỉ của số Pi?",
  answer: 3.14,
  tolerance: 0.01,
  unit: "rad",
};

describe("validateDeckJson — 6 thể loại mở rộng", () => {
  it("chấp nhận bộ đề chứa đầy đủ 6 thể loại mở rộng hợp lệ", () => {
    const res = validateDeckJson({
      schemaVersion: "1.0",
      meta: { title: "Bộ đề mở rộng" },
      questions: [matchingQ, orderingQ, dropdownQ, shortKeywordQ, shortSelfQ, flashcardQ, numericQ],
    });
    expect(res.ok).toBe(true);
  });

  it("báo lỗi khi short_answer chế độ keyword thiếu requiredKeywords", () => {
    const res = validateDeckJson({
      schemaVersion: "1.0",
      meta: { title: "Test" },
      questions: [{ ...shortKeywordQ, requiredKeywords: [] }],
    });
    expect(res.ok).toBe(false);
  });

  it("báo lỗi khi dropdown_cloze có answer không nằm trong options hoặc thiếu {{1}}", () => {
    const bad = {
      ...dropdownQ,
      prompt: "Không có placeholder",
      blanks: [{ index: 1, options: ["A", "B"], answer: "C" }],
    };
    const res = validateDeckJson({ schemaVersion: "1.0", meta: { title: "Test" }, questions: [bad] });
    expect(res.ok).toBe(false);
  });

  it("báo lỗi khi numeric có tolerance âm", () => {
    const res = validateDeckJson({
      schemaVersion: "1.0",
      meta: { title: "Test" },
      questions: [{ ...numericQ, tolerance: -0.5 }],
    });
    expect(res.ok).toBe(false);
  });
});

describe("gradeQuestion — matching", () => {
  it("đúng 100% khi nối đúng mọi cặp", () => {
    expect(gradeQuestion(matchingQ, { p1: "80", p2: "443", p3: "22" })).toMatchObject({ isCorrect: true, score: 1 });
  });
  it("tính điểm từng phần theo số cặp đúng", () => {
    const r = gradeQuestion(matchingQ, { p1: "80", p2: "22", p3: "443" });
    expect(r.isCorrect).toBe(false);
    expect(r.score).toBeCloseTo(1 / 3);
  });
});

describe("gradeQuestion — ordering", () => {
  it("đúng khi thứ tự trùng khớp hoàn toàn", () => {
    expect(gradeQuestion(orderingQ, ["SYN", "SYN-ACK", "ACK"])).toMatchObject({ isCorrect: true, score: 1 });
  });
  it("tính điểm từng phần theo số vị trí khớp", () => {
    const r = gradeQuestion(orderingQ, ["SYN", "ACK", "SYN-ACK"]);
    expect(r.isCorrect).toBe(false);
    expect(r.score).toBeCloseTo(1 / 3);
  });
});

describe("gradeQuestion — dropdown_cloze", () => {
  it("đúng khi chọn đúng mọi ô dropdown", () => {
    expect(gradeQuestion(dropdownQ, { "1": "Virtual DOM", "2": "useState" })).toMatchObject({
      isCorrect: true,
      score: 1,
    });
  });
  it("tính điểm từng phần khi đúng 1/2 ô", () => {
    expect(gradeQuestion(dropdownQ, { "1": "Virtual DOM", "2": "useSQL" })).toMatchObject({
      isCorrect: false,
      score: 0.5,
    });
  });
});

describe("gradeQuestion — short_answer", () => {
  it("chế độ keyword: đúng khi chứa đủ từ khóa (không phân biệt hoa thường)", () => {
    expect(gradeQuestion(shortKeywordQ, "Lưu vào indexeddb rồi tự Đồng Bộ lên cloud")).toMatchObject({
      isCorrect: true,
      score: 1,
    });
  });
  it("chế độ keyword: thiếu 1/2 từ khóa => 0.5 điểm", () => {
    expect(gradeQuestion(shortKeywordQ, "Chỉ lưu IndexedDB")).toMatchObject({
      isCorrect: false,
      score: 0.5,
    });
  });
  it("chế độ self_grade: tôn trọng kết quả tự chấm correct/incorrect", () => {
    expect(gradeQuestion(shortSelfQ, { text: "Câu trả lời", selfGrade: "correct" })).toMatchObject({
      isCorrect: true,
      score: 1,
    });
    expect(gradeQuestion(shortSelfQ, { text: "Câu trả lời", selfGrade: "incorrect" })).toMatchObject({
      isCorrect: false,
      score: 0,
    });
  });
});

describe("gradeQuestion — flashcard", () => {
  it("good và easy tính là đúng (1 điểm), hard 0.5 điểm, forgot 0 điểm", () => {
    expect(gradeQuestion(flashcardQ, "easy")).toMatchObject({ isCorrect: true, score: 1 });
    expect(gradeQuestion(flashcardQ, "good")).toMatchObject({ isCorrect: true, score: 1 });
    expect(gradeQuestion(flashcardQ, "hard")).toMatchObject({ isCorrect: false, score: 0.5 });
    expect(gradeQuestion(flashcardQ, "forgot")).toMatchObject({ isCorrect: false, score: 0 });
  });
});

describe("gradeQuestion — numeric (biên độ tolerance)", () => {
  it("chấp nhận giá trị nằm đúng trong biên độ tolerance", () => {
    expect(gradeQuestion(numericQ, 3.14)).toMatchObject({ isCorrect: true, score: 1 });
    expect(gradeQuestion(numericQ, 3.15)).toMatchObject({ isCorrect: true, score: 1 });
    expect(gradeQuestion(numericQ, 3.13)).toMatchObject({ isCorrect: true, score: 1 });
  });
  it("từ chối giá trị vượt ngoài biên độ tolerance", () => {
    expect(gradeQuestion(numericQ, 3.16)).toMatchObject({ isCorrect: false, score: 0 });
    expect(gradeQuestion(numericQ, 3.12)).toMatchObject({ isCorrect: false, score: 0 });
  });
  it("hỗ trợ tolerance mặc định = 0 (khớp chính xác)", () => {
    const exactQ: NumericQuestion = { id: "n2", type: "numeric", prompt: "2*5=?", answer: 10 };
    expect(gradeQuestion(exactQ, 10).isCorrect).toBe(true);
    expect(gradeQuestion(exactQ, 10.001).isCorrect).toBe(false);
  });
  it("định dạng đáp án có đơn vị và sai số", () => {
    expect(isAnswerProvided(numericQ, 0)).toBe(true);
    expect(formatUserAnswer(numericQ, 3.14)).toBe("3.14 rad");
    expect(formatCorrectAnswer(numericQ)).toBe("3.14 ± 0.01 rad");
  });
});
