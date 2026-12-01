/**
 * TÊN FILE: mistake.test.ts
 * CÔNG DỤNG: Kiểm thử logic thuần của Mistake Graduation: tạo mới khi sai, tăng wrongCount,
 *            tăng correctStreak khi đúng, tự bật isMastered = true khi đạt chuỗi >= 2 và reset về 0 nếu sai lại.
 * PHẠM VI DÙNG: Tầng Engine (engine/mistake.ts).
 */
import { describe, expect, it } from "vitest";
import { applyMistakeOutcome, decodeMixedQuestionKey, encodeMixedQuestionKey } from "./mistake";
import { MISTAKE_GRADUATION_STREAK } from "@/types/mistake";

const T1 = "2026-12-01T10:00:00.000Z";
const T2 = "2026-12-01T10:05:00.000Z";
const T3 = "2026-12-01T10:10:00.000Z";
const T4 = "2026-12-01T10:15:00.000Z";

describe("applyMistakeOutcome (Mistake Graduation)", () => {
  it("không tạo bản ghi mistake khi câu chưa từng sai và lần đầu trả lời đúng", () => {
    expect(applyMistakeOutcome(null, "deck-1", "q1", true, T1)).toBeNull();
  });

  it("tạo bản ghi mistake mới khi làm sai lần đầu", () => {
    const m = applyMistakeOutcome(null, "deck-1", "q1", false, T1);
    expect(m).not.toBeNull();
    expect(m).toMatchObject({
      id: "deck-1_q1",
      deckId: "deck-1",
      questionId: "q1",
      wrongCount: 1,
      correctStreak: 0,
      isMastered: false,
      lastWrongAt: T1,
      updatedAt: T1,
      deletedAt: null,
    });
  });

  it("tăng wrongCount và reset correctStreak = 0 nếu làm sai tiếp", () => {
    const m1 = applyMistakeOutcome(null, "deck-1", "q1", false, T1);
    const m2 = applyMistakeOutcome(m1, "deck-1", "q1", true, T2);
    expect(m2?.correctStreak).toBe(1);
    expect(m2?.isMastered).toBe(false);

    const m3 = applyMistakeOutcome(m2, "deck-1", "q1", false, T3);
    expect(m3).toMatchObject({
      wrongCount: 2,
      correctStreak: 0,
      isMastered: false,
      lastWrongAt: T3,
    });
  });

  it(`tự bật isMastered = true khi trả lời đúng liên tiếp >= ${MISTAKE_GRADUATION_STREAK} lần`, () => {
    const m1 = applyMistakeOutcome(null, "deck-1", "q1", false, T1);
    const m2 = applyMistakeOutcome(m1, "deck-1", "q1", true, T2);
    const m3 = applyMistakeOutcome(m2, "deck-1", "q1", true, T3);
    expect(m3).toMatchObject({
      wrongCount: 1,
      correctStreak: 2,
      isMastered: true,
      updatedAt: T3,
    });
  });

  it("nếu đã tốt nghiệp mà làm sai lại thì reset correctStreak = 0 và isMastered = false", () => {
    const m1 = applyMistakeOutcome(null, "deck-1", "q1", false, T1);
    const m2 = applyMistakeOutcome(m1, "deck-1", "q1", true, T2);
    const m3 = applyMistakeOutcome(m2, "deck-1", "q1", true, T3);
    const m4 = applyMistakeOutcome(m3, "deck-1", "q1", false, T4);
    expect(m4).toMatchObject({
      wrongCount: 2,
      correctStreak: 0,
      isMastered: false,
      lastWrongAt: T4,
    });
  });
});

describe("mixed question key helpers", () => {
  it("mã hóa và giải mã cặp (deckId, questionId)", () => {
    const encoded = encodeMixedQuestionKey("deck-abc", "q_1");
    expect(decodeMixedQuestionKey(encoded)).toEqual({ deckId: "deck-abc", questionId: "q_1" });
  });

  it("trả về null nếu key không đúng định dạng", () => {
    expect(decodeMixedQuestionKey("plain-q1")).toBeNull();
  });
});
