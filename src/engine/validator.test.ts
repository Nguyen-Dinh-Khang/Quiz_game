/**
 * TÊN FILE: validator.test.ts
 * CÔNG DỤNG: Kiểm thử Zod JSON Validator: JSON hợp lệ v1.0, thiếu schemaVersion, sai từng trường của
 *            4 dạng cốt lõi và đảm bảo thông báo lỗi chỉ đúng số thứ tự câu.
 * PHẠM VI DÙNG: Tầng Engine (engine/validator.ts).
 */
import { describe, expect, it } from "vitest";
import { formatValidationIssue, validateDeckJson } from "./validator";

function makeDeck(questions: unknown[], overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: "1.0",
    meta: { id: "deck-1", title: "Bộ đề test", tags: ["A"] },
    questions,
    ...overrides,
  };
}

const validSingle = {
  id: "q1",
  type: "single_choice",
  prompt: "2 + 2 = ?",
  options: [
    { id: "a", text: "3" },
    { id: "b", text: "4" },
  ],
  answer: "b",
};
const validMulti = {
  id: "q2",
  type: "multi_choice",
  prompt: "Số chẵn?",
  options: [
    { id: "a", text: "2" },
    { id: "b", text: "3" },
    { id: "c", text: "4" },
  ],
  answer: ["a", "c"],
  partialCredit: true,
};
const validTrueFalse = { id: "q3", type: "true_false", prompt: "Trái đất tròn", answer: true };
const validFillBlank = {
  id: "q4",
  type: "fill_blank",
  prompt: "Thủ đô Việt Nam là {{1}}, thủ đô Pháp là {{2}}.",
  blanks: [
    { index: 1, accepted: ["Hà Nội", "Ha Noi"] },
    { index: 2, accepted: ["Paris"], caseSensitive: true },
  ],
};

describe("validateDeckJson — happy path", () => {
  it("chấp nhận bộ đề v1.0 hợp lệ với đủ 4 dạng cốt lõi", () => {
    const result = validateDeckJson(makeDeck([validSingle, validMulti, validTrueFalse, validFillBlank]));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.questions).toHaveLength(4);
      expect(result.data.meta.title).toBe("Bộ đề test");
    }
  });

  it("chấp nhận input dạng chuỗi JSON", () => {
    const result = validateDeckJson(JSON.stringify(makeDeck([validSingle])));
    expect(result.ok).toBe(true);
  });
});

describe("validateDeckJson — lỗi cấu trúc chung", () => {
  it("báo lỗi khi chuỗi JSON không parse được", () => {
    const result = validateDeckJson("{ not json");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0].questionNumber).toBeNull();
      expect(result.errors[0].message).toMatch(/JSON không hợp lệ/);
    }
  });

  it("báo lỗi khi thiếu schemaVersion", () => {
    const deck = makeDeck([validSingle]);
    const { schemaVersion: _omit, ...withoutVersion } = deck;
    void _omit;
    const result = validateDeckJson(withoutVersion);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === "schemaVersion")).toBe(true);
    }
  });

  it("báo lỗi khi schemaVersion sai phiên bản", () => {
    const result = validateDeckJson(makeDeck([validSingle], { schemaVersion: "2.0" }));
    expect(result.ok).toBe(false);
  });

  it("báo lỗi khi meta.title trống và questions rỗng", () => {
    const result = validateDeckJson({ schemaVersion: "1.0", meta: { title: "" }, questions: [] });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const paths = result.errors.map((e) => e.path);
      expect(paths).toContain("meta.title");
      expect(paths).toContain("questions");
    }
  });

  it("báo lỗi khi input không phải object", () => {
    const result = validateDeckJson(42);
    expect(result.ok).toBe(false);
  });
});

describe("validateDeckJson — lỗi từng câu chỉ đúng số thứ tự", () => {
  it("báo type không được hỗ trợ ở đúng câu số 2", () => {
    const result = validateDeckJson(makeDeck([validSingle, { id: "x", type: "essay_xyz", prompt: "?" }]));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].questionNumber).toBe(2);
      expect(result.errors[0].questionId).toBe("x");
      expect(result.errors[0].message).toMatch(/essay_xyz/);
    }
  });

  it("single_choice: answer không khớp option nào (câu 1)", () => {
    const result = validateDeckJson(makeDeck([{ ...validSingle, answer: "z" }]));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0].questionNumber).toBe(1);
      expect(result.errors[0].path).toBe("answer");
    }
  });

  it("single_choice: thiếu options và chỉ có 1 option", () => {
    const missing = { ...validSingle, options: undefined };
    const oneOption = { ...validSingle, id: "q1b", options: [{ id: "b", text: "4" }] };
    const result = validateDeckJson(makeDeck([missing, oneOption]));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.questionNumber === 1 && e.path === "options")).toBe(true);
      expect(result.errors.some((e) => e.questionNumber === 2 && e.path === "options")).toBe(true);
    }
  });

  it("multi_choice: answer không phải mảng (câu 3)", () => {
    const result = validateDeckJson(makeDeck([validSingle, validTrueFalse, { ...validMulti, answer: "a" }]));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0].questionNumber).toBe(3);
      expect(result.errors[0].path).toBe("answer");
    }
  });

  it("multi_choice: answer chứa id không tồn tại", () => {
    const result = validateDeckJson(makeDeck([{ ...validMulti, answer: ["a", "zz"] }]));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0].message).toMatch(/zz/);
    }
  });

  it("true_false: answer là chuỗi thay vì boolean", () => {
    const result = validateDeckJson(makeDeck([{ ...validTrueFalse, answer: "true" }]));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0].path).toBe("answer");
      expect(result.errors[0].questionNumber).toBe(1);
    }
  });

  it("fill_blank: prompt thiếu ký hiệu {{2}} và accepted rỗng", () => {
    const bad = {
      ...validFillBlank,
      prompt: "Thủ đô Việt Nam là {{1}}.",
      blanks: [
        { index: 1, accepted: [] },
        { index: 2, accepted: ["Paris"] },
      ],
    };
    const result = validateDeckJson(makeDeck([validSingle, bad]));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.every((e) => e.questionNumber === 2)).toBe(true);
      const paths = result.errors.map((e) => e.path);
      expect(paths).toContain("blanks.0.accepted");
    }
  });

  it("thiếu prompt và id báo đúng trường", () => {
    const result = validateDeckJson(makeDeck([{ type: "true_false", answer: false }]));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const paths = result.errors.map((e) => e.path);
      expect(paths).toContain("id");
      expect(paths).toContain("prompt");
    }
  });

  it("báo lỗi khi trùng id câu hỏi", () => {
    const result = validateDeckJson(makeDeck([validSingle, { ...validTrueFalse, id: "q1" }]));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0].questionNumber).toBe(2);
      expect(result.errors[0].message).toMatch(/trùng/);
    }
  });
});

describe("formatValidationIssue", () => {
  it("định dạng thông báo có số câu, id và trường", () => {
    const text = formatValidationIssue({ questionNumber: 3, questionId: "q3", path: "answer", message: "Sai" });
    expect(text).toBe('Câu 3 (id: q3) • Trường "answer": Sai');
  });

  it("định dạng thông báo lỗi chung không có số câu", () => {
    const text = formatValidationIssue({ questionNumber: null, path: "schemaVersion", message: "Thiếu" });
    expect(text).toBe('Trường "schemaVersion": Thiếu');
  });
});
