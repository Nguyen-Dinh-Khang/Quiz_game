/**
 * TÊN FILE: cached.repository.test.ts
 * CÔNG DỤNG: Kiểm thử đơn vị cho CachedStorageRepository — xác minh cache hit, gộp request song song
 *            (in-flight deduplication), snapshot đồng bộ và tự động hủy cache khi ghi/xóa.
 * PHẠM VI DÙNG: Kiểm thử tầng Storage (Vitest).
 */
import { describe, expect, it, vi } from "vitest";
import type { Deck } from "@/types/deck";
import type { Mistake } from "@/types/mistake";
import type { StudySession } from "@/types/session";
import { CachedStorageRepository } from "./cached.repository";
import type { StorageRepository } from "./repository";

function createMockDeck(id: string): Deck {
  const now = "2026-12-01T00:00:00.000Z";
  return {
    id,
    schemaVersion: "1.0",
    title: `Deck ${id}`,
    description: "",
    subject: "CNTT",
    tags: ["test"],
    questions: [],
    defaultTimeLimitSec: null,
    shuffleQuestions: false,
    isPublic: false,
    shareCode: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}

function createMockSession(id: string): StudySession {
  const now = "2026-12-01T00:00:00.000Z";
  return {
    id,
    deckId: "d1",
    mode: "practice",
    status: "completed",
    questionOrder: [],
    answers: [],
    summary: null,
    startedAt: now,
    completedAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}

function createMockMistake(id: string): Mistake {
  const now = "2026-12-01T00:00:00.000Z";
  return {
    id,
    deckId: "d1",
    questionId: "q1",
    wrongCount: 1,
    correctStreak: 0,
    isMastered: false,
    nextReviewAt: now,
    easeFactor: 2.5,
    intervalDays: 1,
    lastWrongAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}

function createMockRepo() {
  const decks = [createMockDeck("d1")];
  const sessions = [createMockSession("s1")];
  const mistakes = [createMockMistake("d1_q1")];

  const repo: StorageRepository = {
    listDecks: vi.fn(async () => decks),
    getDeck: vi.fn(async (id: string) => decks.find((d) => d.id === id) ?? null),
    saveDeck: vi.fn(async () => undefined),
    deleteDeck: vi.fn(async () => undefined),
    listSessions: vi.fn(async () => sessions),
    getSession: vi.fn(async (id: string) => sessions.find((s) => s.id === id) ?? null),
    saveSession: vi.fn(async () => undefined),
    deleteSession: vi.fn(async () => undefined),
    listMistakes: vi.fn(async () => mistakes),
    recordMistakeOutcome: vi.fn(async () => mistakes[0]),
    saveMistake: vi.fn(async () => undefined),
    deleteMistake: vi.fn(async () => undefined),
    getNote: vi.fn(async () => null),
    listNotes: vi.fn(async () => []),
    saveNote: vi.fn(async (note) => note),
    deleteNote: vi.fn(async () => undefined),
  };

  return { repo, decks, sessions, mistakes };
}

describe("CachedStorageRepository", () => {
  it("trả về cache hit và cung cấp snapshot đồng bộ sau lần đọc đầu tiên", async () => {
    const { repo } = createMockRepo();
    const cached = new CachedStorageRepository(repo);

    expect(cached.getCachedDecks()).toBeNull();
    expect(cached.getCachedSessions()).toBeNull();
    expect(cached.getCachedMistakes()).toBeNull();

    const first = await cached.listDecks();
    const second = await cached.listDecks();

    expect(first).toHaveLength(1);
    expect(second).toBe(first);
    expect(repo.listDecks).toHaveBeenCalledTimes(1);
    expect(cached.getCachedDecks()).toBe(first);
  });

  it("gộp các lời gọi listDecks song song thành 1 truy vấn xuống tầng lưu trữ", async () => {
    const { repo } = createMockRepo();
    const cached = new CachedStorageRepository(repo);

    const [a, b] = await Promise.all([cached.listDecks(), cached.listDecks()]);
    expect(a).toBe(b);
    expect(repo.listDecks).toHaveBeenCalledTimes(1);
  });

  it("hủy cache tương ứng khi ghi/xóa bộ đề, phiên học hoặc câu sai", async () => {
    const { repo, decks, sessions, mistakes } = createMockRepo();
    const cached = new CachedStorageRepository(repo);

    await Promise.all([cached.listDecks(), cached.listSessions(), cached.listMistakes()]);
    expect(cached.getCachedDecks()).not.toBeNull();
    expect(cached.getCachedSessions()).not.toBeNull();
    expect(cached.getCachedMistakes()).not.toBeNull();

    await cached.saveDeck(decks[0]);
    expect(cached.getCachedDecks()).toBeNull();
    expect(cached.getCachedSessions()).not.toBeNull();

    await cached.saveSession(sessions[0]);
    expect(cached.getCachedSessions()).toBeNull();

    await cached.saveMistake(mistakes[0]);
    expect(cached.getCachedMistakes()).toBeNull();
  });

  it("hủy toàn bộ cache khi gọi invalidateAll()", async () => {
    const { repo } = createMockRepo();
    const cached = new CachedStorageRepository(repo);

    await Promise.all([cached.listDecks(), cached.listSessions(), cached.listMistakes()]);
    cached.invalidateAll();

    expect(cached.getCachedDecks()).toBeNull();
    expect(cached.getCachedSessions()).toBeNull();
    expect(cached.getCachedMistakes()).toBeNull();
  });
});
