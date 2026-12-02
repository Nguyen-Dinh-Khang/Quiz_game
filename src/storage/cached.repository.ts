/**
 * TÊN FILE: cached.repository.ts
 * CÔNG DỤNG: Lớp Decorator bọc StorageRepository bổ sung bộ nhớ đệm trong RAM (In-Memory Cache)
 *            và gộp request song song (in-flight deduplication) để chuyển trang đạt tốc độ ~0ms,
 *            tự động hủy cache khi phát sinh thao tác ghi/xóa dữ liệu.
 * PHẠM VI DÙNG: Tầng Storage (được khởi tạo làm singleton tại storage/index.ts).
 */
import type { Deck } from "@/types/deck";
import type { Mistake } from "@/types/mistake";
import type { Note } from "@/types/note";
import type { StudySession } from "@/types/session";
import type { StorageRepository } from "./repository";

export class CachedStorageRepository implements StorageRepository {
  private readonly inner: StorageRepository;

  private decksCache: Deck[] | null = null;
  private decksInflight: Promise<Deck[]> | null = null;

  private sessionsCache: StudySession[] | null = null;
  private sessionsInflight: Promise<StudySession[]> | null = null;

  private mistakesCache: Mistake[] | null = null;
  private mistakesInflight: Promise<Mistake[]> | null = null;

  constructor(inner: StorageRepository) {
    this.inner = inner;
  }

  /** Trả về snapshot danh sách bộ đề đang lưu trong RAM (hoặc null nếu chưa tải). */
  getCachedDecks(): Deck[] | null {
    return this.decksCache;
  }

  /** Trả về snapshot danh sách phiên học đang lưu trong RAM (hoặc null nếu chưa tải). */
  getCachedSessions(): StudySession[] | null {
    return this.sessionsCache;
  }

  /** Trả về snapshot danh sách câu sai đang lưu trong RAM (hoặc null nếu chưa tải). */
  getCachedMistakes(): Mistake[] | null {
    return this.mistakesCache;
  }

  /** Hủy toàn bộ bộ nhớ đệm (dùng sau khi Restore Backup hoặc Cloud Sync). */
  invalidateAll(): void {
    this.decksCache = null;
    this.sessionsCache = null;
    this.mistakesCache = null;
  }

  async listDecks(): Promise<Deck[]> {
    if (this.decksCache !== null) return this.decksCache;
    if (!this.decksInflight) {
      this.decksInflight = this.inner
        .listDecks()
        .then((rows) => {
          this.decksCache = rows;
          return rows;
        })
        .finally(() => {
          this.decksInflight = null;
        });
    }
    return this.decksInflight;
  }

  async getDeck(id: string): Promise<Deck | null> {
    if (this.decksCache !== null) {
      return this.decksCache.find((d) => d.id === id) ?? null;
    }
    return this.inner.getDeck(id);
  }

  async saveDeck(deck: Deck): Promise<void> {
    await this.inner.saveDeck(deck);
    this.decksCache = null;
  }

  async deleteDeck(id: string): Promise<void> {
    await this.inner.deleteDeck(id);
    this.decksCache = null;
  }

  async listSessions(deckId?: string): Promise<StudySession[]> {
    if (deckId) {
      if (this.sessionsCache !== null) {
        return this.sessionsCache.filter((s) => s.deckId === deckId);
      }
      return this.inner.listSessions(deckId);
    }
    if (this.sessionsCache !== null) return this.sessionsCache;
    if (!this.sessionsInflight) {
      this.sessionsInflight = this.inner
        .listSessions()
        .then((rows) => {
          this.sessionsCache = rows;
          return rows;
        })
        .finally(() => {
          this.sessionsInflight = null;
        });
    }
    return this.sessionsInflight;
  }

  async getSession(id: string): Promise<StudySession | null> {
    if (this.sessionsCache !== null) {
      return this.sessionsCache.find((s) => s.id === id) ?? null;
    }
    return this.inner.getSession(id);
  }

  async saveSession(session: StudySession): Promise<void> {
    await this.inner.saveSession(session);
    this.sessionsCache = null;
  }

  async deleteSession(id: string): Promise<void> {
    await this.inner.deleteSession(id);
    this.sessionsCache = null;
  }

  async listMistakes(deckId?: string): Promise<Mistake[]> {
    if (deckId) {
      if (this.mistakesCache !== null) {
        return this.mistakesCache.filter((m) => m.deckId === deckId);
      }
      return this.inner.listMistakes(deckId);
    }
    if (this.mistakesCache !== null) return this.mistakesCache;
    if (!this.mistakesInflight) {
      this.mistakesInflight = this.inner
        .listMistakes()
        .then((rows) => {
          this.mistakesCache = rows;
          return rows;
        })
        .finally(() => {
          this.mistakesInflight = null;
        });
    }
    return this.mistakesInflight;
  }

  async recordMistakeOutcome(
    deckId: string,
    questionId: string,
    isCorrect: boolean,
    now?: string,
  ): Promise<Mistake | null> {
    const result = await this.inner.recordMistakeOutcome(deckId, questionId, isCorrect, now);
    this.mistakesCache = null;
    return result;
  }

  async saveMistake(mistake: Mistake): Promise<void> {
    await this.inner.saveMistake(mistake);
    this.mistakesCache = null;
  }

  async deleteMistake(id: string): Promise<void> {
    await this.inner.deleteMistake(id);
    this.mistakesCache = null;
  }

  async getNote(deckId: string, questionId: string): Promise<Note | null> {
    return this.inner.getNote(deckId, questionId);
  }

  async listNotes(): Promise<Note[]> {
    return this.inner.listNotes();
  }

  async saveNote(note: Note): Promise<Note> {
    return this.inner.saveNote(note);
  }

  async deleteNote(id: string): Promise<void> {
    return this.inner.deleteNote(id);
  }
}
