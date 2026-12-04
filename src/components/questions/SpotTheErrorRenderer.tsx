/**
 * TÊN FILE: SpotTheErrorRenderer.tsx
 * CÔNG DỤNG: Plugin hiển thị câu hỏi `spot_the_error` — cho phép người học bấm trực tiếp vào đoạn/dòng bị sai
 *            theo bố cục `lines` (dạng dòng code/bước giải đánh số) hoặc `inline` (đoạn văn liền mạch),
 *            kèm phản hồi đúng/sai và gợi ý cách sửa (`correction`) sau khi kiểm tra.
 * PHẠM VI DÙNG: Đăng ký trong QuestionRenderer.tsx.
 */
"use client";

import { useMemo } from "react";
import { AlertTriangle, CheckCircle2, Wrench, XCircle } from "lucide-react";
import { RichContent } from "@/components/ui/RichContent";
import { isStringArray } from "@/engine/text";
import type { SpotTheErrorQuestion } from "@/types/question";
import type { QuestionRendererProps } from "./types";

export function SpotTheErrorRenderer({
  question,
  value,
  onChange,
  disabled = false,
  revealAnswer = false,
}: QuestionRendererProps<SpotTheErrorQuestion>) {
  const selectedIds = useMemo<string[]>(() => (isStringArray(value) ? value : []), [value]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const errorSet = useMemo(() => new Set(question.errorIds), [question.errorIds]);
  const isInline = question.layout === "inline";

  function toggleSegment(segId: string) {
    if (disabled) return;
    const next = new Set(selectedSet);
    if (next.has(segId)) next.delete(segId);
    else next.add(segId);
    onChange([...next]);
  }

  return (
    <div className="space-y-4">
      <RichContent content={question.prompt} className="text-base font-medium text-foreground sm:text-lg" />
      <p className="text-xs text-muted-foreground">
        Bấm chọn trực tiếp {question.errorIds.length > 1 ? `các đoạn (${question.errorIds.length} chỗ)` : "đoạn hoặc dòng"} chứa lỗi sai.
      </p>

      <div
        className={
          isInline
            ? "flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-muted/30 p-4"
            : "space-y-2 rounded-2xl border border-border bg-muted/30 p-3"
        }
      >
        {question.segments.map((seg, idx) => {
          const isPicked = selectedSet.has(seg.id);
          const isActualError = errorSet.has(seg.id);

          let toneClass = isPicked
            ? "border-accent bg-accent/15 text-foreground ring-2 ring-accent/35"
            : "border-border bg-card text-foreground hover:border-primary/60 hover:bg-primary/5";

          if (revealAnswer) {
            if (isActualError && isPicked) {
              toneClass = "border-success bg-success/15 text-foreground";
            } else if (isActualError && !isPicked) {
              toneClass = "border-accent border-dashed bg-accent/15 text-foreground";
            } else if (!isActualError && isPicked) {
              toneClass = "border-destructive bg-destructive/15 text-foreground";
            } else {
              toneClass = "border-border/60 bg-card/70 text-muted-foreground";
            }
          }

          return (
            <button
              key={seg.id}
              type="button"
              disabled={disabled}
              aria-pressed={isPicked}
              onClick={() => toggleSegment(seg.id)}
              className={`group flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default ${
                isInline ? "inline-flex" : "w-full"
              } ${toneClass}`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                {!isInline && (
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-border bg-muted font-mono text-xs font-semibold text-muted-foreground">
                    {idx + 1}
                  </span>
                )}
                <RichContent content={seg.text} inline className="text-sm font-medium sm:text-base" />
              </span>

              <span className="shrink-0">
                {!revealAnswer && isPicked && <AlertTriangle className="h-4 w-4 text-accent" />}
                {revealAnswer && isActualError && isPicked && <CheckCircle2 className="h-5 w-5 text-success" />}
                {revealAnswer && isActualError && !isPicked && <AlertTriangle className="h-5 w-5 text-accent" />}
                {revealAnswer && !isActualError && isPicked && <XCircle className="h-5 w-5 text-destructive" />}
              </span>
            </button>
          );
        })}
      </div>

      {revealAnswer && question.correction && (
        <div className="flex items-start gap-2.5 rounded-xl border border-success/40 bg-success/10 p-3.5 text-sm text-foreground">
          <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-success" />
          <div className="min-w-0">
            <span className="font-semibold text-success">Cách sửa đúng: </span>
            <RichContent content={question.correction} inline />
          </div>
        </div>
      )}
    </div>
  );
}
