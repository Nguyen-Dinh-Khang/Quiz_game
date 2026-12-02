/**
 * TÊN FILE: OrderingRenderer.tsx
 * CÔNG DỤNG: Plugin hiển thị câu hỏi `ordering` — sắp xếp các bước theo thứ tự đúng bằng nút Lên/Xuống
 *            (hoạt động mượt trên cả Desktop & Mobile, đạt chuẩn tiếp cận touch target >= 44px).
 * PHẠM VI DÙNG: Đăng ký trong QuestionRenderer.tsx.
 */
"use client";

import { useMemo } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, XCircle } from "lucide-react";
import { RichContent } from "@/components/ui/RichContent";
import { seededShuffle } from "@/engine/randomizer";
import { isStringArray } from "@/engine/text";
import type { OrderingQuestion } from "@/types/question";
import type { QuestionRendererProps } from "./types";

export function OrderingRenderer({
  question,
  value,
  onChange,
  disabled = false,
  revealAnswer = false,
  shuffleSeed,
}: QuestionRendererProps<OrderingQuestion>) {
  const initialOrder = useMemo(
    () => seededShuffle(question.items, `${shuffleSeed}:${question.id}:order`),
    [question.items, question.id, shuffleSeed],
  );
  const currentOrder = useMemo(
    () => (isStringArray(value) && value.length === question.items.length ? value : initialOrder),
    [value, question.items.length, initialOrder],
  );

  function moveItem(fromIndex: number, toIndex: number) {
    if (disabled || toIndex < 0 || toIndex >= currentOrder.length) return;
    const next = [...currentOrder];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    onChange(next);
  }

  return (
    <div className="space-y-4">
      <RichContent content={question.prompt} className="text-base font-medium text-foreground sm:text-lg" />
      <p className="text-xs text-muted-foreground">
        Dùng nút Lên / Xuống để sắp xếp các bước theo đúng thứ tự từ trên xuống dưới.
      </p>

      <ol className="space-y-2.5">
        {currentOrder.map((item, idx) => {
          const isPositionCorrect = question.items[idx] === item;
          const rowTone = !revealAnswer
            ? "border-border bg-muted/40"
            : isPositionCorrect
              ? "border-success bg-success/10"
              : "border-destructive bg-destructive/10";

          return (
            <li
              key={`${item}-${idx}`}
              className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${rowTone}`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-card font-mono text-xs font-semibold text-muted-foreground">
                  {idx + 1}
                </span>
                <RichContent content={item} inline className="text-sm font-medium text-foreground sm:text-base" />
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {!disabled && (
                  <>
                    <button
                      type="button"
                      disabled={idx === 0}
                      aria-label={`Đưa mục ${idx + 1} lên trên`}
                      onClick={() => moveItem(idx, idx - 1)}
                      className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === currentOrder.length - 1}
                      aria-label={`Đưa mục ${idx + 1} xuống dưới`}
                      onClick={() => moveItem(idx, idx + 1)}
                      className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                  </>
                )}
                {revealAnswer && isPositionCorrect && <CheckCircle2 className="h-5 w-5 text-success" />}
                {revealAnswer && !isPositionCorrect && <XCircle className="h-5 w-5 text-destructive" />}
              </div>
            </li>
          );
        })}
      </ol>

      {revealAnswer && (
        <div className="rounded-xl border border-border bg-muted/60 p-3.5 text-sm">
          <p className="mb-1 font-semibold text-foreground">Thứ tự đúng:</p>
          <p className="text-muted-foreground">
            {question.items.map((item, idx) => (
              <span key={`${item}-${idx}`}>
                {idx > 0 ? " → " : ""}
                <RichContent content={item} inline />
              </span>
            ))}
          </p>
        </div>
      )}
    </div>
  );
}
