/**
 * TÊN FILE: page.tsx (Session Report)
 * CÔNG DỤNG: Trang Phân tích Phiên học (/session/[id]/report) — hiển thị điểm số, độ chính xác,
 *            thời gian trung bình, thống kê theo Tag & Thể loại, bộ lọc nhanh (Tất cả / Câu sai /
 *            Phân vân / Chậm) và nút "Làm lại câu sai (Random)" gọi randomizer sinh phiên mới.
 * PHẠM VI DÙNG: Route `/session/[id]/report`.
 */
"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, Flag, Shuffle, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { RichContent } from "@/components/ui/RichContent";
import { formatCorrectAnswer, formatUserAnswer } from "@/engine/grader";
import { getQuestionTypeLabel } from "@/engine/registry";
import type { ReportFilter } from "@/engine/report";
import { useSessionReport } from "@/hooks/useSessionReport";

const FILTER_OPTIONS: { id: ReportFilter; label: string }[] = [
  { id: "all", label: "Tất cả" },
  { id: "wrong", label: "Chỉ câu sai" },
  { id: "unsure", label: "Phân vân / Đoán bừa" },
  { id: "slow", label: "Câu chậm" },
];

const CONFIDENCE_LABELS: Record<string, string> = {
  sure: "Chắc chắn",
  unsure: "Phân vân",
  guess: "Đoán bừa",
};

function SessionReportView() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const sessionId = typeof params.id === "string" ? params.id : "";

  const {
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
  } = useSessionReport(sessionId);

  async function handleRetryWrong() {
    const retry = await startRetryWrongSession();
    if (retry) {
      router.push(`/session/${retry.id}`);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Card className="h-32 animate-pulse bg-muted/60" />
        <Card className="h-64 animate-pulse bg-muted/60" />
      </div>
    );
  }

  if (error || !session || !deck || !session.summary) {
    return (
      <Card className="space-y-4">
        <p className="text-sm font-medium text-destructive">
          {error ?? "Phiên học này chưa được nộp bài hoặc không có báo cáo."}
        </p>
        <Link href="/library">
          <Button variant="secondary">Quay về Thư viện</Button>
        </Link>
      </Card>
    );
  }

  const { summary } = session;
  const accuracyPct = Math.round(summary.accuracy * 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/library"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay về Thư viện
          </Link>
          <h1 className="mt-1 font-heading text-2xl font-bold text-foreground sm:text-3xl">
            Phân tích phiên học
          </h1>
          <p className="text-sm text-muted-foreground">{deck.title}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {wrongCount > 0 && (
            <Button variant="accent" onClick={() => void handleRetryWrong()}>
              <Shuffle className="h-4 w-4" />
              Làm lại {wrongCount} câu sai (Random)
            </Button>
          )}
          <Link href="/library">
            <Button variant="secondary">Chọn bộ đề khác</Button>
          </Link>
        </div>
      </div>

      {/* 4 thẻ số liệu chính */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <p className="text-xs font-medium text-muted-foreground">Độ chính xác</p>
          <p className="mt-1 font-mono text-3xl font-bold text-primary">{accuracyPct}%</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {summary.correctCount}/{summary.totalQuestions} câu đúng tuyệt đối
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-muted-foreground">Tổng điểm</p>
          <p className="mt-1 font-mono text-3xl font-bold text-foreground">
            {summary.totalScore.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Trên {summary.totalQuestions} điểm tối đa</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-muted-foreground">Tổng thời gian</p>
          <p className="mt-1 font-mono text-3xl font-bold text-foreground">
            {Math.round(summary.totalTimeMs / 1000)}s
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            TB {(summary.avgTimeMs / 1000).toFixed(1)}s / câu
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-muted-foreground">Cần ôn lại</p>
          <p className="mt-1 font-mono text-3xl font-bold text-accent">{wrongCount}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {wrongCount === 0 ? "Hoàn hảo!" : "Bấm nút Làm lại để xáo ngẫu nhiên"}
          </p>
        </Card>
      </div>

      {/* Phân tích theo Tag và Thể loại */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="font-heading text-base font-bold">Phân tích theo Chủ đề (Tag)</h2>
          <div className="space-y-2.5">
            {tagBreakdown.map((row) => {
              const pct = Math.round(row.accuracy * 100);
              return (
                <div key={row.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{row.key}</span>
                    <span className="font-mono text-muted-foreground">
                      {row.correct}/{row.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full ${pct >= 70 ? "bg-success" : pct >= 40 ? "bg-accent" : "bg-destructive"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-heading text-base font-bold">Phân tích theo Thể loại câu hỏi</h2>
          <div className="space-y-2.5">
            {typeBreakdown.map((row) => {
              const pct = Math.round(row.accuracy * 100);
              return (
                <div key={row.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{getQuestionTypeLabel(row.key)}</span>
                    <span className="font-mono text-muted-foreground">
                      {row.correct}/{row.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Danh sách chi tiết câu hỏi kèm bộ lọc */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-bold">Chi tiết từng câu ({filteredAnswers.length})</h2>
          <div className="flex flex-wrap gap-1.5">
            {FILTER_OPTIONS.map((opt) => (
              <Button
                key={opt.id}
                size="sm"
                variant={filter === opt.id ? "primary" : "secondary"}
                onClick={() => setFilter(opt.id)}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>

        {filteredAnswers.length === 0 ? (
          <Card className="py-8 text-center text-sm text-muted-foreground">
            Không có câu hỏi nào khớp với bộ lọc hiện tại.
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredAnswers.map((record, idx) => {
              const question = questionMap.get(record.questionId);
              if (!question) return null;
              return (
                <Card key={record.questionId} className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {record.isCorrect ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
                      ) : (
                        <XCircle className="h-5 w-5 shrink-0 text-destructive" />
                      )}
                      <span className="font-mono text-xs font-semibold text-muted-foreground">
                        #{idx + 1}
                      </span>
                      <Badge tone="neutral">{getQuestionTypeLabel(question.type)}</Badge>
                      {record.confidence && (
                        <Badge tone={record.confidence === "guess" ? "destructive" : "accent"}>
                          {CONFIDENCE_LABELS[record.confidence]}
                        </Badge>
                      )}
                      {record.isFlagged && (
                        <Badge tone="accent">
                          <Flag className="h-3 w-3" />
                          Cắm cờ
                        </Badge>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      {(record.timeSpentMs / 1000).toFixed(1)}s
                    </span>
                  </div>

                  <RichContent content={question.prompt} className="font-medium text-foreground" />

                  <div className="grid gap-2 rounded-xl bg-muted/60 p-3 text-sm sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-muted-foreground">Đáp án của bạn</p>
                      <p className={record.isCorrect ? "font-medium text-success" : "font-medium text-destructive"}>
                        {formatUserAnswer(question, record.userAnswer)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Đáp án chuẩn</p>
                      <div className="font-medium text-foreground">
                        <RichContent content={formatCorrectAnswer(question)} inline />
                      </div>
                    </div>
                  </div>

                  {question.explanation && (
                    <div className="text-sm text-muted-foreground">
                      <span className="font-semibold text-foreground">Giải thích: </span>
                      <RichContent content={question.explanation} inline />
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default function SessionReportPage() {
  return (
    <Suspense fallback={<Card className="h-64 animate-pulse bg-muted/60" />}>
      <SessionReportView />
    </Suspense>
  );
}
