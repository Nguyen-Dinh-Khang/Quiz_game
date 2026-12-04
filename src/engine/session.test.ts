/**
 * TÊN FILE: session.test.ts
 * CÔNG DỤNG: Kiểm thử nghiệp vụ phiên học thuần: tạo phiên (xáo trộn câu), ghi đáp án + chấm,
 *            chốt bài (summary) và tạo phiên "Làm lại câu sai (Random)".
 * PHẠM VI DÙNG: Tầng Engine (engine/session.ts).
 */
import { describe, expect, it } from "vitest";
import { applyAnswer, createRetrySession, createStudySession, finalizeSession, getWrongQuestionIds } from "./session";
import type { Deck } from "@/types/deck";

const NOW = "2026-12-01T10:00:00.000Z";

function makeDeck(): Deck {
  return {
    id: "deck-1",
    schemaVersion: "1.0",
    title: "Deck",
    description: "",
    subject: "",
    tags: [],
    defaultTimeLimitSec: 600,
    shuffleQuestions: false,
    isPublic: false,
    shareCode: null,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    questions: [
      { id: "q1", type: "true_false", prompt: "1", answer: true },
      { id: "q2", type: "true_false", prompt: "2", answer: false },
      { id: "q3", type: "true_false", prompt: "3", answer: true },
      { id: "q4", type: "true_false", prompt: "4", answer: false },
    ],
  };
}

describe("createStudySession", () => {
  it("tạo phiên in_progress với đủ câu theo thứ tự gốc khi không xáo trộn", () => {
    const session = createStudySession({ id: "s1", deck: makeDeck(), mode: "practice", now: NOW });
    expect(session.status).toBe("in_progress");
    expect(session.parentSessionId).toBeNull();
    expect(session.questionOrder).toEqual(["q1", "q2", "q3", "q4"]);
    expect(session.answers).toHaveLength(4);
    expect(session.answers.every((a) => a.userAnswer === null && a.answeredAt === null)).toBe(true);
    expect(session.summary).toBeNull();
    expect(session.deletedAt).toBeNull();
  });

  it("xáo trộn câu hỏi khi shuffle = true nhưng vẫn đủ phần tử", () => {
    const session = createStudySession({ id: "s1", deck: makeDeck(), mode: "exam", now: NOW, shuffle: true, rng: () => 0 });
    expect(session.questionOrder).toEqual(["q2", "q3", "q4", "q1"]);
  });

  it("chỉ giữ questionIds tồn tại trong deck", () => {
    const session = createStudySession({ id: "s1", deck: makeDeck(), mode: "practice", now: NOW, questionIds: ["q3", "ghost", "q1"] });
    expect(session.questionOrder).toEqual(["q3", "q1"]);
  });

  it("ném lỗi khi không còn câu hỏi hợp lệ", () => {
    expect(() =>
      createStudySession({ id: "s1", deck: makeDeck(), mode: "practice", now: NOW, questionIds: ["ghost"] }),
    ).toThrow();
  });
});

describe("applyAnswer & finalizeSession", () => {
  it("ghi đáp án, tự chấm điểm và cập nhật updatedAt mà không mutate phiên cũ", () => {
    const deck = makeDeck();
    const session = createStudySession({ id: "s1", deck, mode: "practice", now: NOW });
    const later = "2026-12-01T10:05:00.000Z";
    const next = applyAnswer(session, deck, "q1", { userAnswer: true, timeSpentMs: 1500 }, later);
    expect(next.answers[0]).toMatchObject({ userAnswer: true, isCorrect: true, score: 1, timeSpentMs: 1500 });
    expect(next.updatedAt).toBe(later);
    expect(session.answers[0].userAnswer).toBeNull();
  });

  it("chốt bài: chấm lại toàn bộ, tạo summary, status completed", () => {
    const deck = makeDeck();
    let session = createStudySession({ id: "s1", deck, mode: "exam", now: NOW });
    session = applyAnswer(session, deck, "q1", { userAnswer: true, timeSpentMs: 1000 }, NOW);
    session = applyAnswer(session, deck, "q2", { userAnswer: true, timeSpentMs: 3000 }, NOW);
    const done = finalizeSession(session, deck, "2026-12-01T10:10:00.000Z");
    expect(done.status).toBe("completed");
    expect(done.completedAt).toBe("2026-12-01T10:10:00.000Z");
    expect(done.summary).toMatchObject({ totalQuestions: 4, correctCount: 1, accuracy: 0.25 });
  });
});

describe("getWrongQuestionIds & createRetrySession", () => {
  function completedSession() {
    const deck = makeDeck();
    let session = createStudySession({ id: "s1", deck, mode: "exam", now: NOW });
    session = applyAnswer(session, deck, "q1", { userAnswer: true }, NOW);
    session = applyAnswer(session, deck, "q2", { userAnswer: true }, NOW);
    session = applyAnswer(session, deck, "q3", { userAnswer: true }, NOW);
    return { deck, session: finalizeSession(session, deck, NOW) };
  }

  it("lấy câu sai và câu chưa trả lời", () => {
    const { session } = completedSession();
    expect(getWrongQuestionIds(session)).toEqual(["q2", "q4"]);
  });

  it("tạo phiên mới chỉ gồm câu sai đã xáo trộn, chế độ practice", () => {
    const { deck, session } = completedSession();
    const retry = createRetrySession({ id: "s2", deck, source: session, now: NOW, rng: () => 0 });
    expect(retry).not.toBeNull();
    expect(retry?.id).toBe("s2");
    expect(retry?.mode).toBe("practice");
    expect([...(retry?.questionOrder ?? [])].sort()).toEqual(["q2", "q4"]);
    expect(retry?.questionOrder).toEqual(["q4", "q2"]);
  });

  it("trả về null khi không có câu sai", () => {
    const deck = makeDeck();
    let session = createStudySession({ id: "s1", deck, mode: "practice", now: NOW });
    deck.questions.forEach((q) => {
      if (q.type === "true_false") {
        session = applyAnswer(session, deck, q.id, { userAnswer: q.answer }, NOW);
      }
    });
    const done = finalizeSession(session, deck, NOW);
    expect(createRetrySession({ id: "s2", deck, source: done, now: NOW })).toBeNull();
  });

  it("giữ chế độ mistake_blitz nếu phiên gốc là mistake_blitz", () => {
    const { deck, session } = completedSession();
    const retry = createRetrySession({ id: "s3", deck, source: { ...session, mode: "mistake_blitz" }, now: NOW });
    expect(retry?.mode).toBe("mistake_blitz");
  });

  it("gán parentSessionId về phiên gốc kể cả khi tạo phiên làm lại nối tiếp từ phiên làm lại trước đó", () => {
    const { deck, session } = completedSession();
    const retry1 = createRetrySession({ id: "s2", deck, source: session, now: NOW });
    expect(retry1?.parentSessionId).toBe("s1");
    if (!retry1) throw new Error("Expected retry1");

    const retry1Answered = applyAnswer(retry1, deck, "q2", { userAnswer: false }, NOW);
    const retry1Done = finalizeSession(retry1Answered, deck, NOW);
    const retry2 = createRetrySession({ id: "s3", deck, source: retry1Done, now: NOW });
    expect(retry2?.parentSessionId).toBe("s1");
  });
});
