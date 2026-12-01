/**
 * TÊN FILE: dexie.repository.ts
 * CÔNG DỤNG: Triển khai StorageRepository dùng IndexedDB (Dexie.js) cho cả 4 collection:
 *            decks, studySessions, mistakes (Mistake Graduation) và notes.
 * PHẠM VI DÙNG: Tầng Storage (được export qua storage/index.ts).
 */
import { applyMistakeOutcome } from "@/engine/mistake";
import type { Deck, LocalDeck } from "@/types/deck";
import { buildMistakeId, type LocalMistake, type Mistake } from "@/types/mistake";
import type { LocalNote, Note } from "@/types/note";
import type { LocalStudySession, StudySession } from "@/types/session";
import { getQuizDb, type QuizMasteryDB } from "./dexie.db";
import type { StorageRepository } from "./repository";

function stripSyncStatus<T extends { syncStatus: string }>(record: T): Omit<T, "syncStatus"> {
  const { syncStatus: _omit, ...rest } = record;
  void _omit;
  return rest;
}

export class DexieRepository implements StorageRepository {
  private readonly dbFactory: () => QuizMasteryDB;

  constructor(db?: QuizMasteryDB) {
    this.dbFactory = db ? () => db : getQuizDb;
  }

  private get db(): QuizMasteryDB {
    return this.dbFactory();
  }

  /** Lấy danh sách bộ đề đang hoạt động, sắp xếp theo updatedAt giảm dần. */
  async listDecks(): Promise<Deck[]> {
    const rows = await this.db.decks.toArray();
    return rows
      .filter((d) => d.deletedAt === null)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map(stripSyncStatus);
  }

  /** Lấy chi tiết 1 bộ đề theo id. */
  async getDeck(id: string): Promise<Deck | null> {
    const row = await this.db.decks.get(id);
    if (!row || row.deletedAt !== null) return null;
    return stripSyncStatus(row);
  }

  /** Lưu hoặc cập nhật bộ đề vào IndexedDB và gắn cờ chờ đồng bộ. */
  async saveDeck(deck: Deck): Promise<void> {
    const localRecord: LocalDeck = { ...deck, syncStatus: "pending" };
    await this.db.decks.put(localRecord);
  }

  /** Xóa mềm bộ đề (gắn deletedAt & updatedAt) để đồng bộ đa thiết bị. */
  async deleteDeck(id: string): Promise<void> {
    const existing = await this.db.decks.get(id);
    if (!existing) return;
    const now = new Date().toISOString();
    await this.db.decks.put({ ...existing, deletedAt: now, updatedAt: now, syncStatus: "pending" });
  }

  /** Lấy danh sách phiên học đang hoạt động, sắp xếp theo startedAt giảm dần. */
  async listSessions(deckId?: string): Promise<StudySession[]> {
    const rows = deckId
      ? await this.db.studySessions.where("deckId").equals(deckId).toArray()
      : await this.db.studySessions.toArray();
    return rows
      .filter((s) => s.deletedAt === null)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .map(stripSyncStatus);
  }

  /** Lấy chi tiết 1 phiên học theo id. */
  async getSession(id: string): Promise<StudySession | null> {
    const row = await this.db.studySessions.get(id);
    if (!row || row.deletedAt !== null) return null;
    return stripSyncStatus(row);
  }

  /** Lưu hoặc cập nhật phiên học (auto-save) với syncStatus = 'pending'. */
  async saveSession(session: StudySession): Promise<void> {
    const localRecord: LocalStudySession = { ...session, syncStatus: "pending" };
    await this.db.studySessions.put(localRecord);
  }

  /** Xóa mềm phiên học. */
  async deleteSession(id: string): Promise<void> {
    const existing = await this.db.studySessions.get(id);
    if (!existing) return;
    const now = new Date().toISOString();
    await this.db.studySessions.put({ ...existing, deletedAt: now, updatedAt: now, syncStatus: "pending" });
  }

  /** Lấy danh sách câu sai đang hoạt động, sắp xếp theo lastWrongAt mới nhất trước. */
  async listMistakes(deckId?: string): Promise<Mistake[]> {
    const rows = deckId
      ? await this.db.mistakes.where("deckId").equals(deckId).toArray()
      : await this.db.mistakes.toArray();
    return rows
      .filter((m) => m.deletedAt === null)
      .sort((a, b) => b.lastWrongAt.localeCompare(a.lastWrongAt))
      .map(stripSyncStatus);
  }

  /**
   * Ghi nhận kết quả trả lời vào sổ câu sai và cập nhật trạng thái tốt nghiệp (Mistake Graduation).
   * @param deckId Mã bộ đề.
   * @param questionId Mã câu hỏi.
   * @param isCorrect true nếu trả lời đúng.
   * @param now Mốc thời gian ISO (mặc định hiện tại).
   * @returns Bản ghi Mistake sau cập nhật hoặc null nếu câu chưa từng sai và vừa làm đúng.
   */
  async recordMistakeOutcome(
    deckId: string,
    questionId: string,
    isCorrect: boolean,
    now = new Date().toISOString(),
  ): Promise<Mistake | null> {
    const id = buildMistakeId(deckId, questionId);
    const existingRow = await this.db.mistakes.get(id);
    const existing = existingRow && existingRow.deletedAt === null ? stripSyncStatus(existingRow) : null;
    const next = applyMistakeOutcome(existing, deckId, questionId, isCorrect, now);
    if (!next) return null;
    const localRecord: LocalMistake = { ...next, syncStatus: "pending" };
    await this.db.mistakes.put(localRecord);
    return next;
  }

  /** Lưu đè trực tiếp 1 bản ghi Mistake. */
  async saveMistake(mistake: Mistake): Promise<void> {
    const localRecord: LocalMistake = { ...mistake, syncStatus: "pending" };
    await this.db.mistakes.put(localRecord);
  }

  /** Xóa mềm 1 bản ghi Mistake. */
  async deleteMistake(id: string): Promise<void> {
    const existing = await this.db.mistakes.get(id);
    if (!existing) return;
    const now = new Date().toISOString();
    await this.db.mistakes.put({ ...existing, deletedAt: now, updatedAt: now, syncStatus: "pending" });
  }

  /** Lấy ghi chú cá nhân cho 1 câu hỏi cụ thể. */
  async getNote(deckId: string, questionId: string): Promise<Note | null> {
    const rows = await this.db.notes.where("[deckId+questionId]").equals([deckId, questionId]).toArray();
    const active = rows.find((n) => n.deletedAt === null);
    return active ? stripSyncStatus(active) : null;
  }

  /** Lấy tất cả ghi chú cá nhân đang hoạt động. */
  async listNotes(): Promise<Note[]> {
    const rows = await this.db.notes.toArray();
    return rows
      .filter((n) => n.deletedAt === null)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map(stripSyncStatus);
  }

  /** Tạo mới hoặc cập nhật ghi chú cá nhân. */
  async saveNote(note: Note): Promise<Note> {
    const localRecord: LocalNote = { ...note, syncStatus: "pending" };
    await this.db.notes.put(localRecord);
    return note;
  }

  /** Xóa mềm ghi chú cá nhân. */
  async deleteNote(id: string): Promise<void> {
    const existing = await this.db.notes.get(id);
    if (!existing) return;
    const now = new Date().toISOString();
    await this.db.notes.put({ ...existing, deletedAt: now, updatedAt: now, syncStatus: "pending" });
  }
}
