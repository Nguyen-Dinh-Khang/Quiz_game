/**
 * TÊN FILE: page.tsx (Mistakes Center)
 * CÔNG DỤNG: Trang Trung tâm Câu sai (/mistakes) — quản lý toàn bộ câu từng làm sai, lọc theo Bộ đề /
 *            Tag / Số lần sai, theo dõi chuỗi đúng Mistake Graduation (0/2 -> 1/2 -> Đã tốt nghiệp),
 *            chỉnh sửa Ghi chú cá nhân và tạo phiên luyện câu sai ngẫu nhiên (Mistake Blitz).
 * PHẠM VI DÙNG: Route `/mistakes`.
 */
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, CheckCircle2, RotateCcw, Shuffle, StickyNote, Trash2 } from "lucide-react";
import { PersonalNoteBox } from "@/components/session/PersonalNoteBox";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { RichContent } from "@/components/ui/RichContent";
import { formatCorrectAnswer } from "@/engine/grader";
import { getQuestionTypeLabel } from "@/engine/registry";
import { useMistakes } from "@/hooks/useMistakes";
import { MISTAKE_GRADUATION_STREAK } from "@/types/mistake";

export default function MistakesPage() {
  const router = useRouter();
  const {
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
  } = useMistakes();

  const [openNoteId, setOpenNoteId] = useState<string | null>(null);
  const [startingBlitz, setStartingBlitz] = useState(false);

  async function handleStartBlitz() {
    if (filteredItems.length === 0) return;
    setStartingBlitz(true);
    try {
      const session = await startMistakeBlitz(filteredItems);
      if (session) {
        router.push(`/session/${session.id}`);
      }
    } finally {
      setStartingBlitz(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
            Trung tâm Câu sai
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Làm đúng liên tiếp{" "}
            <span className="font-mono font-semibold text-primary">{MISTAKE_GRADUATION_STREAK} lần</span> để câu sai
            chính thức tốt nghiệp (<code className="font-mono">isMastered</code>).
          </p>
        </div>

        <Button
          variant="accent"
          disabled={startingBlitz || filteredItems.length === 0}
          onClick={() => void handleStartBlitz()}
        >
          <Shuffle className="h-4 w-4" />
          {startingBlitz
            ? "Đang tạo phiên..."
            : `Luyện ${filteredItems.length} câu ngẫu nhiên (Mistake Blitz)`}
        </Button>
      </div>

      {/* Tab Đang ôn vs Đã tốt nghiệp */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={tab === "active" ? "primary" : "secondary"}
          onClick={() => setTab("active")}
        >
          <RotateCcw className="h-4 w-4" />
          Đang ôn ({activeCount})
        </Button>
        <Button
          size="sm"
          variant={tab === "mastered" ? "primary" : "secondary"}
          onClick={() => setTab("mastered")}
        >
          <Award className="h-4 w-4" />
          Đã tốt nghiệp ({masteredCount})
        </Button>
      </div>

      {/* Bộ lọc theo Bộ đề / Tag / Số lần sai */}
      <Card className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="space-y-1 text-xs font-medium text-muted-foreground">
          <span>Lọc theo bộ đề</span>
          <select
            value={selectedDeckId}
            onChange={(e) => setSelectedDeckId(e.target.value)}
            className="min-h-11 w-full cursor-pointer rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
          >
            <option value="all">Tất cả bộ đề</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-xs font-medium text-muted-foreground">
          <span>Lọc theo Tag</span>
          <select
            value={selectedTag}
            onChange={(e) => setSelectedTag(e.target.value)}
            className="min-h-11 w-full cursor-pointer rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
          >
            <option value="all">Tất cả chủ đề</option>
            {availableTags.map((tag) => (
              <option key={tag} value={tag}>
                #{tag}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-xs font-medium text-muted-foreground">
          <span>Số lần làm sai</span>
          <select
            value={minWrongCount}
            onChange={(e) => setMinWrongCount(Number(e.target.value))}
            className="min-h-11 w-full cursor-pointer rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
          >
            <option value={1}>Từ 1 lần trở lên</option>
            <option value={2}>Từ 2 lần trở lên</option>
            <option value={3}>Từ 3 lần trở lên</option>
          </select>
        </label>
      </Card>

      {error && (
        <Card className="border-destructive/40 bg-destructive/10 text-destructive">
          <p className="text-sm font-medium">{error}</p>
        </Card>
      )}

      {loading && (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <Card key={i} className="h-36 animate-pulse bg-muted/60" />
          ))}
        </div>
      )}

      {!loading && filteredItems.length === 0 && (
        <Card className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <CheckCircle2 className="h-10 w-10 text-success" />
          <div className="max-w-md space-y-1">
            <h2 className="font-heading text-lg font-bold">
              {tab === "active"
                ? "Không có câu sai nào đang cần ôn"
                : "Chưa có câu sai nào tốt nghiệp"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {tab === "active"
                ? "Mỗi khi bạn làm sai một câu trong phiên Practice hoặc Exam, hệ thống sẽ tự động gom vào đây để luyện lại."
                : "Hãy bấm Luyện câu sai ngẫu nhiên và trả lời đúng liên tiếp 2 lần để câu hỏi chuyển sang tab Đã tốt nghiệp."}
            </p>
          </div>
          <Link href="/library">
            <Button variant="primary">Đi tới Thư viện Bộ đề</Button>
          </Link>
        </Card>
      )}

      {!loading && filteredItems.length > 0 && (
        <div className="space-y-3">
          {filteredItems.map(({ mistake, deck, question }) => {
            const isNoteOpen = openNoteId === mistake.id;
            return (
              <Card key={mistake.id} className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={mistake.isMastered ? "success" : "accent"}>
                      {mistake.isMastered
                        ? `Đã tốt nghiệp (${mistake.correctStreak}/${MISTAKE_GRADUATION_STREAK})`
                        : `Chuỗi đúng: ${mistake.correctStreak}/${MISTAKE_GRADUATION_STREAK}`}
                    </Badge>
                    <Badge tone="destructive">Sai {mistake.wrongCount} lần</Badge>
                    <Badge tone="neutral">{getQuestionTypeLabel(question.type)}</Badge>
                    <span className="text-xs text-muted-foreground">{deck.title}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant={isNoteOpen ? "primary" : "ghost"}
                      onClick={() => setOpenNoteId(isNoteOpen ? null : mistake.id)}
                    >
                      <StickyNote className="h-4 w-4" />
                      Ghi chú
                    </Button>
                    <button
                      type="button"
                      aria-label="Xóa khỏi sổ câu sai"
                      onClick={() => void removeMistake(mistake.id)}
                      className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <RichContent content={question.prompt} className="font-medium text-foreground" />

                <div className="rounded-xl bg-muted/60 p-3 text-sm">
                  <span className="font-semibold text-foreground">Đáp án chuẩn: </span>
                  <span className="text-success">
                    <RichContent content={formatCorrectAnswer(question)} inline />
                  </span>
                </div>

                {question.explanation && (
                  <div className="text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">Giải thích: </span>
                    <RichContent content={question.explanation} inline />
                  </div>
                )}

                {isNoteOpen && <PersonalNoteBox deckId={deck.id} questionId={question.id} />}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
