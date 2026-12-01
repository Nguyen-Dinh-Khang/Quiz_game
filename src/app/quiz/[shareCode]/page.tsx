/**
 * TÊN FILE: page.tsx (Shared Quiz Deck)
 * CÔNG DỤNG: Trang nhận bộ đề được chia sẻ qua liên kết công khai (`/quiz/[shareCode]`):
 *            tải bộ đề từ Cloud, xem trước thông tin và lưu ngay vào IndexedDB cục bộ để học.
 * PHẠM VI DÙNG: Route `/quiz/[shareCode]`.
 */
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { BookOpen, Download, Play } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useDecks } from "@/hooks/useDecks";
import { fetchSharedDeckByCode } from "@/storage/sync.service";
import type { Deck } from "@/types/deck";

function SharedQuizView() {
  const params = useParams<{ shareCode: string }>();
  const router = useRouter();
  const shareCode = typeof params.shareCode === "string" ? params.shareCode : "";
  const { importFromJson, startSession } = useDecks();

  const [deck, setDeck] = useState<Deck | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const shared = await fetchSharedDeckByCode(shareCode);
        if (!cancelled) setDeck(shared);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Không thể tải bộ đề chia sẻ.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (shareCode) void load();
    return () => {
      cancelled = true;
    };
  }, [shareCode]);

  async function handleSaveAndStudy() {
    if (!deck) return;
    setImporting(true);
    try {
      const outcome = await importFromJson({
        schemaVersion: "1.0",
        meta: {
          id: deck.id,
          title: deck.title,
          description: deck.description,
          subject: deck.subject,
          tags: deck.tags,
          defaultTimeLimitSec: deck.defaultTimeLimitSec,
          shuffleQuestions: deck.shuffleQuestions,
        },
        questions: deck.questions,
      });
      if (outcome.ok) {
        const session = await startSession(outcome.deck, "practice");
        router.push(`/session/${session.id}`);
      }
    } finally {
      setImporting(false);
    }
  }

  if (loading) {
    return <Card className="h-56 animate-pulse bg-muted/60" />;
  }

  if (error || !deck) {
    return (
      <Card className="space-y-4">
        <p className="text-sm font-medium text-destructive">{error ?? "Liên kết chia sẻ không tồn tại."}</p>
        <Link href="/library">
          <Button variant="secondary">Về Thư viện Bộ đề</Button>
        </Link>
      </Card>
    );
  }

  return (
    <Card className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center gap-2">
        <BookOpen className="h-5 w-5 text-primary" />
        <Badge tone="primary">Bộ đề được chia sẻ • {deck.subject}</Badge>
      </div>
      <div className="space-y-2">
        <h1 className="font-heading text-2xl font-bold text-foreground">{deck.title}</h1>
        {deck.description && <p className="text-sm text-muted-foreground">{deck.description}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge tone="accent">{deck.questions.length} câu hỏi</Badge>
        {deck.tags.map((tag) => (
          <Badge key={tag} tone="neutral">
            #{tag}
          </Badge>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button variant="primary" disabled={importing} onClick={() => void handleSaveAndStudy()}>
          <Play className="h-4 w-4" />
          {importing ? "Đang lưu..." : "Lưu về máy & Luyện tập ngay"}
        </Button>
        <Link href="/library">
          <Button variant="secondary">
            <Download className="h-4 w-4" />
            Mở Thư viện
          </Button>
        </Link>
      </div>
    </Card>
  );
}

export default function SharedQuizPage() {
  return (
    <Suspense fallback={<Card className="h-56 animate-pulse bg-muted/60" />}>
      <SharedQuizView />
    </Suspense>
  );
}
