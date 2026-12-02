/**
 * TÊN FILE: useStudySession.ts
 * CÔNG DỤNG: Custom Hook điều phối toàn bộ phiên làm bài (/session/[id]): hỗ trợ cả phiên 1 bộ đề
 *            và phiên Mistake Blitz đa bộ đề (deckId = "mixed"), auto-save liên tục vào IndexedDB,
 *            cập nhật sổ câu sai (Mistake Graduation) khi nộp bài, bật/tắt ghi chú (N) và phím tắt PC.
 * PHẠM VI DÙNG: Trang Không gian Làm bài (/session/[id]).
 */
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isAnswerProvided } from "@/engine/grader";
import { decodeMixedQuestionKey, MIXED_DECK_ID } from "@/engine/mistake";
import { seededShuffle } from "@/engine/randomizer";
import { applyAnswer, finalizeSession } from "@/engine/session";
import { matchesShortcut } from "@/engine/shortcuts";
import { useShortcuts } from "@/hooks/useShortcuts";
import { storageRepository } from "@/storage";
import type { Deck } from "@/types/deck";
import type { AnswerValue, FlashcardRating, Question } from "@/types/question";
import type { AnswerRecord, Confidence, StudySession } from "@/types/session";

const FLASHCARD_RATINGS: readonly FlashcardRating[] = ["forgot", "hard", "good", "easy"];
const FLASHCARD_FLIP_EVENT = "quiz-flashcard-flip";

export interface QuestionOrigin {
  deckId: string;
  questionId: string;
}

/** Dựng bộ đề ảo khi phiên là mistake_blitz tổng hợp từ nhiều bộ đề (`deckId === "mixed"`). */
function buildVirtualMixedDeck(session: StudySession, allDecks: Deck[]): Deck {
  const deckById = new Map(allDecks.map((d) => [d.id, d]));
  const questions: Question[] = [];
  for (const key of session.questionOrder) {
    const decoded = decodeMixedQuestionKey(key);
    if (!decoded) continue;
    const sourceDeck = deckById.get(decoded.deckId);
    const sourceQuestion = sourceDeck?.questions.find((q) => q.id === decoded.questionId);
    if (sourceQuestion) {
      questions.push({ ...sourceQuestion, id: key });
    }
  }
  return {
    id: MIXED_DECK_ID,
    schemaVersion: "1.0",
    title: "Luyện tập câu sai tổng hợp (Mistake Blitz)",
    description: "Phiên luyện tập ngẫu nhiên các câu từng làm sai từ nhiều bộ đề.",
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
 * Hook quản lý trạng thái và tương tác của 1 phiên làm bài.
 * @param sessionId Mã phiên học lấy từ URL param.
 * @param callbacks Callback tùy chọn (ví dụ bắn Sakuga VFX khi bấm Enter hoặc mở hộp thoại nộp bài).
 * @returns Trạng thái phiên, câu hỏi hiện tại, gốc (deckId, questionId) và các hàm hành động.
 */
export function useStudySession(
  sessionId: string,
  callbacks?: {
    onChecked?: (isCorrect: boolean, mode: StudySession["mode"]) => void;
    onRequestSubmit?: () => void;
    onToggleShortcuts?: () => void;
  },
) {
  const [session, setSession] = useState<StudySession | null>(null);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const sessionRef = useRef<StudySession | null>(null);
  const deckRef = useRef<Deck | null>(null);
  const questionStartMsRef = useRef<number>(0);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    deckRef.current = deck;
  }, [deck]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const loadedSession = await storageRepository.getSession(sessionId);
        if (!loadedSession) {
          if (!cancelled) setError("Không tìm thấy phiên học này.");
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
          if (!cancelled) setError("Bộ đề của phiên học này không còn tồn tại.");
          return;
        }
        if (cancelled) return;
        setSession(loadedSession);
        setDeck(loadedDeck);
        const firstUnanswered = loadedSession.answers.findIndex((a) => a.answeredAt === null);
        setCurrentIndex(firstUnanswered >= 0 ? firstUnanswered : 0);
        questionStartMsRef.current = Date.now();
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Lỗi khi tải phiên học.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const orderedQuestions = useMemo<Question[]>(() => {
    if (!session || !deck) return [];
    const byId = new Map(deck.questions.map((q) => [q.id, q]));
    return session.questionOrder
      .map((id) => byId.get(id))
      .filter((q): q is Question => q !== undefined);
  }, [session, deck]);

  const currentQuestion = orderedQuestions[currentIndex] ?? null;

  const currentRecord = useMemo<AnswerRecord | null>(() => {
    if (!session || !currentQuestion) return null;
    return session.answers.find((a) => a.questionId === currentQuestion.id) ?? null;
  }, [session, currentQuestion]);

  /** Lấy cặp (deckId, questionId) thật để lưu Ghi chú & Sổ câu sai chính xác. */
  const resolveOrigin = useCallback((sess: StudySession, questionKey: string): QuestionOrigin => {
    if (sess.deckId === MIXED_DECK_ID) {
      const decoded = decodeMixedQuestionKey(questionKey);
      if (decoded) return decoded;
    }
    return { deckId: sess.deckId, questionId: questionKey };
  }, []);

  const currentOrigin = useMemo<QuestionOrigin | null>(() => {
    if (!session || !currentQuestion) return null;
    return resolveOrigin(session, currentQuestion.id);
  }, [session, currentQuestion, resolveOrigin]);

  const flushTimeSpent = useCallback((baseSession: StudySession, questionId: string): StudySession => {
    const currentDeck = deckRef.current;
    if (!currentDeck) return baseSession;
    const nowMs = Date.now();
    const delta = questionStartMsRef.current > 0 ? Math.max(0, nowMs - questionStartMsRef.current) : 0;
    questionStartMsRef.current = nowMs;
    if (delta === 0) return baseSession;
    const existing = baseSession.answers.find((a) => a.questionId === questionId);
    const prevTime = existing?.timeSpentMs ?? 0;
    return applyAnswer(
      baseSession,
      currentDeck,
      questionId,
      { timeSpentMs: prevTime + delta },
      new Date(nowMs).toISOString(),
    );
  }, []);

  const persistSession = useCallback(async (next: StudySession) => {
    setSession(next);
    sessionRef.current = next;
    await storageRepository.saveSession(next);
  }, []);

  const setAnswer = useCallback(
    (value: AnswerValue) => {
      const s = sessionRef.current;
      const d = deckRef.current;
      if (!s || !d || !currentQuestion || s.status === "completed") return;
      const withTime = flushTimeSpent(s, currentQuestion.id);
      const next = applyAnswer(withTime, d, currentQuestion.id, { userAnswer: value }, new Date().toISOString());
      void persistSession(next);
    },
    [currentQuestion, flushTimeSpent, persistSession],
  );

  const setConfidence = useCallback(
    (confidence: Confidence) => {
      const s = sessionRef.current;
      const d = deckRef.current;
      if (!s || !d || !currentQuestion || s.status === "completed") return;
      const next = applyAnswer(s, d, currentQuestion.id, { confidence }, new Date().toISOString());
      void persistSession(next);
    },
    [currentQuestion, persistSession],
  );

  const toggleFlag = useCallback(() => {
    const s = sessionRef.current;
    const d = deckRef.current;
    if (!s || !d || !currentQuestion || s.status === "completed") return;
    const existing = s.answers.find((a) => a.questionId === currentQuestion.id);
    const next = applyAnswer(
      s,
      d,
      currentQuestion.id,
      { isFlagged: !(existing?.isFlagged ?? false) },
      new Date().toISOString(),
    );
    void persistSession(next);
  }, [currentQuestion, persistSession]);

  const checkCurrentAnswer = useCallback(() => {
    const s = sessionRef.current;
    const d = deckRef.current;
    if (!s || !d || !currentQuestion || s.status === "completed") return;
    const withTime = flushTimeSpent(s, currentQuestion.id);
    const now = new Date().toISOString();
    const next = applyAnswer(withTime, d, currentQuestion.id, { answeredAt: now }, now);
    void persistSession(next);
    const updatedRecord = next.answers.find((a) => a.questionId === currentQuestion.id);
    if (updatedRecord) {
      callbacks?.onChecked?.(updatedRecord.isCorrect, next.mode);
    }
  }, [callbacks, currentQuestion, flushTimeSpent, persistSession]);

  const goToIndex = useCallback(
    (targetIndex: number) => {
      if (targetIndex < 0 || targetIndex >= orderedQuestions.length) return;
      const s = sessionRef.current;
      if (s && currentQuestion && s.status !== "completed") {
        const withTime = flushTimeSpent(s, currentQuestion.id);
        void persistSession(withTime);
      } else {
        questionStartMsRef.current = Date.now();
      }
      setCurrentIndex(targetIndex);
      setShowHint(false);
    },
    [currentQuestion, flushTimeSpent, orderedQuestions.length, persistSession],
  );

  /** Nộp bài, chấm điểm và tự động cập nhật Sổ câu sai + Mistake Graduation cho từng câu. */
  const submitSession = useCallback(async (): Promise<StudySession | null> => {
    const s = sessionRef.current;
    const d = deckRef.current;
    if (!s || !d) return null;
    if (s.status === "completed") return s;
    setSubmitting(true);
    try {
      const now = new Date().toISOString();
      const withTime = currentQuestion ? flushTimeSpent(s, currentQuestion.id) : s;
      const completed = finalizeSession(withTime, d, now);
      await persistSession(completed);

      // Ghi nhận từng câu vào sổ mistakes để nuôi Mistake Graduation
      await Promise.all(
        completed.answers.map((ans) => {
          const origin = resolveOrigin(completed, ans.questionId);
          return storageRepository.recordMistakeOutcome(origin.deckId, origin.questionId, ans.isCorrect, now);
        }),
      );
      return completed;
    } finally {
      setSubmitting(false);
    }
  }, [currentQuestion, flushTimeSpent, persistSession, resolveOrigin]);

  const isPracticeChecked =
    session !== null && session.mode !== "exam" && currentRecord !== null && currentRecord.answeredAt !== null;

  const { shortcuts } = useShortcuts();

  /** Nhảy xoay vòng tới câu hỏi kế tiếp thỏa điều kiện (chưa trả lời hoặc đã cắm cờ). */
  const jumpToNextMatching = useCallback(
    (predicate: (q: Question, record: AnswerRecord | undefined) => boolean) => {
      const s = sessionRef.current;
      const total = orderedQuestions.length;
      if (!s || total === 0) return;
      const recordById = new Map(s.answers.map((a) => [a.questionId, a]));
      for (let offset = 1; offset <= total; offset++) {
        const idx = (currentIndex + offset) % total;
        const q = orderedQuestions[idx];
        if (q && predicate(q, recordById.get(q.id))) {
          if (idx !== currentIndex) goToIndex(idx);
          return;
        }
      }
    },
    [currentIndex, goToIndex, orderedQuestions],
  );

  // Phím tắt PC đọc động từ cấu hình useShortcuts() (tùy chỉnh tại /settings)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target !== null &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      // Esc khi đang gõ trong ô nhập liệu -> thoát focus ngay để trả lại quyền điều khiển bàn phím
      if (isTyping && e.key === "Escape" && target) {
        e.preventDefault();
        target.blur();
        return;
      }

      if (matchesShortcut(e, shortcuts.submitSession)) {
        e.preventDefault();
        callbacks?.onRequestSubmit?.();
        return;
      }

      if (isTyping) return;
      if (!session || !currentQuestion || session.status === "completed") return;

      if (matchesShortcut(e, shortcuts.toggleShortcuts)) {
        e.preventDefault();
        callbacks?.onToggleShortcuts?.();
        return;
      }

      if (matchesShortcut(e, shortcuts.prevQuestion)) {
        e.preventDefault();
        if (currentIndex > 0) goToIndex(currentIndex - 1);
        return;
      }

      if (matchesShortcut(e, shortcuts.nextQuestion)) {
        e.preventDefault();
        if (currentIndex < orderedQuestions.length - 1) goToIndex(currentIndex + 1);
        return;
      }

      if (matchesShortcut(e, shortcuts.nextUnanswered)) {
        e.preventDefault();
        jumpToNextMatching((q, rec) => !isAnswerProvided(q, rec?.userAnswer ?? null));
        return;
      }

      if (matchesShortcut(e, shortcuts.nextFlagged)) {
        e.preventDefault();
        jumpToNextMatching((_q, rec) => Boolean(rec?.isFlagged));
        return;
      }

      if (!isPracticeChecked && matchesShortcut(e, shortcuts.clearAnswer)) {
        e.preventDefault();
        setAnswer(null);
        return;
      }

      if (currentQuestion.type === "flashcard" && matchesShortcut(e, shortcuts.flipFlashcard)) {
        e.preventDefault();
        window.dispatchEvent(
          new CustomEvent(FLASHCARD_FLIP_EVENT, { detail: { questionId: currentQuestion.id } }),
        );
        return;
      }

      // Di chuyển chọn đáp án lên / xuống cho single_choice và true_false
      const isOptionUp = matchesShortcut(e, shortcuts.optionUp);
      const isOptionDown = matchesShortcut(e, shortcuts.optionDown);
      if (!isPracticeChecked && (isOptionUp || isOptionDown)) {
        const step = isOptionDown ? 1 : -1;
        if (currentQuestion.type === "single_choice") {
          e.preventDefault();
          const shuffled = seededShuffle(currentQuestion.options, `${session.id}:${currentQuestion.id}`);
          const curIdx = shuffled.findIndex((o) => o.id === currentRecord?.userAnswer);
          const nextIdx =
            curIdx < 0
              ? step > 0
                ? 0
                : shuffled.length - 1
              : (curIdx + step + shuffled.length) % shuffled.length;
          if (shuffled[nextIdx]) setAnswer(shuffled[nextIdx].id);
          return;
        }
        if (currentQuestion.type === "true_false") {
          e.preventDefault();
          const cur = typeof currentRecord?.userAnswer === "boolean" ? currentRecord.userAnswer : null;
          setAnswer(cur === null ? step > 0 : !cur);
          return;
        }
      }

      if (matchesShortcut(e, shortcuts.toggleFlag)) {
        e.preventDefault();
        toggleFlag();
        return;
      }
      if (matchesShortcut(e, shortcuts.toggleHint) && currentQuestion.hint) {
        e.preventDefault();
        setShowHint((prev) => !prev);
        return;
      }
      if (matchesShortcut(e, shortcuts.toggleNote)) {
        e.preventDefault();
        setShowNote((prev) => !prev);
        return;
      }
      if (matchesShortcut(e, shortcuts.cycleConfidence) && !isPracticeChecked) {
        e.preventDefault();
        const cycle: Confidence[] = [null, "sure", "unsure", "guess"];
        const curPos = cycle.indexOf(currentRecord?.confidence ?? null);
        setConfidence(cycle[(curPos + 1) % cycle.length]);
        return;
      }
      if (matchesShortcut(e, shortcuts.checkOrNext)) {
        e.preventDefault();
        if (session.mode !== "exam" && !isPracticeChecked) {
          if (currentRecord && isAnswerProvided(currentQuestion, currentRecord.userAnswer)) {
            checkCurrentAnswer();
          }
        } else if (currentIndex < orderedQuestions.length - 1) {
          goToIndex(currentIndex + 1);
        } else {
          callbacks?.onRequestSubmit?.();
        }
        return;
      }

      // Phím cố định 1–9: chọn nhanh đáp án theo thứ tự
      if (!isPracticeChecked && !e.ctrlKey && !e.metaKey && !e.altKey && /^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        if (currentQuestion.type === "true_false") {
          if (idx === 0) setAnswer(true);
          if (idx === 1) setAnswer(false);
        } else if (currentQuestion.type === "single_choice") {
          const shuffled = seededShuffle(currentQuestion.options, `${session.id}:${currentQuestion.id}`);
          if (shuffled[idx]) setAnswer(shuffled[idx].id);
        } else if (currentQuestion.type === "multi_choice") {
          const shuffled = seededShuffle(currentQuestion.options, `${session.id}:${currentQuestion.id}`);
          const opt = shuffled[idx];
          if (opt) {
            const prev = Array.isArray(currentRecord?.userAnswer)
              ? currentRecord.userAnswer.filter((v): v is string => typeof v === "string")
              : [];
            const next = prev.includes(opt.id) ? prev.filter((id) => id !== opt.id) : [...prev, opt.id];
            setAnswer(next);
          }
        } else if (currentQuestion.type === "flashcard") {
          const rating = FLASHCARD_RATINGS[idx];
          if (rating) setAnswer(rating);
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    callbacks,
    session,
    currentQuestion,
    currentRecord,
    currentIndex,
    orderedQuestions.length,
    isPracticeChecked,
    shortcuts,
    jumpToNextMatching,
    toggleFlag,
    checkCurrentAnswer,
    goToIndex,
    setAnswer,
    setConfidence,
  ]);

  return {
    session,
    deck,
    orderedQuestions,
    currentQuestion,
    currentRecord,
    currentOrigin,
    currentIndex,
    showHint,
    setShowHint,
    showNote,
    setShowNote,
    isPracticeChecked,
    loading,
    error,
    submitting,
    setAnswer,
    setConfidence,
    toggleFlag,
    checkCurrentAnswer,
    goToIndex,
    submitSession,
  };
}
