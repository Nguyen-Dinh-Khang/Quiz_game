/**
 * TÊN FILE: MatchingRenderer.tsx
 * CÔNG DỤNG: Plugin hiển thị câu hỏi `matching` — nối cặp cột A (trái) với cột B (phải, tự động xáo trộn
 *            ổn định theo shuffleSeed) qua dropdown chọn trực quan trên cả Desktop & Mobile.
 * PHẠM VI DÙNG: Đăng ký trong QuestionRenderer.tsx.
 */
"use client";

import { useMemo } from "react";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import { RichContent } from "@/components/ui/RichContent";
import { seededShuffle } from "@/engine/randomizer";
import { isStringRecord } from "@/engine/text";
import type { MatchingQuestion } from "@/types/question";
import type { QuestionRendererProps } from "./types";

export function MatchingRenderer({
  question,
  value,
  onChange,
  disabled = false,
  revealAnswer = false,
  shuffleSeed,
}: QuestionRendererProps<MatchingQuestion>) {
  const answersMap = useMemo<Record<string, string>>(
    () => (isStringRecord(value) ? value : {}),
    [value],
  );
  const rightChoices = useMemo(
    () => seededShuffle(question.pairs.map((p) => p.right), `${shuffleSeed}:${question.id}:right`),
    [question.pairs, question.id, shuffleSeed],
  );

  function handleSelect(pairId: string, rightText: string) {
    if (disabled) return;
    onChange({ ...answersMap, [pairId]: rightText });
  }

  return (
    <div className="space-y-4">
      <RichContent content={question.prompt} className="text-base font-medium text-foreground sm:text-lg" />

      <div className="space-y-2.5">
        {question.pairs.map((pair, idx) => {
          const chosen = answersMap[pair.id] ?? "";
          const isPairCorrect = chosen === pair.right;

          const rowTone = !revealAnswer
            ? "border-border bg-muted/40"
            : isPairCorrect
              ? "border-success bg-success/10"
              : "border-destructive bg-destructive/10";

          return (
            <div
              key={pair.id}
              className={`grid grid-cols-1 items-center gap-2.5 rounded-xl border p-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] ${rowTone}`}
            >
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-card font-mono text-xs font-semibold text-muted-foreground">
                  {idx + 1}
                </span>
                <RichContent content={pair.left} inline className="text-sm font-medium text-foreground" />
              </div>

              <ArrowRight className="hidden h-4 w-4 text-muted-foreground sm:block" />

              <div className="flex items-center gap-2">
                <select
                  value={chosen}
                  disabled={disabled}
                  aria-label={`Chọn ghép nối cho ${pair.left}`}
                  onChange={(e) => handleSelect(pair.id, e.target.value)}
                  className="min-h-11 w-full cursor-pointer rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 disabled:cursor-default"
                >
                  <option value="">— Chọn vế phải —</option>
                  {rightChoices.map((rightText) => (
                    <option key={rightText} value={rightText}>
                      {rightText}
                    </option>
                  ))}
                </select>

                {revealAnswer && isPairCorrect && <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />}
                {revealAnswer && !isPairCorrect && <XCircle className="h-5 w-5 shrink-0 text-destructive" />}
              </div>

              {revealAnswer && !isPairCorrect && (
                <p className="text-xs text-muted-foreground sm:col-span-3">
                  Đáp án đúng: <RichContent content={pair.right} inline className="font-semibold text-success" />
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
