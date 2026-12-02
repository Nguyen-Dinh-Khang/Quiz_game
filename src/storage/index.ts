/**
 * TÊN FILE: index.ts
 * CÔNG DỤNG: Điểm xuất duy nhất của tầng Storage — cung cấp singleton storageRepository và helper
 *            chuyển ValidatedDeckFile sang Deck hoàn chỉnh (kèm sinh UUID an toàn).
 * PHẠM VI DÙNG: Các Custom Hooks trong src/hooks/.
 */
import type { Deck, ValidatedDeckFile } from "@/types/deck";
import { CachedStorageRepository } from "./cached.repository";
import { DexieRepository } from "./dexie.repository";

export type { StorageRepository } from "./repository";

export const storageRepository = new CachedStorageRepository(new DexieRepository());

/** Hủy toàn bộ bộ nhớ đệm RAM (gọi sau khi Restore Backup hoặc Cloud Sync ghi hàng loạt). */
export function invalidateStorageCache(): void {
  storageRepository.invalidateAll();
}

/** Sinh mã UUID v4 (dùng crypto.randomUUID khi có sẵn). */
export function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Chuyển dữ liệu bộ đề đã qua Zod validator thành bản ghi Deck để lưu vào Repository.
 * @param validated Bộ đề đã validate thành công.
 * @param existingDeck Nếu đang ghi đè bộ đề cùng id, giữ lại createdAt cũ.
 * @returns Bản ghi Deck đầy đủ timestamps.
 */
export function buildDeckRecord(validated: ValidatedDeckFile, existingDeck?: Deck | null): Deck {
  const now = new Date().toISOString();
  return {
    id: validated.meta.id ?? existingDeck?.id ?? generateId(),
    schemaVersion: validated.schemaVersion,
    title: validated.meta.title,
    description: validated.meta.description ?? "",
    subject: validated.meta.subject ?? "Tổng hợp",
    tags: validated.meta.tags ?? [],
    questions: validated.questions,
    defaultTimeLimitSec: validated.meta.defaultTimeLimitSec ?? null,
    shuffleQuestions: validated.meta.shuffleQuestions ?? false,
    isPublic: existingDeck?.isPublic ?? false,
    shareCode: existingDeck?.shareCode ?? null,
    createdAt: existingDeck?.createdAt ?? now,
    updatedAt: now,
    deletedAt: null,
  };
}

/**
 * Tải nội dung JSON từ URL (GitHub Raw, Gist hoặc endpoint JSON công khai).
 * Đặt tại tầng Storage để UI Component không gọi fetch() trực tiếp.
 * @param url Đường dẫn HTTPS tới file .json.
 * @returns Chuỗi nội dung file JSON.
 */
export async function fetchDeckJsonFromUrl(url: string): Promise<string> {
  const trimmed = url.trim();
  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
    throw new Error("URL phải bắt đầu bằng http:// hoặc https://");
  }
  const response = await fetch(trimmed);
  if (!response.ok) {
    throw new Error(`Không tải được URL (HTTP ${response.status})`);
  }
  return response.text();
}
