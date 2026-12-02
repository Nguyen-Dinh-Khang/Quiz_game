/**
 * TÊN FILE: useDecks.ts
 * CÔNG DỤNG: Custom Hook quản lý thư viện bộ đề: tải danh sách bộ đề + phiên gần đây, nạp JSON từ
 *            file/text/URL, nạp bộ đề mẫu, xóa mềm bộ đề và khởi tạo phiên học mới.
 * PHẠM VI DÙNG: Trang Tổng quan (/) và Thư viện Bộ đề (/library).
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import sampleDeckData from "@/data/sample-deck.json";
import { createStudySession } from "@/engine/session";
import { validateDeckJson, type ValidationIssue } from "@/engine/validator";
import { buildDeckRecord, fetchDeckJsonFromUrl, generateId, storageRepository } from "@/storage";
import type { Deck } from "@/types/deck";
import type { StudyMode, StudySession } from "@/types/session";

export type ImportDeckOutcome =
  | { ok: true; deck: Deck }
  | { ok: false; issues: ValidationIssue[]; message?: string };

/**
 * Hook quản lý danh sách bộ đề và thao tác nạp/tạo phiên học.
 * @returns State (decks, sessions, loading, error) và các hàm nghiệp vụ.
 */
export function useDecks() {
  const cachedDecks = storageRepository.getCachedDecks();
  const cachedSessions = storageRepository.getCachedSessions();
  const hasWarmCache = cachedDecks !== null && cachedSessions !== null;

  const [decks, setDecks] = useState<Deck[]>(() => cachedDecks ?? []);
  const [sessions, setSessions] = useState<StudySession[]>(() => cachedSessions ?? []);
  const [loading, setLoading] = useState(!hasWarmCache);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const [loadedDecks, loadedSessions] = await Promise.all([
        storageRepository.listDecks(),
        storageRepository.listSessions(),
      ]);
      setDecks(loadedDecks);
      setSessions(loadedSessions);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể đọc dữ liệu từ IndexedDB");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const [loadedDecks, loadedSessions] = await Promise.all([
          storageRepository.listDecks(),
          storageRepository.listSessions(),
        ]);
        if (cancelled) return;
        setDecks(loadedDecks);
        setSessions(loadedSessions);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Không thể đọc dữ liệu từ IndexedDB");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  /**
   * Validate và lưu bộ đề từ chuỗi JSON hoặc object.
   * @param rawInput Chuỗi JSON hoặc object.
   * @returns Kết quả hợp lệ kèm Deck mới lưu hoặc danh sách lỗi từng câu.
   */
  const importFromJson = useCallback(
    async (rawInput: unknown): Promise<ImportDeckOutcome> => {
      const validation = validateDeckJson(rawInput);
      if (!validation.ok) {
        return { ok: false, issues: validation.errors };
      }
      const existing = validation.data.meta.id
        ? await storageRepository.getDeck(validation.data.meta.id)
        : null;
      const deck = buildDeckRecord(validation.data, existing);
      await storageRepository.saveDeck(deck);
      setDecks((prev) => [deck, ...prev.filter((d) => d.id !== deck.id)]);
      return { ok: true, deck };
    },
    [],
  );

  /**
   * Tải JSON từ URL công khai rồi validate và lưu vào thư viện.
   * @param url Đường dẫn file .json.
   * @returns Kết quả nạp bộ đề.
   */
  const importFromUrl = useCallback(
    async (url: string): Promise<ImportDeckOutcome> => {
      try {
        const text = await fetchDeckJsonFromUrl(url);
        return await importFromJson(text);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Không tải được JSON từ URL";
        return { ok: false, issues: [], message };
      }
    },
    [importFromJson],
  );

  /** Nạp bộ đề mẫu v1.0 có sẵn trong dự án. */
  const importSampleDeck = useCallback(async (): Promise<ImportDeckOutcome> => {
    return importFromJson(sampleDeckData);
  }, [importFromJson]);

  /** Xóa mềm 1 bộ đề khỏi thư viện. */
  const deleteDeck = useCallback(async (deckId: string): Promise<void> => {
    setDecks((prev) => prev.filter((d) => d.id !== deckId));
    await storageRepository.deleteDeck(deckId);
  }, []);

  /**
   * Tạo phiên học mới từ 1 bộ đề và lưu ngay vào IndexedDB.
   * @param deck Bộ đề nguồn.
   * @param mode Chế độ học ('practice' | 'exam').
   * @param shuffle Có xáo trộn câu hỏi không.
   * @returns Phiên học mới tạo.
   */
  const startSession = useCallback(
    async (deck: Deck, mode: StudyMode, shuffle?: boolean): Promise<StudySession> => {
      const session = createStudySession({
        id: generateId(),
        deck,
        mode,
        now: new Date().toISOString(),
        shuffle,
      });
      await storageRepository.saveSession(session);
      return session;
    },
    [],
  );

  return {
    decks,
    sessions,
    loading,
    error,
    refresh,
    importFromJson,
    importFromUrl,
    importSampleDeck,
    deleteDeck,
    startSession,
  };
}
