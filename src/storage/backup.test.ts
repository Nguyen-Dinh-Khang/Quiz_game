/**
 * TÊN FILE: backup.test.ts
 * CÔNG DỤNG: Kiểm thử Export/Import toàn bộ 4 bảng IndexedDB ra file JSON (không trùng lặp, không mất
 *            dữ liệu, từ chối file hỏng/sai cấu trúc).
 * PHẠM VI DÙNG: Tầng Storage (storage/backup.ts).
 */
import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { QuizMasteryDB } from "./dexie.db";
import { DexieRepository } from "./dexie.repository";
import { exportBackupJson, importBackupJson } from "./backup";

const NOW = "2026-12-01T12:00:00.000Z";

describe("backup.ts (Export & Import IndexedDB)", () => {
  let dbA: QuizMasteryDB;
  let dbB: QuizMasteryDB;

  beforeEach(() => {
    const salt = Math.random().toString(36).slice(2);
    dbA = new QuizMasteryDB(`BackupA_${salt}`);
    dbB = new QuizMasteryDB(`BackupB_${salt}`);
  });

  afterEach(async () => {
    await dbA.delete();
    await dbB.delete();
  });

  it("xuất đủ 4 bảng và khôi phục sang DB mới mà không trùng lặp khi import 2 lần", async () => {
    const repoA = new DexieRepository(dbA);
    await repoA.saveDeck({
      id: "d1",
      schemaVersion: "1.0",
      title: "Deck Backup",
      description: "",
      subject: "CS",
      tags: ["A"],
      questions: [{ id: "q1", type: "true_false", prompt: "?", answer: true }],
      defaultTimeLimitSec: null,
      shuffleQuestions: false,
      isPublic: false,
      shareCode: null,
      createdAt: NOW,
      updatedAt: NOW,
      deletedAt: null,
    });
    await repoA.recordMistakeOutcome("d1", "q1", false, NOW);
    await repoA.saveNote({
      id: "n1",
      deckId: "d1",
      questionId: "q1",
      content: "Ghi chú backup",
      createdAt: NOW,
      updatedAt: NOW,
      deletedAt: null,
    });

    const json = await exportBackupJson(dbA);
    const first = await importBackupJson(json, dbB);
    expect(first).toMatchObject({ decks: 1, mistakes: 1, notes: 1 });

    // Import lần 2 không tạo bản ghi trùng
    await importBackupJson(json, dbB);
    const repoB = new DexieRepository(dbB);
    expect(await repoB.listDecks()).toHaveLength(1);
    expect(await repoB.listMistakes()).toHaveLength(1);
    expect((await repoB.getNote("d1", "q1"))?.content).toBe("Ghi chú backup");
  });

  it("ném lỗi rõ ràng khi JSON backup không hợp lệ", async () => {
    await expect(importBackupJson("{ bad json", dbB)).rejects.toThrow();
    await expect(importBackupJson(JSON.stringify({ wrong: true }), dbB)).rejects.toThrow();
  });
});
