/**
 * TÊN FILE: ComparisonMatrixRenderer.tsx
 * CÔNG DỤNG: Plugin hiển thị câu hỏi `comparison_matrix` — bảng ma trận so sánh nhiều đối tượng (rows)
 *            theo cùng bộ tiêu chí (columns); lưu các ô được tick dạng `"rowId::colId"`.
 * PHẠM VI DÙNG: Đăng ký trong QuestionRenderer.tsx.
 */
"use client";

import { useMemo } from "react";
import { AlertCircle, Check, X } from "lucide-react";
import { RichContent } from "@/components/ui/RichContent";
import { isStringArray } from "@/engine/text";
import type { ComparisonMatrixQuestion } from "@/types/question";
import type { QuestionRendererProps } from "./types";

export function ComparisonMatrixRenderer({
  question,
  value,
  onChange,
  disabled = false,
  revealAnswer = false,
}: QuestionRendererProps<ComparisonMatrixQuestion>) {
  const selectedCells = useMemo<string[]>(() => (isStringArray(value) ? value : []), [value]);
  const selectedSet = useMemo(() => new Set(selectedCells), [selectedCells]);
  const correctSet = useMemo(() => new Set(question.correctCells), [question.correctCells]);

  function toggleCell(cellKey: string) {
    if (disabled) return;
    const next = new Set(selectedSet);
    if (next.has(cellKey)) next.delete(cellKey);
    else next.add(cellKey);
    onChange([...next]);
  }

  return (
    <div className="space-y-4">
      <RichContent content={question.prompt} className="text-base font-medium text-foreground sm:text-lg" />
      <p className="text-xs text-muted-foreground">
        Tick vào các ô thỏa mãn tiêu chí ở từng hàng và cột tương ứng.
      </p>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card p-1">
        <table className="w-full min-w-[440px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th className="px-3.5 py-3 text-left font-heading text-xs font-bold uppercase tracking-wide text-muted-foreground">
                Đối tượng / Tiêu chí
              </th>
              {question.columns.map((col) => (
                <th
                  key={col.id}
                  className="px-3 py-3 text-center font-heading text-xs font-bold text-foreground"
                >
                  <RichContent content={col.label} inline />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {question.rows.map((row) => (
              <tr key={row.id} className="hover:bg-muted/20">
                <td className="px-3.5 py-3 font-medium text-foreground">
                  <RichContent content={row.label} inline />
                </td>
                {question.columns.map((col) => {
                  const cellKey = `${row.id}::${col.id}`;
                  const isPicked = selectedSet.has(cellKey);
                  const isExpected = correctSet.has(cellKey);

                  let cellClass = isPicked
                    ? "border-primary bg-primary text-on-primary"
                    : "border-border bg-background text-muted-foreground hover:border-primary/60";

                  if (revealAnswer) {
                    if (isExpected && isPicked) {
                      cellClass = "border-success bg-success text-white";
                    } else if (isExpected && !isPicked) {
                      cellClass = "border-accent border-dashed bg-accent/20 text-accent";
                    } else if (!isExpected && isPicked) {
                      cellClass = "border-destructive bg-destructive text-white";
                    } else {
                      cellClass = "border-border/50 bg-muted/30 text-muted-foreground/40";
                    }
                  }

                  return (
                    <td key={col.id} className="px-2 py-2.5 text-center">
                      <button
                        type="button"
                        disabled={disabled}
                        aria-pressed={isPicked}
                        aria-label={`${row.label} — ${col.label}`}
                        onClick={() => toggleCell(cellKey)}
                        className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default ${cellClass}`}
                      >
                        {!revealAnswer && isPicked && <Check className="h-4 w-4 stroke-[2.5]" />}
                        {revealAnswer && isExpected && isPicked && <Check className="h-4 w-4 stroke-[2.5]" />}
                        {revealAnswer && isExpected && !isPicked && <AlertCircle className="h-4 w-4" />}
                        {revealAnswer && !isExpected && isPicked && <X className="h-4 w-4 stroke-[2.5]" />}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
