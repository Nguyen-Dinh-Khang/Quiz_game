/**
 * TÊN FILE: QuestionMap.tsx
 * CÔNG DỤNG: Bản đồ danh sách câu hỏi trong phiên học, hiển thị trạng thái (chưa làm, đã chọn,
 *            đúng/sai ở chế độ Practice, cắm cờ Flag) và cho phép nhảy nhanh tới bất kỳ câu nào.
 * PHẠM VI DÙNG: Màn hình Làm bài (/session/[id]).
 */
"use client";

import { Flag } from "lucide-react";
import type { AnswerRecord, StudyMode } from "@/types/session";
import { isAnswerProvided } from "@/engine/grader";
import type { Question } from "@/types/question";

export interface QuestionMapProps {
  questions: Question[];
  answers: AnswerRecord[];
  currentIndex: number;
  mode: StudyMode;
  onSelect: (index: number) => void;
}

export function QuestionMap({ questions, answers, currentIndex, mode, onSelect }: QuestionMapProps) {
  const answerById = new Map(answers.map((a) => [a.questionId, a]));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-heading text-sm font-semibold text-foreground">Bản đồ câu hỏi</h3>
        <span className="font-mono text-xs text-muted-foreground">
          {currentIndex + 1}/{questions.length}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-2 p-1 sm:grid-cols-6 lg:grid-cols-5">
        {questions.map((question, idx) => {
          const record = answerById.get(question.id);
          const isCurrent = idx === currentIndex;
          const isChecked = record?.answeredAt !== null && record?.answeredAt !== undefined;
          const hasInput = record ? isAnswerProvided(question, record.userAnswer) : false;

          let toneClass = "border-border bg-muted/50 text-muted-foreground hover:bg-muted";
          if (mode !== "exam" && isChecked && record) {
            toneClass = record.isCorrect
              ? "border-success bg-success/15 text-success"
              : "border-destructive bg-destructive/15 text-destructive";
          } else if (hasInput) {
            toneClass = "border-primary/50 bg-primary/15 text-primary";
          }

          return (
            <button
              key={question.id}
              type="button"
              onClick={() => onSelect(idx)}
              aria-label={`Câu ${idx + 1}${record?.isFlagged ? " (đã cắm cờ)" : ""}`}
              aria-current={isCurrent ? "step" : undefined}
              className={`relative flex h-11 w-full cursor-pointer items-center justify-center rounded-xl border font-mono text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${toneClass} ${
                isCurrent ? "ring-2 ring-primary ring-offset-1 ring-offset-card" : ""
              }`}
            >
              {idx + 1}
              {record?.isFlagged && (
                <Flag className="absolute right-1 top-1 h-3 w-3 fill-accent text-accent" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
