/**
 * TÊN FILE: page.tsx (Analytics)
 * CÔNG DỤNG: Trang Thống kê Dài hạn (/analytics) — Orbital Timeline (Desktop >= 700px, fallback dọc Mobile),
 *            biểu đồ đường tiến bộ (Recharts LineChart), Top chủ đề yếu nhất và bảng lịch sử mọi phiên học.
 * PHẠM VI DÙNG: Route `/analytics`.
 */
"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { BarChart3, Clock, ExternalLink, TrendingUp } from "lucide-react";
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
                {[...progressSeries].reverse().map((item) => (
                  <div
                    key={item.id}
                    className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="neutral">{item.dateLabel}</Badge>
                        <Badge tone={item.mode === "exam" ? "accent" : "primary"}>{item.mode}</Badge>
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                          <Clock className="h-3.5 w-3.5" />
                          {item.totalTimeSec}s
                        </span>
                      </div>
                      <p className="truncate text-sm font-semibold text-foreground">{item.deckTitle}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <span className="font-mono text-sm font-bold text-primary">
                        {item.correctCount}/{item.totalQuestions} ({item.accuracyPct}%)
                      </span>
                      <Link href={`/session/${item.id}/report`}>
                        <Button size="sm" variant="secondary">
                          <ExternalLink className="h-3.5 w-3.5" />
                          Báo cáo
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
