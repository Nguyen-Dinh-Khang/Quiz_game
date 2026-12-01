/**
 * TÊN FILE: dexie.db.ts
 * CÔNG DỤNG: Định nghĩa cơ sở dữ liệu IndexedDB (Dexie.js) cho Quiz Mastery Web với đúng schema
 *            và chỉ mục từ structure/02-database-and-sync.md (decks, studySessions, mistakes, notes, syncMeta).
 * PHẠM VI DÙNG: Tầng Storage (dexie.repository.ts, sync.service.ts, backup.ts).
 */
import Dexie, { type EntityTable } from "dexie";
import type { LocalDeck } from "@/types/deck";
import type { LocalMistake } from "@/types/mistake";
import type { LocalNote } from "@/types/note";
import type { LocalStudySession } from "@/types/session";

/** Siêu dữ liệu đồng bộ cục bộ (không đẩy lên Cloud). */
export interface SyncMetaRecord {
  key: string;
  lastSyncedAt: string | null;
  lastUserId: string | null;
}

export class QuizMasteryDB extends Dexie {
  decks!: EntityTable<LocalDeck, "id">;
  studySessions!: EntityTable<LocalStudySession, "id">;
  mistakes!: EntityTable<LocalMistake, "id">;
  notes!: EntityTable<LocalNote, "id">;
  syncMeta!: EntityTable<SyncMetaRecord, "key">;

  constructor(name = "QuizMasteryDB") {
    super(name);
    this.version(1).stores({
      decks: "id, subject, *tags, updatedAt, deletedAt, syncStatus",
      studySessions: "id, deckId, status, mode, startedAt, updatedAt, deletedAt, syncStatus",
      mistakes: "id, deckId, questionId, isMastered, nextReviewAt, updatedAt, deletedAt, syncStatus",
      notes: "id, [deckId+questionId], updatedAt, deletedAt, syncStatus",
      syncMeta: "key",
    });
  }
}

let dbInstance: QuizMasteryDB | null = null;

/**
 * Lấy singleton QuizMasteryDB (khởi tạo lười để an toàn khi SSR/Node).
 * @returns Instance Dexie IndexedDB.
 */
export function getQuizDb(): QuizMasteryDB {
  if (!dbInstance) {
    dbInstance = new QuizMasteryDB();
  }
  return dbInstance;
}
