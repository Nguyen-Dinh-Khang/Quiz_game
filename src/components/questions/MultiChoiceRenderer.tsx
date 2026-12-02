/**
 * TÊN FILE: MultiChoiceRenderer.tsx
 * CÔNG DỤNG: Plugin hiển thị câu hỏi `multi_choice` (chọn nhiều đáp án), hỗ trợ xáo trộn đáp án ổn định,
 *            gắn nhãn `partialCredit` và hiển thị rõ các đáp án đúng/sai/bỏ sót sau khi kiểm tra.
 * PHẠM VI DÙNG: Đăng ký trong QuestionRenderer.tsx.
 */
"use client";

import { useMemo } from "react";
import { Check, CheckCircle2, XCircle } from "lucide-react";
import { seededShuffle } from "@/engine/randomizer";
import { Badge } from "@/components/ui/Badge";
import { RichContent } from "@/components/ui/RichContent";
import { fireSakuga } from "@/components/ui/sakuga";
import type { MultiChoiceQuestion } from "@/types/question";
import type { QuestionRendererProps } from "./types";

export function MultiChoiceRenderer({
  question,
  value,
  onChange,
  disabled = false,
  revealAnswer = false,
  shuffleSeed,
}: QuestionRendererProps<MultiChoiceQuestion>) {
  const options = useMemo(
    () => seededShuffle(question.options, `${shuffleSeed}:${question.id}`),
    [question.options, question.id, shuffleSeed],
  );
  const selectedIds = useMemo(
    () => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []),
    [value],
  );
  const correctSet = useMemo(() => new Set(question.answer), [question.answer]);

  function toggleOption(optionId: string) {
    if (disabled) return;
    const exists = selectedIds.includes(optionId);
    const next = exists ? selectedIds.filter((id) => id !== optionId) : [...selectedIds, optionId];
    onChange(next);
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <RichContent content={question.prompt} className="text-base font-medium text-foreground sm:text-lg" />
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="primary">Chọn tất cả đáp án đúng</Badge>
          {question.partialCredit && <Badge tone="accent">Có tính điểm từng phần</Badge>}
        </div>
      </div>

      <div className="grid gap-2.5" role="group" aria-label="Danh sách lựa chọn nhiều đáp án">
        {options.map((opt, idx) => {
          const isSelected = selectedIds.includes(opt.id);
          const isCorrectOption = correctSet.has(opt.id);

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
              role="checkbox"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={(e) => {
                fireSakuga("tap", { x: e.clientX, y: e.clientY });
                toggleOption(opt.id);
              }}
              className={`sakuga-press flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default ${stateClass}`}
            >
              <span className="flex items-center gap-3">
                <span
                  className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    isSelected
                      ? "border-primary bg-primary text-on-primary"
                      : "border-border bg-card text-transparent"
                  }`}
                >
                  <Check className="h-4 w-4" />
                </span>
                <span className="font-mono text-xs text-muted-foreground">{idx + 1}.</span>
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
