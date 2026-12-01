/**
 * TÊN FILE: note.ts
 * CÔNG DỤNG: Định nghĩa kiểu dữ liệu cho ghi chú cá nhân gắn vào từng câu hỏi (collection `notes`).
 * PHẠM VI DÙNG: Storage (dexie.repository.ts), PersonalNoteBox, trang /session/[id] và /mistakes.
 */
import type { SyncStatus } from "./deck";

/** Bản ghi collection `notes` (dùng chung IndexedDB & MongoDB). */
export interface Note {
  id: string;
  deckId: string;
  questionId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface LocalNote extends Note {
  syncStatus: SyncStatus;
}
