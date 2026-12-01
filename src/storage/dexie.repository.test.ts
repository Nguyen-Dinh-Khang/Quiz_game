/**
 * TÊN FILE: dexie.repository.test.ts
 * CÔNG DỤNG: Kiểm thử tích hợp DexieRepository trên môi trường Node (fake-indexeddb):
 *            CRUD decks, studySessions (auto-save & khôi phục in_progress), mistakes (Mistake Graduation)
 *            và notes (tạo/sửa/xóa mềm theo cặp deckId + questionId).
 * PHẠM VI DÙNG: Tầng Storage (storage/dexie.repository.ts).
 */
import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { QuizMasteryDB } from "./dexie.db";
import { DexieRepository } from "./dexie.repository";
import type { Deck } from "@/types/deck";
import type { StudySession } from "@/types/session";

const NOW = "2026-12-01T12:00:00.000Z";

function sampleDeck(id = "deck-1"): Deck {
  return {
    id,
    schemaVersion: "1.0",
    title: "Bộ đề Test DB",
    description: "Mô tả",
    subject: "CS",
    tags: ["Test"],
    questions: [{ id: "q1", type: "true_false", prompt: "1+1=2?", answer: true }],
    defaultTimeLimitSec: 300,
    shuffleQuestions: false,
    isPublic: false,
    shareCode: null,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
  };
}

function sampleSession(id = "sess-1", deckId = "deck-1"): StudySession {
  return {
    id,
    deckId,
    mode: "practice",
    status: "in_progress",
    questionOrder: ["q1"],
    answers: [
      {
        questionId: "q1",
        userAnswer: null,
        isCorrect: false,
        score: 0,
        timeSpentMs: 0,
        confidence: null,
        isFlagged: false,
        answeredAt: null,
      },
    ],
    summary: null,
    startedAt: NOW,
    completedAt: null,
    updatedAt: NOW,
    deletedAt: null,
  };
}

describe("DexieRepository (IndexedDB CRUD)", () => {
  let db: QuizMasteryDB;
  let repo: DexieRepository;

  beforeEach(() => {
    db = new QuizMasteryDB(`TestDB_${Math.random().toString(36).slice(2)}`);
    repo = new DexieRepository(db);
  });

  afterEach(async () => {
    await db.delete();
  });

  it("CRUD decks: lưu, đọc, liệt kê và xóa mềm", async () => {
    const deck = sampleDeck("d1");
    await repo.saveDeck(deck);

    const loaded = await repo.getDeck("d1");
    expect(loaded?.title).toBe("Bộ đề Test DB");
    expect((await repo.listDecks()).map((d) => d.id)).toEqual(["d1"]);

    await repo.deleteDeck("d1");
    expect(await repo.getDeck("d1")).toBeNull();
    expect(await repo.listDecks()).toEqual([]);

    // Xóa mềm vẫn giữ tombstone trong IndexedDB với syncStatus = pending
    const raw = await db.decks.get("d1");
    expect(raw?.deletedAt).not.toBeNull();
    expect(raw?.syncStatus).toBe("pending");
  });

  it("CRUD studySessions: auto-save & khôi phục phiên in_progress", async () => {
    const s1 = sampleSession("s1", "d1");
    await repo.saveSession(s1);

    // Giả lập auto-save sau khi người dùng trả lời câu 1
    const updated: StudySession = {
      ...s1,
      answers: [{ ...s1.answers[0], userAnswer: true, isCorrect: true, score: 1, timeSpentMs: 2500 }],
      updatedAt: "2026-12-01T12:01:00.000Z",
    };
    await repo.saveSession(updated);

    const restored = await repo.getSession("s1");
    expect(restored?.status).toBe("in_progress");
    expect(restored?.answers[0].userAnswer).toBe(true);
    expect(restored?.answers[0].timeSpentMs).toBe(2500);

    await repo.saveSession(sampleSession("s2", "d2"));
    expect((await repo.listSessions("d1")).map((s) => s.id)).toEqual(["s1"]);
    expect(await repo.listSessions()).toHaveLength(2);
  });

  it("mistakes: ghi nhận câu sai, tăng streak và tốt nghiệp sau 2 lần đúng liên tiếp", async () => {
    // Sai lần 1
    const m1 = await repo.recordMistakeOutcome("d1", "q1", false);
    expect(m1).toMatchObject({ wrongCount: 1, correctStreak: 0, isMastered: false });

    // Đúng lần 1 -> streak = 1, chưa tốt nghiệp
    const m2 = await repo.recordMistakeOutcome("d1", "q1", true);
    expect(m2).toMatchObject({ wrongCount: 1, correctStreak: 1, isMastered: false });

    // Đúng lần 2 -> tốt nghiệp!
    const m3 = await repo.recordMistakeOutcome("d1", "q1", true);
    expect(m3).toMatchObject({ wrongCount: 1, correctStreak: 2, isMastered: true });

    // Sai lại -> reset streak = 0, isMastered = false
    const m4 = await repo.recordMistakeOutcome("d1", "q1", false);
    expect(m4).toMatchObject({ wrongCount: 2, correctStreak: 0, isMastered: false });

    const all = await repo.listMistakes();
    expect(all).toHaveLength(1);
    expect(all[0].wrongCount).toBe(2);
  });

  it("notes: tạo mới, đọc theo (deckId, questionId), cập nhật và xóa mềm", async () => {
    const saved = await repo.saveNote({
      id: "n1",
      deckId: "d1",
      questionId: "q1",
      content: "Mẹo nhớ: 1 + 1 = 2",
      createdAt: NOW,
      updatedAt: NOW,
      deletedAt: null,
    });
    expect(saved.content).toBe("Mẹo nhớ: 1 + 1 = 2");

    const loaded = await repo.getNote("d1", "q1");
    expect(loaded?.id).toBe("n1");

    await repo.saveNote({ ...saved, content: "Đã cập nhật ghi chú" });
    expect((await repo.getNote("d1", "q1"))?.content).toBe("Đã cập nhật ghi chú");

    await repo.deleteNote("n1");
    expect(await repo.getNote("d1", "q1")).toBeNull();
  });
});
