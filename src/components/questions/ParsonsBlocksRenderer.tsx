/**
 * TÊN FILE: ParsonsBlocksRenderer.tsx
 * CÔNG DỤNG: Plugin hiển thị câu hỏi `parsons_blocks` — xáo trộn các khối đáp án cùng mảnh mồi nhử
 *            (`distractors`) theo shuffleSeed; người học chọn ghép vào khung kết quả, đổi thứ tự
 *            lên/xuống hoặc gỡ bỏ khối nhiễu.
 * PHẠM VI DÙNG: Đăng ký trong QuestionRenderer.tsx.
 */
"use client";

import { useMemo } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, Plus, X, XCircle } from "lucide-react";
import { RichContent } from "@/components/ui/RichContent";
import { seededShuffle } from "@/engine/randomizer";
import { isStringArray } from "@/engine/text";
import type { ParsonsBlocksQuestion } from "@/types/question";
import type { QuestionRendererProps } from "./types";

export function ParsonsBlocksRenderer({
  question,
  value,
  onChange,
  disabled = false,
  revealAnswer = false,
  shuffleSeed,
}: QuestionRendererProps<ParsonsBlocksQuestion>) {
  const poolBlocks = useMemo(
    () =>
      seededShuffle(
        [...question.solution, ...question.distractors],
        `${shuffleSeed}:${question.id}:parsons`,
      ),
    [question.solution, question.distractors, question.id, shuffleSeed],
  );

  const selectedBlocks = useMemo<string[]>(() => (isStringArray(value) ? value : []), [value]);

  // Đếm số lần mỗi chuỗi đã được dùng để hỗ trợ an toàn cả khi có khối text giống nhau
  const availableBlocks = useMemo(() => {
    const usedCounts = new Map<string, number>();
    for (const b of selectedBlocks) {
      usedCounts.set(b, (usedCounts.get(b) ?? 0) + 1);
    }
    const remaining: string[] = [];
    for (const b of poolBlocks) {
      const used = usedCounts.get(b) ?? 0;
      if (used > 0) usedCounts.set(b, used - 1);
      else remaining.push(b);
    }
    return remaining;
  }, [poolBlocks, selectedBlocks]);

  const distractorSet = useMemo(() => new Set(question.distractors), [question.distractors]);

  function addBlock(blockText: string) {
    if (disabled) return;
    onChange([...selectedBlocks, blockText]);
  }

  function removeBlock(idx: number) {
    if (disabled) return;
    onChange(selectedBlocks.filter((_, i) => i !== idx));
  }

  function moveBlock(fromIdx: number, toIdx: number) {
    if (disabled || toIdx < 0 || toIdx >= selectedBlocks.length) return;
    const next = [...selectedBlocks];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onChange(next);
  }

  const isAllExact =
    selectedBlocks.length === question.solution.length &&
    question.solution.every((b, idx) => selectedBlocks[idx] === b);

  return (
    <div className="space-y-4">
      <RichContent content={question.prompt} className="text-base font-medium text-foreground sm:text-lg" />
      <p className="text-xs text-muted-foreground">
        Chọn đúng <span className="font-mono font-semibold">{question.solution.length}</span> khối theo thứ tự chuẩn và bỏ qua các mảnh mồi nhử sai.
      </p>

      {/* Vùng 1: Khung thứ tự người học đã ghép */}
      <div className="space-y-2 rounded-2xl border border-primary/30 bg-primary/5 p-3.5">
        <div className="flex items-center justify-between text-xs font-semibold text-primary">
          <span>Thứ tự đã ghép ({selectedBlocks.length}/{question.solution.length})</span>
        </div>

        {selectedBlocks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-card/70 py-5 text-center text-xs text-muted-foreground">
            Bấm vào các mảnh ở khay bên dưới để đưa vào đây theo đúng thứ tự.
          </p>
        ) : (
          <ol className="space-y-2 p-1">
            {selectedBlocks.map((block, idx) => {
              const isPosCorrect = question.solution[idx] === block;
              const isDistractor = distractorSet.has(block);
              const toneClass = !revealAnswer
                ? "border-border bg-card"
                : isPosCorrect
                  ? "border-success bg-success/10"
                  : "border-destructive bg-destructive/10";

              return (
                <li
                  key={`${block}-${idx}`}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${toneClass}`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-border bg-muted font-mono text-xs font-semibold text-muted-foreground">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <RichContent content={block} inline className="text-sm font-medium text-foreground" />
                      {revealAnswer && isDistractor && (
                        <p className="text-[11px] font-medium text-destructive">Mảnh mồi nhử (cần loại bỏ)</p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {!disabled && (
                      <>
                        <button
                          type="button"
                          disabled={idx === 0}
                          aria-label={`Đưa khối ${idx + 1} lên`}
                          onClick={() => moveBlock(idx, idx - 1)}
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-muted/50 text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === selectedBlocks.length - 1}
                          aria-label={`Đưa khối ${idx + 1} xuống`}
                          onClick={() => moveBlock(idx, idx + 1)}
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-muted/50 text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Gỡ khối ${idx + 1}`}
                          onClick={() => removeBlock(idx)}
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground hover:border-destructive/50 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    {revealAnswer && isPosCorrect && <CheckCircle2 className="h-5 w-5 text-success" />}
                    {revealAnswer && !isPosCorrect && <XCircle className="h-5 w-5 text-destructive" />}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {/* Vùng 2: Khay các khối chưa chọn */}
      <div className="space-y-2 rounded-2xl border border-border bg-muted/30 p-3.5">
        <span className="text-xs font-semibold text-muted-foreground">
          Khay mảnh ghép ({availableBlocks.length} mảnh còn lại)
        </span>
        {availableBlocks.length > 0 ? (
          <div className="flex flex-wrap gap-2 p-1">
            {availableBlocks.map((block, idx) => (
              <button
                key={`${block}-${idx}`}
                type="button"
                disabled={disabled}
                onClick={() => addBlock(block)}
                className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-left text-sm font-medium text-foreground transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default disabled:opacity-60"
              >
                {!disabled && <Plus className="h-3.5 w-3.5 shrink-0 text-primary" />}
                <RichContent content={block} inline />
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Đã đưa hết mảnh vào khung ghép.</p>
        )}
      </div>

      {revealAnswer && !isAllExact && (
        <div className="space-y-1.5 rounded-xl border border-success/40 bg-success/10 p-3.5 text-xs">
          <p className="font-semibold text-success">Thứ tự chuẩn (đã loại mảnh nhiễu):</p>
          <ol className="list-decimal space-y-1 pl-4 text-foreground">
            {question.solution.map((block, idx) => (
              <li key={idx}>
                <RichContent content={block} inline />
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
