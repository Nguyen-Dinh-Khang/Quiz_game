/**
 * TÊN FILE: page.tsx (Learning Dashboard)
 * CÔNG DỤNG: Trang Tổng quan (/) — Learning Dashboard hoàn chỉnh gồm Study Heatmap + Daily Streak,
 *            thẻ Daily Review (Ôn X câu sai hôm nay & Tiếp tục phiên làm dở), Mastery Radar Chart
 *            và lối tắt nhanh tới Thư viện Bộ đề.
 * PHẠM VI DÙNG: Route `/`.
 */
"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, Play, RotateCcw, Sparkles } from "lucide-react";
import { StudyHeatmap } from "@/components/charts/StudyHeatmap";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useDecks } from "@/hooks/useDecks";

const MasteryRadarChart = dynamic(
  () => import("@/components/charts/MasteryRadarChart").then((m) => m.MasteryRadarChart),
  {
    ssr: false,
    loading: () => <Card className="h-[348px] animate-pulse bg-muted/40" />,
  },
);

export default function DashboardPage() {
  const router = useRouter();
  const { importSampleDeck, startSession } = useDecks();
  const {
    decks,
    sessions,
    heatmap,
    radarData,
    activeMistakesCount,
    loading,
    error,
  } = useAnalytics("dashboard");

  const inProgressSessions = sessions.filter((s) => s.status === "in_progress");
  const completedSessions = sessions.filter((s) => s.status === "completed" && !s.parentSessionId);
  const deckById = new Map(decks.map((d) => [d.id, d]));

  const avgAccuracy =
    completedSessions.length > 0
      ? Math.round(
          (completedSessions.reduce((acc, s) => acc + (s.summary?.accuracy ?? 0), 0) /
            completedSessions.length) *
            100,
        )
      : 0;

  async function handleQuickStartSample() {
    const result = await importSampleDeck();
    if (result.ok) {
      const session = await startSession(result.deck, "practice");
      router.push(`/session/${session.id}`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
            Learning Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Theo dõi chuỗi ngày học, mức độ thành thạo theo chủ đề và ôn tập lỗ hổng kiến thức mỗi ngày.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/library" className="w-full sm:w-auto">
            <Button variant="primary" className="w-full sm:w-auto">
              <BookOpen className="h-4 w-4" />
              Mở Thư viện Bộ đề
            </Button>
          </Link>
        </div>
      </div>

      {error && (
        <Card className="border-destructive/50 bg-destructive/10 text-destructive">
          <p className="text-sm font-medium">{error}</p>
        </Card>
      )}

      {/* 3 thẻ số liệu nhanh */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <Card className="text-center max-sm:p-3 sm:text-left">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground sm:text-xs">
            <span className="sm:hidden">Bộ đề</span>
            <span className="hidden sm:inline">Bộ đề trong máy</span>
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-primary sm:mt-2 sm:text-3xl">
            {loading ? "—" : decks.length}
          </p>
          <p className="mt-1 hidden text-xs text-muted-foreground sm:block">Lưu cục bộ trong IndexedDB</p>
        </Card>
        <Card className="text-center max-sm:p-3 sm:text-left">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground sm:text-xs">
            <span className="sm:hidden">Đã xong</span>
            <span className="hidden sm:inline">Phiên đã hoàn thành</span>
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-foreground sm:mt-2 sm:text-3xl">
            {loading ? "—" : completedSessions.length}
          </p>
          <p className="mt-0.5 text-[10px] text-muted-foreground sm:mt-1 sm:text-xs">
            {inProgressSessions.length}{" "}
            <span className="sm:hidden">đang làm</span>
            <span className="hidden sm:inline">phiên đang làm dở</span>
          </p>
        </Card>
        <Card className="text-center max-sm:p-3 sm:text-left">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground sm:text-xs">
            <span className="sm:hidden">Chính xác</span>
            <span className="hidden sm:inline">Độ chính xác TB</span>
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-success sm:mt-2 sm:text-3xl">
            {loading ? "—" : `${avgAccuracy}%`}
          </p>
          <p className="mt-1 hidden text-xs text-muted-foreground sm:block">Trên các phiên đã nộp bài</p>
        </Card>
      </div>

      {/* Thẻ Daily Review: Ôn câu sai hôm nay */}
      {!loading && activeMistakesCount > 0 && (
        <Card className="flex flex-col items-start justify-between gap-4 border-accent/40 bg-accent/10 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <RotateCcw className="h-5 w-5 text-accent" />
              <h2 className="font-heading text-lg font-bold text-foreground">
                Ôn tập hôm nay: {activeMistakesCount} câu sai đang chờ tốt nghiệp
              </h2>
            </div>
            <p className="text-sm text-muted-foreground">
              Luyện lại ngẫu nhiên theo cơ chế Mistake Graduation (đúng liên tiếp 2 lần để xóa lỗ hổng).
            </p>
          </div>
          <Link href="/mistakes" className="w-full shrink-0 sm:w-auto">
            <Button variant="accent" className="w-full sm:w-auto">
              Vào Trung tâm Câu sai
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </Card>
      )}

      {/* Trạng thái trống cho người dùng mới */}
      {!loading && decks.length === 0 && (
        <Card className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-accent" />
              <h2 className="font-heading text-lg font-bold">Bắt đầu ngay với Bộ đề mẫu đủ 10 thể loại</h2>
            </div>
            <p className="text-sm text-muted-foreground">
              Thư viện chưa có bộ đề nào. Bạn có thể nạp sẵn bộ đề mẫu v1.0 để trải nghiệm ngay.
            </p>
          </div>
          <Button variant="accent" className="w-full sm:w-auto" onClick={handleQuickStartSample}>
            <Play className="h-4 w-4" />
            Nạp &amp; Làm thử ngay
          </Button>
        </Card>
      )}

      {/* Heatmap & Mastery Radar */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <StudyHeatmap data={heatmap} />
        <MasteryRadarChart data={radarData} />
      </div>

      {/* Tiếp tục phiên đang làm dở */}
      {inProgressSessions.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-heading text-lg font-bold">Tiếp tục phiên đang làm dở</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {inProgressSessions.slice(0, 4).map((session) => {
              const deck = deckById.get(session.deckId);
              const answeredCount = session.answers.filter((a) => a.userAnswer !== null).length;
              return (
                <Card
                  key={session.id}
                  className="flex min-w-0 flex-col gap-3 max-sm:p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="accent">
                        {session.mode === "exam"
                          ? "Thi thử"
                          : session.mode === "mistake_blitz"
                            ? "Mistake Blitz"
                            : "Luyện tập"}
                      </Badge>
                      <span className="font-mono text-xs text-muted-foreground">
                        {answeredCount}/{session.questionOrder.length} câu
                      </span>
                    </div>
                    <p className="line-clamp-2 font-heading text-sm font-semibold text-foreground sm:truncate sm:text-base">
                      {deck?.title ?? (session.deckId === "mixed" ? "Mistake Blitz (Tổng hợp)" : "Bộ đề đã xóa")}
                    </p>
                  </div>
                  <Link href={`/session/${session.id}`} className="w-full shrink-0 sm:w-auto">
                    <Button variant="primary" size="sm" className="w-full sm:w-auto">
                      Tiếp tục
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </Card>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
