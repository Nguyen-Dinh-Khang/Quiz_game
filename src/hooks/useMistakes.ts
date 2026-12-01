/**
 * TÊN FILE: useMistakes.ts
 * CÔNG DỤNG: Custom Hook cho Trung tâm Câu sai (/mistakes): tải toàn bộ câu sai ghép với câu hỏi & bộ đề,
 *            hỗ trợ lọc theo bộ đề/Tag/số lần sai, phân tab Đang ôn vs Đã tốt nghiệp và sinh phiên
 *            Mistake Blitz ngẫu nhiên (Fisher-Yates).
 * PHẠM VI DÙNG: Trang /mistakes.
 */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { encodeMixedQuestionKey, MIXED_DECK_ID } from "@/engine/mistake";
import { shuffle } from "@/engine/randomizer";
import { generateId, storageRepository } from "@/storage";
import type { Deck } from "@/types/deck";
import type { Mistake } from "@/types/mistake";
import type { Question } from "@/types/question";
import type { AnswerRecord, StudySession } from "@/types/session";

export interface EnrichedMistake {
  mistake: Mistake;
  deck: Deck;
  question: Question;
}

export type MistakeTab = "active" | "mastered";

function createEmptyAnswer(questionId: string): AnswerRecord {
  return {
    questionId,
    userAnswer: null,
    isCorrect: false,
    score: 0,
    timeSpentMs: 0,
    confidence: null,
    isFlagged: false,
    answeredAt: null,
  };
}

/**
 * Hook quản lý sổ tay câu sai và tạo phiên luyện tập ngẫu nhiên Mistake Blitz.
 * @returns Danh sách câu sai đã lọc, bộ lọc và hàm startMistakeBlitz.
 */
export function useMistakes() {
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [tab, setTab] = useState<MistakeTab>("active");
  const [selectedDeckId, setSelectedDeckId] = useState<string>("all");
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [minWrongCount, setMinWrongCount] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [loadedMistakes, loadedDecks] = await Promise.all([
          storageRepository.listMistakes(),
          storageRepository.listDecks(),
        ]);
        if (cancelled) return;
        setMistakes(loadedMistakes);
        setDecks(loadedDecks);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Không thể tải danh sách câu sai.");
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

  const enrichedAll = useMemo<EnrichedMistake[]>(() => {
    const deckById = new Map(decks.map((d) => [d.id, d]));
    const items: EnrichedMistake[] = [];
    for (const mistake of mistakes) {
      const deck = deckById.get(mistake.deckId);
      const question = deck?.questions.find((q) => q.id === mistake.questionId);
      if (deck && question) {
        items.push({ mistake, deck, question });
      }
    }
    return items;
  }, [mistakes, decks]);

  const activeCount = useMemo(() => enrichedAll.filter((i) => !i.mistake.isMastered).length, [enrichedAll]);
  const masteredCount = useMemo(() => enrichedAll.filter((i) => i.mistake.isMastered).length, [enrichedAll]);

  const availableTags = useMemo<string[]>(() => {
    const tagSet = new Set<string>();
    enrichedAll.forEach((item) => (item.question.tags ?? []).forEach((t) => tagSet.add(t)));
    return [...tagSet].sort();
  }, [enrichedAll]);

  const filteredItems = useMemo(() => {
    return enrichedAll.filter(({ mistake, deck, question }) => {
      if (tab === "active" && mistake.isMastered) return false;
      if (tab === "mastered" && !mistake.isMastered) return false;
      if (selectedDeckId !== "all" && deck.id !== selectedDeckId) return false;
      if (selectedTag !== "all" && !(question.tags ?? []).includes(selectedTag)) return false;
      if (mistake.wrongCount < minWrongCount) return false;
      return true;
    });
  }, [enrichedAll, tab, selectedDeckId, selectedTag, minWrongCount]);

  /** Tạo phiên Mistake Blitz ngẫu nhiên (Fisher-Yates) từ danh sách câu sai đang lọc. */
  const startMistakeBlitz = useCallback(async (items: EnrichedMistake[]): Promise<StudySession | null> => {
    if (items.length === 0) return null;
    const now = new Date().toISOString();
    const uniqueDeckIds = new Set(items.map((i) => i.deck.id));
    const isSingleDeck = uniqueDeckIds.size === 1;

    const rawKeys = items.map((i) =>
      isSingleDeck ? i.question.id : encodeMixedQuestionKey(i.deck.id, i.question.id),
    );
    const questionOrder = shuffle(rawKeys);
    const session: StudySession = {
      id: generateId(),
      deckId: isSingleDeck ? items[0].deck.id : MIXED_DECK_ID,
      mode: "mistake_blitz",
      status: "in_progress",
      questionOrder,
      answers: questionOrder.map(createEmptyAnswer),
      summary: null,
      startedAt: now,
      completedAt: null,
      updatedAt: now,
      deletedAt: null,
    };
    await storageRepository.saveSession(session);
    return session;
  }, []);

  /** Xóa mềm 1 câu khỏi sổ câu sai. */
  const removeMistake = useCallback(async (mistakeId: string) => {
    setMistakes((prev) => prev.filter((m) => m.id !== mistakeId));
    await storageRepository.deleteMistake(mistakeId);
  }, []);

  return {
    decks,
    availableTags,
    filteredItems,
    activeCount,
    masteredCount,
    tab,
    setTab,
    selectedDeckId,
    setSelectedDeckId,
    selectedTag,
    setSelectedTag,
    minWrongCount,
    setMinWrongCount,
    loading,
    error,
    startMistakeBlitz,
    removeMistake,
  };
}
