/**
 * TÊN FILE: page.tsx (Session — Fixed-Viewport Study Cockpit)
 * CÔNG DỤNG: Không gian Làm bài (/session/[id]) khóa cứng khung trên Desktop (tránh nhảy bố cục khi đổi câu):
 *            Header, thanh công cụ câu hỏi, Footer điều hướng (Confidence + Trước/Kiểm tra/Tiếp) và Bản đồ
 *            câu hỏi luôn cố định vị trí; phần nội dung câu hỏi cuộn độc lập bên trong.
 *            Tích hợp đầy đủ phím tắt (←/→, ↑/↓, 1-9, Enter, F, H, N, C, Ctrl+Enter, ?), Radial HUD & Sakuga VFX.
 * PHẠM VI DÙNG: Route `/session/[id]`.
 */
"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flag,
  Keyboard,
  Lightbulb,
  Send,
  StickyNote,
  XCircle,
} from "lucide-react";
import { QuestionRenderer } from "@/components/questions/QuestionRenderer";
import { ConfidenceMeter } from "@/components/session/ConfidenceMeter";
import { PersonalNoteBox } from "@/components/session/PersonalNoteBox";
import { QuestionMap } from "@/components/session/QuestionMap";
import { RadialHud, type RadialHudAction } from "@/components/session/RadialHud";
import { SessionTimer } from "@/components/session/SessionTimer";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { RichContent } from "@/components/ui/RichContent";
import { fireSakuga, type SakugaIntensity } from "@/components/ui/sakuga";
import { isAnswerProvided } from "@/engine/grader";
import { getQuestionTypeLabel } from "@/engine/registry";
import {
  FIXED_SYSTEM_SHORTCUTS,
  SHORTCUT_DEFINITIONS,
  formatShortcutLabel,
} from "@/engine/shortcuts";
import { useShortcuts } from "@/hooks/useShortcuts";
import { useStudySession } from "@/hooks/useStudySession";

function StudySessionView() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const sessionId = typeof params.id === "string" ? params.id : "";

  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const { shortcuts } = useShortcuts();
  const [hudState, setHudState] = useState<{ open: boolean; x: number; y: number }>({
    open: false,
    x: 0,
    y: 0,
  });

  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const lastClickPointRef = useRef<{ x?: number; y?: number }>({});

  const sessionCallbacks = useMemo(
    () => ({
      onChecked: (isCorrect: boolean, mode: string) => {
        const intensity: SakugaIntensity =
          mode === "exam" ? "calm" : mode === "mistake_blitz" ? "hype" : "balanced";
        const pt = lastClickPointRef.current;
        lastClickPointRef.current = {};
        fireSakuga(isCorrect ? "confirm" : "wrong", {
          x: pt.x,
          y: pt.y,
          intensity,
          word: isCorrect ? (mode === "mistake_blitz" ? "KACHI!" : "PON!") : "SHU!",
        });
      },
      onRequestSubmit: () => setConfirmSubmitOpen(true),
      onToggleShortcuts: () => setShortcutsOpen((prev) => !prev),
    }),
    [],
  );

  const {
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
  } = useStudySession(sessionId, sessionCallbacks);

  // Luôn cuộn vùng nội dung câu hỏi về đầu khi chuyển câu
  useEffect(() => {
    if (bodyScrollRef.current) {
      bodyScrollRef.current.scrollTop = 0;
    }
  }, [currentIndex]);

  const handleCheckClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      lastClickPointRef.current = { x: e.clientX, y: e.clientY };
      checkCurrentAnswer();
    },
    [checkCurrentAnswer],
  );

  const handleFinalize = useCallback(async () => {
    const done = await submitSession();
    setConfirmSubmitOpen(false);
    if (done) {
      fireSakuga("celebrate", {
        intensity: done.mode === "exam" ? "calm" : "hype",
        word: "DON!",
      });
      router.push(`/session/${done.id}/report`);
    }
  }, [router, submitSession]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Card className="h-16 animate-pulse bg-muted/60" />
        <Card className="h-96 animate-pulse bg-muted/60" />
      </div>
    );
  }

  if (error || !session || !deck || !currentQuestion || !currentRecord) {
    return (
      <Card className="space-y-4">
        <p className="text-sm font-medium text-destructive">{error ?? "Không tải được phiên học."}</p>
        <Link href="/library">
          <Button variant="secondary">Quay về Thư viện</Button>
        </Link>
      </Card>
    );
  }

  if (session.status === "completed") {
    return (
      <Card className="space-y-4">
        <h1 className="font-heading text-xl font-bold">Phiên học này đã hoàn thành</h1>
        <p className="text-sm text-muted-foreground">
          Bạn có thể xem phân tích chi tiết hoặc tạo phiên làm lại các câu sai.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href={`/session/${session.id}/report`}>
            <Button variant="primary">Xem phân tích phiên học</Button>
          </Link>
          <Link href="/library">
            <Button variant="secondary">Về Thư viện</Button>
          </Link>
        </div>
      </Card>
    );
  }

  const isExam = session.mode === "exam";
  const radialActions: RadialHudAction[] = [
    { id: "flag", label: currentRecord.isFlagged ? "Bỏ cờ" : "Cắm cờ", onTrigger: toggleFlag },
    { id: "hint", label: "Gợi ý", onTrigger: () => !isExam && currentQuestion.hint && setShowHint((p) => !p) },
    { id: "note", label: "Ghi chú", onTrigger: () => setShowNote((p) => !p) },
    { id: "sure", label: "Chắc chắn", onTrigger: () => !isPracticeChecked && setConfidence("sure") },
    { id: "unsure", label: "Phân vân", onTrigger: () => !isPracticeChecked && setConfidence("unsure") },
    { id: "guess", label: "Đoán bừa", onTrigger: () => !isPracticeChecked && setConfidence("guess") },
  ];

  const hasInput = isAnswerProvided(currentQuestion, currentRecord.userAnswer);
  const answeredTotal = orderedQuestions.filter((q) => {
    const r = session.answers.find((a) => a.questionId === q.id);
    return r ? isAnswerProvided(q, r.userAnswer) : false;
  }).length;
  const progressPct = Math.round(((currentIndex + 1) / Math.max(1, orderedQuestions.length)) * 100);

  return (
    <div className="flex flex-col gap-4 lg:h-[calc(100vh-4rem)] lg:overflow-hidden">
      <RadialHud
        open={hudState.open}
        center={{ x: hudState.x, y: hudState.y }}
        actions={radialActions}
        onClose={() => setHudState((prev) => ({ ...prev, open: false }))}
      />

      {/* Thanh tiêu đề khóa cứng phía trên */}
      <div className="shrink-0 overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={isExam || session.mode === "mistake_blitz" ? "accent" : "primary"}>
                {session.mode === "exam"
                  ? "Thi thử (Exam)"
                  : session.mode === "mistake_blitz"
                    ? "Luyện câu sai (Mistake Blitz)"
                    : "Luyện tập (Practice)"}
              </Badge>
              <span className="font-mono text-xs font-semibold text-muted-foreground">
                Câu {currentIndex + 1} / {orderedQuestions.length}
              </span>
            </div>
            <h1 className="mt-0.5 truncate font-heading text-base font-bold text-foreground sm:text-lg">
              {deck.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SessionTimer
              startedAt={session.startedAt}
              timeLimitSec={isExam ? deck.defaultTimeLimitSec : null}
              onTimeUp={isExam ? () => void handleFinalize() : undefined}
            />
            <Button
              variant="secondary"
              size="sm"
              aria-label="Xem bảng phím tắt"
              onClick={() => setShortcutsOpen(true)}
              className="hidden sm:inline-flex"
            >
              <Keyboard className="h-4 w-4" />
              <span className="font-mono text-xs">?</span>
            </Button>
            <Button variant="accent" size="sm" onClick={() => setConfirmSubmitOpen(true)}>
              <Send className="h-4 w-4" />
              Nộp bài
            </Button>
          </div>
        </div>

        {/* Thanh tiến độ mỏng khóa dính dưới Header */}
        <div className="h-1 w-full bg-muted">
          <div
            className="h-full bg-primary transition-[width] duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Không gian làm bài 2 cột khóa chiều cao cố định trên Desktop */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        {/* Cột trái: Khung câu hỏi khóa cứng (Header cố định + Body cuộn độc lập + Footer cố định) */}
        <Card
          className="flex min-h-[460px] flex-col overflow-hidden p-0 lg:h-full lg:min-h-0"
          onContextMenu={(e) => {
            if (window.innerWidth >= 1024) {
              e.preventDefault();
              setHudState({ open: true, x: e.clientX, y: e.clientY });
            }
          }}
        >
          {/* Card Header cố định */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-5 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral">{getQuestionTypeLabel(currentQuestion.type)}</Badge>
              {currentQuestion.difficulty && (
                <Badge tone="neutral">Độ khó: {currentQuestion.difficulty}</Badge>
              )}
              {(currentQuestion.tags ?? []).slice(0, 3).map((tag) => (
                <Badge key={tag} tone="primary">
                  #{tag}
                </Badge>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {!isExam && currentQuestion.hint && (
                <Button
                  variant={showHint ? "accent" : "ghost"}
                  size="sm"
                  onClick={() => setShowHint((prev) => !prev)}
                >
                  <Lightbulb className="h-4 w-4" />
                  Gợi ý (H)
                </Button>
              )}
              <Button
                variant={showNote ? "primary" : "ghost"}
                size="sm"
                onClick={() => setShowNote((prev) => !prev)}
              >
                <StickyNote className="h-4 w-4" />
                Ghi chú (N)
              </Button>
              <Button
                variant={currentRecord.isFlagged ? "accent" : "ghost"}
                size="sm"
                onClick={toggleFlag}
              >
                <Flag className="h-4 w-4" />
                {currentRecord.isFlagged ? "Đã cắm cờ" : "Cắm cờ (F)"}
              </Button>
            </div>
          </div>

          {/* Card Body cuộn độc lập bên trong — Header và Footer không bao giờ nhảy */}
          <div ref={bodyScrollRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
            {showHint && currentQuestion.hint && (
              <div className="rounded-xl border border-accent/40 bg-accent/10 p-3.5 text-sm text-foreground">
                <span className="font-semibold text-accent">Gợi ý: </span>
                <RichContent content={currentQuestion.hint} inline />
              </div>
            )}

            {showNote && currentOrigin && (
              <PersonalNoteBox deckId={currentOrigin.deckId} questionId={currentOrigin.questionId} />
            )}

            <QuestionRenderer
              question={currentQuestion}
              value={currentRecord.userAnswer}
              onChange={setAnswer}
              disabled={isPracticeChecked}
              revealAnswer={isPracticeChecked}
              shuffleSeed={session.id}
            />

            {isPracticeChecked && (
              <div
                className={`space-y-2 rounded-xl border p-4 text-sm ${
                  currentRecord.isCorrect
                    ? "border-success/40 bg-success/10 text-foreground"
                    : "border-destructive/40 bg-destructive/10 text-foreground"
                }`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  {currentRecord.isCorrect ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-success" />
                      <span className="text-success">
                        Chính xác! (+{currentRecord.score.toFixed(2)} điểm)
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5 text-destructive" />
                      <span className="text-destructive">
                        Chưa chính xác (Điểm câu này: {currentRecord.score.toFixed(2)})
                      </span>
                    </>
                  )}
                </div>
                {currentQuestion.explanation && (
                  <RichContent content={currentQuestion.explanation} className="text-muted-foreground" />
                )}
              </div>
            )}
          </div>

          {/* Card Footer khóa cứng dưới cùng — vị trí nút luôn cố định 100% */}
          <div className="flex shrink-0 flex-col gap-3 border-t border-border bg-card px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <ConfidenceMeter
              value={currentRecord.confidence}
              onChange={setConfidence}
              disabled={isPracticeChecked}
            />

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={currentIndex === 0}
                onClick={() => goToIndex(currentIndex - 1)}
              >
                <ArrowLeft className="h-4 w-4" />
                Trước (←)
              </Button>

              {!isExam && !isPracticeChecked && (
                <Button
                  variant="primary"
                  size="sm"
                  sakuga="none"
                  disabled={!hasInput}
                  onClick={handleCheckClick}
                >
                  Kiểm tra (Enter)
                </Button>
              )}

              {currentIndex < orderedQuestions.length - 1 ? (
                <Button
                  variant={!isExam && !isPracticeChecked ? "secondary" : "primary"}
                  size="sm"
                  onClick={() => goToIndex(currentIndex + 1)}
                >
                  Tiếp (→)
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button variant="accent" size="sm" onClick={() => setConfirmSubmitOpen(true)}>
                  <Send className="h-4 w-4" />
                  Hoàn thành
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Cột phải: Bản đồ câu hỏi khóa chiều cao + cuộn bên trong */}
        <Card className="flex flex-col overflow-hidden p-4 lg:h-full lg:min-h-0">
          <div className="min-h-0 flex-1 overflow-y-auto px-1 py-0.5">
            <QuestionMap
              questions={orderedQuestions}
              answers={session.answers}
              currentIndex={currentIndex}
              mode={session.mode}
              onSelect={goToIndex}
            />
          </div>

          <div className="mt-3 shrink-0 space-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
            <div className="flex items-center justify-between">
              <span>Đã trả lời</span>
              <span className="font-mono font-semibold text-foreground">
                {answeredTotal} / {orderedQuestions.length} câu
              </span>
            </div>
            <div className="hidden flex-wrap gap-1 pt-1 text-[11px] lg:flex">
              <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono">←/→</kbd>
              <span>Đổi câu</span>
              <kbd className="ml-1 rounded border border-border bg-muted px-1.5 py-0.5 font-mono">↑/↓</kbd>
              <span>Chọn</span>
              <kbd className="ml-1 rounded border border-border bg-muted px-1.5 py-0.5 font-mono">C</kbd>
              <span>Tự tin</span>
              <kbd className="ml-1 rounded border border-border bg-muted px-1.5 py-0.5 font-mono">?</kbd>
              <span>Tất cả</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Modal xác nhận nộp bài */}
      <Modal open={confirmSubmitOpen} title="Xác nhận nộp bài?" onClose={() => setConfirmSubmitOpen(false)}>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Bạn đã trả lời{" "}
            <span className="font-mono font-semibold text-foreground">
              {answeredTotal}/{orderedQuestions.length}
            </span>{" "}
            câu hỏi. Sau khi nộp bài, hệ thống sẽ chấm điểm toàn bộ và mở trang Phân tích phiên học.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmSubmitOpen(false)}>
              Làm tiếp
            </Button>
            <Button variant="accent" disabled={submitting} onClick={() => void handleFinalize()}>
              {submitting ? "Đang chấm bài..." : "Xác nhận nộp bài"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal bảng phím tắt nhanh (?) */}
      <Modal open={shortcutsOpen} title="Phím tắt làm bài nhanh" onClose={() => setShortcutsOpen(false)}>
        <div className="space-y-4">
          <div className="max-h-[60vh] divide-y divide-border overflow-y-auto pr-1">
            {SHORTCUT_DEFINITIONS.map((def) => (
              <div key={def.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="text-muted-foreground">{def.description}</span>
                <kbd className="shrink-0 rounded-lg border border-border bg-muted px-2.5 py-1 font-mono text-xs font-semibold text-foreground">
                  {formatShortcutLabel(shortcuts[def.id])}
                </kbd>
              </div>
            ))}
            {FIXED_SYSTEM_SHORTCUTS.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="text-muted-foreground">{item.description}</span>
                <kbd className="shrink-0 rounded-lg border border-border bg-muted/60 px-2.5 py-1 font-mono text-xs font-semibold text-muted-foreground">
                  {item.key}
                </kbd>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
            <span>Muốn đổi phím tắt theo thói quen?</span>
            <Link
              href="/settings#shortcuts"
              className="font-semibold text-primary hover:underline"
              onClick={() => setShortcutsOpen(false)}
            >
              Tùy chỉnh trong Cài đặt →
            </Link>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function SessionPage() {
  return (
    <Suspense fallback={<Card className="h-64 animate-pulse bg-muted/60" />}>
      <StudySessionView />
    </Suspense>
  );
}
