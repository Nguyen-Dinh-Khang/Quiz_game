/**
 * TÊN FILE: page.tsx (Analytics)
 * CÔNG DỤNG: Trang Thống kê Dài hạn (/analytics) — Orbital Timeline (Desktop >= 700px, fallback dọc Mobile),
 *            biểu đồ đường tiến bộ (Recharts LineChart), Top chủ đề yếu nhất và bảng lịch sử mọi phiên học.
 * PHẠM VI DÙNG: Route `/analytics`.
 */
"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { BarChart3, ChevronDown, ChevronUp, Clock, ExternalLink, RotateCcw, TrendingUp } from "lucide-react";
import { OrbitalTimeline } from "@/components/charts/OrbitalTimeline";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAnalytics } from "@/hooks/useAnalytics";

const ProgressLineChart = dynamic(
  () => import("@/components/charts/ProgressLineChart").then((m) => m.ProgressLineChart),
  {
    ssr: false,
    loading: () => <Card className="h-[348px] animate-pulse bg-muted/40" />,
  },
);

export default function AnalyticsPage() {
  const { progressSeries, weakestTopics, loading, error } = useAnalytics("analytics");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  function toggleExpanded(sessionId: string) {
    setExpandedIds((prev) => ({ ...prev, [sessionId]: !prev[sessionId] }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" />
            <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
              Thống kê Dài hạn
            </h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Phân tích tiến bộ qua thời gian, nhận diện các chủ đề yếu nhất và xem lại mọi phiên học.
          </p>
        </div>

        <Link href="/library">
          <Button variant="primary" size="sm">
            Làm thêm phiên mới
          </Button>
        </Link>
      </div>

      {error && (
        <Card className="border-destructive/40 bg-destructive/10 text-destructive">
          <p className="text-sm font-medium">{error}</p>
        </Card>
      )}

      {loading ? (
        <div className="space-y-4">
          <Card className="h-64 animate-pulse bg-muted/60" />
          <Card className="h-64 animate-pulse bg-muted/60" />
        </div>
      ) : (
        <>
          <OrbitalTimeline items={progressSeries} />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ProgressLineChart data={progressSeries} />

            {/* Top chủ đề yếu nhất */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-heading text-base font-bold text-foreground">Top chủ đề cần củng cố</h2>
                  <p className="text-xs text-muted-foreground">Xếp hạng theo độ chính xác tăng dần</p>
                </div>
                <TrendingUp className="h-4 w-4 text-accent" />
              </div>

              {weakestTopics.length === 0 ? (
                <div className="flex h-48 items-center justify-center rounded-xl bg-muted/40 p-4 text-center text-sm text-muted-foreground">
                  Chưa có dữ liệu chủ đề. Hoàn thành ít nhất 1 phiên học để xem phân tích.
                </div>
              ) : (
                <div className="space-y-3">
                  {weakestTopics.map((topic) => (
                    <div key={topic.tag} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground">#{topic.tag}</span>
                        <span className="font-mono text-muted-foreground">
                          {topic.correct}/{topic.total} ({topic.accuracyPct}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full ${
                            topic.accuracyPct >= 75
                              ? "bg-success"
                              : topic.accuracyPct >= 45
                                ? "bg-accent"
                                : "bg-destructive"
                          }`}
                          style={{ width: `${topic.accuracyPct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Lịch sử mọi phiên học */}
          {progressSeries.length > 0 && (
            <Card className="space-y-3">
              <h2 className="font-heading text-base font-bold text-foreground">
                Lịch sử phiên học ({progressSeries.length})
              </h2>
              <div className="space-y-2">
                {[...progressSeries].reverse().map((item) => {
                  const hasRetries = item.retrySessions.length > 0;
                  const isExpanded = Boolean(expandedIds[item.id]);

                  return (
                    <div
                      key={item.id}
                      className="overflow-hidden rounded-xl border border-border bg-muted/30"
                    >
                      <div
                        onClick={hasRetries ? () => toggleExpanded(item.id) : undefined}
                        className={`flex min-w-0 flex-wrap items-center justify-between gap-3 px-4 py-3 ${
                          hasRetries ? "cursor-pointer transition-colors hover:bg-muted/50" : ""
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone="neutral">{item.dateLabel}</Badge>
                            <Badge tone={item.mode === "exam" ? "accent" : "primary"}>{item.mode}</Badge>
                            <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                              <Clock className="h-3.5 w-3.5" />
                              {item.totalTimeSec}s
                            </span>
                            {hasRetries && (
                              <button
                                type="button"
                                aria-expanded={isExpanded}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleExpanded(item.id);
                                }}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-accent/40 bg-accent/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-accent transition-colors hover:bg-accent/25"
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>{item.retrySessions.length} lần làm lại câu sai</span>
                                {isExpanded ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                          <p className="truncate text-sm font-semibold text-foreground">{item.deckTitle}</p>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <span className="font-mono text-sm font-bold text-primary">
                            {item.correctCount}/{item.totalQuestions} ({item.accuracyPct}%)
                          </span>
                          <Link href={`/session/${item.id}/report`} onClick={(e) => e.stopPropagation()}>
                            <Button size="sm" variant="secondary">
                              <ExternalLink className="h-3.5 w-3.5" />
                              Báo cáo
                            </Button>
                          </Link>
                        </div>
                      </div>

                      {hasRetries && isExpanded && (
                        <div className="space-y-2 border-t border-border/70 bg-background/60 px-4 py-3">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Các lần làm lại câu sai ({item.retrySessions.length})
                          </p>
                          <div className="space-y-1.5">
                            {item.retrySessions.map((retry, idx) => (
                              <div
                                key={retry.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-card px-3 py-2 text-xs"
                              >
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-heading font-semibold text-foreground">
                                    Lần {idx + 1}
                                  </span>
                                  <span className="font-mono text-muted-foreground">
                                    {retry.dateLabel}
                                    {retry.timeLabel ? ` ${retry.timeLabel}` : ""}
                                  </span>
                                  <span className="inline-flex items-center gap-1 font-mono text-muted-foreground">
                                    <Clock className="h-3 w-3" />
                                    {retry.totalTimeSec}s
                                  </span>
                                </div>

                                <div className="flex items-center gap-2.5">
                                  <span className="font-mono font-semibold text-primary">
                                    {retry.correctCount}/{retry.totalQuestions} ({retry.accuracyPct}%)
                                  </span>
                                  <Link
                                    href={`/session/${retry.id}/report`}
                                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                    Báo cáo
                                  </Link>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
