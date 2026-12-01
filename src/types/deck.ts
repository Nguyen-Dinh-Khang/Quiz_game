/**
 * TÊN FILE: deck.ts
 * CÔNG DỤNG: Định nghĩa schema file JSON bộ đề (phần header: schemaVersion + meta) và kiểu bản ghi Deck
 *            lưu trong collection `decks` (dùng chung IndexedDB & MongoDB).
 * PHẠM VI DÙNG: Engine validator, Storage repository, trang /library.
 */
import { z } from "zod";
import type { Question } from "./question";

export const deckMetaSchema = z.object({
  id: z.string().trim().min(1).optional(),
  title: z.string({ error: '"meta.title" phải là chuỗi' }).trim().min(1, { error: '"meta.title" không được để trống' }),
  description: z.string().optional(),
  subject: z.string().optional(),
  tags: z.array(z.string(), { error: '"meta.tags" phải là mảng chuỗi' }).optional(),
  defaultTimeLimitSec: z
    .number({ error: '"meta.defaultTimeLimitSec" phải là số giây' })
    .int()
    .positive({ error: '"meta.defaultTimeLimitSec" phải lớn hơn 0' })
    .nullable()
    .optional(),
  shuffleQuestions: z.boolean().optional(),
});

/** Header của file JSON bộ đề; `questions` được validate từng câu riêng qua Registry. */
export const deckFileHeaderSchema = z.object({
  schemaVersion: z.literal("1.0", { error: '"schemaVersion" bắt buộc và phải là "1.0"' }),
  meta: deckMetaSchema,
  questions: z
    .array(z.unknown(), { error: '"questions" phải là mảng câu hỏi' })
    .min(1, { error: '"questions" cần ít nhất 1 câu hỏi' }),
});

export type DeckMeta = z.infer<typeof deckMetaSchema>;

/** Dữ liệu bộ đề sau khi validate thành công (chưa gắn timestamps lưu trữ). */
export interface ValidatedDeckFile {
  schemaVersion: "1.0";
  meta: DeckMeta;
  questions: Question[];
}

export type SyncStatus = "pending" | "synced";

/** Bản ghi collection `decks`. */
export interface Deck {
  id: string;
  schemaVersion: string;
  title: string;
  description: string;
  subject: string;
  tags: string[];
  questions: Question[];
  defaultTimeLimitSec: number | null;
  shuffleQuestions: boolean;
  isPublic: boolean;
  shareCode: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

/** Bản ghi Deck tại IndexedDB (thêm trường cục bộ syncStatus). */
export interface LocalDeck extends Deck {
  syncStatus: SyncStatus;
}
