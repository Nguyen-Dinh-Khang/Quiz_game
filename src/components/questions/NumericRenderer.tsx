/**
 * TÊN FILE: NumericRenderer.tsx
 * CÔNG DỤNG: Plugin hiển thị câu hỏi `numeric` — nhập giá trị số kèm đơn vị (unit) và biên độ sai số (tolerance).
 * PHẠM VI DÙNG: Đăng ký trong QuestionRenderer.tsx.
 */
"use client";

import { RichContent } from "@/components/ui/RichContent";
import type { NumericQuestion } from "@/types/question";
import type { QuestionRendererProps } from "./types";

export function NumericRenderer({
  question,
  value,
  onChange,
  disabled = false,
  revealAnswer = false,
}: QuestionRendererProps<NumericQuestion>) {
  const numericStr = typeof value === "number" && Number.isFinite(value) ? String(value) : "";

  function handleChange(raw: string) {
    if (disabled) return;
    const trimmed = raw.trim();
    if (trimmed === "") {
      onChange(null);
      return;
    }
    const parsed = Number(trimmed);
    if (Number.isFinite(parsed)) {
      onChange(parsed);
    }
  }

  return (
    <div className="space-y-4">
      <RichContent content={question.prompt} className="text-base font-medium text-foreground sm:text-lg" />

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="number"
          step="any"
          value={numericStr}
          disabled={disabled}
          aria-label="Nhập giá trị số"
          placeholder="Nhập số..."
          onChange={(e) => handleChange(e.target.value)}
          className="min-h-12 w-52 rounded-xl border border-border bg-card px-4 py-2 font-mono text-base text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 disabled:opacity-90"
        />
        {question.unit && (
          <span className="rounded-lg bg-muted px-3 py-2 font-mono text-sm font-medium text-foreground">
            {question.unit}
          </span>
        )}
      </div>

      {revealAnswer && (
        <div className="rounded-xl border border-border bg-muted/60 p-3.5 text-sm">
          <span className="font-semibold text-foreground">Đáp án chuẩn: </span>
          <span className="font-mono font-semibold text-success">
            {question.answer}
            {question.tolerance && question.tolerance > 0 ? ` ± ${question.tolerance}` : ""}
            {question.unit ? ` ${question.unit}` : ""}
          </span>
        </div>
      )}
    </div>
  );
}
