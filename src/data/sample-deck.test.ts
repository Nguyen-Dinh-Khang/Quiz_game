/**
 * TÊN FILE: sample-deck.test.ts
 * CÔNG DỤNG: Đảm bảo bộ đề JSON mẫu (sample-deck.json) luôn vượt qua Zod Validator v1.0
 *            và bao phủ đầy đủ cả 14 thể loại câu hỏi thực chiến.
 * PHẠM VI DÙNG: Kiểm thử dữ liệu mẫu (src/data/sample-deck.json).
 */
import { describe, expect, it } from "vitest";
import sampleDeck from "./sample-deck.json";
import { validateDeckJson } from "@/engine/validator";
import { ALL_QUESTION_TYPES } from "@/types/question";

describe("sample-deck.json", () => {
  it("hợp lệ hoàn toàn theo schemaVersion 1.0", () => {
    const result = validateDeckJson(sampleDeck);
    expect(result.ok).toBe(true);
  });

  it("chứa đủ cả 14 thể loại câu hỏi thực chiến v1.0", () => {
    const result = validateDeckJson(sampleDeck);
    expect(result.ok).toBe(true);
    if (result.ok) {
      const types = new Set(result.data.questions.map((q) => q.type));
      ALL_QUESTION_TYPES.forEach((t) => {
        expect(types.has(t)).toBe(true);
      });
    }
  });
});
