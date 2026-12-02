/**
 * TÊN FILE: SingleChoiceRenderer.tsx
 * CÔNG DỤNG: Plugin hiển thị câu hỏi `single_choice` (chọn 1 đáp án), hỗ trợ xáo trộn đáp án ổn định
 *            theo phiên, hiển thị phím tắt số 1-9 và phản hồi đúng/sai trực quan.
 * PHẠM VI DÙNG: Đăng ký trong QuestionRenderer.tsx.
 */
"use client";

import { useMemo } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { RichContent } from "@/components/ui/RichContent";
import { fireSakuga } from "@/components/ui/sakuga";
import { seededShuffle } from "@/engine/randomizer";
import type { SingleChoiceQuestion } from "@/types/question";
import type { QuestionRendererProps } from "./types";

export function SingleChoiceRenderer({
  question,
  value,
  onChange,
  disabled = false,
  revealAnswer = false,
  shuffleSeed,
}: QuestionRendererProps<SingleChoiceQuestion>) {
  const options = useMemo(
    () => seededShuffle(question.options, `${shuffleSeed}:${question.id}`),
    [question.options, question.id, shuffleSeed],
  );
  const selectedId = typeof value === "string" ? value : null;

  return (
    <div className="space-y-4">
      <RichContent content={question.prompt} className="text-base font-medium text-foreground sm:text-lg" />

      <div className="grid gap-2.5" role="radiogroup" aria-label="Danh sách đáp án">
        {options.map((opt, idx) => {
          const isSelected = selectedId === opt.id;
          const isCorrectOption = opt.id === question.answer;

          let stateClass = "border-border bg-muted/50 hover:bg-muted text-foreground";
          if (revealAnswer) {
            if (isCorrectOption) {
              stateClass = "border-success bg-success/10 text-foreground";
            } else if (isSelected) {
              stateClass = "border-destructive bg-destructive/10 text-foreground";
            }
          } else if (isSelected) {
            stateClass = "border-primary bg-primary/10 text-foreground ring-1 ring-primary";
          }

          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={(e) => {
                fireSakuga("tap", { x: e.clientX, y: e.clientY });
                onChange(opt.id);
              }}
              className={`sakuga-press flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default ${stateClass}`}
            >
              <span className="flex items-center gap-3">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-card font-mono text-xs font-semibold text-muted-foreground">
                  {idx + 1}
                </span>
                <RichContent content={opt.text} inline className="text-sm sm:text-base" />
              </span>

              {revealAnswer && isCorrectOption && <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />}
              {revealAnswer && isSelected && !isCorrectOption && (
                <XCircle className="h-5 w-5 shrink-0 text-destructive" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
