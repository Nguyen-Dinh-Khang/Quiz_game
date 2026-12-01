/**
 * TÊN FILE: repository.ts
 * CÔNG DỤNG: Interface StorageRepository trừu tượng hóa tầng lưu trữ Local-First (IndexedDB)
 *            cho đầy đủ 4 collection: decks, studySessions, mistakes và notes.
 * PHẠM VI DÙNG: Tầng Storage và các Custom Hooks (hooks/*).
 */
import type { Deck } from "@/types/deck";
import type { Mistake } from "@/types/mistake";
import type { Note } from "@/types/note";
import type { StudySession } from "@/types/session";

export interface StorageRepository {
  /** Lấy toàn bộ bộ đề chưa bị xóa mềm, sắp xếp mới nhất trước. */
  listDecks(): Promise<Deck[]>;
  /** Lấy chi tiết 1 bộ đề theo id (trả null nếu không tồn tại hoặc đã xóa). */
  getDeck(id: string): Promise<Deck | null>;
  /** Tạo mới hoặc cập nhật bộ đề (tự gắn syncStatus = 'pending'). */
  saveDeck(deck: Deck): Promise<void>;
  /** Xóa mềm bộ đề bằng cách gắn deletedAt. */
  deleteDeck(id: string): Promise<void>;

  /** Lấy danh sách phiên học chưa bị xóa mềm, có thể lọc theo deckId. */
  listSessions(deckId?: string): Promise<StudySession[]>;
  /** Lấy chi tiết 1 phiên học theo id. */
  getSession(id: string): Promise<StudySession | null>;
  /** Tạo mới hoặc cập nhật phiên học (auto-save liên tục trong lúc làm bài). */
  saveSession(session: StudySession): Promise<void>;
  /** Xóa mềm phiên học. */
  deleteSession(id: string): Promise<void>;

  /** Lấy danh sách sổ tay câu sai chưa xóa mềm (có thể lọc theo deckId). */
  listMistakes(deckId?: string): Promise<Mistake[]>;
  /** Ghi nhận kết quả 1 lần trả lời câu hỏi vào sổ câu sai & cập nhật Mistake Graduation. */
  recordMistakeOutcome(deckId: string, questionId: string, isCorrect: boolean, now?: string): Promise<Mistake | null>;
  /** Lưu đè trực tiếp 1 bản ghi Mistake. */
  saveMistake(mistake: Mistake): Promise<void>;
  /** Xóa mềm 1 bản ghi Mistake. */
  deleteMistake(id: string): Promise<void>;

  /** Lấy ghi chú cá nhân của cặp (deckId, questionId). */
  getNote(deckId: string, questionId: string): Promise<Note | null>;
  /** Lấy tất cả ghi chú cá nhân chưa bị xóa mềm. */
  listNotes(): Promise<Note[]>;
  /** Tạo mới hoặc cập nhật ghi chú cá nhân. */
  saveNote(note: Note): Promise<Note>;
  /** Xóa mềm ghi chú cá nhân. */
  deleteNote(id: string): Promise<void>;
}
