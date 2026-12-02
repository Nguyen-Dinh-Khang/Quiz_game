/**
 * TÊN FILE: FlashcardRenderer.tsx
 * CÔNG DỤNG: Plugin hiển thị câu hỏi `flashcard` — thẻ lật 2 mặt (mặt trước = prompt, mặt sau = back)
 *            kèm 4 nút tự đánh giá mức độ nhớ (Quên / Khó / Tốt / Dễ) phục vụ thuật toán SM-2.
 * PHẠM VI DÙNG: Đăng ký trong QuestionRenderer.tsx.
 */
"use client";

import { useEffect, useState } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { RichContent } from "@/components/ui/RichContent";
import type { FlashcardQuestion, FlashcardRating } from "@/types/question";
import type { QuestionRendererProps } from "./types";

export const FLASHCARD_FLIP_EVENT = "quiz-flashcard-flip";

const RATINGS: { id: FlashcardRating; label: string; toneClass: string }[] = [
  { id: "forgot", label: "Quên", toneClass: "border-destructive text-destructive bg-destructive/10" },
  { id: "hard", label: "Khó", toneClass: "border-accent text-accent bg-accent/10" },
  { id: "good", label: "Tốt", toneClass: "border-primary text-primary bg-primary/10" },
  { id: "easy", label: "Dễ", toneClass: "border-success text-success bg-success/10" },
];

export function FlashcardRenderer({
  question,
  value,
  onChange,
  disabled = false,
  revealAnswer = false,
}: QuestionRendererProps<FlashcardQuestion>) {
  const [flipped, setFlipped] = useState(false);
  const selected = typeof value === "string" ? value : null;
  const isBackVisible = flipped || revealAnswer;

  useEffect(() => {
    function handleFlipEvent(e: Event) {
      const customEvent = e as CustomEvent<{ questionId?: string }>;
      if (!customEvent.detail?.questionId || customEvent.detail.questionId === question.id) {
        setFlipped((prev) => !prev);
      }
    }
    window.addEventListener(FLASHCARD_FLIP_EVENT, handleFlipEvent);
    return () => window.removeEventListener(FLASHCARD_FLIP_EVENT, handleFlipEvent);
  }, [question.id]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-muted/40 p-6">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {isBackVisible ? "Mặt sau (Đáp án)" : "Mặt trước (Câu hỏi)"}
          </span>
          <Button variant="secondary" size="sm" onClick={() => setFlipped((prev) => !prev)}>
            <RotateCw className="h-4 w-4" />
            {isBackVisible ? "Xem mặt trước" : "Lật thẻ"}
          </Button>
        </div>

        {!isBackVisible ? (
          <RichContent content={question.prompt} className="text-base font-medium text-foreground sm:text-lg" />
        ) : (
          <div className="space-y-3">
            <RichContent content={question.prompt} className="text-sm text-muted-foreground" />
            <div className="border-t border-border pt-3">
              <RichContent content={question.back} className="text-base font-semibold text-foreground sm:text-lg" />
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">Đánh giá mức độ ghi nhớ của bạn:</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {RATINGS.map((rating) => {
            const active = selected === rating.id;
            return (
              <button
                key={rating.id}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                onClick={() => {
                  setFlipped(true);
                  onChange(rating.id);
                }}
                className={`min-h-11 cursor-pointer rounded-xl border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default ${
                  active
                    ? `${rating.toneClass} ring-2 ring-primary`
                    : "border-border bg-card text-foreground hover:bg-muted"
                }`}
              >
                {rating.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
