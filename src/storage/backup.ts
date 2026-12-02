/**
 * TÊN FILE: backup.ts
 * CÔNG DỤNG: Xuất (Export) và Khôi phục (Import) toàn bộ 4 bảng dữ liệu cục bộ IndexedDB
 *            (`decks`, `studySessions`, `mistakes`, `notes`) ra file JSON an toàn, không trùng lặp.
 * PHẠM VI DÙNG: Trang Cài đặt (/settings) và kiểm thử backup.test.ts.
 */
import { z } from "zod";
import type { Deck, LocalDeck } from "@/types/deck";
import type { LocalMistake, Mistake } from "@/types/mistake";
import type { LocalNote, Note } from "@/types/note";
import type { LocalStudySession, StudySession } from "@/types/session";
import { getQuizDb, type QuizMasteryDB } from "./dexie.db";
import { invalidateStorageCache } from "./index";

const backupEnvelopeSchema = z.object({
  backupVersion: z.literal("1.0"),
  exportedAt: z.string(),
  data: z.object({
    decks: z.array(z.record(z.string(), z.unknown())),
    studySessions: z.array(z.record(z.string(), z.unknown())),
    mistakes: z.array(z.record(z.string(), z.unknown())),
    notes: z.array(z.record(z.string(), z.unknown())),
  }),
});

export interface BackupImportSummary {
  decks: number;
  studySessions: number;
  mistakes: number;
  notes: number;
}

function stripSync<T extends { syncStatus?: string }>(row: T): Omit<T, "syncStatus"> {
  const { syncStatus: _omit, ...rest } = row;
  void _omit;
  return rest;
}

/**
 * Xuất toàn bộ 4 bảng dữ liệu trong IndexedDB ra chuỗi JSON định dạng đẹp.
 * @param db Tùy chọn truyền instance DB (dùng trong unit test).
 * @returns Chuỗi JSON sao lưu chuẩn backupVersion "1.0".
 */
export async function exportBackupJson(db: QuizMasteryDB = getQuizDb()): Promise<string> {
  const [decks, studySessions, mistakes, notes] = await Promise.all([
    db.decks.toArray(),
    db.studySessions.toArray(),
    db.mistakes.toArray(),
    db.notes.toArray(),
  ]);

  return JSON.stringify(
    {
      backupVersion: "1.0",
      exportedAt: new Date().toISOString(),
      data: {
        decks: decks.map(stripSync),
        studySessions: studySessions.map(stripSync),
        mistakes: mistakes.map(stripSync),
        notes: notes.map(stripSync),
      },
    },
    null,
    2,
  );
}

/**
 * Khôi phục dữ liệu từ file JSON sao lưu vào IndexedDB bằng bulkPut (upsert theo id, không trùng lặp).
 * @param rawJson Chuỗi JSON đọc từ file sao lưu.
 * @param db Tùy chọn truyền instance DB (dùng trong unit test).
 * @returns Số lượng bản ghi đã khôi phục ở từng bảng.
 */
export async function importBackupJson(
  rawJson: string,
  db: QuizMasteryDB = getQuizDb(),
): Promise<BackupImportSummary> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson) as unknown;
  } catch {
    throw new Error("File sao lưu không phải định dạng JSON hợp lệ.");
  }

  const checked = backupEnvelopeSchema.safeParse(parsed);
  if (!checked.success) {
    throw new Error("Cấu trúc file sao lưu không đúng chuẩn Quiz Mastery backup v1.0.");
  }

  const decks: LocalDeck[] = checked.data.data.decks
    .filter((d): d is Record<string, unknown> & { id: string } => typeof d.id === "string")
    .map((d) => ({ ...(d as unknown as Deck), syncStatus: "pending" }));

  const studySessions: LocalStudySession[] = checked.data.data.studySessions
    .filter((s): s is Record<string, unknown> & { id: string } => typeof s.id === "string")
    .map((s) => ({ ...(s as unknown as StudySession), syncStatus: "pending" }));

  const mistakes: LocalMistake[] = checked.data.data.mistakes
    .filter((m): m is Record<string, unknown> & { id: string } => typeof m.id === "string")
    .map((m) => ({ ...(m as unknown as Mistake), syncStatus: "pending" }));

  const notes: LocalNote[] = checked.data.data.notes
    .filter((n): n is Record<string, unknown> & { id: string } => typeof n.id === "string")
    .map((n) => ({ ...(n as unknown as Note), syncStatus: "pending" }));

  await db.transaction("rw", db.decks, db.studySessions, db.mistakes, db.notes, async () => {
    if (decks.length > 0) await db.decks.bulkPut(decks);
    if (studySessions.length > 0) await db.studySessions.bulkPut(studySessions);
    if (mistakes.length > 0) await db.mistakes.bulkPut(mistakes);
    if (notes.length > 0) await db.notes.bulkPut(notes);
  });

  invalidateStorageCache();

  return {
    decks: decks.length,
    studySessions: studySessions.length,
    mistakes: mistakes.length,
    notes: notes.length,
  };
}
