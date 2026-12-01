/**
 * TÊN FILE: PersonalNoteBox.tsx
 * CÔNG DỤNG: Hộp ghi chú học tập cá nhân (hỗ trợ Markdown & KaTeX) gắn cố định vào từng câu hỏi,
 *            cho phép soạn thảo, xem trước và lưu trực tiếp vào IndexedDB bảng `notes`.
 * PHẠM VI DÙNG: Màn hình Làm bài (/session/[id]) và Trung tâm Câu sai (/mistakes).
 */
"use client";

import { useState } from "react";
import { Check, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { RichContent } from "@/components/ui/RichContent";
import { useNote } from "@/hooks/useNote";

export interface PersonalNoteBoxProps {
  deckId: string;
  questionId: string;
}

export function PersonalNoteBox({ deckId, questionId }: PersonalNoteBoxProps) {
  const { note, loading, saving, saveContent } = useNote(deckId, questionId);
  const [editedMap, setEditedMap] = useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = useState(false);

  const noteKey = `${deckId}::${questionId}`;
  const draft = noteKey in editedMap ? editedMap[noteKey] : (note?.content ?? "");

  function handleChange(nextText: string) {
    setSavedNotice(false);
    setEditedMap((prev) => ({ ...prev, [noteKey]: nextText }));
  }

  async function handleSave() {
    await saveContent(draft);
    setEditedMap((prev) => {
      const next = { ...prev };
      delete next[noteKey];
      return next;
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  }

  return (
    <div className="space-y-3 rounded-xl border border-border bg-muted/40 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <StickyNote className="h-4 w-4 text-primary" />
          <span>Ghi chú cá nhân (Markdown)</span>
        </div>
        {savedNotice && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
            <Check className="h-3.5 w-3.5" />
            Đã lưu
          </span>
        )}
      </div>

      {loading ? (
        <div className="h-20 animate-pulse rounded-lg bg-muted" />
      ) : (
        <>
          <textarea
            rows={3}
            value={draft}
            onChange={(e) => handleChange(e.target.value)}
            placeholder="Ghi mẹo nhớ, công thức hoặc lỗi hay gặp cho câu hỏi này..."
            className="w-full rounded-xl border border-border bg-card p-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              Gắn cố định vào câu hỏi này, tự đồng bộ giữa /session và /mistakes.
            </span>
            <Button variant="primary" size="sm" disabled={saving} onClick={() => void handleSave()}>
              {saving ? "Đang lưu..." : "Lưu ghi chú"}
            </Button>
          </div>

          {note?.content && (
            <div className="rounded-lg border border-border bg-card p-3 text-xs text-muted-foreground">
              <p className="mb-1 font-semibold text-foreground">Bản xem trước:</p>
              <RichContent content={note.content} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
