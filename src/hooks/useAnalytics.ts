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

export type AnalyticsScope = "dashboard" | "analytics" | "all";

const EMPTY_HEATMAP = { cells: [], currentStreak: 0, totalAnswered: 0 };

/**
 * Hook tải dữ liệu tổng hợp từ IndexedDB qua StorageRepository (ưu tiên đọc từ RAM cache ~0ms).
 * @param scope Phạm vi tính toán theo màn hình ('dashboard' | 'analytics' | 'all') để tránh tính dư thừa.
 * @returns Dữ liệu đã tính toán cho các biểu đồ và thẻ tổng quan.
 */
export function useAnalytics(scope: AnalyticsScope = "all") {
  const needsMistakes = scope === "dashboard" || scope === "all";
  const needsHeatmap = scope === "dashboard" || scope === "all";
  const needsRadar = scope === "dashboard" || scope === "all";
  const needsProgress = scope === "analytics" || scope === "all";
  const needsWeakest = scope === "analytics" || scope === "all";

  const cachedDecks = storageRepository.getCachedDecks();
  const cachedSessions = storageRepository.getCachedSessions();
  const cachedMistakes = storageRepository.getCachedMistakes();
  const hasWarmCache =
    cachedDecks !== null && cachedSessions !== null && (!needsMistakes || cachedMistakes !== null);

  const [decks, setDecks] = useState<Deck[]>(() => cachedDecks ?? []);
  const [sessions, setSessions] = useState<StudySession[]>(() => cachedSessions ?? []);
  const [mistakes, setMistakes] = useState<Mistake[]>(() => cachedMistakes ?? []);
  const [referenceIso, setReferenceIso] = useState<string | null>(() =>
    hasWarmCache ? new Date().toISOString() : null,
  );
  const [loading, setLoading] = useState(!hasWarmCache);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [loadedDecks, loadedSessions, loadedMistakes] = await Promise.all([
          storageRepository.listDecks(),
          storageRepository.listSessions(),
          needsMistakes ? storageRepository.listMistakes() : Promise.resolve<Mistake[]>([]),
        ]);
        if (cancelled) return;
        setDecks(loadedDecks);
        setSessions(loadedSessions);
        if (needsMistakes) {
          setMistakes(loadedMistakes);
        }
        setReferenceIso((prev) => prev ?? new Date().toISOString());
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
  }, [needsMistakes]);

  const heatmap = useMemo(
    () => (needsHeatmap && referenceIso ? buildStudyHeatmap(sessions, 84, referenceIso) : EMPTY_HEATMAP),
    [needsHeatmap, sessions, referenceIso],
  );
  const radarData = useMemo(
    () => (needsRadar ? buildMasteryRadar(sessions, decks) : []),
    [needsRadar, sessions, decks],
  );
  const weakestTopics = useMemo(
    () => (needsWeakest ? buildWeakestTopics(sessions, decks) : []),
    [needsWeakest, sessions, decks],
  );
  const progressSeries = useMemo(
    () => (needsProgress ? buildProgressSeries(sessions, decks) : []),
    [needsProgress, sessions, decks],
  );
  const activeMistakesCount = useMemo(
    () => (needsMistakes ? mistakes.filter((m) => !m.isMastered).length : 0),
    [needsMistakes, mistakes],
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
