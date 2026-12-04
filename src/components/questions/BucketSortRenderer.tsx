/**
 * TÊN FILE: BucketSortRenderer.tsx
 * CÔNG DỤNG: Plugin hiển thị câu hỏi `bucket_sort` — hiển thị các thẻ kiến thức đã xáo trộn ổn định theo
 *            shuffleSeed cùng các nhóm/giỏ phân loại; hỗ trợ chọn thẻ rồi chạm giỏ hoặc bấm gán nhanh trên
 *            từng thẻ (hoạt động mượt trên cả Desktop & Mobile).
 * PHẠM VI DÙNG: Đăng ký trong QuestionRenderer.tsx.
 */
"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, FolderInput, X, XCircle } from "lucide-react";
import { RichContent } from "@/components/ui/RichContent";
import { seededShuffle } from "@/engine/randomizer";
import { isStringRecord } from "@/engine/text";
import type { BucketSortQuestion } from "@/types/question";
import type { QuestionRendererProps } from "./types";

export function BucketSortRenderer({
  question,
  value,
  onChange,
  disabled = false,
  revealAnswer = false,
  shuffleSeed,
}: QuestionRendererProps<BucketSortQuestion>) {
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const assignmentMap = useMemo<Record<string, string>>(
    () => (isStringRecord(value) ? value : {}),
    [value],
  );
  const shuffledItems = useMemo(
    () => seededShuffle(question.items, `${shuffleSeed}:${question.id}:bucket`),
    [question.items, question.id, shuffleSeed],
  );
  const bucketLabelById = useMemo(
    () => new Map(question.buckets.map((b) => [b.id, b.label])),
    [question.buckets],
  );

  const unassignedItems = shuffledItems.filter((item) => !assignmentMap[item.id]);

  function assignToBucket(itemId: string, bucketId: string) {
    if (disabled) return;
    onChange({ ...assignmentMap, [itemId]: bucketId });
    setSelectedItemId(null);
  }

  function removeAssignment(itemId: string) {
    if (disabled) return;
    const next = { ...assignmentMap };
    delete next[itemId];
    onChange(next);
  }

  return (
    <div className="space-y-4">
      <RichContent content={question.prompt} className="text-base font-medium text-foreground sm:text-lg" />
      <p className="text-xs text-muted-foreground">
        Chọn nhóm trực tiếp trên từng thẻ (hoặc bấm vào thẻ rồi bấm vào giỏ tương ứng). Bấm thẻ trong giỏ để gỡ ra.
      </p>

      {/* Khay thẻ chưa phân loại */}
      <div className="space-y-2 rounded-2xl border border-border bg-muted/30 p-3.5">
        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
          <span>Thẻ chờ phân loại ({unassignedItems.length}/{shuffledItems.length})</span>
        </div>

        {unassignedItems.length === 0 ? (
          <p className="py-2 text-center text-xs text-muted-foreground">
            Đã xếp hết các thẻ vào giỏ. Bạn có thể bấm thẻ trong giỏ nếu muốn đổi lại.
          </p>
        ) : (
          <div className="space-y-2 p-1">
            {unassignedItems.map((item) => {
              const isSelected = selectedItemId === item.id;
              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between gap-2.5 rounded-xl border bg-card p-3 transition-all sm:flex-row sm:items-center ${
                    isSelected ? "border-primary ring-2 ring-primary/30" : "border-border"
                  }`}
                >
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedItemId((prev) => (prev === item.id ? null : item.id))}
                    className="min-w-0 flex-1 cursor-pointer text-left focus-visible:outline-none disabled:cursor-default"
                  >
                    <RichContent content={item.text} inline className="text-sm font-medium text-foreground" />
                  </button>

                  {!disabled && (
                    <div className="flex flex-wrap gap-1.5">
                      {question.buckets.map((bucket) => (
                        <button
                          key={bucket.id}
                          type="button"
                          onClick={() => assignToBucket(item.id, bucket.id)}
                          className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <FolderInput className="h-3.5 w-3.5 shrink-0" />
                          <RichContent content={bucket.label} inline />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Các giỏ phân loại */}
      <div className="grid grid-cols-1 gap-3 p-1 sm:grid-cols-2">
        {question.buckets.map((bucket) => {
          const itemsInBucket = shuffledItems.filter((item) => assignmentMap[item.id] === bucket.id);
          const canDropSelected = !disabled && selectedItemId !== null;

          return (
            <div
              key={bucket.id}
              className={`flex flex-col gap-2.5 rounded-2xl border p-3.5 transition-all ${
                canDropSelected
                  ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                  : "border-border bg-card"
              }`}
            >
              <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
                <span className="font-heading text-sm font-bold text-foreground">
                  <RichContent content={bucket.label} inline />
                </span>
                {canDropSelected ? (
                  <button
                    type="button"
                    onClick={() => assignToBucket(selectedItemId, bucket.id)}
                    className="cursor-pointer rounded-lg bg-primary px-2.5 py-1 text-xs font-semibold text-on-primary hover:opacity-90"
                  >
                    Thả vào đây
                  </button>
                ) : (
                  <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                    {itemsInBucket.length} thẻ
                  </span>
                )}
              </div>

              {itemsInBucket.length === 0 ? (
                <p className="py-3 text-center text-xs text-muted-foreground">Chưa có thẻ nào</p>
              ) : (
                <div className="space-y-1.5">
                  {itemsInBucket.map((item) => {
                    const isItemCorrect = item.bucketId === bucket.id;
                    const itemTone = !revealAnswer
                      ? "border-border bg-muted/40 text-foreground hover:border-destructive/50"
                      : isItemCorrect
                        ? "border-success bg-success/10 text-foreground"
                        : "border-destructive bg-destructive/10 text-foreground";

                    return (
                      <div key={item.id} className="space-y-1">
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => removeAssignment(item.id)}
                          className={`flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default ${itemTone}`}
                        >
                          <RichContent content={item.text} inline className="text-sm" />
                          <span className="shrink-0">
                            {!revealAnswer && !disabled && <X className="h-3.5 w-3.5 text-muted-foreground" />}
                            {revealAnswer && isItemCorrect && <CheckCircle2 className="h-4 w-4 text-success" />}
                            {revealAnswer && !isItemCorrect && <XCircle className="h-4 w-4 text-destructive" />}
                          </span>
                        </button>
                        {revealAnswer && !isItemCorrect && (
                          <p className="px-1 text-xs text-muted-foreground">
                            Đúng phải ở:{" "}
                            <span className="font-semibold text-success">
                              <RichContent content={bucketLabelById.get(item.bucketId) ?? item.bucketId} inline />
                            </span>
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
