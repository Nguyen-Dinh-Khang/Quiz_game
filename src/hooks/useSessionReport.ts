/**
 * TÊN FILE: useSessionReport.ts
 * CÔNG DỤNG: Custom Hook cho màn hình Phân tích Phiên học (/session/[id]/report): hỗ trợ cả phiên 1 bộ đề
 *            và phiên Mistake Blitz đa bộ đề (deckId = "mixed"), lọc nhanh câu sai/phân vân/chậm,
 *            thống kê theo Tag/Thể loại và tạo phiên "Làm lại câu sai (Random)".
 * PHẠM VI DÙNG: Trang /session/[id]/report.
 */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { decodeMixedQuestionKey, MIXED_DECK_ID } from "@/engine/mistake";
import { computeBreakdown, filterAnswerRecords, type ReportFilter } from "@/engine/report";
import { createRetrySession, getWrongQuestionIds } from "@/engine/session";
import { generateId, storageRepository } from "@/storage";
import type { Deck } from "@/types/deck";
import type { Question } from "@/types/question";
import type { StudySession } from "@/types/session";

function buildVirtualMixedDeck(session: StudySession, allDecks: Deck[]): Deck {
  const deckById = new Map(allDecks.map((d) => [d.id, d]));
  const questions: Question[] = [];
  for (const key of session.questionOrder) {
    const decoded = decodeMixedQuestionKey(key);
    if (!decoded) continue;
    const sourceQuestion = deckById.get(decoded.deckId)?.questions.find((q) => q.id === decoded.questionId);
    if (sourceQuestion) questions.push({ ...sourceQuestion, id: key });
  }
  return {
    id: MIXED_DECK_ID,
    schemaVersion: "1.0",
    title: "Luyện tập câu sai tổng hợp (Mistake Blitz)",
    description: "",
    subject: "Tổng hợp",
    tags: ["Mistake Blitz"],
    questions,
    defaultTimeLimitSec: null,
    shuffleQuestions: true,
    isPublic: false,
    shareCode: null,
    createdAt: session.startedAt,
    updatedAt: session.updatedAt,
    deletedAt: null,
  };
}

/**
 * Hook quản lý dữ liệu báo cáo sau khi nộp bài.
 * @param sessionId Mã phiên học.
 * @returns Dữ liệu thống kê, danh sách câu đã lọc và hàm startRetryWrongSession.
 */
export function useSessionReport(sessionId: string) {
  const [session, setSession] = useState<StudySession | null>(null);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [filter, setFilter] = useState<ReportFilter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const loadedSession = await storageRepository.getSession(sessionId);
        if (!loadedSession) {
          if (!cancelled) setError("Không tìm thấy báo cáo của phiên học này.");
          return;
        }
        let loadedDeck: Deck | null = null;
        if (loadedSession.deckId === MIXED_DECK_ID) {
          const allDecks = await storageRepository.listDecks();
          loadedDeck = buildVirtualMixedDeck(loadedSession, allDecks);
          if (loadedDeck.questions.length === 0) loadedDeck = null;
        } else {
          loadedDeck = await storageRepository.getDeck(loadedSession.deckId);
        }

        if (!loadedDeck) {
          if (!cancelled) setError("Không tìm thấy bộ đề liên kết với phiên học này.");
          return;
        }
        if (!cancelled) {
          setSession(loadedSession);
          setDeck(loadedDeck);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Lỗi khi tải báo cáo.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const questionMap = useMemo<Map<string, Question>>(
    () => new Map((deck?.questions ?? []).map((q) => [q.id, q])),
    [deck],
  );

  const avgTimeMs = session?.summary?.avgTimeMs ?? 0;

  const filteredAnswers = useMemo(
    () => (session ? filterAnswerRecords(session.answers, filter, avgTimeMs) : []),
    [session, filter, avgTimeMs],
  );

  const tagBreakdown = useMemo(
    () => (session && deck ? computeBreakdown(session.answers, deck.questions, "tag") : []),
    [session, deck],
  );

  const typeBreakdown = useMemo(
    () => (session && deck ? computeBreakdown(session.answers, deck.questions, "type") : []),
    [session, deck],
  );

  const wrongCount = useMemo(() => (session ? getWrongQuestionIds(session).length : 0), [session]);

  const startRetryWrongSession = useCallback(async (): Promise<StudySession | null> => {
    if (!session || !deck) return null;
    const retry = createRetrySession({
      id: generateId(),
      deck,
      source: session,
      now: new Date().toISOString(),
    });
    if (!retry) return null;
    await storageRepository.saveSession(retry);
    return retry;
  }, [session, deck]);

  return {
    session,
    deck,
    questionMap,
    filter,
    setFilter,
    filteredAnswers,
    tagBreakdown,
    typeBreakdown,
    wrongCount,
    loading,
    error,
    startRetryWrongSession,
  };
}
