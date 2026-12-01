/**
 * TÊN FILE: useAnalytics.ts
 * CÔNG DỤNG: Custom Hook tổng hợp dữ liệu học tập dài hạn cho Dashboard (/) và Thống kê (/analytics):
 *            Heatmap + Streak, Mastery Radar, Progress Line Series, Top chủ đề yếu và số câu sai cần ôn.
 * PHẠM VI DÙNG: Trang `/` và `/analytics`.
 */
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  buildMasteryRadar,
  buildProgressSeries,
  buildStudyHeatmap,
  buildWeakestTopics,
} from "@/engine/analytics";
import { storageRepository } from "@/storage";
import type { Deck } from "@/types/deck";
import type { Mistake } from "@/types/mistake";
import type { StudySession } from "@/types/session";

/**
 * Hook tải dữ liệu tổng hợp từ IndexedDB qua StorageRepository.
 * @returns Dữ liệu đã tính toán cho các biểu đồ và thẻ tổng quan.
 */
export function useAnalytics() {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [referenceIso, setReferenceIso] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [loadedDecks, loadedSessions, loadedMistakes] = await Promise.all([
          storageRepository.listDecks(),
          storageRepository.listSessions(),
          storageRepository.listMistakes(),
        ]);
        if (cancelled) return;
        setDecks(loadedDecks);
        setSessions(loadedSessions);
        setMistakes(loadedMistakes);
        setReferenceIso(new Date().toISOString());
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Không thể tải dữ liệu thống kê.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const heatmap = useMemo(
    () => (referenceIso ? buildStudyHeatmap(sessions, 84, referenceIso) : { cells: [], currentStreak: 0, totalAnswered: 0 }),
    [sessions, referenceIso],
  );
  const radarData = useMemo(() => buildMasteryRadar(sessions, decks), [sessions, decks]);
  const weakestTopics = useMemo(() => buildWeakestTopics(sessions, decks), [sessions, decks]);
  const progressSeries = useMemo(() => buildProgressSeries(sessions, decks), [sessions, decks]);
  const activeMistakesCount = useMemo(
    () => mistakes.filter((m) => !m.isMastered).length,
    [mistakes],
  );

  return {
    decks,
    sessions,
    mistakes,
    heatmap,
    radarData,
    weakestTopics,
    progressSeries,
    activeMistakesCount,
    loading,
    error,
  };
}
