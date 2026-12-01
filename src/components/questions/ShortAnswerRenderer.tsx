/**
 * TÊN FILE: ShortAnswerRenderer.tsx
 * CÔNG DỤNG: Plugin hiển thị câu hỏi `short_answer` — hỗ trợ 2 chế độ chấm: `keyword` (tự động kiểm tra
 *            từ khóa bắt buộc) và `self_grade` (xem đáp án mẫu và tự đánh giá Đúng / Chưa đạt).
 * PHẠM VI DÙNG: Đăng ký trong QuestionRenderer.tsx.
 */
"use client";

import { useState } from "react";
import { CheckCircle2, Eye, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { RichContent } from "@/components/ui/RichContent";
import { isStringRecord, normalizeText } from "@/engine/text";
import type { ShortAnswerQuestion } from "@/types/question";
import type { QuestionRendererProps } from "./types";

export function ShortAnswerRenderer({
  question,
  value,
  onChange,
  disabled = false,
  revealAnswer = false,
}: QuestionRendererProps<ShortAnswerQuestion>) {
  const [showSample, setShowSample] = useState(false);

  const textValue = typeof value === "string" ? value : isStringRecord(value) ? (value.text ?? "") : "";
  const selfGrade = isStringRecord(value) ? (value.selfGrade ?? "") : "";

  function updateText(nextText: string) {
    if (disabled) return;
    if (question.gradingMode === "self_grade") {
      onChange({ text: nextText, selfGrade });
    } else {
      onChange(nextText);
    }
  }

  function updateSelfGrade(nextGrade: "correct" | "incorrect") {
    if (disabled) return;
    onChange({ text: textValue, selfGrade: nextGrade });
  }

  const normalizedUser = normalizeText(textValue, false);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <RichContent content={question.prompt} className="text-base font-medium text-foreground sm:text-lg" />
        <Badge tone={question.gradingMode === "keyword" ? "primary" : "accent"}>
          {question.gradingMode === "keyword" ? "Chấm theo từ khóa bắt buộc" : "Tự đối chiếu đáp án mẫu"}
        </Badge>
      </div>

      <textarea
        rows={4}
        value={textValue}
        disabled={disabled}
        onChange={(e) => updateText(e.target.value)}
        placeholder="Nhập câu trả lời ngắn của bạn..."
        className="w-full rounded-xl border border-border bg-card p-3.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 disabled:opacity-90"
      />

      {question.gradingMode === "self_grade" && !revealAnswer && (
        <div className="space-y-3 rounded-xl border border-border bg-muted/40 p-3.5">
          {!showSample ? (
            <Button variant="secondary" size="sm" onClick={() => setShowSample(true)}>
              <Eye className="h-4 w-4" />
              Hiện đáp án mẫu để tự chấm
            </Button>
          ) : (
            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground">Đáp án mẫu</p>
                <RichContent content={question.sampleAnswer} className="mt-1 text-sm text-foreground" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">Bạn tự đánh giá:</span>
                <Button
                  size="sm"
                  variant={selfGrade === "correct" ? "primary" : "secondary"}
                  disabled={disabled}
                  onClick={() => updateSelfGrade("correct")}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Đạt yêu cầu
                </Button>
                <Button
                  size="sm"
                  variant={selfGrade === "incorrect" ? "destructive" : "secondary"}
                  disabled={disabled}
                  onClick={() => updateSelfGrade("incorrect")}
                >
                  <XCircle className="h-4 w-4" />
                  Chưa đạt
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {revealAnswer && (
        <div className="space-y-3 rounded-xl border border-border bg-muted/60 p-3.5 text-sm">
          <div>
            <p className="font-semibold text-foreground">Đáp án mẫu:</p>
            <RichContent content={question.sampleAnswer} className="mt-1 text-muted-foreground" />
          </div>
          {question.gradingMode === "keyword" && question.requiredKeywords && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">Từ khóa bắt buộc:</span>
              {question.requiredKeywords.map((kw) => {
                const hit = normalizedUser.includes(normalizeText(kw, false));
                return (
                  <Badge key={kw} tone={hit ? "success" : "destructive"}>
                    {kw}
                  </Badge>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
