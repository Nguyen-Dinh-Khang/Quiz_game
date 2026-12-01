/**
 * TÊN FILE: TrueFalseRenderer.tsx
 * CÔNG DỤNG: Plugin hiển thị câu hỏi `true_false` với 2 nút lớn Đúng (phím 1) / Sai (phím 2).
 * PHẠM VI DÙNG: Đăng ký trong QuestionRenderer.tsx.
 */
"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { RichContent } from "@/components/ui/RichContent";
import { fireSakuga } from "@/components/ui/sakuga";
import type { TrueFalseQuestion } from "@/types/question";
import type { QuestionRendererProps } from "./types";

const CHOICES: { value: boolean; label: string; shortcut: string }[] = [
  { value: true, label: "Đúng", shortcut: "1" },
  { value: false, label: "Sai", shortcut: "2" },
];

export function TrueFalseRenderer({
  question,
  value,
  onChange,
  disabled = false,
  revealAnswer = false,
}: QuestionRendererProps<TrueFalseQuestion>) {
  const selected = typeof value === "boolean" ? value : null;

  return (
    <div className="space-y-5">
      <RichContent content={question.prompt} className="text-base font-medium text-foreground sm:text-lg" />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Chọn Đúng hoặc Sai">
        {CHOICES.map((choice) => {
          const isSelected = selected === choice.value;
          const isCorrectChoice = question.answer === choice.value;

          let stateClass = "border-border bg-muted/50 hover:bg-muted text-foreground";
          if (revealAnswer) {
            if (isCorrectChoice) {
              stateClass = "border-success bg-success/10 text-foreground";
            } else if (isSelected) {
              stateClass = "border-destructive bg-destructive/10 text-foreground";
            }
          } else if (isSelected) {
            stateClass = "border-primary bg-primary/10 text-foreground ring-1 ring-primary";
          }

          return (
            <button
              key={choice.label}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={(e) => {
                fireSakuga("tap", { x: e.clientX, y: e.clientY });
                onChange(choice.value);
              }}
              className={`sakuga-press flex min-h-16 cursor-pointer items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-left font-heading text-base font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default ${stateClass}`}
            >
              <span className="flex items-center gap-3">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card font-mono text-xs text-muted-foreground">
                  {choice.shortcut}
                </span>
                <span>{choice.label}</span>
              </span>

              {revealAnswer && isCorrectChoice && <CheckCircle2 className="h-5 w-5 text-success" />}
              {revealAnswer && isSelected && !isCorrectChoice && <XCircle className="h-5 w-5 text-destructive" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
