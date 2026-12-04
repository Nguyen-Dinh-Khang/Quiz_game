/**
 * TÊN FILE: page.tsx (Library)
 * CÔNG DỤNG: Trang Thư viện Bộ đề (/library) — quản lý bộ đề, trình nạp JSON qua 3 cách (Kéo thả file,
 *            Dán text, URL), nút nạp bộ đề mẫu, báo lỗi Zod chi tiết từng câu và khởi tạo phiên Practice/Exam.
 * PHẠM VI DÙNG: Route `/library`.
 */
"use client";

import { useState, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  ClipboardPaste,
  FileJson,
  Globe,
  Play,
  Plus,
  Sparkles,
  Timer,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { formatValidationIssue, type ValidationIssue } from "@/engine/validator";
import { useDecks } from "@/hooks/useDecks";
import type { Deck } from "@/types/deck";
import type { StudyMode } from "@/types/session";

type ImportTab = "file" | "paste" | "url";

export default function LibraryPage() {
  const router = useRouter();
  const { decks, loading, error, importFromJson, importFromUrl, importSampleDeck, deleteDeck, startSession } =
    useDecks();

  const [importOpen, setImportOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ImportTab>("file");
  const [pasteText, setPasteText] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [importing, setImporting] = useState(false);
  const [importIssues, setImportIssues] = useState<ValidationIssue[]>([]);
  const [importError, setImportError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [startingKey, setStartingKey] = useState<string | null>(null);

  function resetImportState() {
    setImportIssues([]);
    setImportError(null);
  }

  async function handleJsonTextImport(text: string) {
    resetImportState();
    setImporting(true);
    try {
      const outcome = await importFromJson(text);
      if (outcome.ok) {
        setImportOpen(false);
        setPasteText("");
      } else {
        setImportIssues(outcome.issues);
        setImportError(outcome.message ?? null);
      }
    } finally {
      setImporting(false);
    }
  }

  async function handleUrlImport() {
    resetImportState();
    setImporting(true);
    try {
      const outcome = await importFromUrl(urlInput);
      if (outcome.ok) {
        setImportOpen(false);
        setUrlInput("");
      } else {
        setImportIssues(outcome.issues);
        setImportError(outcome.message ?? null);
      }
    } finally {
      setImporting(false);
    }
  }

  async function handleFileRead(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    await handleJsonTextImport(text);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    void handleFileRead(file);
  }

  async function handleStart(deck: Deck, mode: StudyMode) {
    const key = `${deck.id}:${mode}`;
    setStartingKey(key);
    try {
      const session = await startSession(deck, mode);
      router.push(`/session/${session.id}`);
    } finally {
      setStartingKey(null);
    }
  }

  const filteredDecks = decks.filter((deck) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      deck.title.toLowerCase().includes(q) ||
      deck.subject.toLowerCase().includes(q) ||
      deck.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">Thư viện Bộ đề</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Nạp file JSON chuẩn <code className="font-mono text-primary">schemaVersion: &quot;1.0&quot;</code> và chọn chế độ Luyện tập hoặc Thi thử.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <Button
            variant="secondary"
            className="w-full whitespace-nowrap max-sm:px-2.5 max-sm:text-[13px] sm:w-auto"
            onClick={() => void importSampleDeck()}
          >
            <Sparkles className="h-4 w-4 shrink-0 text-accent" />
            Nạp bộ đề mẫu
          </Button>
          <Button
            variant="primary"
            className="w-full whitespace-nowrap max-sm:px-2.5 max-sm:text-[13px] sm:w-auto"
            onClick={() => {
              resetImportState();
              setImportOpen(true);
            }}
          >
            <Plus className="h-4 w-4 shrink-0" />
            Nạp JSON mới
          </Button>
        </div>
      </div>

      {/* Thanh tìm kiếm */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Tìm theo tên bộ đề, môn học hoặc tag..."
          className="min-h-11 w-full rounded-xl border border-border bg-card px-4 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 sm:max-w-md"
        />
        <span className="text-xs text-muted-foreground">
          {filteredDecks.length} / {decks.length} bộ đề
        </span>
      </div>

      {error && (
        <Card className="border-destructive/50 bg-destructive/10 text-destructive">
          <p className="text-sm font-medium">{error}</p>
        </Card>
      )}

      {/* Trạng thái tải */}
      {loading && (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <Card key={i} className="h-44 animate-pulse bg-muted/60" />
          ))}
        </div>
      )}

      {/* Trạng thái trống */}
      {!loading && decks.length === 0 && (
        <Card className="flex flex-col items-center justify-center gap-4 py-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <BookOpen className="h-7 w-7" />
          </div>
          <div className="max-w-md space-y-1">
            <h2 className="font-heading text-lg font-bold">Chưa có bộ đề nào trong thư viện</h2>
            <p className="text-sm text-muted-foreground">
              Kéo thả file <code className="font-mono">.json</code> của bạn hoặc nạp bộ đề mẫu để trải nghiệm ngay 4 thể loại câu hỏi cốt lõi.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="accent" onClick={() => void importSampleDeck()}>
              <Sparkles className="h-4 w-4" />
              Nạp bộ đề mẫu
            </Button>
            <Button variant="primary" onClick={() => setImportOpen(true)}>
              <Upload className="h-4 w-4" />
              Nạp file JSON
            </Button>
          </div>
        </Card>
      )}

      {/* Danh sách bộ đề */}
      {!loading && filteredDecks.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredDecks.map((deck) => (
            <Card key={deck.id} className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Badge tone="primary">{deck.subject}</Badge>
                    <h2 className="mt-2 font-heading text-lg font-bold text-foreground">{deck.title}</h2>
                  </div>
                  <button
                    type="button"
                    aria-label={`Xóa bộ đề ${deck.title}`}
                    onClick={() => void deleteDeck(deck.id)}
                    className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {deck.description && (
                  <p className="line-clamp-2 text-sm text-muted-foreground">{deck.description}</p>
                )}

                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="rounded-lg bg-muted px-2.5 py-1 font-mono font-medium text-foreground">
                    {deck.questions.length} câu hỏi
                  </span>
                  {deck.defaultTimeLimitSec && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-muted px-2.5 py-1 font-mono">
                      <Timer className="h-3.5 w-3.5" />
                      {Math.round(deck.defaultTimeLimitSec / 60)} phút
                    </span>
                  )}
                  {deck.tags.slice(0, 4).map((tag) => (
                    <Badge key={tag} tone="neutral">
                      #{tag}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-border pt-3 sm:flex sm:flex-wrap">
                <Button
                  variant="primary"
                  size="sm"
                  className="w-full whitespace-nowrap sm:w-auto sm:flex-1"
                  disabled={startingKey !== null}
                  onClick={() => void handleStart(deck, "practice")}
                >
                  <Play className="h-4 w-4 shrink-0" />
                  {startingKey === `${deck.id}:practice` ? "Đang mở..." : "Luyện tập"}
                </Button>
                <Button
                  variant="accent"
                  size="sm"
                  className="w-full whitespace-nowrap sm:w-auto sm:flex-1"
                  disabled={startingKey !== null}
                  onClick={() => void handleStart(deck, "exam")}
                >
                  <Timer className="h-4 w-4 shrink-0" />
                  {startingKey === `${deck.id}:exam` ? (
                    "Đang mở..."
                  ) : (
                    <>
                      Thi thử<span className="hidden sm:inline"> (Exam)</span>
                    </>
                  )}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal nạp JSON */}
      <Modal open={importOpen} title="Nạp bộ đề JSON (schemaVersion 1.0)" onClose={() => setImportOpen(false)}>
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1 sm:gap-2">
            {(
              [
                { id: "file", label: "Tải file", icon: FileJson },
                { id: "paste", label: "Dán JSON", icon: ClipboardPaste },
                { id: "url", label: "Từ URL", icon: Globe },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    resetImportState();
                  }}
                  className={`flex min-h-11 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-xs font-medium transition-colors sm:min-h-10 sm:flex-row sm:gap-2 sm:px-2 sm:py-0 sm:text-sm ${
                    active ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === "file" && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
                isDragging ? "border-primary bg-primary/10" : "border-border bg-muted/40"
              }`}
            >
              <Upload className="h-8 w-8 text-primary" />
              <p className="text-sm font-medium text-foreground">Kéo thả file .json vào đây hoặc chọn từ máy</p>
              <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:opacity-90">
                Chọn file .json
                <input
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => void handleFileRead(e.target.files?.[0])}
                />
              </label>
            </div>
          )}

          {activeTab === "paste" && (
            <div className="space-y-3">
              <textarea
                rows={10}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder='{"schemaVersion": "1.0", "meta": { "title": "..." }, "questions": [...]}'
                className="w-full rounded-xl border border-border bg-background p-3 font-mono text-xs text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
              />
              <Button
                variant="primary"
                disabled={importing || pasteText.trim().length === 0}
                onClick={() => void handleJsonTextImport(pasteText)}
              >
                {importing ? "Đang kiểm tra..." : "Kiểm tra & Nạp bộ đề"}
              </Button>
            </div>
          )}

          {activeTab === "url" && (
            <div className="space-y-3">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://raw.githubusercontent.com/.../deck.json"
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
              />
              <Button
                variant="primary"
                disabled={importing || urlInput.trim().length === 0}
                onClick={() => void handleUrlImport()}
              >
                {importing ? "Đang tải..." : "Tải & Nạp từ URL"}
              </Button>
            </div>
          )}

          {(importError || importIssues.length > 0) && (
            <div className="space-y-2 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Không thể nạp bộ đề ({importIssues.length || 1} lỗi)</span>
              </div>
              {importError && <p>{importError}</p>}
              {importIssues.length > 0 && (
                <ul className="max-h-48 list-disc space-y-1 overflow-y-auto pl-5 font-mono text-xs">
                  {importIssues.map((issue, idx) => (
                    <li key={idx}>{formatValidationIssue(issue)}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
